// Development-only H4 measurement (PELAN C5h): one synthetic square plot per call, screened through screenPlot from inside
// the Forge runtime. Input = config/p0-screen.json + three bounded query numbers (plot index, seed, hold). Removed before J2.
import { parseGeoJson, type Plot } from '../../engine/index.js';
import { screenPlot, type ScreenDeps } from './screen.js';

export interface P0ScreenConfig {
  plotHa: number;
  jitterDeg: number;
  maxSeed: number;
  maxHoldMs: number;
  centres: readonly (readonly [number, number])[];
}

export interface P0ScreenQuery {
  index: number;
  seed: number;
  holdMs: number;
}

type Query = Record<string, readonly string[] | undefined> | undefined;

const intIn = (raw: string | undefined, min: number, max: number): number | null => {
  if (raw === undefined || !/^\d{1,10}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= min && n <= max ? n : null;
};

/** Reads ?i=&seed=&hold= ; anything missing, non-integer or out of range is refused (null). */
export function readQuery(query: Query, cfg: P0ScreenConfig): P0ScreenQuery | null {
  const one = (k: string) => query?.[k]?.[0];
  const index = intIn(one('i') ?? '0', 0, cfg.centres.length - 1);
  const seed = intIn(one('seed') ?? '0', 0, cfg.maxSeed);
  const holdMs = intIn(one('hold') ?? '0', 0, cfg.maxHoldMs);
  if (index === null || seed === null || holdMs === null) return null;
  return { index, seed, holdMs };
}

/** Deterministic 0..1 from (seed, index, salt) — mulberry32 over a mixed key. */
export function unit(seed: number, index: number, salt: number): number {
  let t = (seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  t = (t + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A square of cfg.plotHa hectares, south-west corner at the jittered centre, as an engine Plot. */
export function syntheticPlot(cfg: P0ScreenConfig, q: P0ScreenQuery, metresPerDegree: number): Plot {
  const [lon0, lat0] = cfg.centres[q.index]!;
  const lon = lon0 + (unit(q.seed, q.index, 0) * 2 - 1) * cfg.jitterDeg;
  const lat = lat0 + (unit(q.seed, q.index, 1) * 2 - 1) * cfg.jitterDeg;
  const sideM = Math.sqrt(cfg.plotHa * 10_000);
  const dLat = sideM / metresPerDegree;
  const dLon = sideM / (metresPerDegree * Math.cos((lat * Math.PI) / 180));
  const r = (v: number) => Number(v.toFixed(6));
  const ring = [
    [lon, lat],
    [lon + dLon, lat],
    [lon + dLon, lat + dLat],
    [lon, lat + dLat],
    [lon, lat],
  ].map(([x, y]) => [r(x!), r(y!)]);
  const text = JSON.stringify({
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }],
  });
  const parsed = parseGeoJson(text);
  if (!parsed.ok) throw new Error('synthetic plot did not parse');
  return parsed.plots[0]!;
}

export interface P0ScreenReply {
  index: number;
  seed: number;
  heldMs?: number;
  cached?: boolean;
  status?: string;
  signal?: string;
  forestShare?: number | null;
  pixelsInside?: number;
  width?: number;
  height?: number;
  attempts?: number;
  /** screenPlot's own clock (map fetch + decode + count; for a cache hit: the original read). */
  screenMs?: number;
  /** Whole call inside the function: plot build + cache read + screen + cache write. */
  wallMs: number;
  fingerprint?: string;
  error?: string;
}

export async function p0Screen(
  cfg: P0ScreenConfig,
  q: P0ScreenQuery,
  deps: ScreenDeps,
  sleep: (ms: number) => Promise<void>,
  now: () => number = Date.now,
): Promise<P0ScreenReply> {
  const t0 = now();
  if (q.holdMs > 0) {
    await sleep(q.holdMs);
    return { index: q.index, seed: q.seed, heldMs: q.holdMs, wallMs: now() - t0 };
  }
  const r = await screenPlot(syntheticPlot(cfg, q, deps.metresPerDegree), deps);
  if (!r) return { index: q.index, seed: q.seed, wallMs: now() - t0, error: 'no geometry' };
  return {
    index: q.index,
    seed: q.seed,
    cached: r.cached,
    status: r.status,
    signal: r.signal,
    forestShare: r.forestShare,
    pixelsInside: r.pixelsInside,
    width: r.width,
    height: r.height,
    attempts: r.attempts,
    screenMs: r.elapsedMs,
    wallMs: now() - t0,
    fingerprint: r.fingerprint.slice(0, 12),
    ...(r.error ? { error: r.error } : {}),
  };
}
