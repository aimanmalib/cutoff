# Arkib blok ⭐ PELAN (dipindah 16 Dis 23:40 UTC, J4b) — sejarah sahaja; keputusan = docs/02-DECISIONS.md

- **Wakil tiba 16 Dis petang:** k-bbda87af (pautan Sharing), k-8e775d55 (H1: 3 min 31 s, 10 klik, sasaran TIDAK dicapai, tiga dapatan
  → **H1p ✅**), k-b4fce3e2 (R3: empat alat dipanggil dari ejen Studio; contoh di `one-atlas-asus` tiada set plot → **R3h ✅**).
- **J3a ✅ (16 Dis 17:15–, D64).** Senarai syot video akhir `video/SHOTS.md` (dijana dari `video/shots.json` oleh `scripts/semak-syot.mjs`): 13 babak
  = 182 s ikut susunan V9, 16 tangkapan dalam Jira sebenar; teks setiap syot dibaca dari `locales/en.json` dan keputusan dari `data/sample.json`
  (`tests/pakej/syot.test.ts`). `ukur-peraturan.mjs` kini boleh memasang dan menanggalkan peraturan (`--hold=` / `--release`), dicuba atas CUT.
  Wakil **k-dbd25869** (had Jum 18 Dis 20:00 MYT).
- **J6b ✅ (16 Dis 16:56–, D63).** Tiga angka impak rasmi: **275,000** syarikat pengimport, **42** penghantaran setahun setiap perniagaan,
  **EUR 60 bilion** import setahun (enam komoditi, tanpa getah) → `docs/SOURCES.md` § Numbers on the size of the problem (petikan + had),
  README EN/BM, slaid 2 dek (PDF dijana semula), `docs/bukti/j6b/`, `tests/impact.test.ts`. Tiada kadar fail ditolak: tiada sumber rasmi.
- **J6a ✅ (16 Dis 15:50–, D61).** Ketepatan enjin diukur: `node scripts/ukur-ketepatan.mjs` (config `config/accuracy.json`, kod `src/accuracy/`)
  → **31 / 32** sebab gagal ditangkap dalam setiap fail yang ditanam (**2 155 / 2 156** fail), **0 / 541** fail sah tersalah `Blocked`; jadual
  `docs/TEST-RESULTS.md` § Engine accuracy, JSON `docs/bukti/j6a/ketepatan.json`, ujian `tests/ketepatan.test.ts` (blok basi = merah).
  Ukuran menemui pepijat sebenar G7 (plot dekat sempadan NG/CM dibaca «tertukar» → `Blocked`) — dibaiki, emas regresi `g07-near-border-not-swapped`.
  Laman: `site/public/engine` dijana semula (dibawa v0.2.6 dalam J2h). Forge: dibawa J2h (0b) ✅.
- **J2h (0) + (0b) ✅ (16 Dis 15:29 dan 16:42 UTC, D59, D62):** production **3.1.0** dan dev **6.2.0** = 4ed7fe6 (R2 + R3 + pembaikan G7) dideploy
  SEBELUM pautan Sharing / H1. Tiada pemasangan production lagi. Bukti `docs/bukti/j2h/production-3.1.txt`. Kod app berubah lagi sebelum H1 = ulang.
- **Gerbang R3 dibaiki (16 Dis 15:20):** URL MCP dalam `site/content/judges.md` melimpah 28 px pada 320 px (`floor /judges` merah di Depot) → kod sebaris `wrap-anywhere` dalam `site/components/judges/guide.tsx`; penanda limpahan e2e kini melangkau kandungan yang dikurung kotak tatal sendiri. Laman hidup v0.2.5 belum membawa teks MCP (dibawa v0.2.6 dalam J2h).
- **R3 ✅ (16 Dis 14:38–, D58).** Pelayan MCP Forge `rovo:mcp` «Cutoff plot checks»: empat tindakan baca ejen (tanpa cipta sub-tugas) untuk ejen
  Rovo Studio dan klien MCP (`mcp.atlassian.com/forge/<appId>`, admin tapak menghidupkan alat). `app.rovo` diisytihar; dev **6.1.0** di `one-atlas-asus`.
  Borang portal JSM DIPOTONG (tapak juri 0 meja servis; ≈ 360 min > baki hingga beku). Hidup = wakil **k-b4fce3e2** → **R3h**.
