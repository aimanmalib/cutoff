// Forge entry points. Bundled by scripts/bina.mjs into dist/index.cjs (manifest: app.package.bundler manual@2026).
import { asApp, asUser, assumeTrustedRoute, fetch, getAppContext, route } from '@forge/api';
import { graph as teamworkGraph } from '@forge/teamwork-graph';
import resolverPackage from '@forge/resolver';
import { cjsDefault } from './cjs-default.js';
import rules from '../config/rules.json' with { type: 'json' };
import sources from '../config/sources.json' with { type: 'json' };
import type { FetchLike } from './screening/probe.js';
import type { SqlLike } from './storage/probe.js';
import { parseScreeningRules } from './screening/rules.js';
import { sqlScreeningCache } from './storage/screening-cache.js';
import { screenOne, type PageDeps } from './page-api.js';
import { migrationRunner, sql } from '@forge/sql';
import { migrate, schemaGuard, type RunnerLike } from './storage/migrate.js';
import { MIGRATIONS } from './storage/schema.js';
import { sqlShipmentStore } from './storage/shipment-store.js';
import { TASK_LOCALES, taskText } from './follow-up-text.js';
import { createSubtasks, displayNames, familyOf, isSubtask, subtasksOf, type RequestJira } from './jira.js';
import * as shipment from './shipment-api.js';
import { shipmentConfig } from './shipment-config.js';
import sampleConfig from '../config/sample.json' with { type: 'json' };
import sampleData from '../data/sample.json' with { type: 'json' };
import { SAMPLE_FUNCTIONS, type SampleDeps } from './sample-api.js';
import type { SampleData } from './sample/types.js';
import { panelProperty, sampleJira } from './jira-sample.js';
import { liveScreen, sampleIssueText } from './sample-text.js';
import { appPageUrl, type GraphConfig, type GraphStrings } from './graph/document.js';
import { graphNotifier, onConnectionChange, type GraphClient, type GraphDeps } from './graph/sync.js';
import { errorDetails, relatedConfig, rowCount, type GraphQlReply, type TwgRequest } from './graph/related.js';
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
const siteUrl = async (): Promise<string | null> => {
  const res = await asApp().requestJira(route`/rest/api/3/serverInfo`);
  if (!res.ok) return null;
  return ((await res.json()) as { baseUrl?: string }).baseUrl ?? null;
};
const pageUrl = async (): Promise<string | null> => {
  const baseUrl = await siteUrl();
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

// Teamwork Graph API (curated query) as the signed-in user: the panel's «Related work» (src/graph/related.ts, PELAN R2).
const related = relatedConfig(rules.graph.related);
const twgRequest: TwgRequest = async (query, variables, operation) => {
  const started = Date.now();
  const res = await asUser().requestTeamworkGraph(query, variables, operation);
  const reply = (await res.json().catch(() => ({ errors: [{ message: `HTTP ${res.status}` }] }))) as GraphQlReply;
  const errors = Array.isArray(reply.errors) ? reply.errors.length : 0;
  console.log(JSON.stringify({ event: 'graph.related', operation, status: res.status, rows: rowCount(reply), errors, ms: Date.now() - started, ...(errors ? { details: errorDetails(reply) } : {}) }));
  return res.ok || reply.data ? reply : { errors: reply.errors ?? [{ message: `HTTP ${res.status}` }] };
};

const shipmentDeps = (): shipment.ShipmentDeps => ({
  graph,
  store,
  config: shipmentConfig(),
  taskText,
  createSubtasks: (issueKey, tasks) => createSubtasks(asUserRequest, issueKey, tasks),
  existingSubtasks: (issueKey) => subtasksOf(asUserRequest, issueKey),
  taskLocales: TASK_LOCALES,
  people: (ids) => displayNames(asUserRequest, ids),
  ready: ensureSchema,
  related: { config: related, request: twgRequest, family: (issueKey) => familyOf(asUserRequest, issueKey) },
});

interface ForgeContext {
  accountId?: string;
  cloudId?: string;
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
    cloudId: c.cloudId ?? null,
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
  jira: sampleJira(asUserRequest, () => caller.accountId, sampleConfig.readRetry),
  screen: liveScreen(() => pageDeps()),
  ready: ensureSchema,
  graph,
  panel: () => {
    const app = getAppContext();
    return panelProperty(sampleConfig.panel, app.appAri.appId, app.environmentAri.environmentId);
  },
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
  siteUrl,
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

// Forge SQL (docs/P0.md §4, D18). The lifecycle trigger applies the schema on install and on every upgrade.
export async function migrateOnLifecycle(): Promise<void> {
  const result = await migrate(migrationRunner as unknown as RunnerLike, MIGRATIONS);
  console.log(JSON.stringify({ event: 'sql.migrate', ...result }));
}

