// Workflow rules «Cutoff» (PRD §4.3 b, manifest jira:workflowValidator): an admin adds one to a transition, and Jira asks
// Cutoff before it moves the work item. The answer is the same decision the shipment panel shows (evaluate), read now.
// Pure: src/index.ts wires Forge. Any failure stops the transition with a message (a rule that lets a shipment through
// because storage did not answer would be worse than one that asks the user to try again).
import type { DecisionReason, ShipmentOutcome } from '../../engine/index.js';
import type { Strings } from '../rovo/text.js';
import { evaluate, type ShipmentDeps } from '../shipment-api.js';

export interface Gate {
  /** Decisions that may pass the transition. */
  allow: ShipmentOutcome[];
  /** What happens to a work item with no plot set linked. Sub-tasks always pass: they are follow-ups, not shipments. */
  unlinked: 'pass' | 'stop';
}

/** config/rules.json → workflow. gates is keyed by the manifest module key. */
export interface WorkflowConfig {
  gates: Record<string, Gate>;
  maxReasons: number;
  locale: string;
}

export interface GateDeps {
  shipment: ShipmentDeps;
  config: WorkflowConfig;
  strings: Strings;
  /** Is this work item a sub-task? Asked only when no plot set is linked to it. */
  isSubtask: (issueId: string) => Promise<boolean>;
}

/** What Jira expects back from a validator function. */
export interface GateReply {
  result: boolean;
  errorMessage?: string;
}
export interface GateAnswer {
  reply: GateReply;
  /** For the log line; no text from the work item. */
  outcome: ShipmentOutcome | 'unlinked' | 'subtask' | 'error';
  error: string | null;
}

const fill = (t: string, p: Readonly<Record<string, string | number>>) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m));

/** The work item id in Jira's validator argument; absent while a new work item is being created. */
function issueIdOf(args: unknown): string | null {
  const id = (args as { issue?: { id?: unknown } } | null | undefined)?.issue?.id;
  return typeof id === 'string' || typeof id === 'number' ? String(id) : null;
}

/** One short entry per kind of problem: «G5 Points only for plots up to 4 ha (RPS-003)», «… (6 plots)», «2 more». Jira shows
 *  the message in an error box on the board, so the full sentences and the fixes stay in the panel. */
function problems(reasons: readonly DecisionReason[], deps: GateDeps): string {
  const t = deps.strings.workflow;
  const kinds = new Map<string, Set<string>>();
  for (const r of reasons) {
    const name = r.code === 'check' && r.check ? `${r.check} ${deps.strings.checks[r.check].title}` : t.reason[r.code as keyof typeof t.reason];
    const plots = kinds.get(name) ?? new Set<string>();
    if (r.plotLabel) plots.add(r.plotLabel);
    kinds.set(name, plots);
  }
  const all = [...kinds].map(([name, plots]) => (plots.size === 0 ? name : `${name} (${plots.size === 1 ? [...plots][0] : fill(t.plots, { count: plots.size })})`));
  const shown = all.slice(0, deps.config.maxReasons);
  return [...shown, ...(all.length > shown.length ? [fill(t.more, { count: all.length - shown.length })] : [])].join('; ');
}

export async function checkTransition(gateKey: string, args: unknown, deps: GateDeps): Promise<GateAnswer> {
  const t = deps.strings.workflow;
  try {
    const gate = deps.config.gates[gateKey];
    if (!gate) throw new Error(`no gate ${gateKey} in config/rules.json`);
    const issueId = issueIdOf(args);
    await deps.shipment.ready?.();
    const state = issueId ? await evaluate(issueId, deps.config.locale, deps.shipment) : null;
    if (!state || state.sets.length === 0) {
      if (gate.unlinked === 'pass') return { reply: { result: true }, outcome: 'unlinked', error: null };
      if (issueId && (await deps.isSubtask(issueId))) return { reply: { result: true }, outcome: 'subtask', error: null };
      return { reply: { result: false, errorMessage: t.unlinked }, outcome: 'unlinked', error: null };
    }
    const { outcome, reasons } = state.decision;
    if (gate.allow.includes(outcome)) return { reply: { result: true }, outcome, error: null };
    const holding = reasons.filter((r) => !gate.allow.includes(r.outcome));
    const errorMessage = [fill(t.held, { verdict: deps.strings.panel.outcome[outcome] }), fill(t.open, { reasons: problems(holding, deps) }), t.where].join(' ');
    return { reply: { result: false, errorMessage }, outcome, error: null };
  } catch (err) {
    return { reply: { result: false, errorMessage: t.unavailable }, outcome: 'error', error: err instanceof Error ? err.message : String(err) };
  }
}
