// Forge entry points. Bundled by scripts/bina.mjs into dist/index.cjs (manifest: app.package.bundler manual@2026).
import { asApp, asUser, assumeTrustedRoute, fetch, getAppContext, route } from '@forge/api';
import { graph as teamworkGraph } from '@forge/teamwork-graph';
import resolverPackage from '@forge/resolver';
import { cjsDefault } from './cjs-default.js';
import rules from '../config/rules.json' with { type: 'json' };
import probeInput from '../config/p0-probe.json' with { type: 'json' };
import p0ScreenConfig from '../config/p0-screen.json' with { type: 'json' };
import sources from '../config/sources.json' with { type: 'json' };
import { probe, type FetchLike } from './screening/probe.js';
import { parseScreeningRules } from './screening/rules.js';
import { p0Screen as runP0Screen, readQuery, type P0ScreenConfig } from './screening/p0-screen.js';
import { sqlScreeningCache } from './storage/screening-cache.js';
import { screenOne, type PageDeps } from './page-api.js';
import { migrationRunner, sql } from '@forge/sql';
import { migrate, schemaGuard, type RunnerLike } from './storage/migrate.js';
import { sqlProbe, type SqlLike } from './storage/probe.js';
import { MIGRATIONS } from './storage/schema.js';
import { sqlShipmentStore } from './storage/shipment-store.js';
import { taskText } from './follow-up-text.js';
import { createSubtasks, displayNames, isSubtask, type RequestJira } from './jira.js';
import * as shipment from './shipment-api.js';
import { shipmentConfig } from './shipment-config.js';
import sampleConfig from '../config/sample.json' with { type: 'json' };
import sampleData from '../data/sample.json' with { type: 'json' };
import { SAMPLE_FUNCTIONS, type SampleDeps } from './sample-api.js';
import type { SampleData } from './sample/types.js';
import { sampleJira } from './jira-sample.js';
import { liveScreen, sampleIssueText } from './sample-text.js';
import { appPageUrl, type GraphConfig, type GraphStrings } from './graph/document.js';
import { graphNotifier, onConnectionChange, type GraphClient, type GraphDeps } from './graph/sync.js';
import { stringsFor } from './follow-up-text.js';
import { defaultEngine } from '../engine/bundled.js';
import { runAction, type RovoConfig, type RovoDeps } from './rovo/answers.js';
import { rovoCall } from './rovo/call.js';
import { rovoJira } from './rovo/jira.js';
import { checkTransition, type GateReply, type WorkflowConfig } from './workflow/gate.js';

const screening = parseScreeningRules(rules.screening);
const ensureSchema = schemaGuard(migrationRunner as unknown as RunnerLike, MIGRATIONS);

const Resolver = cjsDefault<typeof resolverPackage.default>(resolverPackage);
const resolverApp = new Resolver();
resolverApp.define('hello', ({ context }) => {
  const reply = { app: 'cutoff', node: process.version, at: new Date().toISOString() };
  console.log(JSON.stringify({ event: 'resolver.hello', moduleKey: context?.moduleKey ?? null, ...reply }));
  return reply;
});
// Shipment panel, admin page and «Save plot set» (PELAN C7): pure functions in src/shipment-api.ts over Forge SQL.
const store = sqlShipmentStore(sql as unknown as SqlLike);
const asUserRequest: RequestJira = async (path, init) => asUser().requestJira(assumeTrustedRoute(path), init);
// Teamwork Graph connector cutoff-evidence (PELAN C12, docs/CONNECTOR.md): one document per plot set, sent after a set changes.
const graphConfig = rules.graph as GraphConfig;
const pageUrl = async (): Promise<string | null> => {
  const res = await asApp().requestJira(route`/rest/api/3/serverInfo`);
  if (!res.ok) return null;
  const { baseUrl } = (await res.json()) as { baseUrl?: string };
  const app = getAppContext();
  return baseUrl ? appPageUrl(baseUrl, app.appAri.appId, app.environmentAri.environmentId) : null;
};
const graphDeps = (): GraphDeps => ({
  store,
  shipment: shipmentConfig(),
  config: graphConfig,
  strings: stringsFor(graphConfig.locale).graph as GraphStrings,
  client: teamworkGraph as unknown as GraphClient,
  pageUrl,
});
const graph = graphNotifier(graphDeps, (event, detail) => console.log(JSON.stringify({ event, detail })));
export async function graphConnection(event: unknown): Promise<{ success: boolean }> {
  await ensureSchema();
  const e = event && typeof event === 'object' && 'payload' in event ? (event as { payload: unknown }).payload : event;
  const r = await onConnectionChange(e, graphDeps());
  console.log(JSON.stringify({ event: 'graph.connection', ...r }));
  return { success: true };
}

