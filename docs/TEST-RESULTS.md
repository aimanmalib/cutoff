# Cutoff — test results (live measurements)

## H4 — forest screening from the Forge runtime (PELAN C5h, 13 Dec 2026)

Target (PRD §3 H4): one 5 ha plot screened in ≤ 8 s at p95; the same geometry again from the cache in ≤ 1 s.

Setup: `forge deploy -e development` (commit `e838bcb`, app 3.x, site `one-atlas-asus`). Development-only webtrigger
`cutoff-p0-screen` (`src/index.ts` → `src/screening/p0-screen.ts`) builds one synthetic 5 ha square per call from
`config/p0-screen.json` (20 public map coordinates, shifted by a seed so every run is new geometry) and runs `screenPlot`
with Forge `fetch` and the Forge SQL cache (`screening_cache`). Removed before production (J2) with the other `cutoff-p0-*`.

```
node scripts/p0-h4.mjs docs/bukti/c5h/h4.jsonl 40000,50000,54000   # URL in ~/.config/cutoff/p0-screen.url (0600)
npx forge logs -e development -s 15m -n 200 | grep '"event":"p0.screen"'   # → docs/bukti/c5h/forge-logs.txt
```

| Run (seed 797133795, 20 plots, one call each) | OK | From cache | p95 in function | max in function | p95 round trip from host |
|---|---|---|---|---|---|
| Cold: new geometry, map read | 20 / 20 | 0 | **1 153 ms** | 1 190 ms | 2 384 ms |
| Warm: same geometry again | 20 / 20 | 20 | **40 ms** | 83 ms | 882 ms |

- **H4 passes:** cold p95 1.2 s ≤ 8 s; cache p95 40 ms in the function, 0.88 s including the host ↔ Atlassian round trip ≤ 1 s.
- Every plot: 34–45 px image at ≈ 10 m/pixel, ≈ 500 pixel centres inside (5 ha / 100 m²), one attempt, no retry.
  Signals: 14 × `none`, 6 × `forest` (shares 0.12–1.0). Raw rows: `docs/bukti/c5h/h4.jsonl`.
- First attempt (`docs/bukti/c5h/h4-cuba1-tiada-jadual.jsonl`): every screening call HTTP 424 — table `screening_cache`
  missing. A minor `forge deploy` updates the installation **without** an `avi:forge:upgraded:app` event, so migration v007
  never ran. Fixed by `schemaGuard` (D33); run 2 above is after the fix.

### Function time limit (D32 → D34)

| Call | Wait inside function | Result |
|---|---|---|
| webtrigger `?hold=` | 10 / 24 / 30 / 40 / 50 / 54 s | HTTP 200 |
| webtrigger `?hold=` | 56 s | HTTP 424 (stopped) |

Measured webtrigger limit ≈ 55 s = documented «Runtime seconds (web trigger …) 55»
(developer.atlassian.com/platform/forge/limits-invocation/). The same page gives **25 s** for user-led invocations
(UI resolvers), and 900 s with `timeoutSeconds` only for async event consumers and scheduled triggers. Worst case of
`screenPlot` = `timeoutMs × attempts` = 40 s → does not fit one resolver call; see D34.

<!-- accuracy:start (scripts/ukur-ketepatan.mjs) -->
## Engine accuracy (PELAN J6a)

**31 / 32 failure reasons caught in every file they were planted in (2 155 / 2 156 files); valid plot files wrongly Blocked: 0 / 541.**

Method: `node scripts/ukur-ketepatan.mjs` draws a seeded corpus (seed 20261216, `config/accuracy.json`) of SYNTHETIC plot files inside
20 producing countries, then plants each failure reason of `config/rules.json` → `geometry.outcomes` (PRD §5.3) into copies the
way it happens in real exports (truncated upload, swapped axes, projected metres, open ring, two vertices one after six decimals,
a point for a large plot, the wrong country declared, a plot listed twice, two growers on the same land, statement limits, a GPS
trace, no production period). A reason counts as caught only when the engine reports it with its configured outcome and the
file verdict is at least that severe; it is listed as fully caught when every planted file AND every golden file of
`tests/emas/` that names it agree, and no file of a non-blocking reason came back Blocked. «Inside the country» is judged on the
same Natural Earth outline the engine uses, so these numbers measure the checks, not the outline. The forest screening (PRD §5.4)
is not part of this run; its live measurement is H4 above. Each miss names its file and is explained under the table.
`tests/ketepatan.test.ts` fails when this block is stale.

