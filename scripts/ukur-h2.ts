// H2 read-back (PELAN J2h 3): reads the sample project on a REAL Jira site over REST (GET/search only, nothing written) and
// compares every shipment work item with what «Load sample» writes (src/sample-text.ts over data/sample.json) and with the
// table in docs/JUDGES.md (plots per shipment). Exit 0 = the site shows exactly the documented sample.
//   set -a; . ~/ops/codegeist/atlassian.env; set +a
//   npx esbuild scripts/ukur-h2.ts --bundle --platform=node --format=esm --outfile=/tmp/ukur-h2.mjs && node /tmp/ukur-h2.mjs <site>.atlassian.net [docs/JUDGES.md]
import { readFileSync } from 'node:fs';
import sampleConfig from '../config/sample.json' with { type: 'json' };
import data from '../data/sample.json' with { type: 'json' };
import { adf } from '../src/jira.js';
import type { SampleData } from '../src/sample/types.js';
import { sampleIssueText } from '../src/sample-text.js';
import { judgesPlots, plotsInText, type Issue } from './ukur-h2-banding.js';

const [site, judgesPath = 'docs/JUDGES.md'] = process.argv.slice(2);
const { ATLASSIAN_EMAIL: email, ATLASSIAN_API_TOKEN: token } = process.env;
if (!site || !email || !token) throw new Error('usage: ukur-h2 <site>.atlassian.net [JUDGES.md], with atlassian.env loaded');
const auth = `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;
const get = async (path: string, body?: unknown) => {
  const res = await fetch(`https://${site}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: auth },
    body: body ? JSON.stringify(body) : undefined,
  });
  console.log(`  ${body ? 'POST(search)' : 'GET'} ${path} → ${res.status}`);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
};

const sample = data as unknown as SampleData;
const { key, name } = sampleConfig.project;
const problems: string[] = [];
const project = (await get(`/rest/api/3/project/${key}`)) as { name: string };
if (project.name !== name) problems.push(`project name «${project.name}» ≠ «${name}»`);

const found = (await get('/rest/api/3/search/jql', {
  jql: `project = ${key} ORDER BY key ASC`, maxResults: 100, fields: ['summary', 'issuetype', 'description', 'parent', 'status'],
})) as { issues: Issue[] };
const tasks = found.issues.filter((i) => !i.fields.issuetype.subtask);
const subtasks = found.issues.filter((i) => i.fields.issuetype.subtask);
const table = judgesPlots(readFileSync(judgesPath, 'utf8'));

if (tasks.length !== sample.shipments.length) problems.push(`${tasks.length} shipment work items, sample has ${sample.shipments.length}`);
for (const sh of sample.shipments) {
  const want = sampleIssueText(sh, sample, 'en');
  const issue = tasks.find((i) => i.fields.summary === want.summary);
  if (!issue) { problems.push(`no work item «${want.summary}»`); continue; }
  const same = JSON.stringify(issue.fields.description) === JSON.stringify(adf(want.lines));
  const plots = plotsInText(issue.fields.description);
  const documented = table.get(sh.ref);
  console.log(`${issue.key} ${sh.ref}: text ${same ? 'same as Load sample' : 'DIFFERENT'} · ${plots} plots (JUDGES ${documented ?? '?'}) · ${issue.fields.status.name}`);
  if (!same) problems.push(`${issue.key} description differs from Load sample`);
  if (plots !== documented) problems.push(`${issue.key} ${plots} plots ≠ JUDGES ${documented}`);
}
for (const s of subtasks) console.log(`${s.key} sub-task of ${s.fields.parent?.key ?? '?'}: ${s.fields.summary} (${s.fields.status.name})`);
console.log(problems.length ? `FAIL: ${problems.join('; ')}` : `PASS: ${key} on ${site} = the documented sample (${tasks.length} shipments, ${subtasks.length} sub-tasks)`);
if (problems.length) process.exitCode = 1;
