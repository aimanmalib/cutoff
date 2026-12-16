// Workflow rules «Cutoff» (PRD §4.3 b, manifest jira:workflowValidator): an admin adds one to a transition, and Jira asks
// Cutoff before it moves the work item. The answer is the same decision the shipment panel shows (evaluate), read now.
// Pure: src/index.ts wires Forge. Any failure stops the transition with a message (a rule that lets a shipment through
// because storage did not answer would be worse than one that asks the user to try again).
import type { ShipmentOutcome } from '../../engine/index.js';
import { reasonText, type Strings } from '../rovo/text.js';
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

export async function checkTransition(gateKey: string, args: unknown, deps: GateDeps): Promise<GateAnswer> {
  const t = deps.strings.workflow;
  try {
    const gate = deps.config.gates[gateKey];
    if (!gate) throw new Error(`no gate ${gateKey} in config/rules.json`);
    const issueId = issueIdOf(args);
    await deps.shipment.ready?.();
    const state = issueId ? await evaluate(issueId, deps.config.locale, deps.shipment) : null;
    if (!state || state.links.length === 0) {
      if (gate.unlinked === 'pass') return { reply: { result: true }, outcome: 'unlinked', error: null };
      if (issueId && (await deps.isSubtask(issueId))) return { reply: { result: true }, outcome: 'subtask', error: null };
      return { reply: { result: false, errorMessage: t.unlinked }, outcome: 'unlinked', error: null };
    }
    const { outcome, reasons } = state.decision;
    if (gate.allow.includes(outcome)) return { reply: { result: true }, outcome, error: null };
    const holding = reasons.filter((r) => !gate.allow.includes(r.outcome));
    const shown = holding.slice(0, deps.config.maxReasons).map((r) => reasonText(deps.strings, r).what);
    const left = holding.length - shown.length;
    const errorMessage = [
      fill(t.held, { verdict: deps.strings.panel.outcome[outcome] }),
      ...shown,
      ...(left > 0 ? [fill(t.more, { count: left })] : []),
      t.open,
    ].join(' ');
    return { reply: { result: false, errorMessage }, outcome, error: null };
  } catch (err) {
    return { reply: { result: false, errorMessage: t.unavailable }, outcome: 'error', error: err instanceof Error ? err.message : String(err) };
  }
}
