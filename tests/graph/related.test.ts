// Teamwork Graph API read (PELAN R2, PRD §4.3 e, §5.6): the shipment panel's «Related work» asks the curated query
// jiraWorkItemHierarchy, one aliased group per config entry, for the work item's ARI; reads the reply defensively; a
// failure becomes a message in that section, never a broken panel.
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { readFileSync } from 'node:fs';
import rules from '../../config/rules.json' with { type: 'json' };
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };
import * as ship from '../../src/shipment-api.js';
import { errorDetails, HIERARCHY_KINDS, readGroup, relatedConfig, relatedQuery, relatedWork, rowCount, workItemAri, type GraphQlReply, type RelatedConfig, type TwgRequest } from '../../src/graph/related.js';
import { fakeTwg } from '../../src/preview/fake-twg.js';

// Frozen test config: the tests do not lock the values in config/rules.json, only that they parse.
const config: RelatedConfig = {
  operation: 'cutoff_test',
  first: 3,
  groups: [
    { key: 'children', kinds: ['CHILD'] },
    { key: 'linked', kinds: ['PARENT', 'LINKED'] },
  ],
  attempts: 3,
  retryDelayMs: 0,
  notSupported: { codes: ['OperationNotSupported'], messages: ['not implemented'] },
  project: { operation: 'cutoff_testProject', first: 5, group: 'children' },
};
const caller: ship.Caller = { accountId: 'u1', moduleKey: 'cutoff-shipment-panel', issueId: '10003', issueKey: 'CUT-3', locale: 'en_US', cloudId: 'c0ffee' };
const node = (key: unknown, extra: Record<string, unknown> = {}) => ({ node: { id: `ari:x/${String(key)}`, key, summary: `Fix ${String(key)}`, status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } }, ...extra } });
const recorder = (reply: GraphQlReply | Error) => {
  const calls: { query: string; variables: Record<string, unknown>; operation: string }[] = [];
  const request: TwgRequest = async (query, variables, operation) => {
    calls.push({ query, variables, operation });
    if (reply instanceof Error) throw reply;
    return reply;
  };
  return { calls, request };
};

describe('config/rules.json graph.related', () => {
  it('parses, stays within the curated-query page limit, and every group has a label in both languages', () => {
    const c = relatedConfig(rules.graph.related);
    expect(c.first).toBeGreaterThanOrEqual(1);
    expect(c.first).toBeLessThanOrEqual(25);
    expect(c.groups.some((g) => g.kinds.includes('CHILD'))).toBe(true); // follow-up sub-tasks come back here
    for (const g of c.groups) {
      expect((en.panel.related.groups as Record<string, string>)[g.key]).toBeTruthy();
      expect((ms.panel.related.groups as Record<string, string>)[g.key]).toBeTruthy();
    }
  });

  it('refuses a config the API would reject or the panel could not label', () => {
    expect(() => relatedConfig({ ...config, first: 26 })).toThrow(/first/);
    expect(() => relatedConfig({ ...config, first: 0 })).toThrow(/first/);
    expect(() => relatedConfig({ ...config, operation: 'has space' })).toThrow(/operation/);
    expect(() => relatedConfig({ ...config, groups: [] })).toThrow(/groups/);
    expect(() => relatedConfig({ ...config, groups: [{ key: 'a', kinds: ['SIBLING'] }] })).toThrow(/kinds/);
    expect(() => relatedConfig({ ...config, groups: [{ key: 'a', kinds: ['CHILD'] }, { key: 'a', kinds: ['LINKED'] }] })).toThrow(/unique/);
    expect(() => relatedConfig({ ...config, groups: [{ key: 'Bad-key', kinds: ['CHILD'] }] })).toThrow(/key/);
    expect(() => relatedConfig({ ...config, attempts: 0 })).toThrow(/attempts/);
    expect(() => relatedConfig({ ...config, attempts: 5 })).toThrow(/attempts/);
    expect(() => relatedConfig({ ...config, retryDelayMs: 3001 })).toThrow(/retryDelayMs/);
    expect(() => relatedConfig({ ...config, retryDelayMs: undefined })).toThrow(/retryDelayMs/);
    expect(() => relatedConfig({ ...config, notSupported: undefined })).toThrow(/notSupported/);
    expect(() => relatedConfig({ ...config, notSupported: { codes: [''], messages: [] } })).toThrow(/notSupported.codes/);
    expect(() => relatedConfig({ ...config, notSupported: { codes: [], messages: 'not implemented' } })).toThrow(/notSupported.messages/);
    expect(relatedConfig({ ...config, notSupported: { codes: [], messages: [] } }).notSupported).toEqual({ codes: [], messages: [] });
  });

  it('the manifest asks for the Teamwork Graph read scopes of every object type the query reads', () => {
    const m = YAML.parse(readFileSync('manifest.yml', 'utf8'));
    expect(m.permissions.scopes).toEqual(expect.arrayContaining(['read:graph:issue:jira', 'read:graph:issue-status:jira']));
  });
});

