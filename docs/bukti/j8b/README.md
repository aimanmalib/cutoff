# J8b — laman dan app mencetak bahagian hutan yang sama untuk DEMO-PLOT-07 (17 Dis 2026, D91)

Punca: `semak_hantar 2026-codegeist-2026` AMARAN `angka:penemuan` — README «30 %» lawan laman «29 %» bagi plot yang sama.

## Ukuran (enjin app, `screenPlot` atas peta JRC hidup dari hos, 17 Dis 10:41 UTC)
GetMap BBOX=5.596,-7.278,5.6,-7.273 WIDTH=56 HEIGHT=45 → sha256 8a1d5231c268fdb6…, pixelsInside 770, forestPixels 230,
forestShare 0.2987 → 30 %, metresPerPixel 9.9. Laman lama (grid jubin P0 1024 px): 642 / 188 → 29 %.
Gambar lebar 84 × 45 (BBOX lon −7.27925…−7.27175, grid sama): lajur 14–69 = imej app, 0 bait berbeza.

## Selepas
- `site/data/world.json`: 770 / 230 / 30 % / 9.9 m; `tests/site-world.test.ts` 4/4 (merah 2/4 atas world.json lama).
- `og.png` dijana semula (`berat`, kolam, imej playwright162): 30 %, 67 KB.
- Laman v0.2.10: `curl` halaman awam ×3 = `30%`; `meta-awam` LULUS (og:image 67 KB); `check-preview` 140 semakan, 0 masalah,
  0 bocor; `shots-launch.mjs` limpahan 0 pada desktop / iPhone 13 / 320 px, EN + BM (`launch-iphone-en.png`, `launch-w320-ms.png`).
