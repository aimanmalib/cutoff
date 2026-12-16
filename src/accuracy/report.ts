// The «Engine accuracy» block of docs/TEST-RESULTS.md, written from a measure() result (PELAN J6a). English: the judges
// read this file.
import type { Accuracy } from './measure.js';

export const BLOCK_START = '<!-- accuracy:start (scripts/ukur-ketepatan.mjs) -->';
export const BLOCK_END = '<!-- accuracy:end -->';

const VARIANT_TEXT: Readonly<Record<string, string>> = {
  polygon: 'Polygon, 6 decimals, counter-clockwise',
  'polygon-cw': 'Same polygon, clockwise',
  'polygon-fine': 'Same polygon, 9 decimals',
  multipolygon: 'MultiPolygon, two parts',
  point: 'Point with `Area` ≤ 4 ha',
  'point-no-area': 'Point without `Area` (4 ha assumed)',
  'cattle-point': 'Cattle point with `Area` > 4 ha',
  neighbours: 'Three adjoining plots of three growers (shared edges)',
  'border-edge': '0.5–2 km outside the simplified country outline',
  golden: 'Golden file `g00-clean-cocoa-ci`',
};

/** Thin-space thousands, as the rest of the docs write numbers. */
const n = (x: number) => x.toLocaleString('en-US').replace(/,/g, ' ');

/** The sentence README EN quotes; tests/ketepatan.test.ts checks the README carries these numbers. */
export function headline(a: Accuracy): { caughtReasons: string; caughtFiles: string; validBlocked: string } {
  const t = a.totals;
  return {
    caughtReasons: `${t.reasonsCaught} / ${t.reasons}`,
    caughtFiles: `${n(t.caught)} / ${n(t.planted)}`,
    validBlocked: `${a.valid.blocked.length} / ${n(a.valid.files)}`,
  };
}

const LIMIT_TEXT: Readonly<Record<string, string>> = {
  'limit:swapInsideCountry':
    'files with latitude and longitude exchanged that still land inside the declared country (where the two ranges overlap, ' +
    'e.g. Nigeria, Cameroon): no check on the file alone can see them, so they are not counted above. Verdicts:',
};

const MISS_TEXT: Readonly<Record<string, string>> = {
  'G7.outside':
    'a plot declared for a neighbouring country whose swapped coordinates fall inside that neighbour (Cameroon declared as ' +
    'Nigeria) is still Blocked, but with the «look swapped» reason: from the file alone both readings fit.',
  'G7.nearBorder':
    'a plot just outside the outline read as swapped coordinates and Blocked; fixed by deciding «near the border» first ' +
    '(golden file g07-near-border-not-swapped).',
};

function missLines(a: Accuracy): string[] {
  return a.classes
    .filter((r) => r.misses.length > 0)
    .map((r) => `\nMiss \`${r.reason}\` — ${MISS_TEXT[r.reason] ?? 'see the file ids in the table.'}`);
}

function limitLines(a: Accuracy): string[] {
  return Object.entries(a.limits).map(([k, l]) => {
    const verdicts = Object.entries(l.byOutcome).map(([o, c]) => `${c} ${o}`).join(', ');
    return `\nLimit — ${l.files} ${LIMIT_TEXT[k] ?? k} ${verdicts}.`;
  });
}

export function accuracyBlock(a: Accuracy): string {
  const h = headline(a);
  const rows = a.classes.map((r) => {
    const golden = r.golden === 0 ? '—' : `${r.goldenCaught} / ${r.golden}`;
    const over = r.outcome === 'blocked' ? '—' : String(r.overBlocked);
    const misses = r.misses.length ? ` (${r.misses.map((m) => `\`${m}\``).join(', ')})` : '';
    return `| \`${r.reason}\` | ${r.outcome} | ${r.caught} / ${r.planted}${misses} | ${golden} | ${over} |`;
  });
  const variants = Object.entries(a.valid.byVariant).map(([v, x]) => `| ${VARIANT_TEXT[v] ?? v} | ${x.files} | ${x.blocked} |`);
  const o = a.valid.byOutcome;
  const wrong = a.valid.blocked.map((b) => `- \`${b.id}\`: ${b.reasons.join(', ')}`);
  return [
    BLOCK_START,
    '## Engine accuracy (PELAN J6a)',
    '',
    `**${h.caughtReasons} failure reasons caught in every file they were planted in (${h.caughtFiles} files); ` +
      `valid plot files wrongly Blocked: ${h.validBlocked}.**`,
    '',
    `Method: \`node scripts/ukur-ketepatan.mjs\` draws a seeded corpus (seed ${a.seed}, \`config/accuracy.json\`) of SYNTHETIC plot files inside`,
    `${a.countries} producing countries, then plants each failure reason of \`config/rules.json\` → \`geometry.outcomes\` (PRD §5.3) into copies the`,
    'way it happens in real exports (truncated upload, swapped axes, projected metres, open ring, two vertices one after six decimals,',
    'a point for a large plot, the wrong country declared, a plot listed twice, two growers on the same land, statement limits, a GPS',
    'trace, no production period). A reason counts as caught only when the engine reports it with its configured outcome and the',
    'file verdict is at least that severe; it is listed as fully caught when every planted file AND every golden file of',
    '`tests/emas/` that names it agree, and no file of a non-blocking reason came back Blocked. «Inside the country» is judged on the',
    'same Natural Earth outline the engine uses, so these numbers measure the checks, not the outline. The forest screening (PRD §5.4)',
    'is not part of this run; its live measurement is H4 above. Each miss names its file and is explained under the table.',
    '`tests/ketepatan.test.ts` fails when this block is stale.',
    '',
    '| Reason | Outcome | Planted files caught | Golden files caught | Non-blocking reason, file Blocked |',
    '|---|---|---|---|---|',
    ...rows,
    ...missLines(a),
    ...limitLines(a),
    '',
    `Valid files: ${n(a.valid.files)} (${n(a.valid.plots)} plots). Plot verdicts: ${n(o.pass)} pass, ${n(o.note)} note, ${n(o.warn)} warn, ` +
      `${n(o.review)} review, ${n(o.blocked)} blocked.`,
    '',
    '| Valid file | Files | Blocked |',
    '|---|---|---|',
    ...variants,
    ...(wrong.length ? ['', 'Wrongly Blocked:', ...wrong] : []),
    BLOCK_END,
  ].join('\n');
}
