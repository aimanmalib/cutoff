// Builders for synthetic plot files. Coordinates are written with six decimals unless a test says otherwise, so only the
// check under test fails. All places are invented; positions are chosen inside the named country.
import { defaultEngine } from '../../engine/bundled.js';
import type { CheckContext, CheckId, CheckResult, Report } from '../../engine/index.js';

type Coords = number | Coords[];
export interface FeatureSpec {
  type: string;
  coordinates: Coords;
  properties?: Record<string, unknown>;
}

const fmt = (c: Coords, digits: number): string =>
  Array.isArray(c) ? `[${c.map((x) => fmt(x, digits)).join(',')}]` : c.toFixed(digits);

export function geojson(features: FeatureSpec[], digits = 6): string {
  const parts = features.map(
    (f) =>
      `{"type":"Feature","properties":${JSON.stringify(f.properties ?? {})},"geometry":{"type":"${f.type}","coordinates":${fmt(f.coordinates, digits)}}}`,
  );
  return `{"type":"FeatureCollection","features":[${parts.join(',')}]}`;
}

/** Closed square ring, south-west corner (x, y), side d degrees. */
export const square = (x: number, y: number, d: number): number[][] => [[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]];
export const polygon = (x: number, y: number, d: number, properties?: Record<string, unknown>): FeatureSpec => ({
  type: 'Polygon',
  coordinates: [square(x, y, d)],
  ...(properties ? { properties } : {}),
});
export const point = (x: number, y: number, properties?: Record<string, unknown>): FeatureSpec => ({
  type: 'Point',
  coordinates: [x, y],
  ...(properties ? { properties } : {}),
});

/** Somewhere in central Côte d'Ivoire (cocoa) and in the State of São Paulo, Brazil. */
export const CI = { x: -5.3, y: 6.8 };
export const BR = { x: -49.0, y: -22.7 };

export const base: CheckContext = {
  commodity: 'cocoa',
  country: 'CI',
  productionPeriod: { start: '2026-03-01', end: '2026-06-30' },
  supplier: 'Supplier A (fictional)',
};

export const check = (text: string, context: CheckContext = base): Report => defaultEngine().check(text, context);

export function result(report: Report, plot: number, id: CheckId): CheckResult[] {
  const p = report.plots[plot];
  if (!p) throw new Error(`no plot ${plot}`);
  return p.results.filter((r) => r.check === id);
}

export const fileResult = (report: Report, id: CheckId): CheckResult[] => report.file.filter((r) => r.check === id);

/** "outcome:reason" of the single result of a check on a plot. */
export function verdict(report: Report, plot: number, id: CheckId): string {
  return result(report, plot, id).map((r) => `${r.outcome}:${r.reason}`).join(' ');
}
export const fileVerdict = (report: Report, id: CheckId): string =>
  fileResult(report, id).map((r) => `${r.outcome}:${r.reason}`).join(' ');
