// Stand-in for the Teamwork Graph API in the preview server (src/preview/server.ts): it knows only the sub-tasks the
// preview created with «Create follow-up tasks», and answers each aliased `jiraWorkItemHierarchy` group of
// src/graph/related.ts the way the real curated query shapes its reply (edges → node, pageInfo). CHILD groups list those
// sub-tasks as «To Do»; other kinds have nothing in the preview.
import type { RelatedConfig, TwgRequest } from '../graph/related.js';

export interface FakeTwg {
  request: TwgRequest;
  /** Records sub-tasks created under a work item id. */
  created: (issueId: string, tasks: { key: string; summary: string }[]) => void;
}

export function fakeTwg(config: RelatedConfig): FakeTwg {
  const children = new Map<string, { key: string; summary: string }[]>();
  return {
    created: (issueId, tasks) => children.set(issueId, [...(children.get(issueId) ?? []), ...tasks]),
    request: async (_query, variables) => {
      const issueId = String(variables.id ?? '').split('/').pop() ?? '';
      const first = Number(variables.first);
      const data: Record<string, unknown> = {};
      for (const g of config.groups) {
        const rows = g.kinds.includes('CHILD') ? (children.get(issueId) ?? []) : [];
        data[g.key] = {
          edges: rows.slice(0, first).map((t) => ({
            node: { id: `ari:cloud:jira:preview:issue/${t.key}`, key: t.key, summary: t.summary, status: { name: 'To Do', statusCategory: { key: 'new' } } },
          })),
          pageInfo: { hasNextPage: rows.length > first },
        };
      }
      return { data };
    },
  };
}
