// Jira REST calls behind «Load sample» / «Remove sample», made AS THE USER (their Jira permissions decide; docs/P0.md §7):
// the sample project (scope manage:jira-configuration), its shipment work items, and their removal.
import { adf, type RequestJira } from './jira.js';
import type { SampleJira } from './sample-api.js';

const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

/** Project template measured in P0 §7 (scripts/p0-projek-cut.sh): a business project with Task and Sub-task types. */
const PROJECT_TYPE = { projectTypeKey: 'business', projectTemplateKey: 'com.atlassian.jira-core-project-templates:jira-core-simplified-task-tracking', assigneeType: 'UNASSIGNED' };

export function sampleJira(request: RequestJira, accountId: () => string | null): SampleJira {
  return {
    async findProject(key) {
      const res = await request(`/rest/api/3/project/${encodeURIComponent(key)}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`project ${key}: HTTP ${res.status}`);
      const p = (await res.json()) as { id: string; key: string };
      return { id: String(p.id), key: p.key };
    },
    async createProject(key, name) {
      const lead = accountId();
      if (!lead) return 'forbidden';
      const res = await request('/rest/api/3/project', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ key, name, leadAccountId: lead, ...PROJECT_TYPE }) });
      if (res.status === 401 || res.status === 403) return 'forbidden';
      if (!res.ok) throw new Error(`create project ${key}: HTTP ${res.status}`);
      const p = (await res.json()) as { id: number | string; key: string };
      return { id: String(p.id), key: p.key };
    },
    async projects() {
      const res = await request('/rest/api/3/project/search?action=create&maxResults=50&orderBy=name');
      if (!res.ok) throw new Error(`projects: HTTP ${res.status}`);
      const out = (await res.json()) as { values?: { key: string; name: string }[] };
      return (out.values ?? []).map((p) => ({ key: p.key, name: p.name }));
    },
    async createIssues(projectId, items) {
      const types = await request(`/rest/api/3/issuetype/project?projectId=${encodeURIComponent(projectId)}`);
      if (!types.ok) throw new Error(`work types: HTTP ${types.status}`);
      const list = (await types.json()) as { id: string; name?: string; subtask?: boolean; hierarchyLevel?: number }[];
      const standard = list.filter((t) => !t.subtask && (t.hierarchyLevel ?? 0) === 0);
      const type = standard.find((t) => t.name === 'Task') ?? standard[0];
      if (!type) throw new Error('this project has no standard work type');
      const body = { issueUpdates: items.map((t) => ({ fields: { project: { id: projectId }, issuetype: { id: type.id }, summary: t.summary, description: adf(t.lines) } })) };
      const res = await request('/rest/api/3/issue/bulk', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) });
      const out = (await res.json()) as { issues?: { id: string; key: string }[] };
      if (!res.ok && !(out.issues?.length ?? 0)) throw new Error(`work items: HTTP ${res.status}`);
      return (out.issues ?? []).map((i) => ({ id: String(i.id), key: i.key }));
    },
    async deleteIssue(id) {
      const res = await request(`/rest/api/3/issue/${encodeURIComponent(id)}?deleteSubtasks=true`, { method: 'DELETE' });
      return res.ok || res.status === 404;
    },
    async deleteProject(key) {
      // enableUndo: the project goes to the Jira trash first, so an admin can restore it.
      const res = await request(`/rest/api/3/project/${encodeURIComponent(key)}?enableUndo=true`, { method: 'DELETE' });
      return res.ok || res.status === 404;
    },
  };
}
