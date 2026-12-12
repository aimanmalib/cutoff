#!/usr/bin/env bash
# P0 §7 (docs/P0.md): can an ordinary account create the sample Jira project «CUT» through REST (PRD §5.7)?
# Idempotent: an existing CUT is reported, never changed. Credentials come from the calling shell only:
#   set -a; . ~/ops/codegeist/atlassian.env; set +a; bash scripts/p0-projek-cut.sh one-atlas-asus.atlassian.net
set -euo pipefail
site="${1:?usage: p0-projek-cut.sh <site>.atlassian.net}"
: "${ATLASSIAN_EMAIL:?load atlassian.env}" "${ATLASSIAN_API_TOKEN:?load atlassian.env}"
base="https://$site/rest/api/3"
auth=(-sS -u "$ATLASSIAN_EMAIL:$ATLASSIAN_API_TOKEN" -H 'Accept: application/json')
key="$(node -p "require('./config/sample.json').project.key")"
name="$(node -p "require('./config/sample.json').project.name")"

code="$(curl "${auth[@]}" -o /dev/null -w '%{http_code}' "$base/project/$key")"
if [ "$code" = 200 ]; then echo "project $key already exists on $site (HTTP 200) — left as is"; exit 0; fi
perms="$(curl "${auth[@]}" "$base/mypermissions?permissions=ADMINISTER,CREATE_PROJECT" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const p=JSON.parse(s).permissions;console.log(Object.entries(p).map(([k,v])=>k+"="+v.havePermission).join(" "))})')"
echo "GET project/$key → $code · permissions: $perms"
lead="$(curl "${auth[@]}" "$base/myself" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).accountId))')"
body="$(KEY="$key" NAME="$name" LEAD="$lead" node -e 'console.log(JSON.stringify({key:process.env.KEY,name:process.env.NAME,leadAccountId:process.env.LEAD,projectTypeKey:"business",projectTemplateKey:"com.atlassian.jira-core-project-templates:jira-core-simplified-task-tracking",assigneeType:"UNASSIGNED"}))')"
t0=$(date +%s%N)
resp="$(curl "${auth[@]}" -X POST -H 'Content-Type: application/json' -d "$body" -w '\n%{http_code}' "$base/project")"
ms=$(( ($(date +%s%N) - t0) / 1000000 ))
echo "POST project → HTTP ${resp##*$'\n'} in ${ms} ms: $(printf '%s' "${resp%$'\n'*}" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);console.log(JSON.stringify({key:j.key,id:j.id,errors:j.errors,errorMessages:j.errorMessages}))})')"
