// Jira REST calls made AS THE USER (their permissions decide; the app never writes to work items as itself). isSubtask is
// the one read made as the app: a workflow rule runs without a user session.
// Creates follow-up sub-tasks under the shipment work item with one bulk request (REST v3, ADF descriptions).
import type { TaskText } from './shipment-api.js';

export interface JiraResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}
/** `asUser().requestJira` bound to a path builder (src/index.ts passes @forge/api route). */
export type RequestJira = (path: string, init?: { method?: string; body?: string; headers?: Record<string, string> }) => Promise<JiraResponse>;

/** ADF document: one paragraph per line, «- x» lines grouped into a bullet list. */
export function adf(lines: readonly string[]): unknown {
  const content: unknown[] = [];
  let list: unknown[] | null = null;
  for (const line of lines) {
    const para = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
    if (line.startsWith('- ')) {
      if (!list) content.push({ type: 'bulletList', content: (list = []) });
      list.push({ type: 'listItem', content: [para(line.slice(2))] });
    } else {
      list = null;
      content.push(para(line));
    }
  }
  return { type: 'doc', version: 1, content };
}

export async function createSubtasks(request: RequestJira, issueKey: string, tasks: readonly TaskText[]): Promise<string[]> {
  const issue = await request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=project`);
  if (!issue.ok) throw new Error(`work item ${issueKey}: HTTP ${issue.status}`);
  const projectId = String(((await issue.json()) as { fields?: { project?: { id?: string } } }).fields?.project?.id ?? '');
  const types = await request(`/rest/api/3/issuetype/project?projectId=${encodeURIComponent(projectId)}`);
  if (!types.ok) throw new Error(`work types: HTTP ${types.status}`);
  const subtask = ((await types.json()) as { id: string; subtask?: boolean }[]).find((t) => t.subtask);
  if (!subtask) throw new Error('this project has no sub-task work type');
  const body = {
    issueUpdates: tasks.map((t) => ({
      fields: { project: { id: projectId }, parent: { key: issueKey }, issuetype: { id: subtask.id }, summary: t.summary, description: adf(t.lines) },
    })),
  };
  const res = await request('/rest/api/3/issue/bulk', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Accept: 'application/json' } });
  const out = (await res.json()) as { issues?: { key: string }[]; errors?: unknown[] };
  if (!res.ok && !(out.issues?.length ?? 0)) throw new Error(`sub-tasks: HTTP ${res.status}`);
  return (out.issues ?? []).map((i) => i.key);
}

/** Sub-tasks already under the work item (key + summary), read as the user; follow-ups whose summary is here are not created again (C9s). */
export async function subtasksOf(request: RequestJira, issueKey: string): Promise<{ key: string; summary: string }[]> {
  const res = await request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=subtasks`);
  if (!res.ok) throw new Error(`sub-tasks of ${issueKey}: HTTP ${res.status}`);
  const out = (await res.json()) as { fields?: { subtasks?: { key?: string; fields?: { summary?: string } }[] } };
  return (out.fields?.subtasks ?? []).filter((t) => t.key && typeof t.fields?.summary === 'string').map((t) => ({ key: t.key!, summary: t.fields!.summary! }));
}

/** The project a work item is in and the keys of its sub-tasks, read as the user («Related work», src/graph/project-read.ts). */
export async function familyOf(request: RequestJira, issueKey: string): Promise<{ projectId: string; subtasks: string[] }> {
  const res = await request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=project,subtasks`);
  if (!res.ok) throw new Error(`work item ${issueKey}: HTTP ${res.status}`);
  const { fields } = (await res.json()) as { fields?: { project?: { id?: string }; subtasks?: { key?: string }[] } };
  if (!fields?.project?.id) throw new Error(`work item ${issueKey}: no project`);
  return { projectId: String(fields.project.id), subtasks: (fields.subtasks ?? []).flatMap((t) => (t.key ? [t.key] : [])) };
}

/** Display names for account ids (GET /rest/api/3/user/bulk, scope read:jira-user), as the signed-in user may see them. */
export async function displayNames(request: RequestJira, accountIds: readonly string[]): Promise<Record<string, string>> {
  if (accountIds.length === 0) return {};
  const query = accountIds.map((id) => `accountId=${encodeURIComponent(id)}`).join('&');
  const res = await request(`/rest/api/3/user/bulk?${query}&maxResults=${accountIds.length}`);
  if (!res.ok) throw new Error(`users: HTTP ${res.status}`);
  const out = (await res.json()) as { values?: { accountId?: string; displayName?: string }[] };
  return Object.fromEntries((out.values ?? []).filter((u) => u.accountId && u.displayName).map((u) => [u.accountId!, u.displayName!]));
}

/** Is the work item a sub-task? An unreadable work item counts as «no». */
export async function isSubtask(request: RequestJira, issueId: string): Promise<boolean> {
  const res = await request(`/rest/api/3/issue/${encodeURIComponent(issueId)}?fields=issuetype`);
  if (!res.ok) return false;
  return ((await res.json()) as { fields?: { issuetype?: { subtask?: boolean } } }).fields?.issuetype?.subtask === true;
}
