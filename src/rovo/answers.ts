// Answers of the Rovo agent «Cutoff» (PRD §5.6, manifest rovo:agent + action). Pure over the ShipmentStore and a small
// Jira reader: src/index.ts wires Forge (asUser), tests wire memory storage. No language model runs here; each action
// returns structured facts the agent turns into a sentence. Reading is as the user: a work item the user cannot see in
// Jira is never listed or explained. The only writing action (follow-up sub-tasks) does nothing until `confirm` is true.
import { SHIPMENT_OUTCOMES, type Decision, type DecisionReason, type Engine, type ShipmentOutcome } from '../../engine/index.js';
import { decideMany, evaluate, markExisting, type ShipmentDeps, type TaskText } from '../shipment-api.js';
import type { SetSummary } from '../storage/shipment-store.js';
import { reasonText, type Strings } from './text.js';

/** config/rules.json → rovo. */
export interface RovoConfig {
  agentKey: string;
  maxLinks: number;
  maxShipments: number;
  maxReasons: number;
  maxGaps: number;
  maxPlots: number;
  maxSuppliers: number;
  plotsPerGap: number;
  geojsonMaxBytes: number;
  locale: string;
}

export interface IssueRef {
  id: string;
  key: string;
  summary: string;
}

/** Jira as the signed-in user (src/rovo/jira.ts): only work items the user may see come back. */
export interface RovoJira {
  issuesById(ids: readonly string[]): Promise<IssueRef[]>;
  issueByKey(key: string): Promise<IssueRef | null>;
}

export interface RovoDeps {
  shipment: ShipmentDeps;
  jira: RovoJira;
  config: RovoConfig;
  strings: Strings;
  engine: () => Engine;
  /** config/sources.json → screening.notice: said beside every verdict. */
  notice: string;
  /** The Jira site base URL (serverInfo), so the agent links work items to this site instead of making a URL up. */
  siteUrl?: () => Promise<string | null>;
}

/** What Rovo passes: the action inputs, plus the work item the chat was opened from (payload.context.jira). */
export interface RovoCall {
  inputs: Record<string, unknown>;
  issueKey: string | null;
  accountId: string | null;
}

