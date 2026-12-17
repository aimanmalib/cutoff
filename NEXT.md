# NEXT — Cutoff

## MULA DI SINI
- **J5c (D78):** tunggu kerja ~/ops **#8375** (skop `CHANGELOG.md` + gerbang C0 lepaskan `CLAUDE.md`/`NEXT.md`). Bila siap: tulis `CHANGELOG.md`,
  `git rm --cached CLAUDE.md NEXT.md` + baris dalam `.git/info/exclude`, `gilap readme ~/cutoff` tanpa ⚠ dalaman/komuniti.
- **Potongan seterusnya:** baris wakil yang tiba (C9h ✅ D76: R1 8 / 8 atas contoh production di `sasateguh-dev`, `docs/TEST-RESULTS.md` § R1). **J7b** tangga bonus = Isn 21 Dis 12:00 MYT.
  Wakil terbuka: **J3** tangkapan (k-dbd25869), **R2h** (k-c7224b2d), **J2h (1)** + **H5r** (k-0d3e0943), **R3k** klien MCP luar (k-040caed7),
  **H1r** larian juri kedua (k-c9dca685, had Jum 18 Dis 20:00 MYT). **Contoh di `one-atlas-asus` tiada set plot** sehingga k-0d3e0943 langkah 1.
  Tiada yang tiba = baris ⬜ [hos] seterusnya dalam PELAN Kemajuan (R4 ➖ D77: buka semula hanya bila `~/linkproof/docs/bukti/marketplace-tiket.txt` wujud sebelum Jum 18 Dis 23:59 MYT). Dek berubah = `jana-laman.mjs` + laman versi baharu (`/deck` sha = `docs/deck.pdf`).
- **Dek J4b (D73):** slaid bonus = `kriteria` `Bonus: <hadiah SUBMISSION>` (ujian `pakej.test.ts`); J7b menukar hadiah = tulis semula slaid 9 +
  jana dek + `jana-laman.mjs`. Gambar panel = `tests/pakej/tangkap.spec.ts` (`PAKEJ_KELUAR=<folder> ujian-pelayar.sh npx playwright test -c
  tests/pakej/playwright.config.ts tangkap.spec.ts`), salin fail yang berubah sahaja ke `video/assets/`.
- **Teks hantar J7 ✅ (D70):** `docs/SUBMISSION.md` = satu `##` setiap medan borang (tertib borang; isi di bawah tajuk sahaja). Ubah pautan pasang /
  video (`site/kit.config.json`), App ID, angka impak atau ketepatan = kemas SUBMISSION juga (`tests/submission.test.ts`, `impact`, `ketepatan` merah).
  Teks baharu: `cd ~/gilap && python3 -m gilap sumbang --gaya ~/cutoff/docs/SUBMISSION.md` + `~/legasi/bin/legasi semak --ciptaan hk-2026-codegeist-2026
  --kandidat ~/cutoff/docs/SUBMISSION.md` rc 0. Medan `## AI tools` diizin oleh syarat `pendedahan_ai` entri (D71); jangan sebut AI di tempat lain. Bonus Agents (J7b gagal) = tulis semula `## Bonus prize` + `## Bonus prize write-up`.
- **J2h (3) ✅ (D69):** H2 = `scripts/ukur-h2.ts <tapak>` (baca sahaja; banding teks *Load sample* + lajur Plots JUDGES). H5 Jira = `ukur-contoh-jira.ts
  <tapak> --key=CUH` (projek sementara, padam kekal di hujung; jangan guna kunci projek yang wujud). Jira menjawab 404 kepada `issue/bulkfetch` < 1 s selepas
  projek dipulihkan dari tong sampah → `config/sample.json` → `readRetry`. Dev **6.4.0** + production **3.3.0** = 0337326. Jadual `docs/TEST-RESULTS.md` § H1/H2/H5.
- **H1p ✅ (D66):** susunan sebab = `config/rules.json` → `decision.reasonOrder` (tajuk panel, plot peta lalai, susunan sub-tugas); ubah = jalankan
  semula `jana-contoh.mjs`, `jana-laman.mjs`, `semak-syot.mjs` + `ukur-ketepatan.mjs --semak`. Teks pembaikan sub-tugas = `checks.*.fix` +
  `panel.task.fix`. Panel isu tidak terbuka sendiri (Jira): setiap teks juri/syot mesti menyebut «View app actions» → Cutoff.
