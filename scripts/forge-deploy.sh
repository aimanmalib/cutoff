#!/usr/bin/env bash
# Deploy the committed HEAD of Cutoff to one Forge environment and remember what was live before it.
#   bash scripts/forge-deploy.sh development [extra forge deploy args, e.g. --approve MAJOR_VERSION_RULE]
# Load credentials in the calling shell first: set -a; . ~/ops/codegeist/forge.env; set +a
# Tags (local): forge-<env>-kini = commit now deployed · forge-<env>-sebelum = the one before it (scripts/forge-undur.sh).
set -euo pipefail
cd "$(dirname "$0")/.."
env_name="${1:?usage: forge-deploy.sh <development|staging|production> [forge deploy args]}"
shift
case "$env_name" in development|staging|production) ;; *) echo "unknown environment: $env_name" >&2; exit 2 ;; esac

if [ "$env_name" = production ]; then
  [ "${CUTOFF_J2:-0}" = 1 ] || { echo "production deploys only from J2 (set CUTOFF_J2=1 there)" >&2; exit 2; }
  if grep -q 'cutoff-p0-' manifest.yml; then echo "manifest still carries a development-only P0 webtrigger" >&2; exit 2; fi
fi
: "${FORGE_EMAIL:?load ~/ops/codegeist/forge.env first}" "${FORGE_API_TOKEN:?load ~/ops/codegeist/forge.env first}"
if [ -n "$(git status --porcelain)" ]; then echo "working tree not clean: commit first so the deploy maps to one commit" >&2; exit 2; fi

head_sha="$(git rev-parse HEAD)"
forge_node="$(node scripts/node-forge.mjs .)" # the CLI refuses a node outside its engines range
node scripts/bina.mjs
PATH="$forge_node:$PATH" npx forge deploy -e "$env_name" --non-interactive "$@"

if prev="$(git rev-parse -q --verify "refs/tags/forge-$env_name-kini^{commit}")" && [ "$prev" != "$head_sha" ]; then
  git tag -f "forge-$env_name-sebelum" "$prev" >/dev/null
fi
git tag -f "forge-$env_name-kini" "$head_sha" >/dev/null
echo "deployed $head_sha to $env_name"