- **Potongan seterusnya:** baris wakil yang tiba (tiada potongan hos tanpa wakil sebelum J7b).
  Baris menunggu wakil: **J3** akhir (k-dbd25869), **R2h** (k-c7224b2d), **J2h (1)** + **H5r** (k-0d3e0943), **R3k** (k-040caed7), **H1r** (k-c9dca685).
  **J7b** = Isn 21 Dis 12:00 MYT (tarikh tangga bonus, bukan potongan tunggu).
- **R2 ✅ bahagian hos (16 Dis 13:52–, D57).** Panel work item kini ada «Related work»: Teamwork Graph API curated query `jiraWorkItemHierarchy`
  sebagai pengguna (sub-tugas + kerja dipaut/menyekat/induk), config `rules.json` → `graph.related`, skop `read:graph:issue:jira` +
  `read:graph:issue-status:jira`. Pertanyaan sah atas SDL TWG hidup; dev **6.0.0** di `one-atlas-asus`. Log hidup = wakil **k-c7224b2d** → **R2h**.
  Production 2.0.0 belum membawa R2 → J2h (0) deploy semula production SEBELUM H1.
- **J2 bahagian hos ✅ (16 Dis 12:50–, D56).** Webtrigger P0 dibuang (manifest + `src/index.ts`, ujian `tests/manifest-production.test.ts`);
  **production 2.0.0** dideploy (`forge-deploy.sh production`, tag `forge-production-kini` = 7b6ddf8; tidak layak Runs on Atlassian = egress JRC, dijangka).
  Satu tapak = satu persekitaran: dev di `sasateguh-dev` DIBUANG (tapak bersih, tiada CUT) untuk H1 juri; `one-atlas-asus` kekal dev (kini 6, D57) sehingga
  wakil k-0d3e0943 ditutup. Wakil: **k-bbda87af** (pautan Sharing, had Kha 17 Dis 20:00) → **k-8e775d55** (H1 pasang di `sasateguh-dev`, had Jum 18 Dis 20:00).
  Laman **v0.2.5** (JUDGES/dek/bundle semasa) hidup, `check-preview` 0 kebocoran / 140 semakan 0 masalah, `meta-awam` rc 0; `docs/bukti/j2/hidup.txt`.
- **R1 ✅ (16 Dis 11:37–, D55).** Dua peraturan aliran kerja Jira (`jira:workflowValidator`): `cutoff-not-blocked` dan `cutoff-evidence-complete`;
  dev 5.x (ketika itu di kedua tapak; kini `one-atlas-asus` sahaja, D56), peralihan Jira sebenar diukur (`docs/bukti/r1/hidup.txt`). Cabang `Blocked` / `Needs review` hidup = baris **C9h (a2)**.
- **C13h ✅ (16 Dis 09:14–, D53 + D54).** Laman penuh hidup di belakang pratonton, **v0.2.4** (skrip halaman menunggu bersih, D54), video YouTube terbenam; `docs/bukti/c13h/`. Semakan hidup
  menemui halaman menunggu membawa isi laman yang masih tertutup dalam data respons (termasuk pautan video) → dibaiki + ujian respons mentah.
  Semakan semula selepas setiap deploy laman: `node site/scripts/check-preview.mjs https://cutoff.sasateguh.com <folder>`.
- **Pembaikan gerbang hantar ✅ (16 Dis, D52).** README EN/BM + fail komuniti (sebahagian J5) dan slaid «What's next» (sebahagian J4) ditulis
  awal kerana tetingkap 7 hari gerbang hantar menolak setiap potongan tanpanya; `gilap readme` rc 0. Dek Linkproof = kerja #8241.
