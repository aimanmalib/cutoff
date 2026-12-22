<p align="center"><img src="docs/readme/logo.png" width="112" height="112" alt="Logo Cutoff: empat piksel peta, satu daripadanya jingga"></p>

<h1 align="center">Cutoff</h1>

<p align="center"><a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-181818" alt="Lesen: MIT"></a> <img src="https://img.shields.io/badge/Atlassian%20Forge-Jira%20app-181818" alt="App Jira Atlassian Forge"> <img src="https://img.shields.io/badge/Codegeist%202026-Apps%20for%20Specialized%20Industries-ff2f00" alt="Codegeist 2026: Apps for Specialized Industries"></p>

<p align="center"><b>Check the plot files behind an EU-bound commodity shipment, in Jira.</b> · <i>Semak fail plot di sebalik penghantaran komoditi ke EU, dalam Jira.</i><br>
<a href="https://cutoff.sasateguh.com"><b>demo hidup</b></a> · <a href="https://youtu.be/v98fnBvDgAw">▶︎ video, 173 s</a> · <a href="docs/JUDGES.md">panduan juri (EN)</a> · <a href="docs/deck.pdf">slaid (PDF)</a> · <a href="README.md">English</a><br>
Dibina di Malaysia oleh <a href="https://aimanmalib.com">Aiman Malib</a> · <a href="https://sasateguh.com">Sasa Teguh</a></p>

Saringan satu plot 5 ha dengan peta hutan 2020 mengambil 1.2 s (p95 bagi 20 plot, dijalankan dalam Forge), dan 40 ms dari cache.

<p align="center"><img src="docs/readme/forest-check.png" width="860" alt="Halaman Cutoff dalam Jira selepas fail plot ditampal: 30 % plot itu hutan pada 31 Disember 2020, dilukis di atas piksel hutan, dengan keputusan Needs review"></p>

Cutoff ialah app Jira untuk pasukan yang menghantar koko, kopi, minyak sawit, getah, soya, kayu atau produk lembu ke EU, dibina untuk
**Codegeist 2026** (kategori Apps for Specialized Industries). Ia membaca koordinat plot yang dihantar pembekal, memberitahu apa yang
salah, dan meletakkan satu keputusan pada work item penghantaran: `Evidence complete`, `Needs review` atau `Blocked`.

## Cuba sendiri

