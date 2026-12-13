# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: C13h** — deploy laman `v0.2.0` (pratonton; `df -h /` dahulu; `cd site && bash deploy/deploy.sh v0.2.0`),
  WebKit iPhone 13 pratonton tanpa limpahan, `~/bin/meta-awam https://cutoff.sasateguh.com/` rc 0. R1 hanya bila muat sebelum
  beku Kha 17 Dis 08:00 MYT. Video `/` (D50): URL YouTube wakil `k-8e11323f` → `site/kit.config.json` `video` (pemain
  `components/kit/video.tsx`, `lib/video.ts`); kosong = poster `public/video/poster.jpg` + nota.
- **Laman C13 ✅ (D49):** `/` (`app/(site)/page.tsx`), `/try` (`components/check/{checker,results,plot-map,texts,verdict-mark}`,
  `lib/engine.ts`), `/judges` (`components/judges/guide.tsx` atas `site/content/judges.md`), `/deck` (`app/deck/route.ts`, 404
  semasa menunggu). Enjin laman = `src/site/bundle.ts` → `node scripts/jana-laman.mjs` (bundle, `forest-tile.bin`, borders,
  `content/`, `site/data/try.json`; `--semak` = basi?). **Ubah `docs/JUDGES.md` / `docs/deck.pdf` / `locales/` / `config/` =
  jalankan semula `node scripts/jana-laman.mjs` dan komit** (`tests/site-try.test.ts` merah jika lupa). Contoh = `site/data/try-input.json`.
  Pautan pasang = `site/kit.config.json` `install` (J2 mengisi; kosong = «published with the production build»). Tangkapan
  produk `site/public/product/` = pratonton C9; ganti dengan tangkapan Jira sebenar bila wakil `k-68b4edbc` tiba.
  E2e laman: `berat --resepi node --rangkaian --hanya sandbox --dari <salinan site/ tanpa deploy/site.env> -- '<npm ci; build; e2e>'`
  (kolam tiada pustaka pelayar).
- **C12h ✅ (D48):** Forge dev **versi 5** di `one-atlas-asus` + `sasateguh-dev` (`docs/bukti/c12h/`). Wakil **k-535f8f89** (H6 Rovo
  Chat → `~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-h6/transkrip.txt`) + **k-ceebd3f4** (H7 Connect + Rovo Search →
  `bukti/cutoff-h7/catatan.txt`), had Jum 18 Dis 12:00 MYT. Bila wujud: salin ke `docs/bukti/h6|h7/`, banding dengan JUDGES,
  `forge logs -e development --since 1d | grep -E 'rovo.action|graph'` tanpa `error`; ralat (cth `asUser()`/`principal`) = pembaikan.
- **Ejen Rovo C11 (D46):** manifest `rovo:agent` `cutoff-agent` + 5 `action` (fungsi `rovo-*` → `index.rovo*`); jawapan
  `src/rovo/answers.ts` (`runAction`, `ROVO_ACTIONS`), seruan `src/rovo/call.ts`, Jira sebagai pengguna `src/rovo/jira.ts`, teks
  `src/rovo/text.ts`; arahan ejen `static/agent/prompt.txt` (sumber `agent`); config `rules.json` → `rovo`; teks `locales/*` →
  `rovo`; stor `allLinks(limit)`; ujian `tests/rovo/actions.test.ts`. Belum diukur hidup: `asUser()` dalam fungsi tindakan dan
  medan `principal.accountId` — dibaca bila bukti wakil H6 tiba.
- **Penyambung C12 (D45):** `graph:connector` `cutoff-evidence` → `src/graph/document.ts` (bentuk dokumen) + `src/graph/sync.ts`
  (`syncSets`/`removeSets`/`onConnectionChange`/`graphNotifier`), wiring `graphConnection` dalam `src/index.ts`; dep `graph?` dalam
  `ShipmentDeps`/`SampleDeps`; config `rules.json` → `graph`; teks `locales/*` → `graph`; ujian `tests/graph/connector.test.ts`;
  dokumen `docs/CONNECTOR.md`. Deploy = C12h (versi 5).
