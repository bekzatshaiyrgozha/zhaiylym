# Zhaiylym: Open Pasture Map

Zhaiylym ("pasture" in Kazakh) is a free, open source grazing planner that works without internet. It helps herding families move animals between pastures so degraded land can rest and recover.

> **Project status: working prototype.** The planner, offline mode and three languages work. The pastures on the map are fictional. Satellite data is planned and not connected yet.

## Problem

- In 2024, satellite monitoring covered 80.2 million ha of pasture in Kazakhstan. About **73%** of it had no vegetation or was in poor or very poor condition ([Bureau of National Statistics, Table 3](docs/research.md#problem-data)).
- In a study of Atyrau Region, degradation was concentrated within 3–5 km of water and settlements, while up to 40% of productive pasture was not used ([MDPI, 2025](https://www.mdpi.com/2071-1050/17/19/8869)).
- Herders need to decide where to move animals next, often without a mobile signal.

## Solution

1. The herder enters the herd and the region.
2. Zhaiylym calculates how many days each pasture can feed that herd, using the official hectares-per-animal norm.
3. It builds a rotation for the season, rests very poor land, and shows how many grazing days a repaired well would add.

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
| `npm test` | Runs the planner tests |
| `npm run build` | Creates the production version |

## How the planner works

`days = pasture area ÷ hectares the herd needs for a season × season length`

Hectares per animal come from Order No. 3-3/332 of the Minister of Agriculture of Kazakhstan, [amended by Order No. 394 in 2024](https://zakon.uchet.kz/rus/docs/V2400035462). Poor land uses the higher "degraded" norm. The prototype includes four of the order's rows. It is a planning aid, not official advice.

## Project structure

```text
src/planner.js        grazing calculations, no interface code
src/planner.test.js   tests for the calculations
src/norms.js          official norms used by the prototype
src/samplePastures.js fictional demo map
src/App.jsx           interface
src/i18n.js           Kazakh, Russian and English text
public/sw.js          offline mode
docs/                 research, course concepts and AI use
```

## Open technology

| Part | Technology | License | Status |
| --- | --- | --- | --- |
| Interface | React | MIT | In use |
| Build and tests | Vite, Vitest | MIT | In use |
| Map | SVG polygons, no map service | Own code | In use |
| Vegetation data | Copernicus Sentinel-2 | Free and open data | Planned |

The app runs in a modern browser and needs no account, app store or server database.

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
| Bekzat Shaiyrgozha | [bekzatshaiyrgozha](https://github.com/bekzatshaiyrgozha) | Project maintainer |
| Azim Chingilbayev | [AzimPP1](https://github.com/AzimPP1) | Team member, responsibilities to be confirmed |

## AI use

Claude Code was used for most of the prototype and documents. See [docs/ai-usage.md](docs/ai-usage.md).
