// PELAN H1f (D85): «Load sample» opens the Cutoff issue panel on CUT-1..5 by writing the issue properties Jira keeps for a
// panel a user added (measured 17 Dec 2026, docs/bukti/h1/panel-property.txt), so the judge opens CUT-1 and sees the decision.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import sampleConfig from '../../config/sample.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };
import { panelProperty, sampleJira } from '../../src/jira-sample.js';
import { fakeJira } from '../../src/preview/fake-jira.js';
import * as sample from '../../src/sample-api.js';
import type * as ship from '../../src/shipment-api.js';
import type { SampleData } from '../../src/sample/build.js';
import { sampleIssueText } from '../../src/sample-text.js';
import { shipmentConfig } from '../../src/shipment-config.js';
import { memoryShipmentStore } from '../../src/storage/memory-store.js';

const APP = '53d66154-57cb-447f-8878-432a2ab10fe3';
const ENV = '4657e942-e56c-445a-b16d-dae0a27c9c6a';
const caller: ship.Caller = { accountId: 'acc-1', moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en_US' };

describe('panel property key', () => {
  it('is the key Jira wrote on the judge site when the panel was added by hand', () => {
    const measured = readFileSync('docs/bukti/h1/panel-property.txt', 'utf8');
    const p = panelProperty(sampleConfig.panel, APP, ENV);
    expect(p.key).toBe(`ari:cloud:ecosystem::extension/${APP}/${ENV}/static/cutoff-shipment-panel`);
    expect(measured).toContain(p.key);
    expect(measured).toContain(p.flagKey);
  });

  it('names the jira:issuePanel module of manifest.yml', () => {
    const manifest = readFileSync('manifest.yml', 'utf8');
    const block = manifest.slice(manifest.indexOf('jira:issuePanel:'));
    expect(/- key: ([\w-]+)/.exec(block)?.[1]).toBe(sampleConfig.panel.module);
  });
});

/** A stand-in REST that stores properties; `existing` = properties already there, `fail` = path parts answered 500. */
function rest(existing: Record<string, unknown> = {}, fail: string[] = []) {
  const props = new Map(Object.entries(existing));
  const calls: string[] = [];
  const request = async (path: string, init?: { method?: string; body?: string }) => {
    const method = init?.method ?? 'GET';
    calls.push(`${method} ${path}`);
    if (fail.some((f) => path.includes(f))) return new Response('{}', { status: 500 });
    const at = decodeURIComponent(path);
    if (method === 'PUT') {
      props.set(at, JSON.parse(init!.body!));
      return new Response(null, { status: 200 });
    }
    return props.has(at) ? new Response(JSON.stringify({ value: props.get(at) }), { status: 200 }) : new Response('{}', { status: 404 });
  };
  const clock = { now: () => Date.UTC(2026, 11, 17, 8), id: () => 'abcd1234' };
  return { props, calls, jira: sampleJira(request, () => 'acc-1', { attempts: 1, delayMs: 0 }, async () => {}, clock) };
}

describe('sampleJira.showPanel', () => {
  const panel = panelProperty(sampleConfig.panel, APP, ENV);
  const at = (id: string, key: string) => `/rest/api/3/issue/${id}/properties/${key}`;

  it('writes the panel and the flag, in the shape Jira uses, where they are absent', async () => {
    const r = rest();
    expect(await r.jira.showPanel(['10045', '10046'], panel)).toBe(2);
    expect(r.props.get(at('10045', panel.key))).toEqual([{ added: Date.UTC(2026, 11, 17, 8), id: 'abcd1234', collapsed: false }]);
    expect(r.props.get(at('10046', panel.flagKey))).toEqual({ createdOn: '2026-12-17T08:00:00.000Z' });
    // The key holds «/» and «:»: it travels encoded (Jira answers the encoded form, docs/bukti/h1/panel-property.txt).
    expect(r.calls.some((c) => c.includes('ari%3Acloud%3Aecosystem%3A%3Aextension%2F'))).toBe(true);
  });

  it('leaves a panel the user already added (or collapsed) as it is', async () => {
    const mine = [{ added: 1, id: 'user0001', collapsed: true }];
    const r = rest({ [at('10045', panel.key)]: mine });
    expect(await r.jira.showPanel(['10045'], panel)).toBe(1);
    expect(r.props.get(at('10045', panel.key))).toEqual(mine);
    expect(r.calls.filter((c) => c.startsWith('PUT') && c.includes('ari%3A'))).toEqual([]);
  });

  it('a work item Jira refuses is not counted and does not stop the others', async () => {
    const r = rest({}, ['/issue/10045/']);
    expect(await r.jira.showPanel(['10045', '10046'], panel)).toBe(1);
    expect(r.props.has(at('10046', panel.key))).toBe(true);
  });
});

describe('sample.load opens the panel', () => {
  const d = data as unknown as SampleData;
  function deps(jira: sample.SampleJira, withPanel = true): sample.SampleDeps {
    return {
      store: memoryShipmentStore(),
      data: d,
      project: sampleConfig.project,
      config: shipmentConfig(),
      wmsUrl: rules.screening.wmsUrl,
      imagePrefix: rules.screening.wmsUrl,
      issueText: sampleIssueText,
      jira,
      ...(withPanel ? { panel: () => panelProperty(sampleConfig.panel, APP, ENV) } : {}),
    };
  }

  it('on every sample work item it created', async () => {
    const site = fakeJira();
    const view = (await sample.sampleLoad(null, caller, deps(site.as()))) as sample.SampleView;
    const key = panelProperty(sampleConfig.panel, APP, ENV).key;
    expect(view.loaded!.issues.map((i) => site.issues.get(i.id)!.properties.has(key))).toEqual(d.shipments.map(() => true));
  });

  it('a Jira that will not open it leaves the sample loaded', async () => {
    const site = fakeJira();
    const jira = { ...site.as(), showPanel: async () => Promise.reject(new Error('HTTP 403')) };
    const view = (await sample.sampleLoad(null, caller, deps(jira))) as sample.SampleView;
    expect(view.loaded!.partial).toBe(false);
    expect(view.loaded!.issues).toHaveLength(d.shipments.length);
  });

  it('writes nothing where the runtime gives no panel (the preview server)', async () => {
    const site = fakeJira();
    await sample.sampleLoad(null, caller, deps(site.as(), false));
    expect([...site.issues.values()].every((i) => i.properties.size === 0)).toBe(true);
  });
});
