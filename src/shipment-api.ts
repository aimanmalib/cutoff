// Resolver functions behind the shipment panel (jira:issuePanel), the admin page (jira:adminPage) and «Save plot set» on
// the Cutoff page. Pure: Forge wiring lives in src/index.ts, the preview server wires the same functions to memory storage.
// The work item always comes from the Forge context (Caller), never from the payload.
import { decide, decisionRules, followUps, OUTCOMES, type Decision, type DecisionSet, type ExportPlot, type ExportSet, type Finding, type FollowUp, type Outcome } from '../engine/index.js';
import { isLonLat, isPolygon } from './geometry-guard.js';
import type { EvidenceRow, NewPlot, NewSet, PlotRow, SetSummary, ShipmentStore, StoredScreening } from './storage/shipment-store.js';
import type { GraphNotifier } from './graph/sync.js';
import { relatedWork, type RelatedDeps } from './graph/related.js';

export interface Caller {
  accountId: string | null;
  moduleKey: string | null;
  issueId: string | null;
  issueKey: string | null;
  locale: string | null;
  /** Site id from the Forge context; the Teamwork Graph work item ARI needs it (src/graph/related.ts). */
  cloudId?: string | null;
}

export interface TaskText {
  summary: string;
  lines: string[];
  /** Key of a sub-task with the same summary already under the work item: this follow-up is not created again (C9s). */
  existing?: string;
}

export interface ShipmentConfig {
  decision: { followUp: { maxTasks: number; maxPlotsListed: number }; auditShown: number; setsOffered: number } & Record<string, unknown>;
  admin: { layers: string[]; evidenceSharePct: { min: number; max: number } };
  screening: { layer: string; evidenceSharePct: number };
  commodities: readonly string[];
  maxPlots: number;
  maxRequestBytes: number;
  adminModuleKey: string;
  /** config/rules.json → export (pagePlots = plots with geometry per `shipment.export` call). */
  export: { pagePlots: number };
  /** Stored map images must start with the WMS URL (config/rules.json screening.wmsUrl; the preview uses its own). */
  imagePrefix: string;
}

export interface ShipmentDeps {
  store: ShipmentStore;
  config: ShipmentConfig;
  /** Text of one follow-up task in the caller's language (src/follow-up-text.ts). */
  taskText: (task: FollowUp, locale: string | null) => TaskText;
  /** Creates sub-tasks under the work item as the user; returns the new keys. */
  createSubtasks?: (issueKey: string, tasks: TaskText[]) => Promise<string[]>;
  /** Sub-tasks already under the work item (key + summary), as the user may see them (C9s). */
  existingSubtasks?: (issueKey: string) => Promise<{ key: string; summary: string }[]>;
  /** Languages a follow-up may have been created in; a sub-task made in any of them counts as existing. */
  taskLocales?: readonly string[];
  /** Display names for account ids, as the caller may see them; missing ids are shown as the id. */
  people?: (accountIds: string[]) => Promise<Record<string, string>>;
  ready?: () => Promise<unknown>;
  /** Teamwork Graph connector (src/graph/sync.ts): told when a set's document changes; never throws. */
  graph?: GraphNotifier;
  /** Teamwork Graph API reads as the user, for «Related work» (src/graph/related.ts). */
  related?: RelatedDeps;
}

export class RequestError extends Error {}
const fail = (msg: string): never => {
  throw new RequestError(msg);
};
const obj = (p: unknown): Record<string, unknown> => (p && typeof p === 'object' ? (p as Record<string, unknown>) : {});
const text = (v: unknown, name: string, max: number, required = true): string => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) fail(`${name} is required`);
  if (s.length > max) fail(`${name} is longer than ${max} characters`);
  return s;
};
const isoDay = (v: unknown, name: string): string | null => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return fail(`${name} must be YYYY-MM-DD`);
  return v;
};
const isOutcome = (v: unknown): v is Outcome => typeof v === 'string' && (OUTCOMES as readonly string[]).includes(v);
const findings = (v: unknown, name: string): Finding[] => {
  if (!Array.isArray(v)) return fail(`${name} must be a list`);
  return v.map((x) => {
    const f = obj(x);
    if (typeof f.check !== 'string' || !/^G\d{1,2}$/.test(f.check) || !isOutcome(f.outcome) || typeof f.reason !== 'string') fail(`${name} has a malformed finding`);
    const params = Object.fromEntries(Object.entries(obj(f.params)).filter(([, p]) => typeof p === 'string' || typeof p === 'number')) as Record<string, string | number>;
    return { check: f.check, outcome: f.outcome, reason: String(f.reason).slice(0, 60), params } as Finding;
  });
};
const sizeOf = (p: unknown) => new TextEncoder().encode(JSON.stringify(p ?? null)).length;

