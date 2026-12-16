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
