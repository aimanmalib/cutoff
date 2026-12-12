// P0 §6 (docs/P0.md): does `forge lint` accept the Rovo + Teamwork Graph modules PRD §5.6 plans, with and without app.rovo?
// Writes manifest variants into a temporary copy of the built app and runs `forge lint` there; the real manifest is untouched.
//   node scripts/bina.mjs && node scripts/p0-lint-rovo-graph.mjs     (Forge credentials loaded in the shell)
import { cp, mkdtemp, readFile, rm, writeFile, symlink } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = YAML.parse(await readFile(path.join(root, 'manifest.yml'), 'utf8'));

const actionInput = { title: 'Verdict', type: 'string', required: false, description: 'Evidence complete, Needs review or Blocked' };
function withPlannedModules(m, rovoMeta) {
  const out = structuredClone(m);
  out.modules['rovo:agent'] = [{
    key: 'cutoff-agent',
    name: 'Cutoff',
    description: 'Explains shipment verdicts from the plot files linked to Jira work items.',
    prompt: 'You explain Cutoff verdicts. Use the actions; never invent plot data.',
    conversationStarters: ['Which shipments are blocked and why?'],
    actions: ['list-shipments-by-verdict'],
  }];
  out.modules.action = [{
    key: 'list-shipments-by-verdict', name: 'List shipments by verdict', function: 'resolver', actionVerb: 'GET',
    description: 'List work items linked to plot sets, filtered by verdict.', inputs: { verdict: actionInput },
  }];
  out.modules['graph:connector'] = [{
    key: 'cutoff-evidence', name: 'Cutoff',
    capabilities: { replicatesPermissions: false, syncFidelity: 'mirror', supportsIncrementalSync: true },
    icons: { light: 'resource:hello;icon.svg', dark: 'resource:hello;icon.svg' },
    objectTypes: ['atlassian:document'],
    // Schema requires datasource.onConnectionChange; formConfiguration is optional, so no outside settings are asked for.
    datasource: { onConnectionChange: { function: 'resolver' } },
  }];
  out.permissions = { ...out.permissions, scopes: [...(out.permissions.scopes ?? []), 'write:object:jira', 'read:object:jira', 'delete:object:jira'] };
  if (rovoMeta) out.app = { ...out.app, rovo: { tag: 'cutoff', description: 'Checks EUDR plot files behind Jira shipments', keywords: ['eudr', 'geojson', 'plots'] } };
  return out;
}

const variants = { 'planned-modules': withPlannedModules(base, false), 'planned-modules+app.rovo': withPlannedModules(base, true) };
let worst = 0;
for (const [name, manifest] of Object.entries(variants)) {
  const dir = await mkdtemp(path.join(tmpdir(), 'cutoff-lint-'));
  try {
    for (const p of ['dist', 'static', 'package.json']) await cp(path.join(root, p), path.join(dir, p), { recursive: true });
    await symlink(path.join(root, 'node_modules'), path.join(dir, 'node_modules'));
    await writeFile(path.join(dir, 'manifest.yml'), YAML.stringify(manifest));
    const r = spawnSync(path.join(root, 'node_modules/.bin/forge'), ['lint'], { cwd: dir, encoding: 'utf8' });
    const text = `${r.stdout}${r.stderr}`.trim().split('\n').filter((l) => l.trim()).slice(-12).join('\n');
    // Approvals (major version upgrade for new scopes/modules) are acknowledged at deploy time; only errors fail the probe.
    const ok = /No issues found|\(0 errors/.test(text);
    console.log(`## ${name} — forge lint exit ${r.status} → ${ok ? 'accepted (no errors)' : 'REJECTED'}\n${text}\n`);
    if (!ok) worst = 1;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
process.exit(worst);
