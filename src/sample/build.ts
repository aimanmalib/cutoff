// The one-click sample (PRD §5.7): six fictional suppliers' plot files drawn from a seed (config/sample.json → data), checked
// by the real engine, with the 2020 forest screening fetched once by scripts/jana-contoh.mjs and stored dated. Pure: the
// script writes the result to data/sample.json, «Load sample» stores it, and docs/JUDGES.md prints numbers read from it.
import { createHash } from 'node:crypto';
import { decide, parseGeoJson, type DecisionRules, type Engine, type Finding, type OtherPlot, type Plot, type PolygonRings, type Position } from '../../engine/index.js';
import type { StoredScreening } from '../storage/shipment-store.js';
import type { SampleData, SamplePlot, SampleSet } from './types.js';

export type { SampleData, SamplePlot, SampleSet, SampleShipment } from './types.js';

export interface SupplierSpec {
  key: string;
  name: string;
  country: string;
  commodity: string;
  centre: [number, number];
  plots: number;
  prefix: string;
  period: [string, string];
  decimals?: number;
  defects?: {
    pointPlot?: { at: number; areaHa: number };
    selfCrossing?: { at: number };
    forest?: { at: number; centre: [number, number] };
    overlap?: { at: number; with: string; plot: number; shiftM: number };
    swapped?: boolean;
  };
}

export interface SampleSpec {
  seed: number;
  exporter: string;
  plotHa: { min: number; max: number };
  spacingM: number;
  suppliers: SupplierSpec[];
  shipments: { ref: string; summary: string; sets: string[]; quantityKg: number }[];
}

/** Stored 2020 screening per plot label; `shape` is the geometry key, so a moved shape is screened again. */
export type ScreeningBook = Record<string, { shape: string; screening: StoredScreening }>;

export interface Unscreened {
  label: string;
  shape: string;
  plot: Plot;
}

export interface BuildEnv {
  engine: Engine;
  decision: DecisionRules;
  metresPerDegree: number;
  /** Plot outcomes that are not screened (decision.blockedOutcomes): the map is never asked about a blocked plot. */
  skipScreening: readonly string[];
}

/** mulberry32: small, seedable, the same on every runtime. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number];
interface Drawn {
  label: string;
  geometry: { type: 'Polygon'; ring: Pt[] } | { type: 'Point'; at: Pt; areaHa: number };
}

/** A simple polygon of about `ha` hectares around a centre: angles stay in order, so the ring never crosses itself. */
function blob(centre: Pt, ha: number, rnd: () => number, mpd: number): Pt[] {
  const n = 7 + Math.floor(rnd() * 4);
  const r0 = Math.sqrt((ha * 10_000) / Math.PI);
  const ring: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const angle = ((k + (rnd() - 0.5) * 0.5) / n) * 2 * Math.PI;
    const r = r0 * (0.85 + rnd() * 0.3);
    ring.push(offset(centre, r * Math.cos(angle), r * Math.sin(angle), mpd));
  }
  return [...ring, ring[0]!];
}

const offset = (c: Pt, eastM: number, northM: number, mpd: number): Pt => [c[0] + eastM / (mpd * Math.cos((c[1] * Math.PI) / 180)), c[1] + northM / mpd];

function draw(s: SupplierSpec, spec: SampleSpec, rnd: () => number, mpd: number, drawn: Map<string, Drawn[]>): Drawn[] {
  const out: Drawn[] = [];
  for (let i = 0; i < s.plots; i++) {
    const label = `${s.prefix}${String(i + 1).padStart(3, '0')}`;
    const ha = spec.plotHa.min + rnd() * (spec.plotHa.max - spec.plotHa.min);
    const centre = offset(s.centre, ((i % 3) - 1) * spec.spacingM, (Math.floor(i / 3) - 1) * spec.spacingM, mpd);
    const d = s.defects ?? {};
    if (d.pointPlot?.at === i) out.push({ label, geometry: { type: 'Point', at: centre, areaHa: d.pointPlot.areaHa } });
    else if (d.selfCrossing?.at === i) {
      const [a, b, c, e] = [offset(centre, -90, -60, mpd), offset(centre, 90, -60, mpd), offset(centre, 90, 60, mpd), offset(centre, -90, 60, mpd)];
      out.push({ label, geometry: { type: 'Polygon', ring: [a, c, b, e, a] } }); // a→c and b→e cross: a bow tie
    } else if (d.forest?.at === i) out.push({ label, geometry: { type: 'Polygon', ring: blob(d.forest.centre, ha, rnd, mpd) } });
    else if (d.overlap?.at === i) {
      const other = drawn.get(d.overlap.with)?.[d.overlap.plot]?.geometry;
      if (other?.type !== 'Polygon') throw new Error(`overlap: ${d.overlap.with} plot ${d.overlap.plot} is not a drawn polygon`);
      const shift = d.overlap.shiftM;
      out.push({ label, geometry: { type: 'Polygon', ring: other.ring.map((p) => offset(p, shift, 0, mpd)) } });
    } else out.push({ label, geometry: { type: 'Polygon', ring: blob(centre, ha, rnd, mpd) } });
  }
  return out;
}

