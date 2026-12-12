// One timed GetMap → decode → pixel count, run inside the Forge runtime to measure egress (docs/P0.md §3).
import { createHash } from 'node:crypto';
import { decode } from 'fast-png';
import { countColour } from './pixels.js';
import { getMapUrl, type LatLonBox, type ScreeningConfig } from './wms.js';

export interface ProbeInput {
  bbox: LatLonBox;
  width: number;
  height: number;
}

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

export type FetchLike = (url: string, init: { signal: AbortSignal }) => Promise<{ status: number; arrayBuffer(): Promise<ArrayBuffer> }>;

export async function probe(cfg: ScreeningConfig, input: ProbeInput, fetchImpl: FetchLike, now: () => number = Date.now): Promise<ProbeResult> {
  const base = { layer: cfg.layer, bbox: input.bbox, width: input.width, height: input.height };
  const empty = { bytes: 0, sha256: '', forestPixels: 0, totalPixels: 0, decodeMs: 0, countMs: 0 };
  const url = getMapUrl(cfg, input.bbox, input.width, input.height);
  const t0 = now();
  let status = 0;
  let body: Uint8Array;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(cfg.timeoutMs) });
    status = res.status;
    body = new Uint8Array(await res.arrayBuffer());
  } catch (err) {
    return { ...base, ...empty, ok: false, status, fetchMs: now() - t0, error: String(err) };
  }
  const fetchMs = now() - t0;
  const sha256 = createHash('sha256').update(body).digest('hex');
  if (status !== 200) return { ...base, ...empty, ok: false, status, bytes: body.length, sha256, fetchMs, error: `HTTP ${status}` };
  const t1 = now();
  let img;
  try {
    img = decode(body);
  } catch (err) {
    return { ...base, ...empty, ok: false, status, bytes: body.length, sha256, fetchMs, error: `decode: ${String(err)}` };
  }
  const t2 = now();
  const { match, total } = countColour(img, cfg.forestRgba);
  const t3 = now();
  return {
    ...base,
    ok: true,
    status,
    bytes: body.length,
    sha256,
    forestPixels: match,
    totalPixels: total,
    fetchMs,
    decodeMs: t2 - t1,
    countMs: t3 - t2,
  };
}
