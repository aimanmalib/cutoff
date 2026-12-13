# Cutoff — nota agen (dalaman; dipindah keluar oleh J5 sebelum pintu awam, D12)

App Jira (Atlassian Forge) yang menyemak fail koordinat plot di sebalik penghantaran komoditi EUDR dan meletakkan keputusan
`Evidence complete` / `Needs review` / `Blocked` pada work item. Entri Codegeist 2026 (`2026-codegeist-2026`), projek utama.

## Baca dahulu
- `docs/PELAN-bina-entri-pertandingan-codegeist-2026-2.md` (blok ⭐ + jadual Kemajuan) — potongan seterusnya.
- `docs/PRD-codegeist-2026.md` = DILULUSKAN pemilik: jangan sunting, jangan ubah keputusan. Pindaan = `docs/PRD-codegeist-2026-pindaan-redteam.md` §7.
- `NEXT.md` (satu langkah) · `docs/02-DECISIONS.md` (keputusan) · `docs/P0.md` (ukuran; menindih andaian PRD bila PRD menyuruh ukur).

## Susun atur (D1)
- Akar = app Forge (`manifest.yml`, `src/` resolver, `static/{page,panel,admin}` Custom UI, `static/shared` panggilan resolver), pakej npm akar.
- `engine/` = TypeScript tulen, TIADA import Forge/DOM — dipakai app dan laman. Nilai dari `config/rules.json`, bukan kod.
- `locales/{en,ms}.json` = teks app (kunci sama; `node scripts/semak-i18n.mjs`).
- `site/` = laman demo `cutoff.sasateguh.com` (rangka kit-pemenang, Next) — pakej npm sendiri, README + DESIGN sendiri.
- `tests/` = vitest akar (`tests/**/*.test.ts`); import enjin dengan sambungan `.js` (nodenext).

## Arahan
- Node 22: `. ~/.nvm/nvm.sh; nvm use 22` (BUKAN `/usr/bin/node` v18). Forge CLI = `npx forge` (devDependency).
- Semakan pantas di hos: `GERBANG_TANPA_SITE=1 bash scripts/gerbang-ujian.sh`. Gerbang penuh (site build + e2e) = Depot:
  `~/bin/gerbang-depot.sh .depot/workflows/gerbang.yml -- bash scripts/gerbang-ujian.sh`. Jangan bina Next di hos.
- Kelayakan Forge: `set -a; . ~/ops/codegeist/forge.env; set +a` dalam shell larian SAHAJA; jangan cetak/salin.

## Perangkap
- Keaslian: tiada kod/nama/teks/aset dikongsi dengan Ratchet (`~/codegeist`), Linkproof, Sunclaim. Tulis sendiri walaupun serupa.
- Tiada perkataan «compliant»; tiada logo/bendera EU, JRC, Copernicus; egress hanya `ies-ows.jrc.ec.europa.eu`; tiada Forge LLM.
- Nama servis compose laman = `cutoff-web` (alias global rangkaian `coolify`).
- `entri.py status …` menjana semula `SYARAT.md` entri dari cache (boleh memadam salinan RT-P5 b) — semak `git diff` di ~/hackathon selepasnya (D44).
