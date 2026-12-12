# PRD — Codegeist 2026 · entri `2026-codegeist-2026` · tiga projek: Cutoff (utama) + Linkproof + Sunclaim

Ditulis Jumaat 11 Dis 2026 (MYT) oleh sesi peringkat 2. Tutup rasmi **Rabu 23 Dis 2026, 04:00 MYT** (22 Dis 12:00 PST).
Keputusan dan sebab: `~/PASTE-CODEGEIST-2026-FABLE.md`. Fakta acara: `~/PASTE-CODEGEIST-2026-FAKTA.md`.

<!-- PRD-MOD: penuh -->

Mod di atas terpakai pada projek utama (Cutoff). Linkproof (§6) dan Sunclaim (§6B) memakai skop minimum yang masih bersaing.
Keutamaan bila kapasiti bertembung: Cutoff > Linkproof > Sunclaim.

Tag sumber: `[LAMAN-CG26]` laman acara dibaca terus 11 Dis · `[BORANG-CG26]` medan borang hantaran sebenar (dirakam 25 Nov) · `[DOK-ATL]`
dokumen Atlassian dibaca terus · `[LAMAN-EC]` laman dan FAQ Suruhanjaya Eropah dibaca terus · `[UKURAN-SESI]` diukur di hos sesi ini ·
`[CARIAN-DEVPOST]` · `[REKOD-RUMAH]` · `[INGATAN]` dari ingatan model, WAJIB dipetik dari sumber rasmi sebelum masuk teks awam · `[PENDAPAT]`.

## 0. Bagaimana pembina membaca PRD ini

- Setiap keputusan reka bentuk sudah dibuat di sini. Bila PRD berkata «ukur, kemudian ikut peraturan X», ikut peraturan itu; jangan
  buka semula pilihan. Perkara yang benar-benar tiada dalam PRD: pilih yang paling ringkas yang memenuhi §3, rekod satu baris D dalam
  `docs/02-DECISIONS.md` repo, teruskan.
- Tiga repo, tiga projek autopilot, tiga cerita. Jangan kongsi kod, nama, teks atau aset antara Cutoff, Linkproof, Sunclaim dan Ratchet
  (`~/codegeist`): peraturan menuntut «each Submission must be unique and substantially different from each of the Entrant’s other
  Submissions» `[LAMAN-CG26]`.
- Sesi ini tidak membina dan tidak mencetus. Pembina tidak menghantar borang, tidak menekan Submit dan tidak menjadikan apa-apa awam;
  itu lorong rumah (pintu awam, sesi tangan, lorong Submit).
- Cara bina (dasar pemilik 29 Nov: entri pertandingan dibina dalam sesi terus kerana lebih laju daripada barisan): PRD ini boleh
  dilaksana oleh (a) sesi terus dalam repo, atau (b) projek autopilot yang dicetus rantai. SATU cara pada satu masa bagi setiap repo
  (pekerja autopilot menolak bila ada sesi lain dalam repo). Bila pelari tertahan (cakera, barisan), sesi terus mengambil alih dari
  `NEXT.md` repo.
- Langkah pertama setiap potongan: `date -u`, `python3 ~/kit-pemenang/alat/cari.py giliran <repo>`, baca `NEXT.md` repo.
- Kekal walau masa sempit: aliran teras §4.1, contoh satu klik, panduan juri dengan angka, pautan pasang, video. Yang lain boleh gugur
  ikut §13.

## 1. Acara dan syarat yang mengikat

- Wajib `[LAMAN-CG26]`: «Entrants must build an app using Atlassian’s Forge platform and integrate with at least one Atlassian product or
  platform capability (Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, Rovo)».
- Fungsi `[LAMAN-CG26]`: «The Project must be capable of being successfully installed in a judge’s test environment via an installation
  link, it must run consistently on the platform for which it is intended, and it must function as depicted in the video and/or expressed
  in the text description.»
- Kriteria, sama berat (20 % setiap satu) `[LAMAN-CG26]`: Technological Implementation · Design · Potential Impact · Innovation/Idea ·
  Presentation. Petikan penuh setiap kriteria ada dalam blok IDEA fail FABLE. Seri diputuskan oleh kriteria pertama (Technological
  Implementation).
- Peringkat 1 penjurian lulus/gagal: «reasonably fits the theme and reasonably applies the required APIs/SDKs». Tema `[LAMAN-CG26]`:
  «Build an app on Atlassian’s Forge platform that uses that context to help teams ship with confidence – whether that’s surfacing the
  right knowledge at the right moment, connecting work across silos, or turning organizational data into a decision that actually moves
  work forward.»
- Tapak juri (pengurus acara, forum 45901): «judges' sites will have Rovo, the Teamwork Graph API and Forge LLMs available. In your
  testing instructions, list what the app needs … and any setup steps.» JSM dan Confluence TIDAK disebut: aliran teras ketiga-tiga projek
  berjalan pada Jira sahaja.
- Video `[LAMAN-CG26]`: «should be less than five (5) minutes», «must be uploaded to and made publicly visible on YouTube», «must not
  include third party trademarks, or copyrighted music or other material unless the Entrant has permission». Petua penganjur (kemas kini
  47934): «Show your real app working in the Atlassian product you integrated with.» «Call out how you use Forge, plus any bonus prize
  features.»
- Bahasa bahan hantar: Inggeris. Repo awam tidak diwajibkan. IP kekal milik peserta.
- Bonus: SATU pilihan setiap hantaran `[BORANG-CG26]`; «The same Submission can win up to one Grand Prize and one Bonus Prize.»
- Penjurian 6 Jan 05:00 – 4 Feb 09:00 MYT 2027. App mesti hidup sepanjang tempoh itu.

### AI dalam acara ini (klasifikasi D49 rumah)

- Peraturan rasmi tidak menyebut alat AI sama sekali; topik forum 46113 belum dijawab penganjur `[LAMAN-CG26]`.
- Borang hantaran MEWAJIBKAN medan «Which AI tools have you leveraged while working on this project?» `[BORANG-CG26]`. Maknanya alat AI
  dijangka. Klasifikasi: tiada larangan, tiada nasihat «be human» → teks hantar ditulis oleh agen dalam suara pemilik (ayat pendek,
  fakta sebenar).
- D366: jawab medan wajib itu dengan satu ayat benar yang minimum: `Claude Code for coding help. ElevenLabs for the voice-over.`
  (buang bahagian kedua jika video akhirnya tanpa suara sintetik). Tiada pendedahan AI lain di README, dek, video, laman atau medan lain.
- Tiada panggilan Forge LLM dalam mana-mana projek: «Codegeist does not provide credits for Forge LLM usage» `[LAMAN-CG26]` dan LLM dibil
  `[DOK-ATL]`. Ciri bahasa semula jadi = ejen Rovo tapak pengguna sahaja.

## 2. Cutoff: masalah dan pengguna

**Masalah.** «The EUDR applies from 30 December 2026 to large and medium-sized businesses, as well as micro and small businesses covered
by the EU Timber Regulation and from 30 June 2027 for other micro and small businesses.» `[LAMAN-EC]` Pengendali mesti mengumpul koordinat
setiap plot asal dan menyerahkan pernyataan due diligence ke Sistem Maklumat EU. Fail koordinat datang daripada ramai pembekal dan sering
rosak: titik bagi plot besar, latitud dan longitud tertukar, poligon tidak tertutup, plot dituntut dua pembekal. Tiada siapa tahu
penghantaran mana yang selamat diisytiharkan sehingga saat akhir.

**Pengguna, ikut keutamaan.**
1. Pegawai pematuhan / kelestarian di syarikat yang mengeksport atau mengimport sawit, getah, koko, kopi, soya, kayu atau produk lembu
   ke EU. Dia memutuskan sama ada satu penghantaran boleh diisytiharkan.
2. Wakil pembekal (kilang, koperasi, pengumpul) yang menyerahkan fail plot.
3. Meja logistik yang perlu tahu «penghantaran Jumaat ini tersekat atau tidak, dan siapa mesti bertindak».

**Kenapa Jira.** Setiap penghantaran sudah menjadi satu kerja dengan pemilik, tarikh dan tugasan susulan. Cutoff menambah bukti plot dan
keputusan pada work item itu; Rovo dan Teamwork Graph menjadikannya boleh ditanya.

**Ayat produk (EN, untuk Elevator pitch, ≤ 200 aksara):**
`Cutoff checks every farm plot behind a shipment against EU deforestation rules and the EU's own 2020 forest map, inside Jira, before you file the due diligence statement.`

**Apa yang Cutoff TIDAK dakwa (wajib ada dalam app, README, video):** ia tidak menghantar ke Sistem Maklumat EU; ia tidak memutuskan
pematuhan. FAQ Suruhanjaya: «GFC 2020 is not intended as definitive source of information for compliance.» dan «the fact that the
geolocation provided falls within an area considered as forest does not automatically lead to a conclusion of non-compliance»
`[LAMAN-EC]`. Label keputusan app: `Evidence complete`, `Needs review`, `Blocked`. Perkataan «compliant» tidak dipakai.

## 3. Hasil yang diukur (Cutoff)

