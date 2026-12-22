# REKA — taklimat rupa Cutoff (P0 langkah 9)

Baca SEBELUM menyentuh fail UI (app `static/`, laman `site/`). Dokumen ini = arah; `site/DESIGN.md` = kontrak kit (token, komponen,
gerak) yang diuji. Bila bertembung, taklimat ini menang untuk IDENTITI, `site/DESIGN.md` menang untuk mekanik kit.

Cara ditulis (C3, 12 Dis 2026): skil `frontend-design` + `impeccable` dipanggil; `impeccable context` melapor tiada PRODUCT.md dan
mahu temu bual. Sesi autopilot tiada saluran soalan, jadi kebenaran produk diambil dari PRD yang DILULUSKAN (§2–§5, §10, §15) dan
citarasa pemilik yang diukur (`~/hackathon/data/citarasa.json`). Tiada keputusan rupa baharu di luar dua sumber itu kecuali «dunia»
di bawah, yang mengikut `wira` citarasa.

## Dua permukaan, dua mod

| Permukaan | Mod | Siapa | Kejayaan |
|---|---|---|---|
| App dalam Jira (panel work item, halaman projek, admin) | **Operate** | pegawai pematuhan, pembekal, meja logistik | tahu dalam 5 s: penghantaran ini `Blocked` / `Needs review` / `Evidence complete`, kenapa, siapa bertindak |
| Laman demo `cutoff.sasateguh.com` | **Persuade** | juri, pegawai pematuhan yang ingin tahu | tampal poligon → nampak peta hutan + kesalahan geometri ≤ 1 minit; pasang |

## Dunia (identiti)

**Piksel hutan 10 m.** Produk ini benar-benar mengira piksel: setiap plot dipotong menjadi grid 10 m peta GFC2020 dan setiap piksel
dikira hutan atau bukan. Itulah dunia laman — bukan ilustrasi, tetapi pengiraan sebenar yang dilihat:

- Wira = bentuk plot sebenar (contoh sintetik) dilukis sebagai garis tinta di atas grid piksel hutan yang diambil dari peta JRC
  dan disimpan sebagai fixture bertarikh; piksel di dalam plot «menyala» satu demi satu semasa kiraan naik (`CountUp`) ke
  «x % forest on 31 Dec 2020». Satu momen tanpa diminta; selepas itu gerak hanya menjawab tindakan.
- Bingkai peranti (kit `BrowserFrame` desktop, `PhoneFrame` telefon) memaparkan PANEL APP SEBENAR di sebelah grid: keputusan
  penghantaran turun sebagai `Stamp` bila kiraan tamat. Tangkapan terang + gelap dari Jira sebenar menggantikan rekaan sebaik ada (C6+).
- **Dipinda D154 (22 Dis):** wira laman = pemeriksa hidup (`HeroCheck`), dan grid piksel di atas turun ke bahagian peta hutan. Baris di bawah = sejarah.
- Konflik di wira, bukan pengakhiran gembira (kit DESIGN «hero rests on the conflict»): plot yang dihantar sebagai TITIK padahal
  6 ha, atau poligon yang menindih hutan 2020 — dengan tarikh **30 Dec 2026** di sisinya (PRD §10 V7 bingkai 0).
- Gerak: `transform`/`opacity` sahaja; grid piksel = SVG atau kanvas 2D statik dengan lapisan legap (TIADA `AdditiveBlending`,
  tiada `filter: blur`, tiada `backdrop-filter`). `prefers-reduced-motion` = keadaan akhir terus.

## Warna (laman) — token kit + citarasa

| Peranan | Nilai | Guna |
|---|---|---|
| Latar | `#fffcf6` (gelap `#0b1010`) | halaman, kad, skrin peranti |
| Tinta | `#181818` (gelap `#fafafa`) | teks, garis plot, bingkai peranti |
| Aksen | `#ff2f00` | SATU butang utama + garis/cap `Blocked` + tarikh cutoff. Maks 2 guna setiap skrin (citarasa `aksen_maks`) |
| Aksen lembut | `#ffdfd4` (gelap `#2d140e`) | latar sebab `Blocked` sahaja |
| Sempadan | `#e3e1db` (gelap `#282c2c`) | baris jadual, garis medan |
| **Data: hutan 2020** | `rgb(77,146,33)` | piksel hutan SAHAJA — warna sebenar lapisan JRC (`config/rules.json` `screening.forestRgba`), bukan warna jenama. Tidak pernah untuk butang, teks atau hiasan |