| Reason | Outcome | Planted files caught | Golden files caught | Non-blocking reason, file Blocked |
|---|---|---|---|---|
| `G1.invalidJson` | blocked | 60 / 60 | 1 / 1 | — |
| `G1.notGeoJson` | blocked | 60 / 60 | 1 / 1 | — |
| `G1.badType` | blocked | 60 / 60 | 1 / 1 | — |
| `G1.noFeatures` | blocked | 60 / 60 | 1 / 1 | — |
| `G1.badCoordinates` | blocked | 120 / 120 | 1 / 1 | — |
| `G2.outOfRange` | blocked | 60 / 60 | 1 / 1 | — |
| `G2.projected` | blocked | 120 / 120 | 1 / 1 | — |
| `G2.swappedRange` | blocked | 32 / 32 | 1 / 1 | — |
| `G3.fewDecimals` | warn | 120 / 120 | 1 / 1 | 0 |
| `G4.hole` | blocked | 60 / 60 | 1 / 1 | — |
| `G4.tooFew` | blocked | 60 / 60 | 1 / 1 | — |
| `G4.open` | blocked | 60 / 60 | 1 / 1 | — |
| `G4.duplicateAfterTruncation` | blocked | 60 / 60 | 1 / 1 | — |
| `G4.selfCrossing` | blocked | 60 / 60 | 2 / 2 | — |
| `G4.zeroArea` | blocked | 60 / 60 | 1 / 1 | — |
| `G5.pointTooLarge` | blocked | 60 / 60 | 1 / 1 | — |
| `G5.pointTooSmall` | blocked | 60 / 60 | 1 / 1 | — |
| `G5.areaNotNumber` | blocked | 60 / 60 | 1 / 1 | — |
| `G6.assumedArea` | note | 60 / 60 | 1 / 1 | 0 |
| `G6.cattlePoint` | note | 60 / 60 | 1 / 1 | 0 |
| `G7.noCountry` | review | 60 / 60 | 1 / 1 | 0 |
| `G7.unknownCountry` | blocked | 60 / 60 | 1 / 1 | — |
| `G7.outside` | blocked | 59 / 60 (`CM-0-polygon:G7.outside`) | 1 / 1 | — |
| `G7.nearBorder` | review | 60 / 60 | 2 / 2 | 0 |
| `G7.swapped` | blocked | 84 / 84 | 1 / 1 | — |
| `G8.mixedCountries` | blocked | 20 / 20 | 1 / 1 | — |
| `G9.duplicate` | warn | 120 / 120 | 1 / 1 | 0 |
| `G10.overlap` | review | 60 / 60 | 1 / 1 | 0 |
| `G11.nearLimit` | warn | 80 / 80 | 1 / 1 | 0 |
| `G11.overLimit` | blocked | 80 / 80 | 1 / 1 | — |
| `G12.dense` | note | 60 / 60 | 1 / 1 | 0 |
| `G13.noPeriod` | review | 60 / 60 | 1 / 1 | 0 |

Miss `G7.outside` — a plot declared for a neighbouring country whose swapped coordinates fall inside that neighbour (Cameroon declared as Nigeria) is still Blocked, but with the «look swapped» reason: from the file alone both readings fit.

Limit — 4 files with latitude and longitude exchanged that still land inside the declared country (where the two ranges overlap, e.g. Nigeria, Cameroon): no check on the file alone can see them, so they are not counted above. Verdicts: 4 pass.

Valid files: 541 (662 plots). Plot verdicts: 542 pass, 120 note, 0 warn, 0 review, 0 blocked.

| Valid file | Files | Blocked |
|---|---|---|
| Polygon, 6 decimals, counter-clockwise | 60 | 0 |
| Same polygon, clockwise | 60 | 0 |
| Same polygon, 9 decimals | 60 | 0 |
| MultiPolygon, two parts | 60 | 0 |
| Point with `Area` ≤ 4 ha | 60 | 0 |
| Point without `Area` (4 ha assumed) | 60 | 0 |
| Cattle point with `Area` > 4 ha | 60 | 0 |
| Three adjoining plots of three growers (shared edges) | 60 | 0 |
| 0.5–2 km outside the simplified country outline | 60 | 0 |
| Golden file `g00-clean-cocoa-ci` | 1 | 0 |
<!-- accuracy:end -->

## H1 — install link to first decision (PELAN J2, J2h 3)

Target (PRD §3 H1): ≤ 3 minutes and ≤ 6 clicks from the install link to the first decision, on the SECOND site.