- **Filem J3b (D65):** cara kerja = `video/SKRIP.md`. Gambar sementara = `tests/pakej/draf-syot.spec.ts` + `video/drafts.json`; `node scripts/semak-syot.mjs
  --final` mesti rc 0 sebelum muat naik. Enjin `pakej video` kini perlu `--arahan video` (pilihan `rakam --arahan` menindih nama sublangkah; pepijat
  di `~/hackathon/pakej`, di luar skop). Jangan dakwa dalam suara: sub-tugas membawa cara membaiki; klien MCP luar sudah diuji.
- **Syot video J3a (D64):** sumber `video/shots.json`; ubah = `node scripts/semak-syot.mjs` (tulis SHOTS.md) + komit; ubah teks app / contoh = ujian
  `tests/pakej/syot.test.ts` merah jika SHOTS basi. Tangkapan tiba: `node scripts/semak-syot.mjs <folder>` rc 0. **Sebelum `forge uninstall` di
  `one-atlas-asus` (J2h 1):** `node scripts/ukur-peraturan.mjs one-atlas-asus.atlassian.net CUT --release` rc 0 (`atlassian.env`), jika tidak Jira
  terus menahan peralihan yang peraturannya milik app yang sudah tiada.
- **Angka impak J6b (D63):** sumber tunggal = jadual `docs/SOURCES.md` § Numbers on the size of the problem; README EN/BM, dek (dan video J3,
  teks hantar J7) memakai angka itu sahaja. Jangan darab 42 × 275,000; sebut «tanpa getah» bagi EUR 60 bilion. `tests/impact.test.ts` mengunci.
- **Ketepatan enjin J6a (D61):** `node scripts/ukur-ketepatan.mjs` (`--semak` = basi?) → `docs/TEST-RESULTS.md` § Engine accuracy +
  `docs/bukti/j6a/ketepatan.json`; README EN/BM memetik tiga angka (`tests/ketepatan.test.ts`). **Ubah enjin / `config/rules.json` geometry /
  `tests/emas/` / `config/accuracy.json` = jalankan semula skrip + kemas angka README** (ujian merah jika lupa). Mutasi = `src/accuracy/mutations.ts`.
- **Teks panduan juri dengan kod/URL panjang:** kod sebaris `wrap-anywhere` (guide.tsx); `floor /judges` di 320 px menangkapnya.
- **Pelayan MCP R3 (D58):** `manifest.yml` `rovo:mcp` `cutoff-mcp` = senarai kunci tindakan GET (tambah alat = kunci `action` sedia ada; CREATE tidak
  didedah) + `app.rovo` (`tag` huruf kecil, `description` ≤ 100 aksara — `forge lint` menolak selain itu; `tests/rovo/mcp-manifest.test.ts`).
  Alat luar mati secara lalai: admin → Connected apps → Cutoff. Titik klien `https://mcp.atlassian.com/forge/<uuid app.id>`. Dev **6.2.0**.
- **Related work R2 (D57):** `src/graph/related.ts` (curated query `jiraWorkItemHierarchy`, satu alias setiap kumpulan) + `static/panel/src/RelatedWork.tsx`;
  config `rules.json` → `graph.related`; teks `locales/*` → `panel.related`; resolver `shipment.related`; pratonton `src/preview/fake-twg.ts`.
  POST TWG menolak token API: pertanyaan hanya hidup melalui pengguna Forge. Ubah pertanyaan = sahkan atas SDL
  `curl …/gateway/api/graphql/twg/schema` + `GRAPHQL_FROM=<package.json ber-graphql> node docs/bukti/r2/sahkan-skema.mjs <sdl> <query>`.
  Dev **6.0.0** di `one-atlas-asus` (skrin «Allow access» skop baharu dijangka semasa wakil k-0d3e0943).
- **Production J2 (D56, D59, D62, D66, D69):** 3.3.0 = 0337326 (tag `forge-production-kini`; `-sebelum` = 3.2.0 1521aef); dev 6.4.0. Kod app berubah sebelum juri = deploy semula. Satu tapak = satu persekitaran: `sasateguh-dev` = production
  (dipasang H1 melalui pautan, contoh CUT-1..8 dimuat), `one-atlas-asus` = dev 6 (D57). Webtrigger P0 tiada lagi (`tests/manifest-production.test.ts`); ukur semula
  H4 = pulihkan blok dari `git show 41608fe:manifest.yml` dalam cawangan sementara, deploy dev sahaja.
