// «Related work» on the shipment panel (PELAN R2, PRD §4.3 e, §5.6): reads the Teamwork Graph API with the curated query
// `jiraWorkItemHierarchy` (one aliased field per group in config/rules.json → graph.related) and lists the work items around
// this shipment: the follow-up sub-tasks Cutoff created, and anything linked, blocking or blocked. While the platform does not
// offer that query, the sub-tasks are read from the project's list instead (src/graph/project-read.ts, V11). Pure: no Forge import;
// src/index.ts passes `request` = api.asUser().requestTeamworkGraph, so every row is what the signed-in user may see.
// The connector (src/graph/sync.ts) writes into the graph; this module only reads from it.
import type { Caller } from '../shipment-api.js';
import { projectConfig, readFromProject, type Family, type ProjectReadConfig } from './project-read.js';

/** The kinds the curated query accepts (Teamwork Graph schema, enum JiraWorkItemHierarchyKind). */
export const HIERARCHY_KINDS = ['CHILD', 'PARENT', 'BLOCKS', 'BLOCKED_BY', 'LINKED'] as const;
export type HierarchyKind = (typeof HIERARCHY_KINDS)[number];

/** config/rules.json → graph.related. */
export interface RelatedConfig {
  /** GraphQL operation name (Atlassian asks for an app prefix). */
  operation: string;
  /** Rows per group; the curated queries refuse more than 25. */
  first: number;
  /** One aliased query per group, shown in this order. */
  groups: { key: string; kinds: HierarchyKind[] }[];
  /** Tries in all while a group is incomplete; later tries ask for the incomplete groups only. */
  attempts: number;
  /** Pause before each new try. */
  retryDelayMs: number;
  /** Errors that mean «this read is not offered yet» (N1), not «something failed»: logged, never a warning on the panel. */
  notSupported: { codes: string[]; messages: string[] };
  /** The read used for sub-tasks while the hierarchy query is not offered (V11). */
  project: ProjectReadConfig;
}

export interface GraphQlReply {
  data?: Record<string, unknown> | null;
  errors?: GraphQlError[];
}
export interface GraphQlError {
  message?: unknown;
  /** Where in the reply it happened; the first step is the alias, i.e. the group key. */
  path?: unknown;
  extensions?: unknown;
}
export type TwgRequest = (query: string, variables: Record<string, unknown>, operation: string) => Promise<GraphQlReply>;

export interface RelatedDeps {
  config: RelatedConfig;
  request: TwgRequest;
  /** Project id and sub-task keys of the work item from Jira, as the user; without it there is no second read. */
  family?: (issueKey: string) => Promise<Family>;
}

export type StatusCategory = 'new' | 'indeterminate' | 'done';
export interface RelatedItem {
  key: string;
  summary: string;
  status: string | null;
  category: StatusCategory | null;
}
export interface RelatedGroup {
  key: string;
  items: RelatedItem[];
  /** The graph holds more rows than `first`. */
  more: boolean;
  /** Teamwork Graph reported an error for this group, or sent nothing for it: an empty list here is not «no work items». */
  incomplete: boolean;
  /** The only errors for this group were «not supported» ones (config notSupported): not a warning, only in the log. */
  unsupported: boolean;
  /** Set when the rows came from the project's list: how many work items it was asked for, and the sub-tasks not among them. */
  fromProject?: { first: number; notRead: string[] };
}
export type RelatedState =
  | { state: 'ok'; issueKey: string | null; groups: RelatedGroup[] }
  | { state: 'unavailable'; issueKey: string | null; error: string };

const MAX_FIRST = 25;
const MAX_ATTEMPTS = 4;
const MAX_RETRY_DELAY_MS = 3000;
const MAX_ERROR = 200;
const MAX_LOGGED_ERRORS = 5;
const MAX_PATTERN = 80;
const GROUP_KEY = /^[a-z][A-Za-z]{0,30}$/;
const OPERATION = /^[A-Za-z_][A-Za-z0-9_]{0,60}$/;
const ISSUE_KEY = /^[A-Z][A-Z0-9_]{0,30}-\d{1,12}$/;
const CATEGORIES: readonly string[] = ['new', 'indeterminate', 'done'];

