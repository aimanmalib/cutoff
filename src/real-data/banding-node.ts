// PELAN JG12b, Node side: the frozen comparison (docs/INDEPENDENT-CHECK.md § Method) on every N4 outline. One tile is opened
// once and every outline in it read by HTTP range requests; the JRC side is the app's screening from the N4 cache. Writes
// data/real-data/banding-bebas.json and the generated block of docs/INDEPENDENT-CHECK.md. Bundled and run by
// scripts/real-data/banding-bebas.mjs; not part of the Forge app.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromUrl, type GeoTIFFImage } from 'geotiff';
import rules from '../../config/rules.json' with { type: 'json' };
import independent from '../../config/independent-check.json' with { type: 'json' };
import { areaBox } from '../screening/area.js';
import { compareTable, pairOf, type CompareRow } from './banding.js';
import { renderBandingBlock, withBandingBlock, type BandingFile } from './banding-report.js';
import { drawOutlines, screenOutline } from './node.js';
import { areaOf, metered, readOutline, wc } from './worldcover-node.js';
import { tilesFor, tileUrl } from './worldcover.js';

const cmp = independent.comparison;
const mpd = rules.geometry.metresPerDegree;

async function retried<T>(what: string, fn: () => Promise<T>, log: (m: string) => void): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= cmp.retries) throw e;
      log(`${what}: ${(e as Error).message} — retry ${attempt + 1} / ${cmp.retries}`);
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
}

export async function runAll(root: string, log: (m: string) => void): Promise<BandingFile> {
  const { drawn } = await drawOutlines(false, log);
  const rows: CompareRow[] = [];
  const byTile = new Map<string, CompareRow[]>();
  const outlineOf = new Map(drawn.map((o) => [o.wayId, o]));
  for (const o of drawn) {
    const tiles = tilesFor(areaBox(areaOf(o), mpd), wc.tileDeg);
    const s = await screenOutline(o);
    const row: CompareRow = {
      wayId: o.wayId,
      country: o.country,
      commodity: o.commodity,
      tile: tiles.join(', '),
      jrc: s?.status === 'done' ? { signal: s.signal, share: s.forestShare ?? 0 } : null,
      worldcover: null,
      skipped: tiles.length > 1 ? `tile edge ${tiles.join(', ')}` : s?.status === 'done' ? null : 'no JRC screening',
      pair: null,
    };
    rows.push(row);
    if (!row.skipped) (byTile.get(row.tile) ?? byTile.set(row.tile, []).get(row.tile)!).push(row);
  }
  const t0 = Date.now();
  const cost = await metered(async () => {
    let done = 0;
    for (const [tile, inTile] of [...byTile].sort(([a], [b]) => a.localeCompare(b))) {
      let img: GeoTIFFImage;
      try {
        img = await retried(`open ${tile}`, async () => (await fromUrl(tileUrl(wc, tile))).getImage(), log);
      } catch (e) {
        for (const r of inTile) r.skipped = `tile ${tile} did not open: ${(e as Error).message}`;
        continue;
      }
      for (const r of inTile) {
        try {
          const c = await retried(`way ${r.wayId}`, () => readOutline(img, outlineOf.get(r.wayId)!), log);
          r.worldcover = { share: c.treeShare, pixels: c.pixelsInside };
          r.pair = pairOf(r.jrc!.signal, c.treeShare, cmp.thresholdPct);
        } catch (e) {
          r.skipped = `read failed: ${(e as Error).message}`;
        }
      }
      done += inTile.length;
      log(`${tile}: ${inTile.length} outlines (${done} / ${drawn.length}, ${Math.round((Date.now() - t0) / 1000)} s)`);
    }
  });
  rows.sort((a, b) => a.wayId - b.wayId);
  const file: BandingFile = {
    at: new Date().toISOString(),
    method: { thresholdPct: cmp.thresholdPct, frozenOn: cmp.frozenOn, page: 'docs/INDEPENDENT-CHECK.md' },
    source: { url: wc.baseUrl, treeClass: wc.treeClass, licence: wc.licence, attribution: wc.attribution, citation: wc.citation },
    cost: { tiles: byTile.size, requests: cost.requests, bytes: cost.bytes, seconds: Math.round(cost.ms / 1000) },
    table: compareTable(rows, cmp.thresholdPct),
    rows,
  };
  writeFileSync(join(root, cmp.out), serialise(file));
  const doc = join(root, 'docs/INDEPENDENT-CHECK.md');
  writeFileSync(doc, withBandingBlock(readFileSync(doc, 'utf8'), renderBandingBlock(file)));
  return file;
}

/** Pretty header, one compact line per outline (740 rows stay readable in a diff). */
export function serialise(f: BandingFile): string {
  const { rows, ...head } = f;
  const top = JSON.stringify(head, null, 2).replace(/\n}$/, '');
  return `${top},\n  "rows": [\n${rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]\n}\n`;
}
