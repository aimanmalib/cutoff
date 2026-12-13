// Export (PRD §4.1.5): clean GeoJSON, one file per country of production, for the user to upload to the EU Information
// System themselves — Cutoff never sends anything. Pure: the panel feeds it the linked plot sets and stored geometry.
// A plot is left out when a stored finding blocks it (or it has no usable geometry); a set is left out when a finding
// about the whole file blocks it (G8 mixed countries: the stored plots no longer carry their own country). Every omission
// is returned so the evidence summary can name it. File names, property names and decimals come from config.
import { decimalsOf } from './parse.js';
import type { Finding, Outcome, PolygonRings, Position } from './types.js';

export interface ExportRules {
  /** config/rules.json → geometry.decimals: coordinates written with at least this many digits when G3 passed. */
  readonly decimals: number;
  /** config/rules.json → decision.blockedOutcomes */
  readonly blockedOutcomes: readonly Outcome[];
  /** config/rules.json → geometry.properties (+ point.areaProperty) */
  readonly properties: { readonly country: string; readonly producer: string; readonly place: string; readonly area: string };
  /** config/rules.json → export.fileName, with {key} and {country} */
  readonly fileName: string;
}

export interface ExportSet {
  readonly id: string;
  readonly supplier: string;
  readonly commodity: string;
  readonly country: string;
  /** Findings about the whole file (not passes). */
  readonly findings: readonly Finding[];
}

export interface ExportPlot {
  readonly id: string;
  readonly setId: string;
  readonly index: number;
  readonly label: string;
  readonly kind: string;
  readonly points: readonly Position[];
  readonly polygons: readonly PolygonRings[];
  readonly areaHa: number | null;
  /** Stored findings (not passes). */
  readonly findings: readonly Finding[];
}

export interface ExportFile {
  readonly country: string;
  readonly name: string;
  /** GeoJSON text (RFC 7946 FeatureCollection). */
  readonly text: string;
  readonly plots: number;
  readonly suppliers: readonly string[];
  /** Stored plot ids in the file, in file order (the evidence summary lists them). */
  readonly plotIds: readonly string[];
}

export type OmitWhy = 'fileBlocked' | 'plotBlocked' | 'noGeometry';

export interface ExportOmission {
  readonly why: OmitWhy;
  readonly setId: string;
  readonly plotId?: string;
  readonly plotLabel?: string;
  /** The blocking finding, when there is one. */
  readonly finding?: Finding;
}

export interface ExportResult {
  readonly files: readonly ExportFile[];
  readonly omitted: readonly ExportOmission[];
}

/** Reads the export rules out of the repository config (rules.json → geometry, decision, export). */
export function exportRules(config: { geometry: unknown; decision: unknown; export: unknown }): ExportRules {
  const g = config.geometry as { decimals?: unknown; properties?: Record<string, unknown>; point?: { areaProperty?: unknown } };
  const d = config.decision as { blockedOutcomes?: unknown };
  const e = config.export as { fileName?: unknown };
  const str = (v: unknown, name: string): string => {
    if (typeof v !== 'string' || v === '') throw new Error(`config: ${name} must be a non-empty string`);
    return v;
  };
  if (typeof g.decimals !== 'number' || !Number.isInteger(g.decimals) || g.decimals < 0) throw new Error('config: geometry.decimals must be an integer');
  if (!Array.isArray(d.blockedOutcomes)) throw new Error('config: decision.blockedOutcomes must be a list');
  return {
    decimals: g.decimals,
    blockedOutcomes: d.blockedOutcomes as Outcome[],
    properties: {
      country: str(g.properties?.country, 'geometry.properties.country'),
      producer: str(g.properties?.producer, 'geometry.properties.producer'),
      place: str(g.properties?.place, 'geometry.properties.place'),
      area: str(g.point?.areaProperty, 'geometry.point.areaProperty'),
    },
    fileName: str(e.fileName, 'export.fileName'),
  };
}

/** "101.5" → "101.500000" when the plot passed G3 (its file had the digits; parsing dropped the trailing zeros). */
export function coordinateText(value: number, decimals: number, pad: boolean): string {
  const plain = String(value);
  if (!pad) return plain;
  const have = decimalsOf(plain);
  if (/e/i.test(plain)) return value.toFixed(Math.min(100, Math.max(decimals, have)));
  return have >= decimals ? plain : value.toFixed(decimals);
}

