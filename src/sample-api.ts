// «Load sample» / «Remove sample» / «Re-run live» (PRD §5.7, PELAN C9) behind the Cutoff page. Pure: Forge wiring is in
// src/index.ts, the preview server wires the same functions to memory storage and a stand-in Jira. Work items and the
// sample project are created AS THE USER (src/jira-sample.ts); the plot sets come from data/sample.json.
import type { SampleData } from './sample/types.js';
import type { Caller, TaskText } from './shipment-api.js';
import { RequestError } from './shipment-api.js';
import type { PlotGeometry, SampleRemoved, ShipmentStore, StoredScreening } from './storage/shipment-store.js';
import type { GraphNotifier } from './graph/sync.js';

export interface SampleJira {
  findProject(key: string): Promise<{ id: string; key: string } | null>;
  /** 'forbidden' when the user may not create projects (PRD §5.7: then the user picks an existing one). */
  createProject(key: string, name: string): Promise<{ id: string; key: string } | 'forbidden'>;
  /** Projects where the user may create work items, for the picker. */
  projects(): Promise<{ key: string; name: string }[]>;
  createIssues(projectId: string, items: TaskText[]): Promise<{ id: string; key: string }[]>;
  /** true when the work item is gone (deleted now or already). */
  deleteIssue(id: string): Promise<boolean>;
  deleteProject(key: string): Promise<boolean>;
}

export interface SampleDeps {
  store: ShipmentStore;
  data: SampleData;
  project: { key: string; name: string };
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
}

export interface SampleState {
  projectKey: string;
  projectId: string;
  createdProject: boolean;
  issues: { id: string; key: string; ref: string }[];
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
const screenedAt = (data: SampleData) => data.sets.flatMap((s) => s.plots.map((p) => p.screening?.at ?? '')).filter(Boolean).sort()[0] ?? null;

export interface SampleView {
  loaded: (SampleState & { shipments: { key: string; ref: string; summary: string; decision: string }[] }) | null;
  counts: { suppliers: number; plots: number; shipments: number };
  screenedAt: string | null;
  rescreen: number;
}

export async function sampleState(_payload: unknown, _caller: Caller, deps: SampleDeps): Promise<SampleView> {
  await deps.ready?.();
  const state = await stateOf(deps);
  const { data } = deps;
  return {
    loaded: state && {
      ...state,
      shipments: state.issues.map((i) => {
        const sh = data.shipments.find((x) => x.ref === i.ref);
        return { key: i.key, ref: i.ref, summary: sh?.summary ?? '', decision: sh?.decision ?? '' };
      }),
    },
    counts: { suppliers: new Set(data.sets.map((s) => s.supplier)).size, plots: data.sets.reduce((n, s) => n + s.plots.length, 0), shipments: data.shipments.length },
    screenedAt: screenedAt(data),
    rescreen: deps.screen ? screenedLabels(data).length : 0,
  };
}

export async function sampleLoad(payload: unknown, caller: Caller, deps: SampleDeps): Promise<SampleView | { needProject: true; projects: { key: string; name: string }[] }> {
  const jira = deps.jira ?? fail('loading the sample is not available here');
  await deps.ready?.();
  if (await stateOf(deps)) return sampleState(null, caller, deps);
  const chosen = (payload as { projectKey?: unknown } | null)?.projectKey;
  let project: { id: string; key: string } | null;
  let created = false;
  if (typeof chosen === 'string' && chosen) {
    if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(chosen)) fail('projectKey is not a Jira project key');
    project = (await jira.findProject(chosen)) ?? fail(`project ${chosen} was not found`);
  } else {
    project = await jira.findProject(deps.project.key);
    if (!project) {
      const made = await jira.createProject(deps.project.key, deps.project.name);
      if (made === 'forbidden') return { needProject: true, projects: await jira.projects() };
      project = made;
      created = true;
    }
  }
  const { data } = deps;
  const issues = await jira.createIssues(project.id, data.shipments.map((sh) => deps.issueText(sh, data, caller.locale)));
  if (issues.length !== data.shipments.length) {
    for (const i of issues) await jira.deleteIssue(i.id);
    if (created) await jira.deleteProject(project.key);
    fail(`Jira created ${issues.length} of ${data.shipments.length} work items; nothing was kept`);
  }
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
  const state: SampleState = {
    projectKey: project.key,
    projectId: project.id,
    createdProject: created,
    issues: issues.map((i, n) => ({ ...i, ref: data.shipments[n]!.ref })),
    setIds: [...setIds.values()],
    loadedAt: new Date().toISOString(),
    by: caller.accountId,
  };
  await deps.store.putSetting(SETTING, JSON.stringify(state));
  await deps.store.audit(caller.accountId, 'sample.load', 'sample', { project: project.key, created, issues: issues.map((i) => i.key) });
  await deps.graph?.changed(state.setIds);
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
  if (state && state.issues.length) {
    const jira = deps.jira ?? fail('removing the sample work items is not available here');
    for (const i of state.issues) ((await jira.deleteIssue(i.id).catch(() => false)) ? removedIssues.push(i.key) : failed.push(i));
  }
  const project = state?.createdProject && failed.length === 0 && (await deps.jira!.deleteProject(state.projectKey).catch(() => false)) ? state.projectKey : null;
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
