// Jira reads for the Rovo answers, AS THE USER: a work item the user may not see is neither listed nor explained.
import type { RequestJira } from '../jira.js';
import type { IssueRef, RovoJira } from './answers.js';

interface IssueJson {
  id?: string;
  key?: string;
  fields?: { summary?: string };
}
const ref = (i: IssueJson): IssueRef | null => (i.id && i.key ? { id: String(i.id), key: i.key, summary: i.fields?.summary ?? '' } : null);
const PAGE = 100;

export function rovoJira(request: RequestJira): RovoJira {
  return {
    async issuesById(ids) {
      const numeric = [...new Set(ids)].filter((id) => /^\d+$/.test(id));
      const out: IssueRef[] = [];
      for (let i = 0; i < numeric.length; i += PAGE) {
        const body = { jql: `id in (${numeric.slice(i, i + PAGE).join(',')})`, fields: ['summary'], maxResults: PAGE };
        const res = await request('/rest/api/3/search/jql', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Accept: 'application/json' } });
        if (!res.ok) throw new Error(`search: HTTP ${res.status}`);
        for (const issue of ((await res.json()) as { issues?: IssueJson[] }).issues ?? []) {
          const r = ref(issue);
          if (r) out.push(r);
        }
      }
      return out;
    },
    async issueByKey(key) {
      const res = await request(`/rest/api/3/issue/${encodeURIComponent(key)}?fields=summary`);
      if (res.status === 404 || res.status === 403) return null;
      if (!res.ok) throw new Error(`work item ${key}: HTTP ${res.status}`);
      return ref((await res.json()) as IssueJson);
    },
  };
}