const safeName = (v: string) => v.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'shipment';

export function buildExport(issueKey: string, sets: readonly ExportSet[], plots: readonly ExportPlot[], rules: ExportRules): ExportResult {
  const blocks = (f: Finding) => rules.blockedOutcomes.includes(f.outcome);
  const omitted: ExportOmission[] = [];
  const byCountry = new Map<string, { features: string[]; suppliers: Set<string>; ids: string[] }>();
  const usable = new Map<string, ExportSet>();
  for (const set of sets) {
    const stop = set.findings.find(blocks);
    if (stop) omitted.push({ why: 'fileBlocked', setId: set.id, finding: stop });
    else usable.set(set.id, set);
  }
  const ordered = [...plots].sort((a, b) => (a.setId === b.setId ? a.index - b.index : sets.findIndex((s) => s.id === a.setId) - sets.findIndex((s) => s.id === b.setId)));
  for (const plot of ordered) {
    const set = usable.get(plot.setId);
    if (!set) continue;
    const stop = plot.findings.find(blocks);
    if (stop) {
      omitted.push({ why: 'plotBlocked', setId: set.id, plotId: plot.id, plotLabel: plot.label, finding: stop });
      continue;
    }
    const pad = !plot.findings.some((f) => f.check === 'G3');
    const geometry = geometryText(plot, rules.decimals, pad);
    if (!geometry) {
      omitted.push({ why: 'noGeometry', setId: set.id, plotId: plot.id, plotLabel: plot.label });
      continue;
    }
    const country = set.country.trim().toUpperCase();
    const props: Record<string, string | number> = {
      [rules.properties.producer]: set.supplier,
      [rules.properties.country]: country,
      [rules.properties.place]: plot.label,
    };
    // Area only for points, and only when the file stated it (G6 assumedArea = the Information System assumes 4 ha).
    if (plot.kind === 'point' && plot.areaHa !== null && !plot.findings.some((f) => f.check === 'G6' && f.reason === 'assumedArea')) {
      props[rules.properties.area] = plot.areaHa;
    }
    const bucket = byCountry.get(country) ?? { features: [], suppliers: new Set<string>(), ids: [] };
    bucket.features.push(`{"type":"Feature","properties":${JSON.stringify(props)},"geometry":${geometry}}`);
    bucket.suppliers.add(set.supplier);
    bucket.ids.push(plot.id);
    byCountry.set(country, bucket);
  }
  const files = [...byCountry.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([country, b]) => ({
      country,
      name: rules.fileName.replaceAll('{key}', safeName(issueKey)).replaceAll('{country}', safeName(country)),
      text: `{"type":"FeatureCollection","features":[\n${b.features.join(',\n')}\n]}\n`,
      plots: b.features.length,
      suppliers: [...b.suppliers].sort(),
      plotIds: b.ids,
    }));
  return { files, omitted };
}

function geometryText(plot: ExportPlot, decimals: number, pad: boolean): string | null {
  const pos = (p: Position) => `[${coordinateText(p[0], decimals, pad)},${coordinateText(p[1], decimals, pad)}]`;
  const ring = (r: readonly Position[]) => `[${r.map(pos).join(',')}]`;
  const poly = (rings: PolygonRings) => `[${rings.map(ring).join(',')}]`;
  const finite = (p: Position) => Number.isFinite(p[0]) && Number.isFinite(p[1]);
  if (plot.kind === 'point' && plot.points.length > 0 && plot.points.every(finite)) {
    return plot.points.length === 1
      ? `{"type":"Point","coordinates":${pos(plot.points[0]!)}}`
      : `{"type":"MultiPoint","coordinates":[${plot.points.map(pos).join(',')}]}`;
  }
  if (plot.kind === 'polygon' && plot.polygons.length > 0 && plot.polygons.every((rings) => rings.length > 0 && rings.every((r) => r.length > 0 && r.every(finite)))) {
    return plot.polygons.length === 1
      ? `{"type":"Polygon","coordinates":${poly(plot.polygons[0]!)}}`
      : `{"type":"MultiPolygon","coordinates":[${plot.polygons.map(poly).join(',')}]}`;
  }
  return null;
}
