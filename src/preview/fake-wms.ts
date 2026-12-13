// Preview-only map (npm run pratonton, e2e): answers GetMap requests from ONE recorded JRC tile (the tile the Forge runtime
// fetched in P0 §3, tests/fixtures/). Inside the recorded box each output pixel samples the real 2020 layer at its own
// lon/lat; outside it the tile repeats, so any pasted plot gets a plausible texture. Never used by the Forge app.
import { decode, encode } from 'fast-png';
import type { LatLonBox } from '../screening/wms.js';

export interface RecordedTile {
  bbox: LatLonBox;
  width: number;
  height: number;
  /** RGBA, row-major, north row first. */
  data: Uint8Array;
}

export function recordedTile(png: Uint8Array, bbox: LatLonBox): RecordedTile {
  const img = decode(png);
  if (img.channels !== 4 || img.depth !== 8) throw new RangeError('recorded tile must be 8-bit RGBA');
  return { bbox, width: img.width, height: img.height, data: img.data as Uint8Array };
}

/** Reads BBOX (WMS 1.3.0 EPSG:4326 = lat,lon order), WIDTH and HEIGHT from a GetMap URL. */
export function readGetMap(url: string): { bbox: LatLonBox; width: number; height: number } | null {
  const q = new URL(url, 'http://preview.invalid').searchParams;
  const get = (k: string) => q.get(k) ?? q.get(k.toLowerCase());
  const b = (get('BBOX') ?? '').split(',').map(Number);
  const width = Number(get('WIDTH'));
  const height = Number(get('HEIGHT'));
  if (b.length !== 4 || b.some((v) => !Number.isFinite(v)) || !Number.isInteger(width) || !Number.isInteger(height)) return null;
  if (width < 1 || height < 1 || width > 4096 || height > 4096) return null;
  const [minLat, minLon, maxLat, maxLon] = b as [number, number, number, number];
  return { bbox: { minLat, minLon, maxLat, maxLon }, width, height };
}

const wrap = (v: number, n: number) => ((Math.floor(v) % n) + n) % n;

/** Renders the requested GetMap image from the recorded tile. */
export function renderGetMap(tile: RecordedTile, req: { bbox: LatLonBox; width: number; height: number }): Uint8Array {
  const out = new Uint8Array(req.width * req.height * 4);
  const tb = tile.bbox;
  const tx = tile.width / (tb.maxLon - tb.minLon);
  const ty = tile.height / (tb.maxLat - tb.minLat);
  for (let y = 0; y < req.height; y++) {
    const lat = req.bbox.maxLat - ((y + 0.5) / req.height) * (req.bbox.maxLat - req.bbox.minLat);
    const sy = wrap((tb.maxLat - lat) * ty, tile.height);
    for (let x = 0; x < req.width; x++) {
      const lon = req.bbox.minLon + ((x + 0.5) / req.width) * (req.bbox.maxLon - req.bbox.minLon);
      const sx = wrap((lon - tb.minLon) * tx, tile.width);
      const from = (sy * tile.width + sx) * 4;
      out.set(tile.data.subarray(from, from + 4), (y * req.width + x) * 4);
    }
  }
  return encode({ width: req.width, height: req.height, data: out, channels: 4, depth: 8 });
}
