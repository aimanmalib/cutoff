#!/usr/bin/env node
// node-forge.mjs — which node may run the Forge CLI of a folder. @forge/cli refuses a node outside its own
// `engines.node`, so the range is read from the CLI installed there: the running node when it fits, otherwise the
// highest one under ~/.nvm/versions/node that does. Nothing is installed and no nvm default is changed.
//   PATH="$(node scripts/node-forge.mjs [folder]):$PATH" npx forge …     (rc 1 + the range needed when none fits)
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const parts = (v) => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v);
  return m ? m.slice(1).map(Number) : null;
};
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Does a version fit a range of `^x.y.z` and `>=x.y.z` joined by `||`? Any other form throws: a guess could pick a node the CLI refuses. */
export function fits(version, range) {
  const v = parts(version);
  if (!v) return false;
  return range
    .split('||')
    .map((alt) => {
      const m = /^(\^|>=)\s*(\d+\.\d+\.\d+)$/.exec(alt.trim());
      if (!m || (m[1] === '^' && m[2].startsWith('0.'))) throw new Error(`node range not understood: ${range}`);
      const min = parts(m[2]);
      return compare(v, min) >= 0 && (m[1] === '>=' || v[0] === min[0]);
    })
    .some(Boolean);
}

/** The running version when it fits, else the highest installed one that fits, else null. */
export function pickNode(range, current, installed) {
  if (fits(current, range)) return current;
  const ok = installed.filter((v) => fits(v, range)).sort((a, b) => compare(parts(b), parts(a)));
  return ok[0] ?? null;
}

const NVM = path.join(homedir(), '.nvm/versions/node');

/** The bin directory to put first in PATH for `forge` in this folder. Throws with the range needed when no node fits. */
export function forgeNodeBin(folder, { current = process.version, execPath = process.execPath, nvm = NVM } = {}) {
  const own = path.dirname(execPath);
  const pkg = path.join(folder, 'node_modules/@forge/cli/package.json');
  const range = existsSync(pkg) ? JSON.parse(readFileSync(pkg, 'utf8')).engines?.node : undefined;
  if (!range) return own; // no CLI installed there, or one that states no range
  const installed = existsSync(nvm) ? readdirSync(nvm).filter((v) => existsSync(path.join(nvm, v, 'bin/node'))) : [];
  const pick = pickNode(range, current, installed);
  if (!pick) throw new Error(`no node for the Forge CLI: needs ${range}, running ${current}, installed ${installed.join(', ') || 'none'}`);
  return pick === current ? own : path.join(nvm, pick, 'bin');
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(forgeNodeBin(path.resolve(process.argv[2] ?? '.')));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
