# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: C9** (PELAN baris C9): `scripts/jana-contoh.*` berbenih (1 pengeksport, 6 pembekal, ±40 plot, ≥ 3 negara +
  3 komoditi, 5 penghantaran meliputi tiga keputusan, kecacatan WAJIB dalam baris PELAN) + «Load sample» / «Remove sample» (satu dialog +
  ringkasan apa dibuang; `NewSet.isSample` sudah wujud) + `docs/JUDGES.md` dengan jadual angka DIJANA dari data contoh. Ujian H2 unit + e2e
  pratonton Load → keputusan → Remove.
- **Eksport C8 (D41):** `engine/export.ts` (`buildExport`, `exportRules`) · resolver `shipment.export {page}` · UI
  `static/panel/src/ExportFiles.tsx` + `summary.ts` · config `export` dalam `config/rules.json`. E2e `tests/e2e/panel.spec.ts` «export».
  Belum diuji hidup dalam Jira: muat turun + cetak dari iframe Custom UI (dokumen: `allow-downloads`, `allow-modals`) → semak pada C10.
- **Panel + admin C7 (D39, D40):** sumber sebab bukan-semakan = `config/sources.json` → `reasons`; pelaku = `static/shared/src/who.ts` + resolver `people` (skop `read:jira-user`).
   `static/panel/` (Panel, ShipmentReasons, PanelMap, FollowUps, PlotSets) · `static/admin/` · resolver
  `src/shipment-api.ts` (`SHIPMENT_FUNCTIONS`, kunci `set.*`, `shipment.*`, `admin.*`) · storan `src/storage/shipment-store.ts` (SQL) +
  `memory-store.ts` · keputusan `engine/decision.ts` · config `decision`/`admin` dalam `config/rules.json`. Pratonton `/panel/?issue=N`,
  `/admin/`; e2e `tests/e2e/panel.spec.ts` (`C7_BUKTI_DIR=<folder>` simpan tangkapan).
- **Halaman C6 (D38):** `static/page/` (React + ADS, + «Save plot set» C7) · resolver `screen` = `src/page-api.ts` · `npm run pratonton` →
  `http://127.0.0.1:4320/?lang=ms&theme=dark&wms=down` · e2e `npm run e2e` (melalui `~/ops/autopilot/bin/ujian-pelayar.sh`;
  `C6_BUKTI_DIR=<folder>` menyimpan tangkapan). Belum di-deploy ke Forge: `bash scripts/forge-deploy.sh development` bila perlu.
- **Laman HIDUP (W1h, D37):** `https://cutoff.sasateguh.com` v0.1.0, mod menunggu sehingga `site.publicAt`. Deploy seterusnya
  `cd site && bash deploy/deploy.sh v0.1.1` (`df -h /` dahulu; tree bersih). Pautan pratonton = `?preview=$(cat site/deploy/preview.token)`
  — jangan cetak/salin token. Semakan selepas suis = kerja barisan **#7553** (`scripts/semak-selepas-suis.sh`); J8 membaca hasilnya.
- Langkah pertama: `date -u`; `python3 ~/kit-pemenang/alat/cari.py giliran 2026-codegeist-2026 --fasa bina`; `df -h /`.
- **Laman = dedah lewat (D35):** `site.publicAt` dalam `site/kit.config.json`; proksi menanda `x-cutoff-gate`, susun atur memaparkan
  `components/launch/launch-view.tsx`. JANGAN guna `NextResponse.rewrite` ke laluan dalaman (Next 16 memproksi ke dirinya sendiri) dan
  ubah hala proksi mesti URL mutlak dari `request.nextUrl`. Dunia: ubah `site/data/world-input.json` → `node scripts/jana-dunia.mjs`.
  Bina/e2e laman = Depot (berat sandbox atau `gerbang-depot.sh`); salinan bahan mesti tanpa `site/deploy/site.env` (kolam menolaknya).
- Setiap fungsi yang memakai SQL memanggil `ensureSchema()` (`schemaGuard`, D33) — deploy minor TIDAK mencetus `upgraded`.
- H4 ✅: `docs/TEST-RESULTS.md` (ukur semula: `node scripts/p0-h4.mjs <out.jsonl> [holdMs,…]`, URL `~/.config/cutoff/p0-screen.url`).
- Enjin C4: `defaultEngine().check(text, context)` (`engine/bundled.ts`); jadual `docs/CHECKS.md` (`node scripts/jana-checks.mjs`).
  Saringan C5: `screenPlot(plot, {rules, point, metresPerDegree, notice, fetch, cache, budgetMs})` — pendawaian: `pageDeps` dalam `src/index.ts`.
- Alat: `bash scripts/forge-deploy.sh development` (tree bersih), `scripts/forge-undur.sh development`.
  Webtrigger dev `cutoff-p0-*` (probe, sql, payload, screen) SEMUA dibuang dari manifest sebelum J2.

## Jurang dibawa
- **C1 = ◐, bukan ✅**: resolver + panel belum terbukti dalam Jira. Ditutup bila PNG wakil `k-5e83f4be` wujud
  (`~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-panel-c1.png`, had Isn 14 Dis 12:00 MYT):
  `forge logs -e development -s 1d | grep resolver.hello` → `docs/bukti/c1/forge-logs.txt` + `docs/P0.md` §2 → tanda ✅ C1 dalam PELAN.
- Had invoke front-end 500 KB = dokumen, belum diukur dalam pelayar; kepingan 400 000 bait (C7 `set.chunk`) diuji hidup pada C10.
- Deploy Forge seterusnya = naik taraf MAJOR (skop `read:jira-work` + `write:jira-work` baharu, D39): tapak pasang semula/terima skop.
- Laluan `asUser` cipta projek dari dalam app (skop `manage:jira-configuration`) diuji hidup pada C9/C10.
- `entri.py trek-projek … ~/cutoff` MENOLAK sehingga `entri.py status … masuk --repo ~/cutoff` (C10); tiga trek Cutoff didaftar pada C10.
- Gerbang penuh `site/` (npm ci + build + e2e kit) hanya di Depot (`gerbang-depot.sh`).
