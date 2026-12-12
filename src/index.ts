// Forge entry points. Bundled by scripts/bina.mjs into dist/index.cjs (manifest: app.package.bundler manual@2026).
import { fetch } from '@forge/api';
import resolverPackage from '@forge/resolver';
import { cjsDefault } from './cjs-default.js';
import rules from '../config/rules.json' with { type: 'json' };
import probeInput from '../config/p0-probe.json' with { type: 'json' };
import { probe, type FetchLike } from './screening/probe.js';
import { parseScreeningRules } from './screening/rules.js';
import { migrationRunner, sql } from '@forge/sql';
import { migrate, type RunnerLike } from './storage/migrate.js';
import { sqlProbe, type SqlLike } from './storage/probe.js';
import { MIGRATIONS } from './storage/schema.js';

const screening = parseScreeningRules(rules.screening);

const Resolver = cjsDefault<typeof resolverPackage.default>(resolverPackage);
const resolverApp = new Resolver();
resolverApp.define('hello', ({ context }) => {
  const reply = { app: 'cutoff', node: process.version, at: new Date().toISOString() };
  console.log(JSON.stringify({ event: 'resolver.hello', moduleKey: context?.moduleKey ?? null, ...reply }));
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
