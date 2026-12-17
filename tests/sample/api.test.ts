// «Load sample» / «Remove sample» / «Re-run live» over the memory store and a stand-in Jira (H2: the panel shows the
// decisions docs/JUDGES.md prints; Remove leaves the site as it was).
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };
import * as ship from '../../src/shipment-api.js';
import sampleConfig from '../../config/sample.json' with { type: 'json' };
import { fakeJira, type FakeJiraOptions } from '../../src/preview/fake-jira.js';
import * as sample from '../../src/sample-api.js';
import { taskText } from '../../src/follow-up-text.js';
import { sampleIssueText } from '../../src/sample-text.js';
import { memoryShipmentStore } from '../../src/storage/memory-store.js';
import { shipmentConfig } from '../../src/shipment-config.js';
import type { SampleData } from '../../src/sample/build.js';
import type { StoredScreening } from '../../src/storage/shipment-store.js';

const d = data as unknown as SampleData;
const caller: ship.Caller = { accountId: 'acc-1', moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en_US' };

function setup(opts: FakeJiraOptions & { screen?: StoredScreening | null } = {}) {
  const store = memoryShipmentStore();
  const site = fakeJira(opts);
  const inProject = (key: string) => [...site.issues.values()].filter((i) => i.projectId === site.projects.get(key)?.id);
  const deps: sample.SampleDeps = {
    store,
    data: d,
    project: sampleConfig.project,
    config: shipmentConfig(),
    wmsUrl: rules.screening.wmsUrl,
    imagePrefix: rules.screening.wmsUrl,
    issueText: sampleIssueText,
    jira: site.as(),
    screen: async () => opts.screen ?? null,
  };
  const shipDeps: ship.ShipmentDeps = { store, config: shipmentConfig(), taskText };
  const panelOf = (issueId: string) => ship.panel(null, { ...caller, moduleKey: 'cutoff-shipment-panel', issueId, issueKey: 'X' }, shipDeps);
  return { store, deps, site, inProject, panelOf };
}

const loaded = (v: unknown) => (v as sample.SampleView).loaded!;

describe('sample.load', () => {
  it('creates CUT and five shipment work items as the user; each panel shows the decision the data (and JUDGES.md) states', async () => {
    const t = setup();
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    expect(view.projectKey).toBe('CUT');
    expect(view.createdProject).toBe(true);
    expect(view.partial).toBe(false);
    expect(view.shipments.map((s) => s.decision)).toEqual(d.shipments.map((s) => s.decision));
    expect(t.inProject('CUT').map((i) => i.summary)).toEqual(d.shipments.map((s) => `${s.summary} · ${s.ref}`));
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
    expect(t.inProject('CUT')).toHaveLength(5);
    expect(again.issues).toHaveLength(5);
  });

  it('reuses somebody else’s CUT and never removes it', async () => {
    const t = setup({ projects: { CUT: 'Cutlery' } });
    expect(loaded(await sample.sampleLoad(null, caller, t.deps)).createdProject).toBe(false);
    const removed = await sample.sampleRemove(null, caller, t.deps);
    expect(removed).toMatchObject({ project: null, failed: [] });
    expect(t.site.projects.get('CUT')!.trashed).toBe(false);
    expect(t.inProject('CUT')).toEqual([]);
  });

  it('asks for a project when the user may not create one, then loads into the chosen project', async () => {
    const t = setup({ forbidden: true });
    expect(await sample.sampleLoad(null, caller, t.deps)).toEqual({ needProject: true, projects: [{ key: 'OPS', name: 'Operations' }] });
    expect(t.site.issues.size).toBe(0);
    const view = loaded(await sample.sampleLoad({ projectKey: 'OPS' }, caller, t.deps));
    expect(view.projectKey).toBe('OPS');
    expect(t.inProject('OPS')).toHaveLength(5);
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
    expect(t.site.projects.get('CUT')!.trashed).toBe(true);
    expect((await t.store.listSets(100)).map((s) => s.id)).toEqual([own]);
    expect((await sample.sampleState(null, caller, t.deps)).loaded).toBeNull();
    for (const i of view.issues) expect((await t.panelOf(i.id)).linked).toEqual([]);
    const audit = await t.store.auditFor('sample', 5);
    expect(audit.map((a) => a.action)).toEqual(['sample.remove', 'sample.load']);
  });

  // Found live on 14 Dec 2026 (docs/bukti/c9h): Jira gives the creator of a project no «Delete work items» in it.
  it('a removal Jira refuses leaves a partial sample that says so, and loading again completes it with the same work items', async () => {
    const t = setup({ keepProjects: true });
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    const keys = view.issues.map((i) => i.key);
    const out = await sample.sampleRemove(null, caller, t.deps);
    expect(out).toMatchObject({ failed: keys, project: null, sets: 6 });
    const left = loaded(await sample.sampleState(null, caller, t.deps));
    expect(left).toMatchObject({ partial: true, setIds: [] });
    expect(left.shipments.map((s) => s.decision)).toEqual(['', '', '', '', '']);
    const again = loaded(await sample.sampleLoad(null, caller, t.deps));
    expect(again).toMatchObject({ partial: false, createdProject: true });
    expect(again.issues.map((i) => i.key)).toEqual(keys);
    expect(again.shipments.map((s) => s.decision)).toEqual(d.shipments.map((s) => s.decision));
    expect(t.inProject('CUT')).toHaveLength(5);
    expect(await t.store.listSets(100)).toHaveLength(6);
  });

  it('completes the record an older version left: createdProject false, no plot sets', async () => {
    const t = setup();
    const view = loaded(await sample.sampleLoad(null, caller, t.deps));
    await t.store.removeSample();
    await t.store.putSetting('sample', JSON.stringify({ projectKey: 'CUT', projectId: view.projectId, createdProject: false, issues: view.issues, setIds: [], loadedAt: view.loadedAt, by: 'acc-1' }));
    expect(loaded(await sample.sampleLoad(null, caller, t.deps)).issues).toEqual(view.issues);
    expect((await sample.sampleRemove(null, caller, t.deps)).project).toBe('CUT');
  });

  it('a fresh install over the CUT an earlier install left takes the same work items and creates none', async () => {
    const t = setup();
    const before = loaded(await sample.sampleLoad(null, caller, t.deps));
    const again = loaded(await sample.sampleLoad(null, caller, { ...t.deps, store: memoryShipmentStore() }));
    expect(again.issues).toEqual(before.issues);
    expect(again.shipments.map((s) => s.decision)).toEqual(d.shipments.map((s) => s.decision));
    expect(t.inProject('CUT')).toHaveLength(d.shipments.length);
  });

  it('load → remove → load works: Jira keeps the key of a trashed project, so the project is restored with the same work items', async () => {
    const t = setup();
    const first = loaded(await sample.sampleLoad(null, caller, t.deps));
    await sample.sampleRemove(null, caller, t.deps);
    const second = loaded(await sample.sampleLoad(null, caller, t.deps));
    expect(second.issues).toEqual(first.issues);
    expect(t.site.projects.get('CUT')!.trashed).toBe(false);
    expect((await sample.sampleRemove(null, caller, t.deps)).project).toBe('CUT');
  });

  it('never restores another project from the trash: the user picks one instead', async () => {
    const t = setup({ projects: { CUT: 'Cutlery', OPS: 'Operations' } });
    t.site.projects.get('CUT')!.trashed = true;
    expect(await sample.sampleLoad(null, caller, t.deps)).toMatchObject({ needProject: true, projects: [{ key: 'OPS' }] });
    expect(t.site.projects.get('CUT')!.trashed).toBe(true);
  });

  it('a load that stops halfway in Jira keeps nothing, and the next load starts clean', async () => {
    const t = setup();
    const full = t.deps.jira!;
    t.deps.jira = t.site.as({ createAtMost: 3 });
    await expect(sample.sampleLoad(null, caller, t.deps)).rejects.toThrow(/3 of 5/);
    expect((await sample.sampleState(null, caller, t.deps)).loaded).toBeNull();
    t.deps.jira = full;
    expect(loaded(await sample.sampleLoad(null, caller, t.deps)).issues).toHaveLength(5);
    expect(t.inProject('CUT')).toHaveLength(5);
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
    // The strip dates the OLDEST answer: it moves only when every plot has a new one.
    expect((await sample.sampleState(null, caller, t.deps)).screenedAt!.slice(0, 10)).toBe(state.screenedAt!.slice(0, 10));
    for (let n = 1; n < state.rescreen; n++) await sample.sampleRescreen({ n }, caller, t.deps);
    expect((await sample.sampleState(null, caller, t.deps)).screenedAt).toBe('2026-12-20T00:00:00.000Z');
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