/** Checks the config once; a bad value is a build mistake, so it throws. */
export function relatedConfig(raw: unknown): RelatedConfig {
  const r = (raw ?? {}) as Partial<RelatedConfig>;
  const bad = (what: string): never => {
    throw new Error(`config/rules.json graph.related: ${what}`);
  };
  if (typeof r.operation !== 'string' || !OPERATION.test(r.operation)) bad('operation must be a GraphQL name');
  if (!Number.isInteger(r.first) || r.first! < 1 || r.first! > MAX_FIRST) bad(`first must be 1–${MAX_FIRST}`);
  if (!Array.isArray(r.groups) || r.groups.length === 0) bad('groups must list at least one group');
  const seen = new Set<string>();
  for (const g of r.groups!) {
    if (!g || typeof g.key !== 'string' || !GROUP_KEY.test(g.key) || seen.has(g.key)) bad(`group key ${JSON.stringify(g?.key)} must be a unique lower-camel word`);
    seen.add(g.key);
    if (!Array.isArray(g.kinds) || g.kinds.length === 0 || g.kinds.some((k) => !(HIERARCHY_KINDS as readonly string[]).includes(k))) bad(`group ${g.key}: kinds must be from ${HIERARCHY_KINDS.join(', ')}`);
  }
  if (!Number.isInteger(r.attempts) || r.attempts! < 1 || r.attempts! > MAX_ATTEMPTS) bad(`attempts must be 1–${MAX_ATTEMPTS}`);
  if (!Number.isInteger(r.retryDelayMs) || r.retryDelayMs! < 0 || r.retryDelayMs! > MAX_RETRY_DELAY_MS) bad(`retryDelayMs must be 0–${MAX_RETRY_DELAY_MS}`);
  const ns = (r.notSupported ?? {}) as Partial<RelatedConfig['notSupported']>;
  const words = (v: unknown, name: string): string[] =>
    Array.isArray(v) && v.every((w) => typeof w === 'string' && w.trim().length > 0 && w.length <= MAX_PATTERN) ? [...v] : bad(`notSupported.${name} must list words of 1–${MAX_PATTERN} characters`);
  const notSupported = { codes: words(ns.codes, 'codes'), messages: words(ns.messages, 'messages') };
  return { operation: r.operation!, first: r.first!, groups: r.groups!.map((g) => ({ key: g.key, kinds: [...g.kinds] })), attempts: r.attempts!, retryDelayMs: r.retryDelayMs!, notSupported, project: projectConfig(r.project, r.groups!, MAX_FIRST, OPERATION, bad) };
}

/** Jira work item ARI (the curated queries take an ARI, not a key). */
export const workItemAri = (cloudId: string, issueId: string): string => `ari:cloud:jira:${cloudId}:issue/${issueId}`;

/** One request: each group is an alias of `jiraWorkItemHierarchy` with its own kinds. */
export function relatedQuery(config: RelatedConfig): string {
  const fields = config.groups.map(
    (g) =>
      `  ${g.key}: jiraWorkItemHierarchy(id: $id, kinds: [${g.kinds.join(', ')}], first: $first) {\n` +
      `    edges { node { ... on JiraWorkItem { id key summary status { name statusCategory { key } } } } }\n` +
      `    pageInfo { hasNextPage }\n  }`,
  );
  return `query ${config.operation}($id: ID!, $first: Int) {\n${fields.join('\n')}\n}`;
}

export const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
const str = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
export const clip = (s: string): string => (s.length > MAX_ERROR ? `${s.slice(0, MAX_ERROR - 1)}…` : s);

/** Reads one aliased connection; rows without a usable key are dropped, the work item itself and repeats too. */
export function readGroup(raw: unknown, self: string | null): Pick<RelatedGroup, 'items' | 'more'> {
  const conn = rec(raw);
  const items: RelatedItem[] = [];
  const seen = new Set<string>();
  for (const edge of Array.isArray(conn.edges) ? conn.edges : []) {
    const node = rec(rec(edge).node);
    const key = str(node.key, 40);
    if (!key || !ISSUE_KEY.test(key) || key === self || seen.has(key)) continue;
    seen.add(key);
    const status = rec(node.status);
    const category = str(rec(status.statusCategory).key, 20);
    items.push({
      key,
      summary: str(node.summary, 255) ?? '',
      status: str(status.name, 60),
      category: category && CATEGORIES.includes(category) ? (category as StatusCategory) : null,
    });
  }
  return { items, more: rec(conn.pageInfo).hasNextPage === true };
}

export const errorText = (errors: GraphQlReply['errors']): string | null => {
  const first = Array.isArray(errors) ? errors.find((e) => typeof e?.message === 'string') : undefined;
  return first ? clip(String(first.message)) : null;
};

const errorCode = (e: GraphQlError): string | null => {
  const ext = rec(e?.extensions);
  return str(ext.errorType, 80) ?? str(ext.classification, 80) ?? str(ext.code, 80);
};

/** «In evaluation not implemented yet» (J2j, D102; code OperationNotSupported): the platform does not offer this read yet. */
export function isNotSupported(e: GraphQlError, rule: RelatedConfig['notSupported']): boolean {
  const code = errorCode(e);
  const message = typeof e?.message === 'string' ? e.message.toLowerCase() : '';
  return (code !== null && rule.codes.includes(code)) || rule.messages.some((m) => message.includes(m.toLowerCase()));
}

/** An error belongs to the group its path starts with; one without a path belongs to every group that came back empty.
 *  A group with real errors (or no data and no error) is incomplete; one whose only errors are «not supported» is unsupported. */