| # | Hasil | Cara ukur | Kriteria rasmi |
|---|---|---|---|
| H1 | Dari pautan pasang ke keputusan pertama ≤ 3 minit dan ≤ 6 klik pada tapak KEDUA (bukan tapak bina) | Sesi pelayar mengikut `JUDGES.md` dari langkah 1; masa dan klik direkod di `docs/bukti/` | Technological Implementation, Design |
| H2 | Contoh satu klik menghasilkan angka TEPAT yang tertulis dalam `JUDGES.md` (bilangan pembekal, plot, penghantaran bagi setiap keputusan); «Remove sample» memulihkan tapak | Ujian hujung ke hujung + bacaan REST selepas buang | Technological Implementation |
| H3 | Enjin: ≥ 12 semakan berasingan, setiap satu dengan petikan sumber; ≥ 60 ujian unit lulus; fail emas bagi setiap kegagalan §5.3 | `npm test`; jadual semakan dijana dari config | Technological Implementation |
| H4 | Saringan hidup: poligon 5 ha dijawab ≤ 8 s (p95 atas 20 larian dari runtime Forge); ulangan dari cache ≤ 1 s | `forge logs` + ukuran dalam `docs/TEST-RESULTS.md` | Technological Implementation |
| H5 | Laluan emas tidak gagal 5 kali berturut pada dua tapak | Skrip larian + log | Technological Implementation |
| H6 | Ejen Rovo menjawab 3 soalan skrip dengan betul pada tapak ber-Rovo (transkrip disimpan) | Sesi pelayar | Innovation/Idea, Design |
| H7 | Penyambung Teamwork Graph: selepas Connect, rekod bukti contoh ditemui dalam Rovo Search (tangkapan) | Sesi pelayar di tapak ber-Rovo | Innovation/Idea (bonus) |
| H8 | Video 150–200 s menunjukkan app sebenar dalam Jira dari masalah ke keputusan, termasuk bonus | §10 | Presentation |
| H9 | Laman demo hidup dengan pengesah interaktif; lulus WebKit iPhone 13 tanpa limpahan | `rupa` + semakan meta §10 | Design, Presentation |
| H10 | Juri bebas rumah (peringkat 4) memberi ≥ 40/50 sebelum T−48 j, dan tiada pesaing Specialized yang dibandingkan mendahului pada kriteria yang sama | Gelung juri rumah | semua |

## 4. Skop Cutoff

### 4.1 Teras (mesti siap pada gerbang teras, §13)

1. **Terima fail plot.** Dalam halaman app: tampal atau muat naik GeoJSON bagi satu set plot (pembekal, komoditi, negara pengeluaran,
   tempoh pengeluaran). Fail ≤ 25 MB.
2. **Pengesah geometri** (§5.3): keputusan setiap plot dengan sebab, petikan dan cadangan pembaikan.
3. **Saringan hutan 2020** (§5.4): peratus plot yang hutan pada 31 Dis 2020 mengikut peta Global Forest Cover 2020 JRC, dipapar sebagai
   angka dan sebagai peta (bentuk plot di atas lapisan hutan).
4. **Keputusan penghantaran** pada work item Jira (§5.5): panel menunjukkan `Evidence complete` / `Needs review` / `Blocked`, setiap
   sebab, siapa mesti bertindak, dan butang «Create follow-up tasks».
5. **Eksport**: GeoJSON bersih, satu fail setiap negara pengeluaran, sedia dimuat naik pengguna ke Sistem Maklumat EU + ringkasan bukti
   (PDF atau halaman cetak). Butang bertulis «Export», bukan «Submit».
6. **Contoh satu klik + buang contoh** (§5.7).
7. **Ejen Rovo «Cutoff»** dengan tindakan (§5.6).

### 4.2 Satu «wow»

Peta hutan rasmi di bawah setiap plot, hidup: tampal SEBARANG poligon di dunia → dalam beberapa saat app menjawab «x % daripada plot ini
hutan pada 31 Disember 2020 (JRC GFC2020 v4, 10 m)», melukisnya, dan menyenaraikan apa yang salah pada geometri. Video dibuka dengan ini.

### 4.3 Regangan (hanya selepas gerbang teras; ikut peraturan minit §13)

Tertib: (a) penyambung Teamwork Graph (§5.6) — ini syarat tuntutan bonus, jadi ia regangan PERTAMA dan dibina sebaik teras lulus;
(b) pengesah `jira:workflowValidator` (pilihan admin; modul preview, jenis projek diisytihar melalui `projectTypes` `[DOK-ATL]`);
(c) borang portal JSM «Submit plot data» bila JSM ada di tapak; (d) `rovo:mcp` dengan alat semak plot (hanya jika `forge lint` menerima
`app.rovo` pada versi CLI semasa); (e) pertanyaan Teamwork Graph API (curated query) untuk menyenaraikan kerja berkaitan;
(f) bahan penyenaraian Marketplace (logo, sepanduk, tiga sorotan, privasi, sokongan) dan hantar untuk disenarai, HANYA jika akaun rakan
Marketplace sudah wujud menjelang Jumaat 18 Dis (butir `k-46c4e602` entri kembar); app yang disenarai = salinan kedua, salinan juri kekal
dikongsi melalui pautan (§6).

### 4.4 Larangan skop (bukan kerja projek ini)

- Tiada integrasi atau penghantaran ke Sistem Maklumat EU. Tiada dakwaan pematuhan. Tiada analisis satelit sendiri.
- Tiada panggilan Forge LLM; tiada model luar; tiada kunci API berbayar.
- Tiada data plot atau nama pekebun sebenar. Data contoh = bentuk sintetik, nama fiksyen.
- Tiada ciri Bitbucket, semakan gabung, kesediaan keluaran perisian (wilayah Ratchet).
- Tiada pelayan sendiri dalam laluan app (laman demo sahaja dihos di hos rumah).

## 5. Cutoff: reka bentuk yang sudah diputuskan

### 5.1 Bentuk app

| Perkara | Keputusan | Sebab |
|---|---|---|
| Produk | Jira sahaja (satu produk). Modul JSM, bila ada, ialah modul Jira | Penyambung Teamwork Graph: «only available for apps installed into Jira»; app berbilang produk hanya boleh disenarai berbayar `[DOK-ATL]`; tapak juri: Jira pasti ada |
| Modul teras | `jira:globalPage` (halaman Cutoff) · `jira:issuePanel` (keputusan penghantaran) · `jira:adminPage` (tetapan) · `rovo:agent` + `action` · `function`/resolver | Tiga permukaan yang juri lihat tanpa konfigurasi |
| UI | Custom UI (React) dengan komponen dan token Atlassian Design System pada ketiga-tiga permukaan; cerah dan gelap | Peta SVG + lapisan imej perlukan Custom UI; rupa asli Jira = kriteria Design |
| Tempat enjin berjalan | Enjin geometri = modul TypeScript tulen yang berjalan di PELAYAR (Custom UI) bagi fail yang ditampal atau dimuat naik, dan di backend bagi tindakan Rovo dan semakan semula. Plot yang sudah dinormalkan dihantar ke backend berkeping; had muatan resolver diukur di P0 | Fail hingga 25 MB tidak boleh melalui satu panggilan resolver; enjin yang sama juga dipakai laman demo |
| Storan | Ukur di P0: Forge SQL jika migrasi lulus pada kedua-dua tapak dalam spike ≤ 2 jam; selain itu KVS + Custom Entities (geometri besar dipecah) | Hubungan plot ↔ penghantaran lebih mudah dalam SQL; jangan bertaruh pada ciri yang gagal di tapak kedua |
| Egress | `external.fetch.backend` dan `external.images`: `https://ies-ows.jrc.ec.europa.eu` sahaja | Peta rasmi; satu hos. App tidak layak Runs on Atlassian (bukan bonus 2026) |
| Bahasa UI | EN + BM dari hari pertama: `locales/en.json`, `locales/ms.json`; lalai EN; BM bila locale pengguna `ms` | Nilai tetap 1. Bahan hantar kekal Inggeris |
| Nilai boleh ubah | `config/rules.json`: ambang 4 ha, 6 digit, tarikh potong, nama lapisan `gfc2020_v4`, URL WMS, had 25 MB / 1,000 / 10,000, ambang semakan hutan, senarai komoditi; tetapan admin menindih yang munasabah (lapisan, ambang) | Nilai tetap 3: kod membaca, tidak menyimpan. Peraturan EU berubah |
| CLI | `@forge/cli` terkini pada P0 (11 Dis: 16.1.0; `@forge/teamwork-graph` 5.4.2) `[UKURAN-SESI]`; Node 22 dari nvm, bukan `/usr/bin/node` | Ratchet dipin lama kerana `app.rovo`; projek baharu mula dari terkini |

### 5.2 Model data

`Supplier` (nama, negara) · `PlotSet` (pembekal, komoditi, negara pengeluaran, tempoh pengeluaran, cap jari fail, plot, status) ·
`Plot` (jenis, geometri, luas ha, semakan, saringan) · `ShipmentLink` (id work item, set plot, komoditi, kuantiti kg pilihan) ·
`Evidence` (plot, nota, rujukan lampiran Jira, penyemak, masa) · `Audit` (siapa, apa, bila). Koordinat kekal dalam storan Forge tapak
pengguna; tiada apa dihantar ke hos rumah.

### 5.3 Pengesah geometri (deterministik; setiap baris = satu semakan dengan petikan dalam UI)

