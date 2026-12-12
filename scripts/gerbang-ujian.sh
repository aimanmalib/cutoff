#!/usr/bin/env bash
# Full gate for Cutoff (run by Depot CI through .depot/workflows/gerbang.yml, or by hand on a machine with spare CPU).
#   root : npm ci · tsc --noEmit · vitest · locale check · forge lint (once manifest.yml exists)
#   site/: npm ci · unit tests · next build · Playwright e2e on WebKit (iPhone 13) and Chromium (1440)
# GERBANG_TANPA_SITE=1 skips the site half (fast local check of the engine and app only).
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n== %s\n' "$*"; }

# Root dependencies: reuse an install that already matches the lockfile (the Depot workflow runs `npm ci` first).
if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  step "root: npm ci"; npm ci --no-audit --no-fund
fi
step "root: typecheck"; npx tsc --noEmit
step "root: unit tests"; npx vitest run --reporter=dot
step "root: locale files"; node scripts/semak-i18n.mjs
if [ -f manifest.yml ]; then
  step "root: forge lint"; npx forge lint
fi

if [ "${GERBANG_TANPA_SITE:-0}" = "1" ]; then
  step "site: skipped (GERBANG_TANPA_SITE=1)"; exit 0
fi
cd site
step "site: npm ci"; npm ci --no-audit --no-fund
step "site: unit tests"; npm test
step "site: build"; npm run build
step "site: browsers"; npx playwright install --with-deps webkit chromium
step "site: e2e"; npm run e2e
printf '\ngerbang ok\n'
