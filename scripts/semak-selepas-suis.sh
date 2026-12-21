#!/usr/bin/env bash
# semak-selepas-suis.sh — one check after site.publicAt has passed (W1h queues it with --selepas on the epoch).
# The site must now be public: every page answers 200 WITHOUT noindex (header or meta), the share card passes, rupa runs.
# Failure = one machine warning through ~/bin/notify.sh warn; rc 1.
# Pages = "/" + ALIVE_PATHS in site/deploy/site.env.example (the list the site deploy verifies), never a list kept here.
#   bash scripts/semak-selepas-suis.sh [https://cutoff.sasateguh.com]
#   bash scripts/semak-selepas-suis.sh --senarai     # print the pages it would check, no network
set -u
ROOT=$(cd "$(dirname "$0")/.." && pwd)
ENV_FILE="$ROOT/site/deploy/site.env.example"
alive=$(sed -n 's/^ALIVE_PATHS="\([^"]*\)"$/\1/p' "$ENV_FILE" 2>/dev/null)
[ -n "$alive" ] || { echo "GAGAL: ALIVE_PATHS tiada dalam $ENV_FILE" >&2; exit 2; }
pages="/ $alive"
if [ "${1:-}" = "--senarai" ]; then
  printf '%s\n' $pages
  exit 0
fi
case "${1:-}" in -*) echo "pilihan tidak dikenali: $1 (guna [URL] atau --senarai)" >&2; exit 2 ;; esac
BASE=${1:-https://cutoff.sasateguh.com}
BASE=${BASE%/}
UA='Mozilla/5.0 (cutoff-switch-check)'
fail=()

for p in $pages; do
  hdr=$(curl -s -m 20 -A "$UA" -D - -o /tmp/cutoff-suis-body.$$ -w '%{http_code}' "$BASE$p" 2>/dev/null)
  code=${hdr: -3}
  [ "$code" = 200 ] || fail+=("$p HTTP $code")
  printf '%s' "$hdr" | grep -qi '^x-robots-tag:.*noindex' && fail+=("$p header noindex")
  grep -qi 'name="robots"[^>]*noindex' /tmp/cutoff-suis-body.$$ && fail+=("$p meta noindex")
  rm -f /tmp/cutoff-suis-body.$$
done
curl -s -m 20 -A "$UA" "$BASE/robots.txt" | grep -qi '^Disallow: /$' && fail+=("robots.txt Disallow: /")
"$HOME/bin/meta-awam" "$BASE/" >/dev/null 2>&1 || fail+=("meta-awam rc != 0")
(cd "$HOME/hackathon" && python3 -E -m rupa banding --url "$BASE" cutoff-suis >/dev/null 2>&1) || fail+=("rupa banding rc != 0")

if [ ${#fail[@]} -eq 0 ]; then
  echo "LULUS $BASE awam selepas suis (halaman $pages: 200 tanpa noindex; meta-awam; rupa)"
  exit 0
fi
msg="Cutoff: laman belum awam selepas suis publicAt — ${fail[*]}. Kenapa: semakan selepas suis W1h. Dibuat: tiada; baiki site/kit.config.json atau proksi."
echo "GAGAL: ${fail[*]}"
"${NOTIFY_BIN:-$HOME/bin/notify.sh}" "$msg" warn >/dev/null 2>&1 || true
exit 1
