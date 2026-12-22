#!/usr/bin/env bash
# Roll one Forge environment back to the commit deployed before the current one (tag forge-<env>-sebelum),
# built from a throwaway worktree so the working copy is untouched.
#   bash scripts/forge-undur.sh development
# Load credentials in the calling shell first: set -a; . ~/ops/codegeist/forge.env; set +a
set -euo pipefail
cd "$(dirname "$0")/.."
env_name="${1:?usage: forge-undur.sh <development|staging|production>}"
case "$env_name" in development|staging|production) ;; *) echo "unknown environment: $env_name" >&2; exit 2 ;; esac
: "${FORGE_EMAIL:?load ~/ops/codegeist/forge.env first}" "${FORGE_API_TOKEN:?load ~/ops/codegeist/forge.env first}"

target="$(git rev-parse -q --verify "refs/tags/forge-$env_name-sebelum^{commit}")" \
  || { echo "no forge-$env_name-sebelum tag: nothing earlier was deployed from this repo" >&2; exit 2; }
current="$(git rev-parse -q --verify "refs/tags/forge-$env_name-kini^{commit}" || true)"

work="$(mktemp -d "${TMPDIR:-/tmp}/cutoff-undur.XXXXXX")"
cleanup() { git worktree remove --force "$work" >/dev/null 2>&1 || rm -rf "$work"; }
trap cleanup EXIT
root="$PWD"
git worktree add --detach "$work" "$target" >/dev/null
(
  cd "$work"
  npm ci --no-audit --no-fund >/dev/null
  node scripts/bina.mjs
  forge_node="$(node "$root/scripts/node-forge.mjs" "$work")" # the CLI refuses a node outside its engines range
  PATH="$forge_node:$PATH" npx forge deploy -e "$env_name" --non-interactive
)
git tag -f "forge-$env_name-kini" "$target" >/dev/null
[ -n "$current" ] && git tag -f "forge-$env_name-sebelum" "$current" >/dev/null
echo "rolled $env_name back to $target"