const shipmentDeps = (): shipment.ShipmentDeps => ({
  graph,
  store,
  config: shipmentConfig(),
  taskText,
  createSubtasks: (issueKey, tasks) => createSubtasks(asUserRequest, issueKey, tasks),
  people: (ids) => displayNames(asUserRequest, ids),
  ready: ensureSchema,
});

interface ForgeContext {
  accountId?: string;
  moduleKey?: string;
  locale?: string;
  extension?: { issue?: { id?: string | number; key?: string } };
}
const callerOf = (context: unknown): shipment.Caller => {
  const c = (context ?? {}) as ForgeContext;
  const issue = c.extension?.issue;
  return {
    accountId: c.accountId ?? null,
    moduleKey: c.moduleKey ?? null,
    issueId: issue?.id === undefined ? null : String(issue.id),
    issueKey: issue?.key ?? null,
    locale: c.locale ?? null,
  };
};

for (const [key, fn] of Object.entries(shipment.SHIPMENT_FUNCTIONS)) {
  const handler = shipment.answer(fn);
  resolverApp.define(key, async ({ payload, context }) => {
    const reply = await handler(payload, callerOf(context), shipmentDeps());
    const error = reply && typeof reply === 'object' && 'error' in reply ? (reply as { error: string }).error : null;
    console.log(JSON.stringify({ event: 'shipment.call', key, error }));
    return reply;
  });
}

// «Load sample» / «Remove sample» / «Re-run live» on the Cutoff page (PELAN C9): data/sample.json, Jira calls as the user.
const sampleDeps = (caller: shipment.Caller): SampleDeps => ({
  store,
  data: sampleData as unknown as SampleData,
  project: sampleConfig.project,
  config: shipmentConfig(),
  wmsUrl: rules.screening.wmsUrl,
  imagePrefix: rules.screening.wmsUrl,
  issueText: sampleIssueText,
  jira: sampleJira(asUserRequest, () => caller.accountId),
  screen: liveScreen(() => pageDeps()),
  ready: ensureSchema,
  graph,
});
for (const [key, fn] of Object.entries(SAMPLE_FUNCTIONS)) {
  const handler = shipment.answer(fn);
  resolverApp.define(key, async ({ payload, context }) => {
    const caller = callerOf(context);
    const started = Date.now();
    const reply = await handler(payload, caller, sampleDeps(caller));
    const error = reply && typeof reply === 'object' && 'error' in reply ? (reply as { error: string }).error : null;
    console.log(JSON.stringify({ event: 'sample.call', key, error, ms: Date.now() - started }));
    return reply;
  });
}

// Cutoff page: one plot per invoke, inside screening.invokeBudgetMs (D34); results cached in Forge SQL by fingerprint.
// The admin page may override the layer and the forest threshold (rules.admin); the cache key includes the layer.
const pageDeps = async (): Promise<PageDeps> => {
  await ensureSchema();
  const settings = shipment.settingsOf(await store.getSettings(), shipmentDeps().config);
  return {
    rules: { ...screening, layer: settings.layer, evidenceSharePct: settings.evidenceSharePct },
    point: { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty },
    metresPerDegree: rules.geometry.metresPerDegree,
    notice: sources.screening.notice,
    maxRequestBytes: rules.transport.frontEndInvokeMaxBytes,
    fetch: fetch as unknown as FetchLike,
    cache: sqlScreeningCache(sql as unknown as SqlLike),
    ready: ensureSchema,
  };
};
resolverApp.define('screen', async ({ payload }) => {
  const reply = await screenOne(payload, await pageDeps());
  const r = reply.result;
  console.log(
    JSON.stringify({ event: 'page.screen', index: reply.index, status: r?.status ?? null, cached: r?.cached ?? null, ms: r?.elapsedMs ?? null, error: reply.error ?? r?.error ?? null }),
  );
  return reply;
});
export const resolver = resolverApp.getDefinitions();

// Rovo agent «Cutoff» (PELAN C11, PRD §5.6): one Forge function per action (manifest `action`), answers in src/rovo/answers.ts.
const rovoConfig = rules.rovo as RovoConfig;
const rovoDeps = (): RovoDeps => ({
  shipment: shipmentDeps(),
  jira: rovoJira(asUserRequest),
  config: rovoConfig,
  strings: stringsFor(rovoConfig.locale),
  engine: defaultEngine,
  notice: sources.screening.notice,
});
const rovoAction = (key: string) => async (payload: unknown, context: unknown) => {
  const reply = await runAction(key, rovoCall(payload, context), rovoDeps(), [stringsFor('en'), stringsFor('ms')]);
  const error = reply && typeof reply === 'object' && 'error' in reply ? (reply as { error: string }).error : null;
  console.log(JSON.stringify({ event: 'rovo.action', key, error }));
  return reply;
};
export const rovoListShipments = rovoAction('list-shipments-by-verdict');
export const rovoExplainShipment = rovoAction('explain-shipment');
export const rovoSupplierGaps = rovoAction('supplier-gaps');
export const rovoCheckGeojson = rovoAction('check-geojson');
export const rovoFollowUpTasks = rovoAction('create-follow-up-tasks');

