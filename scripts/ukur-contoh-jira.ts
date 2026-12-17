// Runs Load sample → Remove sample → Load sample against a REAL Jira site with the app's own code (src/sample-api.ts over
// src/jira-sample.ts) and memory storage. REST with an API token stands in for asUser(): same account, same permissions.
// Refuses a site that already has the sample project, and deletes its own project for good at the end.
//   set -a; . ~/ops/codegeist/atlassian.env; set +a
//   npx esbuild scripts/ukur-contoh-jira.ts --bundle --platform=node --format=esm --outfile=/tmp/ukur.mjs && node /tmp/ukur.mjs <site>.atlassian.net [--key=CUH]
// --key: a temporary project key (and name «<sample name> <key>») for a site that already holds the sample project (H5, PELAN J2h 3).
// --panel=<environment uuid>: Load sample also opens the Cutoff issue panel (PELAN H1f) for app.id of manifest.yml in that
//   environment, and the script reads the panel property back from every sample work item.
// --adopt: the site already holds the sample project but the app has no record of it (a fresh install, PELAN J2h 1). One Load
//   sample only, nothing removed; every Jira write is refused, so a pass means it took the work items that were there.
import rules from '../config/rules.json' with { type: 'json' };
import sampleConfig from '../config/sample.json' with { type: 'json' };
import data from '../data/sample.json' with { type: 'json' };
import type { RequestJira } from '../src/jira.js';
import { readFileSync } from 'node:fs';
import { panelProperty, sampleJira } from '../src/jira-sample.js';
import { sampleLoad, sampleRemove, sampleState, type SampleDeps, type SampleView } from '../src/sample-api.js';
import type { SampleData } from '../src/sample/types.js';
import { sampleIssueText } from '../src/sample-text.js';
import { shipmentConfig } from '../src/shipment-config.js';
import { memoryShipmentStore } from '../src/storage/memory-store.js';

const site = process.argv[2];
const opts = process.argv.slice(3);
const keyArg = opts.map((o) => /^--key=([A-Z][A-Z0-9]{1,9})$/.exec(o)?.[1]).find(Boolean);
const envArg = opts.map((o) => /^--panel=([0-9a-f-]{36})$/.exec(o)?.[1]).find(Boolean);
const adopt = opts.includes('--adopt');
if (adopt && (keyArg || envArg)) throw new Error('--adopt runs alone: it reads the sample project as it is');
if (opts.some((o) => o !== '--adopt' && !/^--key=([A-Z][A-Z0-9]{1,9})$/.test(o) && !/^--panel=([0-9a-f-]{36})$/.test(o))) throw new Error('options: --key=<2–10 capitals> --panel=<environment uuid> --adopt');
const appId = /ari:cloud:ecosystem::app\/([0-9a-f-]{36})/.exec(readFileSync('manifest.yml', 'utf8'))?.[1];
const panel = envArg && appId ? panelProperty(sampleConfig.panel, appId, envArg) : null;
const { ATLASSIAN_EMAIL: email, ATLASSIAN_API_TOKEN: token } = process.env;
if (!site || !email || !token) throw new Error('usage: ukur-contoh-jira <site>.atlassian.net, with atlassian.env loaded');
const auth = `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;
const request: RequestJira = async (path, init) => {
  const method = init?.method ?? 'GET';
  if (adopt && method !== 'GET' && path !== '/rest/api/3/issue/bulkfetch') throw new Error(`--adopt: Load sample tried to write (${method} ${path})`);
  const started = Date.now();
  const res = await fetch(`https://${site}${path}`, { ...init, headers: { Accept: 'application/json', ...init?.headers, Authorization: auth } });
  console.log(`  ${method} ${path} → ${res.status} (${Date.now() - started} ms)`);
  return res;
};
const { accountId } = (await (await request('/rest/api/3/myself')).json()) as { accountId: string };
const jira = sampleJira(request, () => accountId, sampleConfig.readRetry);
const project = keyArg ? { ...sampleConfig.project, key: keyArg, name: `${sampleConfig.project.name} ${keyArg}` } : sampleConfig.project;
const { key } = project;
if (!adopt && (await jira.findProject(key))) throw new Error(`${key} already exists on ${site}: not touched`);

const deps: SampleDeps = {
  store: memoryShipmentStore(),
  data: data as unknown as SampleData,
  project,
  config: shipmentConfig(),
  wmsUrl: rules.screening.wmsUrl,
  imagePrefix: rules.screening.wmsUrl,
  issueText: sampleIssueText,
  jira,
  panel: () => panel,
};
const caller = { accountId, moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en' };
const documented = data.shipments.map((s) => s.decision).join();
const fail = (why: string) => { console.log(`FAIL: ${why}`); process.exitCode = 1; };
const show = (step: string, v: unknown) => {
  const l = (v as SampleView).loaded;
  console.log(`${step}: ${l ? `${l.projectKey} created=${l.createdProject} ${l.shipments.map((s) => `${s.key}=${s.decision}`).join(' ')}` : JSON.stringify(v)}`);
  if (l?.shipments.map((s) => s.decision).join() !== documented) fail(`${step} decisions ≠ data/sample.json (${documented})`);
  return l?.issues.map((i) => i.id).join() ?? '';
};
if (adopt) {
  // Read before the Load, by key and not through the app's own matching: what a person sees in the project now.
  const there = await jira.readIssues(data.shipments.map((_, n) => `${key}-${n + 1}`));
  const taken = show('load over the existing project', await sampleLoad(null, caller, deps));
  if (there.length === data.shipments.length && taken === there.map((i) => i.id).join()) console.log(`PASS: ${there.map((i) => i.key).join(' ')} taken as they are, nothing written to Jira`);
  else fail(`work items ${taken} ≠ ${there.map((i) => i.id).join()}`);
  process.exit();
}
try {
  const first = show('load 1', await sampleLoad(null, caller, deps));
  if (panel) {
    for (const id of first.split(',')) {
      const res = await request(`/rest/api/3/issue/${id}/properties/${encodeURIComponent(panel.key)}`);
      const flag = await request(`/rest/api/3/issue/${id}/properties/${encodeURIComponent(panel.flagKey)}`);
      console.log(`panel ${id}: ${res.status} ${res.ok ? JSON.stringify(((await res.json()) as { value: unknown }).value) : ''} · flag ${flag.status}`);
      if (!res.ok || !flag.ok) fail(`panel property missing on ${id}`);
    }
  }
  console.log('remove 1:', JSON.stringify(await sampleRemove(null, caller, deps)));
  console.log('loaded after remove:', (await sampleState(null, caller, deps)).loaded);
  const second = show('load 2', await sampleLoad(null, caller, deps));
  if (first && first === second) console.log('PASS: the same work items came back');
  else fail('different work items');
  console.log('remove 2:', JSON.stringify(await sampleRemove(null, caller, deps)));
  if (await jira.findProject(key)) fail(`${key} still open after Remove sample`);
  else console.log(`PASS: ${key} gone after Remove sample (site as before)`);
} finally {
  const back = await jira.restoreProject(key, project.name);
  if (back) await request(`/rest/api/3/project/${key}?enableUndo=false`, { method: 'DELETE' });
}
