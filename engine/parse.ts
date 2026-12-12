// Reads an uploaded plot file into normalised plots. Failures here are check G1 (format), reported once for the file.
import type { Finding, Plot, PolygonRings, Position } from './types.js';

export type Parsed =
  | { readonly ok: true; readonly plots: readonly Plot[]; readonly bytes: number }
  | { readonly ok: false; readonly finding: Finding; readonly bytes: number };

/** Decimal digits as written, e.g. "101.500000" → 6, "1.5e-3" → 4, "12" → 0. */
export function decimalsOf(text: string): number {
  const m = /^-?\d*(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(text.trim());
  if (!m) return 0;
  return Math.max(0, (m[1]?.length ?? 0) - Number(m[2] ?? 0));
}

const utf8Bytes = (text: string): number => new TextEncoder().encode(text).length;

const fail = (reason: string, params: Finding['params'], bytes: number): Parsed => ({
  ok: false,
  bytes,
  finding: { check: 'G1', outcome: 'blocked', reason, params },
});

/**
 * Parses GeoJSON text. Accepts a FeatureCollection, a single Feature or a bare geometry (wrapped as one feature).
 * Where the runtime exposes number source text (JSON.parse source access), decimals are counted as written; otherwise
 * from the shortest form of the number, which drops trailing zeros.
 */
export function parseGeoJson(text: string): Parsed {
  const bytes = utf8Bytes(text);
  const written = new WeakMap<object, number>();
  let root: unknown;
  try {
    root = JSON.parse(text, function (this: unknown, _key: string, value: unknown, context?: { source?: string }) {
      if (typeof value === 'number' && Array.isArray(this)) {
        const d = decimalsOf(context?.source ?? String(value));
        const prev = written.get(this);
        written.set(this, prev === undefined ? d : Math.min(prev, d));
      }
      return value;
    } as (key: string, value: unknown) => unknown);
  } catch (err) {
    return fail('invalidJson', { detail: err instanceof Error ? err.message : String(err) }, bytes);
  }
  const features = featuresOf(root);
  if (features === null) return fail('notGeoJson', {}, bytes);
  if (features.length === 0) return fail('noFeatures', {}, bytes);
  return { ok: true, bytes, plots: features.map((f, i) => toPlot(f, i, written)) };
}

/** Same as parseGeoJson for an object already in memory (backend re-checks, Rovo actions). */
export function parseObject(root: unknown): Parsed {
  return parseGeoJson(JSON.stringify(root));
}

interface RawFeature {
  readonly geometry: unknown;
  readonly properties: Record<string, unknown>;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function featuresOf(root: unknown): RawFeature[] | null {
  if (!isObject(root)) return null;
  const props = (f: Record<string, unknown>) => (isObject(f.properties) ? f.properties : {});
  if (root.type === 'FeatureCollection') {
    if (!Array.isArray(root.features)) return null;
    return root.features.map((f) => (isObject(f) ? { geometry: f.geometry, properties: props(f) } : { geometry: null, properties: {} }));
  }
  if (root.type === 'Feature') return [{ geometry: root.geometry, properties: props(root) }];
  if (typeof root.type === 'string' && 'coordinates' in root) return [{ geometry: root, properties: {} }];
  return null;
}

const isPosition = (v: unknown): v is Position =>
  Array.isArray(v) && v.length >= 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
const isRing = (v: unknown): v is Position[] => Array.isArray(v) && v.every(isPosition);
const isPolygon = (v: unknown): v is Position[][] => Array.isArray(v) && v.length > 0 && v.every(isRing);

function toPlot(f: RawFeature, index: number, written: WeakMap<object, number>): Plot {
  const g = isObject(f.geometry) ? f.geometry : {};
  const type = typeof g.type === 'string' ? g.type : 'none';
  const c = g.coordinates;
  let points: Position[] = [];
  let polygons: PolygonRings[] = [];
  let malformed = false;
  let kind: Plot['kind'] = 'other';
  if (type === 'Point') {
    kind = 'point';
    if (isPosition(c)) points = [c];
    else malformed = true;
  } else if (type === 'MultiPoint') {
    kind = 'point';
    if (Array.isArray(c) && c.length > 0 && c.every(isPosition)) points = c;
    else malformed = true;
  } else if (type === 'Polygon') {
    kind = 'polygon';
    if (isPolygon(c)) polygons = [c];
    else malformed = true;
  } else if (type === 'MultiPolygon') {
    kind = 'polygon';
    if (Array.isArray(c) && c.length > 0 && c.every(isPolygon)) polygons = c;
    else malformed = true;
  }
  const all = kind === 'point' ? points : polygons.flat(2);
  let minDecimals = Infinity;
  for (const p of all) minDecimals = Math.min(minDecimals, written.get(p) ?? 0);
  return {
    index,
    geometryType: type,
    kind,
    points,
    polygons,
    properties: f.properties,
    minDecimals: Number.isFinite(minDecimals) ? minDecimals : 0,
    malformed,
  };
}
