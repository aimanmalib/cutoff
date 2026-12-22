// V11 (D150): while Teamwork Graph answers the hierarchy query with «not implemented», «Related work» reads the sub-tasks from
// the project's list (curated query jiraSpaceWorkItems); Jira says which work items are sub-tasks.
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import { projectQuery } from '../../src/graph/project-read.js';
import { relatedConfig, relatedWork, type GraphQlReply, type RelatedConfig, type RelatedState } from '../../src/graph/related.js';
import { familyOf } from '../../src/jira.js';
import type { Caller } from '../../src/shipment-api.js';

const config: RelatedConfig = {
  operation: 'cutoff_test',
  first: 3,
  groups: [{ key: 'children', kinds: ['CHILD'] }, { key: 'linked', kinds: ['PARENT', 'LINKED'] }],
  attempts: 3,
  retryDelayMs: 0,
  notSupported: { codes: ['OperationNotSupported'], messages: ['not implemented'] },
  project: { operation: 'cutoff_testProject', first: 5, group: 'children' },
};
const caller: Caller = { accountId: 'u1', moduleKey: 'cutoff-shipment-panel', issueId: '10003', issueKey: 'CUT-3', locale: 'en_US', cloudId: 'c0ffee' };
const refused: GraphQlReply = { data: null, errors: [{ message: 'An operation is not implemented: In evaluation not implemented yet', extensions: { errorType: 'OperationNotSupported' } }] };
const node = (key: string) => ({ node: { key, summary: `Fix ${key}`, status: { name: 'To Do', statusCategory: { key: 'new' } } } });
const listed = (...keys: string[]): GraphQlReply => ({ data: { items: { edges: keys.map(node), pageInfo: { hasNextPage: true } } } });
const family = async () => ({ projectId: '10042', subtasks: ['CUT-6', 'CUT-7'] });

async function run(project: (GraphQlReply | Error)[], opts: { hierarchy?: GraphQlReply; family?: typeof family } = {}) {
  const calls: { operation: string; variables: Record<string, unknown> }[] = [];
  let n = 0;
  const reply = await relatedWork(null, caller, {
    config,
    family: opts.family ?? family,
    request: async (_q, variables, operation) => {
      calls.push({ operation, variables });
      if (operation === config.operation) return opts.hierarchy ?? refused;
      const r = project[Math.min(n++, project.length - 1)]!;
      if (r instanceof Error) throw r;
      return r;
    },
  });
  return { reply, calls };
}
const children = (r: RelatedState) => (r.state === 'ok' ? r.groups.find((g) => g.key === 'children') : undefined);

describe('sub-tasks from the project list', () => {
  it('lists only the sub-tasks Jira names, after one refused hierarchy query, and leaves the other groups not offered', async () => {
    const { reply, calls } = await run([listed('CUT-8', 'CUT-7', 'CUT-3', 'CUT-6')]);
    expect(calls).toEqual([
      { operation: 'cutoff_test', variables: { id: 'ari:cloud:jira:c0ffee:issue/10003', first: 3 } },
      { operation: 'cutoff_testProject', variables: { id: 'ari:cloud:jira:c0ffee:project/10042', first: 5 } },
    ]);
    expect(children(reply)).toMatchObject({ incomplete: false, unsupported: false, fromProject: { first: 5, notRead: [] } });
    expect(children(reply)!.items).toEqual(['CUT-7', 'CUT-6'].map((key) => ({ key, summary: `Fix ${key}`, status: 'To Do', category: 'new' })));
    expect(reply.state === 'ok' && reply.groups[1]).toMatchObject({ key: 'linked', unsupported: true });
  });

  it('names a sub-task that is not on the page instead of leaving it out', async () => {
    const g = children((await run([listed('CUT-9', 'CUT-7')])).reply)!;
    expect(g.items.map((i) => i.key)).toEqual(['CUT-7']);
    expect(g.fromProject!.notRead).toEqual(['CUT-6']);
  });

  it('is not used when the hierarchy query answers', async () => {
    const { calls, reply } = await run([listed('CUT-9')], { hierarchy: { data: { children: { edges: [node('CUT-6')] }, linked: { edges: [] } } } });
    expect(calls.map((c) => c.operation)).toEqual(['cutoff_test']);
    expect(children(reply)!.fromProject).toBeUndefined();
  });

  it('no sub-tasks in Jira is a plain empty group, without a second graph read', async () => {
    const { calls, reply } = await run([listed('CUT-9')], { family: async () => ({ projectId: '10042', subtasks: [] }) });
    expect(calls).toHaveLength(1);
    expect(children(reply)).toEqual({ key: 'children', items: [], more: false, incomplete: false, unsupported: false });
  });

  it('asks again after a failure; failing for good, or Jira failing, is «could not read», never «no sub-tasks»', async () => {
    const again = await run([new Error('socket hang up'), { data: { items: null }, errors: [{ message: 'busy' }] }, listed('CUT-7', 'CUT-6')]);
    expect(again.calls).toHaveLength(4);
    expect(children(again.reply)!.items).toHaveLength(2);
    const never = await run([{ data: null }]);
    expect(never.calls).toHaveLength(4);
    expect(children(never.reply)).toMatchObject({ items: [], incomplete: true });
    const jira = await run([listed('CUT-7')], { family: async () => Promise.reject(new Error('HTTP 403')) });
    expect(jira.calls).toHaveLength(1);
    expect(children(jira.reply)).toMatchObject({ items: [], incomplete: true });
  });

  it('a project list that is not offered either stays «not offered»', async () => {
    const { calls, reply } = await run([refused]);
    expect(calls).toHaveLength(2);
    expect(children(reply)).toMatchObject({ unsupported: true, incomplete: false });
  });
});

it('the shipped config parses; a bad project read is refused; the query asks for the fields the panel shows', () => {
  expect(relatedConfig(rules.graph.related).project.first).toBeLessThanOrEqual(25);
  for (const project of [undefined, { ...config.project, first: 26 }, { ...config.project, group: 'nope' }, { ...config.project, operation: 'a b' }])
    expect(() => relatedConfig({ ...config, project })).toThrow(/project\./);
  expect(projectQuery(config.project)).toContain('jiraSpaceWorkItems(spaceAri: $id, first: $first)');
  expect(projectQuery(config.project)).toContain('key summary status { name statusCategory { key } }');
});

it('familyOf reads the project id and the sub-task keys in one Jira request', async () => {
  const paths: string[] = [];
  const jira = (ok: boolean, body: unknown) => async (path: string) => (paths.push(path), { ok, status: ok ? 200 : 404, json: async () => body });
  expect(await familyOf(jira(true, { fields: { project: { id: 10042 }, subtasks: [{ key: 'CUT-6' }, {}] } }), 'CUT-3')).toEqual({ projectId: '10042', subtasks: ['CUT-6'] });
  expect(paths).toEqual(['/rest/api/3/issue/CUT-3?fields=project,subtasks']);
  await expect(familyOf(jira(false, {}), 'CUT-3')).rejects.toThrow('HTTP 404');
  await expect(familyOf(jira(true, { fields: {} }), 'CUT-3')).rejects.toThrow('no project');
});
