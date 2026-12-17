// Resolver functions of the shipment panel, admin page and «Save plot set» over the memory store (same interface as SQL).
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import * as api from '../../src/shipment-api.js';
import { TASK_LOCALES, taskText } from '../../src/follow-up-text.js';
import { subtasksOf } from '../../src/jira.js';
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };
import { memoryShipmentStore } from '../../src/storage/memory-store.js';
import type { TaskText } from '../../src/shipment-api.js';

const WMS = rules.screening.wmsUrl;
const config: api.ShipmentConfig = {
  decision: rules.decision,
  admin: rules.admin,
  screening: { layer: rules.screening.layer, evidenceSharePct: rules.screening.evidenceSharePct },
  commodities: rules.geometry.commodities,
  maxPlots: 3,
  maxRequestBytes: rules.transport.frontEndInvokeMaxBytes,
  adminModuleKey: 'cutoff-admin',
  imagePrefix: WMS,
  export: { pagePlots: 2 },
};

function setup() {
  const store = memoryShipmentStore();
  const created: { key: string; tasks: TaskText[] }[] = [];
  // Sub-tasks under each work item, as Jira would list them (C9s); createSubtasks adds to it.
  const subtasks = new Map<string, { key: string; summary: string }[]>();
  let next = 10;
  const deps: api.ShipmentDeps = {
    store,
    config,
    taskText,
    taskLocales: TASK_LOCALES,
    existingSubtasks: async (key) => subtasks.get(key) ?? [],
    createSubtasks: async (key, tasks) => {
      created.push({ key, tasks });
      const made = tasks.map((t) => ({ key: `CUT-${next++}`, summary: t.summary }));
      subtasks.set(key, [...(subtasks.get(key) ?? []), ...made]);
      return made.map((m) => m.key);
    },
  };
  return { store, deps, created, subtasks };
}

const panelCaller: api.Caller = { accountId: 'acc-1', moduleKey: 'cutoff-shipment-panel', issueId: '10001', issueKey: 'CUT-1', locale: 'en_US' };
const pageCaller: api.Caller = { ...panelCaller, moduleKey: 'cutoff-page', issueId: null, issueKey: null };
const adminCaller: api.Caller = { ...pageCaller, moduleKey: 'cutoff-admin' };
const ring = [
  [-5.5, 6.5],
  [-5.49, 6.5],
  [-5.49, 6.51],
  [-5.5, 6.5],
];
const screening = (share: number) => ({
  status: 'done',
  signal: share > 0 ? 'forest' : 'none',
  forestShare: share,
  layer: 'gfc2020_v4',
  at: '2026-12-13T08:00:00.000Z',
  bbox: { minLat: 6.5, minLon: -5.5, maxLat: 6.51, maxLon: -5.49 },
  width: 111,
  height: 111,
  metresPerPixel: 10,
  assumedHa: null,
  centrePixel: false,
  notice: 'Screening signal from the JRC Global Forest Cover 2020 map. Not a compliance decision.',
  imageUrl: `${WMS}?SERVICE=WMS&REQUEST=GetMap`,
});
const plot = (index: number, share: number | null, findings: unknown[] = []) => ({
  index,
  label: `DEMO-${index}`,
  kind: 'polygon',
  polygons: [[ring]],
  points: [],
  areaHa: 1.2,
  findings,
  screening: share === null ? null : screening(share),
});

async function saveSet(deps: api.ShipmentDeps, plots: unknown[]) {
  const { setId } = await api.saveStart(
    { supplier: 'Koperasi Contoh', commodity: 'cocoa', country: 'ci', periodStart: '2026-01-01', periodEnd: '2026-06-30', fileSha256: 'a'.repeat(64), plotCount: plots.length, findings: [] },
    pageCaller,
    deps,
  );
  await api.saveChunk({ setId, plots }, pageCaller, deps);
  return { setId, finish: await api.saveFinish({ setId }, pageCaller, deps) };
}

