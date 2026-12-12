# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: C5h** (PELAN baris C5h, [hos]): webtrigger dev-sahaja `cutoff-p0-screen` (dibuang sebelum J2 bersama
  `cutoff-p0-*`) memanggil `screenPlot` (`src/screening/screen.ts`) atas 20 poligon 5 ha sintetik berbeza (cap jari berbeza) dengan
  `fetch` Forge + `sqlScreeningCache` (`src/storage/screening-cache.ts`; migrasi v007 dipakai semasa deploy), kemudian ulangan
  geometri yang sama → p95 ≤ 8 s, cache ≤ 1 s. `forge logs` dipetik ke `docs/TEST-RESULTS.md` jadual H4. Ukur juga had masa fungsi
  Forge berbanding `timeoutMs × attempts` = 40 s (D32) dan pilih resolver terus atau acara async untuk C6.
- Langkah pertama: `date -u`; `python3 ~/kit-pemenang/alat/cari.py giliran 2026-codegeist-2026 --fasa bina`; `df -h /`.
- Saringan C5: `screenPlot(plot, {rules: parseScreeningRules(rules.screening), point, metresPerDegree, notice, fetch, cache})`;
  `plot` dari `parseGeoJson` enjin. Nilai = `config/rules.json` `screening` (D31); teks = `locales/*.json` `screening.*`.
- Enjin C4: `defaultEngine().check(text, context)` (`engine/bundled.ts`); jadual semakan `docs/CHECKS.md` (jana semula
  `node scripts/jana-checks.mjs`). Emas berubah sengaja → `EMAS_KEMAS=1 npx vitest run tests/emas.test.ts`.
- Rujukan C3: `docs/SOURCES.md`, `docs/DATA-SOURCES.md`, `docs/REKA.md` (baca sebelum UI), `video/SKRIP.md`.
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