export class RovoError extends Error {}
const fail = (message: string): never => {
  throw new RovoError(message);
};
const fill = (t: string, p: Readonly<Record<string, string | number>>) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m));
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
/** Work item key → its page on this site, or null when the site URL cannot be read (the agent then names the key only). */
async function browser(deps: RovoDeps): Promise<(key: string) => string | null> {
  const base = deps.siteUrl ? await deps.siteUrl().catch(() => null) : null;
  return (key) => (base && /^https:\/\//.test(base) ? `${base.replace(/\/+$/, '')}/browse/${encodeURIComponent(key)}` : null);
}
const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** «Blocked», «needs review», «Evidence complete», «complete» … → engine outcome; empty → null (all). */
export function parseVerdict(value: unknown, strings: readonly Strings[]): ShipmentOutcome | null {
  const v = norm(str(value));
  if (!v || v === 'all' || v === 'any') return null;
  for (const o of SHIPMENT_OUTCOMES) {
    if (v === o || strings.some((s) => norm(s.panel.outcome[o]) === v)) return o;
  }
  return fail(fill(strings[0]!.rovo.verdictUnknown, { allowed: SHIPMENT_OUTCOMES.map((o) => strings[0]!.panel.outcome[o]).join(', ') }));
}

const ISSUE_KEY = /^[A-Z][A-Z0-9_]+-\d+$/;
async function issueOf(call: RovoCall, deps: RovoDeps): Promise<IssueRef> {
  const key = (str(call.inputs.issueKey) || call.issueKey || '').toUpperCase();
  if (!ISSUE_KEY.test(key)) fail(deps.strings.rovo.noIssue);
  return (await deps.jira.issueByKey(key)) ?? fail(fill(deps.strings.rovo.issueNotFound, { key }));
}

const setName = (s: SetSummary) => `${s.supplier}, ${s.commodity}, ${s.country}`;
const more = (count: number, s: Strings) => (count > 0 ? fill(s.rovo.more, { count }) : null);

function reasonsOut(d: Decision, deps: RovoDeps) {
  const shown = d.reasons.slice(0, deps.config.maxReasons);
  return {
    reasons: shown.map((r) => ({ verdict: deps.strings.panel.outcome[r.outcome], who: deps.strings.panel.actor[r.actor], ...reasonText(deps.strings, r) })),
    moreReasons: more(d.reasons.length - shown.length, deps.strings),
  };
}

/** list-shipments-by-verdict: the work items linked to plot sets, with each verdict and its first reasons. */
export async function listShipments(call: RovoCall, deps: RovoDeps, catalogues: readonly Strings[]) {
  const verdict = parseVerdict(call.inputs.verdict, [deps.strings, ...catalogues]);
  await deps.shipment.ready?.();
  const byIssue = new Map<string, string[]>();
  for (const l of await deps.shipment.store.allLinks(deps.config.maxLinks)) byIssue.set(l.issueId, [...(byIssue.get(l.issueId) ?? []), l.setId]);
  const visible = await deps.jira.issuesById([...byIssue.keys()]);
  const out = await decideMany(new Map(visible.map((i) => [i.id, byIssue.get(i.id) ?? []])), deps.shipment);
  const s = deps.strings;
  const rows = visible
    .map((issue) => ({ issue, ...out.get(issue.id)! }))
    .filter((r) => verdict === null || r.decision.outcome === verdict)
    .sort((a, b) => SHIPMENT_OUTCOMES.indexOf(b.decision.outcome) - SHIPMENT_OUTCOMES.indexOf(a.decision.outcome) || a.issue.key.localeCompare(b.issue.key, 'en', { numeric: true }));
  const counts = Object.fromEntries(SHIPMENT_OUTCOMES.map((o) => [s.panel.outcome[o], visible.filter((i) => out.get(i.id)!.decision.outcome === o).length]));
  const shown = rows.slice(0, deps.config.maxShipments);
  const url = await browser(deps);
  return {
    filter: verdict ? s.panel.outcome[verdict] : null,
    counts,
    shipments: shown.map((r) => ({
      key: r.issue.key,
      url: url(r.issue.key),
      summary: r.issue.summary,
      verdict: s.panel.outcome[r.decision.outcome],
      plotSets: r.sets.map(setName),
      plots: r.decision.plots,
      openReasons: r.decision.reasons.length,
      mainReasons: r.decision.reasons.slice(0, 3).map((x) => reasonText(s, x).what),
    })),
    moreShipments: more(rows.length - shown.length, s),
    note: visible.length === 0 ? s.rovo.noShipments : null,
    notice: deps.notice,
  };
}

/** explain-shipment: one work item's verdict, every reason with who acts and the fix, and the follow-ups Cutoff would create. */
export async function explainShipment(call: RovoCall, deps: RovoDeps) {
  const issue = await issueOf(call, deps);
  await deps.shipment.ready?.();
  const { sets, decision, tasks, links } = await evaluate(issue.id, deps.config.locale, deps.shipment);
  const s = deps.strings;
  const url = await browser(deps);
  return {
    key: issue.key,
    url: url(issue.key),
    summary: issue.summary,
    verdict: s.panel.outcome[decision.outcome],
    readyToDeclare: decision.outcome === 'complete',
    plotSets: sets.map((x) => ({ name: setName(x), plots: x.plotCount, quantityKg: links.find((l) => l.setId === x.id)?.quantityKg ?? null })),
    plots: decision.plots,
    evidencedForestPlots: decision.evidenced,
    ...reasonsOut(decision, deps),
    followUps: tasks.map((t) => t.summary),
    notice: deps.notice,
  };
}

interface Gap {
  verdict: string;
  who: string;
  what: string;
  fix: string | null;
  plotSet: string;
  plots: number;
  examples: string[];
}

/** supplier-gaps: what a supplier still owes, grouped by problem, over every saved set whose supplier name matches. */
export async function supplierGaps(call: RovoCall, deps: RovoDeps) {
  const wanted = str(call.inputs.supplier);
  const s = deps.strings;
  await deps.shipment.ready?.();
  const recent = (await deps.shipment.store.listSets(deps.config.maxLinks)).filter((x) => x.status === 'ready');
  const suppliers = [...new Set(recent.map((x) => x.supplier))].sort();
  const matched = norm(wanted) ? recent.filter((x) => norm(x.supplier).includes(norm(wanted))) : [];
  if (matched.length === 0) return { supplier: wanted, found: false, note: fill(s.rovo.noSupplier, { supplier: wanted }), suppliers: suppliers.slice(0, deps.config.maxSuppliers) };

  const out = await decideMany(new Map(matched.map((x) => [x.id, [x.id]])), deps.shipment);
  const gaps = new Map<string, Gap>();
  for (const set of matched) {
    for (const r of out.get(set.id)!.decision.reasons) {
      const key = `${set.id}|${r.code}|${r.check ?? ''}|${r.reason ?? ''}`;
      const g = gaps.get(key) ?? { verdict: s.panel.outcome[r.outcome], who: s.panel.actor[r.actor], ...reasonText(s, r), plotSet: setName(set), plots: 0, examples: [] };
      g.plots += r.plotId ? 1 : 0;
      if (r.plotLabel && g.examples.length < deps.config.plotsPerGap) g.examples.push(r.plotLabel);
      gaps.set(key, g);
    }
  }
  const links = await deps.shipment.store.allLinks(deps.config.maxLinks);
  const linkedIssues = [...new Set(links.filter((l) => matched.some((x) => x.id === l.setId)).map((l) => l.issueId))];
  const visible = await deps.jira.issuesById(linkedIssues);
  const list = [...gaps.values()].sort((a, b) => (a.verdict === b.verdict ? b.plots - a.plots : a.verdict === s.panel.outcome.blocked ? -1 : 1));
  const shown = list.slice(0, deps.config.maxGaps);
  const url = await browser(deps);
  return {
    supplier: wanted,
    found: true,
    plotSets: matched.map((x) => ({ name: setName(x), plots: x.plotCount, verdict: s.panel.outcome[out.get(x.id)!.decision.outcome] })),
    shipments: visible.map((i) => i.key),
    shipmentUrls: visible.map((i) => url(i.key)),
    gaps: shown,
    supplierActs: list.filter((g) => g.who === s.panel.actor.supplier).length,
    moreGaps: more(list.length - shown.length, s),
    notice: deps.notice,
  };
}

/** check-geojson: the geometry checks on a file pasted into chat (no storage, no forest screening). */
export function checkGeojson(call: RovoCall, deps: RovoDeps) {
  const s = deps.strings;
  // Chat often wraps the file in a code fence.
  const text = str(call.inputs.geojson)
    .replace(/^```[a-z]*\s*/i, '')
    .replace(/```$/, '')
    .trim();
  if (!text) fail(s.rovo.emptyFile);
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes > deps.config.geojsonMaxBytes) fail(fill(s.rovo.tooLarge, { bytes, max: deps.config.geojsonMaxBytes }));
  const country = str(call.inputs.country).toUpperCase();
  const commodity = str(call.inputs.commodity).toLowerCase();
  const start = str(call.inputs.periodStart);
  const end = str(call.inputs.periodEnd);
  const period = start || end ? { productionPeriod: { ...(start ? { start } : {}), ...(end ? { end } : {}) } } : {};
  const report = deps.engine().check(text, { ...(country ? { country } : {}), ...(commodity ? { commodity } : {}), ...period });
  const label = (o: string) => s.rovo.engineOutcome[o as keyof typeof s.rovo.engineOutcome] ?? o;
  const problems = (results: readonly { check: string; outcome: string; reason: string; params: Readonly<Record<string, string | number>> }[]) =>
    results
      .filter((r) => r.outcome !== 'pass')
      .map((r) => ({ check: r.check, result: label(r.outcome), ...reasonText(s, { code: 'check', check: r.check, reason: r.reason, params: r.params } as DecisionReason) }));
  const flagged = report.plots.filter((p) => p.outcome !== 'pass');
  const shown = flagged.slice(0, deps.config.maxPlots);
  return {
    result: label(report.outcome),
    plots: report.plots.length,
    counts: Object.fromEntries(Object.entries(report.counts).map(([k, v]) => [label(k), v])),
    file: problems(report.file),
    flaggedPlots: shown.map((p) => ({ plot: p.label, areaHa: p.areaHa, result: label(p.outcome), problems: problems(p.results) })),
    moreFlaggedPlots: more(flagged.length - shown.length, s),
    forestScreening: s.rovo.chatScreening,
  };
}

