# Zhaiylym: Open Pasture Map

Zhaiylym ("pasture" in Kazakh) is a free, open source grazing planner that works without internet. It helps herding families move animals between pastures so degraded land can rest and recover.

![Zhaiylym: 3D map of the Assy plateau with grazing zones](docs/images/app.jpg)

> **Project status: working prototype.** One real area is included: the Assy plateau in Almaty Region, 26 × 20 km. Relief, satellite images, nine summers of vegetation data, rivers and peaks are real. The herd is an example. The zones are calculated by us and are **not legal pasture borders**. A rangeland specialist has not checked the model.

**Try it:** [zhaiylym.vercel.app](https://zhaiylym.vercel.app). Open it once with internet; after that it works offline.

## Problem

- In 2024, satellite monitoring covered 80.2 million ha of pasture in Kazakhstan. About **73%** of it had no vegetation or was in poor or very poor condition ([Bureau of National Statistics, Table 3](docs/research.md#problem-data)).
- In a study of Atyrau Region, degradation was concentrated within 3–5 km of water and settlements, while up to 40% of productive pasture was not used ([MDPI, 2025](https://www.mdpi.com/2071-1050/17/19/8869)).
- Herders need to decide where to move animals next, often without a mobile signal.

## Solution

1. The herder sees the real plateau in 3D and enters the herd.
2. Zhaiylym compares this summer's grass in each of 19 zones with that zone's own average for 2018–2026.
3. It calculates how many days each zone can feed the herd, using the official hectares-per-animal norm, and rests zones with very little grass.
4. It builds a season plan that goes to healthier and nearer zones first, and plays it on the map.
5. It repeats the plan with the grass of every real summer since 2018, so the herder sees what a bad year would mean.

The herder can always replace the satellite value with what they see on the ground.

### Example

A herd of 5,200 sheep, 560 cattle and 330 horses on the whole plateau, mountain steppe norm: the 140-day season is covered with the grass of 2026, but only **120 days** are covered with the grass of 2021. These animal numbers are an example, not a census.

![The same herd with the grass of 2021: 20 days are missing](docs/images/bad-year.jpg)

## Who it is for

Herding families, village pasture users, and local specialists who help them plan grazing.

## SDG alignment

**SDG 15, Life on Land**, especially **target 15.3** on restoring degraded land and soil.

## How to use

You need [Node.js](https://nodejs.org/) 24 and Git.

```bash
git clone https://github.com/bekzatshaiyrgozha/zhaiylym.git
cd zhaiylym
npm install
npm run dev
```

To try offline mode, run `npm run build` and `npm run preview`, open the page once, then stop the server and reload.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm test` | Runs the tests |
| `npm run build` | Creates the production version |

## How the planner works

`days = zone area ÷ hectares the herd needs for a season × season length`

Hectares per animal come from Order No. 3-3/332 of the Minister of Agriculture of Kazakhstan, [amended by Order No. 394 in 2024](https://zakon.uchet.kz/rus/docs/V2400035462), rows for the mountain pastures of Almaty Region (season of 140–160 days). Poor land uses the higher "degraded" norm.

Condition is our own rule: the zone's peak summer NDVI as a percent of its 2018–2026 average. 100% or more is good, 90–99% satisfactory, 80–89% poor, below 80% very poor. The zones, scenes, method and limits are described in [tools/geo](tools/geo/README.md). Zhaiylym is a planning aid, not official advice.

## Project structure

```text
src/planner.js      grazing calculations, no interface code
src/conditions.js   condition of each zone from real NDVI
src/track.js        where the herd is on each day of the plan
src/norms.js        official norms
src/scene/          3D terrain, models and camera
src/FlatMap.jsx     the same map without 3D, for older devices
src/data/           zones, places and list of satellite scenes
public/data/        relief, satellite image and vegetation, 2.3 MB
public/sw.js        offline mode
tools/geo/          scripts that build the data from open sources
docs/               research, course concepts and AI use
```

## Open technology and data

| Part | Source | License |
| --- | --- | --- |
| Interface | React | MIT |
| 3D map | Three.js, no map service or key | MIT |
| Build and tests | Vite, Vitest | MIT |
| Fonts | Golos Text, Literata | OFL-1.1 |
| Relief | Copernicus DEM GLO-30 | Free and open, with attribution |
| Satellite images | Sentinel-2 L2A, contains modified Copernicus Sentinel data 2018–2026 | Free and open, with attribution |
| Rivers, peaks, tracks, buildings | © OpenStreetMap contributors | ODbL 1.0 |

The app runs in a modern browser and needs no account, app store or server database. Without WebGL it opens a flat map.

## Why it is designed as a Digital Public Good

Zhaiylym is not a certified DPG. The table shows how it follows the [DPG Standard](https://www.digitalpublicgoods.net/standard).

| Indicator | Evidence |
| --- | --- |
| 1. SDG relevance | SDG 15, target 15.3 |
| 2. Open licensing | [Apache-2.0](LICENSE) |
| 3. Clear ownership | [GOVERNANCE.md](GOVERNANCE.md) |
| 4. Platform independence | Browser app built with open components |
| 5. Documentation | This README and [docs](docs/) |
| 6. Extracting data | JSON download in the app |
| 7. Privacy and laws | [PRIVACY.md](PRIVACY.md), legal check still needed |
| 8. Standards and best practices | Web standards, tests, CI and Dependabot |
| 9. Do no harm | Data stays on the device, [Code of Conduct](CODE_OF_CONDUCT.md) |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), then pick a task from [docs/first-tasks.md](docs/first-tasks.md).

## License

[Apache License 2.0](LICENSE). Anyone may use, change and share the project, including commercially, if they keep the license and notices. It also includes a patent grant.

## Team

| Member | GitHub | Role |
| --- | --- | --- |
| Bekzat Shaiyrgozha | [bekzatshaiyrgozha](https://github.com/bekzatshaiyrgozha) | Project maintainer: product, code, data and releases |
| Azim Chingilbayev | [AzimPP1](https://github.com/AzimPP1) | Research and quality: competitors, SWOT, review of Kazakh and Russian text |

## AI use

Claude Code was used for most of the prototype, the map data and the documents. See [docs/ai-usage.md](docs/ai-usage.md).
