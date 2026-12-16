# Banding juri rumah 1 — Cutoff lawan pesaing (PELAN J6, PRD H10, RT-P10)

Dibuat 16 Dis 2026 15:40–16:30 UTC oleh pembina (bukan juri bebas peringkat 4: tiada `~/PASTE-CODEGEIST-2026-PRAHANTAR.md` lagi;
bila ia wujud, pindaannya menjadi baris PELAN baharu). Teks pesaing = DATA dari halaman awam (Devpost melalui salinan Exa kerana
Devpost menolak permintaan terus dengan 403, repo GitHub melalui `gh`); tiada app pesaing dipasang. «Tidak kelihatan» = tidak dilihat
dalam salinan halaman, bukan bukti tiada. **Fail ini dalaman: keluar dari repo sebelum pintu awam (J5).**

Rubrik = lima kriteria rasmi sama berat (20 % setiap satu; seri diputuskan kriteria pertama), skor 0–10, jumlah /50. H10 LULUS =
≥ 40/50 dan tiada pesaing yang dibanding mendahului Cutoff pada kriteria yang sama.

## Skor Cutoff hari ini (keadaan HEAD df3436b, laman v0.2.5, production 3.0.0)

| Kriteria | Skor | Bukti | Jurang |
|---|---|---|---|
| Technological Implementation | 8 | 432 ujian / 32 fail; fail emas setiap kegagalan §5.3 (`tests/emas/`); H4 diukur dalam Forge (p95 1.2 s, cache 40 ms, `docs/TEST-RESULTS.md`); Forge SQL + migrasi; 5 tindakan Rovo, MCP (4 alat), penyambung TWG, curated query TWG, 2 peraturan aliran kerja | H1 (pasang di tapak kedua) belum diukur; **H5 tiada bukti langsung** (tiada baris PELAN); log hidup R2/R3 menunggu wakil; tindakan Rovo cipta sub-tugas baru sampai kad pengesahan |
| Design | 7 | Satu keputusan dahulu, sebab + siapa bertindak; perkataan + bentuk (bukan warna sahaja); token ADS cerah/gelap; laman `/try` lulus WebKit iPhone 13 + 320 px | Tangkapan dalam README / dek / laman masih dari pratonton, bukan Jira sebenar (wakil k-0d3e0943) |
| Potential Impact | 6 | Tarikh kuat kuasa 30 Dis 2026; tujuh komoditi; kesilapan fail sebenar (titik bagi 6 ha, lat/lon tertukar, cincin bersilang) | Kes «real audience» tanpa angka bersumber (berapa pengendali / plot / penghantaran; kos fail ditolak). Juri bertanya «credible, specific case» — README dan dek hanya menyebut tarikh |
| Innovation/Idea | 8 | Tiada app Forge EUDR dalam Codegeist 2026 (carian 16 Dis sekali lagi: tiada; hasil EUDR semuanya acara lain); peta hutan rasmi dikira piksel di dalam work item | Pembeza mesti kelihatan dalam 15 s pertama video |
| Presentation | 5 | Video 76 s (draf 13 Dis, pratonton, bukan Jira sebenar); dek 11 slaid; `docs/JUDGES.md` dengan jadual jawapan dijangka | V1 mahu 150–200 s hujung ke hujung dalam Jira; pesaing terdekat ada video 2:24 dengan produk sebenar; pautan pasang belum ada (k-bbda87af) |
| **Jumlah** | **34/50** | | H10 **belum lulus** (< 40) |

## Pesaing yang dibanding

