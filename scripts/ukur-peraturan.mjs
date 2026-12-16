// Runs the two workflow rules (manifest jira:workflowValidator) on a REAL Jira transition: adds both to a project's
// workflow, asks Jira to make the transition, prints what Jira answered, and puts the workflow back as it was.
//   set -a; . ~/ops/codegeist/atlassian.env; set +a
//   node scripts/ukur-peraturan.mjs <site>.atlassian.net                    own temporary project, deleted for good at the end
//   node scripts/ukur-peraturan.mjs <site>.atlassian.net CUT CUT-1=complete CUT-3=review CUT-4=blocked
//                                                                           a loaded sample: the decisions JUDGES.md lists
//   node scripts/ukur-peraturan.mjs <site>.atlassian.net CUT --hold=cutoff-not-blocked     leave one rule on every transition to «Done»
//   node scripts/ukur-peraturan.mjs <site>.atlassian.net CUT --release                     take every Cutoff rule off again (video/SHOTS.md);
//                                                                           always before the app is uninstalled, or Jira keeps holding them
// One rule at a time sits on the transition to «Done», so each answer comes from one rule. Work items that moved are moved back.
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const json = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const { gates } = json('config/rules.json').workflow;
const TEMP = { key: 'CUTRULE', name: 'Cutoff rule check (temporary)' };
const args = process.argv.slice(2);
const [site, given, ...pairs] = args.filter((a) => !a.startsWith('--'));
const hold = args.find((a) => a.startsWith('--hold='))?.slice('--hold='.length);
const release = args.includes('--release');
if ((hold || release) && !given) throw new Error('--hold and --release need a project key');
if (hold && !gates[hold]) throw new Error(`no rule ${hold}; config/rules.json has ${Object.keys(gates).join(', ')}`);
const { ATLASSIAN_EMAIL: email, ATLASSIAN_API_TOKEN: token } = process.env;
if (!site || !email || !token) throw new Error('usage: ukur-peraturan <site>.atlassian.net [PROJECT KEY=decision …], with atlassian.env loaded');
const auth = `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;
async function call(method, path, body, ok = [200, 201, 204]) {
  const res = await fetch(`https://${site}/rest/api/3${path}`, { method, headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: auth }, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!ok.includes(res.status)) throw new Error(`${method} ${path} → ${res.status} ${text.slice(0, 600)}`);
  return { status: res.status, data: text ? JSON.parse(text) : null };
}
const get = async (path) => (await call('GET', path)).data;

let temp = null;
if (!given) {
  const { accountId } = await get('/myself');
  temp = (
    await call('POST', '/project', {
      ...TEMP,
      leadAccountId: accountId,
      projectTypeKey: 'business',
      projectTemplateKey: 'com.atlassian.jira-core-project-templates:jira-core-simplified-task-tracking',
      assigneeType: 'UNASSIGNED',
    })
  ).data;
}
const project = await get(`/project/${given ?? TEMP.key}`);
const schemeOf = async () => (await get(`/workflowscheme/project?projectId=${project.id}`)).values[0].workflowScheme;
const scheme = await schemeOf();
const taskType = project.issueTypes.find((t) => !t.subtask);

const readWorkflow = async () => (await call('POST', '/workflows', { projectAndIssueTypes: [{ projectId: project.id, issueTypeId: taskType.id }] })).data;
const original = (await readWorkflow()).workflows[0];
const statuses = (await readWorkflow()).statuses;
const done = statuses.find((s) => s.statusCategory === 'DONE').statusReference;
const toDone = original.transitions.filter((t) => t.toStatusReference === done && t.type !== 'INITIAL');
const guarded = toDone[0];
console.log(`${site} ${project.key}: workflow «${original.name}», transition «${guarded.name}» (${guarded.type})`);

/** Writes the transitions that `change` returns new validators for; the others stay as Jira has them now. */
async function updateValidators(change) {
  const now = (await readWorkflow()).workflows[0];
  const transitions = now.transitions.map((t) => ({ ...t, validators: change(t) ?? t.validators }));
  await call('POST', '/workflows/update', {
    statuses: statuses.map(({ id, name, statusCategory, statusReference, description }) => ({ id, name, statusCategory, statusReference, description })),
    workflows: [{ id: now.id, version: now.version, description: now.description, statuses: now.statuses, transitions, startPointLayout: now.startPointLayout }],
  });
}

