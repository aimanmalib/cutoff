// Forge entry points. Bundled by scripts/bina.mjs into dist/index.cjs (manifest: app.package.bundler manual@2026).
import { fetch } from '@forge/api';
import resolverPackage from '@forge/resolver';
import { cjsDefault } from './cjs-default.js';
import rules from '../config/rules.json' with { type: 'json' };
import probeInput from '../config/p0-probe.json' with { type: 'json' };
import { probe, type FetchLike } from './screening/probe.js';
import type { ScreeningConfig } from './screening/wms.js';

const screening = rules.screening as ScreeningConfig;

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
