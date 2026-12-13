// «Numbers you should see» (docs/JUDGES.md, PRD §5.7, H2): read from data/sample.json, never typed by hand.
// scripts/jana-contoh.mjs writes the table between the markers; tests/sample/build.test.ts rejects a table that differs.
import type { SampleData } from './build.js';

export const TABLE_START = '<!-- numbers:start (scripts/jana-contoh.mjs) -->';
export const TABLE_END = '<!-- numbers:end -->';

const WORDS = { complete: 'Evidence complete', review: 'Needs review', blocked: 'Blocked' } as const;
const CODES: Record<string, string> = {
  noLink: 'no plot set',
  screeningMissing: 'not screened',
  screeningUnavailable: 'map unavailable',
  forestNoEvidence: 'forest in 2020, no evidence yet',
};

export interface SampleNumbers {
  suppliers: number;
  plotSets: number;
  plots: number;
  countries: string[];
  commodities: string[];
  shipments: number;
  byDecision: Record<keyof typeof WORDS, number>;
  forestPlots: number;
  blockedPlots: number;
}

export function sampleNumbers(data: SampleData, blockedOutcomes: readonly string[], forestSharePct: number): SampleNumbers {
  const plots = data.sets.flatMap((s) => s.plots);
  const byDecision = { complete: 0, review: 0, blocked: 0 };
  for (const s of data.shipments) byDecision[s.decision]++;
  return {
    suppliers: new Set(data.sets.map((s) => s.supplier)).size,
    plotSets: data.sets.length,
    plots: plots.length,
    countries: [...new Set(data.sets.map((s) => s.country))].sort(),
    commodities: [...new Set(data.sets.map((s) => s.commodity))].sort(),
    shipments: data.shipments.length,
    byDecision,
    forestPlots: plots.filter((p) => p.screening?.forestShare != null && p.screening.forestShare * 100 >= forestSharePct).length,
    blockedPlots: plots.filter((p) => p.findings.some((f) => blockedOutcomes.includes(f.outcome))).length,
  };
}

/** The Markdown block docs/JUDGES.md carries between TABLE_START and TABLE_END. `titles` = locales/en.json checks.<id>.title, so a reason reads «G7 Inside the country of production». */
export function judgesTable(data: SampleData, n: SampleNumbers, titles: Readonly<Record<string, string>>): string {
  const setOf = new Map(data.sets.map((s) => [s.key, s]));
  const rows = data.shipments.map((sh, i) => {
    const sets = sh.sets.map((k) => setOf.get(k)!);
    const plots = sets.reduce((sum, s) => sum + s.plots.length, 0);
    const why = sh.because.length ? sh.because.map((c) => CODES[c] ?? (titles[c] ? `${c} ${titles[c]}` : c)).join(', ') : '—';
    return `| ${i + 1} | ${sh.summary} (${sh.ref}) | ${sets.map((s) => `${s.supplier}, ${s.country}`).join('; ')} | ${plots} | **${WORDS[sh.decision]}** | ${why} |`;
  });
  return [
    TABLE_START,
    `| What | Count |`,
    `|---|---|`,
    `| Suppliers (all fictional) | ${n.suppliers} |`,
    `| Plot sets | ${n.plotSets} |`,
    `| Plots | ${n.plots} |`,
    `| Countries | ${n.countries.length} (${n.countries.join(', ')}) |`,
    `| Commodities | ${n.commodities.length} (${n.commodities.join(', ')}) |`,
    `| Shipment work items | ${n.shipments} |`,
    `| Evidence complete / Needs review / Blocked | ${n.byDecision.complete} / ${n.byDecision.review} / ${n.byDecision.blocked} |`,
    `| Plots with forest on 31 Dec 2020 | ${n.forestPlots} |`,
    `| Plots blocked by a geometry check | ${n.blockedPlots} |`,
    '',
    `| # | Shipment | Plot sets | Plots | Decision | Because |`,
    `|---|---|---|---|---|---|`,
    ...rows,
    TABLE_END,
  ].join('\n');
}