describe('save a plot set in chunks', () => {
  it('start → chunk → finish marks the set ready and audits it', async () => {
    const { deps, store } = setup();
    const { setId, finish } = await saveSet(deps, [plot(0, 0), plot(1, 0.29)]);
    expect(finish).toMatchObject({ setId, saved: 2, expected: 2, ready: true });
    const [s] = await store.getSets([setId]);
    expect(s).toMatchObject({ supplier: 'Koperasi Contoh', country: 'CI', status: 'ready', plotCount: 2 });
    expect((await store.auditFor(`set:${setId}`, 10)).map((a) => a.action)).toEqual(['set.ready', 'set.save']);
  });

  it('a missing chunk leaves the set unready and out of the list', async () => {
    const { deps, store } = setup();
    const { setId } = await api.saveStart({ supplier: 'S', commodity: 'cocoa', country: 'CI', fileSha256: 'b'.repeat(64), plotCount: 2 }, pageCaller, deps);
    await api.saveChunk({ setId, plots: [plot(0, 0)] }, pageCaller, deps);
    expect(await api.saveFinish({ setId }, pageCaller, deps)).toMatchObject({ ready: false, saved: 1, expected: 2 });
    expect(await store.listSets(10)).toEqual([]);
  });

  it('rejects bad metadata, oversize chunks, bad geometry and foreign map URLs', async () => {
    const { deps, store } = setup();
    const start = api.answer(api.saveStart);
    expect(await start({ supplier: 'S', commodity: 'tea', country: 'CI', fileSha256: 'a'.repeat(64), plotCount: 1 }, pageCaller, deps)).toHaveProperty('error');
    expect(await start({ supplier: 'S', commodity: 'cocoa', country: 'CIV', fileSha256: 'a'.repeat(64), plotCount: 1 }, pageCaller, deps)).toHaveProperty('error');
    expect(await start({ supplier: 'S', commodity: 'cocoa', country: 'CI', fileSha256: 'a'.repeat(64), plotCount: 4 }, pageCaller, deps)).toHaveProperty('error');
    const { setId } = await api.saveStart({ supplier: 'S', commodity: 'cocoa', country: 'CI', fileSha256: 'a'.repeat(64), plotCount: 1 }, pageCaller, deps);
    const chunk = api.answer(api.saveChunk);
    const big = { setId, plots: [{ ...plot(0, 0), label: 'x', pad: 'y'.repeat(config.maxRequestBytes) }] };
    expect(await chunk(big, pageCaller, deps)).toMatchObject({ error: expect.stringContaining('byte limit') });
    expect(await chunk({ setId, plots: [{ ...plot(0, 0), polygons: [[[[200, 0]]]] }] }, pageCaller, deps)).toHaveProperty('error');
    await api.saveChunk({ setId, plots: [{ ...plot(0, 0.5), screening: { ...screening(0.5), imageUrl: 'https://example.com/x.png' } }] }, pageCaller, deps);
    const [row] = await store.getPlots([setId]);
    expect(row!.screening!.imageUrl).toBeNull();
  });
});

