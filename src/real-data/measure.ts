// PELAN N4: what the engine and the forest screening say about each sampled OpenStreetMap outline, added up into the
// summary data/real-data/ringkasan.json holds. Pure: the engine, screening results and decision rules are passed in.
import {
  CHECK_IDS,
  decide,
  SHIPMENT_OUTCOMES,
  type DecisionRules,
  type Engine,
  type Finding,
  type Report,
  type ShipmentOutcome,
} from '../../engine/index.js';
import type { Signal } from '../screening/signal.js';
import { cellOf, geoJsonOf, type Excluded, type Outline, type RealDataConfig } from './osm.js';

export interface ScreenedSignal {
  status: 'done' | 'unavailable';
  signal: Signal;
  forestShare: number | null;
}

export interface PlotRow {
  cell: string;
  /** Findings that are not a pass, as check.reason. */
  findings: string[];
  decision: ShipmentOutcome;
  signal: Signal | null;
  /** Forest share 0..1 when the map answered. */
  share: number | null;
}

/** Checks one outline the way the app checks an uploaded file with this country, commodity and period declared. */
export function checkOutline(engine: Engine, o: Outline, cfg: RealDataConfig): Report {
  return engine.check(geoJsonOf(o), { country: o.country, commodity: o.commodity, productionPeriod: cfg.productionPeriod });
}

const notPass = (r: Report): Finding[] => [...r.file, ...r.plots.flatMap((p) => p.results)].filter((f) => f.outcome !== 'pass');

/** The answer a work item would show for a shipment of this one outline (no reviewed evidence yet). */
export function rowOf(o: Outline, report: Report, screened: ScreenedSignal | null, rules: DecisionRules): PlotRow {
  const decision = decide(
    [
      {
        id: String(o.wayId),
        label: cellOf(o),
        findings: report.file.filter((f) => f.outcome !== 'pass'),
        plots: report.plots.map((p) => ({
          id: `${o.wayId}-${p.index}`,
          index: p.index,
          label: p.label,
          findings: p.results.filter((f) => f.outcome !== 'pass'),
          screening: screened ? { status: screened.status, forestShare: screened.forestShare } : null,
          evidence: [],
        })),
      },
    ],
    rules,
  );
  return {
    cell: cellOf(o),
    findings: notPass(report).map((f) => `${f.check}.${f.reason}`),
    decision: decision.outcome,
    signal: screened?.signal ?? null,
    share: screened?.forestShare ?? null,
  };
}

export interface FrameCount {
  matched: number;
  sampled: number;
}

export interface Summary {
  method: { seed: number; perCell: number; productionPeriod: { start: string; end: string }; landuse: string[] };
  /** Overpass `timestamp_osm_base` of each country's answer. */
  pulled: Record<string, string>;
  frame: Record<string, FrameCount>;
  excluded: Record<Excluded, number>;
  plots: number;
  countries: number;
  /** Plots with at least one finding of the check that is not a pass, and the reasons. */
  checks: Record<string, { plots: number; reasons: Record<string, number> }>;
  decisions: Record<ShipmentOutcome, number>;
  screening: { screened: number; forest: number; edge: number; none: number; unavailable: number; forestPct: number };
  /** Outlines at or above the forest threshold, by forest share: under 10 %, 10–50 %, over 50 %. */
  forestShare: { under10: number; from10to50: number; over50: number };
  byCell: Record<string, { plots: number; blocked: number; review: number; complete: number; forest: number }>;
}

const pct = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10);

export function summarise(
  rows: readonly PlotRow[],
  frame: Record<string, FrameCount>,
  excluded: Record<Excluded, number>,
  pulled: Record<string, string>,
  cfg: RealDataConfig,
): Summary {
  const checks: Summary['checks'] = {};
  for (const id of CHECK_IDS) {
    const hit = rows.filter((r) => r.findings.some((f) => f.startsWith(`${id}.`)));
    const reasons: Record<string, number> = {};
    for (const r of hit) for (const f of new Set(r.findings.filter((x) => x.startsWith(`${id}.`)))) reasons[f.slice(id.length + 1)] = (reasons[f.slice(id.length + 1)] ?? 0) + 1;
    checks[id] = { plots: hit.length, reasons };
  }
  const decisions = Object.fromEntries(SHIPMENT_OUTCOMES.map((o) => [o, rows.filter((r) => r.decision === o).length])) as Summary['decisions'];
  const sig = (s: Signal) => rows.filter((r) => r.signal === s).length;
  const screened = rows.filter((r) => r.signal !== null).length;
  const forest = rows.filter((r) => r.signal === 'forest').map((r) => r.share ?? 0);
  const byCell: Summary['byCell'] = {};
  for (const r of rows) {
    const c = (byCell[r.cell] ??= { plots: 0, blocked: 0, review: 0, complete: 0, forest: 0 });
    c.plots++;
    c[r.decision]++;
    if (r.signal === 'forest') c.forest++;
  }
  return {
    method: { seed: cfg.sample.seed, perCell: cfg.sample.perCell, productionPeriod: cfg.productionPeriod, landuse: cfg.landuse },
    pulled,
    frame,
    excluded,
    plots: rows.length,
    countries: new Set(Object.keys(frame).map((k) => k.split(' · ')[0])).size,
    checks,
    decisions,
    screening: { screened, forest: sig('forest'), edge: sig('edge'), none: sig('none'), unavailable: sig('unavailable'), forestPct: pct(sig('forest'), sig('forest') + sig('edge') + sig('none')) },
    forestShare: {
      under10: forest.filter((v) => v < 0.1).length,
      from10to50: forest.filter((v) => v >= 0.1 && v <= 0.5).length,
      over50: forest.filter((v) => v > 0.5).length,
    },
    byCell,
  };
}
