// Workflow rules (PELAN R1, PRD §4.3 b): what Jira is told for each sample shipment, for work items without plot sets,
// for follow-up sub-tasks, and when storage fails. The decision is the panel's own, over the loaded sample in memory.
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { readFileSync } from 'node:fs';
import rules from '../../config/rules.json' with { type: 'json' };
import sampleConfig from '../../config/sample.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };
import { stringsFor, taskText } from '../../src/follow-up-text.js';
import { isSubtask } from '../../src/jira.js';
import { fakeJira } from '../../src/preview/fake-jira.js';
import * as sample from '../../src/sample-api.js';
import { sampleIssueText } from '../../src/sample-text.js';
import type { SampleData } from '../../src/sample/types.js';
import type { ShipmentDeps } from '../../src/shipment-api.js';
import { shipmentConfig } from '../../src/shipment-config.js';
import { memoryShipmentStore } from '../../src/storage/memory-store.js';
import { checkTransition, type GateDeps, type WorkflowConfig } from '../../src/workflow/gate.js';

const d = data as unknown as SampleData;
const config = rules.workflow as WorkflowConfig;
const caller = { accountId: 'acc-loader', moduleKey: 'cutoff-page', issueId: null, issueKey: null, locale: 'en' };
const NOT_BLOCKED = 'cutoff-not-blocked';
const COMPLETE = 'cutoff-evidence-complete';

async function setup(opts: { subtasks?: string[]; locale?: string; config?: Partial<WorkflowConfig> } = {}) {
  const store = memoryShipmentStore();
  const site = fakeJira().as();
  const ids: string[] = [];
  const jira: sample.SampleJira = {
    ...site,
    createIssues: async (p, items) => {
      const made = await site.createIssues(p, items);
      ids.push(...made.map((i) => i.id));
      return made;
    },
  };
  const shipment: ShipmentDeps = { store, config: shipmentConfig(), taskText };
  await sample.sampleLoad(null, caller, {
    ...shipment,
    data: d,
    project: sampleConfig.project,
    wmsUrl: rules.screening.wmsUrl,
    imagePrefix: rules.screening.wmsUrl,
    issueText: sampleIssueText,
    jira,
  });
  const deps: GateDeps = { shipment, config: { ...config, ...opts.config }, strings: stringsFor(opts.locale ?? config.locale), isSubtask: async (id) => (opts.subtasks ?? []).includes(id) };
  const ask = (gate: string, id: string | number | null) => checkTransition(gate, id === null ? { transition: {} } : { issue: { id, key: 'CUT-1' } }, deps);
  return { store, ids, deps, ask };
}

describe('the two rules over the sample shipments', () => {
  it('each shipment passes exactly the rules that allow its decision', async () => {
    const t = await setup();
    expect(t.ids).toHaveLength(d.shipments.length);
    for (const [gate, { allow }] of Object.entries(config.gates)) {
      for (const [n, s] of d.shipments.entries()) {
        const a = await t.ask(gate, t.ids[n]!);
        expect([gate, n, a.outcome, a.reply.result]).toEqual([gate, n, s.decision, allow.includes(s.decision)]);
        expect(a.reply.errorMessage === undefined).toBe(a.reply.result);
      }
    }
  });

  it('a held shipment says the decision, one entry per problem with its plot or plot count, and where to look', async () => {
    const t = await setup();
    const en = stringsFor('en');
    for (const [n, s] of d.shipments.entries()) {
      if (s.decision === 'complete') continue;
      const message = (await t.ask(COMPLETE, t.ids[n]!)).reply.errorMessage!;
      expect(message).toContain(`«${en.panel.outcome[s.decision as 'review' | 'blocked']}»`);
      const kinds = [...message.matchAll(/G\d+ /g)].map((x) => x[0]);
      expect(new Set(kinds).size).toBe(kinds.length);
      expect(message).toMatch(/\((\d+ plots|[A-Z]+-\d+)\)/);
      expect(message).toContain(en.workflow.where);
      expect(message).not.toMatch(/\{\w+\}|undefined/);
      expect(message.length).toBeLessThan(320);
    }
  });

  it('problems past maxReasons are counted', async () => {
    const t = await setup({ config: { maxReasons: 1 } });
    const review = t.ids[d.shipments.findIndex((s) => s.decision === 'review')]!;
    expect((await t.ask(COMPLETE, review)).reply.errorMessage).toMatch(/; \d+ more\./);
  });

  it('«not blocked» names only the problems that block, not those that ask for review', async () => {
    const t = await setup({ config: { maxReasons: 100 } });
    const n = d.shipments.findIndex((s) => s.decision === 'blocked');
    const set = (await t.store.links(t.ids[n]!))[0]!.setId;
    const findings = t.store.setFindings.bind(t.store);
    t.store.setFindings = async (ids) => new Map(await findings(ids)).set(set, [{ check: 'G13', outcome: 'review', reason: 'noPeriod', params: {} }]);
    expect((await t.ask(COMPLETE, t.ids[n]!)).reply.errorMessage).toContain('G13 ');
    expect((await t.ask(NOT_BLOCKED, t.ids[n]!)).reply.errorMessage).not.toContain('G13 ');
  });

  it('answers in Malay when the configured language is Malay', async () => {
    const t = await setup({ locale: 'ms' });
    const review = t.ids[d.shipments.findIndex((s) => s.decision === 'review')]!;
    expect((await t.ask(COMPLETE, review)).reply.errorMessage).toContain(`«${stringsFor('ms').panel.outcome.review}»`);
  });
});

