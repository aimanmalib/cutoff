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