/** Effective admin settings: stored values when valid, else config defaults. */
export function settingsOf(stored: Record<string, string>, cfg: ShipmentConfig): { layer: string; evidenceSharePct: number } {
  const layer = stored.layer && cfg.admin.layers.includes(stored.layer) ? stored.layer : cfg.screening.layer;
  const pct = Number(stored.evidenceSharePct);
  const ok = stored.evidenceSharePct !== undefined && Number.isFinite(pct) && pct >= cfg.admin.evidenceSharePct.min && pct <= cfg.admin.evidenceSharePct.max;
  return { layer, evidenceSharePct: ok ? pct : cfg.screening.evidenceSharePct };
}

// ---- Save a plot set from the Cutoff page: start → chunks → finish -------------------------------------------------

export async function saveStart(payload: unknown, caller: Caller, deps: ShipmentDeps): Promise<{ setId: string }> {
  const p = obj(payload);
  const commodity = text(p.commodity, 'commodity', 40);
  if (!deps.config.commodities.includes(commodity)) fail('commodity is not one of the configured commodities');
  const country = text(p.country, 'country', 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) fail('country must be an ISO 3166-1 alpha-2 code');
  const plotCount = Number(p.plotCount);
  if (!Number.isInteger(plotCount) || plotCount < 1 || plotCount > deps.config.maxPlots) fail(`plotCount must be 1–${deps.config.maxPlots}`);
  const sha = typeof p.fileSha256 === 'string' && /^[0-9a-f]{64}$/.test(p.fileSha256) ? p.fileSha256 : fail('fileSha256 must be 64 hex digits');
  const set: NewSet = {
    supplier: text(p.supplier, 'supplier', 200),
    commodity,
    country,
    periodStart: isoDay(p.periodStart, 'periodStart'),
    periodEnd: isoDay(p.periodEnd, 'periodEnd'),
    fileSha256: sha,
    plotCount,
    findings: findings(p.findings ?? [], 'findings'),
    isSample: false,
  };
  await deps.ready?.();
  const setId = await deps.store.createSet(set);
  await deps.store.audit(caller.accountId, 'set.save', `set:${setId}`, { supplier: set.supplier, commodity, country, plotCount });
  return { setId };
}

const SIGNALS = ['forest', 'edge', 'none', 'unavailable'];
function screeningOf(v: unknown, imagePrefix: string): StoredScreening | null {
  if (v === null || v === undefined) return null;
  const s = obj(v);
  const b = obj(s.bbox);
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
  if ((s.status !== 'done' && s.status !== 'unavailable') || !SIGNALS.includes(String(s.signal))) return fail('screening is malformed');
  if (!(['minLat', 'minLon', 'maxLat', 'maxLon'] as const).every((k) => num(b[k])) || !num(s.width) || !num(s.height)) return fail('screening box is malformed');
  const share = s.forestShare === null ? null : num(s.forestShare) && (s.forestShare as number) >= 0 && (s.forestShare as number) <= 1 ? (s.forestShare as number) : fail('forestShare must be 0–1');
  return {
    status: s.status,
    signal: s.signal as StoredScreening['signal'],
    forestShare: share,
    layer: String(s.layer ?? '').slice(0, 40),
    at: String(s.at ?? '').slice(0, 40),
    bbox: { minLat: b.minLat as number, minLon: b.minLon as number, maxLat: b.maxLat as number, maxLon: b.maxLon as number },
    width: s.width as number,
    height: s.height as number,
    metresPerPixel: num(s.metresPerPixel) ? (s.metresPerPixel as number) : 0,
    assumedHa: num(s.assumedHa) ? (s.assumedHa as number) : null,
    centrePixel: s.centrePixel === true,
    notice: String(s.notice ?? '').slice(0, 300),
    imageUrl: typeof s.imageUrl === 'string' && s.imageUrl.startsWith(imagePrefix) && s.imageUrl.length <= 2000 ? s.imageUrl : null,
  };
}