describe('query', () => {
  it('one operation, one aliased jiraWorkItemHierarchy per group with its kinds and the page size variable', () => {
    const q = relatedQuery(config);
    expect(q.startsWith('query cutoff_test($id: ID!, $first: Int) {')).toBe(true);
    expect(q).toContain('children: jiraWorkItemHierarchy(id: $id, kinds: [CHILD], first: $first)');
    expect(q).toContain('linked: jiraWorkItemHierarchy(id: $id, kinds: [PARENT, LINKED], first: $first)');
    expect(q.match(/jiraWorkItemHierarchy/g)).toHaveLength(2);
    expect(q).toContain('... on JiraWorkItem { id key summary status { name statusCategory { key } } }');
    expect(q).toContain('pageInfo { hasNextPage }');
  });

  it('the work item ARI is the Jira issue ARI of the site', () => {
    expect(workItemAri('c0ffee', '10003')).toBe('ari:cloud:jira:c0ffee:issue/10003');
  });

  it('knows exactly the five kinds of the Teamwork Graph schema', () => {
    expect([...HIERARCHY_KINDS].sort()).toEqual(['BLOCKED_BY', 'BLOCKS', 'CHILD', 'LINKED', 'PARENT']);
  });
});

describe('reading one group', () => {
  it('keeps key, summary, status and category; drops the work item itself, repeats and rows without a Jira key', () => {
    const g = readGroup({ edges: [node('CUT-7'), node('CUT-3'), node('CUT-7'), node('not a key'), node(null), {}, null, node('CUT-8', { status: null, summary: 42 })], pageInfo: { hasNextPage: true } }, 'CUT-3');
    expect(g.items).toEqual([
      { key: 'CUT-7', summary: 'Fix CUT-7', status: 'In Progress', category: 'indeterminate' },
      { key: 'CUT-8', summary: '', status: null, category: null },
    ]);
    expect(g.more).toBe(true);
  });

  it('an unknown status category is shown without colour; a missing connection is an empty group', () => {
    expect(readGroup({ edges: [node('CUT-9', { status: { name: 'Odd', statusCategory: { key: 'purple' } } })] }, null).items[0]).toMatchObject({ status: 'Odd', category: null });
    expect(readGroup(undefined, 'CUT-3')).toEqual({ items: [], more: false });
    expect(readGroup({ edges: 'nope', pageInfo: { hasNextPage: 'yes' } }, 'CUT-3')).toEqual({ items: [], more: false });
  });
});

