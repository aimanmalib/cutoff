// Forge entry points. Bundled by scripts/bina.mjs into dist/index.cjs (manifest: app.package.bundler manual@2026).
import { fetch } from '@forge/api';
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

const screening = parseScreeningRules(rules.screening);
const ensureSchema = schemaGuard(migrationRunner as unknown as RunnerLike, MIGRATIONS);

const Resolver = cjsDefault<typeof resolverPackage.default>(resolverPackage);
const resolverApp = new Resolver();
resolverApp.define('hello', ({ context }) => {
  const reply = { app: 'cutoff', node: process.version, at: new Date().toISOString() };
  console.log(JSON.stringify({ event: 'resolver.hello', moduleKey: context?.moduleKey ?? null, ...reply }));
  return reply;
});
// Cutoff page: one plot per invoke, inside screening.invokeBudgetMs (D34); results cached in Forge SQL by fingerprint.
const pageDeps = (): PageDeps => ({
  rules: screening,
  point: { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty },
  metresPerDegree: rules.geometry.metresPerDegree,
  notice: sources.screening.notice,
  maxRequestBytes: rules.transport.frontEndInvokeMaxBytes,
  fetch: fetch as unknown as FetchLike,
  cache: sqlScreeningCache(sql as unknown as SqlLike),
  ready: ensureSchema,
});
resolverApp.define('screen', async ({ payload }) => {
  const reply = await screenOne(payload, pageDeps());
  const r = reply.result;
  console.log(
    JSON.stringify({ event: 'page.screen', index: reply.index, status: r?.status ?? null, cached: r?.cached ?? null, ms: r?.elapsedMs ?? null, error: reply.error ?? r?.error ?? null }),
  );
  return reply;
});
export const resolver = resolverApp.getDefinitions();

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
