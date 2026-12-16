#!/usr/bin/env bash
# Cutoff judge video: render video/index.html away from the shared host (`berat`), then loudness + video/JANA.json on the
# host inside a memory cap. Run after `pakej video suara` and `pakej video bina --semak-sahaja`:
#   bash video/render.sh            (HF_VERSI overrides the Hyperframes version pinned by the judge-package engine)
# `--arahan video` below: the engine's `rakam` option of that name hides its sub-command (engine bug, seen 16 Dec 2026).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(dirname "$here")"
hf="${HF_VERSI:-0.9.52}"
bahan="$(mktemp -d)"
trap 'rm -rf "$bahan"' EXIT
mkdir -p "$bahan/work/suara"
cp "$here/index.html" "$here/hyperframes.json" "$bahan/"
cp -r "$here/assets" "$bahan/"
cp "$here"/work/suara/*.mp3 "$bahan/work/suara/"
cat > "$bahan/jalan.sh" <<IN
set -e
if ! command -v ffmpeg >/dev/null; then
  # the pool image has no root and no ffmpeg: fetch a static build; python's lzma unpacks it (no xz in the image)
  mkdir -p bin && curl -fsSL -o ff.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz
  python3 - <<'PY'
import tarfile
with tarfile.open("ff.tar.xz") as t:
    for m in t.getmembers():
        base = m.name.rsplit("/", 1)[-1]
        if base in ("ffmpeg", "ffprobe") and m.isfile():
            m.name = base
            t.extract(m, "bin")
PY
  chmod +x bin/ffmpeg bin/ffprobe
  export PATH="\$PWD/bin:\$PATH"
fi
export HYPERFRAMES_FFMPEG_PATH="\$(command -v ffmpeg)" HYPERFRAMES_FFPROBE_PATH="\$(command -v ffprobe)" HYPERFRAMES_NO_TELEMETRY=1
npx --yes hyperframes@$hf render --output "\$KELUAR/mentah.mp4" --crf 18 > "\$KELUAR/render.log" 2>&1 || { tail -30 "\$KELUAR/render.log"; exit 1; }
tail -3 "\$KELUAR/render.log"
IN
hasil="$HOME/kolam-hasil/cutoff-video-$(date -u +%Y%m%d-%H%M%S)"
berat --resepi playwright --rangkaian --jam 1 --dari "$bahan" --ke "$hasil" -- 'bash jalan.sh'
test -s "$hasil/mentah.mp4"
berat --hanya hos --mem-gb 3 --cpu 2 -- "python3 -P -E $HOME/hackathon/pakej video akhir $repo --arahan video --masuk $hasil/mentah.mp4 && python3 -P -E $HOME/hackathon/pakej video ukur $repo --arahan video"
echo "raw render: $hasil/mentah.mp4"