describe('resolver shipment.related', () => {
  it('asks once as the user with the ARI and page size, and returns the groups in config order', async () => {
    const r = recorder({ data: { linked: { edges: [node('CUT-1')] }, children: { edges: [node('CUT-101'), node('CUT-102')], pageInfo: { hasNextPage: false } } } });
    const reply = await relatedWork(null, caller, { config, request: r.request });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0]!.variables).toEqual({ id: 'ari:cloud:jira:c0ffee:issue/10003', first: 3 });
    expect(r.calls[0]!.operation).toBe('cutoff_test');
    expect(reply.state).toBe('ok');
    if (reply.state !== 'ok') return;
    expect(reply.issueKey).toBe('CUT-3');
    expect(reply.groups.map((g) => [g.key, g.items.map((i) => i.key)])).toEqual([
      ['children', ['CUT-101', 'CUT-102']],
      ['linked', ['CUT-1']],
    ]);
  });

  it('partial data with field errors still lists what came back', async () => {
    const r = recorder({ data: { children: { edges: [node('CUT-101')] }, linked: null }, errors: [{ message: 'linked failed' }] });
    const reply = await relatedWork(null, caller, { config, request: r.request });
    expect(reply.state === 'ok' && reply.groups[1]).toEqual({ key: 'linked', items: [], more: false, incomplete: true, unsupported: false });
    expect(reply.state === 'ok' && reply.groups[0]!.incomplete).toBe(false);
  });

  it('every group failing is «did not answer» with the reason, never «no work items»', async () => {
    const errors = [{ message: 'not indexed', path: ['children'] }, { message: 'not indexed', path: ['linked'] }];
    const empty = { edges: [], pageInfo: { hasNextPage: false } };
    for (const data of [{ children: null, linked: null }, { children: empty, linked: empty }]) {
      expect(await relatedWork(null, caller, { config, request: recorder({ data, errors }).request })).toEqual({ state: 'unavailable', issueKey: 'CUT-3', error: 'not indexed' });
    }
    // Both groups answered empty and no error: that is «no work items».
    expect((await relatedWork(null, caller, { config, request: recorder({ data: { children: empty, linked: empty } }).request })).state).toBe('ok');
  });

  it('an error inside a row marks only its own group; one without a path marks the empty groups', async () => {
    const data = { children: { edges: [node('CUT-101')] }, linked: { edges: [] } };
    const flags = async (errors: NonNullable<GraphQlReply['errors']>) => {
      const reply = await relatedWork(null, caller, { config, request: recorder({ data, errors }).request });
      return reply.state === 'ok' ? reply.groups.map((g) => g.incomplete) : reply.state;
    };
    expect(await flags([{ message: 'x', path: ['children', 'edges', 0, 'node', 'status'] }])).toEqual([true, false]);
    expect(await flags([{ message: 'x' }])).toEqual([false, true]);
    expect(await flags([])).toEqual([false, false]);
  });

  // Measured 18 Dec 2026 on one-atlas-asus (J2i, D101): the same query failed whole with these two errors and answered seconds later.
  const transient = { data: null, errors: [
    { message: 'Permission checks are temporarily unavailable. Please retry after a short delay.', path: [], extensions: { errorType: 'DataFetchingException' } },
    { message: "The field at path '/graphStore/cypherQueryV2' was declared as a non null type", path: ['graphStore', 'cypherQueryV2'] },
  ] };
  const sequence = (...replies: (GraphQlReply | Error)[]) => {
    let n = 0;
    const request: TwgRequest = async () => {
      const reply = replies[Math.min(n++, replies.length - 1)]!;
      if (reply instanceof Error) throw reply;
      return reply;
    };
    return { request, calls: () => n };
  };

  it('asks again when nothing could be read, up to attempts, and shows the answer that came', async () => {
    const good = { data: { children: { edges: [node('CUT-101')] }, linked: { edges: [] } } };
    const s = sequence(transient, new Error('socket hang up'), good);
    const reply = await relatedWork(null, caller, { config, request: s.request });
    expect(s.calls()).toBe(3);
    expect(reply.state === 'ok' && reply.groups[0]!.items.map((i) => i.key)).toEqual(['CUT-101']);
    const never = sequence(transient);
    expect(await relatedWork(null, caller, { config, request: never.request })).toEqual({ state: 'unavailable', issueKey: 'CUT-3', error: transient.errors[0]!.message });
    expect(never.calls()).toBe(3);
    const once = sequence(transient, good);
    expect((await relatedWork(null, caller, { config: { ...config, attempts: 1 }, request: once.request })).state).toBe('unavailable');
    expect(once.calls()).toBe(1);
  });

  // Measured 18 Dec 2026 on one-atlas-asus after the production connector was connected (J2j, D102): CUT-3 got its sub-tasks
  // and, in the same reply, these two errors for the empty «linked» group; the panel said «could not read everything».
  const partial = { data: { children: { edges: [node('CUT-6'), node('CUT-7')] }, linked: { edges: [] } }, errors: [
    { message: 'An operation is not implemented: In evaluation not implemented yet', path: [], extensions: { errorType: 'OperationNotSupported' } },
    { message: "The field at path '/graphStore/cypherQueryV2' was declared as a non null type", path: ['graphStore', 'cypherQueryV2'] },
  ] };
  // A real failure for the empty group (no path, no «not supported» code): the panel must still say so.
  const broken = { data: partial.data, errors: [{ message: 'Internal server error', path: [], extensions: { errorType: 'InternalError' } }] };
  const asking = (...replies: GraphQlReply[]) => {
    const queries: string[] = [];
    const request: TwgRequest = async (query) => {
      queries.push(query);
      return replies[Math.min(queries.length - 1, replies.length - 1)]!;
    };
    return { request, queries };
  };

  it('a partial answer is asked again for the incomplete groups only, and keeps the groups already read', async () => {
    const s = asking(broken, { data: { linked: { edges: [] } } });
    const reply = await relatedWork(null, caller, { config, request: s.request });
    expect(s.queries).toHaveLength(2);
    expect(s.queries[1]).toMatch(/linked: jiraWorkItemHierarchy/);
    expect(s.queries[1]).not.toMatch(/children:/);
    expect(reply.state === 'ok' && reply.groups.map((g) => [g.key, g.items.map((i) => i.key), g.incomplete])).toEqual([
      ['children', ['CUT-6', 'CUT-7'], false],
      ['linked', [], false],
    ]);
  });

  it('a group that stays incomplete is shown as incomplete after attempts; a later whole failure loses nothing', async () => {
    const stays = asking(broken, { data: { linked: null }, errors: [{ message: 'x' }] });
    const reply = await relatedWork(null, caller, { config, request: stays.request });
    expect(stays.queries).toHaveLength(3);
    expect(reply.state === 'ok' && reply.groups.map((g) => [g.items.length, g.incomplete])).toEqual([[2, false], [0, true]]);
    const lost = asking(broken, transient);
    const kept = await relatedWork(null, caller, { config, request: lost.request });
    expect(kept.state === 'ok' && kept.groups[0]!.items.map((i) => i.key)).toEqual(['CUT-6', 'CUT-7']);
    const one = asking(broken);
    expect((await relatedWork(null, caller, { config: { ...config, attempts: 1 }, request: one.request })).state).toBe('ok');
    expect(one.queries).toHaveLength(1);
  });

  // N1 (D106): CUT-3 on one-atlas-asus showed «could not read everything for: Linked, blocking and parent work» because of the
  // reply above. «Not implemented» is the platform not offering that read yet, not a failure: no warning, not asked again.
  it('«not implemented» for the empty group is no warning and is not asked again; the sub-tasks show', async () => {
    const s = asking(partial);
    const reply = await relatedWork(null, caller, { config, request: s.request });
    expect(s.queries).toHaveLength(1);
    expect(reply.state === 'ok' && reply.groups.map((g) => [g.key, g.items.map((i) => i.key), g.incomplete, g.unsupported])).toEqual([
      ['children', ['CUT-6', 'CUT-7'], false, false],
      ['linked', [], false, true],
    ]);
  });

  it('a real error next to «not implemented» still warns; the code alone or the message alone is enough to tell them apart', async () => {
    const both = { data: partial.data, errors: [...partial.errors, { message: 'Service unavailable', path: ['linked'], extensions: { errorType: 'UpstreamError' } }] };
    const reply = await relatedWork(null, caller, { config: { ...config, attempts: 1 }, request: asking(both).request });
    expect(reply.state === 'ok' && reply.groups.map((g) => [g.incomplete, g.unsupported])).toEqual([[false, false], [true, false]]);
    const flags = async (error: NonNullable<GraphQlReply['errors']>[number]) => {
      const r = await relatedWork(null, caller, { config: { ...config, attempts: 1 }, request: asking({ data: partial.data, errors: [error] }).request });
      return r.state === 'ok' ? [r.groups[1]!.incomplete, r.groups[1]!.unsupported] : r.state;
    };
    expect(await flags({ message: 'Nope', extensions: { errorType: 'OperationNotSupported' } })).toEqual([false, true]);
    expect(await flags({ message: 'Feature NOT IMPLEMENTED for this kind' })).toEqual([false, true]);
    expect(await flags({ message: 'Internal server error', extensions: { errorType: 'InternalError' } })).toEqual([true, false]);
    // The rule lives in config: with no patterns the same reply is a warning again.
    const none = await relatedWork(null, caller, { config: { ...config, attempts: 1, notSupported: { codes: [], messages: [] } }, request: asking(partial).request });
    expect(none.state === 'ok' && none.groups[1]!.incomplete).toBe(true);
  });

  it('every group empty with «not implemented» is asked again (the whole reply may be lost), then shown without a warning', async () => {
    const empty = { data: { children: { edges: [] }, linked: { edges: [] } }, errors: [partial.errors[0]!] };
    const later = asking(empty, { data: { children: { edges: [node('CUT-6')] }, linked: { edges: [] } } });
    const got = await relatedWork(null, caller, { config, request: later.request });
    expect(later.queries).toHaveLength(2);
    expect(later.queries[1]).toMatch(/children:/);
    expect(got.state === 'ok' && got.groups.map((g) => [g.items.length, g.incomplete])).toEqual([[1, false], [0, false]]);
    const never = asking(empty);
    const still = await relatedWork(null, caller, { config, request: never.request });
    expect(never.queries).toHaveLength(3);
    expect(still.state === 'ok' && still.groups.every((g) => !g.incomplete && g.unsupported)).toBe(true);
  });

  it('N1j: the whole reply «not implemented» (production 19 Dec) is not a failure: every group says not offered, never the raw error', async () => {
    // Shape read from the production log graph.related 19 Dec 02:48 UTC: no data for any group, per group one error without a
    // path (OperationNotSupported) and one internal NullValueInNonNullableField at graphStore.cypherQueryV2.
    const errors = [
      { message: 'An operation is not implemented: In evaluation not implemented yet', extensions: { errorType: 'OperationNotSupported' } },
      { message: "The field at path '/graphStore/cypherQueryV2' was declared as a non null type", path: ['graphStore', 'cypherQueryV2'], extensions: { errorType: 'NullValueInNonNullableField' } },
    ];
    for (const data of [null, { children: null, linked: null }]) {
      const s = asking({ data, errors: [...errors, ...errors] });
      const got = await relatedWork(null, caller, { config, request: s.request });
      expect(s.queries).toHaveLength(3);
      expect(got.state).toBe('ok');
      expect(got.state === 'ok' && got.groups.map((g) => [g.key, g.items.length, g.incomplete, g.unsupported])).toEqual([
        ['children', 0, false, true],
        ['linked', 0, false, true],
      ]);
    }
    // A real error without a path next to it is still «did not answer».
    const real = asking({ data: null, errors: [errors[0]!, { message: 'Service unavailable', extensions: { errorType: 'UpstreamError' } }] });
    expect((await relatedWork(null, caller, { config, request: real.request })).state).toBe('unavailable');
  });

  it('a complete answer is asked once', async () => {
    const s = asking({ data: { children: { edges: [node('CUT-6')] }, linked: { edges: [] } } });
    await relatedWork(null, caller, { config, request: s.request });
    expect(s.queries).toHaveLength(1);
  });

  it('the log line names where, what and the code, without resource ids or addresses, at most five', () => {
    const e = { message: 'No access to ari:cloud:jira:c0ffee:issue/10003 for a.b@example.com', path: ['linked', 'edges', 0], extensions: { errorType: 'FORBIDDEN' } };
    expect(errorDetails({ errors: [e] })).toEqual([{ path: 'linked.edges.0', message: 'No access to ari:… for …@…', code: 'FORBIDDEN' }]);
    expect(errorDetails({ errors: Array(9).fill({ message: 'x'.repeat(500) }) })).toHaveLength(5);
    expect(errorDetails({ errors: [{ message: 'x'.repeat(500) }] })[0]!.message.length).toBeLessThanOrEqual(200);
    expect(errorDetails({ data: {} })).toEqual([]);
  });

  it('turns every failure into a message instead of throwing', async () => {
    const off = async (c: ship.Caller, deps: Parameters<typeof relatedWork>[2]) => {
      const reply = await relatedWork(null, c, deps);
      expect(reply.state).toBe('unavailable');
      return reply.state === 'unavailable' ? reply.error : '';
    };
    const ok = recorder({ data: {} });
    expect(await off({ ...caller, issueId: null }, { config, request: ok.request })).toMatch(/work item/);
    expect(await off({ ...caller, cloudId: null }, { config, request: ok.request })).toMatch(/site/);
    const { cloudId: _drop, ...noCloud } = caller;
    expect(await off(noCloud, { config, request: ok.request })).toMatch(/site/);
    expect(await off(caller, undefined)).toMatch(/not available/);
    expect(ok.calls).toHaveLength(0);
    expect(await off(caller, { config, request: recorder(new Error('network down')).request })).toBe('network down');
    expect(await off(caller, { config, request: recorder({ data: null, errors: [{ message: 'Forbidden scope' }] }).request })).toBe('Forbidden scope');
    expect(await off(caller, { config, request: recorder({ data: {} }).request })).toMatch(/no data/);
    expect((await off(caller, { config, request: recorder(new Error('x'.repeat(500))).request })).length).toBeLessThanOrEqual(200);
  });

  it('is a panel resolver key wired to the deps of the shipment functions', async () => {
    const r = recorder({ data: { children: { edges: [node('CUT-5')] }, linked: { edges: [] } } });
    const fn = ship.SHIPMENT_FUNCTIONS['shipment.related']!;
    const reply = (await fn(null, caller, { related: { config, request: r.request } } as unknown as ship.ShipmentDeps)) as { state: string };
    expect(reply.state).toBe('ok');
  });

  it('counts rows across groups for the log line', () => {
    expect(rowCount({ data: { a: { edges: [1, 2] }, b: { edges: [3] }, c: null } })).toBe(3);
    expect(rowCount({})).toBe(0);
  });
});

describe('preview stand-in', () => {
  it('answers in the curated-query shape: created sub-tasks under CHILD, nothing for other kinds, paging flag', async () => {
    const twg = fakeTwg(config);
    twg.created('10003', ['CUT-101', 'CUT-102', 'CUT-103', 'CUT-104'].map((key) => ({ key, summary: `Task ${key}` })));
    const reply = await relatedWork(null, caller, { config, request: twg.request });
    expect(reply.state === 'ok' && reply.groups).toEqual([
      { key: 'children', items: ['CUT-101', 'CUT-102', 'CUT-103'].map((key) => ({ key, summary: `Task ${key}`, status: 'To Do', category: 'new' })), more: true, incomplete: false, unsupported: false },
      { key: 'linked', items: [], more: false, incomplete: false, unsupported: false },
    ]);
  });
});
