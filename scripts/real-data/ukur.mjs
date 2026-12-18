#!/usr/bin/env node
// PELAN N4: the same engine and forest screening on mapped plantation outlines from OpenStreetMap (docs/REAL-DATA.md).
// Code: src/real-data/{osm,measure,report,node}.ts (bundled here with esbuild); settings: config/real-data.json.
//   node scripts/real-data/ukur.mjs --tarik   fetch any country missing from the cache (one Overpass request each), then run
//   node scripts/real-data/ukur.mjs           run from the cache; writes data/real-data/ringkasan.json + the block in docs/REAL-DATA.md
//   node scripts/real-data/ukur.mjs --semak   exit 1 when either file differs from a fresh run on the cache
// Cache: ~/.cache/cutoff-real-data (CUTOFF_REAL_DATA_CACHE overrides): raw Overpass answers + one file per screened outline.
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = await mkdtemp(path.join(tmpdir(), 'ukur-real-data-'));
try {
  const outfile = path.join(dir, 'node.mjs');
  await build({ entryPoints: [path.join(root, 'src/real-data/node.ts')], outfile, bundle: true, platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning' });
  const { run } = await import(pathToFileURL(outfile).href);
  const check = process.argv.includes('--semak');
  const t0 = Date.now();
  const r = await run(root, { fetchMissing: process.argv.includes('--tarik'), check, log: (m) => console.log(m) });
  const s = r.summary;
  console.log(`outlines ${s.plots} · Blocked ${s.decisions.blocked} · Needs review ${s.decisions.review} · Evidence complete ${s.decisions.complete} · forest ${s.screening.forest} (${s.screening.forestPct} %) · ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log(`EN: ${r.en}`);
  console.log(`MS: ${r.ms}`);
  if (check && r.stale.length) {
    console.error(`stale: ${r.stale.join(', ')} — run: node scripts/real-data/ukur.mjs`);
    process.exitCode = 1;
  } else console.log(r.stale.length ? `${check ? 'stale' : 'wrote'}: ${r.stale.join(', ')}` : 'real-data files are up to date');
} finally {
  await rm(dir, { recursive: true, force: true });
}
