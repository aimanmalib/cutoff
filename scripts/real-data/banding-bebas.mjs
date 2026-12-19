#!/usr/bin/env node
// PELAN JG12b: the frozen comparison of Cutoff's forest screening with ESA WorldCover 2020 on the 740 N4 outlines
// (docs/INDEPENDENT-CHECK.md). Code: src/real-data/{banding,banding-report,banding-node,worldcover-node}.ts (bundled here
// with esbuild); settings: config/independent-check.json. Needs the N4 cache (ukur.mjs --tarik) and the public bucket.
//   node scripts/real-data/banding-bebas.mjs   writes data/real-data/banding-bebas.json + the block in docs/INDEPENDENT-CHECK.md
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = await mkdtemp(path.join(tmpdir(), 'banding-bebas-'));
try {
  const outfile = path.join(dir, 'node.mjs');
  await build({ entryPoints: [path.join(root, 'src/real-data/banding-node.ts')], outfile, bundle: true, platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning' });
  const { runAll } = await import(pathToFileURL(outfile).href);
  const f = await runAll(root, (m) => console.log(m));
  const a = f.table.all;
  console.log(`compared ${a.compared} / ${a.outlines} · both ${a.both} · Cutoff only ${a.cutoffOnly} · WorldCover only ${a.worldcoverOnly} · neither ${a.neither} · agree ${a.agreePct} % · Cutoff flags seen ${a.cutoffFlagsSeenPct} %`);
  console.log(`cost ${f.cost.tiles} tiles · ${f.cost.requests} requests · ${f.cost.bytes} B · ${f.cost.seconds} s`);
} finally {
  await rm(dir, { recursive: true, force: true });
}
