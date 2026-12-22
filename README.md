<p align="center"><img src="docs/readme/logo.png" width="112" height="112" alt="Cutoff logo: four map pixels, one of them orange"></p>

<h1 align="center">Cutoff</h1>

<p align="center"><a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-181818" alt="License: MIT"></a> <img src="https://img.shields.io/badge/Atlassian%20Forge-Jira%20app-181818" alt="Atlassian Forge Jira app"> <img src="https://img.shields.io/badge/Codegeist%202026-Apps%20for%20Specialized%20Industries-ff2f00" alt="Codegeist 2026: Apps for Specialized Industries"></p>

<p align="center"><b>Check the plot files behind an EU-bound commodity shipment, in Jira.</b> · <i>Semak fail plot di sebalik penghantaran komoditi ke EU, dalam Jira.</i><br>
<a href="https://cutoff.sasateguh.com"><b>live demo</b></a> · <a href="https://youtu.be/v98fnBvDgAw">▶︎ video, 173 s</a> · <a href="docs/JUDGES.md">guide for judges</a> · <a href="docs/deck.pdf">slides (PDF)</a> · <a href="README.ms.md">Bahasa Melayu</a><br>
Built in Malaysia by <a href="https://aimanmalib.com">Aiman Malib</a> · <a href="https://sasateguh.com">Sasa Teguh</a></p>

Screening a 5 ha plot against the 2020 forest map took 1.2 s (p95 of 20 plots, run inside Forge), and 40 ms from the cache.

<p align="center"><img src="docs/readme/forest-check.png" width="860" alt="The Cutoff page in Jira after a pasted plot file: 30 % of the plot was forest on 31 December 2020, drawn over the forest pixels, with the decision Needs review"></p>

Cutoff is a Jira app for teams that ship cocoa, coffee, palm oil, rubber, soya, wood or cattle products to the EU, built for
**Codegeist 2026** (category Apps for Specialized Industries). It reads the plot coordinates suppliers send, says what is wrong with
them, and puts one decision on the shipment's work item: `Evidence complete`, `Needs review` or `Blocked`.

## Judging quick start

