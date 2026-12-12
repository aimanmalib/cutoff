# REDTEAM PRD — Codegeist 2026 · entri `2026-codegeist-2026` · peringkat 3

Disediakan Jumaat 11 Dis 2026, ±09:50 MYT, oleh sesi red team. Sesi ini tidak membina, tidak menyunting PRD dan tidak mencetus.
Bahan yang diserang: `~/PASTE-CODEGEIST-2026-PRD.md` (600 baris), `-FAKTA.md`, `-FABLE.md`, README dan `entri.json` entri ini, serta entri
kembar Ratchet (`2026-codegeist-2026-build-with-context-ship-with-conf`, repo `~/codegeist`).
Tag: `[PENGANJUR]` = teks yang DIPAPAR laman rasmi dan dibaca semula hari ini · `[DIUKUR]` = arahan dijalankan sesi ini, dengan hasil ·
`[HOS]` = kod atau rekod rumah yang dibaca · `[TAKSIRAN]` = pendapat.

## 0. Keputusan ringkas

- **PRD TAHAN, dengan pindaan.** Idea, kategori dan skop dikekalkan. Tiada fakta material yang berbeza daripada FAKTA/PRD (tarikh,
  kelayakan, kriteria, polisi AI, IP, had hantar semuanya sama, §1). Langkah seterusnya: `sahkan bina 2026-codegeist-2026`. Rantai
  melancarnya sendiri selepas fail ini SIAP.
- **Lima risiko bunuh (§3), semuanya proses dan kapasiti, bukan idea.**
  - **K1** Cakera hos 18 GB < lantai pelari 20 GB, jadi bina belum boleh bermula. Jalan undur PRD tiada pelaku dan tiada pencetus.
  - **K2** Peruntukan bonus merentas 4 hantaran (Cutoff, Linkproof, Sunclaim, Ratchet) tidak direkod di repo Ratchet.
  - **K3** Tetingkap gerbang 7 hari bermula Rabu 16 Dis 04:00 MYT. Jadual pakej juri dan halaman menunggu D255 akan menggagalkan
    SETIAP potongan ketiga-tiga projek selama ±6 hari.
  - **K4** `url` entri menunjuk ke laman Marketplace edisi 2024. Polisi AI, rekod kebenaran dan SYARAT.md tersasar.
  - **K5** Repo `~/linkproof` dan `~/sunclaim` tiada dalam lejar legasi, jadi pintu awam menolak membukanya.
- **Pindaan P1–P12 (§7).** P3–P6 mesti siap sebelum Selasa 15 Dis 23:59 MYT.
- **Baris `buat` untuk pembina** (≤ 300 aksara; red team tidak sampai kepada pembina melalui `bina.ayat`, diukur §8):
  `pakai pindaan P1–P12 dalam ~/PASTE-CODEGEIST-2026-REDTEAM.md §7 sebagai pindaan PELAN sedia ada (bukan pelan kedua) bagi cutoff, linkproof dan sunclaim; P3–P6 siap sebelum Selasa 15 Dis 23:59 MYT; lapor setiap P dalam NEXT.md`
- **Pemilik: tiada tindakan wajib** (§9). Penyenaraian Marketplace Linkproof ialah kerja wakil di bawah kebenaran tetap pemilik
  9 Dis 17:09, jadi ia bukan soalan.

## 1. Peraturan rasmi, disemak semula hari ini

Laman dibaca terus pada 11 Dis 00:49–00:51 UTC (HTTP 200): rules, overview, updates, dates, forum, project-gallery dan resources, serta
forum 45901, 45952, 46113 dan 46144. Setiap baris ialah teks yang dipapar.

