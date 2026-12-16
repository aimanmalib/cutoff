# Sources for the geometry checks

Every check Cutoff runs on a plot file is tied to a published rule or to a stated good practice. The quotes below are the
ones the app shows beside each result. They live in [`config/sources.json`](../config/sources.json), and
`tests/sources.test.ts` fails if any quote is not found word for word in the stored copy of its source under
[`docs/bukti/c3/`](bukti/c3/).

Fetched on 12 December 2026. Rules change; re-fetch before relying on a date or a limit.

## Documents

| Key | Document | Where it was read | Stored copy |
|---|---|---|---|
| `eudr` | Regulation (EU) 2023/1115, consolidated text of 18 September 2026 (amended by 2024/3234, 2025/2650 and Delegated Regulation 2026/2102) | [EUR-Lex CELEX 02023R1115-20260918](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02023R1115-20260918) | `eurlex-02023R1115-20260918-petikan.txt` |
| `faq` | European Commission, *Frequently Asked Questions, Implementation of the EU Deforestation Regulation*, version 5, April 2026 (95 pages) | [environment.ec.europa.eu](https://environment.ec.europa.eu/document/download/744919a7-8650-4850-89ad-a597268cd69e_en?filename=FAQ-UPDATE-5th-Iteration+FINAL.pdf) | `faq-v5-halaman-terpilih.txt` (pages 13, 15, 78–81, 90) |
| `geojson` | EUDR Information System, *GeoJSON File Description*, updated 17 August 2026 | [eudr.webcloud.ec.europa.eu](https://eudr.webcloud.ec.europa.eu/tracesnt/help/eudr-documentation/operator/geojson-description.html) | `geojson-file-description.txt` |
| `validation` | EUDR Information System, *Validation Rules* | [eudr.webcloud.ec.europa.eu](https://eudr.webcloud.ec.europa.eu/tracesnt/help/eudr-documentation/operator/validation-rules.html) | `validation-rules.txt` |
| `rfc7946` | RFC 7946, *The GeoJSON Format* | [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7946) | `rfc7946-3.1.1-3.1.6.txt` |
| `gfc2020` | JRC, *Global map of forest cover 2020, version 4* | [JRC Data Catalogue](https://data.jrc.ec.europa.eu/dataset/cf7c49ea-8f00-4c5a-bd40-6f25dc341580) | `jrc-gfc2020-v4-katalog.txt` |

SHA-256 of what was fetched: EUR-Lex consolidated HTML `43e43958…1331`, FAQ v5 PDF `6309ef3a…a767`, GeoJSON description HTML
`510a7993…3269`, Validation Rules HTML `60aea7de…fdbb2`, RFC 7946 text `cb52f07b…24f8`.

## Check by check

| Check | What Cutoff tests | Basis | Quote shown |
|---|---|---|---|
| G1 | Valid GeoJSON; Point, MultiPoint, Polygon or MultiPolygon only | FAQ 7.8, p. 78; GeoJSON description | “The format of the supported files in the Information System is GeoJson.” · “…geometry types of "LineString" and "MultiLineString" do not represent valid geocoordinate shapes…” |
| G2 | WGS 84, longitude then latitude, values in range | FAQ 7.8, p. 78; GeoJSON description; Validation Rules | “…WGS-84 coordinate format, with EPSG-4326 projection.” · “The order of elements must follow longitude, latitude…” · “Latitude and longitude values of coordinates must be in range.” |
| G3 | At least six decimal digits | EUDR Art. 2(28); FAQ 7.17, p. 81 | “…using at least six decimal digits” · “…fills the remaining digits with zeroes.” |
| G4 | Closed rings of four or more positions; no self-crossing; no holes | RFC 7946 §3.1.6; GeoJSON description; Validation Rules | “A linear ring is a closed LineString with four or more positions.” · “Polygons with holes (i.e., doughnut shapes) and shapes with crossing lines … are not supported and will not be processed.” |
| G5 | A point whose stated area is above 4 ha, for anything but cattle, is blocked | EUDR Art. 2(28); Validation Rules | “…more than four hectares … other than cattle, this shall be provided using polygons…” · “…higher than 4ha then the system will raise an error.” |
| G6 | Points accepted for plots up to 4 ha and for cattle establishments; a point with no area counts as 4 ha | FAQ 1.2, p. 13; Validation Rules | “Establishments where cattle are kept can be described with a single point…” · “…the value 4 (ha) is introduced by default for the area.” |
| G7 | Plot lies in the declared country of production | EUDR Annex II, point 3 | “Country of production and the geolocation of all plots of land where the relevant commodities were produced.” |
| G8 | One country per production place | FAQ 7.13, p. 79 | “…the user must enter the geolocation coordinates separately for each country, as required by Annex II, point 3, of EUDR.” |
| G9 | Duplicate plots in one set | Good practice | none |
| G10 | Overlap above 5 % between plots of different suppliers | Good practice | none |
| G11 | 25 MB per statement; 1,000 production places per product; 10,000 per statement | Validation Rules; FAQ 7.12, p. 79 | “…(presently set to 25Mb).” · “…(presently set to 1000) … (presently set to 10,000).” |
| G12 | Polygons with far more vertices than their shape needs | FAQ 7.16, p. 81 | “…providing significant corner points instead of points every 0.5 meters to approximate a line.” |
| G13 | Production date or time range filled in | EUDR Art. 9(1)(d) | “…as well as the date or time range of production” |

## What changed from the plan after reading the sources

The product plan marked four citations as unverified. Reading the official texts settled them, and four rules came out
different from what the plan assumed. Decisions D22 to D25 in [`02-DECISIONS.md`](02-DECISIONS.md) record each one.

- **Art. 2(28)** is unchanged in the consolidated text of 18 September 2026 and is now quoted (G3, G5).
- **Annex II** carries the country of production (point 3), so G7 and G8 cite it. It does **not** mention the production
  date; that duty is in **Article 9(1)(d)**, so G13 now cites Article 9.
- **RFC 7946 §3.1.6** is quoted for ring closure (G4).
- **Holes are rejected.** The Information System does not accept polygons with holes, so a hole is a G4 failure, not a
  shape to screen around.
- **MultiPoint is accepted** by the Information System, so G1 allows it; each point is checked as a point.
- **A point has an area.** The optional `Area` property (hectares) decides G5: above 4 for anything but cattle is blocked.
  With no `Area`, the Information System assumes 4 ha, which is the same 4 ha circle the forest screening already uses.
- **Six decimals.** The Information System truncates longer coordinates to six decimals and pads shorter ones with zeros.
  Two vertices that become equal after truncation are a known rejection cause, so G4 checks rings after truncation.

## Numbers on the size of the problem

The README and the deck use these figures and no others for impact. They come from two Commission documents, read on
16 December 2026 in the Council's public register; the pages are stored under [`docs/bukti/j6b/`](bukti/j6b/) and
`tests/impact.test.ts` fails if a quote is not in them or if the README, its Malay version or the deck drops a figure.

| Figure | What it counts | Document and page | Quote | Stored copy |
|---|---|---|---|---|
| 275,000 | Companies importing goods covered by the regulation (Commission estimate) | [COM(2026) 191, *Simplification review*](https://data.consilium.europa.eu/doc/document/ST-8943-2026-INIT/en/pdf), 4 May 2026, PDF p. 24 | “reduces the number of unique importing operators to 275 thousand” | `com-2026-191-petikan.txt` |
| 42 | Shipments per business per year, average without samples | [Same report](https://data.consilium.europa.eu/doc/document/ST-8943-2026-INIT/en/pdf), PDF p. 24 | “businesses handle an average of 42 shipments per year (excluding samples)” | `com-2026-191-petikan.txt` |
| EUR 60 billion | Yearly imports of wood, beef, cocoa, coffee, palm oil and soy (EUR 60,457 million, average of 2015–2019) | [SWD(2021) 326 part 1, *Impact assessment*](https://data.consilium.europa.eu/doc/document/ST-14151-2021-ADD-3/en/pdf), Table 5, PDF pp. 71–72 | “Totals (including wood) 60,457” | `swd-2021-326-petikan.txt` |

How far they go:

- **275,000** rests on the product scope in the draft Delegated Act of May 2026, not a count of companies registered in the
  Information System. It covers importers only.
- **42** is an average the Commission used for its cost model. It may not be multiplied by 275,000: one annual statement can cover
  many shipments, and the two numbers describe different populations.
- **EUR 60 billion** leaves out rubber, which the table does not list, and is older than the other two.
- No official document we found says how many plot files are refused. The README therefore names what the Information System
  refuses, with its rule (“If the commodity is not cattle and the user provided a value higher than 4ha then the system will raise
  an error.”, Validation Rules), and gives no rate.

## Dates the app may show

- Articles 3 to 13, 16 to 24, 26, 31 and 32 apply from **30 December 2026** (Art. 38(2), as amended).
- Micro and small operators established by 31 December 2024, outside the old timber regulation, follow from
  **30 June 2027** (Art. 38(3); FAQ p. 42).
- Cut-off date for “deforestation-free”: land not deforested **after 31 December 2020** (Art. 2(13)).

## What the screening may and may not say

FAQ version 5, p. 90: “GFC 2020 is not intended as definitive source of information for compliance.” and “the fact that
the geolocation provided falls within an area considered as forest does not automatically lead to a conclusion of
non-compliance.” The JRC catalogue: the maps’ “use is not mandatory, not exclusive and not legally binding.” Cutoff
therefore shows forest cover as a signal for review, never as a decision. Licence and attribution:
[`DATA-SOURCES.md`](DATA-SOURCES.md).
