// Pure logic of the Cutoff page: runs the geometry engine on the pasted or uploaded text, decides which plots go to the
// forest screening and builds one resolver request per plot (D34). No DOM and no Forge imports, so vitest covers it.
import rules from '../../../config/rules.json' with { type: 'json' };
import sample from '../../../config/sample.json' with { type: 'json' };
import { defaultEngine } from '../../../engine/bundled.js';
import { parseGeoJson, type CheckContext, type Outcome, type Plot, type Report } from '../../../engine/index.js';

export interface SetMeta {
  supplier: string;
  commodity: string;
  /** ISO 3166-1 alpha-2, upper case. */
  country: string;
  periodStart: string;
  periodEnd: string;
}

export const EMPTY_META: SetMeta = { supplier: '', commodity: '', country: '', periodStart: '', periodEnd: '' };

/** Commodities offered in the form, straight from config/rules.json (geometry.commodities). */
export const COMMODITIES: readonly string[] = rules.geometry.commodities;
export const FILE_MAX_BYTES: number = rules.geometry.limits.fileBytes;
export const INVOKE_MAX_BYTES: number = rules.transport.frontEndInvokeMaxBytes;
export const LAYER: string = rules.screening.layer;
/** The JRC layer's own forest colour (screening.forestRgba): the legend swatch is data, not decoration. */
export const FOREST_RGB = `rgb(${rules.screening.forestRgba.slice(0, 3).join(' ')})`;
export const METRES_PER_DEGREE: number = rules.geometry.metresPerDegree;

export function contextOf(meta: SetMeta): CheckContext {
  const t = (s: string) => s.trim();
  const ctx: { -readonly [K in keyof CheckContext]: CheckContext[K] } = {};
  if (t(meta.supplier)) ctx.supplier = t(meta.supplier);
  if (t(meta.commodity)) ctx.commodity = t(meta.commodity);
  if (t(meta.country)) ctx.country = t(meta.country).toUpperCase();
  if (t(meta.periodStart) || t(meta.periodEnd)) {
    ctx.productionPeriod = {
      ...(t(meta.periodStart) ? { start: t(meta.periodStart) } : {}),
      ...(t(meta.periodEnd) ? { end: t(meta.periodEnd) } : {}),
    };
  }
  return ctx;
}

export interface Checked {
  report: Report;
  /** Parsed plots by index (geometry for the map and the screening). Empty when the file did not parse. */
  plots: ReadonlyMap<number, Plot>;
}

export function checkText(text: string, meta: SetMeta): Checked {
  const report = defaultEngine().check(text, contextOf(meta));
  const parsed = parseGeoJson(text);
  const plots = new Map<number, Plot>();
  if (parsed.ok) for (const p of parsed.plots) plots.set(p.index, p);
  return { report, plots };
}

export interface ScreenRequest {
  index: number;
  kind: 'point' | 'polygon';
  points?: Plot['points'];
  polygons?: Plot['polygons'];
  areaHa?: number | null;
}

/** The request for one plot, or null when it cannot be screened (blocked geometry, nothing to screen, too large). */
export function screenRequestOf(plot: Plot, outcome: Outcome): ScreenRequest | null {
  if (outcome === 'blocked' || plot.malformed) return null;
  let req: ScreenRequest;
  if (plot.kind === 'polygon' && plot.polygons.length > 0) req = { index: plot.index, kind: 'polygon', polygons: plot.polygons };
  else if (plot.kind === 'point' && plot.points.length > 0) {
    const stated = plot.properties[rules.geometry.point.areaProperty];
    req = { index: plot.index, kind: 'point', points: plot.points, areaHa: typeof stated === 'number' ? stated : null };
  } else return null;
  return byteLength(JSON.stringify(req)) <= INVOKE_MAX_BYTES ? req : null;
}

export const byteLength = (s: string): number => new TextEncoder().encode(s).length;

/** «29» for 0.2913, «0.4» under one per cent, «0» for none: the share is read as a whole-plot signal, not a measurement. */
export function formatShare(share: number): string {
  const pct = share * 100;
  if (pct === 0) return '0';
  if (pct < 1) return pct.toFixed(1);
  return String(Math.round(pct));
}