describe('work items that are not shipments', () => {
  it('without a plot set: «not blocked» lets it pass, «evidence is complete» stops it', async () => {
    const t = await setup();
    expect((await t.ask(NOT_BLOCKED, '99999')).reply).toEqual({ result: true });
    expect((await t.ask(COMPLETE, 99999)).reply).toEqual({ result: false, errorMessage: stringsFor('en').workflow.unlinked });
  });

  it('a follow-up sub-task passes both rules, so it can be closed', async () => {
    const t = await setup({ subtasks: ['777'] });
    for (const gate of [NOT_BLOCKED, COMPLETE]) expect((await t.ask(gate, '777')).reply.result).toBe(true);
  });

  it('a work item being created has no id yet and counts as unlinked', async () => {
    const t = await setup();
    expect((await t.ask(COMPLETE, null)).outcome).toBe('unlinked');
  });

  it('reads the sub-task flag from Jira; an unreadable work item is not a sub-task', async () => {
    const reply = (ok: boolean, subtask: boolean) => async () => ({ ok, status: ok ? 200 : 404, json: async () => ({ fields: { issuetype: { subtask } } }) });
    expect(await isSubtask(reply(true, true), '1')).toBe(true);
    expect(await isSubtask(reply(true, false), '1')).toBe(false);
    expect(await isSubtask(reply(false, true), '1')).toBe(false);
  });
});

describe('failures stop the transition', () => {
  it('storage that does not answer: stopped with a message, the cause only in the log answer', async () => {
    const t = await setup();
    t.store.links = async () => Promise.reject(new Error('SQL down'));
    const a = await t.ask(NOT_BLOCKED, t.ids[0]!);
    expect(a).toEqual({ reply: { result: false, errorMessage: stringsFor('en').workflow.unavailable }, outcome: 'error', error: 'SQL down' });
  });

  it('a rule missing from the config is an error, never a pass', async () => {
    const t = await setup({ config: { gates: {} } });
    expect((await t.ask(NOT_BLOCKED, t.ids[0]!)).reply.result).toBe(false);
  });
});

describe('manifest jira:workflowValidator', () => {
  const m = YAML.parse(readFileSync(new URL('../../manifest.yml', import.meta.url), 'utf8'));
  const index = readFileSync(new URL('../../src/index.ts', import.meta.url), 'utf8');

  it('declares one rule per gate in the config, for both project types, with its exported function', () => {
    const modules = m.modules['jira:workflowValidator'] as { key: string; function: string; projectTypes: string[] }[];
    expect(modules.map((v) => v.key).sort()).toEqual(Object.keys(config.gates).sort());
    for (const v of modules) {
      expect([...v.projectTypes].sort()).toEqual(['company-managed', 'team-managed']);
      const fn = m.modules.function.find((f: { key: string }) => f.key === v.function);
      expect(index).toContain(`export const ${fn.handler.replace(/^index\./, '')} = workflowRule('${v.key}')`);
    }
  });
});
