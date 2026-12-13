// Runs every check on one plot file and assembles the report the app and the demo site show.
import { Borders, type BorderData } from './borders.js';
import { CHECKS, NEEDS_SOUND_GEOMETRY } from './checks/index.js';
import { labelOf, type Env } from './checks/common.js';
import { parseGeoJson, type Parsed } from './parse.js';
import { geometryRules, type GeometryRules } from './rules.js';
import {
  CHECK_IDS,
  OUTCOMES,
  worst,
  type CheckContext,
  type CheckId,
  type CheckResult,
  type Citation,
  type Finding,
  type Outcome,
  type Plot,
  type PlotReport,
  type Report,
} from './types.js';

/** The part of config/sources.json the engine reads. */
export interface SourcesConfig {
  readonly checks: Readonly<Record<string, { readonly basis: string; readonly cite: readonly Citation[] }>>;
}

export interface EngineConfig {
  /** config/rules.json → geometry */
  readonly rules: unknown;
  /** config/sources.json */
  readonly sources: SourcesConfig;
  /** data/borders-ne50m.json */
  readonly borders: BorderData;
}

export interface Engine {
  readonly rules: GeometryRules;
  /** Checks GeoJSON text as uploaded or pasted. */
  check(text: string, context?: CheckContext): Report;
}

/** Adds the citation config/sources.json gives a check (also used for findings read back from storage). */
export function citer(sources: SourcesConfig): (f: Finding) => CheckResult {
  return (f) => {
    const src = sources.checks[f.check];
    return { ...f, basis: src?.basis === 'official' ? 'official' : 'good-practice', cite: src?.cite ?? [] };
  };
}

export function createEngine(config: EngineConfig): Engine {
  const rules = geometryRules(config.rules);
  const borders = new Borders(config.borders, rules.metresPerDegree);
  const cite = citer(config.sources);
  return {
    rules,
    check(text, context = {}) {
      return report(parseGeoJson(text), { rules, borders, context }, cite);
    },
  };
}

const order = (a: Finding, b: Finding) => CHECK_IDS.indexOf(a.check) - CHECK_IDS.indexOf(b.check);

function report(parsed: Parsed, env: Env, cite: (f: Finding) => CheckResult): Report {
  if (!parsed.ok) {
    const file = [cite(parsed.finding)];
    return { outcome: 'blocked', file, plots: [], counts: countOf([]) };
  }
  const { plots, bytes } = parsed;
  const fileFindings: Finding[] = [{ check: 'G1', outcome: 'pass', reason: 'fileOk', params: { features: plots.length } }];
  const byPlot = new Map<number, Finding[]>();
  const sound: Plot[] = [];

  for (const check of CHECKS) {
    if (check.scope === 'file') fileFindings.push(...check.run({ plots, bytes }, env));
  }
  for (const plot of plots) {
    const found: Finding[] = [];
    for (const check of CHECKS) {
      if (check.scope !== 'plot' || NEEDS_SOUND_GEOMETRY.has(check.id)) continue;
      found.push(...check.run(plot, env));
    }
    const isSound = found.every((f) => f.outcome !== 'blocked');
    if (isSound) {
      sound.push(plot);
      for (const check of CHECKS) {
        if (check.scope === 'plot' && NEEDS_SOUND_GEOMETRY.has(check.id)) found.push(...check.run(plot, env));
      }
    }
    byPlot.set(plot.index, found);
  }
  for (const check of CHECKS) {
    if (check.scope !== 'set') continue;
    const hits = check.run(sound, env);
    for (const plot of sound) {
      byPlot.get(plot.index)!.push(...(hits.get(plot.index) ?? [{ check: check.id, outcome: 'pass', reason: 'ok', params: {} }]));
    }
  }

  const plotReports: PlotReport[] = plots.map((plot) => {
    const results = byPlot.get(plot.index)!.sort(order).map(cite);
    return {
      index: plot.index,
      label: labelOf(plot, env),
      outcome: worst(results.map((r) => r.outcome)),
      areaHa: areaOf(results),
      results,
    };
  });
  const file = fileFindings.sort(order).map(cite);
  const outcome = worst([...file.map((r) => r.outcome), ...plotReports.map((p) => p.outcome)]);
  return { outcome, file, plots: plotReports, counts: countOf(plotReports.map((p) => p.outcome)) };
}

function areaOf(results: readonly CheckResult[]): number | null {
  const g5 = results.find((r) => r.check === ('G5' satisfies CheckId));
  const ha = g5?.params.ha;
  return typeof ha === 'number' ? ha : null;
}

function countOf(outcomes: readonly Outcome[]): Record<Outcome, number> {
  const counts = Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Record<Outcome, number>;
  for (const o of outcomes) counts[o] += 1;
  return counts;
}