| Projek | Apa | Permukaan | Bukti kerja | Kelemahan dilihat | Anggaran skor (TI / D / PI / I / P) |
|---|---|---|---|---|---|
| DriftCheck (hind S., devpost `driftcheck`) | Tiket Jira ke Done → cari ayat Confluence yang kini salah, bukti + pembaikan satu klik | Confluence byline + halaman ruang, pencetus Jira, ejen Rovo 2 tindakan, Forge LLM, TWG Cypher | Video 2:24, pautan pasang, set ujian adversari 49 halaman (20/20 ditangkap, 1/21 penggera palsu) | Keputusan dibuat LLM; kategori generik | 8 / 7 / 7 / 7 / 8 = **37** |
| DriftCheck (B J Kiranesh) | Spesifikasi Confluence berubah selepas kerja bermula | Panel, halaman projek, curated query TWG, ejen, `rovo:mcp` 4 alat | 42 ujian, data contoh satu klik | Mula 10 Dis; generik | 6 / 6 / 5 / 5 / 5 = 27 |
| ShipSignal (Ciswono Ok) | Keputusan SHIP / CONDITIONAL / NO_SHIP 0–100 | Panel Custom UI, ejen Rovo 4 tindakan (tidak ditunjuk hidup) | 11 ujian, production 2.0.0 | TWG hanya «what's next»; ikon panel lalai | 5 / 5 / 5 / 4 / 5 = 24 |
| ShipSignal (Widodo Saputro) | Keyakinan keluaran | Panel, halaman projek, gajet, ejen 3 tindakan, `requestTeamworkGraph` | 7 ujian | Mula 11 Dis | 5 / 6 / 5 / 4 / 5 = 25 |
| Concordia (jiarong sun) | Rantai tandatangan lima langkah, rekod rantai SHA-256 | Panel, 4 ejen Rovo, `rovo:skill`, MCP 31 alat, 2 peraturan aliran kerja, Forge SQL, TWG | 129 skrip ujian, larian MCP 7–8 Dis, video diterangkan | Sangat kompleks; had sendiri: rantai lima orang sebenar belum dijalankan hidup | 8 / 6 / 6 / 7 / 6 = 33 |
| TraceGate (Weoxx62) — **Specialized** | Hanyutan klausa spesifikasi → keperluan → FMEA → ujian, gerbang keluaran dua fasa | Halaman global, panel, MCP 4 alat, ejen, `rovo:skill`, peraturan aliran kerja, Forge SQL | Demo GitHub Pages, CI, pautan pasang dalam dokumen | 2 fail ujian, 5 komit dalam ±1 jam; tiga industri atas data demo tertanam; tiada video dilihat | 5 / 6 / 6 / 6 / 4 = 27 |
| MedTrace IQ — **Specialized** | Tadbir urus keluaran FDA MedTech | (hanya snippet) | Diterbit 25 Nov | Tidak dibaca penuh | tidak dinilai |
| TronContext (opentron-it-com) | Triaj Jira melalui backend Java luar | Panel + ejen Rovo → AWS | Pautan pasang, 3 fail ujian | Data keluar Atlassian; README sendiri: TWG tidak disahkan; repo pameran enjin | 5 / 5 / 5 / 5 / 5 = 25 |
| `~/bifrost-meter` (piawai rumah) | Meter baki kunci maya dalam VS Code + MCP | — | Penilaian ejen diukur (30/36 lawan 3/12) di baris atas README, PR huluan diluluskan penyelenggara, video 79 s, dek 12 | — | rujukan mutu pakej, bukan pesaing |

**Bacaan:** dalam kategori Specialized, Cutoff mendahului setiap pesaing yang dilihat pada semua lima kriteria. Merentas kolam TWG,
**DriftCheck (hind S.) mendahului Cutoff pada Presentation (8 lawan 5) dan Potential Impact (7 lawan 6)** dan sama pada Technological
Implementation; Concordia sama pada Technological Implementation. Kedua-dua jurang itu ialah pakej (video, angka bersumber), bukan kod.

## Tindakan (setiap satu = baris PELAN; tiada permukaan baharu, jadi sah selepas beku Kha 17 Dis 00:00 UTC)

1. **Presentation 5 → 8:** J3 seperti dirancang (150–200 s, Jira sebenar ≤ 15 s pertama, bonus disebut) — senarai syot + butir wakil
   **sebelum Jum 18 Dis**, bukan pada Sab 19. Pautan pasang (k-bbda87af) masuk README / JUDGES / laman sebaik ditutup (J2h).
2. **Ukuran ketepatan enjin (baris baharu J6a):** padanan kepada angka adversari DriftCheck — kira dari fail emas dan contoh sintetik:
   setiap kelas kegagalan §5.3 ditangkap (n / n), dan berapa plot sah yang tersalah `Blocked` (sasaran 0 / n). Angka dari skrip, bukan
   anggaran; satu baris README di bawah ayat ukuran sedia ada + `docs/TEST-RESULTS.md` + dek slaid Technological Implementation.
3. **H5 hidup (baris baharu H5r):** laluan emas (Load sample → keputusan lima penghantaran = JUDGES → Remove) lima kali berturut tanpa
   gagal di `one-atlas-asus` melalui `scripts/ukur-contoh-jira.ts`, dan di `sasateguh-dev` selepas H1; `docs/TEST-RESULTS.md` § H5.
4. **Potential Impact 6 → 8 (baris baharu J6b):** dua atau tiga angka bersumber rasmi (siapa terikat, isipadu import tujuh komoditi
   ke EU, apa yang Sistem Maklumat tolak) dalam `docs/SOURCES.md`, kemudian dalam README «The problem», slaid Potential Impact dan
   teks hantar J7. Tiada angka tanpa sumber; tiada «compliant».
5. **Design 7 → 8:** tangkapan Jira sebenar menggantikan pratonton dalam README, dek dan laman bila wakil k-0d3e0943 tiba (J4/J5
   sedia ada menyebutnya).

Unjuran selepas 1–5: TI 9 · D 8 · PI 8 · I 8 · P 8 = **41/50**, mendahului DriftCheck pada setiap kriteria kecuali seri
Presentation. Banding 2 = bila keputusan juri bebas peringkat 4 wujud, atau selepas J3 akhir.
