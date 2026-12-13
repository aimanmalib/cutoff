# W1 — bukti Depot Sandbox (berat berat-20261213-050259-9fa7, 13 Dis 2026 05:03–05:08 UTC)
Binaan bahan = salinan site/ kerja (tanpa deploy/site.env) sebelum komit W1. Selepas larian ini: tajuk BM 'penghantaran.' → 'kiriman.' (320 px) dan lebar kapsyen max-w-xs — disahkan oleh gerbang Depot pelari.

## rc
unit rc=0
build rc=0
shots rc=0
e2e rc=0
og rc=0

## Pratonton bertoken (pelayan mod menunggu, token ujian)
DIAG 303 /try cutoff_preview=<sha256 token ujian>; Path=/; Expires=Mon, 28 Dec 2026 20:00:00 GMT; HttpOnly; SameSite=lax noindex

## Limpahan mendatar setiap tangkapan (px, mesti 0)
[{"target":"desktop","lang":"en","overflow":0},{"target":"desktop","lang":"ms","overflow":0},{"target":"iphone","lang":"en","overflow":0},{"target":"iphone","lang":"ms","overflow":0},{"target":"w320","lang":"en","overflow":0},{"target":"w320","lang":"ms","overflow":0}]

## e2e (Playwright: webkit-iphone13 + chromium-1440)
  42 passed (2.3m)
✓  13 [webkit-iphone13] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › / is the waiting page, noindex (318ms)
✓  14 [webkit-iphone13] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › /try is the waiting page, noindex (294ms)
✓  15 [webkit-iphone13] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › /stage is the waiting page, noindex (236ms)
✓  16 [webkit-iphone13] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › /dev is the waiting page, noindex (272ms)
✓  17 [webkit-iphone13] › tests/e2e/launch.spec.ts:23:3 › waiting mode (before site.publicAt) › raw HTML carries the share card, description and noindex; robots.txt lets preview bots in (52ms)
✓  18 [webkit-iphone13] › tests/e2e/launch.spec.ts:41:3 › waiting mode (before site.publicAt) › visual floor: brand mark, a real image, four sections, no overflow at 320 px, both languages (3.9s)
✓  19 [webkit-iphone13] › tests/e2e/launch.spec.ts:66:3 › waiting mode (before site.publicAt) › the preview token opens the full site, drops itself from the address, and stays noindex (421ms)
✓  20 [webkit-iphone13] › tests/e2e/launch.spec.ts:78:3 › waiting mode (before site.publicAt) › a wrong token is the waiting page, with no hint (257ms)
✓  21 [webkit-iphone13] › tests/e2e/launch.spec.ts:86:3 › public mode (after site.publicAt) › pages are the full site and indexable (469ms)
✓  34 [chromium-1440] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › / is the waiting page, noindex (173ms)
✓  35 [chromium-1440] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › /try is the waiting page, noindex (164ms)
✓  36 [chromium-1440] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › /stage is the waiting page, noindex (158ms)
✓  37 [chromium-1440] › tests/e2e/launch.spec.ts:13:5 › waiting mode (before site.publicAt) › /dev is the waiting page, noindex (157ms)
✓  38 [chromium-1440] › tests/e2e/launch.spec.ts:23:3 › waiting mode (before site.publicAt) › raw HTML carries the share card, description and noindex; robots.txt lets preview bots in (27ms)
✓  39 [chromium-1440] › tests/e2e/launch.spec.ts:41:3 › waiting mode (before site.publicAt) › visual floor: brand mark, a real image, four sections, no overflow at 320 px, both languages (3.7s)
✓  40 [chromium-1440] › tests/e2e/launch.spec.ts:66:3 › waiting mode (before site.publicAt) › the preview token opens the full site, drops itself from the address, and stays noindex (281ms)
✓  41 [chromium-1440] › tests/e2e/launch.spec.ts:78:3 › waiting mode (before site.publicAt) › a wrong token is the waiting page, with no hint (184ms)
✓  42 [chromium-1440] › tests/e2e/launch.spec.ts:86:3 › public mode (after site.publicAt) › pages are the full site and indexable (270ms)

## og
public/og.png 64 KB, app/apple-icon.png written
