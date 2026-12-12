// One GetMap call: fetch with a time limit, hash the bytes, decode the PNG. Shared by the screening backend and the P0 probe.
import { createHash } from 'node:crypto';
import { decode } from 'fast-png';
import type { DecodedImage } from './pixels.js';
import { getMapUrl, type LatLonBox, type ScreeningConfig } from './wms.js';

export type FetchLike = (url: string, init: { signal: AbortSignal }) => Promise<{ status: number; arrayBuffer(): Promise<ArrayBuffer> }>;

export interface TileRequest {
  bbox: LatLonBox;
  width: number;
  height: number;
}

export interface Tile {
  ok: boolean;
  status: number;
  bytes: number;
  sha256: string;
  fetchMs: number;
  decodeMs: number;
  image?: DecodedImage;
  error?: string;
}

export async function fetchTile(cfg: ScreeningConfig, req: TileRequest, fetchImpl: FetchLike, now: () => number = Date.now): Promise<Tile> {
  const url = getMapUrl(cfg, req.bbox, req.width, req.height);
  const t0 = now();
  let status = 0;
  let body: Uint8Array;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(cfg.timeoutMs) });
    status = res.status;
    body = new Uint8Array(await res.arrayBuffer());
  } catch (err) {
    return { ok: false, status, bytes: 0, sha256: '', fetchMs: now() - t0, decodeMs: 0, error: String(err) };
  }
  const fetchMs = now() - t0;
  const sha256 = createHash('sha256').update(body).digest('hex');
  const base = { status, bytes: body.length, sha256, fetchMs };
  if (status !== 200) return { ...base, ok: false, decodeMs: 0, error: `HTTP ${status}` };
  const t1 = now();
  try {
    const image = decode(body);
    if (image.width !== req.width || image.height !== req.height) {
      return { ...base, ok: false, decodeMs: now() - t1, error: `size ${image.width}×${image.height}, asked ${req.width}×${req.height}` };
    }
    return { ...base, ok: true, decodeMs: now() - t1, image };
  } catch (err) {
    return { ...base, ok: false, decodeMs: now() - t1, error: `decode: ${String(err)}` };
  }
}
