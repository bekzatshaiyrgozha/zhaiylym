"""Write the small files that the app loads. Local coordinates: metres from the centre, x east, z south."""
from common import *
from PIL import Image
from rasterio.features import shapes
from scipy import ndimage as ni
from shapely.geometry import LineString, Point, shape
from zones import coords

OUT = pathlib.Path(os.environ.get('ZHAIYLYM_OUT', pathlib.Path(__file__).resolve().parents[2] / 'public' / 'data'))
JSON_OUT = pathlib.Path(__file__).resolve().parents[2] / 'src' / 'data'
for folder in (OUT, JSON_OUT):
    folder.mkdir(parents=True, exist_ok=True)
CX, CY = (BOUNDS[0] + BOUNDS[2]) / 2, (BOUNDS[1] + BOUNDS[3]) / 2
W, H = BOUNDS[2] - BOUNDS[0], BOUNDS[3] - BOUNDS[1]
BASE, SCALE = 1800, 30
STEP = 40


def local(p):
    return round(p[0] - CX), round(CY - p[1])


def inside(p, pad=0):
    return abs(p[0]) <= W / 2 - pad and abs(p[1]) <= H / 2 - pad


def main():
    L = dict(np.load(WORK / 'layers.npz'))
    zones = np.load(WORK / 'zones.npy')
    dem = L['dem']
    h, w = dem.shape

    # Elevation: 16-bit grid of points every 40 m, west to east and north to south.
    gx = np.clip(np.arange(W // STEP + 1) * STEP / 20 - .5, 0, w - 1)
    gz = np.clip(np.arange(H // STEP + 1) * STEP / 20 - .5, 0, h - 1)
    points = ni.map_coordinates(dem, np.meshgrid(gz, gx, indexing='ij'), order=1)
    ((points - BASE) * SCALE).round().astype('<u2').tofile(OUT / 'terrain.bin')

    # True colour, 10 m per pixel.
    bands = np.load(WORK / 'rgb2026.npz')['bands'][..., :3].astype(float)
    image = np.clip((bands - np.array([120, 170, 140])) / np.array([1750, 1650, 1650]), 0, 1) ** .82
    blur = ni.gaussian_filter(image, (1.2, 1.2, 0))
    image = np.clip(image + (image - blur) * .6, 0, 1)
    Image.fromarray((image * 255).astype('uint8')).save(OUT / 'satellite.webp', quality=80, method=6)

    # Slope direction for crisp light: x and z of the surface normal, 20 m per pixel.
    gy, gx2 = np.gradient(ni.gaussian_filter(dem, .6), 20)
    n = np.stack([-gx2, -gy, np.ones_like(dem)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    Image.fromarray(((n[..., [0, 1, 2]] * .5 + .5) * 255).round().astype('uint8')).save(OUT / 'normal.webp', quality=88, method=6)

    # Vegetation of each year, 0–255 = NDVI 0–1.
    for i, year in enumerate(YEARS):
        v = np.where(np.isnan(L['ndvi'][i]), 0, L['ndvi'][i])
        v = v.reshape(h // 2, 2, w // 2, 2).mean((1, 3))
        Image.fromarray((np.clip(v, 0, 1) * 255).astype('uint8')).save(OUT / f'ndvi-{year}.webp', quality=78, method=6)

    # Zone number per pixel (with a 60 m margin, so borders can be drawn smoothly) and
    # signed distance to the nearest border: 64 is the border, one step is 4 m, above 64 is inside.
    gap, (iy, ix) = ni.distance_transform_edt(zones == 0, return_indices=True)
    Image.fromarray(np.where(gap <= 3, zones[iy, ix], 0).astype('uint8')).save(OUT / 'zones.png', optimize=True)
    inner = np.max([np.where(zones == q, ni.distance_transform_edt(zones == q), 0) for q in range(1, zones.max() + 1)], 0)
    signed = np.where(zones > 0, inner - .5, .5 - gap) * 20
    Image.fromarray(np.clip(64 + signed / 4, 0, 255).round().astype('uint8')).save(OUT / 'edge.png', optimize=True)

    # OpenStreetMap features.
    t = grid(20)[2]
    height = lambda p: round(float(dem[int(np.clip((H / 2 + p[1]) / 20, 0, h - 1)), int(np.clip((W / 2 + p[0]) / 20, 0, w - 1))]))
    names = lambda tags: {'kk': tags.get('name:kk') or tags['name'], 'ru': tags.get('name:ru') or tags['name'], 'en': tags.get('name:en')} if tags.get('name') else None
    latin = {'Асы': 'Assy', 'Шивартан': 'Shivartan', 'Қарақыз': 'Karakyz', 'Кара арша сай': 'Kara Archa Sai', 'Ой Жайлау': 'Oi Zhailau', 'Бұзылған': 'Buzylgan', 'Киикбай': 'Kiikbai', 'Бұлақсаз': 'Bulaksaz', 'Көктөбе': 'Koktobe'}
    places = {'water': [], 'tracks': [], 'buildings': [], 'peaks': [], 'springs': [], 'spots': []}
    for e in osm():
        tags = e['tags']
        label = names(tags)
        if label:
            label['en'] = latin.get(tags['name']) or label['en'] or label['ru']
            if tags['name'] == 'Кара арша сай':
                label['kk'] = 'Қара арша сай'
        line = [(x - CX, CY - y) for x, y in coords(e)]
        if len(line) > 1 and (tags.get('waterway') or tags.get('highway')):
            path = [[round(x), round(z)] for x, z in LineString(line).simplify(9).coords if inside((x, z), 40)]
            if len(path) > 1:
                places['water' if tags.get('waterway') else 'tracks'].append({'name': label, 'river': tags.get('waterway') == 'river', 'path': path} if tags.get('waterway') else path)
            continue
        c = LineString(line).centroid if len(line) > 1 else Point(line[0])
        at = [round(c.x), round(c.y)]
        if not inside(at, 60):
            continue
        if tags.get('natural') == 'peak' and label:
            places['peaks'].append({'name': label, 'at': at, 'ele': int(float(tags.get('ele', height(at))))})
        elif tags.get('natural') == 'spring':
            places['springs'].append(at)
        elif tags.get('man_made') == 'observatory':
            places['spots'].append({'id': 'observatory', 'name': {'kk': 'Асы-Түрген обсерваториясы', 'ru': 'Обсерватория Ассы-Тургень', 'en': 'Assy-Turgen observatory'}, 'at': at})
        elif tags.get('place') and label:
            places['spots'].append({'id': 'place', 'name': label, 'at': at})
        elif tags.get('building'):
            places['buildings'].append(at)
    b = np.array(places['buildings'])
    near = [(np.hypot(*(b - p).T) < 900).sum() for p in b]
    group = b[np.hypot(*(b - b[int(np.argmax(near))]).T) < 900]
    places['camp'] = [int(v) for v in np.median(group, 0)]

    # Forest: random points inside the forest mask, for the 3D trees.
    rng = np.random.default_rng(7)
    fy, fx = np.nonzero(L['forest'] & (L['dem'] < 3000))
    pick = rng.choice(len(fy), min(16000, len(fy)), replace=False)
    trees = np.stack([fx[pick] * 20 - W / 2 + rng.uniform(0, 20, len(pick)), fy[pick] * 20 - H / 2 + rng.uniform(0, 20, len(pick))], -1)
    trees.round().astype('<i2').tofile(OUT / 'trees.bin')

    # Zones.
    years = [json.loads((WORK / f'ndvi{y}.json').read_text()) for y in YEARS]
    named = [(p['name'], p['at']) for p in places['peaks'] + places['spots']]
    for r in places['water']:
        if r['name'] and r['name']['en'] != 'Assy':
            named += [(r['name'], p) for p in r['path']]
    assy = np.concatenate([np.array(r['path']) for r in places['water'] if r['name'] and r['name']['en'] == 'Assy'])
    out, side = [], {'N': 0, 'S': 0}
    for q in range(1, int(zones.max()) + 1):
        m = zones == q
        cy, cx = ni.center_of_mass(m)
        inner = ni.distance_transform_edt(m)
        iy, ix = np.unravel_index(np.argmax(inner - .12 * np.hypot(*(np.indices(m.shape) - np.array([cy, cx])[:, None, None]))), m.shape)
        at = [round(ix * 20 + 10 - W / 2), round(iy * 20 + 10 - H / 2)]
        closest = assy[np.argmin(np.abs(assy[:, 0] - at[0]))]
        bank = 'N' if at[1] < closest[1] else 'S'
        side[bank] += 1
        poly = max((shape(s) for s, v in shapes(m.astype('uint8'), mask=m, transform=t) if v == 1), key=lambda s: s.area)
        ring = [(x - CX, CY - y) for x, y in poly.exterior.simplify(26).coords][:-1]
        for _ in range(2):  # corner cutting makes the pixel border smooth
            ring = [p for a, b2 in zip(ring, ring[1:] + ring[:1]) for p in ((a[0] * .75 + b2[0] * .25, a[1] * .75 + b2[1] * .25), (a[0] * .25 + b2[0] * .75, a[1] * .25 + b2[1] * .75))]
        ring = LineString(ring + ring[:1]).simplify(5).coords
        ndvi = [round(float(np.nanmean(L['ndvi'][i][m])), 4) for i in range(len(YEARS))]
        name, dist = min(((n, float(np.hypot(p[0] - at[0], p[1] - at[1]))) for n, p in named), key=lambda x: x[1])
        out.append({
            'id': q, 'code': f'{bank}{side[bank]}', 'bank': bank, 'at': at, 'area': round(float(m.sum()) * .04),
            'elevation': [round(float(v)) for v in (dem[m].min(), dem[m].mean(), dem[m].max())], 'slope': round(float(L['slope'][m].mean()), 1),
            'water': [round(float(L['water'][m].mean())), round(float(L['water'][m].max()))], 'ndvi': ndvi, 'near': {**name, 'm': round(dist)},
            'ring': [[round(x), round(z)] for x, z in ring],
        })
    write = lambda name, data: (JSON_OUT / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    write('zones.json', {'years': YEARS, 'zones': out})
    write('places.json', places)
    write('meta.json', {
        'size': [W, H], 'grid': [W // STEP + 1, H // STEP + 1], 'base': BASE, 'scale': SCALE, 'crs': CRS, 'bounds': BOUNDS,
        'elevation': [round(float(dem.min())), round(float(dem.max()))], 'colour': json.loads((WORK / 'rgb2026.json').read_text()), 'scenes': years,
    })
    for f in sorted(OUT.iterdir()):
        print(f.name, round(f.stat().st_size / 1024), 'KB')
    for z in out:
        print(z['code'], z['area'], z['elevation'], z['water'], z['near'], [round(v / np.mean(z['ndvi']) * 100) for v in z['ndvi']], len(z['ring']))


if __name__ == '__main__':
    main()