- **C9p ✅ (15 Dis 20:56–, D51).** Klik hidup wakil 14 Dis (C1, H2, H6, H7) dibaca: panel, sebab, sub-tugas, eksport, «Re-run live» dan
  ejen Rovo berfungsi dalam Jira; «Remove sample» GAGAL dan contoh tidak boleh dimuat semula → H6/H7 menjawab tanpa data. Dibaiki,
  kitaran Load → Remove → Load lulus atas Jira sebenar (`docs/bukti/c9h/ukur-sasateguh-dev.txt`), dev **5.1.0**. Bukti UI akhir
  H2 + H6 + H7 = wakil **k-0d3e0943** (had Kha 17 Dis 20:00 MYT).
- **C13 ✅ (13 Dis 19:00–, D49).** Laman demo penuh di belakang pratonton: `/` (dunia piksel JRC, tiga jawapan, 13 semakan
  dari locales app, tangkapan produk, laluan juri), `/try` (pengesah: enjin + keputusan + kiraan piksel app SAMA dibundel
  `scripts/jana-laman.mjs` → `site/public/engine/`, lima contoh sintetik meliputi tiga jawapan), `/judges` (`docs/JUDGES.md`),
  `/deck` (PDF selepas suis). Produk contoh kit dibuang. E2e laman Depot Sandbox 36/36 lulus (WebKit iPhone 13 + Chromium 1440); bukti `docs/bukti/c13/`.
  Pembaikan semakan (D50, 13 Dis 21:00): video terbenam di `/` (youtube-nocookie, fullscreen; sementara poster + nota sehingga
  `kit.config.json` `video` diisi pada C13h) + toast BI lama ditutup bila bahasa ditukar; e2e semula 36/36.
- **C12h ✅ (rujukan, D48).** Wakil H6/H7 pertama dibaca 14 Dis (`docs/bukti/h6|h7/`): tindakan dan penyambung tanpa ralat, tiada data contoh.
- **C11 ✅ (rujukan, D46–D47).** Ejen `cutoff-agent` + 5 tindakan (`src/rovo/`); prompt `static/agent/prompt.txt`.
- **C12 ✅ (rujukan, D45).** Penyambung Teamwork Graph `cutoff-evidence` (`docs/CONNECTOR.md`); belum deploy = C12h.
- **C10 ✅ (rujukan, D44).** Dev versi 4 di kedua tapak; H2 hidup = wakil **k-0d3e0943**.
- **J1 ✅ (rujukan, D43):** dek + video rangka dari enjin pakej; wakil YouTube `k-8e11323f` (had Sel 15 Dis 20:00).
- **C9 ✅ (rujukan, D42):** «Load sample» / «Re-run live» / «Remove sample» + `docs/JUDGES.md` dijana. Baki hidup = baris **C9h**.
- **C8 ✅ (rujukan, D41):** Eksport di panel. Deploy Forge seterusnya = naik taraf MAJOR (skop D39 + `manage:jira-configuration` D42).
- **C7 ✅ (rujukan, D39–D40):** panel keputusan + admin + «Save plot set» berkeping. Belum deploy Forge (naik taraf major skop).
- **W1h (rujukan):** `https://cutoff.sasateguh.com` mod menunggu; semakan selepas suis = kerja barisan **#7553**.
- **C1 ✅ (15 Dis):** `resolver.hello` dari panel terbukti (`docs/P0.md` §2).
- **Peraturan susunan masa (bukan menunggu):** beku keluasan **Khamis 17 Dis 08:00 MYT** — C11 ✅ + C12h ✅ sebelum had; R1 ✅ sebelum had.
- **Sekatan diketahui:** cakera hos 19 GB bebas (13 Dis 14:29 UTC, 97 %) — `df -h /` sebelum setiap deploy. Beban hos tinggi (purata
  ≈ 46): ujian pelayar panjang memerlukan `test.setTimeout` sendiri.