**In the browser (2 minutes):** open [cutoff.sasateguh.com/try](https://cutoff.sasateguh.com/try), pick an example and select
**Check plots**. It runs the app's own engine; no login, nothing is uploaded.

**In Jira (about 10 minutes):** follow [`docs/JUDGES.md`](docs/JUDGES.md). Open the install link on the submission page, go to
*Apps → Cutoff* and select **Load sample**. You get five shipments and 40 made-up plots; the guide lists the decision each one should
show. Rovo, Teamwork Graph and the workflow rules are optional steps at the end.

## The problem

From 30 December 2026 the EU Deforestation Regulation asks whoever places these goods on the EU market for the location of every plot
they came from (micro and small operators follow on 30 June 2027). The Commission estimates that about **275,000 companies** import
them, and that a business handles **42 shipments a year** on average. Six of the seven commodities alone came to about
**EUR 60 billion** of imports a year ([figures, pages and limits](docs/SOURCES.md#numbers-on-the-size-of-the-problem)).

The files arrive from many suppliers, and the mistakes look small: a single point for a 6 ha farm, latitude and
longitude swapped, an outline that crosses itself, coordinates rounded to five digits. The EU's Information System refuses some of
them, such as a point above 4 ha for anything but cattle. Others pass and describe the wrong land. Either way somebody finds out late, when the shipment should already be moving.

## What Cutoff does

1. **Checks the file.** Paste or upload GeoJSON (up to 25 MB). Thirteen geometry checks run in the browser, each with a reason, a fix
   and the rule it comes from, quoted.
2. **Looks at the forest map.** For each plot with usable geometry, Cutoff reads the JRC Global Forest Cover 2020 map at about 10 m per
   pixel and counts the forest pixels inside the outline.
3. **Decides on the work item.** The Cutoff panel shows one decision for the shipment, every reason behind it and who has to act: the
   supplier or your own compliance team.
4. **Turns reasons into work.** **Create follow-up tasks** lists the sub-tasks first and creates them after you confirm.
5. **Exports clean files.** One GeoJSON file per country of production, plus an evidence summary to print. Blocked plots stay out.

<p align="center"><img src="docs/readme/panel-blocked.png" width="720" alt="The Cutoff panel on work item CUT-4 in Jira, a palm oil shipment: Blocked, because a point declares 6 ha and another plot's outline crosses itself; the supplier acts on both"></p>

### The checks

| Check | What it catches |
|---|---|
| G1, G2 | Broken JSON, unsupported geometry types, projected metres instead of degrees, values out of range |
| G3 | Fewer than six decimal digits |
| G4 | Rings that do not close, crossing outlines, holes, points that merge once cut to six decimals |
| G5, G6 | A point where a polygon is required (above 4 ha, except for cattle), or a point with no area |
| G7, G8 | Plots outside the declared country, swapped latitude and longitude, several countries in one file |
| G9, G10 | The same plot twice, or land claimed by two suppliers |
| G11 to G13 | Information System size limits, far too many vertices, no production date |

[`docs/CHECKS.md`](docs/CHECKS.md) has every message and threshold, and [`docs/SOURCES.md`](docs/SOURCES.md) says where each quote was
read. Thresholds live in [`config/rules.json`](config/rules.json), not in code.

### Also in the app

- **Rovo agent:** ask *Which shipments are blocked and why?* or *What is missing from this supplier?* It answers from the same stored
  decisions as the panel, and only about work items you can see.
- **MCP server:** the agent's four reading actions are also MCP tools (*Cutoff plot checks*) for custom Rovo agents and, once a
  site admin turns them on, for MCP clients signed in as you. Creating sub-tasks stays with the agent, which asks first.
- **Teamwork Graph connector:** one searchable document per plot set, without coordinates, plot names or people. An org admin switches
  it on ([`docs/CONNECTOR.md`](docs/CONNECTOR.md)).
- **Related work from Teamwork Graph:** the panel lists the sub-tasks of a shipment with their Jira status, read from the Teamwork
  Graph API as you, so it only shows what you can see.
- **Workflow rules:** an admin can stop a transition, for example to *Done*, while a shipment is `Blocked`, or until it is
  `Evidence complete`. Jira shows which problem holds it. Sub-tasks always pass.
- **Admin page:** the forest threshold, the map layer and the activity list.
- **English and Bahasa Melayu**, and the light or dark theme Jira is using.

<p align="center"><img src="docs/readme/panel-blocked-dark.png" width="640" alt="The same Blocked panel on CUT-4 with Jira in the dark theme"></p>

## Run it from source

You need Node 22, and 22.23.4 or later for the Forge CLI, which comes with the dev dependencies.

```bash
git clone https://github.com/aimanmalib/cutoff.git && cd cutoff
npm ci
npm run pratonton                # the app's screens at http://127.0.0.1:4320/, no Atlassian account needed
```

To put it on your own Jira site:

```bash
npx forge register "Cutoff"      # once, in your own Developer Space
node scripts/bina.mjs            # resolvers to dist/, screens to static/*/build
npx forge deploy -e development
npx forge install -e development # choose your Jira site
```

## How it is built

- `engine/` is plain TypeScript with no Forge and no browser code. The app, the demo site and the tests all use it.
- `src/` holds the Forge resolvers: forest screening, shipment decisions, sample data, the Rovo actions, the graph connector and the workflow rules.
- `static/` holds the Jira page, the work item panel and the admin page (React with Atlassian Design System tokens).
- Plot sets, decisions and evidence notes are stored in Forge SQL on your own site. The one outside address the app may call is the JRC
  map service.
- `site/` is the demo site, with [its own README](site/README.md).

## Judging criteria: where to look

| Criterion | Where to see it |
|---|---|
| Technological Implementation | `engine/` and its golden files in `tests/emas/`, the forest pixel count in `src/screening/`, Forge SQL, five Rovo actions (four also served as a Forge MCP server), the graph connector, two workflow rules |
| Design | One decision first, then the reasons; a word and a shape for each decision, never colour alone; both Jira themes |
| Potential Impact | The regulation applies from 30 December 2026, and plot locations are part of what it asks for; the same engine run on real mapped plantation outlines ([`docs/REAL-DATA.md`](docs/REAL-DATA.md)) |
| Innovation/Idea | The official forest map under each plot, inside the work item where the shipment is already tracked. A general tree-cover map sees trees on 733 of our 740 test outlines; this map flags 42. On 22 December 2026 we searched the Atlassian Marketplace for "EUDR" and "deforestation": no listing had either word in its name or tagline. |
| Presentation | The [video](https://youtu.be/v98fnBvDgAw), the [slides](docs/deck.pdf) and [`docs/JUDGES.md`](docs/JUDGES.md) |

## Tests and results

- `npx vitest run`: 611 tests in 49 files pass on 22 December 2026. A run on a clean copy of the repo printed «Test Files 49 passed (49)» and «Tests 611 passed (611)». They cover the engine, the forest pixel count, storage, decisions,
  the sample data, the Rovo answers and MCP tools, the connector and the workflow rules.
- `tests/emas/` holds one plot file for each way a file can fail, with the expected answer beside it.
- Engine accuracy, measured by `node scripts/ukur-ketepatan.mjs` on seeded synthetic plots in 20 producing countries: 31 / 32 ways
  to fail caught in every file they were planted in (2 155 / 2 156 files), and 0 / 541 valid files wrongly Blocked. The one partial
  miss and the method are in [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md#engine-accuracy-pelan-j6a).
- Real outlines, measured by `node scripts/real-data/ukur.mjs`: On 740 plantation outlines mapped on OpenStreetMap in 3 producing
  countries, the same engine answered Blocked for 0, Needs review for 48 and Evidence complete for 692; 42 (5.7 %) overlap forest
  on the 2020 map. These are mapped outlines, not plots declared by suppliers. Method, per-check counts and attribution
  (© OpenStreetMap contributors, ODbL): [`docs/REAL-DATA.md`](docs/REAL-DATA.md).
- We ran a second map from another team over the same 740 outlines (ESA WorldCover 2020, method frozen before the run). It
  sees tree cover on 733 of them, because it counts plantation trees as trees. The JRC forest map does not, and flags 42.
  WorldCover sees tree cover on 41 of those 42. Method and every outline:
  [`docs/INDEPENDENT-CHECK.md`](docs/INDEPENDENT-CHECK.md).
- `bash scripts/gerbang-ujian.sh` is the full gate: types, unit tests, language files, manifest, then browser tests of the app and the
  site in WebKit (iPhone 13) and Chromium. CI runs it, and checks the script itself under bash 3.2, the shell macOS ships.
- Forest screening from the Forge runtime, 13 December 2026, 20 plots of 5 ha: 20 of 20 answered. Method and figures:
  [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md).

## Limits

- Cutoff does not make a compliance decision. The forest result is a screening signal from one official map; forest in 2020 means a
  person should look at the evidence, not that the plot breaks the rule.
- It does not submit to the EU Information System. You upload the exported files yourself.
- The map shows where forest stood on 31 December 2020. Cutoff does not look for clearing after that date.
- Country outlines are simplified, so a plot close to a border can be sent to review when it is fine.
- If the map service does not answer, the plot needs review until you run it again.
- The sample plots are synthetic shapes with fictional suppliers. They do not represent real farms or companies.
- The demo site checks geometry anywhere, but forest only inside one recorded map window. In Jira the map is read live.

## Data and credits

Forest data: JRC Global Forest Cover 2020 v4
([doi:10.2905/JRC.3KATEH8](https://data.jrc.ec.europa.eu/dataset/cf7c49ea-8f00-4c5a-bd40-6f25dc341580)), European Commission, Joint
Research Centre. Country outlines: made with Natural Earth. The full citation and the terms are in
[`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md). Cutoff is not affiliated with or endorsed by the European Commission.

### Third-party code

[`THIRD_PARTY.md`](THIRD_PARTY.md) lists the libraries and data Cutoff uses. The geometry engine has no third-party dependency.

Found a problem? See [`CONTRIBUTING.md`](CONTRIBUTING.md), or [`SECURITY.md`](SECURITY.md) for anything sensitive.

## Work with Sasa Teguh

I built this project. I run [Sasa Teguh](https://sasateguh.com), a studio in Malaysia that builds websites found on Google and in AI answers, and sets up systems like this one for businesses.

[Book a call](https://sasateguh.com/book) · hello@sasateguh.com · [More from Sasa Teguh](https://github.com/sasateguh)

## License

[MIT](LICENSE).
