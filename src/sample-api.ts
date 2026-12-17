// «Load sample» / «Remove sample» / «Re-run live» (PRD §5.7, PELAN C9) behind the Cutoff page. Pure: Forge wiring is in
// src/index.ts, the preview server wires the same functions to memory storage and a stand-in Jira. Work items and the
// sample project are created AS THE USER (src/jira-sample.ts); the plot sets come from data/sample.json.
import type { SampleData } from './sample/types.js';
import type { Caller, ShipmentConfig, TaskText } from './shipment-api.js';
import { decideMany, RequestError } from './shipment-api.js';
import type { PlotGeometry, SampleRemoved, ShipmentStore, StoredScreening } from './storage/shipment-store.js';
import type { GraphNotifier } from './graph/sync.js';
import type { PanelProperty } from './jira-sample.js';

export interface SampleProject {
  id: string;
  key: string;
  name: string;
}

export interface SampleJira {
  findProject(key: string): Promise<SampleProject | null>;
  /**
   * 'forbidden' when the user may not create projects (PRD §5.7: then the user picks an existing one); 'taken' when Jira
   * still holds the key or the name, as it does for a project in its trash.
   */
  createProject(key: string, name: string): Promise<SampleProject | 'forbidden' | 'taken'>;
  /** Brings the project back from the Jira trash, only when it carries exactly this name (another project is never restored). */
  restoreProject(key: string, name: string): Promise<SampleProject | null>;
  /** Projects where the user may create work items, for the picker. */
  projects(): Promise<{ key: string; name: string }[]>;
  createIssues(projectId: string, items: TaskText[]): Promise<{ id: string; key: string }[]>;
  /** Work items by id or key as the user sees them; missing ones are left out. Read directly, not through search (its index lags). */
  readIssues(idsOrKeys: string[]): Promise<{ id: string; key: string; projectId: string; summary: string }[]>;
  /** true when the work item is gone (deleted now or already). */
  deleteIssue(id: string): Promise<boolean>;
  deleteProject(key: string): Promise<boolean>;
  /**
   * Opens the Cutoff issue panel on these work items the way Jira records a panel the user added (PELAN H1f, D85): the
   * judge opens CUT-1 and sees the decision without «View app actions». Returns how many show it; never throws.
   */
  showPanel(issueIds: string[], panel: PanelProperty): Promise<number>;
}

export interface SampleDeps {
  store: ShipmentStore;
  data: SampleData;
  /** config/sample.json → project; `lookback` = how many of its first work items Load sample checks for reuse. */
  project: { key: string; name: string; lookback: number };
  config: ShipmentConfig;
  /** WMS URL the stored images were read from, and the one this runtime shows (the preview serves its own tile). */
  wmsUrl: string;
  imagePrefix: string;
  /** Text of one sample work item in the caller's language (src/sample-text.ts). */
  issueText: (shipment: SampleData['shipments'][number], data: SampleData, locale: string | null) => TaskText;
  jira?: SampleJira;
  /** Screens one stored plot against the live 2020 map («Re-run live»). */
  screen?: (plot: PlotGeometry) => Promise<StoredScreening | null>;
  ready?: () => Promise<unknown>;
  /** Teamwork Graph connector: sample sets get documents on load and lose them on removal (syncFidelity mirror). */
  graph?: GraphNotifier;
  /** Issue properties of the Cutoff panel in this app and environment (src/index.ts, from the Forge context); absent = not opened. */
  panel?: () => PanelProperty | null;
}

export interface SampleState {
  projectKey: string;
  projectId: string;
  createdProject: boolean;
  issues: { id: string; key: string; ref: string }[];
  /** Empty while only the work items exist: a load that stopped, or a removal Jira did not finish. */
  setIds: string[];
  loadedAt: string;
  by: string | null;
}

const SETTING = 'sample';
const fail = (msg: string): never => {
  throw new RequestError(msg);
};

async function stateOf(deps: SampleDeps): Promise<SampleState | null> {
  const raw = (await deps.store.getSettings())[SETTING];
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SampleState;
  } catch {
    return null;
  }
}

/** Plots that carry a stored screening, in data order: what «Re-run live» walks through. */
const screenedLabels = (data: SampleData) => data.sets.flatMap((s) => s.plots.filter((p) => p.screening).map((p) => p.label));
/** The oldest stored map answer: what the strip dates, also after «Re-run live» replaced some or all of them. */
const oldest = (plots: readonly { screening: { at: string } | null }[]) => plots.map((p) => p.screening?.at ?? '').filter(Boolean).sort()[0] ?? null;

/** The decision each sample panel shows now, from the stored sets (evidence and «Re-run live» may have changed it). */
async function decisionsOf(state: SampleState, deps: SampleDeps): Promise<Map<string, string>> {
  const links = await Promise.all(state.issues.map(async (i) => [i.id, (await deps.store.links(i.id)).map((l) => l.setId)] as const));
  return new Map([...(await decideMany(new Map(links), deps))].map(([id, r]) => [id, r.decision.outcome]));
}

