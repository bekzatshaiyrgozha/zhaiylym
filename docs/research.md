# Research

Sources were checked on 1–2 December 2026.

## Problem data

Bureau of National Statistics of Kazakhstan, [Space monitoring data for 2024](https://stat.gov.kz/upload/iblock/b46/5jwhuo2jfnxulna4w63a5jxgj59rgzb3/%D0%90%D0%BD%D0%B0%D0%BB%D0%B8%D1%82%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9%20%D0%BC%D0%B0%D1%82%D0%B5%D1%80%D0%B8%D0%B0%D0%BB%20%D0%B0%D0%BD%D0%B3.pdf), Table 3, agricultural land:

| Condition | Hectares | Share |
| --- | ---: | ---: |
| No vegetation | 355,366 | 0.4% |
| Very poor | 23,403,489 | 29.2% |
| Poor | 35,046,716 | 43.7% |
| Satisfactory | 17,247,984 | 21.5% |
| Good | 3,881,342 | 4.8% |
| Excellent | 238,338 | 0.3% |
| **Total** | **80,173,235** | **100%** |

The first three rows are 58.8 million ha, or 73%. The classes come from vegetation indices, so they also reflect weather in 2024 and not only grazing.

- Degraded area is reported differently: more than 27 million ha by 2023 (Ministry of Agriculture, cited in [this Atyrau study](https://www.mdpi.com/2071-1050/17/19/8869)) and 48 million ha of degraded land over the past hundred years ([FAO, 2020](https://www.fao.org/europe/news/detail/Kazakhstan-works-toward-securing-precious-pastures-for-future-generations/en)). The definitions differ, so we do not combine them.
- The same Atyrau study reports hotspots within 3–5 km of water and settlements and up to 40% of productive pasture unused. This is one region, not the whole country.

## Competitors and alternatives

| Tool | What it does well | Gap for a Kazakh herder |
| --- | --- | --- |
| [pasture.gharysh.kz](https://pasture.gharysh.kz/) | Shows national satellite monitoring of pasture condition | A monitoring map; we found no family rotation planner |
| [PastureMap](https://pasturemap.com/) | Mature commercial grazing and herd software | Paid, from $10 a month; not tied to Kazakhstan's norms |
| [Rangeland Analysis Platform](https://rangelands.app/) | Free satellite vegetation data | Covers the United States |
| [farmOS](https://www.digitalpublicgoods.net/r/farmos) | Verified DPG, GPL-2.0, broad farm records | A general farm record system, needs a server |
| [LandPKS](https://landpotential.org/about) | Free, open source, AGPL-3.0, soil identification | Focused on soil, not on moving herds |

We did not test every feature of these tools. "Gap" means we did not find the feature in public materials.

## Positioning

For herding families who need to decide where to graze next, Zhaiylym is an open grazing planner that works offline, uses Kazakhstan's official norms, and keeps herd data on the phone.

## SWOT

| Strengths | Weaknesses |
| --- | --- |
| Works offline; three languages; official norms; private by design; open license | Fictional map; four norm rows; not tested with herders; small team; simple model |

| Opportunities | Threats |
| --- | --- |
| Free Sentinel-2 data; pasture restoration projects; cooperation with akimats and universities | State services may add planning; herders may prefer advice by phone; wrong data could lead to bad decisions |

## Not done yet

No interviews or field tests were carried out. Before real use, the model needs review by a rangeland specialist and testing with herders.