| Perkara | Teks yang dipapar `[PENGANJUR]` | URL | Lawan FAKTA/PRD |
|---|---|---|---|
| Tutup hantaran | «Submissions October 27 at 9:15am PDT – December 22 at 12:00pm PST» = Rabu 23 Dis 04:00 MYT | https://codegeist2026.devpost.com/details/dates | sama |
| Penjurian | «Judging Period: Tuesday, January 5, 2027 (1:00 pm Pacific Time) – Wednesday, February 3, 2027 (5:00 pm Pacific Time)» = Rabu 6 Jan 05:00 hingga Khamis 4 Feb 09:00 MYT | https://codegeist2026.devpost.com/rules | sama (PRD §1 baris 56) |
| Keputusan | «On or around Monday, February 15, 2027 (9:00 am Pacific Time)» = Selasa 16 Feb 01:00 MYT | rules | — |
| Kelayakan | Individu cukup umur, pasukan atau organisasi. Senarai negara terlarang: «Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria, Sudan, Myanmar» + OFAC. Kiraan «malaysia» dalam peraturan = 0 `[DIUKUR]` | rules §3 | sama |
| Kriteria | Lima kriteria, sama berat 20 %: TI (kriteria pertama, juga pemutus seri) · Design · Potential Impact · Innovation/Idea · Presentation | rules | sama |
| Juri | «a panel of judges selected by the Sponsor … may or may not be listed individually». Tiada nama | rules | sama |
| Trek dan hadiah | 3 kategori (USD 15k / 8k / 5k). 4 bonus × 6 pemenang × USD 1,500. Participation = «Atlassian Developer Swag Pack», 300 unit, «first-come, first-serve … while supplies last (max 4 per Submission)» | rules | sama; swag = §4 W9 |
| Teks bonus | Agents: «Forge app including the rovo:agent module, the rovo:agentConnector module, or apps with reusable rovo:skill and rovo:action modules that other agents can invoke as tools». MCP: «exposes tools via the Atlassian MCP server using the rovo:mcp module». TWG: «connects data into the graph and/or consumes data from the Teamwork Graph API». Marketplace: «published to the Marketplace or submitted for listing. Provide either the link to the listing or link to the Marketplace review ticket.» | rules | sama dengan PRD §5.6, §6, §6B |
| Had menang | «The same Submission can win up to one Grand Prize and one Bonus Prize» · «each Submission must be unique and substantially different from each of the Entrant’s other Submissions» | rules | sama |
| Polisi AI | Peraturan tidak menyebut AI. Forum 46113 masih tanpa jawapan penganjur. Borang mewajibkan medan alat AI | rules · https://codegeist2026.devpost.com/forum_topics/46113-use-of-ai-coding-assistants-in-codegeist-2026 | sama (D49: tiada larangan, tiada nasihat «be human») |
| IP dan pengesahan | IP kekal milik peserta. «THE AWARD OF A PRIZE … IS SUBJECT TO VERIFICATION OF THE IDENTITY, QUALIFICATIONS AND ROLE OF THE POTENTIAL WINNER IN THE CREATION OF THE SUBMISSION» + afidavit | rules | sama; kesan pada medan AI = W1 |
| Bahan | Video «should be less than five (5) minutes», YouTube «publicly visible», tiada tanda dagang pihak ketiga. Pautan pasang. Arahan ujian | rules | sama |
| App tersenarai | Pengurus acara: «Please provide the unlicensed copy.» | https://codegeist2026.devpost.com/forum_topics/45952-installation-link-for-apps-that-are-already-listed-on-the-marketplace | sama (PRD §9: salinan tanpa lesen) |
| Tapak juri | Tapak juri ada Rovo, Teamwork Graph API dan Forge LLM | https://codegeist2026.devpost.com/forum_topics/45901-will-judges-test-environments-have-rovo-enabled | sama |
| Kemas kini | Tiada kemas kini baharu selepas 47933 dan 47934 | https://codegeist2026.devpost.com/updates | sama |
| Galeri | «The hackathon managers haven't published this gallery yet» | https://codegeist2026.devpost.com/project-gallery | sama |
| Peserta | 9389 | https://codegeist2026.devpost.com/ | — |
| EUDR (domain Cutoff) | Terpakai 30 Dis 2026 bagi syarikat besar dan sederhana; 30 Jun 2027 bagi mikro dan kecil yang lain; FAQ iterasi ke-5 bertarikh Ogos 2026 | https://green-forum.ec.europa.eu/nature-and-biodiversity/deforestation-regulation-implementation_en · https://transition-pathways.europa.eu/system/files/media/document/2026-08/FAQ-UPDATE-5th-Iteration-EN.pdf | sama (PRD §2, §14) |

**Masa yang tinggal** `[DIUKUR]`: Jumaat 11 Dis 09:13 MYT → Rabu 23 Dis 04:00 MYT = ±283 jam.

Jadual PRD muat dengan syarat mula bina tidak lewat lebih ±24 jam (K1). Kiraan semula §13 menolak setiap sempadan secara berkadar.
Gerbang teras ialah Rabu 16 Dis 04:00 MYT, dan tetingkap gerbang hantar juga dibuka pada jam itu (K3).

## 2. Medan pertandingan dan pesaing `[DIUKUR]`

Carian Devpost dibuat melalui JSON (`Accept: application/json`). Galeri belum diterbitkan, jadi hanya halaman projek yang sudah awam
kelihatan.

**Cutoff (EUDR).**
- Carian «EUDR» memberi 25 hasil, dan TIADA satu pun dalam Codegeist: Plot Passport (Kiro), GeoFM, RegWatch, HazeChain, Lothold.
- Tiada app Forge EUDR ditemui. Kelebihan Innovation/Idea kekal.
- Kolam TWG yang Cutoff sasarkan berisi DriftCheck (Jira + Confluence, Rovo, TWG), ShipSignal (panel Jira + TWG) dan Concordia (MCP,
  TWG). Maka penyambung Cutoff mesti sebenar dan kelihatan dalam video.

**Linkproof.** Jiran terdekat:
- **Claim Check** (Codegeist 2026): «Flags risky health and finance ad claims in Confluence and holds the Jira launch until they're fixed
  or signed off». Ia ada peralihan Publish yang disekat, Rovo Claim Reviewer, cap jari tandatangan dan pek peraturan. Kemas.
- **Launch Desk**: ejen Rovo yang menukar ringkasan kempen kepada pelan pelancaran Jira bertarikh, dengan skor kesediaan.
- **BrandProof**: repo GitHub `Tann18/brandproof-codegeist2026` (dicipta 8 Dis, pasukan 2 orang). Semakan kreatif visual, pematuhan
  jenama/undang-undang, Forge SQL + Rovo + MCP.
- **Campaign Analyser**: pemenang 2024 (GA + Jira).
- Tiada penyemak pautan OG / UTM / noindex ditemui. Pembeza Linkproof = bukti PERINGKAT PAUTAN, bukan «tahan pelancaran»: corak itu milik
  Claim Check (W5).