export interface SampleView {
  /** `partial`: the sample work items are there, the plot sets are not; Load sample completes it, Remove sample tries again. */
  loaded: (SampleState & { partial: boolean; shipments: { key: string; ref: string; summary: string; decision: string }[] }) | null;
  counts: { suppliers: number; plots: number; shipments: number };
  screenedAt: string | null;
  rescreen: number;
}

export async function sampleState(_payload: unknown, _caller: Caller, deps: SampleDeps): Promise<SampleView> {
  await deps.ready?.();
  const state = await stateOf(deps);
  const { data } = deps;
  const partial = state?.setIds.length === 0;
  const decisions = state && !partial ? await decisionsOf(state, deps) : null;
  return {
    loaded: state && {
      ...state,
      partial,
      shipments: state.issues.map((i) => {
        const sh = data.shipments.find((x) => x.ref === i.ref);
        return { key: i.key, ref: i.ref, summary: sh?.summary ?? '', decision: decisions?.get(i.id) ?? '' };
      }),
    },
    counts: { suppliers: new Set(data.sets.map((s) => s.supplier)).size, plots: data.sets.reduce((n, s) => n + s.plots.length, 0), shipments: data.shipments.length },
    screenedAt: oldest(state && !partial ? await deps.store.getPlots(state.setIds) : data.sets.flatMap((s) => s.plots)),
    rescreen: deps.screen ? screenedLabels(data).length : 0,
  };
}

/** The sample project: the one that exists, a new one, or the one an earlier «Remove sample» moved to the Jira trash. */
async function openProject(jira: SampleJira, { key, name }: SampleDeps['project']): Promise<{ project: SampleProject; created: boolean } | null> {
  const found = await jira.findProject(key);
  // Only the project Cutoff makes carries this exact name: it stays the sample's own when the app lost its record of it.
  if (found) return { project: found, created: found.name === name };
  const made = await jira.createProject(key, name);
  if (made !== 'taken') return made === 'forbidden' ? null : { project: made, created: true };
  const restored = await jira.restoreProject(key, name);
  return restored && { project: restored, created: true };
}

/** Sample work items already in the project (a restored project, an unfinished removal), by shipment reference. */
async function existingIssues(jira: SampleJira, project: SampleProject, created: boolean, state: SampleState | null, deps: SampleDeps) {
  const own = created ? Array.from({ length: deps.project.lookback }, (_, n) => `${project.key}-${n + 1}`) : [];
  const wanted = [...new Set([...(state?.issues.map((i) => i.id) ?? []), ...own])];
  const out = new Map<string, { id: string; key: string }>();
  if (wanted.length === 0) return out;
  const there = (await jira.readIssues(wanted)).filter((i) => i.projectId === project.id);
  for (const sh of deps.data.shipments) {
    const hit = there.find((i) => i.summary.endsWith(sh.ref));
    if (hit) out.set(sh.ref, { id: hit.id, key: hit.key });
  }
  return out;
}

export async function sampleLoad(payload: unknown, caller: Caller, deps: SampleDeps): Promise<SampleView | { needProject: true; projects: { key: string; name: string }[] }> {
  const jira = deps.jira ?? fail('loading the sample is not available here');
  await deps.ready?.();
  const before = await stateOf(deps);
  if (before?.setIds.length) return sampleState(null, caller, deps);
  const chosen = (payload as { projectKey?: unknown } | null)?.projectKey;
  let project: SampleProject;
  let created = false;
  if (typeof chosen === 'string' && chosen) {
    if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(chosen)) fail('projectKey is not a Jira project key');
    project = (await jira.findProject(chosen)) ?? fail(`project ${chosen} was not found`);
  } else {
    const kept = before && before.projectKey !== deps.project.key ? await jira.findProject(before.projectKey) : null;
    const open = kept ? { project: kept, created: before!.createdProject } : await openProject(jira, deps.project);
    if (!open) return { needProject: true, projects: await jira.projects() };
    ({ project, created } = open);
  }
  const { data } = deps;
  const reused = await existingIssues(jira, project, created, before, deps);
  const missing = data.shipments.filter((sh) => !reused.has(sh.ref));
  const made = missing.length ? await jira.createIssues(project.id, missing.map((sh) => deps.issueText(sh, data, caller.locale))) : [];
  if (made.length !== missing.length) {
    const projectGone = created && reused.size === 0 && (await jira.deleteProject(project.key));
    if (!projectGone) for (const i of made) await jira.deleteIssue(i.id);
    fail(`Jira created ${made.length} of ${missing.length} work items; nothing was kept`);
  }
  const issues = data.shipments.map((sh) => reused.get(sh.ref) ?? made[missing.indexOf(sh)]!);
  const base = {
    projectKey: project.key,
    projectId: project.id,
    createdProject: created,
    issues: issues.map((i, n) => ({ ...i, ref: data.shipments[n]!.ref })),
    by: caller.accountId,
  };
  const save = (setIds: string[]) => deps.store.putSetting(SETTING, JSON.stringify({ ...base, setIds, loadedAt: new Date().toISOString() } satisfies SampleState));
  // Recorded before the plot sets: a load that stops here is completed (or removed) later instead of being forgotten.
  await save([]);
  await deps.store.removeSample();
  const setIds = new Map<string, string>();
  for (const s of data.sets) {
    const id = await deps.store.createSet({ ...s, findings: s.findings, isSample: true, plotCount: s.plots.length });
    await deps.store.addPlots(id, s.plots.map((p) => ({ ...p, screening: p.screening && { ...p.screening, imageUrl: imageFor(p.screening.imageUrl, deps) } })));
    await deps.store.finishSet(id);
    setIds.set(s.key, id);
  }
  for (const [n, sh] of data.shipments.entries()) {
    const share = Math.round(sh.quantityKg / sh.sets.length);
    for (const key of sh.sets) await deps.store.link(issues[n]!.id, setIds.get(key)!, data.sets.find((s) => s.key === key)!.commodity, share);
  }
  await save([...setIds.values()]);
  // After the sample is complete: a panel Jira will not open leaves «View app actions» → Cutoff, and the sample stands.
  const panel = deps.panel?.() ?? null;
  const panelOpen = panel ? await jira.showPanel(issues.map((i) => i.id), panel).catch(() => 0) : 0;
  await deps.store.audit(caller.accountId, 'sample.load', 'sample', { project: project.key, created, issues: issues.map((i) => i.key), reused: reused.size, panelOpen });
  await deps.graph?.changed([...setIds.values()]);
  return sampleState(null, caller, deps);
}