describe('shipment panel', () => {
  it('no link = Blocked; the work item comes from the context only', async () => {
    const { deps } = setup();
    const state = await api.panel({ issueId: '999' }, panelCaller, deps);
    expect(state.decision.outcome).toBe('blocked');
    expect(state.decision.reasons[0]!.code).toBe('noLink');
    expect(await api.answer(api.panel)({}, pageCaller, deps)).toEqual({ error: 'no work item in the context' });
  });

  it('link → Needs review (forest without evidence) → evidence → Evidence complete', async () => {
    const { deps, store } = setup();
    const { setId } = await saveSet(deps, [plot(0, 0), plot(1, 0.29)]);
    let state = await api.panel(null, panelCaller, deps);
    expect(state.available.map((s) => s.id)).toEqual([setId]);
    await api.linkSet({ setId, quantityKg: '1200' }, panelCaller, deps);
    state = await api.panel(null, panelCaller, deps);
    expect(state.linked).toMatchObject([{ id: setId, quantityKg: 1200 }]);
    expect(state.available).toEqual([]);
    expect(state.decision.outcome).toBe('review');
    expect(state.decision.reasons).toMatchObject([{ code: 'forestNoEvidence', plotLabel: 'DEMO-1', actor: 'compliance' }]);
    expect(state.tasks).toHaveLength(1);

    const forest = state.plots.find((p) => p.label === 'DEMO-1')!;
    await api.addEvidence({ plotId: forest.id, note: 'Land title 2019 and 2023 field visit report on file.' }, panelCaller, deps);
    state = await api.panel(null, panelCaller, deps);
    expect(state.decision.outcome).toBe('complete');
    expect(state.decision.evidenced).toBe(1);
    expect(state.plots.find((p) => p.id === forest.id)!.evidence).toMatchObject([{ reviewer: 'acc-1' }]);
    expect(state.audit.map((a) => a.action)).toEqual(['evidence.add', 'shipment.link']);
    expect(await store.getGeometry(forest.id)).toMatchObject({ kind: 'polygon', polygons: [[ring]] });
  });

  it('evidence needs a signed-in reviewer and a plot of a linked set', async () => {
    const { deps } = setup();
    const { setId } = await saveSet(deps, [plot(0, 0.5)]);
    const add = api.answer(api.addEvidence);
    const [p] = await deps.store.getPlots([setId]);
    expect(await add({ plotId: p!.id, note: 'x' }, panelCaller, deps)).toMatchObject({ error: expect.stringContaining('not in a plot set linked') });
    await api.linkSet({ setId }, panelCaller, deps);
    expect(await add({ plotId: p!.id, note: 'x' }, { ...panelCaller, accountId: null }, deps)).toHaveProperty('error');
    expect(await add({ plotId: p!.id, note: '  ' }, panelCaller, deps)).toHaveProperty('error');
  });

  it('a blocked plot gives a supplier task; follow-ups are created as sub-tasks and audited', async () => {
    const { deps, created } = setup();
    const { setId } = await saveSet(deps, [plot(0, null, [{ check: 'G4', outcome: 'blocked', reason: 'open', params: {} }]), plot(1, null)]);
    await api.linkSet({ setId }, panelCaller, deps);
    const state = await api.panel(null, panelCaller, deps);
    expect(state.decision.outcome).toBe('blocked');
    expect(state.tasks.map((t) => t.summary)).toEqual([expect.stringContaining('G4'), expect.any(String)]);
    expect(state.tasks[0]!.lines).toContain('- DEMO-0');
    const out = await api.createFollowUps(null, panelCaller, deps);
    expect(out.keys).toEqual(['CUT-10', 'CUT-11']);
    expect(created[0]!.key).toBe('CUT-1');
    expect((await api.panel(null, panelCaller, deps)).audit[0]!.action).toBe('tasks.create');
  });

  it('follow-ups already under the work item are not created twice (C9s)', async () => {
    const { deps, created, subtasks } = setup();
    const { setId } = await saveSet(deps, [plot(0, null, [{ check: 'G4', outcome: 'blocked', reason: 'open', params: {} }]), plot(1, null)]);
    await api.linkSet({ setId }, panelCaller, deps);
    expect((await api.createFollowUps(null, panelCaller, deps)).keys).toEqual(['CUT-10', 'CUT-11']);
    // Second click (or a second user, or the restored sample project): nothing new, the panel names what is there.
    expect(await api.createFollowUps(null, panelCaller, deps)).toEqual({ keys: [], existing: ['CUT-10', 'CUT-11'] });
    expect(created).toHaveLength(1);
    expect((await api.panel(null, panelCaller, deps)).tasks.map((t) => t.existing)).toEqual(['CUT-10', 'CUT-11']);
    // One deleted in Jira = only that one is created again.
    subtasks.set('CUT-1', subtasks.get('CUT-1')!.slice(1));
    expect(await api.createFollowUps(null, panelCaller, deps)).toEqual({ keys: ['CUT-12'], existing: ['CUT-11'] });
    expect(created[1]!.tasks.map((t) => t.summary)).toEqual([expect.stringContaining('G4')]);
  });

  it('a follow-up created in the other language, or with other spacing, counts as existing (C9s)', async () => {
    const { deps, created, subtasks } = setup();
    const { setId } = await saveSet(deps, [plot(0, null, [{ check: 'G4', outcome: 'blocked', reason: 'open', params: {} }])]);
    await api.linkSet({ setId }, panelCaller, deps);
    const msCaller = { ...panelCaller, locale: 'ms-MY' };
    const ms = (await api.panel(null, msCaller, deps)).tasks.map((t) => t.summary);
    subtasks.set('CUT-1', ms.map((summary, i) => ({ key: `CUT-${90 + i}`, summary: i === 0 ? `  ${summary.toUpperCase()} ` : summary })));
    expect(await api.createFollowUps(null, panelCaller, deps)).toEqual({ keys: [], existing: ms.map((_, i) => `CUT-${90 + i}`) });
    expect(created).toEqual([]);
  });

  it('an unreadable sub-task list does not stop the follow-ups (C9s)', async () => {
    const { deps } = setup();
    deps.existingSubtasks = async () => {
      throw new Error('sub-tasks of CUT-1: HTTP 403');
    };
    const { setId } = await saveSet(deps, [plot(0, null, [{ check: 'G4', outcome: 'blocked', reason: 'open', params: {} }])]);
    await api.linkSet({ setId }, panelCaller, deps);
    expect((await api.createFollowUps(null, panelCaller, deps)).keys.length).toBeGreaterThan(0);
  });

  it('subtasksOf reads key + summary of the sub-tasks as Jira returns them (C9s)', async () => {
    const paths: string[] = [];
    const reply = { fields: { subtasks: [{ key: 'CUT-9', fields: { summary: 'Fix G4' } }, { key: 'CUT-10', fields: {} }] } };
    const ok = async (path: string) => (paths.push(path), { ok: true, status: 200, json: async () => reply });
    expect(await subtasksOf(ok, 'CUT-1')).toEqual([{ key: 'CUT-9', summary: 'Fix G4' }]);
    expect(paths).toEqual(['/rest/api/3/issue/CUT-1?fields=subtasks']);
    await expect(subtasksOf(async () => ({ ok: false, status: 404, json: async () => ({}) }), 'CUT-1')).rejects.toThrow('HTTP 404');
  });

  it('task text follows the caller language', async () => {
    const t = taskText({ actor: 'supplier', code: 'check', check: 'G4', reason: 'open', plots: ['P1'], more: 2 }, 'ms-MY');
    expect(t.summary).toMatch(/^Baiki G4 /);
    expect(t.lines).toContain('dan 2 lagi');
  });

  it('task text says how to fix it, in both languages (H1p: «Follow-up tasks carry the fix»)', () => {
    const g3 = { actor: 'supplier' as const, code: 'check' as const, check: 'G3' as const, reason: 'fewDecimals', params: { decimals: 5, want: 6, metres: 1 }, plots: ['P1'], more: 0 };
    for (const [lang, cat] of [['en', en], ['ms', ms]] as const) {
      const lines = taskText(g3, lang).lines;
      expect(lines).toContain(cat.panel.task.howTo.replace('{fix}', cat.checks.G3.fewDecimals.fix));
      for (const code of ['noLink', 'screeningMissing', 'screeningUnavailable', 'forestNoEvidence'] as const)
        expect(taskText({ actor: 'compliance', code, plots: [], more: 0 }, lang).lines).toContain(cat.panel.task.howTo.replace('{fix}', cat.panel.task.fix[code]));
    }
  });

  it('unlink removes the set and blocks again', async () => {
    const { deps } = setup();
    const { setId } = await saveSet(deps, [plot(0, 0)]);
    await api.linkSet({ setId }, panelCaller, deps);
    expect((await api.panel(null, panelCaller, deps)).decision.outcome).toBe('complete');
    await api.unlinkSet({ setId }, panelCaller, deps);
    expect((await api.panel(null, panelCaller, deps)).decision.outcome).toBe('blocked');
  });
});

