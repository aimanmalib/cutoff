// Rovo agent «Cutoff» (PELAN C11, PRD §5.6, H6): each action, input → structured answer, over the loaded sample in memory.
// The three scripted questions of H6 are answered from the same facts the panel shows; reading is limited to the work
// items the user can see; the only writing action does nothing until confirm is true.
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { readFileSync } from 'node:fs';
import rules from '../../config/rules.json' with { type: 'json' };
import sources from '../../config/sources.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };
import * as ship from '../../src/shipment-api.js';
import sampleConfig from '../../config/sample.json' with { type: 'json' };
import { fakeJira } from '../../src/preview/fake-jira.js';
import * as sample from '../../src/sample-api.js';
import { stringsFor, TASK_LOCALES, taskText } from '../../src/follow-up-text.js';
import { sampleIssueText } from '../../src/sample-text.js';
import { memoryShipmentStore } from '../../src/storage/memory-store.js';
import { shipmentConfig } from '../../src/shipment-config.js';
import { defaultEngine } from '../../engine/bundled.js';
import { parseVerdict, runAction, ROVO_ACTIONS, type IssueRef, type RovoConfig, type RovoDeps } from '../../src/rovo/answers.js';
import { rovoCall } from '../../src/rovo/call.js';
import { rovoJira } from '../../src/rovo/jira.js';
import type { SampleData } from '../../src/sample/build.js';
import type { TaskText } from '../../src/shipment-api.js';