| Run | Date (UTC) | Build | Time | Clicks | Result | Evidence |
|---|---|---|---|---|---|---|
| 1 | 16 Dec 2026 17:17–17:21 | production 3.1.0 | 3 min 31 s | 10 | not met | `docs/bukti/h1/catatan-larian-1.txt` |
| 2 | 17 Dec 2026 04:59–05:02 | production 3.3.0 | 3 min 21 s | 9 | not met | `docs/bukti/h1/catatan-larian-2.txt` |
| 3 | 17 Dec 2026 12:25–12:29 | production 3.8.0 | 4 min 25 s | 7 | not met | `docs/bukti/h1/catatan-larian-3.txt` |

Run 1 broke down as 4 clicks in the Atlassian install flow (Get app, site picker, site, Install) and 64 s waiting for
Atlassian to install, 3 clicks in Cutoff (Apps, Cutoff, Load sample), and 3 to reach the panel (CUT-1, *View app actions*,
Cutoff). Its three findings were fixed in H1p (D66). The click floor of this route is 10 (D69).

Run 2 was timed by a scripted browser, which adds about 5–10 s before each click. It spent 63 s waiting for Atlassian to
install and about 31 s on page loads; the site picker opened from the keyboard, so the Atlassian flow took 3 clicks. It
had no errors and no consent screen beyond the install dialog. *Remove sample* followed by *Load sample* on the installed
app gave CUT-1..5 again with the same 2 / 1 / 2 decisions and no error (the D69 fix); the restored project also brings back
the old sub-tasks CUT-6..8 (PELAN C9s). Jira remembers an added issue panel as an issue property named after the app,
environment and module (`docs/bukti/h1/panel-property.txt`), so *Load sample* can open the panel on CUT-1..5 itself and
remove the last two clicks (PELAN H1f).

Since H1f (D85), *Load sample* writes that property, as the user, on each sample work item where it is absent. Measured on
the second site with a temporary project (`scripts/ukur-contoh-jira.ts --panel=<environment>`): 5 of 5 work items carry the
panel property and the flag after the first load; a load after *Remove sample* finds them and writes nothing
(`docs/bukti/h1f/ukur-rest.txt`). Whether Jira then shows the panel without a click was run 3's to time.

Run 3 stopped at the decision on CUT-4 (runs 1 and 2 stopped at CUT-1). It took 7 clicks, two fewer than run 2, with one
key press and the site address typed. It had no errors. About 73 s went on waiting for Atlassian to install and about 40 s
on the scripted browser closing its own tabs between two clicks; the raw time stands in the table. *Load sample* answered
in 4 s and the panel showed the decision 15 s after CUT-4 was selected.

The panel on CUT-4 was there without *View app actions*, but that is not proof that *Load sample* opened it. The property on
CUT-1, CUT-3 and CUT-4 is dated 16 December, when run 1 added those panels by hand, and came back with the project from the
Jira trash. Only CUT-2 and CUT-5 carry a property written by the load in run 3 (`docs/bukti/h1/panel-larian-3.txt`), and
run 3 did not open either of them.

That check was made on 17 Dec 2026 at 20:54–20:56 UTC (PELAN H1v, `docs/bukti/h1/catatan-h1v.txt`): the two work items
were opened by URL only, with no click on the page and no *View app actions*. Both showed the Cutoff section with its
decision under the description: CUT-5 *Blocked* (GFG-001, latitude and longitude look swapped) and CUT-2 *Evidence
complete*. The panel frame was taller than 200 px about 17 s after the page load began. So *Load sample* does open the
panel on a new site, and the two clicks it saves are measured. The judges' guide still names *View app actions* as the
fallback, for a work item a judge creates by hand.

On the same visit *Related work* read Teamwork Graph four times without an error: CUT-3 listed its three sub-tasks
CUT-6..8, CUT-2 and CUT-5 have none. The two errors logged during run 3 (12:29 UTC, minutes after *Load sample* brought
the project back) came before the panel kept their details (R2e, D97), and have not been seen since
(`docs/bukti/h1/h1v-log.txt`). If they return, the panel names the part Teamwork Graph did not answer instead of saying
there is no related work, and the log keeps the path, message and code.

## H2 — the sample on a real site (PELAN J2h 3)

`scripts/ukur-h2.ts` reads the sample project over REST (read only) and compares every work item with what *Load sample*
writes (`src/sample-text.ts` over `data/sample.json`) and with the plots column of the table in `docs/JUDGES.md`.