describe('export (PELAN C8)', () => {
  it('pages through the linked plots with geometry, then audits the export; pages come from the context only', async () => {
    const { deps, store } = setup();
    const blocked = { check: 'G4', outcome: 'blocked', reason: 'selfCrossing', params: {} };
    const { setId } = await saveSet(deps, [plot(0, 0), plot(1, 0), plot(2, 0, [blocked])]);
    await api.linkSet({ setId }, panelCaller, deps);
    const first = await api.exportPage({ page: 0 }, panelCaller, deps);
    expect(first).toMatchObject({ page: 0, pages: 2 });
    expect(first.sets).toEqual([{ id: setId, supplier: 'Koperasi Contoh', commodity: 'cocoa', country: 'CI', findings: [] }]);
    expect(first.plots.map((p) => [p.index, p.kind, p.polygons.length])).toEqual([[0, 'polygon', 1], [1, 'polygon', 1]]);
    expect((await store.auditFor(`issue:${panelCaller.issueId}`, 10)).map((a) => a.action)).not.toContain('shipment.export');
    const last = await api.exportPage({ page: 1 }, panelCaller, deps);
    expect(last.plots.map((p) => [p.index, p.findings[0]?.check])).toEqual([[2, 'G4']]);
    expect((await store.auditFor(`issue:${panelCaller.issueId}`, 10)).map((a) => a.action)[0]).toBe('shipment.export');
    const ask = api.answer(api.exportPage);
    expect(await ask({ page: 2 }, panelCaller, deps)).toHaveProperty('error');
    expect(await ask({ page: -1 }, panelCaller, deps)).toHaveProperty('error');
    expect(await ask({ page: 0 }, pageCaller, deps)).toEqual({ error: 'no work item in the context' });
  });

  it('with nothing linked returns one empty page', async () => {
    const { deps } = setup();
    expect(await api.exportPage({}, panelCaller, deps)).toEqual({ sets: [], plots: [], page: 0, pages: 1 });
  });
});

