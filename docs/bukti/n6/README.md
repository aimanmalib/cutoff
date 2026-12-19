# N6 — three answers with real Jira panels, video poster before the player (19 Dec 2026)

Site v0.2.17 (commits 277eaf9, c7bdcf0, 2dddbe7, cb95120). Pictures here are from `site/scripts/check-preview.mjs` on the live
host behind the preview link (Chromium 1440, WebKit iPhone 13, WebKit 320 px; EN + BM).

- `answers-*-en.png`: the «Three answers on the work item» section at 1440, iPhone 13 and 320 px. Each answer carries its panel
  cut from the real Jira capture (`deck/potong.json` → `laman`; CUT-4 Blocked, CUT-3 Needs review, CUT-1 Evidence complete),
  1070 × 430, 88–97 KB each.
- `poster-*-{en,ms}.png`: the video frame BEFORE the press: poster + one play button, no `iframe` in the page
  (`check-preview` fails when a player is present before the press; after the press the player `src` = `embedUrl(id, true)`).

## Measured

- `check-preview`: `176 checks, 0 problems`; waiting page `324 closed texts … 12 scripts; 0 leaks`.
- `meta-awam https://cutoff.sasateguh.com/`: `LULUS (og:image 67 KB)`, rc 0.
- `rupa ukur` (from `~/hackathon`, preview link; token removed from the output): rc 0 —
  `tinggi_px 5420 · img 8 · svg 4 · bahagian 8 · h2 6 · jenama_kepala true · og_image true · favicon true · limpahan_320 false ·
  kontras_min 17.34 · fon Figtree, Geist Mono · aksen #ff2f00`.
- Depot gate (`.depot/workflows/gerbang.yml`, run on cb95120): root vitest 534 / 43 files, site node tests 28, e2e 46 passed.
