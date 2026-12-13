# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: W1** (PELAN baris W1): halaman menunggu + pratonton bertoken dalam `site/`; `site.publicAt`
  `2026-12-21T20:00:00Z` dalam `kit.config.json`; lantai rupa RT-P4. Baca `docs/REKA.md` + panggil skil `impeccable` dan
  `frontend-design` sebelum menyentuh UI. Jangan bina Next di hos — gerbang penuh di Depot. Kemudian W1h, C6.
- Langkah pertama: `date -u`; `python3 ~/kit-pemenang/alat/cari.py giliran 2026-codegeist-2026 --fasa bina`; `df -h /`.
- **C6 (selepas W1/W1h) ikut D34:** saringan dari UI = resolver terus, SATU plot setiap invoke; tambah `screening.invokeBudgetMs`
  (23 000) ke `config/rules.json` + pemendekan cubaan kedua dalam `screenPlot` (had resolver 25 s, dokumen). Setiap fungsi yang
  memakai SQL memanggil `ensureSchema()` (`schemaGuard`, D33) — deploy minor TIDAK mencetus `upgraded`.
- H4 ✅: `docs/TEST-RESULTS.md` (ukur semula: `node scripts/p0-h4.mjs <out.jsonl> [holdMs,…]`, URL `~/.config/cutoff/p0-screen.url`).
- Enjin C4: `defaultEngine().check(text, context)` (`engine/bundled.ts`); jadual `docs/CHECKS.md` (`node scripts/jana-checks.mjs`).
  Saringan C5: `screenPlot(plot, {rules, point, metresPerDegree, notice, fetch, cache})` — contoh pendawaian: `p0Screen` dalam `src/index.ts`.
- Alat: `bash scripts/forge-deploy.sh development` (tree bersih), `scripts/forge-undur.sh development`.
  Webtrigger dev `cutoff-p0-*` (probe, sql, payload, screen) SEMUA dibuang dari manifest sebelum J2.

## Jurang dibawa
- **C1 = ◐, bukan ✅**: resolver + panel belum terbukti dalam Jira. Ditutup bila PNG wakil `k-5e83f4be` wujud
  (`~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-panel-c1.png`, had Isn 14 Dis 12:00 MYT):
  `forge logs -e development -s 1d | grep resolver.hello` → `docs/bukti/c1/forge-logs.txt` + `docs/P0.md` §2 → tanda ✅ C1 dalam PELAN.
- Had invoke front-end 500 KB = dokumen, belum diukur dalam pelayar; kepingan 400 000 bait diuji hidup pada C6/C10.
- Laluan `asUser` cipta projek dari dalam app (skop `manage:jira-configuration`) diuji hidup pada C9/C10.
- `entri.py trek-projek … ~/cutoff` MENOLAK sehingga `entri.py status … masuk --repo ~/cutoff` (C10); tiga trek Cutoff didaftar pada C10.
- Gerbang penuh `site/` (npm ci + build + e2e kit) hanya di Depot (`gerbang-depot.sh`).