function plotOf(v: unknown, imagePrefix: string): NewPlot {
  const p = obj(v);
  if (!Number.isInteger(p.index) || (p.index as number) < 0) fail('plot index must be a non-negative integer');
  const kind = p.kind === 'point' || p.kind === 'polygon' ? p.kind : 'other';
  const points = Array.isArray(p.points) ? p.points : [];
  const polygons = Array.isArray(p.polygons) ? p.polygons : [];
  if (!points.every(isLonLat) || !polygons.every(isPolygon)) fail('plot geometry must be [lon, lat] positions');
  const areaHa = typeof p.areaHa === 'number' && Number.isFinite(p.areaHa) ? p.areaHa : null;
  return { index: p.index as number, label: text(p.label, 'plot label', 100), kind, points, polygons, areaHa, findings: findings(p.findings ?? [], 'plot findings'), screening: screeningOf(p.screening, imagePrefix) };
}

export async function saveChunk(payload: unknown, _caller: Caller, deps: ShipmentDeps): Promise<{ saved: number }> {
  if (sizeOf(payload) > deps.config.maxRequestBytes) fail(`chunk is over the ${deps.config.maxRequestBytes} byte limit`);
  const p = obj(payload);
  const setId = text(p.setId, 'setId', 36);
  if (!Array.isArray(p.plots) || p.plots.length === 0) fail('plots must be a non-empty list');
  const plots = (p.plots as unknown[]).map((x) => plotOf(x, deps.config.imagePrefix));
  await deps.ready?.();
  const [set] = await deps.store.getSets([setId]);
  if (!set || set.status !== 'saving') fail('plot set is not being saved');
  return { saved: await deps.store.addPlots(setId, plots) };
}

export async function saveFinish(payload: unknown, caller: Caller, deps: ShipmentDeps) {
  const setId = text(obj(payload).setId, 'setId', 36);
  await deps.ready?.();
  const r = await deps.store.finishSet(setId);
  await deps.store.audit(caller.accountId, r.ready ? 'set.ready' : 'set.incomplete', `set:${setId}`, r);
  if (r.ready) await deps.graph?.changed([setId]);
  return { setId, ...r };
}

// ---- Shipment panel ------------------------------------------------------------------------------------------------

export interface PanelPlot extends PlotRow {
  evidence: { note: string; reviewer: string; at: string }[];
}

export interface PanelState {
  issueKey: string | null;
  linked: (SetSummary & { quantityKg: number | null })[];
  available: SetSummary[];
  decision: Decision;
  plots: PanelPlot[];
  tasks: TaskText[];
  settings: { layer: string; evidenceSharePct: number };
  audit: { account: string | null; action: string; at: string }[];
  /** accountId → display name for everyone named in audit and evidence (PRD §5.5 «siapa bertindak»). */
  names: Record<string, string>;
}

/** Names for the accounts shown; a failed lookup leaves the ids (the UI falls back to them). */
async function namesOf(ids: (string | null)[], deps: ShipmentDeps): Promise<Record<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0 || !deps.people) return {};
  try {
    return await deps.people(unique);
  } catch {
    return {};
  }
}

const issueOf = (caller: Caller): string => caller.issueId ?? fail('no work item in the context');
const setLabel = (s: SetSummary) => `${s.supplier}, ${s.commodity}, ${s.country}`;

/** Engine input for stored sets (one entry per set, its plots and their evidence). The Rovo actions reuse it. */
export function toDecisionSets(sets: readonly SetSummary[], fileFindings: Map<string, Finding[]>, plots: readonly PlotRow[], ev: readonly EvidenceRow[]): DecisionSet[] {
  return sets.map((s) => ({
    id: s.id,
    label: setLabel(s),
    findings: fileFindings.get(s.id) ?? [],
    plots: plots
      .filter((p) => p.setId === s.id)
      .map((p) => ({ id: p.id, index: p.index, label: p.label, findings: p.findings, screening: p.screening, evidence: ev.filter((e) => e.plotId === p.id) })),
  }));
}

