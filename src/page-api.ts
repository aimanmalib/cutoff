// Resolver functions behind the Cutoff page (jira:globalPage). Pure: Forge wiring lives in src/index.ts, the preview server
// (scripts/pratonton.mjs) wires the same functions to a recorded map tile. One invoke screens ONE plot (D34): the page loops.
import type { Plot, PolygonRings, Position } from '../engine/index.js';
import type { PointRules } from './screening/area.js';
import { screenPlot, type ScreeningCache, type ScreeningResult, type ScreeningRules } from './screening/screen.js';
import type { FetchLike } from './screening/tile.js';
import { getMapUrl } from './screening/wms.js';

/** What the page sends: the normalised geometry of one plot, never the whole file. */
export interface ScreenRequest {
  index: number;
  kind: 'point' | 'polygon';
  points?: Position[];
  polygons?: PolygonRings[];
  /** Hectares stated in the file for a point plot (the Area property), if any. */
  areaHa?: number | null;
}

export interface ScreenReply {
  index: number;
  result: ScreeningResult | null;
  /** The same GetMap request, for the page to draw the 2020 layer under the plot (manifest external.images). */
  imageUrl: string | null;
  error?: string;
}

export interface PageDeps {
  rules: ScreeningRules;
  point: PointRules;
  metresPerDegree: number;
  notice: string;
  /** Largest accepted request, in bytes of JSON (config/rules.json transport.frontEndInvokeMaxBytes). */
  maxRequestBytes: number;
  fetch: FetchLike;
  cache?: ScreeningCache;
  now?: () => number;
  /** Runs before the first SQL use (schemaGuard, D33). */
  ready?: () => Promise<unknown>;
}

export const isLonLat = (p: unknown): p is Position =>
  Array.isArray(p) &&
  p.length >= 2 &&
  typeof p[0] === 'number' &&
  typeof p[1] === 'number' &&
  Number.isFinite(p[0]) &&
  Number.isFinite(p[1]) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 90;

const isRing = (r: unknown): r is Position[] => Array.isArray(r) && r.length >= 4 && r.every(isLonLat);
export const isPolygon = (p: unknown): p is PolygonRings => Array.isArray(p) && p.length >= 1 && p.every(isRing);

/** Checks the request shape and turns it into the engine's Plot. Returns an error string for anything else. */
export function readScreenRequest(payload: unknown, maxBytes: number): Plot | string {
  const size = new TextEncoder().encode(JSON.stringify(payload ?? null)).length;
  if (size > maxBytes) return `request of ${size} bytes is over the ${maxBytes} byte limit`;
  const o = (payload ?? {}) as Partial<ScreenRequest>;
  if (!Number.isInteger(o.index) || (o.index as number) < 0) return 'index must be a non-negative integer';
  const index = o.index as number;
  if (o.kind === 'polygon') {
    if (!Array.isArray(o.polygons) || o.polygons.length === 0 || !o.polygons.every(isPolygon)) return 'polygons must be rings of [lon, lat]';
    return plot(index, 'polygon', [], o.polygons, {});
  }
  if (o.kind === 'point') {
    if (!Array.isArray(o.points) || o.points.length === 0 || !o.points.every(isLonLat)) return 'points must be [lon, lat] pairs';
    const ha = typeof o.areaHa === 'number' && Number.isFinite(o.areaHa) && o.areaHa > 0 ? o.areaHa : undefined;
    return plot(index, 'point', o.points, [], ha === undefined ? {} : { area: ha });
  }
  return 'kind must be point or polygon';
}

function plot(index: number, kind: 'point' | 'polygon', points: Position[], polygons: PolygonRings[], extra: { area?: number }): Plot {
  return {
    index,
    geometryType: kind === 'point' ? (points.length > 1 ? 'MultiPoint' : 'Point') : polygons.length > 1 ? 'MultiPolygon' : 'Polygon',
    kind,
    points,
    polygons,
    properties: extra.area === undefined ? {} : { __area: extra.area },
    minDecimals: Infinity,
    malformed: false,
  };
}

/** resolver `screen`: one plot, within the invoke budget (rules.invokeBudgetMs). */
export async function screenOne(payload: unknown, deps: PageDeps): Promise<ScreenReply> {
  const parsed = readScreenRequest(payload, deps.maxRequestBytes);
  const index = typeof (payload as ScreenRequest | null)?.index === 'number' ? (payload as ScreenRequest).index : -1;
  if (typeof parsed === 'string') return { index, result: null, imageUrl: null, error: parsed };
  const point: PointRules = { ...deps.point, areaProperty: '__area' };
  await deps.ready?.();
  const result = await screenPlot(parsed, {
    rules: deps.rules,
    point,
    metresPerDegree: deps.metresPerDegree,
    notice: deps.notice,
    fetch: deps.fetch,
    ...(deps.cache ? { cache: deps.cache } : {}),
    ...(deps.now ? { now: deps.now } : {}),
    budgetMs: deps.rules.invokeBudgetMs,
  });
  return { index: parsed.index, result, imageUrl: result ? getMapUrl(deps.rules, result.bbox, result.width, result.height) : null };
}
