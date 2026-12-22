// The second Teamwork Graph read behind «Related work» (V11, D150). Since 19 December 2026 the platform answers the hierarchy
// query with «not implemented»; the curated query `jiraSpaceWorkItems` (work items of a project, most recently updated first)
// is answered (docs/bukti/w3/bacaan.txt). It carries no parent, so Jira says WHICH work items are sub-tasks and the graph gives
// their summary and status. The list stops at `first`: a sub-task further down is named as not read, never left out silently.
import { errorText, isNotSupported, readGroup, rec, type GraphQlReply, type RelatedConfig, type RelatedGroup, type TwgRequest } from './related.js';

/** config/rules.json → graph.related.project. */
export interface ProjectReadConfig {
  operation: string;
  /** Work items asked for, most recently updated first; the curated queries refuse more than 25. */
  first: number;
  /** The group of graph.related.groups these rows stand in for. */
  group: string;
}
export interface Family {
  projectId: string;
  subtasks: string[];
}

export function projectConfig(raw: unknown, groups: readonly { key: string }[], maxFirst: number, name: RegExp, bad: (what: string) => never): ProjectReadConfig {
  const p = (raw ?? {}) as Partial<ProjectReadConfig>;
  if (typeof p.operation !== 'string' || !name.test(p.operation)) bad('project.operation must be a GraphQL name');
  if (!Number.isInteger(p.first) || p.first! < 1 || p.first! > maxFirst) bad(`project.first must be 1–${maxFirst}`);
  if (!groups.some((g) => g.key === p.group)) bad('project.group must be one of the groups');
  return { operation: p.operation!, first: p.first!, group: p.group! };
}

export const projectAri = (cloudId: string, projectId: string): string => `ari:cloud:jira:${cloudId}:project/${projectId}`;

export const projectQuery = (config: ProjectReadConfig): string =>
  `query ${config.operation}($id: ID!, $first: Int) {\n` +
  `  items: jiraSpaceWorkItems(spaceAri: $id, first: $first) {\n` +
  `    edges { node { ... on JiraWorkItem { id key summary status { name statusCategory { key } } } } }\n` +
  `    pageInfo { hasNextPage }\n  }\n}`;

/** The sub-tasks of `issueKey` out of the project's list. A failure is an incomplete group; «not supported» stays not offered. */
export async function readFromProject(
  { config, request, family }: { config: RelatedConfig; request: TwgRequest; family: (issueKey: string) => Promise<Family> },
  cloudId: string,
  issueKey: string,
): Promise<RelatedGroup> {
  const { operation, first, group } = config.project;
  const empty = { key: group, items: [], more: false, incomplete: false, unsupported: false };
  let home: Family;
  try {
    home = await family(issueKey);
  } catch {
    return { ...empty, incomplete: true };
  }
  if (home.subtasks.length === 0) return empty;
  for (let n = 1; ; n++) {
    let reply: GraphQlReply;
    try {
      reply = await request(projectQuery(config.project), { id: projectAri(cloudId, home.projectId), first }, operation);
    } catch (err) {
      reply = { errors: [{ message: String(err) }] };
    }
    const raw = rec(reply?.data).items;
    if (errorText(reply?.errors) === null && Array.isArray(rec(raw).edges)) {
      const items = readGroup(raw, issueKey).items.filter((i) => home.subtasks.includes(i.key));
      const read = new Set(items.map((i) => i.key));
      return { ...empty, items, fromProject: { first, notRead: home.subtasks.filter((k) => !read.has(k)) } };
    }
    const errors = Array.isArray(reply?.errors) ? reply.errors : [];
    if (errors.length > 0 && errors.every((e) => isNotSupported(e, config.notSupported))) return { ...empty, unsupported: true };
    if (n >= config.attempts) return { ...empty, incomplete: true };
    await new Promise((done) => setTimeout(done, config.retryDelayMs));
  }
}