| Site | Read (UTC) | Shipment work items | Text = Load sample | Plots = JUDGES (8 / 7 / 13 / 6 / 6) | Sub-tasks | Result |
|---|---|---|---|---|---|---|
| sasateguh-dev (production, loaded by the judge run) | 16 Dec 2026 21:08 | 5 | 5 / 5 | 5 / 5 | CUT-6..8 under CUT-3 | PASS |
| one-atlas-asus (development) | 16 Dec 2026 21:08 | 5 | 5 / 5 | 5 / 5 | CUT-6..8 under CUT-3 | PASS |

The decisions on the panel (2 Evidence complete, 1 Needs review, 2 Blocked) were read in judge run 1. Production log for the
day (`forge logs -e production --since 1d`): 26 lines, all INFO, every call `error:null`, *Load sample* 7.6 s
(`docs/bukti/j2h/h2/`). That *Remove sample* leaves the site as it was is measured in H5 below.

## H5 — golden path five times (PELAN J2h 3, H5r)

`scripts/ukur-contoh-jira.ts --key=CUH` runs the app's own sample code (memory storage) against the real Jira: Load sample
→ Remove sample → Load sample (the SAME work items must come back with the decisions in `data/sample.json`) → Remove
sample → the temporary project is gone.

| Site | Runs | Passed | Notes |
|---|---|---|---|
| sasateguh-dev | 5 | 5 | Jira's post-restore 404 seen in 5 / 5, absorbed by one retry |
| one-atlas-asus | 5 | 5 | post-restore 404 seen in 1 / 5 |
| sasateguh-dev, again after the panel change (17 Dec 11:10 UTC) | 5 | 5 | first Load also opens the Cutoff panel on all five work items; Load after Remove writes nothing; post-restore 404 seen in 5 / 5, absorbed by one retry |
| one-atlas-asus, again on the production code (17 Dec 13:42 UTC) | 5 | 5 | same result, panel property included; post-restore 404 seen in 3 / 5, absorbed by one retry; the sample project CUT on that site reads the same before and after |

What this does not cover: the runs keep the app's own records in memory, so Forge SQL and the buttons in Jira are not
exercised five times in a row. *Load sample* in the installed app is covered by the judge runs in H1.

Before the fix the second *Load sample* failed 2 / 2 with `work items: HTTP 404`: for under a second after a project
leaves the Jira trash, `issue/bulkfetch` answers 404. Fixed in `src/jira-sample.ts` (retry from `config/sample.json` →
`readRetry`), test `tests/sample/jira-sample.test.ts`, deployed as dev 6.4.0 + production 3.3.0. Logs: `docs/bukti/h5/`.

### A fresh install over an existing sample project (17 Dec 2026 13:27 UTC)

On one-atlas-asus the development install was removed and production installed in its place, so the app starts with an
empty database while the project CUT is still there. `scripts/ukur-contoh-jira.ts --adopt` ran the app's *Load sample* with
empty storage against that project and refused every write to Jira: CUT-1 to CUT-5 were taken as they are, with the five
documented decisions, and `scripts/ukur-h2.ts` reads the same project before and after. Log: `docs/bukti/j2h/one-atlas-asus-production.txt`.

*Load sample* pressed once in the installed production app on this site (18 Dec 2026 12:24 UTC): «Sample loaded in project
CUT.» within 4 s, no error, CUT-1 and CUT-2 *Evidence complete*, CUT-3 *Needs review*, CUT-4 and CUT-5 *Blocked*. Jira still
holds CUT-1 to CUT-8 and the one project CUT: nothing new was created. Opening CUT-2 and CUT-5 by URL showed the Cutoff panel
with its decision in 21 s and 15 s without a click (the second measurement of H1f, after sasateguh-dev). The production log
has `sample.load`, five `shipment.panel` and five `shipment.geometry` calls, all without error. Four of the five *Related work*
reads failed whole on Atlassian's side («Permission checks are temporarily unavailable. Please retry after a short delay.»,
«In evaluation not implemented yet»), while the same query on CUT-5 answered between them. *Related work* now asks again up to
three times in all when the whole answer failed (`config/rules.json` → `graph.related.attempts`, production 1ca9201).
Notes and log: `docs/bukti/j2h/catatan-j2i.txt`, `docs/bukti/j2h/j2i-log.txt`.

