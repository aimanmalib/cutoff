# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: C6** (PELAN baris C6): halaman Cutoff `jira:globalPage` (Custom UI, EN/BM, cerah/gelap); saringan dari UI =
  resolver terus SATU plot setiap invoke; tambah `screening.invokeBudgetMs` (23 000) ke `config/rules.json` + cubaan kedua dipendekkan
  ke baki bajet dalam `screenPlot` (D34). `npm run pratonton` (tiruan `@forge/bridge`) untuk ujian pelayar.
- **Laman HIDUP (W1h, D37):** `https://cutoff.sasateguh.com` v0.1.0, mod menunggu sehingga `site.publicAt`. Deploy seterusnya
  `cd site && bash deploy/deploy.sh v0.1.1` (`df -h /` dahulu; tree bersih). Pautan pratonton = `?preview=$(cat site/deploy/preview.token)`
  — jangan cetak/salin token. Semakan selepas suis = kerja barisan **#7553** (`scripts/semak-selepas-suis.sh`); J8 membaca hasilnya.
- Langkah pertama: `date -u`; `python3 ~/kit-pemenang/alat/cari.py giliran 2026-codegeist-2026 --fasa bina`; `df -h /`.
- **Laman = dedah lewat (D35):** `site.publicAt` dalam `site/kit.config.json`; proksi menanda `x-cutoff-gate`, susun atur memaparkan
  `components/launch/launch-view.tsx`. JANGAN guna `NextResponse.rewrite` ke laluan dalaman (Next 16 memproksi ke dirinya sendiri) dan
  ubah hala proksi mesti URL mutlak dari `request.nextUrl`. Dunia: ubah `site/data/world-input.json` → `node scripts/jana-dunia.mjs`.
  Bina/e2e laman = Depot (berat sandbox atau `gerbang-depot.sh`); salinan bahan mesti tanpa `site/deploy/site.env` (kolam menolaknya).
- **C6 (selepas W1h) ikut D34:** saringan dari UI = resolver terus, SATU plot setiap invoke; tambah `screening.invokeBudgetMs`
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