**Sunclaim.**
- Tiada penghala waranti Forge ditemui; hasil carian «warranty» ialah projek NAS UGREEN dan Assets Gadgets.
- Kolam Agents padat: Triage Copilot, A11y Agent for Jira (Rovo + A2A), Launch Desk, Handover, Baton, SyncAgent.

**Lain-lain Codegeist 2026 yang kelihatan:** Assets Gadgets for Jira & JSM, Decision Trail, AuditMesh (MCP), SpecTally (MCP), FundRoute,
HandoverContext ISBAR, Handoff Trace, Settled, Ripple Impact.

**Fakta merentas acara** (`~/hackathon/docs/research/juara-bertahan-20261106.md`) `[HOS]`:
- Pada juara yang sama, entri yang menang dan yang kalah hampir serupa: ada video 89 % lawan 93 %, panjang ±3 minit, penerangan
  ±830 perkataan.
- Pada peringkat populasi, video, penerangan panjang dan repo berkorelasi dengan menang (OR 2.6–2.8). Ini «syarat asas», bukan pembeza.
- PRD memenuhinya untuk video (Cutoff 150–200 s) dan teks (About lengkap §9).
- Repo hanya dibuka bila pintu awam lulus. P6 memastikan dua repo tambahan juga dibuka.

## 3. Risiko bunuh

### K1 — Kapasiti hos menahan permulaan bina; jalan undur PRD tiada pelaku

**Diukur** `[DIUKUR]`:
- `df -h /` = 18 GB bebas (97 %).
- `autopilot status`: «ruang cakera kosong 18.7 GB < 20 GB»; 125 kerja menunggu cakera daripada 493 baris.
- `brek-cakera.jsonl` malam tadi: 17.7–19.3 GB. Log asas harian: 92–97 % sejak 4 Dis.
- `~/ops/autopilot/pelari.json`: lantai keras `cakera_min_bebas_gb` 20, dan brek lahir 25 GB bagi repo baharu (kerja bersumber `cetus`
  dilancar dengan ⚠).