The production Teamwork Graph connector on this site was connected by an org admin on 18 Dec 2026 at 13:33 UTC
(«Connect», then «Install»; the log shows `graph.connection` CREATED with 6 plot sets sent, 0 rejected). Rovo Search for
«Goldleaf Farmers Group» 18 minutes later listed *Plot set Goldleaf Farmers Group (sample): cocoa, GH (Blocked)*, linked to
the production app page, with the Cutoff icon shown (Rovo serves it inline; its bytes equal `https://cutoff.sasateguh.com/icon.svg`).
*Related work* without a click: CUT-3 listed CUT-6, CUT-7 and CUT-8 and said «Teamwork Graph could not read everything for:
Linked, blocking and parent work»; CUT-2 said «no work items around CUT-2 yet». The log shows the whole-answer retry working
(CUT-2 answered on the third try, CUT-3 on the second on its first load) and, on the reload of CUT-3, a partial answer: three
rows plus «In evaluation not implemented yet» for the linked group, which was not asked again. *Related work* now asks again
for the incomplete groups only and keeps the groups already read (production 7ba5bb1).
Notes and log: `docs/bukti/j2h/catatan-j2j.txt`, `docs/bukti/j2h/j2j-log.txt`.

The same search on the second site, sasateguh-dev, did not list the document. The connector was connected there on 22 Dec 2026 at
05:58 UTC, and the six documents were last sent at 07:57 UTC, 0 rejected. At 11:02 and 11:23 UTC, with no filter, Rovo Search
returned one result, the Jira work item CUT-5. That site has no *Ask Rovo* button in its top bar. The cause is not known.
Notes: `docs/bukti/w2/search.txt`, `docs/bukti/w2/search-no-filter.png`.

Since 19 December the platform has answered the hierarchy query with «not implemented» every time, so the panel now reads the
sub-tasks from `jiraSpaceWorkItems` when that happens. On 22 December the app's own code ran three times for CUT-3 in development on
one-atlas-asus: CUT-6, CUT-7 and CUT-8 with their status each time, in 518 to 1412 ms. Notes: `docs/bukti/v11/development.txt`. The production panel (commit 9118ea2) showed the same three with
their status at 07:55 UTC that day: `docs/bukti/w2/production-panel.txt`.

## R1 — workflow rules on the loaded sample (PELAN C9h a2, production 3.3.0)

`scripts/ukur-peraturan.mjs` puts one Cutoff rule at a time on the «Done» transition of the sample project CUT on
sasateguh-dev (production install), asks Jira to move each work item, and puts the workflow back. Read 17 Dec 2026 00:55 UTC.

| Rule | CUT-1 Evidence complete | CUT-3 Needs review | CUT-4 Blocked | CUT-5 Blocked |
|---|---|---|---|---|
| *Cutoff: shipment is not blocked* | moves (204) | moves (204) | held (400) | held (400) |
| *Cutoff: evidence is complete* | moves (204) | held (400) | held (400) | held (400) |

8 / 8 as `config/rules.json` → `workflow.gates` says. Jira's message names the decision and the open reasons with their
plots (CUT-4: G5 RPS-003, G4 RPS-005). Production log: 8 `workflow.rule` lines, all `error:null`, 57–1 018 ms. Workflow put
back, moved work items moved back. Log: `docs/bukti/r1/contoh.txt`.

## Live run on one-atlas-asus (development 6.4.0, 17 Dec 2026, browser session)

| Step | Seen | Result |
|---|---|---|
| *Load sample* after the stored plot sets were lost | 2 Evidence complete, 1 Needs review, 2 Blocked | PASS |
| Rovo agent, the three questions in `docs/JUDGES.md` | answers as documented | PASS |
| Rovo agent, «Create the follow-up tasks for CUT-3» | asks for confirmation first; not confirmed in this run | PASS (card only) |
| Rovo Search «Goldleaf Farmers Group», 8 minutes after loading | *Plot set Goldleaf Farmers Group (sample): cocoa, GH (Blocked)* is the first result | PASS |
| *Related work* on CUT-3 | three sub-tasks; log `graph.related` status 200, 3 rows, 0 errors | PASS |
| MCP Inspector on the app's MCP server, OAuth sign-in | four read-only tools; *List shipments by verdict* returns the five decisions | PASS |
| *Re-run live* | «32 of 32 plots», but dated 14 December: answers kept from an earlier read | FAIL, fixed |
| *Remove sample*, then *Load sample* | project to the Jira trash, then the same five work items back | PASS |

The fix makes *Re-run live* skip kept answers (`src/sample-text.ts`, test `tests/page-api.test.ts`). The app's code over
the 32 screened sample plots against the real JRC map: 32 map reads per pass, dated that minute, every forest share equal
to the stored sample. Deployed as development 6.5.0 and production 3.4.0; the click on a real site is still to be repeated. Notes and logs: `docs/bukti/c9r/`, `docs/bukti/r2/`, `docs/bukti/r3/`.
