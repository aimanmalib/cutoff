#!/usr/bin/env bash
# Full gate for Cutoff (run by Depot CI through .depot/workflows/gerbang.yml, or by hand on a machine with spare CPU).
#   root : npm ci · tsc --noEmit (app + static) · vitest · locale check · bundle + offline manifest check · forge lint (with credentials)
#          · Playwright e2e of the Cutoff page preview (WebKit iPhone 13, Chromium 1440)
#   site/: npm ci · unit tests · next build · Playwright e2e on WebKit (iPhone 13) and Chromium (1440)
# GERBANG_TANPA_SITE=1 skips the site half (fast local check of the engine and app only).
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n== %s\n' "$*"; }

# Root dependencies: reuse an install that already matches the lockfile (the Depot workflow runs `npm ci` first).
if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  step "root: npm ci"; npm ci --no-audit --no-fund
fi
step "root: typecheck"
# Two commands, not `a && b`: set -e ignores a failure on the left of &&, which hid a type error until C4.
npx tsc --noEmit
npx tsc --noEmit -p static
step "root: unit tests"; npx vitest run --reporter=dot
step "root: locale files"; node scripts/semak-i18n.mjs
if [ -f manifest.yml ]; then
  step "root: bundle app"; node scripts/bina.mjs
  step "root: manifest (offline)"; node scripts/semak-manifest.mjs
  # `forge lint` needs an Atlassian login once manifest.yml has app.id; CI has none, the host runs it with credentials loaded.
  if [ -n "${FORGE_API_TOKEN:-}" ]; then step "root: forge lint"; forge_node="$(node scripts/node-forge.mjs .)"; PATH="$forge_node:$PATH" npx forge lint; fi
fi

if [ "${GERBANG_TANPA_SITE:-0}" = "1" ]; then
  step "page e2e + site: skipped (GERBANG_TANPA_SITE=1)"; exit 0
fi
# Cutoff page in the preview (scripts/pratonton.mjs): WebKit iPhone 13 + Chromium 1440, same browsers as the site.
step "root: browsers"; npx playwright install --with-deps webkit chromium
step "root: page e2e"; npm run e2e

cd site
step "site: npm ci"; npm ci --no-audit --no-fund
step "site: unit tests"; npm test
step "site: build"; npm run build
step "site: browsers"; npx playwright install --with-deps webkit chromium
step "site: e2e"; npm run e2e
printf '\ngerbang ok\n'
