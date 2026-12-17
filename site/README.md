# Cutoff demo site

The public demo of Cutoff, a Jira app (Atlassian Forge) that checks the farm plot coordinate files behind an EUDR
commodity shipment and puts `Evidence complete`, `Needs review` or `Blocked` on the work item. This site is
`https://cutoff.sasateguh.com`; the app itself is the rest of this repository.

## Judges: quick start (2 minutes)

No login, no API key. The checker runs in your browser; nothing is uploaded.

1. Open the site. The hero counts the 10 m forest pixels of 2020 inside a made-up plot on the real JRC map.
2. Select **Check a plot file**, keep **Clean plot** and select **Check plots**: `Evidence complete`.
3. Pick **Forest in 2020**, **6 ha as a point**, **Swapped lat/lon** and **Crossing outline** in turn and check each:
   the answer, every reason with its source, who acts, and the plot on the forest map.
4. Select **Judges' guide** for the ten-minute path through the Jira app itself.

| Where to look | What it shows |
|---|---|
| `/` | The problem in one sentence, the forest pixels being counted, the three answers, the thirteen checks, the app in Jira |
| `/try` | The checker: the app's own engine, shipment decision and pixel count, compiled for the browser |
| `/judges` | `docs/JUDGES.md` from the repository, rendered |
| `/deck` | The slides (PDF), served once the site is public |

## Where the checker comes from

`node scripts/jana-laman.mjs` (repository root) bundles `src/site/bundle.ts` (engine `engine/`, decision
`engine/decision.ts`, pixel count `src/screening/mask.ts`) into `public/engine/cutoff-engine.js`, packs the recorded JRC
GFC2020 v4 window (`tests/fixtures/jrc-gfc2020v4-tai-1024.png`) into `public/engine/forest-tile.bin`, copies the country
outlines, `docs/JUDGES.md` and `docs/deck.pdf`, and writes `data/try.json` (asset URLs, the app's texts, the examples with
the answers the bundle gives). `tests/site-try.test.ts` at the root fails when any of these is stale.

Plots outside the recorded window (5.5–5.6° N, 7.2–7.3° W) get the geometry checks only; in Jira the app reads the
JRC map live for every plot.

## Run it

```bash
npm ci
npm run build
npm run start        # http://localhost:3000 (waiting page until site.publicAt; KIT_NOW=<later ISO time> to see the site)
```

Node 22 or newer. From the repository root, `bash scripts/gerbang-ujian.sh` runs the site's unit tests, production build and
browser tests (WebKit and Chromium) together with the app's checks.

## Change it without touching code

| What | Where |
|---|---|
| Name, event, URL, links to slides / video / source / install, languages, launch time | `kit.config.json` |
| Every sentence of the site, in English and Malay | `messages/en.json`, `messages/ms.json` |
| Check texts, outcomes, sources | `locales/*.json`, `config/sources.json` at the root, then `node scripts/jana-laman.mjs` |
| Examples on `/try` and the declared country / commodity | `data/try-input.json`, then `node scripts/jana-laman.mjs` |
| The hero world | `data/world-input.json`, then `node scripts/jana-dunia.mjs` |
| Fonts, type scale, spacing, base colours | `design/tokens.json`, then `npm run tokens` |

The design rules are in [DESIGN.md](DESIGN.md) and `docs/REKA.md`.

## Tests

```bash
npm test             # no colour or size outside tokens, same keys in every language, motion rules, launch switch
npm run e2e          # judge path + visual floor + late reveal, WebKit iPhone 13 and Chromium 1440 (needs a build)
```

The e2e suite runs every example on `/try` and compares the answer with `data/try.json`; the floor checks every page
at 320 px and in both languages (no horizontal overflow, 44 px targets, clean console).

## Deploy

`Dockerfile` builds a standalone image. `deploy/deploy.sh vX.Y.Z` builds through Depot, starts, verifies and rolls back.

## Third-party code

See [THIRD_PARTY.md](THIRD_PARTY.md).

## Honest limits

- The forest result is a screening signal from the JRC Global Forest Cover 2020 map, not a compliance decision.
- The site holds one recorded map window; other places get the geometry checks only.
- Nothing is filed with the EU Information System. Example plots are synthetic shapes, not real farms.
