// Shipment decision on a Jira work item (PRD §5.5): pure, no Forge or DOM. The resolver feeds it the plot sets linked to
// the work item, each plot's stored findings, screening and evidence; the panel shows the outcome and every reason.
// Which finding outcomes block or need review, who acts on each reason and the forest threshold come from config.
import { CHECK_IDS, OUTCOMES, type CheckId, type Finding, type Outcome, type Params } from './types.js';

export const SHIPMENT_OUTCOMES = ['complete', 'review', 'blocked'] as const;
/** `complete` = Evidence complete, `review` = Needs review, `blocked` = Blocked. */
export type ShipmentOutcome = (typeof SHIPMENT_OUTCOMES)[number];
export type Actor = 'supplier' | 'compliance';
export const REASON_CODES = ['noLink', 'check', 'screeningMissing', 'screeningUnavailable', 'forestNoEvidence'] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

export interface DecisionScreening {
  status: 'done' | 'unavailable';
  /** Share of the plot that was forest on 31 Dec 2020, 0–1; null when the map did not answer. */
  forestShare: number | null;
}

export interface DecisionEvidence {
  reviewer: string;
  at: string;
}

export interface DecisionPlot {
  id: string;
  /** Zero-based position in the uploaded file, for ordering. */
  index: number;
  label: string;
  /** Findings that are not a pass (stored when the set was saved). */
  findings: readonly Finding[];
  screening: DecisionScreening | null;
  evidence: readonly DecisionEvidence[];
}

export interface DecisionSet {
  id: string;
  label: string;
  /** Findings about the whole file (G1 parse failures, G8 mixed countries, G11 limits). */
  findings: readonly Finding[];
  plots: readonly DecisionPlot[];
}

export interface DecisionRules {
  blockedOutcomes: readonly Outcome[];
  reviewOutcomes: readonly Outcome[];
  actors: Readonly<Record<string, Actor>>;
  /** Forest share in per cent at or above which a plot needs reviewed evidence. */
  evidenceSharePct: number;
  /** Within one outcome, reasons of an earlier code come first (the panel headline, the map's plot, the first sub-task). */
  reasonOrder: readonly ReasonCode[];
}

export interface DecisionReason {
  code: ReasonCode;
  outcome: Exclude<ShipmentOutcome, 'complete'>;
  actor: Actor;
  setId?: string;
  setLabel?: string;
  plotId?: string;
  plotIndex?: number;
  plotLabel?: string;
  check?: CheckId;
  /** Engine message id (checks.<check>.<reason> in the locale files) when code = check. */
  reason?: string;
  params?: Params;
}

export interface Decision {
  outcome: ShipmentOutcome;
  /** Blocked reasons first, then by rules.reasonOrder, then by set and plot order. */
  reasons: DecisionReason[];
  plots: number;
  /** Plots that were forest in 2020 and carry reviewed evidence. */
  evidenced: number;
}

const isOutcome = (v: unknown): v is Outcome => typeof v === 'string' && (OUTCOMES as readonly string[]).includes(v);