const setValidators = (validators) => updateValidators((t) => (t.id === guarded.id ? validators : undefined));

const capabilities = await get(`/workflows/capabilities?projectId=${project.id}&issueTypeId=${taskType.id}`);
const ruleOf = (gate) => {
  const r = capabilities.forgeRules.find((x) => x.id.endsWith(`/static/${gate}`));
  if (!r) throw new Error(`Jira does not offer the rule ${gate}`);
  return { ruleKey: r.ruleKey, parameters: { key: r.id, config: '{}', id: randomUUID(), disabled: 'false' } };
};

// Both Forge environments end in the same module key, so a rule left by a development install is taken off too.
const isOurs = (v) => Object.keys(gates).some((gate) => v.parameters?.key?.endsWith(`/static/${gate}`));
if (hold || release) {
  const others = (t) => (t.validators ?? []).filter((v) => !isOurs(v));
  await updateValidators((t) => (toDone.some((d) => d.id === t.id) ? [...others(t), ...(hold ? [ruleOf(hold)] : [])] : undefined));
  const now = (await readWorkflow()).workflows[0].transitions.filter((t) => toDone.some((d) => d.id === t.id));
  for (const t of now) console.log(`«${t.name}» (${t.type}): ${(t.validators ?? []).filter(isOurs).map((v) => v.parameters.key.split('/').pop()).join(', ') || 'no Cutoff rule'}`);
  process.exit(now.every((t) => (t.validators ?? []).filter(isOurs).length === (hold ? 1 : 0)) ? 0 : 1);
}

async function move(key, name) {
  const { transitions } = await get(`/issue/${key}/transitions`);
  const t = transitions.find((x) => x.name === name || x.to.name === name);
  return call('POST', `/issue/${key}/transitions`, { transition: { id: t.id } }, [204, 400]);
}

let failed = 0;
try {
  let cases = pairs.map((p) => ({ key: p.split('=')[0], is: p.split('=')[1] }));
  if (temp) {
    const create = async (fields) => (await call('POST', '/issue', { fields: { project: { id: project.id }, ...fields } })).data.key;
    const parent = await create({ issuetype: { id: taskType.id }, summary: 'Work item without a plot set' });
    const child = await create({ issuetype: { id: project.issueTypes.find((t) => t.subtask).id }, parent: { key: parent }, summary: 'Follow-up sub-task' });
    cases = [{ key: child, is: 'subtask' }, { key: parent, is: 'unlinked' }];
  }
  for (const [gate, { allow, unlinked }] of Object.entries(gates)) {
    await setValidators([...(guarded.validators ?? []), ruleOf(gate)]);
    for (const c of cases) {
      const expected = c.is === 'subtask' || (c.is === 'unlinked' ? unlinked === 'pass' : allow.includes(c.is));
      const before = (await get(`/issue/${c.key}?fields=status`)).fields.status.name;
      const started = Date.now();
      const r = await move(c.key, guarded.name);
      const ms = Date.now() - started;
      const passed = r.status === 204;
      if (passed) await move(c.key, before);
      if (passed !== expected) failed += 1;
      console.log(`${passed === expected ? 'ok  ' : 'FAIL'} ${gate} · ${c.key} (${c.is}) → HTTP ${r.status} in ${ms} ms${passed ? '' : `: ${JSON.stringify([r.data.errorMessages, r.data.errors])}`}`);
    }
  }
} finally {
  await setValidators(guarded.validators ?? []);
  console.log('workflow put back:', JSON.stringify((await readWorkflow()).workflows[0].transitions.find((t) => t.id === guarded.id).validators ?? []) === JSON.stringify(guarded.validators ?? []));
  if (temp) {
    await call('DELETE', `/project/${project.key}?enableUndo=false`);
    await call('DELETE', `/workflowscheme/${scheme.id}`);
    await call('DELETE', `/workflow/${original.id}`);
    console.log('temporary project, scheme and workflow deleted');
  }
}
process.exitCode = failed ? 1 : 0;