// Workflow rules (PELAN R1, PRD §4.3 b): Jira calls one of these before it moves a work item through a transition an admin guarded.
const workflowConfig = rules.workflow as WorkflowConfig;
const asAppRequest: RequestJira = async (path, init) => asApp().requestJira(assumeTrustedRoute(path), init);
const workflowRule = (gate: string) => async (args: unknown): Promise<GateReply> => {
  const started = Date.now();
  const { reply, outcome, error } = await checkTransition(gate, args, {
    shipment: shipmentDeps(),
    config: workflowConfig,
    strings: stringsFor(workflowConfig.locale),
    isSubtask: (id) => isSubtask(asAppRequest, id),
  });
  console.log(JSON.stringify({ event: 'workflow.rule', gate, outcome, result: reply.result, error, ms: Date.now() - started }));
  return reply;
};
export const workflowNotBlocked = workflowRule('cutoff-not-blocked');
export const workflowEvidenceComplete = workflowRule('cutoff-evidence-complete');

// Development-only webtrigger (docs/P0.md §3): one fixed public map tile, no input read from the request.
// Removed from manifest.yml before any production deploy (J2).
export async function p0Probe(): Promise<{ statusCode: number; headers: Record<string, string[]>; body: string }> {
  const result = await probe(screening, probeInput, fetch as unknown as FetchLike);
  console.log(JSON.stringify({ event: 'p0.jrc-probe', node: process.version, ...result }));
  return {
    statusCode: result.ok ? 200 : 502,
    headers: { 'Content-Type': ['application/json'] },
    body: JSON.stringify({ node: process.version, ...result }),
  };
}

// Forge SQL (docs/P0.md §4, D18). The lifecycle trigger applies the schema on install and on every upgrade.
export async function migrateOnLifecycle(): Promise<void> {
  const result = await migrate(migrationRunner as unknown as RunnerLike, MIGRATIONS);
  console.log(JSON.stringify({ event: 'sql.migrate', ...result }));
}

const json = (statusCode: number, body: unknown) => ({ statusCode, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(body) });

// Development-only webtrigger: storage spike. No request input is read. Removed before J2 with cutoff-p0-probe.
export async function p0Sql(): Promise<{ statusCode: number; headers: Record<string, string[]>; body: string }> {
  const result = await sqlProbe(sql as unknown as SqlLike, migrationRunner as unknown as RunnerLike, `probe-${Date.now()}`);
  console.log(JSON.stringify({ event: 'p0.sql-probe', ...result }));
  return json(result.ok ? 200 : 500, result);
}

// Development-only webtrigger: measures how large a request body reaches the function. Only the length is kept.
export async function p0Payload(request: { body?: string }): Promise<{ statusCode: number; headers: Record<string, string[]>; body: string }> {
  const received = Buffer.byteLength(request?.body ?? '', 'utf8');
  console.log(JSON.stringify({ event: 'p0.payload', received }));
  return json(200, { received });
}

// Development-only webtrigger (PELAN C5h, H4): screens one synthetic 5 ha plot (?i=0..19&seed=N) with the Forge SQL cache,
// or only waits (?hold=ms) to measure the function time limit. Removed before J2 with the other cutoff-p0-* triggers.
export async function p0Screen(request: { queryParameters?: Record<string, string[]> }): Promise<{ statusCode: number; headers: Record<string, string[]>; body: string }> {
  const cfg = p0ScreenConfig as unknown as P0ScreenConfig;
  const q = readQuery(request?.queryParameters, cfg);
  if (!q) return json(400, { error: 'query must be i (plot index), seed, hold: bounded integers' });
  if (q.holdMs === 0) await ensureSchema();
  const reply = await runP0Screen(
    cfg,
    q,
    {
      rules: screening,
      point: { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty },
      metresPerDegree: rules.geometry.metresPerDegree,
      notice: sources.screening.notice,
      fetch: fetch as unknown as FetchLike,
      cache: sqlScreeningCache(sql as unknown as SqlLike),
    },
    (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  );
  console.log(JSON.stringify({ event: 'p0.screen', node: process.version, ...reply }));
  return json(reply.error ? 502 : 200, reply);
}
