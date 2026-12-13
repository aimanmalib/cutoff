// «Load sample» / «Remove sample» / «Re-run live» over the memory store and a stand-in Jira (H2: the panel shows the
// decisions docs/JUDGES.md prints; Remove leaves the site as it was).
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };
import * as ship from '../../src/shipment-api.js';
import * as sample from '../../src/sample-api.js';
import { taskText } from '../../src/follow-up-text.js';
import { sampleIssueText } from '../../src/sample-text.js';
import { memoryShipmentStore } from '../../src/storage/memory-store.js';
import { shipmentConfig } from '../../src/shipment-config.js';
import type { SampleData } from '../../src/sample/build.js';
import type { StoredScreening } from '../../src/storage/shipment-store.js';

const d = data as unknown as SampleData;
const caller: ship.Caller = { accountId: 'acc-1', moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en_US' };

function setup(opts: { forbidden?: boolean; failDelete?: string[]; cut?: boolean; screen?: StoredScreening | null } = {}) {
  const store = memoryShipmentStore();
  const projects = new Map<string, string>([['OPS', '10300']]);
  if (opts.cut) projects.set('CUT', '10200');
  const created: { projectId: string; summaries: string[] }[] = [];
  const deleted: string[] = [];
  const deletedProjects: string[] = [];
  let next = 10100;
  const jira: sample.SampleJira = {
    findProject: async (key) => (projects.has(key) ? { id: projects.get(key)!, key } : null),
    createProject: async (key) => {
      if (opts.forbidden) return 'forbidden';
      projects.set(key, '10200');
      return { id: '10200', key };
    },
    projects: async () => [...projects.keys()].map((key) => ({ key, name: key })),
    createIssues: async (projectId, items) => {
      created.push({ projectId, summaries: items.map((i) => i.summary) });
      return items.map(() => ({ id: String(++next), key: `X-${next - 10100}` }));
    },
    deleteIssue: async (id) => {
      if (opts.failDelete?.includes(id)) return false;
      deleted.push(id);
      return true;
    },
    deleteProject: async (key) => (deletedProjects.push(key), true),
  };
  const deps: sample.SampleDeps = {
    store,
    data: d,
    project: { key: 'CUT', name: 'Cutoff sample' },
    wmsUrl: rules.screening.wmsUrl,
    imagePrefix: rules.screening.wmsUrl,
    issueText: sampleIssueText,
    jira,
    screen: async () => opts.screen ?? null,
  };
  const shipDeps: ship.ShipmentDeps = { store, config: shipmentConfig(), taskText };
  const panelOf = (issueId: string) => ship.panel(null, { ...caller, moduleKey: 'cutoff-shipment-panel', issueId, issueKey: 'X' }, shipDeps);
  return { store, deps, created, deleted, deletedProjects, panelOf };
}

const loaded = (v: unknown) => (v as sample.SampleView).loaded!;

describe('sample.load', () => {
  it('creates CUT and five shipment work items as the user; each panel shows the decision the data (and JUDGES.md) states', async () => {
    const t = setup();
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    expect(view.projectKey).toBe('CUT');
    expect(view.createdProject).toBe(true);
    expect(t.created).toHaveLength(1);
    expect(t.created[0]!.summaries).toEqual(d.shipments.map((s) => `${s.summary} · ${s.ref}`));
    expect(view.issues).toHaveLength(5);
    for (const [n, issue] of view.issues.entries()) {
      const panel = await t.panelOf(issue.id);
      expect(panel.decision.outcome).toBe(d.shipments[n]!.decision);
      expect(panel.linked.map((s) => s.supplier)).toEqual(d.shipments[n]!.sets.map((k) => d.sets.find((s) => s.key === k)!.supplier));
    }
    const sets = await t.store.listSets(100);
    expect(sets).toHaveLength(6);
    expect((await t.store.getPlots(sets.map((s) => s.id))).length).toBe(d.sets.reduce((n, s) => n + s.plots.length, 0));
  });

  it('writes the synthetic-data notice into every work item', async () => {
    const text = sampleIssueText(d.shipments[2]!, d, 'en');
    expect(text.lines[0]).toContain('Sample plots are synthetic shapes. They do not represent real farms or companies.');
    expect(text.lines.filter((l) => l.startsWith('- '))).toHaveLength(2);
    expect(sampleIssueText(d.shipments[0]!, d, 'ms').lines[0]).toContain('Plot contoh ialah bentuk sintetik');
  });

  it('is idempotent: a second load returns the loaded sample and creates nothing', async () => {
    const t = setup();
    await sample.sampleLoad(null, caller, t.deps);
    const again = loaded(await sample.sampleLoad(null, caller, t.deps));
    expect(t.created).toHaveLength(1);
    expect(again.issues).toHaveLength(5);
  });

  it('reuses an existing CUT and does not claim it was created', async () => {
    const t = setup({ cut: true });
    expect(loaded(await sample.sampleLoad(null, caller, t.deps)).createdProject).toBe(false);
    const removed = await sample.sampleRemove(null, caller, t.deps);
    expect(removed.project).toBeNull();
    expect(t.deletedProjects).toEqual([]);
  });

  it('asks for a project when the user may not create one, then loads into the chosen project', async () => {
    const t = setup({ forbidden: true });
    expect(await sample.sampleLoad(null, caller, t.deps)).toEqual({ needProject: true, projects: [{ key: 'OPS', name: 'OPS' }] });
    expect(t.created).toEqual([]);
    const view = loaded(await sample.sampleLoad({ projectKey: 'OPS' }, caller, t.deps));
    expect(view.projectKey).toBe('OPS');
    expect(t.created[0]!.projectId).toBe('10300');
    await expect(sample.sampleLoad({ projectKey: 'bad key' }, caller, setup().deps)).rejects.toThrow(/project key/);
  });

  it('re-points stored map images at the runtime WMS (the preview serves its own tile)', async () => {
    const t = setup();
    t.deps.imagePrefix = 'http://127.0.0.1:4320/wms';
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    const plots = await t.store.getPlots(view.setIds);
    const shown = plots.filter((p) => p.screening);
    expect(shown.length).toBeGreaterThan(0);
    for (const p of shown) expect(p.screening!.imageUrl).toMatch(/^http:\/\/127\.0\.0\.1:4320\/wms\?/);
  });
});

describe('sample.remove', () => {
  it('deletes the work items and the project it created, every sample row, and keeps the user’s own plot set', async () => {
    const t = setup();
    const own = await t.store.createSet({ supplier: 'Mine', commodity: 'cocoa', country: 'CI', periodStart: null, periodEnd: null, fileSha256: 'a'.repeat(64), plotCount: 0, findings: [], isSample: false });
    await t.store.finishSet(own);
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    const forestPlot = (await t.store.getPlots(view.setIds)).find((p) => (p.screening?.forestShare ?? 0) > 0.5)!;
    await t.store.addEvidence(forestPlot.id, 'Field visit', 'acc-1');
    const out = await sample.sampleRemove(null, caller, t.deps);
    expect(out).toMatchObject({ issues: view.issues.map((i) => i.key), project: 'CUT', failed: [], sets: 6, plots: 40, links: 6, evidence: 1 });
    expect(t.deleted).toEqual(view.issues.map((i) => i.id));
    expect((await t.store.listSets(100)).map((s) => s.id)).toEqual([own]);
    expect((await sample.sampleState(null, caller, t.deps)).loaded).toBeNull();
    for (const i of view.issues) expect((await t.panelOf(i.id)).linked).toEqual([]);
    const audit = await t.store.auditFor('sample', 5);
    expect(audit.map((a) => a.action)).toEqual(['sample.remove', 'sample.load']);
  });

  it('keeps the work items Jira would not delete (and the project) for another try', async () => {
    const t = setup({ failDelete: ['10103'] });
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    const out = await sample.sampleRemove(null, caller, t.deps);
    expect(out.failed).toEqual([view.issues[2]!.key]);
    expect(out.project).toBeNull();
    expect(out.sets).toBe(6);
    const left = loaded(await sample.sampleState(null, caller, t.deps));
    expect(left.issues.map((i) => i.id)).toEqual(['10103']);
  });
});

describe('sample.rescreen («Re-run live»)', () => {
  const live = (share: number, status: 'done' | 'unavailable' = 'done'): StoredScreening => ({
    ...(d.sets[0]!.plots[0]!.screening as StoredScreening),
    status,
    signal: status === 'done' ? 'none' : 'unavailable',
    forestShare: status === 'done' ? share : null,
    at: '2026-12-20T00:00:00.000Z',
  });

  it('replaces the dated answer of the n-th screened plot when the live map answers', async () => {
    const t = setup({ screen: live(0) });
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    const state = await sample.sampleState(null, caller, t.deps);
    expect(state.rescreen).toBe(d.sets.flatMap((s) => s.plots).filter((p) => p.screening).length);
    const r = await sample.sampleRescreen({ n: 0 }, caller, t.deps);
    expect(r).toMatchObject({ n: 0, label: d.sets[0]!.plots[0]!.label, status: 'done' });
    const plot = (await t.store.getPlots(view.setIds)).find((p) => p.label === r.label)!;
    expect(plot.screening!.at).toBe('2026-12-20T00:00:00.000Z');
    await expect(sample.sampleRescreen({ n: 999 }, caller, t.deps)).rejects.toThrow(/n must be/);
  });

  it('keeps the dated answer when the live map does not answer', async () => {
    const t = setup({ screen: live(0, 'unavailable') });
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    const r = await sample.sampleRescreen({ n: 0 }, caller, t.deps);
    expect(r.status).toBe('unavailable');
    const plot = (await t.store.getPlots(view.setIds)).find((p) => p.label === r.label)!;
    expect(plot.screening!.at).toBe(d.sets[0]!.plots[0]!.screening!.at);
  });
});