const d = data as unknown as SampleData;
const en = stringsFor('en');
const ms = stringsFor('ms');
const cfg = rules.rovo as RovoConfig;
const caller: ship.Caller = { accountId: 'acc-loader', moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en' };

async function setup(opts: { hidden?: string[]; config?: Partial<RovoConfig>; siteUrl?: RovoDeps['siteUrl'] } = {}) {
  const store = memoryShipmentStore();
  const issues: IssueRef[] = [];
  const created: { key: string; tasks: TaskText[] }[] = [];
  const site = fakeJira().as();
  const jira: sample.SampleJira = {
    ...site,
    createIssues: async (p, items) => {
      const made = await site.createIssues(p, items);
      issues.push(...made.map((r, n) => ({ ...r, summary: items[n]!.summary })));
      return made;
    },
  };
  const shipment: ship.ShipmentDeps = {
    store,
    config: shipmentConfig(),
    taskText,
    taskLocales: TASK_LOCALES,
    existingSubtasks: async (key) => created.filter((c) => c.key === key).flatMap((c) => c.tasks.map((x, i) => ({ key: `CUT-${50 + i}`, summary: x.summary }))),
    createSubtasks: async (key, tasks) => (created.push({ key, tasks }), tasks.map((_, i) => `CUT-${50 + i}`)),
  };
  await sample.sampleLoad(null, caller, {
    store,
    data: d,
    project: sampleConfig.project,
    config: shipmentConfig(),
    wmsUrl: rules.screening.wmsUrl,
    imagePrefix: rules.screening.wmsUrl,
    issueText: sampleIssueText,
    jira,
  });
  const hidden = new Set(opts.hidden ?? []);
  const seen = () => issues.filter((i) => !hidden.has(i.key));
  const deps: RovoDeps = {
    shipment,
    jira: {
      issuesById: async (ids) => seen().filter((i) => ids.includes(i.id)),
      issueByKey: async (key) => seen().find((i) => i.key === key) ?? null,
    },
    config: { ...cfg, ...opts.config },
    strings: en,
    engine: defaultEngine,
    notice: sources.screening.notice,
    ...(opts.siteUrl ? { siteUrl: opts.siteUrl } : {}),
  };
  const ask = (action: string, inputs: Record<string, unknown> = {}, issueKey: string | null = null) =>
    runAction(action, { inputs, issueKey, accountId: 'acc-rovo-user' }, deps, [en, ms]) as Promise<Record<string, any>>;
  return { store, issues, created, deps, ask };
}

/** Sample shipment n (0-based) is the n-th work item «Load sample» created: CUT-(n+1). */
const keyOf = (n: number) => `CUT-${n + 1}`;
const expected = (outcome: string) => d.shipments.map((s, n) => ({ key: keyOf(n), decision: s.decision })).filter((s) => s.decision === outcome);

describe('manifest rovo:agent + action', () => {
  const m = YAML.parse(readFileSync(new URL('../../manifest.yml', import.meta.url), 'utf8'));
  const index = readFileSync(new URL('../../src/index.ts', import.meta.url), 'utf8');

  it('declares the agent with every action of PRD §5.6 and the H6 questions as starters', () => {
    const [agent] = m.modules['rovo:agent'];
    expect(agent.key).toBe(cfg.agentKey);
    expect(agent.name.length).toBeLessThanOrEqual(30);
    expect(agent.actions).toEqual(Object.keys(ROVO_ACTIONS));
    expect(agent.conversationStarters).toEqual(expect.arrayContaining(['Which shipments are blocked and why?', 'Is CUT-3 ready to declare?']));
    expect(agent.conversationStarters.some((q: string) => q.startsWith('What is missing from '))).toBe(true);
  });

  it('docs/JUDGES.md asks the judges the same starter questions the agent offers', () => {
    const judges = readFileSync(new URL('../../docs/JUDGES.md', import.meta.url), 'utf8');
    const [agent] = m.modules['rovo:agent'];
    for (const q of agent.conversationStarters) expect(judges).toContain(`«${q}»`);
  });

  it('reads the prompt from a resource that exists and never says «compliant»', () => {
    const [agent] = m.modules['rovo:agent'];
    const [, key, file] = /^resource:([\w-]+);(.+)$/.exec(agent.prompt)!;
    const res = m.resources.find((r: { key: string }) => r.key === key);
    const prompt = readFileSync(new URL(`../../${res.path}/${file}`, import.meta.url), 'utf8');
    for (const a of agent.actions) expect(prompt).toContain(a);
    expect(prompt.toLowerCase()).not.toContain('compliant');
  });

  it('gives each action a function whose handler src/index.ts exports; only the task action writes (CREATE)', () => {
    for (const a of m.modules.action) {
      const fn = m.modules.function.find((f: { key: string }) => f.key === a.function);
      const exported = fn.handler.replace(/^index\./, '');
      expect(index).toMatch(new RegExp(`export const ${exported} = rovoAction\\('${a.key}'\\)`));
      expect(a.actionVerb).toBe(a.key === 'create-follow-up-tasks' ? 'CREATE' : 'GET');
      for (const input of Object.values(a.inputs) as { type: string }[]) expect(['string', 'integer', 'number', 'boolean']).toContain(input.type);
    }
    expect(m.modules.action.map((a: { key: string }) => a.key).sort()).toEqual(Object.keys(ROVO_ACTIONS).sort());
  });
});

describe('H6 «Which shipments are blocked and why?» — list-shipments-by-verdict', () => {
  it('lists exactly the blocked sample shipments, each with its reasons and the screening notice', async () => {
    const t = await setup();
    const r = await t.ask('list-shipments-by-verdict', { verdict: 'Blocked' });
    expect(r.filter).toBe('Blocked');
    expect(r.shipments.map((s: { key: string }) => s.key)).toEqual(expected('blocked').map((s) => s.key));
    for (const s of r.shipments) {
      expect(s.verdict).toBe('Blocked');
      expect(s.mainReasons.length).toBeGreaterThan(0);
    }
    expect(r.notice).toBe(sources.screening.notice);
  });

  it('counts every verdict and lists all shipments when no verdict is given, worst first', async () => {
    const t = await setup();
    const r = await t.ask('list-shipments-by-verdict');
    expect(r.filter).toBeNull();
    expect(r.shipments).toHaveLength(d.shipments.length);
    for (const o of ['complete', 'review', 'blocked'] as const) expect(r.counts[en.panel.outcome[o]]).toBe(expected(o).length);
    const order = r.shipments.map((s: { verdict: string }) => s.verdict);
    expect(order.indexOf('Blocked')).toBeLessThan(order.indexOf('Evidence complete'));
  });

  it('accepts the verdict in Malay or as the engine word, and says which words are allowed otherwise', async () => {
    expect(parseVerdict('perlu semakan', [en, ms])).toBe('review');
    expect(parseVerdict('needs review', [en, ms])).toBe('review');
    expect(parseVerdict('COMPLETE', [en, ms])).toBe('complete');
    expect(parseVerdict('', [en, ms])).toBeNull();
    const t = await setup();
    const r = await t.ask('list-shipments-by-verdict', { verdict: 'approved' });
    expect(r.error).toBe('Verdict must be one of: Evidence complete, Needs review, Blocked.');
  });

  it('never lists a work item the user cannot see in Jira', async () => {
    const hide = expected('blocked')[0]!.key;
    const t = await setup({ hidden: [hide] });
    const r = await t.ask('list-shipments-by-verdict', { verdict: 'blocked' });
    expect(r.shipments.map((s: { key: string }) => s.key)).not.toContain(hide);
    expect(r.shipments).toHaveLength(expected('blocked').length - 1);
  });

  it('cuts long lists at the configured size and says how many more there are', async () => {
    const t = await setup({ config: { maxShipments: 2 } });
    const r = await t.ask('list-shipments-by-verdict');
    expect(r.shipments).toHaveLength(2);
    expect(r.moreShipments).toBe(`${d.shipments.length - 2} more not shown; open the Cutoff panel on the work item to see all of them.`);
  });

  it('says how to start when nothing is linked yet', async () => {
    const t = await setup({ hidden: d.shipments.map((_, n) => keyOf(n)) });
    const r = await t.ask('list-shipments-by-verdict');
    expect(r.shipments).toEqual([]);
    expect(r.note).toBe(en.rovo.noShipments);
  });
});

// Shots 11 and 12 (17 Dec, D86): with only keys to go on, the agent wrote «https://example.atlassian.net/browse/CUT-n» links.
describe('work item links come from this site, never from the model', () => {
  const site = async () => 'https://acme.atlassian.net/';
  it('every listed, explained and supplier shipment carries its /browse URL on the site', async () => {
    const t = await setup({ siteUrl: site });
    const list = await t.ask('list-shipments-by-verdict');
    for (const s of list.shipments) expect(s.url).toBe(`https://acme.atlassian.net/browse/${s.key}`);
    const one = await t.ask('explain-shipment', { issueKey: 'CUT-3' });
    expect(one.url).toBe('https://acme.atlassian.net/browse/CUT-3');
    const gaps = await t.ask('supplier-gaps', { supplier: d.sets[0]!.supplier });
    expect(gaps.shipmentUrls).toEqual(gaps.shipments.map((k: string) => `https://acme.atlassian.net/browse/${k}`));
  });
  it('no site URL (unreadable or not https) = no link, and the answer still comes', async () => {
    for (const siteUrl of [undefined, async () => null, async () => Promise.reject(new Error('HTTP 403')), async () => 'http://acme.test']) {
      const t = await setup({ siteUrl });
      const one = await t.ask('explain-shipment', { issueKey: 'CUT-3' });
      expect(one.url).toBeNull();
      expect(one.verdict).toBe('Needs review');
    }
  });
  it('the agent prompt tells the model to link only the URL an action returns', () => {
    const prompt = readFileSync(new URL('../../static/agent/prompt.txt', import.meta.url), 'utf8');
    expect(prompt).toMatch(/link the key to exactly that url/);
    expect(prompt).toMatch(/Never write, guess or shorten a URL yourself/);
  });
});

describe('H6 «Is CUT-3 ready to declare?» — explain-shipment', () => {
  it('gives the same verdict and reasons as the panel, with who acts and the fix', async () => {
    const t = await setup();
    const n = 2;
    const r = await t.ask('explain-shipment', { issueKey: 'cut-3' });
    const panel = await ship.panel(null, { ...caller, moduleKey: 'cutoff-shipment-panel', issueId: t.issues[n]!.id, issueKey: 'CUT-3' }, t.deps.shipment);
    expect(r.key).toBe('CUT-3');
    expect(r.verdict).toBe(en.panel.outcome[d.shipments[n]!.decision as 'review']);
    expect(r.readyToDeclare).toBe(d.shipments[n]!.decision === 'complete');
    expect(r.reasons).toHaveLength(Math.min(panel.decision.reasons.length, cfg.maxReasons));
    expect(r.followUps).toEqual(panel.tasks.map((x) => x.summary));
    for (const x of r.reasons) expect(Object.values(en.panel.actor)).toContain(x.who);
    const said = JSON.stringify(r.reasons);
    for (const code of d.shipments[n]!.because) expect(said).toContain(code.startsWith('G') ? `${code} ` : en.panel.reason.forestNoEvidence.split('{share}')[1]!.trim());
    expect(r.notice).toBe(sources.screening.notice);
  });

  it('uses the work item the chat was opened from when no key is given', async () => {
    const t = await setup();
    const r = await t.ask('explain-shipment', {}, 'CUT-1');
    expect(r.key).toBe('CUT-1');
    expect(r.readyToDeclare).toBe(d.shipments[0]!.decision === 'complete');
  });

  it('answers a missing, malformed or hidden work item with a sentence, not a failure', async () => {
    const t = await setup({ hidden: ['CUT-2'] });
    expect((await t.ask('explain-shipment')).error).toBe(en.rovo.noIssue);
    expect((await t.ask('explain-shipment', { issueKey: 'shipment three' })).error).toBe(en.rovo.noIssue);
    expect((await t.ask('explain-shipment', { issueKey: 'CUT-2' })).error).toBe('CUT-2 was not found, or you do not have permission to see it.');
  });

  it('a work item without plot sets is Blocked with the no-link reason', async () => {
    const t = await setup();
    t.issues.push({ id: '20001', key: 'CUT-99', summary: 'Rubber, 5 t' });
    const r = await t.ask('explain-shipment', { issueKey: 'CUT-99' });
    expect(r.verdict).toBe('Blocked');
    expect(r.reasons[0].what).toBe(en.panel.reason.noLink);
  });
});

describe('H6 «What is missing from <supplier>?» — supplier-gaps', () => {
  it('groups the open problems of the matching supplier, with plots counted and the linked shipments', async () => {
    const t = await setup();
    const blocked = d.shipments.findIndex((s) => s.decision === 'blocked');
    const set = d.sets.find((s) => s.key === d.shipments[blocked]!.sets[0])!;
    const word = set.supplier.split(' ')[0]!.toLowerCase();
    const r = await t.ask('supplier-gaps', { supplier: word });
    expect(r.found).toBe(true);
    expect(r.plotSets.map((s: { name: string }) => s.name)).toContain(`${set.supplier}, ${set.commodity}, ${set.country}`);
    expect(r.shipments).toContain(keyOf(blocked));
    expect(r.gaps.length).toBeGreaterThan(0);
    expect(r.gaps[0].verdict).toBe('Blocked');
    const because = d.shipments[blocked]!.because;
    expect(r.gaps.filter((g: { verdict: string }) => g.verdict === 'Blocked').map((g: { what: string }) => /G\d+/.exec(g.what)![0]).sort()).toEqual([...because].sort());
    for (const g of r.gaps) {
      expect(g.examples.length).toBeLessThanOrEqual(cfg.plotsPerGap);
      expect(Object.values(en.panel.actor)).toContain(g.who);
    }
  });

  it('names the known suppliers when nothing matches', async () => {
    const t = await setup();
    const r = await t.ask('supplier-gaps', { supplier: 'Nobody Ltd' });
    expect(r.found).toBe(false);
    expect(r.note).toContain('«Nobody Ltd»');
    expect(r.suppliers).toEqual([...new Set(d.sets.map((s) => s.supplier))].sort());
  });

  it('puts no coordinates and no account ids in any answer', async () => {
    const t = await setup();
    const answers = [
      await t.ask('list-shipments-by-verdict'),
      await t.ask('explain-shipment', { issueKey: 'CUT-3' }),
      ...(await Promise.all(d.sets.map((s) => t.ask('supplier-gaps', { supplier: s.supplier })))),
    ];
    const text = JSON.stringify(answers);
    expect(text).not.toMatch(/acc-/);
    expect(text).not.toMatch(/-?\d{1,3}\.\d{5,}/);
  });
});

describe('check-geojson (coordinates pasted into chat)', () => {
  const golden = (name: string) => {
    const c = JSON.parse(readFileSync(new URL(`../emas/${name}.context.json`, import.meta.url), 'utf8')) as {
      country: string;
      commodity: string;
      productionPeriod: { start: string; end: string };
    };
    return { geojson: readFileSync(new URL(`../emas/${name}.geojson`, import.meta.url), 'utf8'), ...c };
  };

  it('a clean file passes, and the answer says forest screening needs the Cutoff page', async () => {
    const t = await setup();
    const { geojson, country, commodity, productionPeriod } = golden('g00-clean-cocoa-ci');
    const inputs = { geojson, country: country.toLowerCase(), commodity, periodStart: productionPeriod.start, periodEnd: productionPeriod.end };
    const r = await t.ask('check-geojson', inputs);
    expect(r.result).toBe(en.rovo.engineOutcome.pass);
    expect(r.flaggedPlots).toEqual([]);
    expect(r.forestScreening).toBe(en.rovo.chatScreening);
    // Without the production period, G13 asks for one (Needs review) — the agent is told to pass it when given.
    const noPeriod = await t.ask('check-geojson', { geojson, country, commodity });
    expect(noPeriod.file.map((f: { check: string }) => f.check)).toEqual(['G13']);
  });

  it('swapped latitude and longitude come back Blocked with the G7 fix, also inside a code fence', async () => {
    const t = await setup();
    const { geojson, country } = golden('g07-swapped');
    const r = await t.ask('check-geojson', { geojson: '```json\n' + geojson + '\n```', country });
    expect(r.result).toBe('Blocked');
    const p = r.flaggedPlots[0].problems.find((x: { check: string }) => x.check === 'G7');
    expect(p.fix).toBe(en.checks.G7.swapped.fix);
  });

  it('refuses empty and oversized pastes with a sentence', async () => {
    const t = await setup({ config: { geojsonMaxBytes: 50 } });
    expect((await t.ask('check-geojson', { geojson: '  ' })).error).toBe(en.rovo.emptyFile);
    expect((await t.ask('check-geojson', { geojson: 'x'.repeat(51) })).error).toBe('The pasted file is 51 bytes; the limit in chat is 50. Use the Cutoff page for larger files.');
  });
});

describe('create-follow-up-tasks (the only writing action)', () => {
  it('without confirm only previews the tasks and creates nothing', async () => {
    const t = await setup();
    const r = await t.ask('create-follow-up-tasks', { issueKey: 'CUT-3' });
    expect(r.created).toEqual([]);
    expect(r.tasks.length).toBeGreaterThan(0);
    expect(r.message).toBe(en.rovo.confirmFirst);
    expect(t.created).toEqual([]);
    for (const bad of [false, 'yes', 'false', 1]) {
      await t.ask('create-follow-up-tasks', { issueKey: 'CUT-3', confirm: bad });
      expect(t.created).toEqual([]);
    }
  });

  it('with confirm creates the panel sub-tasks as the user and records who asked', async () => {
    const t = await setup();
    const r = await t.ask('create-follow-up-tasks', { confirm: true }, 'CUT-3');
    expect(t.created).toHaveLength(1);
    expect(t.created[0]!.key).toBe('CUT-3');
    expect(t.created[0]!.tasks.map((x) => x.summary)).toEqual(r.tasks);
    expect(r.message).toBe(`Created ${r.created.length} sub-tasks under CUT-3.`);
    const audit = await t.store.auditFor(`issue:${t.issues[2]!.id}`, 5);
    expect(audit[0]).toMatchObject({ account: 'acc-rovo-user', action: 'tasks.create' });
    expect(audit[0]!.detail).toContain(cfg.agentKey);
  });

  it('asked twice, the second call creates nothing and names the existing sub-tasks (C9s)', async () => {
    const t = await setup();
    const first = await t.ask('create-follow-up-tasks', { confirm: true }, 'CUT-3');
    const again = await t.ask('create-follow-up-tasks', { confirm: true }, 'CUT-3');
    expect(t.created).toHaveLength(1);
    expect(again).toMatchObject({ created: [], tasks: [], existing: first.created });
    expect(again.message).toBe(en.rovo.alreadyCreated.replace('{key}', 'CUT-3').replace('{keys}', first.created.join(', ')));
  });

  it('a complete shipment has nothing to create', async () => {
    const t = await setup();
    const n = d.shipments.findIndex((s) => s.decision === 'complete');
    const r = await t.ask('create-follow-up-tasks', { issueKey: keyOf(n), confirm: true });
    expect(r.message).toBe(en.rovo.nothingToCreate);
    expect(t.created).toEqual([]);
  });
});

describe('Forge wiring', () => {
  it('reads inputs, the chat work item and the user from the invocation, never the user from inputs', () => {
    const c = rovoCall({ verdict: 'Blocked', accountId: 'acc-forged', context: { cloudId: 'x', jira: { issueKey: 'CUT-4' } } }, { principal: { accountId: 'acc-real' } });
    expect(c).toEqual({ inputs: { verdict: 'Blocked', accountId: 'acc-forged' }, issueKey: 'CUT-4', accountId: 'acc-real' });
    expect(rovoCall(null, undefined)).toEqual({ inputs: {}, issueKey: null, accountId: null });
  });

  it('an unknown action key answers with an error', async () => {
    const t = await setup();
    expect(await t.ask('delete-everything')).toEqual({ error: 'unknown action delete-everything' });
  });

  it('Jira reads go through search as the user, in pages of 100, and a hidden work item is null', async () => {
    const calls: { path: string; body: string | undefined }[] = [];
    const jira = rovoJira(async (path, init) => {
      calls.push({ path, body: init?.body });
      if (path.startsWith('/rest/api/3/issue/')) return { ok: false, status: 404, json: async () => ({}) };
      const ids = /id in \(([^)]*)\)/.exec(JSON.parse(init!.body!).jql)![1]!.split(',');
      return { ok: true, status: 200, json: async () => ({ issues: ids.map((id) => ({ id, key: `CUT-${id}`, fields: { summary: 's' } })) }) };
    });
    const ids = Array.from({ length: 150 }, (_, i) => String(1000 + i));
    const found = await jira.issuesById([...ids, 'not-a-number']);
    expect(found).toHaveLength(150);
    expect(calls).toHaveLength(2);
    expect(calls[0]!.path).toBe('/rest/api/3/search/jql');
    expect(await jira.issueByKey('CUT-7')).toBeNull();
  });
});
