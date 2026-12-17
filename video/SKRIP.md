# Cutoff judge video: how it is put together

173 s, 1080p, English voice and burned-in captions. No music. One scene has one voice line.

| What | File |
|---|---|
| Running order, seconds, captures wanted | `video/shots.json` → `video/SHOTS.md` |
| Voice text (`sari` = caption, `baca` = spoken) | `video/skrip.json` |
| When each line starts, end-card texts | `video/filem.json` |
| Pictures, headings, camera moves and clicks | `video/index.tmpl` (blocks `#camera` and `#clicks`) |
| Stand-in pictures (none left since 17 Dec 2026) | `video/drafts.json`; `node scripts/semak-syot.mjs --final` must exit 0 before the video is published |

`tests/pakej/filem.test.ts` keeps the four files in step.

## Replace the stand-ins

1. `node scripts/semak-syot.mjs <folder>` exits 0, then copy the sixteen PNGs over `video/assets/`.
2. In `video/index.tmpl`, tune `#camera` and `#clicks` to where things sit in the captures in Jira.
3. Say only what the captures show. The preview counts 29 % forest for the example plot and Jira 30 %: the voice says
   «almost a third».
4. `pakej video suara`, `pakej video bina --semak-sahaja`, `bash video/render.sh`, `python3 video/sari-kata.py`.

## Wording rules

- Every claim is in `docs/JUDGES.md`, `docs/SOURCES.md`, `docs/CONNECTOR.md` or `docs/TEST-RESULTS.md`.
- Follow-up sub-tasks list the plots and who acts. They do not carry the fix: do not say so.
- No logos or emblems of the EU, the Commission, JRC or Copernicus, no commodity brands, no claim of compliance.
