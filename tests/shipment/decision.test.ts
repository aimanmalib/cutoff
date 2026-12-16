// PRD §5.5 truth table: the three shipment outcomes and every kind of reason. Rules come from config/rules.json so a change
// there is tested as shipped; the fixtures are frozen synthetic plots, not owner data.
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import { decide, decisionRules, followUps, type DecisionPlot, type DecisionSet, type Finding } from '../../engine/index.js';

const R = decisionRules(rules.decision, rules.screening.evidenceSharePct);
const f = (check: Finding['check'], outcome: Finding['outcome'], reason = 'x'): Finding => ({ check, outcome, reason, params: {} });
const done = (share: number) => ({ status: 'done' as const, forestShare: share });
const plot = (over: Partial<DecisionPlot> = {}, i = 0): DecisionPlot => ({
  id: `p${i}`,
  index: i,
  label: `Plot ${i + 1}`,
  findings: [],
  screening: done(0),
  evidence: [],
  ...over,
});
const set = (plots: DecisionPlot[], findings: Finding[] = []): DecisionSet => ({ id: 's1', label: 'Set A', findings, plots });
const reviewed = [{ reviewer: 'acc-1', at: '2026-12-13T08:00:00.000Z' }];

describe('decision §5.5', () => {
  it('no linked plot set = Blocked, compliance acts', () => {
    const d = decide([], R);
    expect(d.outcome).toBe('blocked');
    expect(d.reasons).toEqual([{ code: 'noLink', outcome: 'blocked', actor: 'compliance' }]);
  });

  it.each(['G1', 'G2', 'G4', 'G5', 'G7', 'G8', 'G11'] as const)('a blocked %s finding = Blocked', (check) => {
    const d = decide([set([plot({ findings: [f(check, 'blocked')], screening: null })])], R);
    expect(d.outcome).toBe('blocked');
    expect(d.reasons[0]).toMatchObject({ code: 'check', check, outcome: 'blocked', plotLabel: 'Plot 1' });
  });

  it('a file-level blocked finding (G8 mixed countries) blocks without a plot', () => {
    const d = decide([set([plot()], [f('G8', 'blocked', 'mixedCountries')])], R);
    expect(d.outcome).toBe('blocked');
    expect(d.reasons[0]).toMatchObject({ check: 'G8', setLabel: 'Set A' });
    expect(d.reasons[0]!.plotId).toBeUndefined();
  });

  it.each([
    ['G3', 'warn'],
    ['G9', 'warn'],
    ['G10', 'review'],
    ['G13', 'review'],
  ] as const)('a %s %s finding = Needs review', (check, outcome) => {
    const d = decide([set([plot({ findings: [f(check, outcome)] })])], R);
    expect(d.outcome).toBe('review');
    expect(d.reasons).toHaveLength(1);
    expect(d.reasons[0]).toMatchObject({ check, outcome: 'review' });
  });

  it('notes (G6, G12) do not change the outcome', () => {
    expect(decide([set([plot({ findings: [f('G6', 'note'), f('G12', 'note')] })])], R).outcome).toBe('complete');
  });

  it('screening not done yet = Needs review', () => {
    const d = decide([set([plot({ screening: null })])], R);
    expect(d.outcome).toBe('review');
    expect(d.reasons[0]).toMatchObject({ code: 'screeningMissing', actor: 'compliance' });
  });

  it('screening unavailable = Needs review, never Blocked', () => {
    const d = decide([set([plot({ screening: { status: 'unavailable', forestShare: null } })])], R);
    expect(d.outcome).toBe('review');
    expect(d.reasons[0]!.code).toBe('screeningUnavailable');
  });

  it('forest at the threshold without reviewed evidence = Needs review, share reported', () => {
    const d = decide([set([plot({ screening: done(R.evidenceSharePct / 100) })])], R);
    expect(d.outcome).toBe('review');
    expect(d.reasons[0]).toMatchObject({ code: 'forestNoEvidence', params: { share: R.evidenceSharePct } });
  });

  it('the share in the reason is rounded like the page headline', () => {
    const d = decide([set([plot({ screening: done(0.288) })])], R);
    expect(d.reasons[0]!.params).toEqual({ share: 29 });
  });

  it('forest below the threshold needs no evidence', () => {
    expect(decide([set([plot({ screening: done(R.evidenceSharePct / 100 / 2) })])], R).outcome).toBe('complete');
  });

  it('evidence without a named reviewer does not count', () => {
    const d = decide([set([plot({ screening: done(0.4), evidence: [{ reviewer: ' ', at: '2026-12-13T08:00:00Z' }] })])], R);
    expect(d.outcome).toBe('review');
  });

  it('all plots pass, screened, forest plots evidenced = Evidence complete', () => {
    const d = decide([set([plot({}, 0), plot({ screening: done(0.4), evidence: reviewed }, 1)])], R);
    expect(d).toEqual({ outcome: 'complete', reasons: [], plots: 2, evidenced: 1 });
  });

  it('a blocked plot is not asked for screening; blocked reasons sort first', () => {
    const d = decide([set([plot({ screening: null }, 0), plot({ findings: [f('G4', 'blocked', 'open')], screening: null }, 1)])], R);
    expect(d.outcome).toBe('blocked');
    expect(d.reasons.map((r) => r.code)).toEqual(['check', 'screeningMissing']);
  });

  it('within one outcome, forest without evidence leads a check finding on an earlier plot (H1p: headline and map plot)', () => {
    const d = decide([set([plot({ findings: [f('G3', 'warn', 'fewDecimals')] }, 0), plot({ screening: done(1) }, 1)])], R);
    expect(d.outcome).toBe('review');
    expect(d.reasons.map((r) => r.code)).toEqual(['forestNoEvidence', 'check']);
    expect(d.reasons[0]!.plotLabel).toBe('Plot 2');
  });

  it('the order of reason kinds comes from config', () => {
    const checkFirst = decisionRules({ ...rules.decision, reasonOrder: ['noLink', 'check', 'forestNoEvidence', 'screeningUnavailable', 'screeningMissing'] }, rules.screening.evidenceSharePct);
    const d = decide([set([plot({ findings: [f('G3', 'warn', 'fewDecimals')] }, 0), plot({ screening: done(1) }, 1)])], checkFirst);
    expect(d.reasons.map((r) => r.code)).toEqual(['check', 'forestNoEvidence']);
  });

  it('an admin threshold changes the decision', () => {
    const strict = decisionRules(rules.decision, 50);
    const p = [set([plot({ screening: done(0.4) })])];
    expect(decide(p, R).outcome).toBe('review');
    expect(decide(p, strict).outcome).toBe('complete');
  });

  it('every check and reason code has an actor in config', () => {
    for (const k of ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10', 'G11', 'G12', 'G13', 'noLink', 'screeningMissing', 'screeningUnavailable', 'forestNoEvidence'])
      expect(['supplier', 'compliance']).toContain(R.actors[k]);
  });

  it('rejects a malformed config block', () => {
    expect(() => decisionRules({ ...rules.decision, blockedOutcomes: ['nope'] }, 1)).toThrow();
    expect(() => decisionRules({ ...rules.decision, actors: { G1: 'anyone' } }, 1)).toThrow();
    expect(() => decisionRules(rules.decision, -1)).toThrow();
    expect(() => decisionRules({ ...rules.decision, reasonOrder: ['check'] }, 1)).toThrow(/reasonOrder/);
    expect(() => decisionRules({ ...rules.decision, reasonOrder: undefined }, 1)).toThrow(/reasonOrder/);
  });
});

describe('follow-up tasks', () => {
  it('groups the same reason across plots and caps tasks and listed plots', () => {
    const plots = Array.from({ length: 5 }, (_, i) => plot({ findings: [f('G4', 'blocked', 'open')], screening: null }, i));
    const d = decide([set([...plots, plot({ screening: null }, 9)])], R);
    const tasks = followUps(d, 10, 3);
    expect(tasks).toHaveLength(2);
    expect(tasks[0]).toMatchObject({ actor: 'supplier', code: 'check', check: 'G4', plots: ['Plot 1', 'Plot 2', 'Plot 3'], more: 2 });
    expect(tasks[1]).toMatchObject({ actor: 'compliance', code: 'screeningMissing', plots: ['Plot 10'], more: 0 });
    expect(followUps(d, 1, 3)).toHaveLength(1);
  });

  it('nothing to do = no tasks', () => {
    expect(followUps(decide([set([plot()])], R), 10, 25)).toEqual([]);
  });
});