/** Reads config/rules.json → decision plus the effective forest threshold; throws on a malformed block. */
export function decisionRules(block: unknown, evidenceSharePct: number): DecisionRules {
  const b = (block ?? {}) as Record<string, unknown>;
  const outcomes = (v: unknown, name: string): Outcome[] => {
    if (!Array.isArray(v) || !v.every(isOutcome)) throw new Error(`decision.${name} must list outcomes`);
    return v;
  };
  const actors = (b.actors ?? {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(actors)) if (v !== 'supplier' && v !== 'compliance') throw new Error(`decision.actors.${k} must be supplier or compliance`);
  if (!Number.isFinite(evidenceSharePct) || evidenceSharePct < 0) throw new Error('evidenceSharePct must be a non-negative number');
  const order = b.reasonOrder;
  if (!Array.isArray(order) || order.length !== REASON_CODES.length || !REASON_CODES.every((c) => order.includes(c)))
    throw new Error(`decision.reasonOrder must list each of ${REASON_CODES.join(', ')} once`);
  return {
    reasonOrder: order as ReasonCode[],
    blockedOutcomes: outcomes(b.blockedOutcomes, 'blockedOutcomes'),
    reviewOutcomes: outcomes(b.reviewOutcomes, 'reviewOutcomes'),
    actors: actors as Record<string, Actor>,
    evidenceSharePct,
  };
}

/** True when the plot was forest on the cutoff date by the configured threshold. */
export function needsEvidence(screening: DecisionScreening | null, rules: DecisionRules): boolean {
  return screening?.status === 'done' && screening.forestShare !== null && screening.forestShare * 100 >= rules.evidenceSharePct;
}

/** Per cent as the page writes it (formatShare): whole numbers, one decimal under 1 %. */
const sharePct = (share: number): number => {
  const pct = share * 100;
  return pct < 1 ? Math.round(pct * 10) / 10 : Math.round(pct);
};

const hasReviewedEvidence = (e: readonly DecisionEvidence[]): boolean => e.some((x) => x.reviewer.trim() !== '' && x.at.trim() !== '');

export function decide(sets: readonly DecisionSet[], rules: DecisionRules): Decision {
  const actor = (key: string): Actor => rules.actors[key] ?? 'compliance';
  const reasons: DecisionReason[] = [];
  let plots = 0;
  let evidenced = 0;
  if (sets.length === 0) reasons.push({ code: 'noLink', outcome: 'blocked', actor: actor('noLink') });

  const fromFinding = (f: Finding, base: Partial<DecisionReason>): DecisionReason | null => {
    const outcome = rules.blockedOutcomes.includes(f.outcome) ? 'blocked' : rules.reviewOutcomes.includes(f.outcome) ? 'review' : null;
    if (!outcome) return null;
    return { ...base, code: 'check', outcome, actor: actor(f.check), check: f.check, reason: f.reason, params: f.params };
  };

  for (const set of sets) {
    const inSet = { setId: set.id, setLabel: set.label };
    for (const f of set.findings) {
      const r = fromFinding(f, inSet);
      if (r) reasons.push(r);
    }
    for (const plot of set.plots) {
      plots += 1;
      const at = { ...inSet, plotId: plot.id, plotIndex: plot.index, plotLabel: plot.label };
      for (const f of plot.findings) {
        const r = fromFinding(f, at);
        if (r) reasons.push(r);
      }
      const blockedGeometry = plot.findings.some((f) => rules.blockedOutcomes.includes(f.outcome));
      if (blockedGeometry) continue; // a blocked plot is not screened; its geometry is fixed first
      if (!plot.screening) reasons.push({ ...at, code: 'screeningMissing', outcome: 'review', actor: actor('screeningMissing') });
      else if (plot.screening.status !== 'done' || plot.screening.forestShare === null)
        reasons.push({ ...at, code: 'screeningUnavailable', outcome: 'review', actor: actor('screeningUnavailable') });
      else if (needsEvidence(plot.screening, rules)) {
        if (hasReviewedEvidence(plot.evidence)) evidenced += 1;
        else
          reasons.push({
            ...at,
            code: 'forestNoEvidence',
            outcome: 'review',
            actor: actor('forestNoEvidence'),
            params: { share: sharePct(plot.screening.forestShare) },
          });
      }
    }
  }

  const rank = (r: DecisionReason) => rules.reasonOrder.indexOf(r.code);
  reasons.sort((a, b) => byWeight(a, b, rank));
  const outcome: ShipmentOutcome = reasons.some((r) => r.outcome === 'blocked') ? 'blocked' : reasons.length > 0 ? 'review' : 'complete';
  return { outcome, reasons, plots, evidenced };
}

function byWeight(a: DecisionReason, b: DecisionReason, rank: (r: DecisionReason) => number): number {
  if (a.outcome !== b.outcome) return a.outcome === 'blocked' ? -1 : 1;
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if ((a.setLabel ?? '') !== (b.setLabel ?? '')) return (a.setLabel ?? '') < (b.setLabel ?? '') ? -1 : 1;
  const ai = a.plotIndex ?? -1;
  const bi = b.plotIndex ?? -1;
  if (ai !== bi) return ai - bi;
  return CHECK_IDS.indexOf(a.check ?? 'G1') - CHECK_IDS.indexOf(b.check ?? 'G1');
}

/** One follow-up task: same actor and same kind of reason, with the plots it concerns. */
export interface FollowUp {
  actor: Actor;
  code: ReasonCode;
  check?: CheckId;
  reason?: string;
  params?: Params;
  plots: string[];
  /** Plots beyond the listed ones. */
  more: number;
}

/** Groups reasons into at most maxTasks tasks (blocked groups first), listing up to maxPlots plot labels each. */
export function followUps(decision: Decision, maxTasks: number, maxPlots: number): FollowUp[] {
  const groups = new Map<string, FollowUp & { all: string[] }>();
  for (const r of decision.reasons) {
    const key = `${r.actor}|${r.code}|${r.check ?? ''}|${r.reason ?? ''}`;
    let g = groups.get(key);
    if (!g) {
      g = { actor: r.actor, code: r.code, plots: [], more: 0, all: [] };
      if (r.check) g.check = r.check;
      if (r.reason) g.reason = r.reason;
      if (r.params) g.params = r.params;
      groups.set(key, g);
    }
    const label = r.plotLabel ?? r.setLabel;
    if (label && !g.all.includes(label)) g.all.push(label);
  }
  return [...groups.values()].slice(0, Math.max(0, maxTasks)).map(({ all, ...g }) => ({ ...g, plots: all.slice(0, maxPlots), more: Math.max(0, all.length - maxPlots) }));
}
