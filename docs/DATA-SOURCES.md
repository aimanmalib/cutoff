# Data sources and licences

Cutoff uses two outside datasets. Neither is copied into this repository: the forest map is read live, one small image
per plot, and the country boundaries will be a simplified derivative. Both licences allow this use; the terms and the
attribution we carry are below. Copies of the pages as read on 12 December 2026 are in [`bukti/c3/`](bukti/c3/).

## JRC Global map of forest cover 2020, version 4 (GFC2020 v4)

**What Cutoff does with it.** For each plot the backend asks the JRC’s public map service for one PNG image of the
plot’s bounding box (`GetMap`, layer `gfc2020_v4`, at about 10 m per pixel), counts forest pixels inside the plot, and
stores the count, the request box, the time and the image’s SHA-256. The image itself is not shown to other users or
redistributed. Service: `https://ies-ows.jrc.ec.europa.eu/iforce/gfc2020/wms.py` (its capabilities document lists
`gfc2020_v4`, “Global forest cover 2020 (v4)”, and states no fees or access constraints; stored as
`bukti/c3/jrc-wms-getcapabilities.xml`).

**Licence, as published.**

- JRC Data Catalogue entry for version 4, every distribution including WMS: **European Union Public Licence v. 1.2**;
  access conditions **“No limitations — Anybody can directly and anonymously access the data, without being required
  to register or authenticate.”**
  ([catalogue](https://data.jrc.ec.europa.eu/dataset/cf7c49ea-8f00-4c5a-bd40-6f25dc341580); copy
  `bukti/c3/jrc-gfc2020-v4-katalog.txt`).
- JRC Forest Observations data access page: “All data are provided free-of-charge, without restriction of use.” and
  “Publications, models and data products that make use of this dataset must include proper acknowledgement, including
  citing dataset as in the following citation” ([forobs](https://forobs.jrc.ec.europa.eu/GFC); copy
  `bukti/c3/forobs-gfc-lesen.txt`).

**Our reading.** Use is permitted, free and without registration. The one obligation is acknowledgement with the
citation below. EUPL 1.2 conditions apply to distributing the work or derivatives of it; Cutoff distributes neither
the map nor its tiles, only per-plot pixel counts it computed, and it names the source wherever a count appears.
Result: the fallback in the product plan (“users attach their own screening result”) is **not needed**.

**Attribution Cutoff carries** (app result panel, README, demo site, video end card):

> Bourgoin, Clement; Achard, Frederic; Beuchle, Rene; Carboni, Silvia; Carreiras, Joao; Marinelli, Daniele;
> Rotllan-Puig, Xavier; Simonetti, Dario; Colditz, Rene (2026): Global map of forest cover 2020 - version 4. European
> Commission, Joint Research Centre [Dataset] doi: 10.2905/JRC.3KATEH8 PID:
> http://data.europa.eu/89h/cf7c49ea-8f00-4c5a-bd40-6f25dc341580

Short form where space is tight: “Forest data: JRC Global Forest Cover 2020 v4 (doi:10.2905/JRC.3KATEH8).” Every result
also carries: “Screening signal from the JRC Global Forest Cover 2020 map. Not a compliance decision.” Both strings live
in `config/sources.json` → `screening`.

**What we do not do.** No JRC, European Commission, EU or Copernicus logo, emblem or flag anywhere (app, site, video,
slides). The source is named in text only. The map is described as the JRC’s, not as an EU verdict.

## Natural Earth admin-0 boundaries (1:50m), for check G7

**Terms, as published:** “All versions of Natural Earth raster + vector map data found on this website are in the public
domain.” and “No permission is needed to use Natural Earth. Crediting the authors is unnecessary.”
([terms](https://www.naturalearthdata.com/about/terms-of-use/); copy `bukti/c3/natural-earth-terms.txt`).

We credit it anyway (“Made with Natural Earth.”) in the README and in a root `THIRD_PARTY.md`, added with the simplified
boundary file when that file ships with the engine; the file records its source version and simplification tolerance.

## Not used

No satellite imagery of our own, no paid API, no other map tiles. The demo site draws plots as SVG, not over a
third-party basemap.
