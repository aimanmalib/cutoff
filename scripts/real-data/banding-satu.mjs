#!/usr/bin/env node
// PELAN JG12a: can a second, independent source (ESA WorldCover 2020, config/independent-check.json) be read under the
// N4 outlines? One outline end to end: tile, bytes, requests, time, tree-cover share next to the JRC screening share.
// Code: src/real-data/{worldcover,worldcover-node}.ts (bundled here with esbuild). Needs the N4 cache (ukur.mjs --tarik).
//   node scripts/real-data/banding-satu.mjs [--way <OSM way id>] [--out <file.json>]
import { build } from 'esbuild';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const dir = await mkdtemp(path.join(tmpdir(), 'banding-satu-'));
try {
  const outfile = path.join(dir, 'node.mjs');
  await build({ entryPoints: [path.join(root, 'src/real-data/worldcover-node.ts')], outfile, bundle: true, platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning' });
  const { one, wc } = await import(pathToFileURL(outfile).href);
  const way = arg('--way');
  const r = await one(way ? Number(way) : null, (m) => console.log(m));
  const w = r.worldcover;
  const pct = (v) => `${(v * 100).toFixed(1)} %`;
  console.log(`JRC 2020 forest share ${r.jrc ? pct(r.jrc.forestShare) : 'n/a'} (${r.jrc?.signal ?? 'n/a'}) · WorldCover 2020 tree cover ${pct(w.treeShare)} (${w.treePixels} / ${w.pixelsInside} px)`);
  console.log(`open ${r.open.requests} req ${r.open.bytes} B ${r.open.ms} ms · read ${r.read.requests} req ${r.read.bytes} B ${r.read.ms} ms` +
    (r.second ? ` · second outline in the tile (way ${r.second.wayId}) ${r.second.requests} req ${r.second.bytes} B ${r.second.ms} ms` : ''));
  console.log(`sample ${r.sample.outlines} outlines over ${r.sample.tiles} tiles (${r.sample.onTileEdge} on a tile edge)`);
  const out = arg('--out');
  if (out) {
    await writeFile(out, `${JSON.stringify({ at: new Date().toISOString(), source: { licence: wc.licence, attribution: wc.attribution, citation: wc.citation, page: wc.source }, ...r }, null, 2)}\n`);
    console.log(`wrote ${out}`);
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
