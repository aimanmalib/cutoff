// PELAN JG12a, Node side: reads ESA WorldCover 2020 under one N4 outline by HTTP range requests (geotiff) and puts the
// answer next to the JRC screening the app gave the same outline. Bundled and run by scripts/real-data/banding-satu.mjs;
// not part of the Forge app (its egress stays the JRC map alone).
import { fromUrl, type GeoTIFFImage } from 'geotiff';
import rules from '../../config/rules.json' with { type: 'json' };
import independent from '../../config/independent-check.json' with { type: 'json' };
import { areaBox, screeningArea } from '../screening/area.js';
import { parseGeoJson } from '../../engine/index.js';
import { drawOutlines, screenOutline } from './node.js';
import { geoJsonOf, type Outline } from './osm.js';
import { countTrees, tilesFor, tileUrl, windowFor, type TileGrid, type TreeCount, type WorldCoverConfig } from './worldcover.js';

export const wc = independent.worldcover as WorldCoverConfig;
const mpd = rules.geometry.metresPerDegree;
const point = { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty };

/** Bytes and requests that went over the wire while fn ran (geotiff fetches through the global fetch). */
export async function metered<T>(fn: () => Promise<T>): Promise<{ value: T; bytes: number; requests: number; ms: number }> {
  const real = globalThis.fetch;
  let bytes = 0;
  let requests = 0;
  globalThis.fetch = async (input, init) => {
    requests++;
    const res = await real(input, init);
    const buf = await res.arrayBuffer();
    bytes += buf.byteLength;
    return new Response(buf, { status: res.status, statusText: res.statusText, headers: res.headers });
  };
  const t0 = Date.now();
  try {
    return { value: await fn(), bytes, requests, ms: Date.now() - t0 };
  } finally {
    globalThis.fetch = real;
  }
}

export function areaOf(o: Outline) {
  const parsed = parseGeoJson(geoJsonOf(o));
  const plot = parsed.ok ? parsed.plots[0] : undefined;
  const area = plot ? screeningArea(plot, point) : null;
  if (!area) throw new Error(`way ${o.wayId}: no geometry`);
  return area;
}

export const gridOf = (img: GeoTIFFImage): TileGrid => {
  const [lon, lat] = img.getOrigin();
  const [dx, dy] = img.getResolution();
  return { origin: [lon!, lat!], resolution: [dx!, dy!], width: img.getWidth(), height: img.getHeight() };
};

export async function readOutline(img: GeoTIFFImage, o: Outline): Promise<TreeCount & { window: number[] }> {
  const area = areaOf(o);
  const win = windowFor(areaBox(area, mpd), gridOf(img));
  if (!win) throw new Error(`way ${o.wayId}: outside the tile`);
  const [band] = (await img.readRasters({ window: win.window, samples: [0] })) as unknown as ArrayLike<number>[];
  return { ...countTrees(band!, win, area, wc.treeClass, mpd), window: win.window };
}

export interface OneResult {
  outline: { wayId: number; country: string; commodity: string };
  tile: string;
  url: string;
  jrc: { signal: string; forestShare: number } | null;
  worldcover: TreeCount & { window: number[] };
  grid: TileGrid;
  open: { bytes: number; requests: number; ms: number };
  read: { bytes: number; requests: number; ms: number };
  second: { wayId: number; bytes: number; requests: number; ms: number } | null;
  sample: { outlines: number; tiles: number; onTileEdge: number; perTile: Record<string, number> };
}

/** One outline end to end; wayId picks it, else the sampled outline with the largest JRC forest share. */
export async function one(wayId: number | null, log: (m: string) => void): Promise<OneResult> {
  const { drawn } = await drawOutlines(false, log);
  const perTile: Record<string, number> = {};
  let onTileEdge = 0;
  const jrc = new Map<number, { signal: string; forestShare: number }>();
  for (const o of drawn) {
    const tiles = tilesFor(areaBox(areaOf(o), mpd), wc.tileDeg);
    if (tiles.length > 1) onTileEdge++;
    for (const t of tiles) perTile[t] = (perTile[t] ?? 0) + 1;
    const r = await screenOutline(o);
    if (r?.status === 'done') jrc.set(o.wayId, { signal: r.signal, forestShare: r.forestShare ?? 0 });
  }
  const pick =
    wayId === null
      ? [...drawn].sort((a, b) => (jrc.get(b.wayId)?.forestShare ?? -1) - (jrc.get(a.wayId)?.forestShare ?? -1) || a.wayId - b.wayId)[0]
      : drawn.find((o) => o.wayId === wayId);
  if (!pick) throw new Error(`way ${wayId} is not in the sample`);
  const tiles = tilesFor(areaBox(areaOf(pick), mpd), wc.tileDeg);
  if (tiles.length > 1) throw new Error(`way ${pick.wayId} sits on a tile edge (${tiles.join(', ')}); pick another with --way`);
  const tile = tiles[0]!;
  const url = tileUrl(wc, tile);
  log(`way ${pick.wayId} (${pick.country} · ${pick.commodity}) → ${url}`);
  const open = await metered(async () => (await fromUrl(url)).getImage());
  const img = open.value;
  const read = await metered(() => readOutline(img, pick));
  const sibling = drawn.find((o) => o.wayId !== pick.wayId && tilesFor(areaBox(areaOf(o), mpd), wc.tileDeg).join() === tile);
  const second = sibling ? await metered(() => readOutline(img, sibling)) : null;
  return {
    outline: { wayId: pick.wayId, country: pick.country, commodity: pick.commodity },
    tile,
    url,
    jrc: jrc.get(pick.wayId) ?? null,
    worldcover: read.value,
    grid: gridOf(img),
    open: { bytes: open.bytes, requests: open.requests, ms: open.ms },
    read: { bytes: read.bytes, requests: read.requests, ms: read.ms },
    second: second && sibling ? { wayId: sibling.wayId, bytes: second.bytes, requests: second.requests, ms: second.ms } : null,
    sample: { outlines: drawn.length, tiles: Object.keys(perTile).length, onTileEdge, perTile: Object.fromEntries(Object.entries(perTile).sort()) },
  };
}
