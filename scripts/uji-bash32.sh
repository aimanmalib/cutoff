#!/usr/bin/env bash
# Runs scripts/gerbang-ujian.sh (the gate the README tells readers to run) with npm, npx and node replaced by stubs, so only the
# shell itself is exercised: control flow, `set -euo pipefail`, quoting. macOS ships bash 3.2, which dies on things bash 5
# accepts (an empty array under `set -u`, `${x,,}`, `declare -A`, `mapfile`). CI runs this inside the `bash:3.2` image
# (.github/workflows/bash32.yml) with BASH32_WAJIB=1; tests/bash32.test.ts runs it with the host bash.
#   bash scripts/uji-bash32.sh
set -eu
cd "$(dirname "$0")/.."

if [ "${BASH32_WAJIB:-0}" = "1" ] && [ "${BASH_VERSINFO[0]}.${BASH_VERSINFO[1]}" != "3.2" ]; then
  echo "uji-bash32: expected bash 3.2, got $BASH_VERSION" >&2; exit 1
fi

kerja=$(mktemp -d)
trap 'rm -rf "$kerja"' EXIT
for alat in npm npx node; do
  printf '#!/bin/sh\necho "%s $*" >> "%s/log"\n' "$alat" "$kerja" > "$kerja/$alat"
  chmod +x "$kerja/$alat"
done

# One run per mode; the log of stubbed calls must match the steps the gate promises, in order.
jalan() {
  : > "$kerja/log"
  env -u FORGE_API_TOKEN PATH="$kerja:$PATH" GERBANG_TANPA_SITE="$1" bash scripts/gerbang-ujian.sh > "$kerja/out" 2>&1 || {
    echo "uji-bash32: gate script failed (GERBANG_TANPA_SITE=$1) under bash $BASH_VERSION" >&2; cat "$kerja/out" >&2; exit 1
  }
  # npm ci only runs when node_modules is missing or older than the lockfile: drop it so both cases compare the same.
  grep -v '^npm ci ' "$kerja/log" | sed 's/ *$//' > "$kerja/dapat"
  printf '%s\n' "$2" > "$kerja/jangka"
  if ! diff -u "$kerja/jangka" "$kerja/dapat" >&2; then
    echo "uji-bash32: unexpected command order (GERBANG_TANPA_SITE=$1)" >&2; exit 1
  fi
  grep -q "$3" "$kerja/out" || { echo "uji-bash32: missing «$3» (GERBANG_TANPA_SITE=$1)" >&2; exit 1; }
}

akar='npx tsc --noEmit
npx tsc --noEmit -p static
npx vitest run --reporter=dot
node scripts/semak-i18n.mjs
node scripts/bina.mjs
node scripts/semak-manifest.mjs'

jalan 1 "$akar" 'skipped (GERBANG_TANPA_SITE=1)'
jalan 0 "$akar
npx playwright install --with-deps webkit chromium
npm run e2e
npm test
npm run build
npx playwright install --with-deps webkit chromium
npm run e2e" 'gerbang ok'
echo "uji-bash32 ok (bash $BASH_VERSION)"
