"""Study area, grid and download helpers shared by the other scripts."""
import json
import os
import pathlib
import urllib.parse
import urllib.request

import numpy as np
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject, transform_bounds

os.environ.update(AWS_NO_SIGN_REQUEST='YES', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')

CRS = 'EPSG:32643'  # UTM zone 43N, metres
BOUNDS = (732240, 4781350, 758240, 4801350)  # 26 x 20 km around the Assy plateau
YEARS = list(range(2018, 2027))
WORK = pathlib.Path(os.environ.get('ZHAIYLYM_WORK', 'work'))
WORK.mkdir(exist_ok=True)
DEM = ['https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N43_00_E0%d_00_DEM/Copernicus_DSM_COG_10_N43_00_E0%d_00_DEM.tif' % (e, e) for e in (77, 78)]


def grid(res):
    w, h = (BOUNDS[2] - BOUNDS[0]) // res, (BOUNDS[3] - BOUNDS[1]) // res
    return w, h, from_bounds(*BOUNDS, w, h)


def read(urls, res, resampling=Resampling.average, nodata=0):
    """Read and mosaic cloud optimized GeoTIFFs onto the study grid."""
    w, h, t = grid(res)
    out = np.full((h, w), np.nan, 'float32')
    for url in urls:
        for attempt in range(4):
            try:
                a = np.full((h, w), np.nan, 'float32')
                with rasterio.open(url) as s:
                    reproject(rasterio.band(s, 1), a, dst_transform=t, dst_crs=CRS, src_nodata=s.nodata if s.nodata is not None else nodata, dst_nodata=np.nan, resampling=resampling)
                break
            except rasterio.errors.RasterioError:
                if attempt == 3:
                    raise
        out = np.where(np.isnan(out), a, out)
    return out


def post(url, body, kind='application/json'):
    request = urllib.request.Request(url, body, {'Content-Type': kind, 'User-Agent': 'open-pasture-map-tools'})
    return json.load(urllib.request.urlopen(request, timeout=180))


def scenes(start, end, cloud):
    """Dates covered by both Sentinel-2 tiles, with comparable processing only."""
    query = {'collections': ['sentinel-2-l2a'], 'bbox': list(transform_bounds(CRS, 'EPSG:4326', *BOUNDS)), 'datetime': f'{start}T00:00:00Z/{end}T23:59:59Z', 'query': {'eo:cloud_cover': {'lt': cloud}}, 'limit': 250}
    days = {}
    for item in post('https://earth-search.aws.element84.com/v1/search', json.dumps(query).encode())['features']:
        p = item['properties']
        if not p.get('earthsearch:boa_offset_applied') or p.get('s2:processing_baseline', '0') < '04':
            continue
        tiles, tile = days.setdefault(p['datetime'][:10], {}), item['id'][4:9]
        if tile not in tiles or p['s2:processing_baseline'] >= tiles[tile]['properties']['s2:processing_baseline']:
            tiles[tile] = item
    full = [(np.mean([t['properties']['eo:cloud_cover'] for t in v.values()]), day) for day, v in days.items() if {'43TGH', '43TGJ'} <= v.keys()]
    return [(day, [days[day][t] for t in ('43TGH', '43TGJ')]) for _, day in sorted(full)]


def osm():
    """Rivers, peaks, tracks and buildings from OpenStreetMap (ODbL)."""
    path = WORK / 'osm.json'
    if not path.exists():
        w, s, e, n = transform_bounds(CRS, 'EPSG:4326', *BOUNDS)
        box = f'({s:.4f},{w:.4f},{n:.4f},{e:.4f})'
        query = '[out:json][timeout:120];(' + ''.join(f'{q}{box};' for q in ('way["waterway"~"river|stream"]', 'node["natural"~"peak|spring"]', 'way["highway"~"track|path|service|footway"]', 'way["building"]', 'node["place"]', 'nwr["man_made"="observatory"]')) + ');out tags geom;'
        path.write_text(json.dumps(post('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': query}).encode(), 'application/x-www-form-urlencoded')))
    return json.loads(path.read_text())['elements']
