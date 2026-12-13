#!/usr/bin/env node
// One-click sample (PELAN C9, PRD §5.7): builds data/sample.json from the seed in config/sample.json → data, and the
// numbers table of docs/JUDGES.md from it. Code: src/sample/{build,generate,numbers}.ts (bundled here with esbuild).
//   node scripts/jana-contoh.mjs            write the files (fails when a plot shape has no stored 2020 screening)
//   node scripts/jana-contoh.mjs --saring   also fetch the JRC 2020 map for new shapes (network; data/sample-screening.json)
//   node scripts/jana-contoh.mjs --semak    exit 1 when any file is stale
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = await mkdtemp(path.join(tmpdir(), 'jana-contoh-'));
try {
  const outfile = path.join(dir, 'generate.mjs');
  await build({ entryPoints: [path.join(root, 'src/sample/generate.ts')], outfile, bundle: true, platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning' });
  const { generate } = await import(pathToFileURL(outfile).href);
  const check = process.argv.includes('--semak');
  const { stale, fetched } = await generate(root, { fetchMap: process.argv.includes('--saring'), check });
  if (fetched) console.log(`fetched ${fetched} map answers`);
  if (check && stale.length) {
    console.error(`stale: ${stale.join(', ')} — run: node scripts/jana-contoh.mjs`);
    process.exitCode = 1;
  } else console.log(stale.length ? `${check ? 'stale' : 'wrote'}: ${stale.join(', ')}` : 'sample files are up to date');
} finally {
  await rm(dir, { recursive: true, force: true });
}
