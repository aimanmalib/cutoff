// Engine accuracy (PELAN J6a, PRD §3 H3): runs the geometry engine over the seeded corpus and the golden files and counts
// (1) every failure reason of PRD §5.3 caught in the files it was planted in, and (2) valid plots wrongly Blocked.
// Pure: no file system; src/accuracy/node.ts feeds it and writes the result.
import { OUTCOMES, type CheckContext, type Engine, type Outcome, type Report } from '../../engine/index.js';
import { anchorsFor, textOf, validSamples, type Kit, type Sample, type Variant } from './corpus.js';
import { casesFor, countryCases, LIMIT_SWAP, type Case } from './mutations.js';

export interface GoldenFile {
  readonly name: string;
  readonly text: string;
  readonly context: CheckContext;
  /** Failing `check.reason` keys the reviewed <name>.expect.json lists. */
  readonly expected: readonly string[];
}

export interface ClassRow {
  readonly reason: string;
  readonly outcome: Outcome;
  readonly planted: number;
  readonly caught: number;
  /** Planted files of a non-blocking reason that came back Blocked anyway. */
  readonly overBlocked: number;
  readonly golden: number;
  readonly goldenCaught: number;
  /** Up to five ids of missed or over-blocked files, for the report. */
  readonly misses: readonly string[];
}

export interface Accuracy {
  readonly seed: number;
  readonly countries: number;
  readonly valid: {
    readonly files: number;
    readonly plots: number;
    readonly byOutcome: Readonly<Record<Outcome, number>>;
    readonly byVariant: Readonly<Record<string, { readonly files: number; readonly blocked: number }>>;
    readonly blocked: readonly { readonly id: string; readonly reasons: readonly string[] }[];
  };
  readonly classes: readonly ClassRow[];
  /** Planted failures no file check can see (swapped axes that land back inside the declared country), by verdict. */
  readonly limits: Readonly<Record<string, { readonly files: number; readonly byOutcome: Readonly<Partial<Record<Outcome, number>>> }>>;
  readonly totals: { readonly reasons: number; readonly reasonsCaught: number; readonly planted: number; readonly caught: number; readonly overBlocked: number };
}

const rank = (o: Outcome) => OUTCOMES.indexOf(o);

/** Every failing `check.reason` in a report, with its outcome. */
export function findings(report: Report): Map<string, Outcome> {
  const out = new Map<string, Outcome>();
  for (const r of [...report.file, ...report.plots.flatMap((p) => p.results)]) {
    if (r.outcome !== 'pass') out.set(`${r.check}.${r.reason}`, r.outcome);
  }
  return out;
}

/** Caught = the reason is reported with its configured outcome and the file verdict is at least that severe. */
export function caught(report: Report, key: string, outcome: Outcome): boolean {
  return findings(report).get(key) === outcome && rank(report.outcome) >= rank(outcome);
}

export function corpus(kit: Kit): { valid: Sample[]; cases: Case[] } {
  const valid: Sample[] = [];
  const perCountry = new Map<string, Sample[]>();
  for (const country of kit.cfg.countries) {
    const anchors = anchorsFor(kit, country, kit.cfg.anchorsPerCountry);
    const own = anchors.flatMap((a, n) => validSamples(kit, country, a, n));
    perCountry.set(country, own);
    valid.push(...own);
  }
  const cases = valid.flatMap((s) => casesFor(s, kit));
  kit.cfg.countries.forEach((country, k) => {
    const next = perCountry.get(kit.cfg.countries[(k + 1) % kit.cfg.countries.length]!)?.find((s) => s.variant === 'polygon');
    const own = perCountry.get(country)!.filter((s) => s.variant === 'polygon');
    cases.push(...countryCases(kit, country, own, next));
  });
  return { valid, cases };
}

export function measure(engine: Engine, kit: Kit, outcomes: Readonly<Record<string, Readonly<Record<string, string>>>>, golden: readonly GoldenFile[]): Accuracy {
  const { valid, cases } = corpus(kit);
  const byOutcome = Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Record<Outcome, number>;
  const byVariant: Record<string, { files: number; blocked: number }> = {};
  const blocked: { id: string; reasons: string[] }[] = [];
  let plots = 0;
  const g00 = golden.filter((g) => g.expected.length === 0);
  const validRuns: { id: string; variant: Variant | 'golden'; report: Report }[] = [
    ...valid.map((s) => ({ id: s.id, variant: s.variant, report: engine.check(textOf(s), s.context) })),
    ...g00.map((g) => ({ id: g.name, variant: 'golden' as const, report: engine.check(g.text, g.context) })),
  ];
  for (const { id, variant, report } of validRuns) {
    plots += report.plots.length;
    for (const p of report.plots) byOutcome[p.outcome] += 1;
    const v = (byVariant[variant] ??= { files: 0, blocked: 0 });
    v.files += 1;
    if (report.outcome === 'blocked') {
      v.blocked += 1;
      blocked.push({ id, reasons: [...findings(report)].filter(([, o]) => o === 'blocked').map(([k]) => k) });
    }
  }

  const goldenRuns = golden.map((g) => ({ g, report: engine.check(g.text, g.context) }));
  const classes: ClassRow[] = [];
  for (const [check, table] of Object.entries(outcomes)) {
    for (const [reason, raw] of Object.entries(table)) {
      const key = `${check}.${reason}`;
      const outcome = raw as Outcome;
      const mine = cases.filter((c) => c.expect === key);
      const misses: string[] = [];
      let hit = 0;
      let over = 0;
      for (const c of mine) {
        const report = engine.check(c.text, c.context);
        const ok = caught(report, key, outcome);
        const tooHard = outcome !== 'blocked' && report.outcome === 'blocked';
        if (ok) hit += 1;
        if (tooHard) over += 1;
        if ((!ok || tooHard) && misses.length < 5) misses.push(c.id);
      }
      const gs = goldenRuns.filter(({ g }) => g.expected.includes(key));
      classes.push({
        reason: key, outcome, planted: mine.length, caught: hit, overBlocked: over, misses,
        golden: gs.length, goldenCaught: gs.filter(({ report }) => caught(report, key, outcome)).length,
      });
    }
  }
  const limits: Record<string, { files: number; byOutcome: Partial<Record<Outcome, number>> }> = {};
  for (const c of cases.filter((x) => x.expect === LIMIT_SWAP)) {
    const l = (limits[c.expect] ??= { files: 0, byOutcome: {} });
    const o = engine.check(c.text, c.context).outcome;
    l.files += 1;
    l.byOutcome[o] = (l.byOutcome[o] ?? 0) + 1;
  }
  const sum = (f: (r: ClassRow) => number) => classes.reduce((a, r) => a + f(r), 0);
  return {
    seed: kit.cfg.seed,
    countries: kit.cfg.countries.length,
    valid: { files: validRuns.length, plots, byOutcome, byVariant, blocked },
    classes,
    limits,
    totals: {
      reasons: classes.length,
      reasonsCaught: classes.filter((r) => r.planted > 0 && r.caught === r.planted && r.goldenCaught === r.golden && r.overBlocked === 0).length,
      planted: sum((r) => r.planted),
      caught: sum((r) => r.caught),
      overBlocked: sum((r) => r.overBlocked),
    },
  };
}
