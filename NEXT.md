# NEXT — Cutoff

## MULA DI SINI
- **Potongan seterusnya: C3** (P0 8–9 + gerbang fasa 1, PELAN baris C3): petikan Art. 2(28), Annex II, «GeoJSON file description» dari
  sumber rasmi melalui pintu ambil rumah (EUR-Lex HTTP 202 terus → Bright Data / Exa) → `docs/SOURCES.md`; lesen JRC GFC2020 v4 →
  `docs/DATA-SOURCES.md`; `docs/REKA.md`; `video/SKRIP.md` + ringkasan 3 ayat; RT-P5 (`entri.json url` melalui `entri.py`, `SYARAT.md`).
- Langkah pertama: `date -u`; `python3 ~/kit-pemenang/alat/cari.py giliran 2026-codegeist-2026 --fasa bina`.
- Keputusan C2 untuk kod seterusnya: storan Forge SQL (D18, `src/storage/schema.ts` — tambah migrasi di hujung sahaja); kepingan
  ≤ `transport.chunkMaxBytes` (D19); penyambung = `datasource.onConnectionChange` tanpa borang (D20); Load sample guna semula `CUT` (D21).
- Alat: `bash scripts/forge-deploy.sh development [--approve MAJOR_VERSION_RULE]` (tree bersih), `scripts/forge-undur.sh development`,
  `node scripts/p0-lint-rovo-graph.mjs`, `bash scripts/p0-projek-cut.sh <tapak>`. Webtrigger dev (URL di `~/.config/cutoff/`, luar repo):
  `cutoff-p0-probe`, `cutoff-p0-sql`, `cutoff-p0-payload` — SEMUA dibuang dari manifest sebelum J2 (`forge-deploy.sh production` menolak `cutoff-p0-`).

## Jurang dibawa
- **C1 = ◐, bukan ✅**: resolver + panel belum terbukti dalam Jira. Ditutup bila PNG wakil `k-5e83f4be` wujud
  (`~/hackathon/entri/2026-codegeist-2026/bukti/cutoff-panel-c1.png`, had Isn 14 Dis 12:00 MYT):
  `forge logs -e development -s 1d | grep resolver.hello` → `docs/bukti/c1/forge-logs.txt` + `docs/P0.md` §2 → tanda ✅ C1 dalam PELAN.
- Had invoke front-end 500 KB = dokumen, belum diukur dalam pelayar; kepingan 400 000 bait diuji hidup pada C6/C10.
- Laluan `asUser` cipta projek dari dalam app (skop `manage:jira-configuration`) diuji hidup pada C9/C10.
- `entri.py trek-projek … ~/cutoff` MENOLAK sehingga `entri.py status … masuk --repo ~/cutoff` (C10); tiga trek Cutoff didaftar pada C10.
- Gerbang penuh `site/` (npm ci + build + e2e kit) hanya di Depot (`gerbang-depot.sh`).