/** Fills {name} placeholders from params; unknown names stay visible so a missing value is noticed. */
export function fill(template: string, params: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

export interface Box {
  minLon: number;
  minLat: number;
  maxLon: number;
  maxLat: number;
}

/** Bounding box of a plot's geometry (points widened by their buffer radius), for drawing before the map answers. */
export function plotBox(plot: Plot, pointRadiusM: number, metresPerDegree: number = rules.geometry.metresPerDegree): Box | null {
  let b: Box | null = null;
  const take = (lon: number, lat: number) => {
    b = b
      ? { minLon: Math.min(b.minLon, lon), minLat: Math.min(b.minLat, lat), maxLon: Math.max(b.maxLon, lon), maxLat: Math.max(b.maxLat, lat) }
      : { minLon: lon, minLat: lat, maxLon: lon, maxLat: lat };
  };
  for (const poly of plot.polygons) for (const ring of poly) for (const p of ring) take(p[0], p[1]);
  for (const p of plot.points) {
    const dLat = pointRadiusM / metresPerDegree;
    const dLon = pointRadiusM / (metresPerDegree * Math.cos((p[1] * Math.PI) / 180));
    take(p[0] - dLon, p[1] - dLat);
    take(p[0] + dLon, p[1] + dLat);
  }
  return b;
}

/** Radius in metres of the circle a point plot screens (stated Area, else the configured default). */
export function pointRadiusM(plot: Plot): number {
  const stated = plot.properties[rules.geometry.point.areaProperty];
  const ha = typeof stated === 'number' && stated > 0 ? stated : rules.geometry.point.defaultHa;
  return Math.sqrt((ha * 10_000) / Math.PI);
}

/** Projects lon/lat into a width × height frame over box (north up). */
export function projector(box: Box, width: number, height: number) {
  const sx = width / (box.maxLon - box.minLon || 1e-9);
  const sy = height / (box.maxLat - box.minLat || 1e-9);
  return (lon: number, lat: number): [number, number] => [(lon - box.minLon) * sx, (box.maxLat - lat) * sy];
}

/** SVG path of every polygon ring of a plot (even-odd fill keeps holes open). */
export function pathOf(plot: Plot, project: (lon: number, lat: number) => [number, number]): string {
  const parts: string[] = [];
  for (const poly of plot.polygons) {
    for (const ring of poly) {
      parts.push(
        ring
          .map((p, i) => {
            const [x, y] = project(p[0], p[1]);
            return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
          })
          .join(' ') + ' Z',
      );
    }
  }
  return parts.join(' ');
}

/** «Use an example plot»: synthetic shapes from config/sample.json (not real farms), so the page can be tried without a file. */
const { _note: _exampleNote, ...example } = sample.pageExample;
export const EXAMPLE = JSON.stringify(example, null, 2);
/** Key of the Jira project «Load sample» creates or reuses (config/sample.json). */
export const SAMPLE_PROJECT_KEY: string = sample.project.key;

// ---- «Save plot set» (PELAN C7): the checked set goes to the resolver in chunks of at most transport.chunkMaxBytes ----

export const CHUNK_MAX_BYTES: number = rules.transport.chunkMaxBytes;

/** The screening part of a plot's state the page keeps (structural, so model.ts does not import the components). */
export interface SavedScreen {
  result?: object | null;
  imageUrl?: string | null;
}

export interface SavePlot {
  index: number;
  label: string;
  kind: Plot['kind'];
  points: Plot['points'];
  polygons: Plot['polygons'];
  areaHa: number | null;
  findings: { check: string; outcome: Outcome; reason: string; params: Readonly<Record<string, string | number>> }[];
  screening: object | null;
}

export interface SavePlan {
  start: { supplier: string; commodity: string; country: string; periodStart: string | null; periodEnd: string | null; fileSha256: string; plotCount: number; findings: SavePlot['findings'] };
  chunks: SavePlot[][];
}

const bare = (results: Report['file']): SavePlot['findings'] =>
  results.filter((r) => r.outcome !== 'pass').map(({ check, outcome, reason, params }) => ({ check, outcome, reason, params }));

/** Builds the start request and the chunks; an error key when the set cannot be saved as it is. */
export function savePlan(checked: Checked, screens: ReadonlyMap<number, SavedScreen>, meta: SetMeta, sha256: string, maxBytes: number = CHUNK_MAX_BYTES): SavePlan | { error: 'needsMeta' | 'tooLarge' | 'empty' } {
  const ctx = contextOf(meta);
  if (!ctx.supplier || !ctx.commodity || !ctx.country) return { error: 'needsMeta' };
  if (checked.report.plots.length === 0) return { error: 'empty' };
  const chunks: SavePlot[][] = [];
  let current: SavePlot[] = [];
  let size = 0;
  const overhead = byteLength(JSON.stringify({ setId: '00000000-0000-0000-0000-000000000000', plots: [] }));
  for (const p of checked.report.plots) {
    const plot = checked.plots.get(p.index);
    const sc = screens.get(p.index);
    const item: SavePlot = {
      index: p.index,
      label: p.label,
      kind: plot?.kind ?? 'other',
      points: plot?.points ?? [],
      polygons: plot?.polygons ?? [],
      areaHa: p.areaHa,
      findings: bare(p.results),
      screening: sc?.result ? { ...sc.result, imageUrl: sc.imageUrl ?? null } : null,
    };
    const bytes = byteLength(JSON.stringify(item)) + 1;
    if (overhead + bytes > maxBytes) return { error: 'tooLarge' };
    if (current.length > 0 && overhead + size + bytes > maxBytes) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(item);
    size += bytes;
  }
  if (current.length > 0) chunks.push(current);
  return {
    start: {
      supplier: ctx.supplier,
      commodity: ctx.commodity,
      country: ctx.country,
      periodStart: ctx.productionPeriod?.start ?? null,
      periodEnd: ctx.productionPeriod?.end ?? null,
      fileSha256: sha256,
      plotCount: checked.report.plots.length,
      findings: bare(checked.report.file),
    },
    chunks,
  };
}
