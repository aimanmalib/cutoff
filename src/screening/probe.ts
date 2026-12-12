// One timed GetMap → decode → pixel count, run inside the Forge runtime to measure egress (docs/P0.md §3).
import { countColour } from './pixels.js';
import { fetchTile, type FetchLike, type TileRequest } from './tile.js';
import type { LatLonBox, ScreeningConfig } from './wms.js';

export type { FetchLike } from './tile.js';
export type ProbeInput = TileRequest;

export interface ProbeResult {
  ok: boolean;
  status: number;
  layer: string;
  bbox: LatLonBox;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
  forestPixels: number;
  totalPixels: number;
  fetchMs: number;
  decodeMs: number;
  countMs: number;
  error?: string;
}

export async function probe(cfg: ScreeningConfig, input: ProbeInput, fetchImpl: FetchLike, now: () => number = Date.now): Promise<ProbeResult> {
  const tile = await fetchTile(cfg, input, fetchImpl, now);
  const base = { layer: cfg.layer, bbox: input.bbox, width: input.width, height: input.height };
  const { ok, status, bytes, sha256, fetchMs, decodeMs } = tile;
  if (!tile.image) {
    const error = tile.error ?? 'no image';
    return { ...base, ok: false, status, bytes, sha256, fetchMs, decodeMs, countMs: 0, forestPixels: 0, totalPixels: 0, error };
  }
  const t2 = now();
  const { match, total } = countColour(tile.image, cfg.forestRgba);
  return { ...base, ok, status, bytes, sha256, fetchMs, decodeMs, countMs: now() - t2, forestPixels: match, totalPixels: total };
}
