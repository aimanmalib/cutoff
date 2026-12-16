#!/usr/bin/env node
// Engine accuracy (PELAN J6a): failure reasons of PRD §5.3 caught in a seeded corpus of synthetic plot files, and valid
// plots wrongly Blocked. Code: src/accuracy/{shapes,corpus,mutations,measure,report,node}.ts (bundled here with esbuild).
//   node scripts/ukur-ketepatan.mjs          write docs/bukti/j6a/ketepatan.json and the block in docs/TEST-RESULTS.md
//   node scripts/ukur-ketepatan.mjs --semak  exit 1 when either is stale
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = await mkdtemp(path.join(tmpdir(), 'ukur-ketepatan-'));
try {
  const outfile = path.join(dir, 'node.mjs');
  await build({ entryPoints: [path.join(root, 'src/accuracy/node.ts')], outfile, bundle: true, platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning' });
  const { write, headline } = await import(pathToFileURL(outfile).href);
  const check = process.argv.includes('--semak');
  const { stale, result } = write(root, { check });
  const h = headline(result);
  console.log(`reasons caught ${h.caughtReasons} · planted files caught ${h.caughtFiles} · valid files blocked ${h.validBlocked}`);
  if (check && stale.length) {
    console.error(`stale: ${stale.join(', ')} — run: node scripts/ukur-ketepatan.mjs`);
    process.exitCode = 1;
  } else console.log(stale.length ? `${check ? 'stale' : 'wrote'}: ${stale.join(', ')}` : 'accuracy files are up to date');
} finally {
  await rm(dir, { recursive: true, force: true });
}