- **Peraturan aliran kerja R1 ✅ (D55):** `src/workflow/gate.ts` + `rules.json` → `workflow.gates` (kunci = kunci modul manifest) + teks
  `locales/*` → `workflow`. Ukur hidup: `node scripts/ukur-peraturan.mjs <tapak>` (projek sementara) atau `… CUT CUT-1=complete CUT-3=review
  CUT-4=blocked` sebaik contoh dimuat (PELAN C9h a2; `atlassian.env`).
- **Forge CLI perlu Node ≥ 22.23.4:** `nvm use 22.23.5` (`nvm use 22` boleh memilih 22.23.1 → «Unsupported Node.js version»).
  `forge-deploy.sh` menuntut tree bersih: tulis log bukti ke luar repo dahulu.
- **Laman C13h ✅ (D53, D54):** v0.2.7 (J2h 2b, D72) hidup di belakang pratonton, video = `site/kit.config.json` `video` (J3 menukar URL + `public/video/poster.jpg`).
  Selepas SETIAP deploy laman: `~/ops/autopilot/bin/ujian-pelayar.sh node site/scripts/check-preview.mjs https://cutoff.sasateguh.com <folder>`
  (latar; hos sibuk ≤ 20 min). (imbasan awam sahaja, 2 s: tambah `waiting`). JANGAN undur ke v0.2.0–v0.2.3 sebelum `publicAt`
  (skripnya membocorkan isi laman). Komponen klien tidak boleh mengimport `kit.config.json` / `messages/` / `data/try.json`: hantar sebagai prop. Halaman baharu dalam `app/(site)`
  mesti bermula `if (await isWaiting()) return null;` (ujian statik).
- **Laman C13 ✅ (D49):** `/` (`app/(site)/page.tsx`), `/try` (`components/check/{checker,results,plot-map,texts,verdict-mark}`,
  `lib/engine.ts`), `/judges` (`components/judges/guide.tsx` atas `site/content/judges.md`), `/deck` (`app/deck/route.ts`, 404
  semasa menunggu). Enjin laman = `src/site/bundle.ts` → `node scripts/jana-laman.mjs` (bundle, `forest-tile.bin`, borders,
  `content/`, `site/data/try.json`; `--semak` = basi?). **Ubah `docs/JUDGES.md` / `docs/deck.pdf` / `locales/` / `config/` =
  jalankan semula `node scripts/jana-laman.mjs` dan komit** (`tests/site-try.test.ts` merah jika lupa). Contoh = `site/data/try-input.json`.
  Pautan pasang = `site/kit.config.json` `install` (diisi D67; kosong = «published with the production build»). Tangkapan
  produk `site/public/product/` = pratonton C9; ganti dengan tangkapan Jira sebenar bila wakil `k-0d3e0943` tiba.
  E2e laman: `berat --resepi node --rangkaian --hanya sandbox --dari <salinan site/ tanpa deploy/site.env> -- '<npm ci; build; e2e>'`
  (kolam tiada pustaka pelayar).
- **Contoh dibaiki C9p ✅ (D51):** dev **5.1.0** (kini `one-atlas-asus` sahaja, D56). Wakil **k-0d3e0943** (H2 + H6 + H7 sekali gus, had Kha 17 Dis 20:00 MYT) →
  `~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-ulang/catatan.txt`. Bila wujud: salin teks (tanpa e-mel) ke `docs/bukti/{c9h,h6,h7}/`,
  banding dengan JUDGES, `forge logs -e development --since 1d -n 2000 | grep -E 'sample.call|rovo.action|graph'` (medan `ms` `sample.load`
  mesti jauh di bawah 25 000), tanda C9h (a). Ralat = potongan pembaikan. Ukur semula Jira sebenar: `scripts/ukur-contoh-jira.ts`.
- **Ejen Rovo C11 (D46):** manifest `rovo:agent` `cutoff-agent` + 5 `action` (fungsi `rovo-*` → `index.rovo*`); jawapan
  `src/rovo/answers.ts` (`runAction`, `ROVO_ACTIONS`), seruan `src/rovo/call.ts`, Jira sebagai pengguna `src/rovo/jira.ts`, teks
  `src/rovo/text.ts`; arahan ejen `static/agent/prompt.txt` (sumber `agent`); config `rules.json` → `rovo`; teks `locales/*` →
  `rovo`; stor `allLinks(limit)`; ujian `tests/rovo/actions.test.ts`. Hidup 14 Dis: tiga
  tindakan GET menjawab tanpa ralat; `create-follow-up-tasks` baru sampai kad pengesahan.
