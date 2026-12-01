"""Peak summer NDVI for every year, plus a cloud-free true colour image of 2026."""
from concurrent.futures import ThreadPoolExecutor

from common import *
from scipy.ndimage import binary_dilation

RES = 20


def ndvi(day):
    out = None
    for f in day[1]:
        scl = np.nan_to_num(read([f['assets']['scl']['href']], RES, Resampling.nearest))
        red, nir = (read([f['assets'][b]['href']], RES) for b in ('red', 'nir'))
        cloudy = binary_dilation(np.isin(scl, [1, 3, 8, 9, 10]), iterations=4)
        v = (nir - red) / np.maximum(nir + red, 1)
        v[cloudy | ~np.isin(scl, [4, 5, 7]) | (red < 60) | (nir < 300)] = np.nan
        out = v if out is None else np.where(np.isnan(out), v, out)
    return out


def colour(day):
    scl = None
    bands = {}
    for f in day[1]:
        for b in ('red', 'green', 'blue', 'nir', 'scl'):
            a = read([f['assets'][b]['href']], 10, Resampling.nearest if b == 'scl' else Resampling.cubic)
            bands[b] = a if b not in bands else np.where(np.isnan(bands[b]), a, bands[b])
    cloudy = binary_dilation(np.isin(bands['scl'], [1, 3, 8, 9, 10]), iterations=5)
    return [np.where(cloudy, np.nan, bands[b]) for b in ('red', 'green', 'blue', 'nir')]


if __name__ == '__main__':
    import warnings
    warnings.filterwarnings('ignore', category=RuntimeWarning)
    for year in YEARS:
        days = sorted(scenes(f'{year}-07-01', f'{year}-08-20', 45)[:8], key=lambda d: d[0])
        with ThreadPoolExecutor(8) as pool:
            stack = np.stack(list(pool.map(ndvi, days)))
        clear = (~np.isnan(stack)).sum(0)
        np.savez_compressed(WORK / f'ndvi{year}.npz', ndvi=np.nanmax(stack, 0).astype('float32'))
        info = {'year': year, 'dates': [d for d, _ in days], 'scenes': [f['id'] for _, fs in days for f in fs], 'clear': float(np.median(clear))}
        (WORK / f'ndvi{year}.json').write_text(json.dumps(info))
        print(year, info['dates'], 'median clear images', info['clear'], 'median NDVI', round(float(np.nanmedian(np.nanmax(stack, 0))), 3))
    days = scenes('2026-07-15', '2026-08-15', 20)[:5]
    with ThreadPoolExecutor(5) as pool:
        parts = list(pool.map(colour, days))
    bands = np.stack([np.nanmedian(np.stack([p[b] for p in parts]), 0) for b in range(4)], -1)
    np.savez_compressed(WORK / 'rgb2026.npz', bands=np.nan_to_num(bands).astype('uint16'))
    (WORK / 'rgb2026.json').write_text(json.dumps([d for d, _ in days]))
    print('true colour from', [d for d, _ in days])
