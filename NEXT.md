# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: C5** (PELAN baris C5): saringan hutan JRC di `src/screening/` (sudah ada `wms.ts`, `pixels.ts`, `probe.ts`
  dari C1). Kotak + pad dibulat grid 0.001°, ≈ 10 m/piksel had 1024², paksi WMS 1.3.0 lat,lon; piksel berpusat dalam poligon
  (lubang DIHORMATI walaupun G4 menyekatnya, D23); titik = bulatan `geometry.point.defaultHa` atau `Area` titik; simpan lapisan, masa,
  kotak, saiz, bilangan piksel, sha256; had 20 s × 2 → «screening unavailable» → `Needs review`; ayat wajib dari
  `config/sources.json` `screening.notice`. Fixture = `tests/fixtures/jrc-gfc2020v4-tai-1024.png`.
- Langkah pertama: `date -u`; `python3 ~/kit-pemenang/alat/cari.py giliran 2026-codegeist-2026 --fasa bina`.
- Enjin C4 untuk dipakai: `defaultEngine().check(text, context)` (`engine/bundled.ts`); `inPolygon`, `polygonAreaM2`,
  `splitByCountry` dari `engine/index.ts`. Jadual semakan = `docs/CHECKS.md` (jana semula `node scripts/jana-checks.mjs` bila
  config/locale berubah; ujian merah bila basi). Emas berubah sengaja → `EMAS_KEMAS=1 npx vitest run tests/emas.test.ts`.
- Rujukan C3: `docs/SOURCES.md`, `docs/DATA-SOURCES.md`, `docs/REKA.md` (baca sebelum UI), `video/SKRIP.md`. Keputusan: D18 Forge SQL,
  D19 kepingan, D20 penyambung, D21 `CUT`, D26–D30 enjin.
- Alat: `bash scripts/forge-deploy.sh development [--approve MAJOR_VERSION_RULE]` (tree bersih), `scripts/forge-undur.sh development`.
  Webtrigger dev `cutoff-p0-*` SEMUA dibuang dari manifest sebelum J2.

## Jurang dibawa
- **C1 = ◐, bukan ✅**: resolver + panel belum terbukti dalam Jira. Ditutup bila PNG wakil `k-5e83f4be` wujud
  (`~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-panel-c1.png`, had Isn 14 Dis 12:00 MYT):
  `forge logs -e development -s 1d | grep resolver.hello` → `docs/bukti/c1/forge-logs.txt` + `docs/P0.md` §2 → tanda ✅ C1 dalam PELAN.
- Had invoke front-end 500 KB = dokumen, belum diukur dalam pelayar; kepingan 400 000 bait diuji hidup pada C6/C10.
- Laluan `asUser` cipta projek dari dalam app (skop `manage:jira-configuration`) diuji hidup pada C9/C10.
- `entri.py trek-projek … ~/cutoff` MENOLAK sehingga `entri.py status … masuk --repo ~/cutoff` (C10); tiga trek Cutoff didaftar pada C10.
- Gerbang penuh `site/` (npm ci + build + e2e kit) hanya di Depot (`gerbang-depot.sh`).
