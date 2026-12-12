# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: C4** (PELAN baris C4): enjin geometri G1–G13 dalam `engine/` (TS tulen), satu modul setiap semakan dengan ID,
  keputusan, sebab, cadangan pembaikan; petikan dibaca dari `config/sources.json` (JANGAN salin petikan ke kod). Ikut D23: lubang =
  G4 gagal; MultiPoint diterima; G5 dari sifat `Area` titik (> 4 ha bukan lembu / < 0.0001 = Disekat, tiada = 4 ha); gelang disemak
  selepas potong 6 perpuluhan. G13 = Art. 9(1)(d) (D22). Sempadan Natural Earth 1:50m dipermudah di `data/` + `THIRD_PARTY.md` akar.
  Fail emas setiap kegagalan §5.3 (`tests/emas/`); `docs/CHECKS.md` dijana dari config; ≥ 60 ujian unit.
- Langkah pertama: `date -u`; `python3 ~/kit-pemenang/alat/cari.py giliran 2026-codegeist-2026 --fasa bina`.
- Rujukan C3: `docs/SOURCES.md` (semakan → petikan), `docs/DATA-SOURCES.md` (lesen JRC EUPL 1.2 + atribusi), `docs/REKA.md` (rupa,
  baca sebelum UI), `video/SKRIP.md`. Keputusan C2: Forge SQL (D18), kepingan ≤ `transport.chunkMaxBytes` (D19), penyambung tanpa
  borang (D20), `CUT` (D21).
- Alat: `bash scripts/forge-deploy.sh development [--approve MAJOR_VERSION_RULE]` (tree bersih), `scripts/forge-undur.sh development`.
  Webtrigger dev `cutoff-p0-*` SEMUA dibuang dari manifest sebelum J2.

## Jurang dibawa
- **C1 = ◐, bukan ✅**: resolver + panel belum terbukti dalam Jira. Ditutup bila PNG wakil `k-5e83f4be` wujud
  (`~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-panel-c1.png`, had Isn 14 Dis 12:00 MYT):
  `forge logs -e development -s 1d | grep resolver.hello` → `docs/bukti/c1/forge-logs.txt` + `docs/P0.md` §2 → tanda ✅ C1 dalam PELAN.
- Had invoke front-end 500 KB = dokumen, belum diukur dalam pelayar; kepingan 400 000 bait diuji hidup pada C6/C10.
- Laluan `asUser` cipta projek dari dalam app (skop `manage:jira-configuration`) diuji hidup pada C9/C10.
- `entri.py trek-projek … ~/cutoff` MENOLAK sehingga `entri.py status … masuk --repo ~/cutoff` (C10); tiga trek Cutoff didaftar pada C10.
- Gerbang penuh `site/` (npm ci + build + e2e kit) hanya di Depot (`gerbang-depot.sh`).