- **Dalam pelayar (2 minit):** buka [cutoff.sasateguh.com/try](https://cutoff.sasateguh.com/try), tukar bahasa ke BM, pilih satu contoh dan semak.
  Enjinnya sama dengan app. Tiada log masuk, tiada fail dimuat naik.
- **Dalam Jira (kira-kira 10 minit):** ikut [`docs/JUDGES.md`](docs/JUDGES.md). **Load sample** memberi lima penghantaran dan 40 plot
  rekaan, bersama keputusan yang patut anda lihat.

## Masalahnya

Mulai 30 Disember 2026, peraturan penebangan hutan EU (EUDR) meminta sesiapa yang meletakkan barangan ini di pasaran EU memberi lokasi
setiap plot asalnya (pengendali mikro dan kecil menyusul pada 30 Jun 2027). Suruhanjaya Eropah menganggarkan kira-kira **275,000
syarikat** mengimportnya, dan satu perniagaan mengendalikan purata **42 penghantaran setahun**. Enam daripada tujuh komoditi itu
sahaja bernilai kira-kira **EUR 60 bilion** import setahun
([angka, muka surat dan hadnya](docs/SOURCES.md#numbers-on-the-size-of-the-problem)).

Fail datang dari ramai pembekal dan silapnya nampak kecil: satu titik untuk ladang 6 ha, latitud dan longitud tertukar, sempadan
yang bersilang. Sistem Maklumat EU menolak sebahagiannya, contohnya titik melebihi 4 ha bagi komoditi selain lembu. Yang lain lulus
tetapi menggambarkan tanah yang salah. Silap itu selalunya ditemui lewat, ketika barang sepatutnya sudah bergerak.

## Apa yang Cutoff buat

1. **Menyemak fail.** Tampal atau muat naik GeoJSON (hingga 25 MB). Tiga belas semakan geometri berjalan dalam pelayar, setiap satu
   dengan sebab, cara membaiki dan petikan peraturannya.
2. **Melihat peta hutan.** Bagi setiap plot yang geometrinya boleh dipakai, Cutoff membaca peta JRC Global Forest Cover 2020 pada kira-kira
   10 m setiap piksel dan mengira piksel hutan di dalam sempadan plot.
3. **Memberi keputusan pada work item.** Panel Cutoff menunjukkan satu keputusan, setiap sebabnya, dan siapa perlu bertindak.
4. **Menukar sebab menjadi kerja.** **Create follow-up tasks** menyenaraikan sub-tugasan dahulu dan menciptanya selepas anda sahkan.
5. **Mengeksport fail bersih.** Satu fail GeoJSON bagi setiap negara pengeluaran dan satu ringkasan bukti untuk dicetak.

Ada juga ejen Rovo (empat tindakan bacanya turut menjadi alat pelayan MCP untuk ejen Rovo Studio dan klien MCP), penyambung Teamwork Graph yang dihidupkan oleh admin organisasi, senarai kerja berkaitan dalam panel yang dibaca
dari Teamwork Graph API sebagai anda, dan halaman tetapan. Admin Jira boleh memasang
peraturan aliran kerja yang menahan peralihan, contohnya ke *Done*, selagi penghantaran berstatus `Blocked`. Semua skrin ada dalam
Bahasa Inggeris dan Bahasa Melayu.

<p align="center"><img src="docs/readme/panel-blocked.png" width="720" alt="Panel Cutoff pada work item CUT-4 dalam Jira, penghantaran minyak sawit: Blocked, kerana satu titik mengisytihar 6 ha dan sempadan satu plot lain bersilang"></p>

## Jalankan dari kod sumber

Perlu Node 22 (22.23.4 atau lebih baharu bagi Forge CLI).

```bash
git clone https://github.com/aimanmalib/cutoff.git && cd cutoff
npm ci
npm run pratonton                # skrin app di http://127.0.0.1:4320/, tanpa akaun Atlassian
```

Langkah memasang ke tapak Jira sendiri, seni bina dan keputusan ujian ada dalam [README Inggeris](README.md).

Ketepatan enjin (`node scripts/ukur-ketepatan.mjs`, plot sintetik bertabur benih dalam 20 negara pengeluar): 31 / 32 cara fail gagal
ditangkap dalam setiap fail yang ditanam (2 155 / 2 156 fail), dan 0 / 541 fail sah tersalah `Blocked`. Kaedah dan satu-satunya
tangkapan separa: [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md#engine-accuracy-pelan-j6a).

Data sebenar (`node scripts/real-data/ukur.mjs`): Pada 740 garis luar ladang yang dipetakan di OpenStreetMap dalam 3 negara
pengeluar, enjin yang sama menjawab Blocked bagi 0, Needs review bagi 48 dan Evidence complete bagi 692; 42 (5.7 %) bertindih
hutan pada peta 2020. Ini garis luar yang dipetakan, bukan plot yang diisytiharkan pembekal. Kaedah, kiraan setiap semakan dan
atribusi (© OpenStreetMap contributors, ODbL): [`docs/REAL-DATA.md`](docs/REAL-DATA.md).

Kami menjalankan peta kedua daripada pasukan lain ke atas 740 garis luar yang sama (ESA WorldCover 2020, kaedah dibekukan
sebelum larian). Peta itu melihat litupan pokok pada 733 daripadanya, kerana ia mengira pokok ladang sebagai pokok. Peta hutan
JRC tidak, dan menanda 42. WorldCover melihat litupan pokok pada 41 daripada 42 itu. Kaedah dan setiap garis luar:
[`docs/INDEPENDENT-CHECK.md`](docs/INDEPENDENT-CHECK.md).

Pada 22 Disember 2026 kami mencari "EUDR" dan "deforestation" di Atlassian Marketplace: tiada penyenaraian membawa mana-mana
kata itu dalam nama atau tagline.

## Had

- Cutoff tidak membuat keputusan pematuhan. Keputusan hutan ialah isyarat saringan dari satu peta rasmi, untuk disemak oleh manusia.
- Ia tidak menghantar apa-apa ke Sistem Maklumat EU. Anda memuat naik fail yang dieksport sendiri.
- Peta menunjukkan hutan pada 31 Disember 2020 sahaja; pembukaan tanah selepas tarikh itu tidak dicari.
- Plot contoh ialah bentuk rekaan dengan pembekal fiksyen, bukan ladang atau syarikat sebenar.

Data hutan: JRC Global Forest Cover 2020 v4
([doi:10.2905/JRC.3KATEH8](https://data.jrc.ec.europa.eu/dataset/cf7c49ea-8f00-4c5a-bd40-6f25dc341580)). Sempadan negara: Natural Earth.
Petikan penuh: [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md).

## Lesen

[MIT](LICENSE).
