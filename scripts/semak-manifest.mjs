// Offline manifest check for CI (no Atlassian credentials there; `forge lint` needs a login once app.id is set):
//   1. the official schema validator (@forge/manifest, same major as the CLI),
//   2. every function handler exists as an exported function in the bundled dist/,
//   3. every resource path was built,
//   4. egress lists only the hosts allowed in config/egress.json (PRD §4.4).
// Run `node scripts/bina.mjs` first.
import { validate } from '@forge/manifest';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { resourceFiles } from './fail-sumber.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fail = [];

const result = await validate(false, path.join(root, 'manifest.yml'));
// app.rovo (required with rovo:mcp, D58) is missing from the published offline schema (@forge/manifest 13.10.0 and 13.11.0)
// while the online `forge lint` and `forge deploy` accept it; only that one message is skipped, and the block is checked
// below against the limits the online lint enforced (docs/bukti/r3/forge-lint.txt).
const APP_ROVO_OFFLINE_GAP = "app should NOT have additional property 'rovo'";
for (const e of result.errors ?? []) {
  if (e.level === 'error' && e.message !== APP_ROVO_OFFLINE_GAP) fail.push(`schema: ${e.message} (line ${e.line})`);
}

const manifest = YAML.parse(await readFile(path.join(root, 'manifest.yml'), 'utf8'));
if (manifest.app?.rovo !== undefined) {
  const { tag, description, keywords, ...rest } = manifest.app.rovo ?? {};
  if (typeof tag !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(tag)) fail.push('app.rovo.tag: lowercase words joined by hyphens');
  if (typeof description !== 'string' || !description || description.length > 100) fail.push('app.rovo.description: 1-100 characters');
  if (!Array.isArray(keywords) || !keywords.length || keywords.some((k) => typeof k !== 'string' || !k)) fail.push('app.rovo.keywords: non-empty list of words');
  for (const k of Object.keys(rest)) fail.push(`app.rovo: unknown property ${k}`);
}
const distDir = path.join(root, manifest.app?.package?.path ?? 'dist');
const require = createRequire(import.meta.url);
for (const fn of manifest.modules?.function ?? []) {
  const [file, exportName] = String(fn.handler).split('.');
  try {
    const mod = require(path.join(distDir, `${file}.cjs`));
    if (typeof mod[exportName] !== 'function') fail.push(`function ${fn.key}: ${file}.cjs has no exported function ${exportName}`);
  } catch (err) {
    fail.push(`function ${fn.key}: cannot load ${file}.cjs (${err.message})`);
  }
}
const manifestText = await readFile(path.join(root, 'manifest.yml'), 'utf8');
for (const res of manifest.resources ?? []) {
  for (const file of resourceFiles(manifestText, res.key)) {
    try {
      await stat(path.join(root, res.path, file));
    } catch {
      fail.push(`resource ${res.key}: ${res.path}/${file} ${file === 'index.html' ? 'not built' : 'missing'}`);
    }
  }
}
const allowed = new Set(JSON.parse(await readFile(path.join(root, 'config/egress.json'), 'utf8')).hosts);
const ext = manifest.permissions?.external ?? {};
for (const [kind, list] of Object.entries(ext)) {
  const entries = Array.isArray(list) ? list : Object.values(list).flat();
  for (const entry of entries) {
    const address = typeof entry === 'string' ? entry : entry.address;
    if (!allowed.has(address)) fail.push(`egress ${kind}: ${address} is not in config/egress.json`);
  }
}

if (fail.length) {
  console.error(fail.map((f) => `✗ ${f}`).join('\n'));
  process.exit(1);
}
console.log('manifest ok');
