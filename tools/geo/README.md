# Map data pipeline

These scripts build everything in `public/data/` and `src/data/` from open data. Nothing on the map is drawn by hand.

| Step | Script | Input | Output |
|---|---|---|---|
| 1 | `common.py` | – | Study area, grid and download helpers |
| 2 | `vegetation.py` | Sentinel-2 L2A, 2018–2026 | Peak summer NDVI for each year |
| 3 | `zones.py` | NDVI, Copernicus DEM, OpenStreetMap | 19 analysis zones |
| 4 | `export.py` | All of the above | Files used by the app |

## Run it

```bash
python3 -m venv .venv
.venv/bin/pip install rasterio numpy scipy scikit-image shapely pyproj pillow
cd tools/geo
../../.venv/bin/python vegetation.py
../../.venv/bin/python zones.py
../../.venv/bin/python export.py
```

No account or key is needed. The first run downloads about 1 GB and takes about 20 minutes.

## Method

- **Study area:** Assy plateau, Almaty Region, 26 × 20 km, EPSG:32643.
- **Vegetation:** NDVI = (B08 − B04) / (B08 + B04). For each year the clearest eight dates between 1 July and 20 August are used. Clouds, cloud shadows and snow are removed with the scene classification layer, with an 80 m margin. The highest clear value of each 20 m pixel is kept (maximum value composite).
- **Comparable years:** only scenes with processing baseline 04.00 or newer and the reflectance offset already applied are used. Scenes of 2017 do not meet this rule, so the series starts in 2018.
- **Zones:** slope below 20°, mean NDVI above 0.4, below 2,850 m, not forest, within 3.7 km of the Assy river. Narrow side valleys are removed. The Assy and its named tributaries are natural borders. Each side is divided with k-means on position, height and vegetation.
- **Condition:** NDVI of the chosen year as a percent of the zone's own 2018–2026 average. 100% or more is good, 90–99% satisfactory, 80–89% poor, below 80% very poor.

## Limits

- The zones are **not** legal pasture borders. They are units for analysis.
- The condition thresholds are our own rule. A pasture specialist has not checked them.
- NDVI shows how green the land is. It does not show plant species, poisonous plants or biomass in kilograms.
- 2020 had few clear images (a median of four), so its values are less certain.
- Water distance uses rivers, streams and springs in OpenStreetMap. Some small streams may be missing.

## Sources and licenses

- Elevation: Copernicus DEM GLO-30. Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Satellite images: contains modified Copernicus Sentinel data 2018–2026, read from the [Earth Search](https://earth-search.aws.element84.com/v1) open catalog.
- Rivers, peaks, tracks and buildings: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, Open Database License 1.0. The derived file `src/data/places.json` is available under the same license.