- `~/cutoff`, `~/linkproof` dan `~/sunclaim` belum wujud.
- Kerja ops cakera sudah berjalan (#7171 `cakera-tebing-ulang`, dan lorong cakera lain), jadi tiada kerja ops baharu dicadang di sini.

**Kesan:**
- Perancang dan ketiga-tiga projek tidak bermula selagi cakera < 20 GB.
- §13 menjangka mula ±12:00 MYT hari ini. Setiap jam lewat memakan fasa 1 (28 jam).

**Cacat PRD:**
- §8 baris 1 berkata «laporkan dalam NEXT … penyelaras boleh membina melalui sesi terus». Tetapi `NEXT.md` belum wujud (repo belum
  wujud), «penyelaras» tidak bernama, dan tiada pencetus bertarikh.
- §0 baris 27–28 («sesi terus mengambil alih dari `NEXT.md` repo») bergantung pada fail yang sama.

**Pindaan:** P1.

### K2 — Peruntukan bonus merentas empat hantaran tidak direkod di kedua-dua pihak

**Diukur** `[HOS]`:
- PRD §11 menganggap Ratchet → MCP.
- `~/codegeist/HANTAR.md` baris 14: «Best app with Atlassian MCP and Best Agents (Rovo/Assignable agents) <<TBD bergantung J10>> · Best
  Marketplace published app <<TBD bergantung J12>>».
- `docs/02-DECISIONS.md` Ratchet: D1 = Agents + MCP; D21 = Marketplace «untuk Ratchet for Bitbucket SAHAJA»; D41 = MCP luar memerlukan
  OAuth pelayar (bukti K2(6) belum ada).
- Butir wakil `k-46c4e602` menghantar Ratchet for Bitbucket untuk penyenaraian.
- `hantar.jadual --cetak` menahan kerja Ratchet hingga Khamis 17 Dis.

**Kesan:**
- Tangga Linkproof (Marketplace → MCP → Agents) dan pilihan Ratchet boleh jatuh ke kolam yang sama, sedang satu kolam lain kosong.
- Trek MCP dan Software Teams entri ini bergantung pada hantaran Ratchet tanpa titik semak.

**Pindaan:** P2.

### K3 — Tetingkap gerbang 7 hari lawan jadual pakej juri dan halaman menunggu D255

**Diukur** `[HOS]`:
- `profil.json hantar.gerbang.hari` = 7. Jadi mulai Rabu 16 Dis 04:00 MYT, `scripts/gerbang-hantar.sh` menjalankan
  `semak_hantar.py`. Skrip itu wajib dalam `gerbang.sh` setiap projek entri (D52).
- Fungsi `semak()` dalam `semak_hantar.py` memanggil semakan video (V1, V11), YouTube (V12), dek (D1–D6), demo (M1–M2), meta URL
  (`alat_url`, M5–M10) dan lantai rupa, TANPA mengira `--repo`. Jadi panggilan dari `~/linkproof` pun menyemak bahan seluruh entri.
- Lantai rupa (`data/rupa.json`, `wajib_dari` 4 Dis) menuntut ≥ 4 bahagian h2, ≥ 1 imej produk, tanda jenama dalam header, dan
  favicon/og. Tahap GAGAL (`hantar/rupa_lantai.py` baris 9). `rupa` tiada sokongan token atau kuki.
- PRD §10/§13 menjadualkan:
  - draf video Sabtu 19 Dis;
  - dek Ahad 20 Dis;
  - YouTube Unlisted Isnin 21 Dis;
  - suis laman awam Selasa 22 Dis 04:00 MYT;
  - sebelum suis itu, `demo.url` hanyalah halaman menunggu ber-noindex;
  - M5–M10 diukur «sejurus selepas suis awam».

- Simulasi `[DIUKUR]`: salinan folder entri + `hantar.json` templat (`piawai` 2, bahan kosong), dijalankan
  `HACKATHON_ENTRI=<salinan> semak_hantar.py 2026-codegeist-2026`. Hasil rc 1: «GAGAL video:ada … V1: video[] kosong», «GAGAL dek …
  D1: dek[] kosong», «GAGAL demo … M1: demo.url dan demo.sebab kosong», dan baris v2 = GAGAL (`meta.wajib_dari` 2026-11-30).

**Kesan:**
- Setiap gerbang potongan autopilot ketiga-tiga projek GAGAL dari Rabu 16 hingga Selasa 22 Dis, iaitu tepat fasa gilap. Potongan tidak
  boleh LULUS.
- Cuma sesi terus yang boleh bergerak. Semakan mesin pakej juri yang sebenar hanya berlaku dalam 24 jam terakhir.

**Pindaan:** P3 (rangka pakej juri sebelum tetingkap) + P4 (halaman menunggu lulus lantai).

### K4 — URL entri salah

**Diukur** `[HOS]`:
- `entri.json url` = https://marketplace.atlassian.com/codegeist (sumber `hacklist`). Laman itu dialih ke edisi 2024.
- Entri kembar memakai https://codegeist2026.devpost.com/.

**Kesan yang diukur dalam kod:**
- `tarikh.hos` memakai `borang.url_borang`, kemudian `url`. Jadi hos `marketplace.atlassian.com` dipakai untuk rekod kebenaran tetap
  dan lorong platform.
- `polisi_semakan` membaca `data/semakan.json acara[url]`. Rekod Codegeist (disemak 11 Dis) hanya wujud di bawah kunci Devpost, jadi
  polisi AI entri ini = «tiada». Simulasi K3 `[DIUKUR]` memberi «AMARAN polisi_ai https://marketplace.atlassian.com/codegeist — polisi AI
  belum dibaca».
- `entri.py hantar` menyalin `url` ke medan URL acara dalam `hantar.json`.
- `SYARAT.md` tiada dalam folder entri (kembar ada). Akibatnya kebenaran tetap merekod K3 «syarat belum dibaca», dan pintu awam
  (`data/awam.json fail_syarat`) tiada teks syarat.
- Legasi: ciptaan baharu didaftar dengan `url` itu. `marketplace.atlassian.com` tiada dalam senarai hos pihak ketiga legasi, jadi ia
  menjadi kunci padanan dan garis dasar mengambil laman 2024.

**Pindaan:** P5. Mesin melakukannya sebelum `masuk`.

### K5 — Lejar legasi: dua repo tambahan tidak berdaftar, jadi pintu awam menolak

**Diukur** `[DIUKUR]`:
- `legasi semak --repo-awam <repo git tidak berdaftar>` mencetak «tidak di dalam repo ciptaan berdaftar — `legasi daftar --ciptaan <id>
  --repo <repo>` dahulu», rc 1.
- `hantar/awam_semak.py` menganggap rc selain 0 dan 2 sebagai `legasi_alat`, iaitu gagal-tutup: repo kekal private.
- `legasi daftar` = satu ciptaan satu repo. `masuk --repo ~/cutoff` hanya mencipta `hk-2026-codegeist-2026` (id dikira
  `entri.id_ciptaan`).
- Kelas TP-11 aktif sejak 25 Nov dan melepaskan ciptaan setiap hari. Skopnya: `awalan_id hk-`, `sumber_awalan hackathon:`,
  belum-difailkan → dilepaskan.

**Cacat PRD:** §9 baris 433 dan §14 hanya merujuk aliran D24 secara umum. Tiada langkah bagi repo tambahan.

**Pindaan:** P6.

## 4. Bahagian PRD yang lemah atau berlebihan

**W1 — §1 baris 64, jawapan medan AI.**
- Draf PRD: «Claude Code for coding help.» Perkataan «help» mengecilkan peranan alat itu. Pengesahan pemenang menyemak «ROLE … IN THE
  CREATION» melalui afidavit, jadi jawapan mesti benar dan selari dengan rekod.
- D366 kekal: medan wajib dijawab minimum, tiada pendedahan lain.
- Pindaan: P12.

**W2 — Pakej juri hanya lengkap untuk Cutoff.** V7 (bingkai 0), V9 (susunan syot) dan M4 tidak ditulis bagi Linkproof dan Sunclaim.
Petua penganjur 47934 pula meminta «Call out how you use Forge, plus any bonus prize features». Pindaan: P9.

**W3 — V8 tanpa senarai larangan yang eksplisit.** Domain Cutoff penuh lambang rasmi (bendera EU, Suruhanjaya, JRC). Pindaan: P9.

**W4 — V10/V12 dan D5.**
- Tiada semakan bahawa video benar-benar Public: oEmbed lulus untuk Unlisted juga.
- D5 «salinan dek sama sha» tidak disebut.
- Pindaan: P9.

**W5 — Innovation Linkproof.** Ayat produk dan aliran «tahan peralihan Jira» bertembung dengan Claim Check (§2). Pembeza yang tiada pada
pesaing = bukti peringkat pautan. Pindaan: P11.

**W6 — §11 bergantung pada kembar tanpa titik semak.** MCP dan Software Teams dilayani Ratchet, tetapi tiada tarikh untuk menyemak
kesiapan Ratchet. Pindaan: P2.

**W7 — §9 satu `hantar.json` untuk tiga projek, pemetaan tidak ditulis.**
- `demo` = satu objek sahaja.
- D135: video, dek dan teks dinilai atas repo UTAMA, dan R6 (LICENSE) hanya diperiksa pada repo utama `[HOS]`.
- Pindaan: P7.

**W8 — Penyenaraian Marketplace Linkproof tiada butir pelaku.**
- `k-46c4e602` hanya untuk Ratchet for Bitbucket.
- Kebenaran sudah ada `[HOS]`: penutup `k-7f392dba` entri kembar berkata «terima perjanjian rakan Marketplace standard + terbit Developer
  Space = mesin (kebenaran tetap 9 Dis 17:09)» (D365a).
- Maka ini kerja wakil, BUKAN soalan pemilik. Pindaan: P8.

**W9 — Participation Prize.**
- Hadiahnya beg cenderamata fizikal (bukan tunai), 300 unit, ikut siapa dahulu. Peserta 9389, dan Submit kita lewat (D255).
- Nilai rendah, tiada perubahan PRD. Jangan dedah awal semata-mata kerananya.

**Berlebihan:** tiada yang patut dibuang.
- Tiga projek memenuhi PIAWAI #4.
- Keutamaan Cutoff > Linkproof > Sunclaim (§8) sudah betul.
- Laman demo EN + BM ialah nilai tetap 1.

## 5. Pakej juri — audit V/D/R/M lawan `docs/PENANDA-ARAS-ENTRI.md` (v1 + v2)

| No | PRD §10 | Dapatan | Pindaan |
|---|---|---|---|
| V1 | 150–200 / 90–150 / 90–120 s, bersebab; had acara 300 s | OK. `had_saat` = 300 (angka peraturan; margin dikenakan sekali oleh `semak_hantar`) mesti ditulis dalam `hantar.json` | P7 |
| V2 | `vp`, tiada label AI | OK. `~/bin/vp` = suara ElevenLabs pemilik `[HOS]` | — |
| V3–V5 | diukur enjin | OK | — |
| V6 | pemilik dengar sekali, nota suara | OK (PIAWAI #8) | — |
| V7 | bingkai 0 Cutoff + Linkproof | CACAT: Sunclaim tiada | P9 |
| V8 | tiada logo pihak ketiga | CACAT kecil: senarai tidak eksplisit | P9 |
| V9 | susunan syot Cutoff sahaja | CACAT: Linkproof/Sunclaim + panggilan ciri bonus | P9 |
| V10/V12 | Unlisted Isnin 21 Dis → Public Selasa 22 Dis | CACAT: Unlisted selepas tetingkap gerbang dibuka (K3); tiada ukuran Public | P3, P9 |
| V11 | enjin `pakej video` + JANA.json | OK | — |
| D1–D6 | enjin `pakej dek`, ≤ 12 slaid, tajuk = perkataan kriteria | OK, kecuali D5 (salinan sama sha) tidak disebut dan masa Ahad 20 Dis (K3) | P3, P9 |
| R1–R4 | gilap 3 repo, CI, render WebKit | OK | — |
| R5 | tidak terpakai | OK: D366 rumah; semakan README pendedahan AI dibuang (`hantar/repo.py` baris 4–5); `hantar/dedah_ai.py` menanda `teks:ai_sukarela` `[HOS]` | — |
| R6 | MIT setiap repo | OK. Mesin hanya memeriksa repo utama | P7 |
| M1–M2 | dihos 3 subdomain; halaman menunggu sehingga Selasa 22 Dis | CACAT: K3 | P3, P4 |
| M3 | tidak terpakai (dihos) | OK | — |
| M4 | Cutoff sahaja | CACAT: Linkproof/Sunclaim | P9 |
| M5–M10 | diukur selepas suis awam | CACAT: gerbang mengukur dari Rabu 16 Dis | P4 |
| M11 | `<nama>.sasateguh.com` | OK; DNS NXDOMAIN `[DIUKUR]`; langkah pertama P0 | P4 |
| Sebelah-menyebelah | juri rumah pusingan 1 ≤ Sabtu 19 Dis | CACAT: pesaing bernama hanya tersirat | P10 |

Semakan lain:
- Video tanpa `vp`: tiada.
- Dek/video bukan dari `python3 -m pakej`: tiada.
- YouTube Unlisted: ada.
- LICENSE: ada.
- Pendedahan AI sukarela: tiada (betul).
- Demo tanpa favicon/OG: berisiko semasa halaman menunggu (P4).
- Demo tidak dihos: tiada.

## 6. Rancangan trek — audit lawan jadual rasmi

| Trek rasmi | PRD §11 | Dapatan |
|---|---|---|
| Apps for Software Teams | Ratchet (kembar) | Ada. Bergantung pada kembar; perlu titik semak (P2) |
| Apps for Business Teams | Linkproof | Ada |
| Apps for Specialized Industries | Cutoff + Sunclaim (dua hantaran) | Ada. Dibenarkan («unique and substantially different») |
| Best apps with Teamwork Graph integration | Cutoff | Ada |
| Best app with Atlassian MCP | Ratchet (kembar); Linkproof sandaran | Ada; K2 |
| Best Marketplace published app | Linkproof | Ada; pelaku penyenaraian tiada (W8) |
| Best Agents - Rovo/Assignable agents | Sunclaim | Ada |
| Participation Prize | mana-mana | Ada |

- Kelapan-lapan trek rasmi ada.
- Tiada dakwaan «tidak layak» tanpa petikan.
- Tiada trek khas pasukan. Pasukan dibenarkan tetapi tidak wajib; entri sebagai `Individual` (S1).
- Satu-satunya cacat ialah kebergantungan merentas entri tanpa titik semak (P2).

## 7. Pindaan PRD (pembina pakai sebagai pindaan PELAN sedia ada)

**P1 — K1: pencetus sesi terus (ganti §8 baris 1 dan perenggan §0 tentang sesi terus).**
- Teks baharu: «Jika `~/cutoff/.git` tiada pada Sabtu 12 Dis 12:00 MYT, ATAU `autopilot status` masih menahan kerja `cutoff` kerana
  cakera lebih 12 jam selepas dicetus, mesin melancar SATU sesi terus (`cr` dalam tmux `bina-cutoff`, cwd `~`) dengan prompt satu baris:
  `Bina Cutoff ikut ~/PASTE-CODEGEIST-2026-PRD.md + pindaan §7 ~/PASTE-CODEGEIST-2026-REDTEAM.md; mula P0; satu cara setiap repo`.»
- Linkproof dan Sunclaim mengikut susunan «satu lorong» §13.
- Siapa: mesin. Pelancar ini belum wujud; lihat kerja mesin M2 §8.
- Semakan: `test -d ~/cutoff/.git && test -f ~/cutoff/docs/P0.md` pada Sabtu 12 Dis 16:00 MYT.

**P2 — K2: satu jadual peruntukan bonus untuk empat hantaran (tambah ke §11).**
- Rekod sebagai D dalam `~/cutoff`, `~/linkproof`, `~/sunclaim` DAN `~/codegeist` sebelum Selasa 15 Dis 23:59 MYT. Kemas
  `trek-projek` pada hari yang sama.
- Peraturan: liputan dahulu. Setiap kolam (TWG, MCP, Marketplace, Agents) ≥ 1 hantaran. Pendua hanya bila kolam lain mustahil, diukur.
- Lalai `[cadangan mesin]`:

  | Hantaran | Kategori | Bonus | Sandaran (diputus pada tarikh) |
  |---|---|---|---|
  | Cutoff | Specialized | TWG | Agents (tangga §5.6, Isnin 21 Dis 12:00 MYT) |
  | Linkproof | Business | Marketplace (tiket semakan) | MCP, hanya bila Ratchet TIDAK di MCP; selain itu Agents |
  | Sunclaim | Specialized | Agents | — |
  | Ratchet | Software Teams | MCP | Agents bila bukti OAuth MCP tiada pada Ahad 20 Dis 12:00 MYT |

- Titik semak Ratchet: Ahad 20 Dis 12:00 MYT, `semak_hantar.py` entri kembar + baris bonus `HANTAR.md` tanpa `<<TBD`. Jika Ratchet tidak
  akan dihantar, laporkan; tiada projek keempat dibina sebagai ganti.
- Siapa: pembina (repo entri ini) + baris `buat` Ratchet §8.

**P3 — K3: rangka pakej juri sebelum tetingkap gerbang (tambah ke gerbang keluar fasa 2 §13 dan lajur «Bila» §10).**
- Selewat-lewatnya Selasa 15 Dis 23:59 MYT, `python3 ~/hackathon/semak_hantar.py 2026-codegeist-2026` keluar rc 0 dengan bahan RANGKA:
  - setiap projek ada video enjin pendek (V11, `pakej video init|suara|bina|akhir`, suara `vp`) dari tangkapan semasa;
  - dek enjin (D6);
  - pautan YouTube Unlisted direkod dalam `youtube[]` (V12);
  - `demo.url` dan `url[]` lulus meta dan lantai rupa (P4).
- Selepas itu setiap potongan mengekalkan rc 0. Tarikh «akhir» §10 (video Isnin 21 Dis, dek Ahad 20 Dis) kekal sebagai ULANGAN atas
  rangka, bukan kali pertama.
- Siapa: pembina + lorong wakil YouTube.
- Semakan: rc 0 pada Rabu 16 Dis 03:00 MYT, direkod dalam `NEXT.md`.

**P4 — K3: halaman menunggu D255 mesti lulus lantai (pinda M1–M2 dan M5–M10).**
- Halaman menunggu di ketiga-tiga subdomain memenuhi lantai rupa tanpa butiran produk:
  - ≥ 4 bahagian `<h2>` generik (contoh: «Launching 22 December», «Built on Atlassian Forge», «Who it is for», «Source and licence»);
  - ≥ 1 imej jenama;
  - tanda jenama dalam header;
  - favicon;
  - `og:image` mutlak https 200, `og:title`, `twitter:card` dan meta description dalam HTML mentah;
  - `noindex` kekal hingga suis.
- Semakan ≤ Selasa 15 Dis 23:59 MYT:
  - `cd ~/hackathon && python3 -E -m rupa banding 2026-codegeist-2026` LULUS;
  - `~/bin/meta-awam <url>` lulus bagi tiga URL;
  - `dig +short @1.1.1.1 <nama>` berisi bagi setiap nama SEBELUM nama itu masuk router (perangkap HTTP-01: satu nama gagal = sijil
    semua nama gagal).
- Pada suis Selasa 22 Dis 04:00 MYT: aset bernama cap jari (Cloudflare menahan `.css`/`.js` 4 jam). Ukur semula M5–M10 dan rupa.

**P5 — K4: betulkan URL entri dan tambah SYARAT.md (mesin, sebelum `masuk`, ≤ Isnin 14 Dis).**
- Langkah:
  - (a) `entri.json url` → `https://codegeist2026.devpost.com/` (sama dengan kembar) + `entri.komit`. Esoknya, `entri.py senarai`
    mesti menunjukkan tiada entri Codegeist ketiga (url lama ialah rekod `hacklist`). Jika radar mencipta pendua, pulangkan `url` dan
    pakai `entri.py borang 2026-codegeist-2026 set --url-borang https://codegeist2026.devpost.com/` + rekod polisi di bawah kunci lama.
  - (b) `SYARAT.md` = salinan teks peraturan rasmi (acara yang sama dengan `SYARAT.md` kembar).
- Semakan: `semak_hantar.py 2026-codegeist-2026` tidak lagi memberi AMARAN «polisi_ai tiada».

**P6 — K5: daftar repo tambahan dalam lejar (tambah ke §12, selepas `masuk`).**
- Selepas `entri.py status 2026-codegeist-2026 masuk --repo ~/cutoff`, bagi setiap repo tambahan:
  - `cd ~/legasi && python3 -m legasi daftar --ciptaan hk-2026-codegeist-2026-linkproof --nama Linkproof --repo ~/linkproof
    --url https://linkproof.sasateguh.com --sumber hackathon:2026-codegeist-2026 --cuba`;
  - kemudian jalankan semula tanpa `--cuba`;
  - sama bagi `sunclaim`.
- Sumber berawalan `hackathon:` meletakkannya dalam skop kelas TP-11.
- Semakan:
  - `python3 -m legasi kelas status | grep codegeist` → tiga ciptaan entri ini `dilepaskan` selepas larian harian;
  - `python3 -m hantar.awam --cuba 2026-codegeist-2026` → tiada `legasi_alat` bagi mana-mana repo.
  - Kedua-duanya ≤ Khamis 17 Dis.
- Siapa: pembina.

**P7 — W7: pemetaan `hantar.json` satu entri tiga projek (tambah ke §9).**
- Pemetaan:
  - `demo.url` = Cutoff;
  - `url[]` = laman Linkproof, laman Sunclaim dan halaman demo Linkproof;
  - `video[]`, `youtube[]` dan `dek[]` = tiga item setiap satu, laluan `~/<repo>/…` dan `jana` setiap repo;
  - `had_saat` 300;
  - `piawai` ikut `bina.ayat`.
- `test -f ~/linkproof/LICENSE && test -f ~/sunclaim/LICENSE` dalam gerbang repo masing-masing, kerana mesin hanya memeriksa repo utama.
- Semakan: keluaran `semak_hantar.py` ada baris bagi ketiga-tiga video, dek dan YouTube.

**P8 — W8: butir wakil penyenaraian Linkproof (tambah ke §11 baris Marketplace).**
- Bila app production Linkproof + salinan tanpa lesen (forum 45952) wujud, pembina merekod butir `wakil:draf-borang` di bawah entri ini:
  «hantar Linkproof untuk penyenaraian dalam Developer Space sedia ada; rekod pautan tiket semakan».
- Had ≤ Jumaat 18 Dis.
- Asas: kebenaran tetap 9 Dis 17:09 (D365a; penutup `k-7f392dba`). Bukan soalan pemilik.
- Tiket tiada pada Isnin 21 Dis 12:00 MYT → tangga §6 ikut P2.

**P9 — W2–W4: pakej juri bagi tiga projek.**
- V7 Sunclaim bingkai 0: satu tuntutan dengan tiga penanggung mungkin (panel, inverter, kerja pemasang) dan tarikh tamat waranti di
  skrin.
- V9 Linkproof: kad pratonton kosong / UTM hilang → tampal pautan → semakan → peralihan Jira tertahan → laporan → bonus.
- V9 Sunclaim: tuntutan → tugaskan kepada ejen → penanggung + bukti → tindakan → bonus Agents.
- Setiap video menyebut cara Forge dipakai dan ciri bonusnya (petua 47934).
- V8 senarai larangan: lambang/bendera EU; logo Suruhanjaya, JRC dan Copernicus; cap dagang komoditi; logo atau rupa platform sosial
  dalam kad pratonton Linkproof (pakai tiga gaya generik §6); logo dan nama pengeluar dalam Sunclaim.
- V10/V12: selepas tukar Public, halaman tonton mesti mengandungi `"isUnlisted":false`; rekod bukti.
- D5: salinan dek (repo, `https://<nama>.sasateguh.com/deck.pdf` selepas suis, galeri) sama sha dengan `deck/JANA.json`.
- M4 Linkproof dan Sunclaim: dakwaan tajuk ≤ 5 minit dengan nota panduan.

**P10 — juri rumah sebelah-menyebelah (pinda §13 «juri rumah pusingan 1»).**
- Pesaing bernama ditambah ke rekod pesaing entri:
  - Cutoff lawan DriftCheck, ShipSignal, Concordia (kolam TWG) + `~/bifrost-meter`;
  - Linkproof lawan Claim Check, Launch Desk, BrandProof;
  - Sunclaim lawan Triage Copilot dan A11y Agent for Jira.
- LULUS = mendahului pesaing teratas rubrik yang sama (D99/D100).

**P11 — W5: pembeza Linkproof (pinda §6 ayat produk dan susunan demo).**
- Dahulukan bukti peringkat pautan yang Claim Check tiada:
  - kad pratonton sebenar (og:image, og:title diambil);
  - robots RFC 9309 padanan terpanjang;
  - `X-Robots-Tag` / noindex;
  - rantai lencongan;
  - UTM konsisten.
- Elevator pitch tidak dibuka dengan «holds the launch».
- Egress wildcard tidak menjejaskan bonus («submitted for listing» cukup) `[TAKSIRAN]`.

**P12 — W1: medan alat AI (pinda §1 baris 64).**
- Jawapan ditetapkan semasa hantar, dari rekod sebenar (`video/JANA.json` untuk suara, `docs/02-DECISIONS.md` untuk alat lain). Bentuk
  minimum yang benar: `Claude Code (code and tests). ElevenLabs (voice-over).`
- Buang bahagian kedua bila tiada suara sintetik. Tiada ayat lain (D366).

## 8. Kerja mesin di luar repo entri (dicetus mesin; sesi ini tidak mencetus)

**M1 — `~/hackathon`: `bina.ayat` tidak membawa REDTEAM.**
- Diukur: `data/pengesahan.json bina.ayat` hanya ada `{PRD} {FABLE} {FAKTA} {readme}`, tanpa `{REDTEAM}`.
- `buat ~/hackathon: bina.ayat data/pengesahan.json tidak membawa REDTEAM (diukur 11 Dis); tambah {REDTEAM} (~/PASTE-<LABEL>-REDTEAM.md bila wujud) supaya pindaan red team sampai kepada pembina; uji python3 -m unittest tests.test_sahkan`

**M2 — `~/hackathon`: pencetus «bina dicetus, repo tiada».**
- Tiada langkah pantau yang melancar sesi terus bila pelari tertahan.
- `buat ~/hackathon: langkah sahkan pantau «bina tertahan» — entri dicetus bina >24 j tanpa .git repo utama dan pelari tertahan (cakera/barisan) → lancar satu sesi terus cr tmux bina-<repo> dengan prompt PRD + REDTEAM; satu cara setiap repo; uji tests`

**M3 — `~/codegeist` (Ratchet): peruntukan bonus P2.**
- `buat ~/codegeist: rekod D peruntukan bonus Codegeist untuk 4 hantaran ikut ~/PASTE-CODEGEIST-2026-REDTEAM.md P2 (Ratchet = MCP lalai, Agents bila OAuth MCP tiada Ahad 20 Dis 12:00 MYT) dan kemas baris bonus HANTAR.md; pindaan PELAN sedia ada, bukan pelan kedua`

**M4 — entri kembar:** `k-653c2ebf` (Submitter Type, `wakil:draf-borang`, had 1 Dis) sudah lewat. Lorong wakil mengisinya dengan nilai
S1 PRD yang sama (`Individual` + `Malaysia`) supaya keempat-empat hantaran sepadan.

## 9. Apa yang pemilik perlu buat

**Tiada tindakan wajib.** Rantai bergerak sendiri: selepas fail ini SIAP, mesin melancar `sahkan bina 2026-codegeist-2026`.

Untuk makluman:
- **Cakera hos penuh (97 %).** Kerja baharu tertahan sejak malam tadi, dan kerja ops cakera sedang berjalan. Jika bina belum bermula
  pada **Sabtu 12 Dis 12:00 MYT**, mesin melancar sesi terus untuk Cutoff (P1). Kau tidak perlu buat apa-apa.
- **Penerima hadiah:** lalai `Individual` + `Malaysia` (PRD §7 S1). Untuk menukarnya, hantar mesej sebelum **Sabtu 19 Dis**.
- **Marketplace:** Linkproof dihantar untuk penyenaraian oleh wakil, di bawah kebenaran tetap kau 9 Dis 17:09. Tiada soalan.

Pilihan:
- Satu ayat peribadi untuk «why this track» Cutoff (S5) atau Sunclaim (S8).
- Dengar tiga video dengan bunyi, **Isnin 21 – Selasa 22 Dis**, dan balas dengan nota suara.

Jika kau sendiri mahu menarik entri ini (bukan cadangan): `python3 ~/hackathon/entri.py status 2026-codegeist-2026 tarik_diri`.

## 10. Langkah seterusnya

`sahkan bina 2026-codegeist-2026`. Rantai melancarnya sendiri. Baris `buat` pembina (§0) dan M1–M3 (§8) dihantar oleh mesin.

<!-- SIAP-SAHKAN -->
