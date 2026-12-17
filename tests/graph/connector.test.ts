// Teamwork Graph connector (PELAN C12, PRD §5.6): one document per plot set, no coordinates and no people in any object,
// sent after a set changes, removed with the sample (syncFidelity mirror), nothing sent before an org admin connects.
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { readFileSync } from 'node:fs';
import rules from '../../config/rules.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };
import en from '../../locales/en.json' with { type: 'json' };
import * as ship from '../../src/shipment-api.js';
import sampleConfig from '../../config/sample.json' with { type: 'json' };
import { fakeJira } from '../../src/preview/fake-jira.js';
import * as sample from '../../src/sample-api.js';
import { taskText } from '../../src/follow-up-text.js';
import { sampleIssueText } from '../../src/sample-text.js';
import { memoryShipmentStore } from '../../src/storage/memory-store.js';
import { shipmentConfig } from '../../src/shipment-config.js';
import { appPageUrl, externalId, type GraphConfig, type GraphDocument, type GraphStrings } from '../../src/graph/document.js';
import { connectionOf, graphNotifier, onConnectionChange, removeSets, syncSets, type GraphClient, type GraphDeps } from '../../src/graph/sync.js';
import type { SampleData } from '../../src/sample/build.js';

const d = data as unknown as SampleData;
const cfg = rules.graph as GraphConfig;
const PAGE = 'https://example.atlassian.net/jira/apps/app-1/env-1';
const caller: ship.Caller = { accountId: 'acc-reviewer-7', moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en_US' };

function setup(opts: { connected?: boolean; batch?: number; reject?: boolean; throws?: boolean } = {}) {
  const store = memoryShipmentStore();
  const sent: { objects: GraphDocument[]; connectionId: string }[] = [];
  const deleted: { objectType: string; externalIds: string[]; connectionId: string }[] = [];
  const client: GraphClient = {
    setObjects: async (req) => {
      if (opts.throws) throw new Error('graph down');
      sent.push(req);
      return opts.reject
        ? { success: true, results: { rejected: [{ key: { entityType: 'document', entityId: {} }, errors: [{ key: 'url', message: 'bad' }] }] } }
        : { success: true, results: { accepted: req.objects.map(() => ({})) } };
    },
    deleteObjectsByExternalId: async (req) => (deleted.push(req), { success: true }),
  };
  const graphDeps: GraphDeps = {
    store,
    shipment: shipmentConfig(),
    config: { ...cfg, batch: opts.batch ?? cfg.batch },
    strings: en.graph as GraphStrings,
    client,
    pageUrl: async () => PAGE,
    now: () => new Date('2026-12-14T00:00:00Z'),
  };
  const logs: { event: string; detail: unknown }[] = [];
  const graph = graphNotifier(() => graphDeps, (event, detail) => logs.push({ event, detail }));
  const jira = fakeJira().as();
  const sampleDeps: sample.SampleDeps = {
    store,
    data: d,
    project: sampleConfig.project,
    config: shipmentConfig(),
    wmsUrl: rules.screening.wmsUrl,
    imagePrefix: rules.screening.wmsUrl,
    issueText: sampleIssueText,
    jira,
    graph,
  };
  const shipDeps: ship.ShipmentDeps = { store, config: shipmentConfig(), taskText, graph };
  return { store, sent, deleted, logs, graph, graphDeps, sampleDeps, shipDeps, connect: () => onConnectionChange({ action: 'CREATED', connectionId: 'conn-1', name: 'Cutoff' }, graphDeps) };
}

const allObjects = (t: { sent: { objects: GraphDocument[] }[] }) => t.sent.flatMap((r) => r.objects);

describe('manifest graph:connector', () => {
  it('declares the PRD §5.6 connector: key, object type, capabilities, scopes, a connection function that exists', () => {
    const m = YAML.parse(readFileSync(new URL('../../manifest.yml', import.meta.url), 'utf8'));
    const [c] = m.modules['graph:connector'];
    expect(c.key).toBe(cfg.connectorKey);
    expect(c.name).toBe('Cutoff');
    expect(c.objectTypes).toEqual([cfg.objectType]);
    expect(c.capabilities).toEqual({ replicatesPermissions: false, syncFidelity: 'mirror', supportsIncrementalSync: true });
    expect(c.formConfiguration).toBeUndefined();
    const fn = m.modules.function.find((f: { key: string }) => f.key === c.datasource.onConnectionChange.function);
    expect(fn.handler).toBe('index.graphConnection');
    expect(m.permissions.scopes).toEqual(expect.arrayContaining(['write:object:jira', 'read:object:jira', 'delete:object:jira']));
  });

  // Shot 13 (17 Dec, D86): Rovo Search drew the icon as a broken image with src «resource:page;icon.svg».
  // D87: the gate allows no host but JRC in the manifest, so the mark is a data URI of the site's own icon file.
  it('gives Search an icon it can load without naming any host: a data URI of the site mark', () => {
    const m = YAML.parse(readFileSync(new URL('../../manifest.yml', import.meta.url), 'utf8'));
    const [c] = m.modules['graph:connector'];
    const svg = readFileSync(new URL('../../site/app/icon.svg', import.meta.url));
    expect(svg.toString('utf8')).toContain('<svg');
    for (const theme of ['light', 'dark']) {
      const icon = c.icons[theme] as string;
      expect(icon.startsWith('resource:')).toBe(false);
      expect(icon).not.toMatch(/https?:\/\//);
      expect(icon).toBe(`data:image/svg+xml;base64,${svg.toString('base64')}`);
    }
  });
});

describe('before an org admin connects', () => {
  it('sends nothing when a set is saved or the sample is loaded', async () => {
    const t = setup();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    expect(t.sent).toHaveLength(0);
    expect(t.logs).toHaveLength(0);
    expect(await connectionOf(t.graphDeps)).toBeNull();
  });
});

describe('on connect', () => {
  it('stores the connection id and sends one document per ready plot set', async () => {
    const t = setup();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    const r = await t.connect();
    expect(r.action).toBe('CREATED');
    expect(await connectionOf(t.graphDeps)).toBe('conn-1');
    const sets = await t.store.listSets(100);
    expect(r.sync).toMatchObject({ connected: true, sent: sets.length, rejected: 0, errors: [] });
    expect(allObjects(t).map((o) => o.id).sort()).toEqual(sets.map((s) => externalId(s.id, cfg)).sort());
    expect(t.sent.every((req) => req.connectionId === 'conn-1')).toBe(true);
  });

  it('splits sends into batches of config graph.batch (platform maximum 100)', async () => {
    const t = setup({ batch: 4 });
    await sample.sampleLoad(null, caller, t.sampleDeps);
    await t.connect();
    expect(t.sent.map((r) => r.objects.length)).toEqual([4, 2]);
  });

  it('DELETED forgets the connection; later changes send nothing', async () => {
    const t = setup();
    await t.connect();
    await onConnectionChange({ action: 'DELETED', connectionId: 'conn-1' }, t.graphDeps);
    expect(await connectionOf(t.graphDeps)).toBeNull();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    expect(t.sent).toHaveLength(0);
  });

  it('ignores an event without an action or connection id', async () => {
    const t = setup();
    expect((await onConnectionChange({}, t.graphDeps)).sync).toBeNull();
    expect(await connectionOf(t.graphDeps)).toBeNull();
  });
});

describe('document content', () => {
  it('carries no coordinates, plot labels, evidence notes or account ids — only the set summary', async () => {
    const t = setup();
    await t.connect();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    const docs = allObjects(t);
    expect(docs).toHaveLength(d.sets.length);
    const json = JSON.stringify(docs);
    for (const key of ['points', 'polygons', 'coordinates', 'geometry', 'bbox', 'lat', 'lon', 'accountId', 'owners', 'createdBy', 'collaborators']) {
      expect(json).not.toContain(`"${key}"`);
    }
    expect(json).not.toContain('acc-reviewer-7');
    for (const s of d.sets) for (const p of s.plots) expect(json).not.toContain(p.label);
    // No number with five or more decimals (a coordinate) anywhere in the text.
    expect(json).not.toMatch(/\d+\.\d{5,}/);
    for (const doc of docs) {
      expect(doc.url).toBe(PAGE);
      expect(doc.permissions).toEqual([{ accessControls: [{ principals: [{ type: 'ATLASSIAN_WORKSPACE' }] }] }]);
      expect(Object.keys(doc).sort()).toEqual(
        ['schemaVersion', 'id', 'updateSequenceNumber', 'displayName', 'description', 'url', 'createdAt', 'lastUpdatedAt', 'permissions', 'atlassian:document'].sort(),
      );
    }
  });

  it('states supplier, commodity, country, plot count, area and the set verdict; sample sets carry the synthetic notice', async () => {
    const t = setup();
    await t.connect();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    const docs = allObjects(t);
    for (const s of d.sets) {
      const doc = docs.find((x) => x.displayName.includes(s.supplier) && x.displayName.includes(s.commodity))!;
      expect(doc).toBeDefined();
      const text = doc['atlassian:document'].content.text;
      expect(text).toContain(`Plots: ${s.plots.length}.`);
      expect(text).toContain(`Country of production: ${s.country}.`);
      expect(text).toMatch(/area: \d+(\.\d{1,2})? ha/);
      expect(text).toContain(en.graph.lines.sample);
      const outcome = doc['atlassian:document'].labels[1] as keyof typeof en.graph.outcome;
      expect(doc.displayName).toContain(en.graph.outcome[outcome]);
    }
  });
});

describe('docs/JUDGES.md «Teamwork Graph»', () => {
  it('names a document title the connector really sends for the sample', async () => {
    const t = setup();
    await t.connect();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    const judges = readFileSync(new URL('../../docs/JUDGES.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
    const named = allObjects(t).filter((o) => judges.includes(`*${o.displayName}*`));
    expect(named).toHaveLength(1);
    expect(judges).toContain(`there are ${['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][allObjects(t).length]} such documents`);
  });
});

describe('sync follows the sets', () => {
  it('«Remove sample» deletes the documents it sent (mirror)', async () => {
    const t = setup();
    await t.connect();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    const ids = allObjects(t).map((o) => o.id);
    await sample.sampleRemove(null, caller, t.sampleDeps);
    expect(t.deleted).toHaveLength(1);
    expect(t.deleted[0]).toMatchObject({ objectType: 'atlassian:document', connectionId: 'conn-1' });
    expect(t.deleted[0]!.externalIds.sort()).toEqual(ids.sort());
  });

  it('a saved plot set is sent once it is ready, not while it is incomplete', async () => {
    const t = setup();
    await t.connect();
    const { setId } = await ship.saveStart(
      { supplier: 'Fictional Estate Co', commodity: 'cocoa', country: 'GH', plotCount: 1, fileSha256: 'a'.repeat(64), findings: [] },
      caller,
      t.shipDeps,
    );
    expect(t.sent).toHaveLength(0);
    await ship.saveFinish({ setId }, caller, t.shipDeps);
    expect(t.sent).toHaveLength(0); // 0 of 1 plots arrived: not ready
    const ring = [[-1.5, 6.5], [-1.49, 6.5], [-1.49, 6.51], [-1.5, 6.5]];
    await ship.saveChunk({ setId, plots: [{ index: 0, label: 'Plot A', kind: 'polygon', points: [], polygons: [[ring]], areaHa: 1.2, findings: [], screening: null }] }, caller, t.shipDeps);
    await ship.saveFinish({ setId }, caller, t.shipDeps);
    expect(allObjects(t).map((o) => o.id)).toEqual([externalId(setId, cfg)]);
    expect(allObjects(t)[0]!['atlassian:document'].content.text).toContain('area: 1.2 ha');
  });

  it('saving the admin settings sends the recent sets again (the forest threshold changes verdicts)', async () => {
    const t = setup();
    await sample.sampleLoad(null, caller, t.sampleDeps);
    await t.connect();
    const before = t.sent.length;
    await ship.adminSave({ layer: rules.screening.layer, evidenceSharePct: rules.admin.evidenceSharePct.max }, { ...caller, moduleKey: 'cutoff-admin' }, t.shipDeps);
    expect(t.sent.length).toBeGreaterThan(before);
  });
});

describe('failures never break the user action', () => {
  it('a throwing graph call is logged and the sample still loads', async () => {
    const t = setup({ throws: true });
    await t.connect().catch(() => null);
    const view = (await sample.sampleLoad(null, caller, t.sampleDeps)) as sample.SampleView;
    expect(view.loaded?.issues).toHaveLength(5);
    expect(t.logs.some((l) => l.event === 'graph.sync' && JSON.stringify(l.detail).includes('graph down'))).toBe(true);
  });

  it('rejected objects are counted with their reasons', async () => {
    const t = setup({ reject: true });
    await t.store.putSetting(cfg.connectionSetting, 'conn-1');
    await sample.sampleLoad(null, caller, t.sampleDeps);
    const ids = (await t.store.listSets(100)).map((s) => s.id);
    const r = await syncSets(ids, t.graphDeps);
    expect(r.rejected).toBe(1);
    expect(r.errors).toContain('url: bad');
  });

  it('no page link = nothing sent, reason given', async () => {
    const t = setup();
    await t.store.putSetting(cfg.connectionSetting, 'conn-1');
    const r = await syncSets(['x'], { ...t.graphDeps, pageUrl: async () => null });
    expect(r.errors).toEqual(['the Cutoff page link is not known']);
    expect(t.sent).toHaveLength(0);
    expect((await removeSets([], t.graphDeps)).removed).toBe(0);
  });
});

describe('appPageUrl', () => {
  it('builds the global page link Rovo Search opens', () => {
    expect(appPageUrl('https://one.atlassian.net/', 'app-uuid', 'env-uuid')).toBe('https://one.atlassian.net/jira/apps/app-uuid/env-uuid');
  });
});