/** Decisions of many work items at once (group key → set ids): one read of the stored sets, plots and evidence for all. */
export async function decideMany(groups: ReadonlyMap<string, readonly string[]>, deps: Pick<ShipmentDeps, 'store' | 'config'>) {
  const ids = [...new Set([...groups.values()].flat())];
  const [sets, fileFindings, plots, stored] = await Promise.all([deps.store.getSets(ids), deps.store.setFindings(ids), deps.store.getPlots(ids), deps.store.getSettings()]);
  const ev = await deps.store.evidence(plots.map((p) => p.id));
  const rules = decisionRules(deps.config.decision, settingsOf(stored, deps.config).evidenceSharePct);
  const all = toDecisionSets(sets, fileFindings, plots, ev);
  const out = new Map<string, { decision: Decision; sets: SetSummary[] }>();
  for (const [key, setIds] of groups) {
    out.set(key, { decision: decide(all.filter((s) => setIds.includes(s.id)), rules), sets: sets.filter((s) => setIds.includes(s.id)) });
  }
  return out;
}

/** Decision, linked sets and follow-up task texts of one work item (the panel, follow-ups and the Rovo actions). */
export async function evaluate(issueId: string, locale: string | null, deps: ShipmentDeps) {
  const links = await deps.store.links(issueId);
  const ids = links.map((l) => l.setId);
  const [sets, fileFindings, plots, stored] = await Promise.all([deps.store.getSets(ids), deps.store.setFindings(ids), deps.store.getPlots(ids), deps.store.getSettings()]);
  const settings = settingsOf(stored, deps.config);
  const ev = await deps.store.evidence(plots.map((p) => p.id));
  const rules = decisionRules(deps.config.decision, settings.evidenceSharePct);
  const decision = decide(toDecisionSets(sets, fileFindings, plots, ev), rules);
  const { maxTasks, maxPlotsListed } = deps.config.decision.followUp;
  const raw = followUps(decision, maxTasks, maxPlotsListed);
  const tasks = raw.map((t) => deps.taskText(t, locale));
  return { links, sets, plots, ev, settings, decision, tasks, raw };
}

const sameSummary = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Marks each follow-up that already exists as a sub-task of the work item (same summary in any task language), so
 * «Create follow-up tasks» and the Rovo action never create it twice (C9s). An unreadable list = nothing marked.
 */
export async function markExisting(issueKey: string | null, raw: readonly FollowUp[], tasks: readonly TaskText[], deps: ShipmentDeps): Promise<TaskText[]> {
  if (!issueKey || !deps.existingSubtasks || tasks.length === 0) return [...tasks];
  let have: { key: string; summary: string }[];
  try {
    have = await deps.existingSubtasks(issueKey);
  } catch {
    return [...tasks];
  }
  const byText = new Map(have.map((h) => [sameSummary(h.summary), h.key]));
  return tasks.map((t, i) => {
    const names = [t.summary, ...(deps.taskLocales ?? []).map((l) => deps.taskText(raw[i]!, l).summary)];
    const key = names.map((n) => byText.get(sameSummary(n))).find(Boolean);
    return key ? { ...t, existing: key } : t;
  });
}

export async function panel(_payload: unknown, caller: Caller, deps: ShipmentDeps): Promise<PanelState> {
  const issueId = issueOf(caller);
  await deps.ready?.();
  const { links, sets, plots, ev, settings, decision, tasks: fresh, raw } = await evaluate(issueId, caller.locale, deps);
  const tasks = await markExisting(caller.issueKey, raw, fresh, deps);
  const linkedIds = new Set(links.map((l) => l.setId));
  const all = await deps.store.listSets(deps.config.decision.setsOffered);
  const audit = await deps.store.auditFor(`issue:${issueId}`, deps.config.decision.auditShown);
  const names = await namesOf([...audit.map((a) => a.account), ...ev.map((e) => e.reviewer)], deps);
  return {
    issueKey: caller.issueKey,
    linked: sets.map((s) => ({ ...s, quantityKg: links.find((l) => l.setId === s.id)?.quantityKg ?? null })),
    available: all.filter((s) => !linkedIds.has(s.id)),
    decision,
    plots: plots.map((p) => ({ ...p, evidence: ev.filter((e) => e.plotId === p.id).map(({ note, reviewer, at }) => ({ note, reviewer, at })) })),
    tasks,
    settings,
    audit: audit.map(({ account, action, at }) => ({ account, action, at })),
    names,
  };
}