| ID | Semakan | Keputusan bila gagal | Sumber |
|---|---|---|---|
| G1 | GeoJSON sah; jenis geometri Point, Polygon, MultiPolygon sahaja | Disekat | FAQ v5 hlm 78 «The format of the supported files in the Information System is GeoJson.» `[LAMAN-EC]`; RFC 7946 |
| G2 | WGS-84, tertib lon/lat, dalam julat; nilai seperti unit meter (\|x\| > 180) = unjuran salah | Disekat | FAQ v5 hlm 78 «WGS-84 coordinate format, with EPSG- 4326 projection» `[LAMAN-EC]` |
| G3 | ≥ 6 digit perpuluhan pada setiap koordinat | Amaran: «the Information System pads missing digits with zeros; your real precision is about N m» | FAQ v5 hlm 13 dan hlm 81 `[LAMAN-EC]`; Art. 2(28) `[INGATAN]` |
| G4 | Gelang poligon tertutup, ≥ 4 kedudukan, tidak bersilang sendiri, luas > 0 | Disekat | RFC 7946 §3.1.6 `[INGATAN]` |
| G5 | Luas geodesi (ha). Plot > 4 ha yang diberi sebagai titik, komoditi selain lembu | Disekat: «polygon required» | FAQ v5 hlm 13 «more than 4 hectares … must be provided using polygons» `[LAMAN-EC]` |
| G6 | Titik dibenarkan bagi plot ≤ 4 ha dan bagi premis lembu | Lulus dengan nota | FAQ v5 hlm 13 `[LAMAN-EC]` |
| G7 | Plot berada dalam negara pengeluaran yang diisytihar (sempadan Natural Earth 1:50m, dipermudah) | > 25 km di luar negara = Disekat; ≤ 25 km di luar = Perlu semakan («near the border; boundary data is coarse»); jika koordinat yang DITUKAR jatuh dalam negara itu: petunjuk «latitude and longitude look swapped» | Annex II `[INGATAN]`; Natural Earth (domain awam) `[INGATAN]` |
| G8 | Satu negara setiap «production place»; fail bercampur negara | Disekat + tawaran pecah fail ikut negara | FAQ v5 hlm 79 §7.13 `[LAMAN-EC]` |
| G9 | Plot pendua dalam satu set | Amaran | — |
| G10 | Pertindihan > 5 % luas antara plot pembekal BERBEZA | Perlu semakan: «claimed by two suppliers» | — (risiko tuntutan berganda) |
| G11 | Had: fail ≤ 25 MB; ≤ 1,000 baris tempat pengeluaran setiap produk; ≤ 10,000 setiap pernyataan | Amaran bila ≥ 80 % had; disekat bila lebih | FAQ v5 hlm 79 dan §7.16 `[LAMAN-EC]` |
| G12 | Poligon terlalu padat (bucu berlebihan) | Nota: cadangan ringkaskan | FAQ v5 hlm 81 `[LAMAN-EC]` |
| G13 | Tempoh pengeluaran diisi | Perlu semakan | Annex II `[INGATAN]` |

Kerja P0: petik Art. 2(28), Annex II dan «GeoJSON file description» Sistem Maklumat dari sumber rasmi (EUR-Lex melalui pintu ambil rumah
kerana bacaan terus memulangkan HTTP 202 kosong `[UKURAN-SESI]`; pautan huraian fail ada di FAQ v5 nota kaki 15). Setiap baris bertanda
`[INGATAN]` yang tidak dapat dipetik = buang petikannya dari UI dan teks awam, kekalkan semakan sebagai «good practice».

### 5.4 Saringan hutan 2020 (diukur boleh dibuat)

- Perkhidmatan: `https://ies-ows.jrc.ec.europa.eu/iforce/gfc2020/wms.py`, lapisan `gfc2020_v1` … `gfc2020_v4`. `GetCapabilities` dan
  `GetMap` = HTTP 200; **`GetFeatureInfo` = HTTP 500, jangan pakai** `[UKURAN-SESI]`.
- Permintaan yang diukur berjaya: `SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=gfc2020_v4&STYLES=&CRS=EPSG:4326&BBOX=<minLat>,<minLon>,
  <maxLat>,<maxLon>&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=TRUE` → PNG RGBA; piksel hutan legap `(77,146,33,255)`, bukan hutan
  lutsinar `[UKURAN-SESI]`. Tertib paksi WMS 1.3.0 + EPSG:4326 = lat, lon.
- Algoritma: kotak sempadan plot + pad, dibulatkan ke grid 0.001°; saiz imej supaya satu piksel ≈ 10 m, had 1024 × 1024 (plot lebih
  besar = resolusi berkesan dinyatakan); nyahkod PNG di backend (pustaka JS tulen berlesen MIT); kira piksel yang pusatnya di dalam
  poligon (lubang dihormati); `forestShare = pikselHutan / pikselDalam`.
- Titik (≤ 4 ha): bulatan seluas 4 ha (jejari ±113 m) sebagai kawasan saringan, dilabel «assumed 4 ha buffer». Jika «GeoJSON file
  description» rasmi menyatakan cara lain, ikut cara rasmi.
- Simpan bersama keputusan: lapisan, masa, kotak, saiz imej, bilangan piksel, sha256 PNG. Cache ikut cap jari geometri + lapisan.
- Ambang `[cadangan mesin]` dalam config: `forestShare ≥ 1 %` → «Forest present in 2020: evidence required»; antara 0 dan 1 % → nota
  tepi piksel; 0 → «No forest on this plot in 2020 (GFC2020 v4)». Admin boleh ubah.
- Gagal atau lambat (had 20 s, 2 cubaan): status «screening unavailable», penghantaran jadi `Needs review` dengan sebab itu; JANGAN
  `Blocked` kerana gangguan perkhidmatan luar.
- Data contoh membawa keputusan saringan yang DIPRAKIRA dari peta sebenar (bertanda tarikh), dengan butang «Re-run live». Contoh mesti
  berfungsi walaupun perkhidmatan JRC tergendala semasa penjurian.