/** create-follow-up-tasks (actionVerb CREATE): preview until confirm is true, then the same sub-tasks as the panel button. */
export async function followUpTasks(call: RovoCall, deps: RovoDeps): Promise<{ key: string; created: string[]; existing: string[]; tasks: string[]; message: string }> {
  const issue = await issueOf(call, deps);
  const s = deps.strings;
  await deps.shipment.ready?.();
  const { tasks: fresh, raw } = await evaluate(issue.id, deps.config.locale, deps.shipment);
  const marked = await markExisting(issue.key, raw, fresh, deps.shipment);
  const existing = marked.flatMap((t) => (t.existing ? [t.existing] : []));
  const tasks = marked.filter((t) => !t.existing);
  const titles = tasks.map((t: TaskText) => t.summary);
  if (fresh.length === 0) return { key: issue.key, created: [], existing, tasks: [], message: s.rovo.nothingToCreate };
  if (tasks.length === 0) return { key: issue.key, created: [], existing, tasks: [], message: fill(s.rovo.alreadyCreated, { key: issue.key, keys: existing.join(', ') }) };
  if (call.inputs.confirm !== true && str(call.inputs.confirm).toLowerCase() !== 'true') return { key: issue.key, created: [], existing, tasks: titles, message: s.rovo.confirmFirst };
  if (!deps.shipment.createSubtasks) fail('creating tasks is not available here');
  const created = await deps.shipment.createSubtasks!(issue.key, tasks);
  await deps.shipment.store.audit(call.accountId, 'tasks.create', `issue:${issue.id}`, { keys: created, via: deps.config.agentKey });
  return { key: issue.key, created, existing, tasks: titles, message: fill(s.rovo.created, { count: created.length, key: issue.key }) };
}

type Answer = (call: RovoCall, deps: RovoDeps, catalogues: readonly Strings[]) => Promise<unknown>;

/** Action key (manifest) → answer. */
export const ROVO_ACTIONS: Readonly<Record<string, Answer>> = {
  'list-shipments-by-verdict': listShipments,
  'explain-shipment': (call, deps) => explainShipment(call, deps),
  'supplier-gaps': (call, deps) => supplierGaps(call, deps),
  'check-geojson': async (call, deps) => checkGeojson(call, deps),
  'create-follow-up-tasks': (call, deps) => followUpTasks(call, deps),
};

/** A bad request comes back as { error } the agent can read out, not a failed invoke. */
export async function runAction(key: string, call: RovoCall, deps: RovoDeps, catalogues: readonly Strings[]): Promise<unknown> {
  const answer = ROVO_ACTIONS[key];
  if (!answer) return { error: `unknown action ${key}` };
  try {
    return await answer(call, deps, catalogues);
  } catch (err) {
    if (err instanceof RovoError) return { error: err.message };
    throw err;
  }
}