export async function plotGeometry(payload: unknown, caller: Caller, deps: ShipmentDeps) {
  issueOf(caller);
  await deps.ready?.();
  return deps.store.getGeometry(text(obj(payload).plotId, 'plotId', 36));
}

/** One page of the export: the linked sets (with their file findings) and the next slice of plots with geometry. */
export interface ExportPage {
  sets: ExportSet[];
  plots: ExportPlot[];
  page: number;
  pages: number;
}

export async function exportPage(payload: unknown, caller: Caller, deps: ShipmentDeps): Promise<ExportPage> {
  const issueId = issueOf(caller);
  const page = Number(obj(payload).page ?? 0);
  if (!Number.isInteger(page) || page < 0) fail('page must be a whole number');
  await deps.ready?.();
  const ids = (await deps.store.links(issueId)).map((l) => l.setId);
  const [sets, fileFindings, rows] = await Promise.all([deps.store.getSets(ids), deps.store.setFindings(ids), deps.store.getPlots(ids)]);
  const size = Math.max(1, deps.config.export.pagePlots);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  if (page >= pages) fail('no such export page');
  const slice = rows.slice(page * size, (page + 1) * size);
  const geometry = await deps.store.getGeometries(slice.map((r) => r.id));
  if (page === pages - 1) await deps.store.audit(caller.accountId, 'shipment.export', `issue:${issueId}`, { sets: sets.length, plots: rows.length });
  return {
    sets: sets.map((x) => ({ id: x.id, supplier: x.supplier, commodity: x.commodity, country: x.country, findings: fileFindings.get(x.id) ?? [] })),
    plots: slice.map((r) => {
      const g = geometry.get(r.id);
      return { id: r.id, setId: r.setId, index: r.index, label: r.label, kind: g?.kind ?? 'other', points: g?.points ?? [], polygons: g?.polygons ?? [], areaHa: g?.areaHa ?? r.areaHa, findings: r.findings };
    }),
    page,
    pages,
  };
}

export async function linkSet(payload: unknown, caller: Caller, deps: ShipmentDeps): Promise<{ ok: true }> {
  const issueId = issueOf(caller);
  const p = obj(payload);
  const setId = text(p.setId, 'setId', 36);
  const qty = p.quantityKg === null || p.quantityKg === undefined || p.quantityKg === '' ? null : Number(p.quantityKg);
  if (qty !== null && (!Number.isFinite(qty) || qty < 0 || qty >= 1e11)) fail('quantityKg must be a positive number');
  await deps.ready?.();
  const [set] = await deps.store.getSets([setId]);
  if (!set || set.status !== 'ready') fail('plot set not found');
  await deps.store.link(issueId, setId, set!.commodity, qty);
  await deps.store.audit(caller.accountId, 'shipment.link', `issue:${issueId}`, { setId, quantityKg: qty });
  return { ok: true };
}

export async function unlinkSet(payload: unknown, caller: Caller, deps: ShipmentDeps): Promise<{ ok: true }> {
  const issueId = issueOf(caller);
  const setId = text(obj(payload).setId, 'setId', 36);
  await deps.ready?.();
  await deps.store.unlink(issueId, setId);
  await deps.store.audit(caller.accountId, 'shipment.unlink', `issue:${issueId}`, { setId });
  return { ok: true };
}

export async function addEvidence(payload: unknown, caller: Caller, deps: ShipmentDeps) {
  const issueId = issueOf(caller);
  const reviewer = caller.accountId ?? fail('evidence needs a signed-in reviewer');
  const p = obj(payload);
  const plotId = text(p.plotId, 'plotId', 36);
  const note = text(p.note, 'note', 2000);
  await deps.ready?.();
  const ids = (await deps.store.links(issueId)).map((l) => l.setId);
  const plot = (await deps.store.getPlots(ids)).find((x) => x.id === plotId) ?? fail('plot is not in a plot set linked to this work item');
  const row = await deps.store.addEvidence(plotId, note, reviewer);
  await deps.store.audit(reviewer, 'evidence.add', `issue:${issueId}`, { plotId });
  await deps.graph?.changed([plot.setId]);
  return row;
}