describe('admin page', () => {
  it('only the admin module reads or saves settings', async () => {
    const { deps } = setup();
    expect(await api.answer(api.adminState)(null, panelCaller, deps)).toHaveProperty('error');
    expect(await api.answer(api.adminSave)({ layer: 'gfc2020_v4', evidenceSharePct: 50 }, panelCaller, deps)).toHaveProperty('error');
    const state = await api.adminState(null, adminCaller, deps);
    expect(state.settings).toEqual(state.defaults);
    expect(state.layers).toEqual(rules.admin.layers);
  });

  it('a saved threshold changes the shipment decision; out-of-range values are refused', async () => {
    const { deps } = setup();
    const { setId } = await saveSet(deps, [plot(0, 0.29)]);
    await api.linkSet({ setId }, panelCaller, deps);
    expect((await api.panel(null, panelCaller, deps)).decision.outcome).toBe('review');
    const saved = await api.adminSave({ layer: 'gfc2020_v4', evidenceSharePct: 50 }, adminCaller, deps);
    expect(saved.settings.evidenceSharePct).toBe(50);
    expect(saved.audit[0]!.action).toBe('admin.save');
    expect((await api.panel(null, panelCaller, deps)).decision.outcome).toBe('complete');
    const save = api.answer(api.adminSave);
    expect(await save({ layer: 'gfc2020_v4', evidenceSharePct: 101 }, adminCaller, deps)).toHaveProperty('error');
    expect(await save({ layer: 'other', evidenceSharePct: 5 }, adminCaller, deps)).toHaveProperty('error');
  });

  it('a stored value outside the bounds falls back to config', () => {
    expect(api.settingsOf({ evidenceSharePct: '900', layer: 'nope' }, config)).toEqual({ layer: config.screening.layer, evidenceSharePct: config.screening.evidenceSharePct });
  });
  it('names who acted in history, evidence and admin activity (PRD §5.5); a failed lookup leaves the ids', async () => {
    const { deps } = setup();
    const asked: string[][] = [];
    deps.people = async (ids) => {
      asked.push(ids);
      return Object.fromEntries(ids.map((id) => [id, `Name of ${id}`]));
    };
    const { setId } = await saveSet(deps, [plot(0, 0.29)]);
    await api.linkSet({ setId }, panelCaller, deps);
    let state = await api.panel(null, panelCaller, deps);
    await api.addEvidence({ plotId: state.plots[0]!.id, note: 'Land title on file.' }, { ...panelCaller, accountId: 'acc-2' }, deps);
    state = await api.panel(null, panelCaller, deps);
    expect(asked.at(-1)!.sort()).toEqual(['acc-1', 'acc-2']);
    expect(state.names).toEqual({ 'acc-1': 'Name of acc-1', 'acc-2': 'Name of acc-2' });
    expect((await api.adminState(null, adminCaller, deps)).names).toHaveProperty('acc-1', 'Name of acc-1');
    deps.people = async () => {
      throw new Error('HTTP 403');
    };
    expect((await api.panel(null, panelCaller, deps)).names).toEqual({});
  });

  it('offers at most decision.setsOffered sets for linking', async () => {
    const { deps } = setup();
    for (let i = 0; i < 3; i++) await saveSet(deps, [plot(0, null)]);
    const limited = { ...deps, config: { ...deps.config, decision: { ...deps.config.decision, setsOffered: 2 } } };
    expect((await api.panel(null, panelCaller, limited)).available).toHaveLength(2);
  });
});