function groupErrors(key: string, raw: unknown, items: number, errors: GraphQlReply['errors'], rule: RelatedConfig['notSupported']): Pick<RelatedGroup, 'incomplete' | 'unsupported'> {
  const mine = (Array.isArray(errors) ? errors : []).filter((e) => (Array.isArray(e?.path) && e.path.length > 0 ? e.path[0] === key : items === 0));
  const real = mine.filter((e) => !isNotSupported(e, rule));
  // Only «not supported» for this group: the read is not offered, even when no data came for it at all (N1j: on 19 Dec the
  // whole production reply was data null + «not implemented» per group, which used to surface as the raw platform error).
  const unsupported = mine.length > 0 && real.length === 0;
  const incomplete = real.length > 0 || (!unsupported && (!raw || typeof raw !== 'object'));
  return { incomplete, unsupported };
}

/** Resolver `shipment.related`. Never throws on a Teamwork Graph failure: the panel shows it and carries on. */
export async function relatedWork(_payload: unknown, caller: Caller, related: RelatedDeps | undefined): Promise<RelatedState> {
  const issueKey = caller.issueKey;
  const off = (error: string): RelatedState => ({ state: 'unavailable', issueKey, error });
  if (!caller.issueId) return off('no work item in the context');
  if (!caller.cloudId) return off('no site in the context');
  if (!related) return off('Teamwork Graph is not available here');
  const { config, request, family } = related;
  // One request for `groups` (a subset of the config, in config order). Unavailable = nothing at all could be read.
  const ask = async (groups: RelatedConfig['groups']): Promise<RelatedState> => {
    const asked = { ...config, groups };
    let reply: GraphQlReply;
    try {
      reply = await request(relatedQuery(asked), { id: workItemAri(caller.cloudId!, caller.issueId!), first: config.first }, config.operation);
    } catch (err) {
      return off(clip(err instanceof Error ? err.message : String(err)));
    }
    const data = rec(reply?.data);
    const read = groups.map((g): RelatedGroup => {
      const got = readGroup(data[g.key], issueKey);
      return { key: g.key, ...got, ...groupErrors(g.key, data[g.key], got.items.length, reply?.errors, config.notSupported) };
    });
    // Nothing readable in any group is a failure, never «no work items around this shipment».
    if (read.every((g) => g.incomplete && g.items.length === 0)) return off(errorText(reply?.errors) ?? 'Teamwork Graph sent no data');
    return { state: 'ok', issueKey, groups: read };
  };
  // Teamwork Graph fails now and then for a whole reply or for one group (J2i, J2j: «retry after a short delay»). Ask again,
  // up to `attempts` in all, for the groups that are still incomplete only; a group read completely is kept, an incomplete one
  // is replaced by a newer answer that has more. A group that is only «not supported» is not asked again (N1) — unless every
  // group came back empty, which is how a whole reply lost to that error looked on 18 Dec (D101: the next try had the rows).
  let state = await ask(config.groups);
  for (let n = 1; n < config.attempts; n++) {
    // With a second read to turn to, an empty «not supported» reply goes straight there instead of being asked again.
    const lost = !family && state.state === 'ok' && state.groups.every((g) => g.items.length === 0) && state.groups.some((g) => g.unsupported);
    const done = new Set(state.state === 'ok' ? state.groups.filter((g) => !g.incomplete && !(lost && g.unsupported)).map((g) => g.key) : []);
    const missing = config.groups.filter((g) => !done.has(g.key));
    if (missing.length === 0) break;
    await new Promise((done) => setTimeout(done, config.retryDelayMs));
    const again = await ask(missing);
    if (state.state !== 'ok') state = again;
    else if (again.state === 'ok') {
      const fresh = new Map(again.groups.map((g) => [g.key, g]));
      const better = (g: RelatedGroup): RelatedGroup => {
        const f = fresh.get(g.key);
        return f && (!f.incomplete || f.items.length > g.items.length) ? f : g;
      };
      state = { ...state, groups: state.groups.map(better) };
    }
  }
  // V11: the hierarchy query is not offered for the sub-tasks, so read them from the project's list.
  if (state.state !== 'ok' || !family || !issueKey) return state;
  const at = state.groups.findIndex((g) => g.key === config.project.group && g.unsupported && g.items.length === 0);
  if (at < 0) return state;
  const instead = await readFromProject({ config, request, family }, caller.cloudId, issueKey);
  return { ...state, groups: state.groups.map((g, i) => (i === at ? instead : g)) };
}

/** Errors of a reply for the log line: where, what and the code. Resource ids and addresses are taken out of the text. */
export function errorDetails(reply: GraphQlReply): { path: string; message: string; code: string | null }[] {
  return (Array.isArray(reply?.errors) ? reply.errors : []).slice(0, MAX_LOGGED_ERRORS).map((e) => {
    return {
      path: Array.isArray(e?.path) ? clip(e.path.join('.')) : '',
      message: clip(String(e?.message ?? '').replace(/ari:[^\s"'`,)\]]+/g, 'ari:…').replace(/[^\s"'<>]+@[^\s"'<>]+/g, '…@…')),
      code: errorCode(e),
    };
  });
}

/** Rows across all groups of a reply, for the log line in src/index.ts. */
export function rowCount(reply: GraphQlReply): number {
  return Object.values(rec(reply?.data)).reduce<number>((n, conn) => n + (Array.isArray(rec(conn).edges) ? (rec(conn).edges as unknown[]).length : 0), 0);
}