export async function createFollowUps(_payload: unknown, caller: Caller, deps: ShipmentDeps): Promise<{ keys: string[]; existing: string[] }> {
  const issueId = issueOf(caller);
  const issueKey = caller.issueKey ?? fail('no work item key in the context');
  if (!deps.createSubtasks) fail('creating tasks is not available here');
  await deps.ready?.();
  const { tasks: fresh, raw } = await evaluate(issueId, caller.locale, deps);
  const marked = await markExisting(issueKey, raw, fresh, deps);
  const existing = marked.flatMap((t) => (t.existing ? [t.existing] : []));
  const tasks = marked.filter((t) => !t.existing);
  if (tasks.length === 0) return { keys: [], existing };
  const keys = await deps.createSubtasks!(issueKey, tasks);
  await deps.store.audit(caller.accountId, 'tasks.create', `issue:${issueId}`, { keys });
  return { keys, existing };
}

// ---- Admin page ----------------------------------------------------------------------------------------------------

export async function adminState(_payload: unknown, caller: Caller, deps: ShipmentDeps) {
  if (caller.moduleKey !== deps.config.adminModuleKey) fail('admin settings are read from the admin page only');
  await deps.ready?.();
  const stored = await deps.store.getSettings();
  const audit = await deps.store.auditFor(null, deps.config.decision.auditShown);
  return {
    settings: settingsOf(stored, deps.config),
    defaults: { layer: deps.config.screening.layer, evidenceSharePct: deps.config.screening.evidenceSharePct },
    layers: deps.config.admin.layers,
    bounds: deps.config.admin.evidenceSharePct,
    audit,
    names: await namesOf(audit.map((a) => a.account), deps),
  };
}

export async function adminSave(payload: unknown, caller: Caller, deps: ShipmentDeps) {
  if (caller.moduleKey !== deps.config.adminModuleKey) fail('admin settings are saved from the admin page only');
  const p = obj(payload);
  const layer = text(p.layer, 'layer', 40);
  if (!deps.config.admin.layers.includes(layer)) fail('layer is not one of the configured layers');
  const pct = Number(p.evidenceSharePct);
  const { min, max } = deps.config.admin.evidenceSharePct;
  if (!Number.isFinite(pct) || pct < min || pct > max) fail(`evidenceSharePct must be ${min}–${max}`);
  await deps.ready?.();
  await deps.store.putSetting('layer', layer);
  await deps.store.putSetting('evidenceSharePct', String(pct));
  await deps.store.audit(caller.accountId, 'admin.save', 'admin', { layer, evidenceSharePct: pct });
  // The forest threshold changes every set's own verdict, so the recent documents are sent again.
  await deps.graph?.all();
  return adminState(null, caller, deps);
}

/** Wraps a function so a bad request comes back as { error } instead of a Forge invoke failure. */
export function answer<T, D = ShipmentDeps>(fn: (payload: unknown, caller: Caller, deps: D) => Promise<T>) {
  return async (payload: unknown, caller: Caller, deps: D): Promise<T | { error: string }> => {
    try {
      return await fn(payload, caller, deps);
    } catch (err) {
      if (err instanceof RequestError) return { error: err.message };
      throw err;
    }
  };
}

/** Resolver keys → functions (src/index.ts defines each in Forge; the preview server answers the same keys). */
export const SHIPMENT_FUNCTIONS: Readonly<Record<string, (payload: unknown, caller: Caller, deps: ShipmentDeps) => Promise<unknown>>> = {
  'set.start': saveStart,
  'set.chunk': saveChunk,
  'set.finish': saveFinish,
  'shipment.panel': panel,
  'shipment.geometry': plotGeometry,
  'shipment.export': exportPage,
  'shipment.link': linkSet,
  'shipment.unlink': unlinkSet,
  'shipment.evidence': addEvidence,
  'shipment.tasks': createFollowUps,
  'shipment.related': (payload, caller, deps) => relatedWork(payload, caller, deps.related),
  'admin.state': adminState,
  'admin.save': adminSave,
};
