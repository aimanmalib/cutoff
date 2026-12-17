// Jira REST calls behind «Load sample» / «Remove sample», made AS THE USER (their Jira permissions decide; docs/P0.md §7):
// the sample project (scope manage:jira-configuration), its shipment work items, and their removal.
import { adf, type RequestJira } from './jira.js';
import type { SampleJira, SampleProject } from './sample-api.js';

const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

/** Project template measured in P0 §7 (scripts/p0-projek-cut.sh): a business project with Task and Sub-task types. */
const PROJECT_TYPE = { projectTypeKey: 'business', projectTemplateKey: 'com.atlassian.jira-core-project-templates:jira-core-simplified-task-tracking', assigneeType: 'UNASSIGNED' };

interface ProjectJson {
  id?: string | number;
  key?: string;
  name?: string;
}
const project = (json: unknown): SampleProject => {
  const p = json as ProjectJson;
  return { id: String(p.id), key: p.key ?? '', name: p.name ?? '' };
};

/** config/sample.json → readRetry: how long Load sample waits for the work items of a project just restored from the trash. */
export interface ReadRetry {
  attempts: number;
  delayMs: number;
}
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** config/sample.json → panel. */
export interface PanelConfig {
  module: string;
  propertyKey: string;
  flagKey: string;
}
/** The two issue properties Jira keeps for an issue panel a user added (docs/bukti/h1/panel-property.txt). */
export interface PanelProperty {
  key: string;
  flagKey: string;
}
/** Fills {app}, {environment} and {module} of config/sample.json → panel.propertyKey. */
export function panelProperty(config: PanelConfig, appId: string, environmentId: string): PanelProperty {
  const values: Record<string, string> = { app: appId, environment: environmentId, module: config.module };
  return { key: config.propertyKey.replace(/\{(app|environment|module)\}/g, (_, name: string) => values[name]!), flagKey: config.flagKey };
}
/** Clock and the 8-hex id Jira gives an added panel; tests pass fixed ones. */
export interface PanelClock {
  now(): number;
  id(): string;
}
const realClock: PanelClock = { now: () => Date.now(), id: () => globalThis.crypto.randomUUID().slice(0, 8) };

export function sampleJira(request: RequestJira, accountId: () => string | null, retry: ReadRetry, sleep = pause, clock = realClock): SampleJira {
  const property = (id: string, key: string) => `/rest/api/3/issue/${encodeURIComponent(id)}/properties/${encodeURIComponent(key)}`;
  /** Writes the property when Jira answers 404 for it; true when it is there afterwards (already, or written now). */
  const ensure = async (id: string, key: string, value: () => unknown): Promise<boolean> => {
    const now = await request(property(id, key));
    if (now.ok) return true;
    if (now.status !== 404) return false;
    const put = await request(property(id, key), { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(value()) });
    return put.ok;
  };
  return {
    async findProject(key) {
      const res = await request(`/rest/api/3/project/${encodeURIComponent(key)}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`project ${key}: HTTP ${res.status}`);
      return project(await res.json());
    },
    async createProject(key, name) {
      const lead = accountId();
      if (!lead) return 'forbidden';
      const res = await request('/rest/api/3/project', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ key, name, leadAccountId: lead, ...PROJECT_TYPE }) });
      if (res.status === 401 || res.status === 403) return 'forbidden';
      const out = (await res.json()) as { errors?: { projectKey?: string; projectName?: string } };
      if (res.status === 400 && (out.errors?.projectKey || out.errors?.projectName)) return 'taken';
      if (!res.ok) throw new Error(`create project ${key}: HTTP ${res.status}`);
      return { ...project(out), name };
    },
    async restoreProject(key, name) {
      const res = await request(`/rest/api/3/project/search?status=deleted&keys=${encodeURIComponent(key)}`);
      if (!res.ok) return null;
      const found = ((await res.json()) as { values?: ProjectJson[] }).values?.find((p) => p.key === key && p.name === name);
      if (!found) return null;
      const back = await request(`/rest/api/3/project/${encodeURIComponent(key)}/restore`, { method: 'POST', headers: JSON_HEADERS });
      return back.ok ? project(found) : null;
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
    async readIssues(idsOrKeys) {
      const body = JSON.stringify({ issueIdsOrKeys: idsOrKeys, fields: ['summary', 'project'] });
      let res = await request('/rest/api/3/issue/bulkfetch', { method: 'POST', headers: JSON_HEADERS, body });
      // A missing key is not a 404 (it is left out of `issues`); a 404 here is the short gap after a project restore.
      for (let n = 1; res.status === 404 && n < retry.attempts; n++) {
        await sleep(retry.delayMs);
        res = await request('/rest/api/3/issue/bulkfetch', { method: 'POST', headers: JSON_HEADERS, body });
      }
      if (!res.ok) throw new Error(`work items: HTTP ${res.status}`);
      const out = (await res.json()) as { issues?: { id: string; key: string; fields?: { summary?: string; project?: { id?: string } } }[] };
      return (out.issues ?? []).map((i) => ({ id: String(i.id), key: i.key, projectId: String(i.fields?.project?.id ?? ''), summary: i.fields?.summary ?? '' }));
    },
    async deleteIssue(id) {
      const res = await request(`/rest/api/3/issue/${encodeURIComponent(id)}?deleteSubtasks=true`, { method: 'DELETE' });
      return res.ok || res.status === 404;
    },
    async showPanel(ids, panel) {
      // A panel the user already added (or collapsed) is left as it is: only an absent property is written.
      const open = await Promise.all(
        ids.map(async (id) => {
          try {
            if (!(await ensure(id, panel.key, () => [{ added: clock.now(), id: clock.id(), collapsed: false }]))) return false;
            await ensure(id, panel.flagKey, () => ({ createdOn: new Date(clock.now()).toISOString() }));
            return true;
          } catch {
            return false;
          }
        }),
      );
      return open.filter(Boolean).length;
    },
    async deleteProject(key) {
      // enableUndo: the project goes to the Jira trash first, so an admin can restore it.
      const res = await request(`/rest/api/3/project/${encodeURIComponent(key)}?enableUndo=true`, { method: 'DELETE' });
      return res.ok || res.status === 404;
    },
  };
}
