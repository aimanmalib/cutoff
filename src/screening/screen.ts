// Forest screening of one plot (PRD §5.4): area → tile plan → GetMap (timeoutMs × attempts) → pixel count → signal.
// A map that does not answer gives status «unavailable», mapped to an outcome from config (Needs review, never Blocked).
// Successful results are cached by a fingerprint of the screened area + layer + grid rules (the map is a fixed 2020 layer).
import { createHash } from 'node:crypto';
import type { Outcome, Plot } from '../../engine/index.js';
import { areaBox, screeningArea, type PointRules, type ScreeningArea } from './area.js';
import { planTile, type GridRules, type TilePlan } from './grid.js';
import { countArea } from './mask.js';
import { fetchTile, type FetchLike } from './tile.js';
import type { LatLonBox, ScreeningConfig } from './wms.js';

export const SIGNALS = ['forest', 'edge', 'none', 'unavailable'] as const;
export type Signal = (typeof SIGNALS)[number];

export interface ScreeningRules extends ScreeningConfig, GridRules {
  evidenceSharePct: number;
  fingerprintDecimals: number;
  /** Wall-clock budget for one screening inside a resolver invoke (Forge limit 25 s, D34). */
  invokeBudgetMs: number;
  outcomes: Record<Signal, Outcome>;
}

export interface ScreeningResult {
  status: 'done' | 'unavailable';
  signal: Signal;
  outcome: Outcome;
  layer: string;
  /** ISO time the map was read (for a cached result: when it was first read). */
  at: string;
  bbox: LatLonBox;
  width: number;
  height: number;
  metresPerPixel: number;
  pixelsInside: number;
  forestPixels: number;
  /** forestPixels / pixelsInside, 0..1; null when the map was unavailable. */
  forestShare: number | null;
  centrePixel: boolean;
  sha256: string;
  bytes: number;
  attempts: number;
  elapsedMs: number;
  assumedHa: number | null;
  fingerprint: string;
  cached: boolean;
  /** Mandatory sentence shown beside every result (config/sources.json screening.notice). */
  notice: string;
  error?: string;
}

export interface ScreeningCache {
  get(fingerprint: string): Promise<ScreeningResult | null>;
  put(fingerprint: string, result: ScreeningResult): Promise<void>;
}

export interface ScreenDeps {
  rules: ScreeningRules;
  point: PointRules;
  metresPerDegree: number;
  notice: string;
  fetch: FetchLike;
  cache?: ScreeningCache;
  now?: () => number;
  /**
   * Total time allowed for every map attempt together. Set for a resolver invoke (rules.invokeBudgetMs): each attempt
   * waits at most min(timeoutMs, budget left), and no attempt starts once the budget is spent (D34). Unset = timeoutMs × attempts.
   */
  budgetMs?: number;
}

export function signalFor(forestPixels: number, pixelsInside: number, evidenceSharePct: number): Signal {
  if (forestPixels <= 0 || pixelsInside <= 0) return 'none';
  return (forestPixels / pixelsInside) * 100 >= evidenceSharePct ? 'forest' : 'edge';
}

export function fingerprint(area: ScreeningArea, rules: ScreeningRules): string {
  const r = (v: number) => Number(v.toFixed(rules.fingerprintDecimals));
  const shape = {
    layer: rules.layer,
    grid: [rules.gridDeg, rules.padM, rules.targetPixelM, rules.maxImagePx],
    polygons: area.polygons.map((poly) => poly.map((ring) => ring.map((p) => [r(p[0]), r(p[1])]))),
    circles: area.circles.map((c) => [r(c.lon), r(c.lat), Number(c.radiusM.toFixed(3))]),
  };
  return createHash('sha256').update(JSON.stringify(shape)).digest('hex');
}

/** Screens one plot. Returns null for a plot with no geometry to screen (the engine already blocks it). */
export async function screenPlot(plot: Plot, deps: ScreenDeps): Promise<ScreeningResult | null> {
  const area = screeningArea(plot, deps.point);
  if (!area) return null;
  const { rules } = deps;
  const now = deps.now ?? Date.now;
  const fp = fingerprint(area, rules);
  const hit = await deps.cache?.get(fp);
  if (hit && hit.status === 'done') return { ...hit, cached: true, notice: deps.notice };
  const plan = planTile(areaBox(area, deps.metresPerDegree), rules, deps.metresPerDegree);
  const t0 = now();
  let lastError = '';
  let tile;
  let attempts = 0;
  while (attempts < rules.attempts) {
    const left = deps.budgetMs === undefined ? rules.timeoutMs : deps.budgetMs - (now() - t0);
    if (left <= 0) {
      lastError ||= 'time budget spent';
      break;
    }
    attempts++;
    tile = await fetchTile({ ...rules, timeoutMs: Math.min(rules.timeoutMs, left) }, plan, deps.fetch, now);
    if (tile.image) break;
    lastError = tile.error ?? 'no image';
  }
  const base = baseResult(plan, area, fp, rules, deps.notice, attempts, now() - t0, new Date(t0).toISOString());
  if (!tile?.image) return { ...base, status: 'unavailable', signal: 'unavailable', outcome: rules.outcomes.unavailable, error: lastError };
  const counted = countArea(tile.image, plan, area, rules.forestRgba, deps.metresPerDegree);
  const signal = signalFor(counted.forestPixels, counted.pixelsInside, rules.evidenceSharePct);
  const result: ScreeningResult = {
    ...base,
    ...counted,
    status: 'done',
    signal,
    outcome: rules.outcomes[signal],
    forestShare: counted.forestPixels / counted.pixelsInside,
    sha256: tile.sha256,
    bytes: tile.bytes,
    elapsedMs: now() - t0,
  };
  await deps.cache?.put(fp, result);
  return result;
}

function baseResult(
  plan: TilePlan,
  area: ScreeningArea,
  fp: string,
  rules: ScreeningRules,
  notice: string,
  attempts: number,
  elapsedMs: number,
  at: string,
): ScreeningResult {
  return {
    status: 'unavailable',
    signal: 'unavailable',
    outcome: rules.outcomes.unavailable,
    layer: rules.layer,
    at,
    bbox: plan.bbox,
    width: plan.width,
    height: plan.height,
    metresPerPixel: plan.metresPerPixel,
    pixelsInside: 0,
    forestPixels: 0,
    forestShare: null,
    centrePixel: false,
    sha256: '',
    bytes: 0,
    attempts,
    elapsedMs,
    assumedHa: area.assumedHa,
    fingerprint: fp,
    cached: false,
    notice,
  };
}