- **Penyambung C12 (D45):** `graph:connector` `cutoff-evidence` → `src/graph/document.ts` (bentuk dokumen) + `src/graph/sync.ts`
  (`syncSets`/`removeSets`/`onConnectionChange`/`graphNotifier`), wiring `graphConnection` dalam `src/index.ts`; dep `graph?` dalam
  `ShipmentDeps`/`SampleDeps`; config `rules.json` → `graph`; teks `locales/*` → `graph`; ujian `tests/graph/connector.test.ts`;
  dokumen `docs/CONNECTOR.md`. Deploy = C12h (versi 5).
- **Gerbang teras C10 ✅ (13 Dis, D44):** Forge dev **versi 4** (skop major) di `one-atlas-asus` + `sasateguh-dev`, migrasi 9/9,
  bukti `docs/bukti/c10/`. Entri `masuk` + repo `~/cutoff`, tiga trek Cutoff, legasi tiga ciptaan, `hantar.json` `repo` = `~/cutoff`.
  H3 ✅. H2 hidup = wakil k-0d3e0943.
- **README + gerbang hantar (16 Dis, D52):** `README.md` (EN) + `README.ms.md`, fail komuniti, `docs/readme/*.png` (potongan `video/assets/`).
  Setiap potongan kini melalui `semak_hantar`: jalankan `bash ~/hackathon/scripts/gerbang-hantar.sh 2026-codegeist-2026` dari `~/cutoff`
  SEBELUM SIAP. GAGAL dek Linkproof = kerja #8241. Ubah bilangan ujian / video akhir (J3: URL + tempoh) = kemas kedua-dua README. AMARAN `P13-luput` atas `periodEnd` contoh = positif palsu (D44 f).
  `entri.py status` menjana semula `SYARAT.md` entri — semak diff dan pulihkan.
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
  Hidup 14 Dis: «Exported 1 file.» dari iframe; cetak belum dilihat.
- **Panel + admin C7 (D39, D40):** sumber sebab bukan-semakan = `config/sources.json` → `reasons`; pelaku = `static/shared/src/who.ts` + resolver `people` (skop `read:jira-user`).
   `static/panel/` (Panel, ShipmentReasons, PanelMap, FollowUps, PlotSets) · `static/admin/` · resolver
  `src/shipment-api.ts` (`SHIPMENT_FUNCTIONS`, kunci `set.*`, `shipment.*`, `admin.*`) · storan `src/storage/shipment-store.ts` (SQL) +
  `memory-store.ts` · keputusan `engine/decision.ts` · config `decision`/`admin` dalam `config/rules.json`. Pratonton `/panel/?issue=N`,
  `/admin/`; e2e `tests/e2e/panel.spec.ts` (`C7_BUKTI_DIR=<folder>` simpan tangkapan).
- **Halaman C6 (D38):** `static/page/` (React + ADS, + «Save plot set» C7) · resolver `screen` = `src/page-api.ts` · `npm run pratonton` →
  `http://127.0.0.1:4320/?lang=ms&theme=dark&wms=down` · e2e `npm run e2e` (melalui `~/ops/autopilot/bin/ujian-pelayar.sh`;
  `C6_BUKTI_DIR=<folder>` menyimpan tangkapan). Belum di-deploy ke Forge: `bash scripts/forge-deploy.sh development` bila perlu.
- **Laman HIDUP (W1h, D37):** `https://cutoff.sasateguh.com` mod menunggu sehingga `site.publicAt`. Deploy seterusnya
  `cd site && bash deploy/deploy.sh vX.Y.Z` (`df -h /` dahulu; tree bersih). Pautan pratonton = `?preview=$(cat site/deploy/preview.token)`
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
  Webtrigger dev `cutoff-p0-*` dibuang 16 Dis (D56).

## Jurang dibawa
- Had invoke front-end 500 KB = dokumen, belum diukur dalam pelayar (set besar sebenar).
- Cipta / buang / pulih projek sebagai pengguna DARI DALAM app = wakil k-0d3e0943; kepingan 400 000 bait `set.chunk` belum diuji hidup.
- Gerbang penuh `site/` (npm ci + build + e2e kit) hanya di Depot (`gerbang-depot.sh`).
