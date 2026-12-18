# Third-party data and code

## Data

| What | Where in this repository | Licence | Notice |
|---|---|---|---|
| Natural Earth admin-0 countries 1:50m, v5.1.2, simplified (check G7) | `data/borders-ne50m.json`, built by `scripts/jana-sempadan.mjs` | Public domain ([terms](https://www.naturalearthdata.com/about/terms-of-use/)) | Made with Natural Earth. |
| JRC Global map of forest cover 2020, version 4 (forest screening) | Not stored; read per plot from the JRC map service | EUPL 1.2 | Bourgoin, Clement; Achard, Frederic; Beuchle, Rene; Carboni, Silvia; Carreiras, Joao; Marinelli, Daniele; Rotllan-Puig, Xavier; Simonetti, Dario; Colditz, Rene (2026): Global map of forest cover 2020 - version 4. European Commission, Joint Research Centre [Dataset] doi: 10.2905/JRC.3KATEH8 PID: http://data.europa.eu/89h/cf7c49ea-8f00-4c5a-bd40-6f25dc341580 |
| OpenStreetMap plantation outlines (measurement in `docs/REAL-DATA.md` only; not used by the app) | Not stored; `scripts/real-data/ukur.mjs` reads them from Overpass into a local cache, and `data/real-data/ringkasan.json` keeps counts only | ODbL 1.0 ([copyright](https://www.openstreetmap.org/copyright)) | © OpenStreetMap contributors. |

Terms as read, and what Cutoff does with each dataset: [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md).

## Code

Runtime dependencies are pinned in `package.json`. `fast-png` (PNG decoding for the forest screening) is MIT. The
`@forge/*` packages are Atlassian's platform libraries, used under the Atlassian Developer Terms as every Forge app does.
The geometry engine in `engine/` has no third-party dependency.
