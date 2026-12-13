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
for (const e of result.errors ?? []) if (e.level === 'error') fail.push(`schema: ${e.message} (line ${e.line})`);

const manifest = YAML.parse(await readFile(path.join(root, 'manifest.yml'), 'utf8'));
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
