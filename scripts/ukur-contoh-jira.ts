// Runs Load sample → Remove sample → Load sample against a REAL Jira site with the app's own code (src/sample-api.ts over
// src/jira-sample.ts) and memory storage. REST with an API token stands in for asUser(): same account, same permissions.
// Refuses a site that already has the sample project, and deletes its own project for good at the end.
//   set -a; . ~/ops/codegeist/atlassian.env; set +a
//   npx esbuild scripts/ukur-contoh-jira.ts --bundle --platform=node --format=esm --outfile=/tmp/ukur.mjs && node /tmp/ukur.mjs <site>.atlassian.net
import rules from '../config/rules.json' with { type: 'json' };
import sampleConfig from '../config/sample.json' with { type: 'json' };
import data from '../data/sample.json' with { type: 'json' };
import type { RequestJira } from '../src/jira.js';
import { sampleJira } from '../src/jira-sample.js';
import { sampleLoad, sampleRemove, sampleState, type SampleDeps, type SampleView } from '../src/sample-api.js';
import type { SampleData } from '../src/sample/types.js';
import { sampleIssueText } from '../src/sample-text.js';
import { shipmentConfig } from '../src/shipment-config.js';
import { memoryShipmentStore } from '../src/storage/memory-store.js';

const site = process.argv[2];
const { ATLASSIAN_EMAIL: email, ATLASSIAN_API_TOKEN: token } = process.env;
if (!site || !email || !token) throw new Error('usage: ukur-contoh-jira <site>.atlassian.net, with atlassian.env loaded');
const auth = `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;
const request: RequestJira = async (path, init) => {
  const started = Date.now();
  const res = await fetch(`https://${site}${path}`, { ...init, headers: { Accept: 'application/json', ...init?.headers, Authorization: auth } });
  console.log(`  ${init?.method ?? 'GET'} ${path} → ${res.status} (${Date.now() - started} ms)`);
  return res;
};
const { accountId } = (await (await request('/rest/api/3/myself')).json()) as { accountId: string };
const jira = sampleJira(request, () => accountId);
const { key } = sampleConfig.project;
if (await jira.findProject(key)) throw new Error(`${key} already exists on ${site}: not touched`);

const deps: SampleDeps = {
  store: memoryShipmentStore(),
  data: data as unknown as SampleData,
  project: sampleConfig.project,
  config: shipmentConfig(),
  wmsUrl: rules.screening.wmsUrl,
  imagePrefix: rules.screening.wmsUrl,
  issueText: sampleIssueText,
  jira,
};
const caller = { accountId, moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en' };
const show = (step: string, v: unknown) => {
  const l = (v as SampleView).loaded;
  console.log(`${step}: ${l ? `${l.projectKey} created=${l.createdProject} ${l.shipments.map((s) => `${s.key}=${s.decision}`).join(' ')}` : JSON.stringify(v)}`);
  return l?.issues.map((i) => i.id).join() ?? '';
};
try {
  const first = show('load 1', await sampleLoad(null, caller, deps));
  console.log('remove 1:', JSON.stringify(await sampleRemove(null, caller, deps)));
  console.log('loaded after remove:', (await sampleState(null, caller, deps)).loaded);
  const second = show('load 2', await sampleLoad(null, caller, deps));
  console.log(first && first === second ? 'PASS: the same work items came back' : 'FAIL: different work items');
  if (first !== second) process.exitCode = 1;
  console.log('remove 2:', JSON.stringify(await sampleRemove(null, caller, deps)));
} finally {
  const back = await jira.restoreProject(key, sampleConfig.project.name);
  if (back) await request(`/rest/api/3/project/${key}?enableUndo=false`, { method: 'DELETE' });
}