- Ayat wajib di sisi setiap hasil: `Screening signal from the JRC Global Forest Cover 2020 map. Not a compliance decision.`
- Kerja P0: baca lesen dan syarat guna set data GFC2020 di katalog data JRC, petik ke `docs/DATA-SOURCES.md` (peraturan acara: «Entrant
  must be authorized to use them in accordance with any terms and conditions or licensing requirements»). Jika syaratnya melarang guna
  begini: undur ke «pengguna melampirkan hasil saringan sendiri» dan laporkan dalam NEXT; teras lain tidak berubah.
  Carian sesi ini `[CARIAN-WEB]` (belum dibaca terus): penerbitan JRC tentang peta ini menyatakan guna semula dibenarkan di bawah
  CC BY 4.0 dengan kredit dan tanda perubahan; Katalog Data JRC menyenaraikan akses tanpa had; petikan yang dicadang ialah «Bourgoin
  et al., Global map of forest cover 2020», dengan nombor versi. Ayat lesen bagi versi 4 belum ditemui pada satu halaman: sahkan di
  halaman katalog versi 4 (mula dari https://data.jrc.ec.europa.eu/dataset/10d1b337-b7d1-4938-a048-686c8185b290 dan
  https://forobs.jrc.ec.europa.eu/GFC), kemudian letak atribusi itu dalam app, README dan video.

### 5.5 Logik keputusan penghantaran

- `Blocked`: tiada set plot dipaut; atau mana-mana plot gagal G1, G2, G4, G5, G7, G8 atau melebihi had G11.
- `Needs review`: tiada yang disekat, tetapi ada amaran G3/G9/G10/G13, saringan belum ada, atau `forestShare` ≥ ambang tanpa bukti yang
  disemak orang bernama.
- `Evidence complete`: semua plot lulus, saringan ada, dan setiap plot ber-hutan-2020 ada bukti + penyemak + masa.
- Setiap sebab memaparkan: plot, semakan, petikan sumber, siapa bertindak (pembekal / pematuhan), dan butang cipta tugasan susulan
  (sub-tugas Jira dengan teks sedia).
- Semua tindakan orang direkod (audit). App tidak pernah menukar keputusan orang secara senyap.

### 5.6 Rovo dan Teamwork Graph

- **Ejen Rovo «Cutoff»** (`rovo:agent`) + tindakan (`action`): `list-shipments-by-verdict`, `explain-shipment`, `supplier-gaps`,
  `check-geojson` (tampal koordinat dalam sembang → keputusan geometri). Tindakan baca sahaja kecuali «create follow-up tasks» yang
  meminta pengesahan. Soalan skrip untuk H6: «Which shipments are blocked and why?», «What is missing from <supplier>?», «Is CUT-3
  ready to declare?».
- **Penyambung Teamwork Graph** (`graph:connector`, kunci `cutoff-evidence`, jenis objek `atlassian:document`), TANPA konfigurasi luar
  (senario yang didokumentasi: «an app that operates entirely within Atlassian boundaries» `[DOK-ATL]`). Skop `write:object:jira`,
  `read:object:jira`, `delete:object:jira`. Satu dokumen bagi setiap set plot: tajuk, pautan dalam ke halaman app, ringkasan teks
  (pembekal, negara, komoditi, bilangan plot, jumlah luas, keputusan, tarikh). **Tiada koordinat dan tiada nama individu dalam objek
  graf**: syarat penyambung melarang menyimpan data terkawal dan «special categories» `[DOK-ATL]`, dan koordinat pekebun kecil boleh
  menjadi data peribadi. Isytihar `capabilities` (replicatesPermissions false, syncFidelity mirror kerana buang contoh mesti memadam objek graf juga, supportsIncrementalSync true) dan
  tulis `docs/CONNECTOR.md` (skop data, kebenaran, segerak, pemadaman) seperti yang dituntut bagi penyambung pihak ketiga `[DOK-ATL]`.
  Nama penyambung = nama app.
- Mengaktifkan penyambung perlukan admin organisasi: Atlassian Administration → Apps → tapak → Connected apps → View app details →
  Connections → Connect `[DOK-ATL]`. Aliran teras TIDAK bergantung padanya; `JUDGES.md` meletakkannya sebagai bahagian «Teamwork Graph
  (3 minutes, optional)» dengan langkah tepat dan hasil yang dijangka.
- **Tuntutan bonus hanya atas bukti hidup.** Tangga pilihan borang Cutoff, diputuskan Isnin 21 Dis 12:00 MYT: (1) H7 tercapai
  (penyambung hidup, tangkapan Rovo Search) → Teamwork Graph; (2) pertanyaan Teamwork Graph API (regangan e) terbukti → Teamwork Graph
  atas asas «consumes data»; (3) pautan tiket semakan Marketplace bagi Cutoff wujud → Best Marketplace published app; (4) selain itu
  → Best Agents (modul `rovo:agent` sudah ada). Teks borang dan video dibetulkan mengikut pilihan sebenar.

### 5.7 Data contoh dan panduan juri

- «Load sample»: cuba cipta projek Jira `CUT` («Cutoff sample») sebagai pengguna; jika tidak dibenarkan, pemilih projek sedia ada.
  Kandungan: 1 pengeksport fiksyen, 6 pembekal fiksyen, ±40 plot sintetik di kawasan pertanian sebenar (sekurang-kurangnya tiga negara
  dan tiga komoditi), 5 penghantaran yang meliputi ketiga-tiga keputusan. Mesti termasuk: satu fail lat/lon tertukar, satu titik bagi
  plot 6 ha, satu poligon bersilang sendiri, satu pertindihan antara dua pembekal, satu plot ber-hutan-2020, satu set dengan < 6 digit. Plot contoh yang ber-hutan diletak di dalam
  kawasan hutan lindung yang jelas, bukan di atas ladang sebenar, supaya tiada pemilik tanah sebenar kelihatan dituduh.
- Nama syarikat dan orang rekaan yang jelas fiksyen; bentuk plot dijana skrip, bukan salinan lot sebenar. Notis dalam app dan README:
  `Sample plots are synthetic shapes. They do not represent real farms or companies.`
- «Remove sample»: SATU dialog pengesahan yang jelas (pesaing ditegur kerana butang dua-klik tanpa penjelasan, forum 46002), kemudian
  ringkasan apa yang dibuang.
- `JUDGES.md` (≤ 10 minit): keperluan tapak di baris pertama («Jira. Rovo optional. Teamwork Graph step needs an org admin.»), pautan
  pasang, 6 langkah bernombor, jadual «numbers you should see», bahagian pilihan Rovo dan Teamwork Graph, cara buang, apa yang app cipta
  di tapak. Salinan yang sama dihos di laman demo supaya panduan berfungsi tanpa repo awam.

## 6. Linkproof (projek kedua, kategori Apps for Business Teams, skop minimum)

**Masalah.** Kempen dilancarkan dari work item Jira, dan tiga kesilapan klasik hanya ditemui selepas pautan dikongsi: kad pratonton
kosong, halaman masih `noindex`, UTM salah taip. Pengguna: pengurus kempen dan pasukan pemasaran yang memakai Jira.

**Ayat produk (EN):** `Linkproof checks your campaign link from the Jira work item: the preview card people will see, the noindex you forgot, and the UTM typo, before launch.`

**Skop teras (jangan tambah):**
1. Panel work item: senarai URL kempen (diurus dalam panel; tetapan pilihan untuk membaca satu medan URL).
2. Semakan deterministik setiap URL, hasil dengan sebab: status HTTP dan rantai ubah hala (≤ 5) · `og:title`, `og:description`,
   `og:image` (mutlak https, 200, jenis imej, dimensi, saiz) · `twitter:card` · `noindex` dalam meta atau pengepala `X-Robots-Tag` ·
   robots.txt menyekat bot pratonton (padanan terpanjang RFC 9309) · kebersihan UTM (wajib `utm_source`, `utm_medium`, `utm_campaign`;
   huruf kecil; kunci salah eja; nilai kempen sepadan tetapan work item).
3. Kad pratonton dilukis dari tag sebenar dalam tiga gaya generik (sembang, rangkaian profesional, suapan sosial). **Tiada logo atau
   nama dagang platform pihak ketiga dalam UI, tangkapan dan video** (peraturan video).
4. «Create fix tasks» + «Re-check» + lozenge status pada work item; halaman ringkasan semua pautan projek.
5. Ejen Rovo «Linkproof» (`rovo:agent` + tindakan `check-link`, `campaign-status`).
6. Contoh satu klik: lima halaman demo statik di `linkproof.sasateguh.com/demo/` (baik · tanpa `og:image` · `noindex` tertinggal ·
   robots menyekat bot · UTM rosak) + medan «try your own URL». Angka tepat dalam `JUDGES.md`.
7. EN + BM (`locales/en.json`, `locales/ms.json`); ambang dalam `config/checks.json`.

**Keputusan teknikal.** Jira sahaja; Custom UI + token Atlassian; storan KVS; egress backend wildcard umum `*` (disokong: «A generic
wildcard to support every domain: *» `[DOK-ATL]`); had masa 10 s setiap URL, saiz badan ≤ 2 MB, tiada pelaksanaan skrip halaman; hanya
`http(s)`; tolak alamat IP literal dan nama hos dalaman. Setiap ambang yang dipaparkan sebagai «had platform» mesti dipetik dari dokumen
rasmi platform itu; yang tidak dapat dipetik = «default threshold, configurable».

**Regangan (ikut tertib):** `rovo:mcp` dengan alat `check_link` (bila `forge lint` menerima `app.rovo`) + fail `skill.md` terbuka ·
`jira:workflowValidator` menahan peralihan «Launched».

**Bonus dalam borang (peraturan, bukan keputusan pembina):** pada Isnin 21 Dis 12:00 MYT, jika pautan tiket semakan Marketplace
wujud → Best Marketplace published app; jika tidak dan `rovo:mcp` hidup + dipanggil sekali dari klien MCP → Best app with Atlassian MCP;
selain itu → Best Agents. Marketplace: app yang dihantar untuk disenarai tidak boleh dikongsi melalui pautan pasang `[DOK-ATL]`; pengurus
acara: «Please provide the unlicensed copy.» (forum 45952) → daftar DUA app Forge dari kod yang sama (satu untuk penyenaraian, satu
tanpa lesen untuk juri). Ini menggantikan nota rumah lama «jangan hantar app Jira untuk penyenaraian» (16 Nov), yang ditulis sebelum
jawapan forum itu. Akaun rakan Marketplace = butir sedia ada entri Ratchet (`k-46c4e602`); jangan cipta akaun kedua.

**Gerbang Linkproof:** teras boleh diklik hujung ke hujung pada tapak bina ≤ Selasa 15 Dis 23:59 MYT; jika tidak, potong butir 4
(halaman ringkasan) dan butir 5 dahulu. Pakej juri sama piawai dengan Cutoff (§10), video 90–150 s.

**Hasil diukur:** dari pautan pasang ke kad pratonton pertama ≤ 2 minit pada tapak kedua; 5 halaman demo memberi hasil tepat seperti
`JUDGES.md`; ≥ 40 ujian unit; URL sebarang juri dijawab ≤ 10 s atau ralat yang jelas.

## 6B. Sunclaim (projek ketiga, kolam bonus Best Agents, kategori Apps for Specialized Industries, skop minimum)

Kenapa wujud: setiap trek layak mesti ada projek sendiri (piawai pemilik #4), dan borang memberi satu bonus bagi setiap hantaran. Takrif
rasmi kolam ini `[LAMAN-CG26]`: «Best Agents - Rovo/Assignable agents: All Eligible Submissions that's a Forge app including the rovo:agent
module, the rovo:agentConnector module, or apps with reusable rovo:skill and rovo:action modules that other agents can invoke as tools.»
Asas idea = calon c2 fail CALON, dikecilkan.

**Masalah.** Bila sistem solar rumah rosak, pemasang mesti memutuskan dua perkara sebelum apa-apa bergerak: waranti siapa yang terpakai
(pengeluar panel, inverter atau bateri, atau janji kerja pemasang sendiri), dan bukti apa yang belum ada. Pengguna: pasukan servis
pemasang solar yang menjejak laporan kerosakan dalam Jira.

**Ayat produk (EN):** `Sunclaim is a Rovo agent for solar installers: assign it a fault report in Jira and it works out whose warranty applies, what evidence is missing, and drafts the claim.`

**Skop teras (jangan tambah):**
1. Daftar pemasangan dalam storan Forge: tapak, komponen (jenis, jenama, model, nombor siri, tarikh pasang), tempoh waranti kerja
   pemasang. Jadual terma waranti boleh diubah dalam halaman admin (jenis komponen × jenama: tahun waranti produk, bukti yang pengeluar
   minta); lalai contoh dalam `config/warranty-terms.json`.
2. Enjin laluan deterministik (TypeScript tulen + ujian): siri → komponen → umur → terma → keputusan `Manufacturer claim` /
   `Installer workmanship` / `Out of warranty` / `Needs information`, dengan sebab, bukti yang hilang dan tarikh luput waranti.
3. Tindakan Rovo boleh guna semula (`action`): `lookup-installation`, `route-claim`, `list-missing-evidence`, `draft-claim-pack` (draf
   teks tuntutan untuk pengeluar; manusia yang menghantar). Setiap tindakan berguna kepada ejen lain, bukan hanya ejen app ini.
4. Ejen Rovo «Sunclaim» (`rovo:agent`) dengan tindakan di atas. Ukur pada P0 projek ini di tapak `one-atlas-asus`: bolehkah work item
   ditugaskan kepada ejen Forge? Boleh → aliran utama video = «assign to agent», ejen menulis komen keputusan dan memulangkan kerja kepada
   orang. Tidak boleh → aliran utama = Rovo chat pada work item, dan frasa «assign it» dalam ayat produk ditukar kepada «ask it about». Tiada `rovo:agentConnector`: ia menuntut pelayan A2A luar `[DOK-ATL]`.
5. Panel work item: keputusan laluan, sebab, bukti hilang, butang «Draft claim pack». Panel memanggil enjin yang sama tanpa Rovo, supaya
   app berfungsi pada tapak tanpa Rovo.
6. Contoh satu klik: 6 pemasangan dan 5 laporan kerosakan yang meliputi keempat-empat keputusan; buang contoh; `JUDGES.md` dengan angka.
7. EN + BM melalui fail bahasa.

**Keputusan teknikal.** Jira sahaja; UI Kit (`@forge/react`) untuk panel dan admin (rupa asli, paling cepat dibina); storan KVS atau
Custom Entities; TIADA egress luar (jalankan alat kelayakan Runs on Atlassian CLI dan sebut hasilnya dalam README hanya jika lulus);
tiada analisis foto; tiada model luar.

**Data dan dakwaan.** Jenama, model, pelanggan dan terma dalam data contoh = fiksyen berlabel «sample terms» (peraturan video melarang
tanda dagang pihak ketiga). Tiada data pelanggan sebenar dari repo perniagaan pemilik. Pembahagian «waranti produk = pengeluar, kerja
pasang = pemasang» ialah pengetahuan rumah `[REKOD-RUMAH]`; P0 projek ini memetik sekurang-kurangnya satu dokumen waranti pengeluar
awam dan satu rujukan jaminan kerja pemasang ke `docs/SOURCES.md` sebelum ayat itu masuk teks awam. Tiada angka impak tanpa sumber.

**Regangan (ikut tertib):** `rovo:skill` boleh guna semula bila dokumennya dibaca di P0 · pintu bot mesej melalui `webtrigger` (calon c2
asal). Bot memerlukan akaun bot yang dicipta pemilik, jadi ia hanya dibina jika pemilik memintanya.

**Gerbang Sunclaim:** teras boleh diklik hujung ke hujung pada tapak bina ≤ Khamis 17 Dis 23:59 MYT. Pakej juri sama piawai (§10),
video 90–120 s. Jika pada Isnin 21 Dis 12:00 MYT pautan pasang production belum wujud: mesin terus membina hingga had ciri dan
menghantar hanya jika syarat fungsi rasmi (§1) dipenuhi. Tidak menghantar projek ini = SOALAN kepada pemilik dengan ukuran pada masa
itu, tidak pernah lalai mesin.

**Hasil diukur:** dari pautan pasang ke keputusan laluan pertama ≤ 2 minit pada tapak kedua; 5 laporan contoh memberi keputusan tepat
seperti `JUDGES.md`; ≥ 30 ujian unit enjin; ejen menjawab 3 soalan skrip dengan betul pada tapak ber-Rovo (transkrip disimpan).

## 7. Soalan material dan jawapan lalai

| # | Soalan | Jawapan lalai | Siapa |
|---|---|---|---|
| S1 | Submitter Type dan negara (menentukan penerima hadiah) | `Individual` + `Malaysia`, Canada «N/A», Organization «N/A» `[cadangan mesin]`: pemilik menyertai sebagai individu, dan akaun Wise USD atas namanya disahkan 7 Dis `[REKOD-RUMAH]`. Fail FABLE memberitahu pemilik cara menindihnya (mesej Telegram `buat` sebelum Sabtu 19 Dis); jika mesej itu sampai sebagai kerja, ikut kata pemilik. Satu jawapan untuk semua hantaran Codegeist; pengisian medan yang sama bagi entri kembar = butir `k-653c2ebf` | mesin (lalai); pemilik boleh menindih |
| S2 | Nama produk | Cutoff, Linkproof, Sunclaim. P0: cari Marketplace dan Devpost; jika bertembung dengan app Atlassian sedia ada → Plotproof, Sharecheck, Claimroute `[cadangan mesin]` | mesin |
| S3 | Sesi pelayar Atlassian (konsol, Connected apps, tangkapan) | Lorong wakil rumah dengan akaun Google pemilik; gagal kerana kod pengesahan → satu butir untuk pemilik (sebab `login`, kategori OTP). Tiada jawapan dalam 24 j → ulang ping sekali; teras terus dibina (ia tidak bergantung pada pelayar) | wakil → pemilik bila perlu |
| S4 | Lesen data peta JRC | Teruskan bila syarat membenarkan guna semula dengan atribusi; selain itu undur §5.4 | mesin |
| S5 | Ayat peribadi pemilik untuk «why this track» | Tiada = teks umum yang benar (lihat §9). Jangan reka kaitan peribadi | pemilik (pilihan) |
| S6 | Dua soalan tinjauan borang (kemahiran; kemungkinan guna Forge lagi) | `A lot` dan `Likely` `[cadangan mesin]`; pemilik boleh ubah semasa semakan draf | mesin |
| S7 | Repo awam | Ikut pintu awam rumah dan kebenaran tetap pemilik (D255, D262a); peraturan acara tidak mewajibkan. Panduan juri tidak bergantung pada repo | pintu rumah |
| S8 | Hubungan pemilik dengan kedai solar, untuk teks «why this track» Sunclaim | `I build the shop software for a solar retailer in Malaysia.` `[cadangan mesin]`: disokong repo perisian kedai solar milik pemilik di hos `[REKOD-RUMAH]`. Jangan dakwa pemilikan kedai, bilangan tuntutan atau angka jualan tanpa kata pemilik | pemilik (pilihan) |
| S9 | Kos | Tiada belanja. Jika konsol Forge menunjukkan penggunaan melepasi elaun percuma, berhenti menambah beban dan tanya pemilik | mesin → pemilik |

Butir pemilik yang direkod sesi ini: tiada (S1 ada lalai, dan soalan yang sama sudah wujud pada entri kembar). Butir lain direkod pembina HANYA bila prasyaratnya wujud (contoh: «dengar video» selepas
video ada; «Sharing + pautan pasang» selepas `forge deploy -e production`).

## 8. Risiko dan cara undur

| Risiko | Petanda | Tindakan / undur |
|---|---|---|
| Cakera hos < 20 GB menahan pelari (11 Dis: 18.7 GB) `[UKURAN-SESI]` | `autopilot status` baris sekatan | Repo kecil: tiada artifak binaan dikomit; `node_modules` satu salinan setiap repo; bersih `dist/` lama. Kerja berat melalui `berat`. Jika pelari masih tertahan > 12 jam, laporkan dalam NEXT dan Telegram info; penyelaras boleh membina melalui sesi terus |
| Kuota mingguan rendah → penjadual menahan hingga T−6 hari | `hantar.jadual --cetak` | `jadual_hari` 13 sudah ditetapkan pada entri; pembina menambah projek kedua ke `jadual_projek` (§12) |
| Sesi pelayar Atlassian gagal | Lorong wakil melapor gagal | S3; teras + ujian REST diteruskan; tangkapan video = lorong wakil atau, paling lewat Khamis 17 Dis, senarai syot untuk pemilik (±20 min) |
| Perkhidmatan JRC lambat / mati | H4 gagal, ralat 5xx | Cache, hasil contoh diprakira, status «unavailable»; undur penuh: lampiran saringan pengguna |
| Penyambung Teamwork Graph tidak dapat dibuktikan | H7 gagal pada 21 Dis | Tangga §5.6 (API → Agents) |
| `app.rovo` / skema manifest | `forge lint` gagal | Gugurkan `rovo:mcp` (regangan); teras tidak memakainya |
| Storan / skop ditolak di tapak kedua | Pasang gagal | Kecilkan skop; KVS; ukur semula H1 |
| Fakta undang-undang silap dalam teks awam | Semakan petikan | Setiap angka peraturan dalam UI/README/video mesti ada petikan + URL dalam `docs/SOURCES.md`; tiada petikan = tiada dakwaan |
| Plot sintetik disangka ladang sebenar | — | Notis §5.7; tiada nama sebenar; tiada label «deforested» pada mana-mana plot, hanya «forest present in 2020 per map» |
| Hantaran dinilai «tidak cukup berbeza» | — | Tiada kod, nama, reka letak atau teks dikongsi antara empat projek (tiga di sini + Ratchet); domain, pengguna dan enjin setiap satu berlainan |
| Tiga projek melebihi kapasiti yang diukur 11 Dis (cakera, barisan, kuota) | Gerbang teras terlepas | Keutamaan Cutoff > Linkproof > Sunclaim pada setiap pertembungan; lorong Sunclaim tidak pernah mengambil lorong Cutoff; sesi terus untuk Cutoff (§0). Ukuran dilapor kepada pemilik pada setiap gerbang |
| Laman demo Linkproof mati semasa penjurian | Pemantau | Halaman statik di hos rumah + pemantau `notify.sh`; medan URL sendiri tetap berfungsi |
| Bil Forge | Konsol → Usage | Tiada pemicu berjadual lebih kerap daripada sejam; tiada LLM; S9 |

Undur keseluruhan: setiap app boleh dinyahpasang dengan `forge uninstall`; repo private; tiada data pelanggan; rekod DNS dibuang
dengan alat yang menciptanya.

## 9. Bahan hantar (setiap projek, satu hantaran Devpost)

Tiada hadiah undian atau pos dalam acara ini (panel juri sahaja `[LAMAN-CG26]`), jadi tiada kerja pengedaran sosial yang wajib.
Sunclaim: nama `Sunclaim: warranty claim agent for solar installers`, ayat produk §6B, kategori `Apps for Specialized Industries`,
bonus `Best Agents - Rovo/Assignable agents`, tag atlassian-forge, jira, rovo, ui-kit, typescript; medan lain ikut lajur Cutoff.
Draf «why this track» Sunclaim (S8):
`I build the shop software for a solar retailer in Malaysia. When a home system fails, someone has to work out whether the panel, inverter or battery maker covers it, or the installer's own workmanship promise does, and then collect the proof. Sunclaim prepares that decision on the work item.`

Medan sebenar `[BORANG-CG26]`; pembina menyediakan semua nilai dalam fail `hantar.json` dalam folder entri + `docs/SUBMISSION.md` repo:

| Medan | Cutoff | Linkproof |
|---|---|---|
| Project name (≤ 60) | `Cutoff: plot evidence for EUDR shipments in Jira` | `Linkproof: launch checks for campaign links in Jira` |
| Elevator pitch (≤ 200) | ayat produk §2 | ayat produk §6 |
| About the project (Markdown) | Inspiration · What it does · How we built it · Challenges · Accomplishments · What we learned · What's next + bahagian «Limits» | sama |
| Built with (≤ 25 tag) | atlassian-forge, jira, rovo, teamwork-graph, custom-ui, typescript, react, geojson | atlassian-forge, jira, rovo, custom-ui, typescript, react |
| Try it out | laman demo, panduan juri, repo (jika awam) | sama |
| Image gallery | 6–8 tangkapan sebenar berkapsyen + slaid dek sebagai imej | 5–6 |
| Demo video URL | YouTube awam | YouTube awam |
| Submitter Type / Country / Canada / Organization | S1 | S1 |
| Start date · New or existing | tarikh komit pertama sebenar · `New` | sama |
| Installation link | pautan Sharing app production (konsol) | pautan Sharing salinan tanpa lesen |
| Testing instructions | ringkasan `JUDGES.md` + keperluan tapak di baris pertama | sama |
| App ID | dari konsol | dari konsol (app yang juri pasang) |
| Main technology requirement | nama setiap produk dan kegunaannya: Forge (fungsi, storan, Custom UI), Jira (halaman, panel, work item), Rovo (ejen, tindakan), Teamwork Graph (penyambung) | Forge, Jira, Rovo (+ MCP bila ada) |
| Category · why this track | `Apps for Specialized Industries` · draf di bawah | `Apps for Business Teams` |
| Bonus (satu) · tulisan bonus | Teamwork Graph (§5.6) | peraturan §6 |
| Forge experience | fakta sebenar dari `docs/02-DECISIONS.md`: apa yang lancar, apa yang sukar, satu cadangan | sama |
| AI tools (wajib) | ayat §1 | ayat §1 |
| Tinjauan · kotak akuan · terma | S6 · benar · ditanda oleh lorong Submit | sama |

Draf «why this track» Cutoff (suara pemilik; S5 boleh menambah satu ayat):
`I am in Malaysia, where palm oil and rubber exporters now have to hand EU buyers the coordinates of every plot. That is specialist work for compliance teams, and it arrives as messy files from many suppliers. Cutoff puts that check where the shipment is already tracked.`

Semua teks Inggeris lulus `gilap sumbang --gaya` (tiada sengkang panjang, tiada perkataan huruf besar ≥ 5 selain akronim yang didaftar).
Sebelum sebarang bahan menjadi awam: semakan bahan lejar rumah ikut butir D24 dalam CLAUDE.local.md hackathon. Gagal = berhenti dan lapor.

## 10. Pakej juri

Piawai v1 + v2 `~/hackathon/docs/PENANDA-ARAS-ENTRI.md`. Terpakai pada KETIGA-TIGA repo. Siap ≤ Selasa 22 Dis 04:00 MYT (T−24 j).

| No | Bagaimana | Siapa | Bila | Kriteria rasmi yang dilayani |
|---|---|---|---|---|
| V1 | Cutoff 150–200 s, Linkproof 90–150 s, Sunclaim 90–120 s; had acara 300 s («less than five (5) minutes»); 1080p 16:9. Lebih panjang daripada sasaran rumah 60–90 s kerana kriteria rasmi menuntut «clearly demonstrate the project working end-to-end» dan petua penganjur menyuruh menyebut Forge dan bonus | mesin (enjin) | draf ≤ Sabtu 19 Dis; akhir ≤ Isnin 21 Dis | Presentation |
| V2 | Bersuara: suara klon pemilik melalui `vp` sahaja (`suara.penjana == "vp"`), EN, TANPA label atau isytihar AI (D366; peraturan acara tidak mewajibkan) | mesin | bersama V1 | Presentation |
| V3–V5 | Audio = video; −16 hingga −17 LUFS; puncak ≤ −1.5 dBTP; diukur enjin | mesin | setiap binaan | Presentation |
| V6 | Transkripsi akhir sepadan skrip; pemilik dengar SEKALI dengan bunyi dan membalas nota suara atau teks | juri rumah + pemilik | Isnin 21 – Selasa 22 Dis | Presentation |
| V7 | Bingkai 0 = masalah kelihatan (Cutoff: fail plot rosak di sebelah tarikh 30 Dis 2026; Linkproof: kad pratonton kosong); produk SEBENAR dalam Jira ≤ 15 s; kapsyen EN dibakar (pil kecil di bawah) | juri rumah | — | Presentation, Design |
| V8 | Tanpa muzik berhak cipta: muzik CC BY berkredit ≥ 10 dB di bawah suara, atau tiada muzik. Tiada logo / nama dagang pihak ketiga (peraturan video). Setiap angka di skrin ada sumber | juri rumah | — | Presentation |
| V9 | Kaedah v2 (filem disusun, bukan rakaman mentah). Syot dalam Jira = tangkapan sebenar tapak ber-Rovo melalui lorong pelayar (senarai syot `video/SHOTS.md`: URL, keadaan, nama fail). Susunan Cutoff: masalah → tampal poligon → peta hutan → keputusan penghantaran → tugasan susulan → Rovo → Teamwork Graph → eksport → had jujur → cara pasang | mesin + lorong pelayar | syot ≤ Jumaat 18 Dis | Presentation, Technological Implementation |
| V10 / V12 | Muat naik YouTube Unlisted dahulu untuk semakan; ditukar **Public** sebelum Submit kerana peraturan: «must be uploaded to and made publicly visible on YouTube». «Not made for kids»; tetapan kandungan diubah YouTube diisi ikut resipi lorong YouTube rumah (peraturan platform, bukan pendedahan sukarela). Pautan direkod dalam `youtube[]` | lorong wakil YouTube (direkod pembina bila fail akhir wujud) | Unlisted ≤ Isnin 21 Dis; Public ≤ Selasa 22 Dis malam | Presentation |
| V11 | Dijana enjin: `python3 -P -E ~/hackathon/pakej video init|suara|bina|akhir <repo>` → `video/demo.mp4` + `video/JANA.json` (sha256 sama dengan fail yang dimuat naik) | mesin | bersama V1 | — |
| D1–D6 | `python3 -P -E ~/hackathon/pakej dek <repo>` → `docs/deck.pdf` + `deck/JANA.json`; ≤ 12 slaid; tajuk slaid = perkataan kriteria rasmi (Technological Implementation, Design, Potential Impact, Innovation/Idea, Presentation) + satu slaid bonus; semak.py 0; teks ≥ 24 px; URL boleh klik; setiap slaid dilihat sebagai imej. Borang tiada medan dek: slaid masuk galeri imej dan pautan «Try it out» | mesin | ≤ Ahad 20 Dis | semua (satu slaid setiap kriteria) |
| R1 | `gilap readme <repo>` rc 0 bagi `~/cutoff`, `~/linkproof` DAN `~/sunclaim` | mesin | ≤ Isnin 21 Dis | Design, Technological Implementation |
| R2 | README menamakan acara. Tiada pendedahan AI sukarela (D366); tiada nota dalaman dalam sejarah | mesin | sama | — |
| R3 | Fail komuniti, CI hijau (ujian unit + `forge lint`), keluaran bertag dari klon bersih | mesin | sama | Technological Implementation |
| R4 | Halaman repo dirender Chromium + WebKit iPhone 13 selepas repo dibuka oleh pintu awam | juri rumah | selepas pintu | Design |
| R5 | Tidak terpakai (dibuang D366; peraturan acara tidak mewajibkan fail pendedahan AI) | — | — | — |
| R6 | `LICENSE` MIT dalam setiap repo | mesin | P0 | — |
| M1–M2 | Demo dihos: `https://cutoff.sasateguh.com` (pengesah interaktif: enjin §5.3 yang sama dikompil untuk pelayar, peta SVG + lapisan JRC, video, pautan pasang, panduan juri) `https://linkproof.sasateguh.com` (halaman demo §6 + video + panduan) dan `https://sunclaim.sasateguh.com` (penghala interaktif dengan enjin yang sama + video + panduan). `demo.url` direkod. Dedah lewat (D255): sehingga Selasa 22 Dis 04:00 MYT (T−24 j) nama itu hanya memaparkan halaman menunggu ber-`noindex`; laman penuh dibina dan disemak di laluan pratonton bertoken (token dalam fail tempatan 0600, satu suis config `site.public`). Lima halaman demo Linkproof di `/demo/` terbuka dari awal kerana app memerlukannya | mesin | rangka P0; penuh di pratonton ≤ Sabtu 19 Dis; suis awam Selasa 22 Dis 04:00 | Design, Presentation |
| M3 | Tidak terpakai: demo dihos (M1) | — | — | — |
| M4 | Laman menunjukkan dakwaan tajuk ≤ 5 minit dengan nota panduan (tampal poligon contoh → hasil) | juri rumah | — | Potential Impact |
| M5–M10 | Favicon; `og:image` mutlak https 200 dalam had; `og:title`; `twitter:card`; meta description dalam HTML mentah; robots tidak menyekat bot pratonton; `noindex` dibuang bila suis awam dihidupkan | mesin | diukur pada URL sebenar sejurus selepas suis awam, sebelum Submit | Design |
| M11 | Domain `<nama>.sasateguh.com` seperti di atas | mesin | P0 | — |

Laman demo: EN + BM, diuji WebKit iPhone 13, tiada `filter: blur` atau `backdrop-filter` beranimasi (perangkap rumah), tiada jubin peta
pihak ketiga. Rekod DNS: ketiga-tiga nama kini NXDOMAIN `[UKURAN-SESI]` → langkah PERTAMA P0 melalui alat DNS rumah
(`~/ops/cloudflare/cf-dns.py` + satu entri senarai dibenar bagi setiap nama; A, oren, IP sama dengan `ruangvr.sasateguh.com`).

## 11. Rancangan trek

| Trek (FAKTA §4) | Layak? | Projek (repo) | Catatan |
|---|---|---|---|
| Apps for Software Teams | Ya | Ratchet, `~/codegeist` (entri kembar `2026-codegeist-2026-build-with-context-ship-with-conf`) | Bukan repo entri ini; jangan daftar di sini. Sebab tiada projek KEDUA dalam kategori ini di bawah entri ini: kategori sudah berprojek |
| Apps for Business Teams | Ya | Linkproof, `~/linkproof` | skop minimum §6 |
| Apps for Specialized Industries | Ya | Cutoff, `~/cutoff` | projek utama. Sunclaim (`~/sunclaim`) juga dihantar dalam kategori ini sebagai hantaran berasingan |
| Best apps with Teamwork Graph integration | Ya | Cutoff, `~/cutoff` (pilihan borang) | penyambung §5.6 |
| Best app with Atlassian MCP | Ya | Ratchet, `~/codegeist` (entri kembar; `rovo:mcp` ialah terasnya) | Bukan repo entri ini. Linkproof membawa `rovo:mcp` sebagai regangan dan pilihan sandaran borang (§6), tetapi satu hantaran hanya boleh memilih satu bonus: «The same Submission can win up to one Grand Prize and one Bonus Prize.» |
| Best Marketplace published app | Ya | Linkproof, `~/linkproof` | syarat rasmi: «Provide either the link to the listing or link to the Marketplace review ticket.» Bergantung akaun rakan Marketplace (butir `k-46c4e602` entri kembar); tangga §6 bila tiket tiada |
| Best Agents - Rovo/Assignable agents | Ya | Sunclaim, `~/sunclaim` | projek sendiri (§6B). Cutoff dan Linkproof juga ada `rovo:agent`, tetapi borang memberi satu pilihan bonus setiap hantaran `[BORANG-CG26]`; penaja «reserve the right to reassign an Project from one Category or Bonus Prize to another» |
| Participation Prize | Ya | mana-mana hantaran; «The same Entrant can only win up to one Participation Prize» | 300 pertama; tiada kerja tambahan |

Pendaftaran oleh pembina sebaik setiap repo wujud:
- `python3 ~/hackathon/entri.py repo-lain 2026-codegeist-2026 tambah ~/linkproof`
- `python3 ~/hackathon/entri.py repo-lain 2026-codegeist-2026 tambah ~/sunclaim`
- `python3 ~/hackathon/entri.py trek-projek 2026-codegeist-2026 "Apps for Specialized Industries" ~/cutoff`
- `python3 ~/hackathon/entri.py trek-projek 2026-codegeist-2026 "Apps for Business Teams" ~/linkproof`
- `python3 ~/hackathon/entri.py trek-projek 2026-codegeist-2026 "Best apps with Teamwork Graph integration" ~/cutoff`
- `python3 ~/hackathon/entri.py trek-projek 2026-codegeist-2026 "Best Marketplace published app" ~/linkproof`
- `python3 ~/hackathon/entri.py trek-projek 2026-codegeist-2026 "Best Agents - Rovo/Assignable agents" ~/sunclaim`
- MCP: `trek-projek … "Best app with Atlassian MCP" --tiada "dilayani hantaran Ratchet dalam entri kembar; satu hantaran satu bonus" --oleh syarat --petik "The same Submission can win up to one Grand Prize and one Bonus Prize." --url https://codegeist2026.devpost.com/rules`
- Software Teams: `trek-projek … "Apps for Software Teams" --tiada "dilayani hantaran Ratchet dalam entri kembar" --oleh syarat --petik "each Submission must be unique and substantially different from each of the Entrant’s other Submissions" --url https://codegeist2026.devpost.com/rules` (kategori itu dilayani hantaran Ratchet dalam entri kembar; hantaran kedua yang serupa dilarang petikan itu).
- Participation Prize: `trek-projek … "Participation Prize" ~/cutoff`. Jika alat menolak satu folder bagi dua trek, laporkan dalam NEXT; jangan cipta repo palsu.
- Jika tangga bonus (§5.6, §6) akhirnya memilih kolam lain bagi sesuatu projek, kemas kini `trek-projek` pada hari yang sama.

## 12. Repo, pendaftaran dan persekitaran

| Repo | Projek | Trek | Subdomain |
|---|---|---|---|
| `~/cutoff` (utama) | Cutoff | Specialized + Teamwork Graph | `cutoff.sasateguh.com` |
| `~/linkproof` (tambahan; `repo-lain`) | Linkproof | Business + Marketplace (sandaran MCP) | `linkproof.sasateguh.com` |
| `~/sunclaim` (tambahan; `repo-lain`) | Sunclaim | Specialized (hantaran kedua) + Best Agents | `sunclaim.sasateguh.com` |

- Repo baharu = `~/bin/repo-baharu.sh <folder>` (private, GitHub + cermin, pagar, workflow dijana). Nama folder dan repo bebas pada
  11 Dis `[UKURAN-SESI]`. Pintu sehala (CLAUDE.md teras §5): tulis enam baris dalam `docs/02-DECISIONS.md` SEBELUM kod pertama: stack =
  Forge kerana peraturan acara mewajibkannya (petikan §1); data = storan Forge di tapak pelanggan, tiada data institusi; mobile = tiada;
  bayaran = tiada; hosting = Atlassian Forge + laman statik di hos; identiti = akaun Atlassian.
- Projek autopilot: satu bagi setiap repo. Projek kedua dan ketiga didaftar dalam senarai `jadual_projek` entri supaya penjadual mengurusnya.
  `jadual_hari` entri = 13 (sudah ditetapkan sesi ini; jangan turunkan).
- Status entri: `python3 ~/hackathon/entri.py status 2026-codegeist-2026 masuk --repo ~/cutoff` dijalankan pada gerbang teras
  (paling lewat Rabu 16 Dis 04:00 MYT), bukan pada P0: peringkat pra-hantar rumah dilancar sebaik entri `masuk` + ber-repo, dan ia
  perlukan produk untuk dinilai. Penjadual entri hanya mengurus entri `masuk`; sebelum itu, arahan kepada perancang: kerja projek
  `cutoff` dibaris pada keutamaan 20, `linkproof` 22, `sunclaim` 25. Lorong wakil melayan entri pra-`masuk` hanya bagi butir jenis daftar, data, kunci
  dan tetapan yang hadnya ≤ 7 hari.
- Rahsia: Forge CLI memakai `~/ops/codegeist/forge.env` dan `~/ops/codegeist/atlassian.env` (akaun yang sama dengan Ratchet). Ketiga-tiga
  projek perlukan kebenaran baca rahsia bagi DUA fail itu sahaja + dua fail token DNS Cloudflare rumah; tiada rahsia masuk repo.
- Tapak: `one-atlas-asus` (tapak demo `forge site provision`, ber-Rovo, tamat 23 Feb 2027) = tapak bina dan rakaman;
  `sasateguh-dev.atlassian.net` = tapak KEDUA untuk H1 (pasang melalui pautan Sharing, bukan CLI). Satu tapak provision sahaja setiap
  akaun `[LAMAN-CG26]`: jangan provision lagi.
- Persekitaran Forge: `development` untuk bina; `production` untuk pautan juri. Rahsia dan URL antara pemasangan TIDAK disimpan dalam
  `forge variables` (satu nilai setiap persekitaran, bukan setiap pemasangan) `[REKOD-RUMAH]`.
- Lorong pelayar (bukan pembina). Ukuran log masuk Atlassian sudah dalam jadual: butir `k-4cae9954` entri kembar (Atlassian
  Administration → Connected apps, jenis tetapan) dijadual lorong wakil pada Jumaat 11 Dis malam `[UKURAN-SESI]`. Pembina membaca
  hasilnya pada P0 (`python3 -m hantar.wakil_pilih --cetak` dan keadaan butir itu dalam `entri.json` entri kembar): ditutup dengan
  bukti = laluan pelayar wujud; gagal atau belum dicuba menjelang Sabtu 12 Dis 16:00 MYT = rekod butir tetapan sendiri di bawah entri
  ini («log masuk developer.atlassian.com/console dengan akaun Google pemilik; tangkap senarai app ke fail bukti»), had 24 jam.
  Selepas laluan terbukti, pembina merekod butir wakil baharu bila prasyarat wujud: (1) konsol → Distribution → Sharing → salin pautan pasang + App ID ke
  `~/ops/codegeist/pautan-pasang.txt` (setiap app production); (2) Connected apps → Connections → Connect penyambung di tapak
  ber-Rovo; (3) senarai syot video; (4) muat naik YouTube. Setiap butir: `--syarat` fail bukti, had bertarikh.
- Bukti hidup bebas pelayar: `forge install list`, `forge logs -e <env> -s 1d`, bacaan REST Jira dengan token API.
- Dokumen yang dibaca sesi ini (baca semula sebelum menulis manifest; modul preview berubah):
  https://developer.atlassian.com/platform/teamwork-graph/build-a-teamwork-graph-connector/ ·
  https://developer.atlassian.com/platform/teamwork-graph/limitations-and-considerations/ ·
  https://developer.atlassian.com/platform/teamwork-graph/call-the-teamwork-graph-api/ ·
  https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/ ·
  https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent-connector/ ·
  https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-workflow-validator/ ·
  https://developer.atlassian.com/platform/forge/manifest-reference/permissions/ ·
  https://developer.atlassian.com/platform/forge/app-compatibility/ ·
  https://developer.atlassian.com/platform/forge/forge-platform-pricing/
- Hos dikongsi: `df -h /` sebelum binaan; tiada `docker build` terus; kerja berat (render video) = `berat`.

### Ukuran P0 (≤ Sabtu 12 Dis 16:00 MYT), ikut tertib

1. DNS tiga subdomain. 2. `forge whoami`; `forge register` (Cutoff) → `forge deploy -e development` → `forge install` ke tapak bina →
panel «hello» terbukti melalui `forge logs`. 3. Egress JRC dari runtime Forge: satu `GetMap` + nyahkod + kira piksel; rekod masa.
4. Spike storan (peraturan §5.1). 5. `forge lint` atas manifest dengan `graph:connector` dan `rovo:agent`; rekod sama ada `app.rovo`
diterima. 6. Cipta projek contoh sebagai pengguna: boleh atau tidak (peraturan §5.7). 7. Semakan nama (S2). 8. Petikan undang-undang dan
lesen data (§5.3, §5.4). 9. Ringkasan reka bentuk: arah rupa (skil `impeccable` / `frontend-design` bila ada), nilai tetap 1–4 dan
bagaimana dipakai, enam baris pintu sehala. 10. Ulang langkah 2 bagi Linkproof dan Sunclaim dalam repo masing-masing;
Sunclaim juga mengukur tugasan work item kepada ejen Forge (§6B butir 4).
Keluaran P0: `docs/P0.md` dengan setiap ukuran + keputusan yang terhasil. Mana-mana ukuran gagal = ikut jalan undur yang tertulis, lapor.

## 13. Jadual fasa

Mula bina dijangka Jumaat 11 Dis ±12:00 MYT (selepas peringkat 3). Tempoh hingga tutup = 280 jam. Jika mula lewat, kira semula setiap
sempadan dengan peratus yang sama dari jam mula sebenar dan tulis dalam `NEXT.md`.

| Fasa | Bahagian tempoh | Tarikh (MYT) | Gerbang keluar |
|---|---|---|---|
| 1. Idea + ukuran P0 | ≤ 10 % (28 j) | Jumaat 11 Dis 12:00 → Sabtu 12 Dis 16:00 | `docs/P0.md` lengkap; app «hello» terpasang; skrip video draf + ringkasan 3 ayat ditulis SEBELUM kod ciri |
| 2. Teras + satu «wow» | hingga 40 % (112 j) | → Rabu 16 Dis 04:00 | Cutoff §4.1 butir 1–6 + «wow» §4.2 boleh diklik hujung ke hujung di tapak bina; H2 dan H3 lulus. Linkproof: gerbang §6 (Selasa 15 Dis 23:59). Sunclaim: gerbang §6B (Khamis 17 Dis 23:59) |
| 3. BEKU KELUASAN (separuh tempoh) | pada 50 % (140 j) | Khamis 17 Dis 08:00 | Selepas ini tiada permukaan atau konsep baharu. Regangan §4.3 dibina hanya selagi anggaran minit ≤ baki hingga had; yang tidak muat digugurkan mesin dengan angka dalam `NEXT.md`. Penyambung Teamwork Graph mesti SUDAH bermula sebelum beku |
| 4. Gilap satu laluan juri + pengedaran | 50 % → tutup | Khamis 17 Dis 08:00 → Rabu 23 Dis 04:00 | Production + pautan Sharing + H1 di tapak kedua ≤ Jumaat 18 Dis; syot video ≤ Jumaat 18 Dis; juri rumah pusingan 1 ≤ Sabtu 19 Dis; pakej juri penuh + suis awam laman demo ≤ Selasa 22 Dis 04:00 (T−24 j); pemilik dengar video Isnin–Selasa; Submit siap ≤ Rabu 23 Dis 02:30 (T−90 min), sasaran Selasa 22 Dis 20:00–23:00 |

**Had ciri = Rabu 23 Dis 02:00 MYT (tutup − 2 j) atau jam buka pintu awam, mana lebih awal.** Selepas had: tiada ciri; hanya teks, pakej
juri dan pembaikan pepijat. Penambahbaikan pada laluan sedia ada ikut rubrik dibenarkan hingga had (dasar pemilik: baki > 2 j = terus
perbaiki).

Tertib potongan Cutoff: P0 → enjin geometri + ujian → saringan JRC → storan + halaman app → panel penghantaran + keputusan → contoh +
`JUDGES.md` → ejen Rovo → penyambung Teamwork Graph → eksport → laman demo → production + tapak kedua → pakej juri.
Linkproof dan Sunclaim berjalan selari dalam lorong repo masing-masing dari hari pertama. Jika hanya SATU lorong pembina tersedia:
Cutoff hingga gerbang teras → Linkproof teras → Sunclaim teras → kembali ke Cutoff. Setiap projek melalui empat fasa yang sama; tarikh
di atas ialah sempadan bersama, dan gerbang teras Linkproof dan Sunclaim ialah yang tertulis di §6 dan §6B.

## 14. Laluan aset

- **Paten tidak dipohon** oleh PRD ini: semakan peraturan, kiraan piksel atas peta awam, penyemak pautan dan jadual terma waranti ialah
  teknik sedia diketahui `[PENDAPAT]`. Pendaftaran dan pelepasan lejar mengikut aliran rumah sedia ada bagi entri pertandingan (butir D24); PRD ini
  tidak membuat keputusan lejar baharu. Jika pemilik mahu menahan mana-mana bahagian, itu kata pemilik sebelum pintu awam.
- **Produk:** Cutoff ada laluan produk selepas acara (app Marketplace untuk pasukan pematuhan; peraturan terpakai kepada perusahaan
  kecil mulai 30 Jun 2027 `[LAMAN-EC]`). Linkproof = app percuma yang membawa nama rumah kepada pasukan pemasaran. Sunclaim = alat dalaman yang
  berguna kepada perniagaan solar pemilik sendiri jika dia memakai Jira. Keputusan harga dan penyenaraian berbayar = selepas keputusan
  acara, oleh pemilik.
- **Sumber terbuka:** lesen MIT pada ketiga-tiga repo (R6); repo dibuka hanya oleh pintu awam rumah. Pustaka pihak ketiga: MIT / Apache /
  domain awam sahaja, direkod dalam `docs/DATA-SOURCES.md`.

## 15. Empat nilai tetap pemilik (CLAUDE.md teras rumah) — cara dipakai

1. Dwibahasa: UI app dan laman demo EN + BM melalui fail bahasa; bahan hantar Inggeris kerana peraturan acara.
2. UI/UX bertaraf produk: arah rupa disengajakan pada P0, token Atlassian dalam app, laman demo diuji WebKit iPhone 13; «cukup jalan»
   bukan siap.
3. Boleh ubah tanpa kod: semua ambang, tarikh, lapisan peta, had dan teks dalam config / fail bahasa / tetapan admin.
4. Fleksibel: enjin = modul TypeScript tulen tanpa kebergantungan Forge (dipakai app dan laman demo); keputusan direkod; jalan undur §8.

## 16. Apa yang menunggu pemilik

Direkod sesi ini dalam Baki KAU entri: tiada. S1 (penerima hadiah) berjalan dengan lalai `Individual` kecuali pemilik menindih. Yang akan direkod pembina bila prasyarat wujud: dengar
tiga video (Isnin 21 – Selasa 22 Dis); kod pengesahan Atlassian HANYA jika lorong wakil memintanya; syot skrin oleh pemilik HANYA jika
lorong pelayar gagal menjelang Khamis 17 Dis. Submit = lorong Submit rumah dengan kebenaran tetap pemilik.

<!-- SIAP-SAHKAN -->