- **J3b ✅ (16 Dis 17:30–, D65).** Draf filem 182 s disuarakan (`vp`) dan dirender: 13 babak ikut `video/shots.json`, satu baris suara setiap babak,
  kamera dan klik sebagai data dalam `video/index.tmpl`. 16 gambar sementara bernama SHOTS (12 = UI sebenar dalam pratonton, 4 = kad «Draft»);
  `node scripts/semak-syot.mjs --final` kekal rc 1 sehingga semuanya diganti. Ujian `tests/pakej/filem.test.ts`. README masih menyebut 76 s
  kerana pautannya masih video lama; ditukar bersama pautan dalam J3.

## Dipindah 17 Dis 2026 (J3)

- **J3c ✅ (17 Dis 08:38–, D88).** Kamera + klik video juri dilaras pada 13 tangkapan Jira sebenar dan diikat pada masa perkataan suara
  (syot 16 «Supplier acts» kini muncul semasa ayatnya, bukan selepas suara tamat). Klik syot 08 jatuh pada ruang kosong → butang «Create 3 sub-tasks».
  Ujian filem membaca PNG: klik mesti atas butang biru Jira, kamera berhenti, gerak tidak bertindih. Bingkai `docs/bukti/j3c/`. Video belum dirender semula.
- **C9v ✅ (17 Dis 08:13–, D87).** Gerbang menolak C9u: `manifest.yml` menamakan hos laman (`cutoff.sasateguh.com`) untuk ikon `graph:connector` —
  PRD §5.1 = JRC sahaja. Ikon kini data URI `site/app/icon.svg` (ujian mengikat fail + tiada `http(s)://`). Production (minor, major 3) + dev = 01bd911
  (`docs/bukti/c9v/deploy.txt`). Wakil **k-dab5f220** dikemas (cubaan 2): ulang syot 11–13 + catat `src` ikon; ikon masih pecah = dapatan, bukan URL laman.
- **C9u ✅ (17 Dis, D86).** Pautan Rovo ke `/browse/` tapak sebenar (prompt memaut URL tindakan sahaja); 13 tangkapan dalam `video/assets/`;
  k-10a620c4 «Re-run live» LULUS. Ikon = diganti C9v.
- **H1f ✅ (17 Dis 06:23–, D85).** «Load sample» menulis sifat isu panel Cutoff (+ bendera) SEBAGAI PENGGUNA pada setiap work item contoh
  bila tiada — cara Jira sendiri mengingat panel yang ditambah; panel yang pengguna tambah/lipat dibiar; gagal = contoh tetap dimuat. Templat kunci +
  modul = `config/sample.json` → `panel`. REST hidup (projek sementara CUH, `sasateguh-dev`): 5 / 5 ditulis, Load selepas Remove = 0 tulisan
  (`docs/bukti/h1f/ukur-rest.txt`). Dev **6.7.0** + production (minor selepas 3.5.0) = 1e6ea00. JUDGES/SUBMISSION/jalur contoh: «View app actions» = sandaran.
- **C9s ✅ (17 Dis 05:41–, D84).** «Create follow-up tasks» dan tindakan Rovo membaca sub-tugas sedia ada (sebagai pengguna) dan tidak mencipta
  tugas yang ringkasannya sudah ada (EN atau BM); panel menamakannya («Already sub-tasks of …»). Production **3.5.0**, dev **6.6.0** = 9147bc1.
  Bukti `docs/bukti/c9s/` (tangkapan WebKit iPhone 13). Klik hidup di Jira ikut larian juri 3 selepas H1f.