- **Gerbang teras C10 ✅ (13 Dis, D44):** Forge dev **versi 4** (skop major) di `one-atlas-asus` + `sasateguh-dev`, migrasi 9/9,
  bukti `docs/bukti/c10/`. Entri `masuk` + repo `~/cutoff`, tiga trek Cutoff, legasi tiga ciptaan, `hantar.json` `repo` = `~/cutoff`.
  H3 ✅ (342 ujian, 13 semakan). **H2 hidup + C9h (a)** = wakil `k-68b4edbc` (had Kha 17 Dis 12:00 MYT): bila
  `~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-teras/catatan.txt` wujud → salin ke `docs/bukti/c9h/`, banding angka panel
  dengan `docs/JUDGES.md`, tanda C9h (a). Ralat di situ = potongan pembaikan sebelum C12/C11 yang lain.
- **`semak_hantar.py 2026-codegeist-2026 --repo ~/cutoff` (13 Dis 14:37 UTC):** GAGAL 3 — `video:youtube` (wakil `k-8e11323f`,
  had Sel 15 Dis 20:00 MYT) + `repo:readme` / `repo:gilap readme` (README = J5). AMARAN `P13-luput` atas `periodEnd` contoh =
  positif palsu (D44 f). `entri.py status` menjana semula `SYARAT.md` entri — semak diff dan pulihkan bila menjalankannya lagi.
- **Pakej juri J1 (D43):** dek `deck/kandungan.json` + `deck/tema.css` → `python3 -P -E ~/hackathon/pakej dek ~/cutoff` →
  `docs/deck.pdf` + `deck/JANA.json` (semak: `python3 -P -E ~/hackathon/pakej/dek/semak.py ~/cutoff deck/kandungan.json`).
  Video: `video/skrip.json` (suara) + `video/filem.json` (masa) + `video/index.tmpl` (babak) → `pakej video suara|bina --semak-sahaja`
  → `bash video/render.sh` (kolam + akhir/ukur) → `python3 video/sari-kata.py` (`demo.srt`). `demo.mp4` tidak dikomit.
  Gambar = `PAKEJ_KELUAR=<folder> ~/ops/autopilot/bin/ujian-pelayar.sh npx playwright test -c tests/pakej/playwright.config.ts`
  → salin ke `video/assets/` (pratonton; diganti tangkapan Jira sebenar pada J3/J4). Ubah dek/video = jana semula + komit
  `JANA.json` (ujian `tests/pakej/pakej.test.ts` menolak PDF basi).
- **Contoh C9 (D42):** spesifikasi + benih `config/sample.json` → `data`; penjana `src/sample/{build,generate,numbers,types}.ts`
  melalui `node scripts/jana-contoh.mjs` (`--saring` = ambil peta JRC untuk bentuk baharu; `--semak` = basi?) → `data/sample.json`,
  `data/sample-screening.json`, jadual `docs/JUDGES.md`. Resolver `src/sample-api.ts` (`sample.state/load/remove/rescreen`), Jira
  sebagai pengguna `src/jira-sample.ts`, teks work item `src/sample-text.ts`, UI `static/page/src/SampleData.tsx`. Pratonton:
  `?site=<nama>` = tapak sendiri, `?cut=forbidden` = tiada hak cipta projek. E2e `tests/e2e/sample.spec.ts` (`C9_BUKTI_DIR`).
  Penanda `install-link` dalam JUDGES diisi J2. Port pratonton e2e: pilih port bebas (`ss -ltn`); 4391 dipakai projek lain.
- **Eksport C8 (D41):** `engine/export.ts` (`buildExport`, `exportRules`) · resolver `shipment.export {page}` · UI
  `static/panel/src/ExportFiles.tsx` + `summary.ts` · config `export` dalam `config/rules.json`. E2e `tests/e2e/panel.spec.ts` «export».
  Belum diuji hidup dalam Jira: muat turun + cetak dari iframe Custom UI (dokumen: `allow-downloads`, `allow-modals`) → wakil `k-68b4edbc`.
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
- Had invoke front-end 500 KB = dokumen, belum diukur dalam pelayar (wakil `k-68b4edbc` melalui «Load sample»).
- Laluan `asUser` cipta projek (skop `manage:jira-configuration`), muat turun/cetak Eksport dari iframe dan kepingan 400 000 bait
  `set.chunk` = diuji hidup melalui wakil `k-68b4edbc` (C9h a).
- Gerbang penuh `site/` (npm ci + build + e2e kit) hanya di Depot (`gerbang-depot.sh`).
