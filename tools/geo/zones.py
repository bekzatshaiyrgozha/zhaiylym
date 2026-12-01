"""Divide the grazing land of the plateau into analysis zones. These are not legal borders."""
from common import *
from pyproj import Transformer
from rasterio.features import rasterize
from scipy import ndimage as ni
from scipy.cluster.vq import kmeans2
from skimage.morphology import remove_small_holes

RES = 20
TO_UTM = Transformer.from_crs('EPSG:4326', CRS, always_xy=True)


def smooth(a, s):
    return ni.gaussian_filter(a.astype(float), s)


def coords(e):
    return [TO_UTM.transform(p['lon'], p['lat']) for p in e.get('geometry') or [e]]


def burn(elements, w, h, t):
    shapes = [({'type': 'LineString', 'coordinates': coords(e)} if len(coords(e)) > 1 else {'type': 'Point', 'coordinates': coords(e)[0]}, 1) for e in elements]
    return rasterize(shapes, (h, w), transform=t, all_touched=True) > 0


def layers():
    w, h, t = grid(RES)
    dem = read(DEM, RES, Resampling.cubic, -9999)
    gy, gx = np.gradient(smooth(dem, 1.5), RES)
    ndvi = np.stack([np.load(WORK / f'ndvi{y}.npz')['ndvi'] for y in YEARS])
    bands = np.load(WORK / 'rgb2026.npz')['bands'].astype(float)
    half = bands.reshape(h, 2, w, 2, 4).mean((1, 3))
    water = [e for e in osm() if e['tags'].get('waterway') in ('river', 'stream') or e['tags'].get('natural') == 'spring']
    rivers = [e for e in water if e['tags'].get('waterway') == 'river']
    mean = np.nan_to_num(np.nanmean(ndvi, 0), nan=0)
    far = lambda items: ni.distance_transform_edt(~burn(items, w, h, t)) * RES
    return {
        'dem': dem, 'slope': np.degrees(np.arctan(np.hypot(gx, gy))), 'ndvi': ndvi, 'mean': mean,
        'forest': (ni.uniform_filter(half[..., 0], 3) < 420) & (ni.uniform_filter(half[..., 3], 3) < 2300) & (mean > .6),
        'water': far(water), 'river': far(rivers), 'assy': far([e for e in rivers if e['tags'].get('name') == 'Асы']),
    }


def build(L, target=820, smallest=300):
    h, w = L['dem'].shape
    yy, xx = np.mgrid[:h, :w]
    ok = (ni.median_filter(L['slope'], 7) < 20) & (L['mean'] > .4) & ~L['forest'] & (L['dem'] < 2850) & (L['assy'] < 3700)
    ok &= (yy > 8) & (yy < h - 8) & (xx > 14) & (xx < w - 10)
    ok = remove_small_holes(ni.binary_closing(ni.binary_opening(ok, iterations=2), iterations=3), max_size=900) & ~ni.binary_dilation(L['forest'])
    ok = ni.binary_opening(ok, structure=np.ones((3, 3)), iterations=9)
    ok = smooth(ok, 5) > .5
    ok &= (L['assy'] > 44) & (L['river'] > 44)  # rivers are natural borders
    parts, n = ni.label(ok)
    feature = np.stack([xx * .02, yy * .02, smooth(L['mean'], 8) * 14, smooth(L['dem'], 8) / 170], -1)
    raw, count = np.zeros((h, w), int), 0
    for i in range(1, n + 1):
        m = parts == i
        area = m.sum() * RES * RES / 1e4
        if area < smallest:
            continue
        k = max(1, round(area / target))
        label = kmeans2(feature[m], k, iter=60, minit='++', seed=11)[1] if k > 1 else np.zeros(m.sum(), int)
        raw[m] = label + count + 1
        count += k
    vote, zones = np.full((h, w), -1.), np.zeros((h, w), int)
    for i in range(1, count + 1):
        g = smooth(raw == i, 7)
        better = (g > vote) & (parts == np.bincount(parts[raw == i]).argmax())
        vote[better], zones[better] = g[better], i
    out, kept = np.zeros((h, w), 'uint8'), []
    for i in range(1, count + 1):
        pieces, n = ni.label(zones == i)
        big = pieces == 1 + np.argmax(ni.sum(zones == i, pieces, range(1, n + 1))) if n else zones < 0
        if big.sum() * RES * RES / 1e4 >= smallest:
            kept.append(big)
    for q, m in enumerate(sorted(kept, key=lambda m: ni.center_of_mass(m)[1]), 1):
        out[m] = q
    return out


if __name__ == '__main__':
    L = layers()
    zones = build(L)
    np.savez_compressed(WORK / 'layers.npz', **L)
    np.save(WORK / 'zones.npy', zones)
    for q in range(1, zones.max() + 1):
        m = zones == q
        print(q, round(m.sum() * .04), 'ha', round(float(L['dem'][m].mean())), 'm')