/** The supplier's file as text: coordinates written with exactly `decimals` digits (the G3 check reads the text). */
function fileText(s: SupplierSpec, plots: Drawn[]): string {
  const digits = s.decimals ?? 6;
  const pos = (p: Pt) => (s.defects?.swapped ? [p[1], p[0]] : p).map((v) => v.toFixed(digits)).join(', ');
  const features = plots.map((p) => {
    const props: Record<string, unknown> = { ProducerName: s.name, ProducerCountry: s.country, ProductionPlace: p.label };
    if (p.geometry.type === 'Point') props.Area = p.geometry.areaHa;
    const coords = p.geometry.type === 'Point' ? `[${pos(p.geometry.at)}]` : `[[${p.geometry.ring.map((q) => `[${pos(q)}]`).join(', ')}]]`;
    return `    {"type": "Feature", "properties": ${JSON.stringify(props)}, "geometry": {"type": "${p.geometry.type}", "coordinates": ${coords}}}`;
  });
  return `{"type": "FeatureCollection", "features": [\n${features.join(',\n')}\n]}\n`;
}

/** Geometry key of a plot (what the screening depends on). */
export function shapeKey(p: Pick<Plot, 'kind' | 'points' | 'polygons'>, areaHa: unknown): string {
  return createHash('sha256').update(JSON.stringify([p.kind, p.points, p.polygons, areaHa ?? null])).digest('hex').slice(0, 16);
}

const bare = (r: readonly Finding[]): Finding[] => r.filter((f) => f.outcome !== 'pass').map(({ check, outcome, reason, params }) => ({ check, outcome, reason, params }));

/** The sample, plus every plot that still needs a 2020 screening (the script fetches those, then builds again). */
export function buildSample(spec: SampleSpec, book: ScreeningBook, env: BuildEnv): { data: SampleData; unscreened: Unscreened[]; files: Record<string, string> } {
  const rnd = random(spec.seed);
  const drawn = new Map<string, Drawn[]>();
  const others: OtherPlot[] = [];
  const sets: SampleSet[] = [];
  const unscreened: Unscreened[] = [];
  const files: Record<string, string> = {};
  for (const s of spec.suppliers) {
    const plots = draw(s, spec, rnd, env.metresPerDegree, drawn);
    drawn.set(s.key, plots);
    const text = (files[s.key] = fileText(s, plots));
    const report = env.engine.check(text, { commodity: s.commodity, country: s.country, supplier: s.name, productionPeriod: { start: s.period[0], end: s.period[1] }, others });
    const parsed = parseGeoJson(text);
    if (!parsed.ok) throw new Error(`${s.key}: generated file does not parse`);
    const set: SampleSet = {
      key: s.key,
      supplier: s.name,
      commodity: s.commodity,
      country: s.country,
      periodStart: s.period[0],
      periodEnd: s.period[1],
      fileSha256: createHash('sha256').update(text).digest('hex'),
      findings: bare(report.file),
      plots: report.plots.map((r) => {
        const plot = parsed.plots[r.index]!;
        const shape = shapeKey(plot, plot.properties.Area);
        const kept = book[r.label];
        const screen = !env.skipScreening.includes(r.outcome);
        if (screen && kept?.shape !== shape) unscreened.push({ label: r.label, shape, plot });
        return {
          index: r.index,
          label: r.label,
          kind: plot.kind,
          points: plot.points as Position[],
          polygons: plot.polygons as PolygonRings[],
          areaHa: r.areaHa,
          findings: bare(r.results),
          screening: screen && kept?.shape === shape ? kept.screening : null,
        };
      }),
    };
    sets.push(set);
    for (const p of parsed.plots) if (p.kind === 'polygon') others.push({ supplier: s.name, label: String(p.properties.ProductionPlace ?? ''), polygons: p.polygons });
  }
  const shipments = spec.shipments.map((sh) => {
    const linked = sh.sets.map((k) => sets.find((x) => x.key === k) ?? fail(`shipment ${sh.ref}: no supplier ${k}`));
    const d = decide(
      linked.map((x) => ({ id: x.key, label: x.supplier, findings: x.findings, plots: x.plots.map((p) => ({ id: p.label, index: p.index, label: p.label, findings: p.findings, screening: p.screening, evidence: [] })) })),
      env.decision,
    );
    return { ...sh, decision: d.outcome, because: [...new Set(d.reasons.map((r) => r.check ?? r.code))] };
  });
  return { data: { exporter: spec.exporter, sets, shipments }, unscreened, files };
}

const fail = (msg: string): never => {
  throw new Error(msg);
};