Keputusan bertiga tidak bergantung pada warna sahaja: setiap satu ada perkataan + bentuk ikon SVG dilukis sendiri (bulat penuh /
segi tiga / garis silang). Kontras teks ≥ 4.5:1; aksen tidak pernah untuk teks badan (3.6:1).

## Huruf

Figtree (paparan + badan), Geist Mono HANYA untuk data: koordinat, hektar, peratus, ID plot, tarikh. Skala citarasa: h1 96 / 53.2 px,
h2 35 / 26, h3 22, badan 17.6 / 16, kecil 12 / 11. Huruf ayat biasa di mana-mana; tiada eyebrow huruf besar; koordinat dalam mono
dengan enam perpuluhan sentiasa (itu sendiri ialah syarat G3 — huruf ialah bukti).

## App dalam Jira (Operate)

- Atlassian Design System: token `@atlaskit/tokens` (terang + gelap ikut tema Jira), komponen ADS bila ada; tiada warna literal.
  Lozenge ADS untuk keputusan: `Blocked` = `removed`, `Needs review` = `moved`, `Evidence complete` = `success`. Warna jenama Cutoff
  TIDAK dibawa ke dalam Jira — dalam Jira, Cutoff kelihatan seperti Jira yang tahu tentang plot.
- Panel work item, atas ke bawah: lozenge keputusan + satu ayat sebab utama → senarai sebab (plot · semakan · petikan
  `config/sources.json` · siapa bertindak) → peta kecil SVG plot atas piksel hutan → butang «Create follow-up tasks» (satu utama).
- Petikan sumber dipapar ringkas («EUDR Art. 2(28)») dengan butiran boleh dibuka (petikan penuh + pautan). Semakan `good-practice`
  ditanda begitu, tanpa petikan undang-undang.
- Ayat wajib di sisi setiap hasil saringan (`config/sources.json` `screening.notice`) + atribusi pendek JRC.
- Setiap skrin ada keadaan kosong, sedang berjalan, siap, dan gagal («screening unavailable» → `Needs review`, dengan butang
  «Re-run live»). Butang ialah kata kerja; toast mengulang kata yang sama («Export» → «Exported»). Tiada «Submit».

## Larangan (selain `site/DESIGN.md` «Not here»)

- Perkataan «compliant»; logo/bendera/lambang EU, Suruhanjaya, JRC, Copernicus; cap dagang komoditi; jubin peta pihak ketiga.
- Gradien ungu/indigo, kad dalam kad, grid kad seragam, ikon Lucide berderet, nombor hiasan 01/02, emoji sebagai ikon,
  header kaca, `backdrop-filter`/`filter: blur` beranimasi, foto stok, hijau hutan sebagai warna jenama.
- Peta dunia satelit sebagai wira (klise kategori); wira statik tanpa gerak.

## Nilai tetap 1–4 — cara dipakai

1. **Dwibahasa:** app `locales/{en,ms}.json` (kunci sama, `scripts/semak-i18n.mjs`); laman `site/messages/{en,ms}.json`. Petikan
   undang-undang kekal Inggeris (teks rasmi) dalam kedua-dua bahasa, dilabel begitu.
2. **UI bertaraf produk:** taklimat ini + `site/DESIGN.md`; WebKit iPhone 13 + 320 px tanpa limpahan; tangkapan terang + gelap.
3. **Boleh ubah tanpa kod:** ambang, lapisan, had → `config/rules.json`; petikan + atribusi → `config/sources.json`; identiti laman →
   `site/kit.config.json` + `site/design/tokens.json`; teks → fail bahasa.
4. **Fleksibel:** enjin `engine/` tanpa Forge/DOM dipakai app dan laman; keputusan dalam `docs/02-DECISIONS.md`; undur deploy
   `scripts/forge-undur.sh`, laman `site/deploy/`.

## Pintu sehala (enam, D2–D7)

Stack Forge (D2) · data di tapak pelanggan, Forge SQL (D3, D18) · tiada app mudah alih, laman responsif (D4) · tiada bayaran (D5) ·
app di Forge + laman di hos rumah, egress JRC sahaja (D6) · identiti = akaun Atlassian (D7).

## Semak sebelum SIAP potongan UI

`impeccable detect --json --changed` sekali selepas UI siap; WebKit iPhone 13 + 320 px (`scrollWidth <= clientWidth` termasuk
dialog/menu dibuka selepas tatal); kiraan guna aksen ≤ 2 setiap skrin; tiada nilai warna literal dalam komponen (`npm test` kit).