- **H1r ✅ (17 Dis 05:32–, D83).** Larian juri kedua wakil k-c9dca685 (production 3.3.0, `sasateguh-dev`): **3 min 21 s, 9 klik** — sasaran ≤ 3 min /
  ≤ 6 klik belum dicapai (masa termasuk ≈ 5–10 s skrip pelayar setiap klik; Atlassian memasang 63 s). 0 ralat; Remove → Load beri CUT-1..5 sama (D69).
  Dapatan: Jira mengingat panel yang ditambah sebagai sifat isu → **H1f** (Load sample membuka panel sendiri, −2 klik). `docs/TEST-RESULTS.md` § H1 baris 2.
- **C9r + R2h + R3k ✅ (17 Dis 04:49–, D82).** Tiga butir wakil dibaca: contoh, ejen Rovo, Rovo Search (H7), Related work dan klien MCP luar LULUS di
  `one-atlas-asus`. Satu pepijat: «Re-run live» memulangkan jawapan tersimpan → kini membaca peta semula (production **3.4.0**, dev **6.5.0** = 6bcc167).
  Sahkan klik hidup = wakil **k-10a620c4** (Jum 18 Dis 20:00 MYT). `docs/JUDGES.md` langkah 2 menyebut tip Jira: laman membawanya pada deploy seterusnya.
- **J8a ✅ (17 Dis 02:50–, D81).** `semak_hantar` dibaca awal (PL-146): GAGAL 0. P33 dibaiki — skrip gerbang yang README sebut diuji di bawah
  bash 3.2 (`scripts/uji-bash32.sh`, `.github/workflows/bash32.yml` imej `bash:3.2`, ujian `readme-repo`); P5 «Open rings» → «Rings that do not close»;
  P13/P20 positif palsu (tempoh pengeluaran sintetik, tarikh guna peraturan); P22 `panel-blocked.png` diganti dalam J5 (tangkapan Jira sebenar). README 481 ujian.
- **J5d ✅ (17 Dis 02:14–, D79).** Kerja ~/ops #8375 siap (CHANGELOG dalam skop, C0 tanpa nota). `CLAUDE.md` + `NEXT.md` keluar dari git
  (`git rm --cached` + `.git/info/exclude`; kekal di hos), `CHANGELOG.md` akar ditulis (tarikh UTC + versi production/laman). `gilap readme ~/cutoff` rc 0.
  Pembaikan penyemak (D80): tajuk 13 Dis = laman 0.1.0 (halaman menunggu), laman 0.2.0 + halaman Jira dipindah ke tarikh deploy/komit sebenar.
- **J5c ✅ (17 Dis 01:08–, D78).** `site/README.md` tidak lagi menunjuk ke `CLAUDE.md`; `tests/readme-repo.test.ts` menolak sebutan nota dalaman.
- **J2h (2) ✅ (16 Dis 19:51–, D67).** Pautan pasang production (Sharing) dalam `site/kit.config.json` `install` dan `docs/JUDGES.md`
  (antara penanda `install-link`, dibaca sendiri di repo; laman menukarnya dengan butang «Install in Jira»). Laman **v0.2.6** hidup membawa JUDGES H1p,
  teks MCP R3 dan enjin G7; `meta-awam` rc 0, `check-preview` 140/140 (cubaan kedua; cubaan pertama 2 pemain YouTube 320 px semasa beban hos 39).
  Bukti `docs/bukti/j2h/laman-v0.2.6.txt`, ujian `site/tests/judges.test.mjs`.
- **H1p ✅ (16 Dis 19:25–, D66).** Empat dapatan larian juri pertama dibaiki: JUDGES langkah 3 + jalur contoh menyebut «View app actions» → Cutoff;
  `decision.reasonOrder` (config) meletakkan hutan tanpa bukti di depan dalam Needs review, jadi tajuk CUT-3 dan peta lalai = SCU-007; sub-tugas
  membawa «How to fix» (EN/BM). Dev **6.3.0** + production **3.2.0** = 1521aef (`docs/bukti/h1/`). Syot 06 tidak lagi perlu «Show on map».
  Laman membawa JUDGES baharu sejak v0.2.6 (J2h 2).
