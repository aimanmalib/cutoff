// Stand-in Jira for the sample (preview server and tests), with the behaviour measured on a real site (docs/P0.md §7):
// the creator of a project may NOT delete its work items, a deleted project waits in the trash and keeps its key and
// name, and restoring it brings the same work items back.
import type { SampleJira } from '../sample-api.js';

export interface FakeJiraOptions {
  /** A user who may not create projects. */
  forbidden?: boolean;
  /** Projects there from the start, by key (default: OPS, where the user may delete work items). */
  projects?: Record<string, string>;
  /** The user may not delete projects either (not a Jira admin). */
  keepProjects?: boolean;
  /** Work item creation stops after this many items. */
  createAtMost?: number;
}
interface FakeProject {
  id: string;
  key: string;
  name: string;
  trashed: boolean;
  mayDelete: boolean;
}
interface FakeIssue {
  id: string;
  key: string;
  projectId: string;
  summary: string;
  /** Issue properties by key (the Cutoff panel, PELAN H1f). */
  properties: Map<string, unknown>;
}

export function fakeJira(base: FakeJiraOptions = {}) {
  const projects = new Map<string, FakeProject>();
  const issues = new Map<string, FakeIssue>();
  const add = (key: string, name: string, mayDelete: boolean) => {
    const p = { id: String(10300 + projects.size), key, name, trashed: false, mayDelete };
    projects.set(key, p);
    return p;
  };
  for (const [key, name] of Object.entries(base.projects ?? { OPS: 'Operations' })) add(key, name, true);
  const live = (key: string) => [...projects.values()].find((p) => p.key === key && !p.trashed) ?? null;
  const byId = (id: string) => [...projects.values()].find((p) => p.id === id);
  let next = 10100;
  const as = (more: FakeJiraOptions = {}): SampleJira => {
    const o = { ...base, ...more };
    return {
      findProject: async (key) => live(key),
      createProject: async (key, name) => {
        if (o.forbidden) return 'forbidden';
        if ([...projects.values()].some((p) => p.key === key || p.name === name)) return 'taken';
        return add(key, name, false);
      },
      restoreProject: async (key, name) => {
        const p = projects.get(key);
        if (!p?.trashed || p.name !== name) return null;
        p.trashed = false;
        return p;
      },
      projects: async () => [...projects.values()].filter((p) => !p.trashed).map(({ key, name }) => ({ key, name })),
      createIssues: async (projectId, items) =>
        items.slice(0, o.createAtMost).map((i) => {
          const id = String(++next);
          const n = [...issues.values()].filter((x) => x.projectId === projectId).length + 1;
          const issue = { id, key: `${byId(projectId)!.key}-${n}`, projectId, summary: i.summary, properties: new Map<string, unknown>() };
          issues.set(id, issue);
          return { id, key: issue.key };
        }),
      readIssues: async (wanted) => [...issues.values()].filter((i) => (wanted.includes(i.id) || wanted.includes(i.key)) && !byId(i.projectId)!.trashed),
      deleteIssue: async (id) => {
        const issue = issues.get(id);
        if (!issue || byId(issue.projectId)!.trashed) return true;
        if (!byId(issue.projectId)!.mayDelete) return false;
        return issues.delete(id);
      },
      showPanel: async (ids, panel) => {
        let open = 0;
        for (const id of ids) {
          const props = issues.get(id)?.properties;
          if (!props) continue;
          if (!props.has(panel.key)) props.set(panel.key, [{ added: 0, id: 'fake0000', collapsed: false }]);
          if (!props.has(panel.flagKey)) props.set(panel.flagKey, { createdOn: new Date(0).toISOString() });
          open++;
        }
        return open;
      },
      deleteProject: async (key) => {
        const p = live(key);
        if (!p) return true;
        if (o.keepProjects) return false;
        return (p.trashed = true);
      },
    };
  };
  return { as, projects, issues };
}