/** The preview serves its own map: stored JRC image URLs are re-pointed at it (same query). */
function imageFor(url: string | null, deps: SampleDeps): string | null {
  if (!url || !url.startsWith(deps.wmsUrl)) return url;
  return deps.imagePrefix + url.slice(deps.wmsUrl.length);
}

export interface SampleRemoval extends SampleRemoved {
  issues: string[];
  project: string | null;
  /** Work items Jira did not delete (no permission, or an error); they stay listed for another try. */
  failed: string[];
}

export async function sampleRemove(_payload: unknown, caller: Caller, deps: SampleDeps): Promise<SampleRemoval> {
  await deps.ready?.();
  const state = await stateOf(deps);
  const removedIssues: string[] = [];
  const failed: SampleState['issues'] = [];
  let project: string | null = null;
  if (state) {
    const jira = deps.jira ?? fail('removing the sample work items is not available here');
    // The project goes first, with everything in it: Jira does not give the creator «Delete work items» in a new project,
    // so deleting the items one by one fails there. Restorable from the Jira trash; Load sample restores it too.
    if (state.createdProject && (await jira.deleteProject(state.projectKey).catch(() => false))) {
      project = state.projectKey;
      removedIssues.push(...state.issues.map((i) => i.key));
    } else {
      for (const i of state.issues) ((await jira.deleteIssue(i.id).catch(() => false)) ? removedIssues.push(i.key) : failed.push(i));
    }
  }
  if (state?.setIds.length) await deps.graph?.removed(state.setIds);
  const rows = await deps.store.removeSample();
  if (failed.length && state) await deps.store.putSetting(SETTING, JSON.stringify({ ...state, issues: failed, setIds: [] }));
  else await deps.store.putSetting(SETTING, '');
  const out: SampleRemoval = { ...rows, issues: removedIssues, project, failed: failed.map((i) => i.key) };
  await deps.store.audit(caller.accountId, 'sample.remove', 'sample', out);
  return out;
}

/** «Re-run live»: screens the n-th stored sample plot against the live map, one plot per invoke (D34). */
export async function sampleRescreen(payload: unknown, _caller: Caller, deps: SampleDeps) {
  const screen = deps.screen ?? fail('live screening is not available here');
  const n = Number((payload as { n?: unknown } | null)?.n);
  const labels = screenedLabels(deps.data);
  if (!Number.isInteger(n) || n < 0 || n >= labels.length) fail(`n must be 0–${labels.length - 1}`);
  await deps.ready?.();
  const state = (await stateOf(deps)) ?? fail('the sample is not loaded');
  const plot = (await deps.store.getPlots(state.setIds)).find((p) => p.label === labels[n]) ?? fail('sample plot not found');
  const geometry = (await deps.store.getGeometry(plot.id)) ?? fail('sample plot has no geometry');
  const result = await screen(geometry);
  // Only a map that answered replaces the dated answer; a failed live call leaves the stored one (and says so).
  if (result?.status === 'done') {
    await deps.store.setScreening(plot.id, result);
    // The verdict of the set may change; send its document once, after the last plot of the walk.
    if (n === labels.length - 1) await deps.graph?.changed(state.setIds);
  }
  return { n, of: labels.length, label: plot.label, status: result?.status ?? null, forestShare: result?.forestShare ?? null, at: result?.at ?? null };
}

export const SAMPLE_FUNCTIONS: Readonly<Record<string, (payload: unknown, caller: Caller, deps: SampleDeps) => Promise<unknown>>> = {
  'sample.state': sampleState,
  'sample.load': sampleLoad,
  'sample.remove': sampleRemove,
  'sample.rescreen': sampleRescreen,
};
