// Which node runs the Forge CLI (PELAN V8): read from the CLI's own engines range, on throwaway folders only.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fits, forgeNodeBin, pickNode } from '../scripts/node-forge.mjs';

const RANGE = '^22.23.4 || ^24.22.1 || >=26.12.1';

describe('engines range', () => {
  it.each([
    ['v22.23.1', false],
    ['v22.23.4', true],
    ['v22.24.0', true],
    ['v23.0.0', false],
    ['v24.22.0', false],
    ['v24.22.1', true],
    ['v26.12.0', false],
    ['v27.0.0', true],
    ['system', false],
  ])('%s fits: %s', (v, ok) => expect(fits(v, RANGE)).toBe(ok));

  it('refuses a range form it does not read instead of guessing', () => {
    expect(() => fits('v22.23.5', '22.x')).toThrow('22.x');
    expect(() => fits('v22.23.5', '>=22.0.0 <23')).toThrow('not understood');
  });
});

describe('pickNode', () => {
  it('keeps the running node when it fits', () => expect(pickNode(RANGE, 'v22.23.5', ['v26.13.1'])).toBe('v22.23.5'));
  it('takes the highest installed one that fits, by number and not by text', () =>
    expect(pickNode(RANGE, 'v22.23.1', ['v22.23.5', 'v24.22.9', 'v24.22.10', 'v26.9.0'])).toBe('v24.22.10'));
  it('is null when none fits', () => expect(pickNode(RANGE, 'v22.23.1', ['v22.23.1', 'v20.1.0'])).toBeNull());
});

describe('forgeNodeBin', () => {
  let dir: string;
  const nvm = () => path.join(dir, 'nvm');
  const opts = () => ({ current: 'v22.23.1', execPath: '/x/bin/node', nvm: nvm() });
  const node = (v: string) => {
    mkdirSync(path.join(nvm(), v, 'bin'), { recursive: true });
    writeFileSync(path.join(nvm(), v, 'bin/node'), '');
  };
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'cutoff-node-'));
    mkdirSync(path.join(dir, 'node_modules/@forge/cli'), { recursive: true });
    writeFileSync(path.join(dir, 'node_modules/@forge/cli/package.json'), JSON.stringify({ engines: { node: RANGE } }));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('points at the installed node that fits, ignoring a folder without a node binary', () => {
    node('v22.23.1');
    node('v24.22.1');
    mkdirSync(path.join(nvm(), 'v26.13.1'), { recursive: true });
    expect(forgeNodeBin(dir, opts())).toBe(path.join(nvm(), 'v24.22.1', 'bin'));
  });
  it('names the range and what is installed when none fits', () => {
    node('v22.23.1');
    expect(() => forgeNodeBin(dir, opts())).toThrow(`needs ${RANGE}, running v22.23.1, installed v22.23.1`);
  });
  it('stays on the running node when it fits or when the folder has no Forge CLI', () => {
    expect(forgeNodeBin(dir, { ...opts(), current: 'v22.23.4' })).toBe('/x/bin');
    expect(forgeNodeBin(path.join(dir, 'empty'), opts())).toBe('/x/bin');
  });
});

it('every script that calls the Forge CLI on a deploy path goes through the picker', () => {
  for (const f of ['forge-deploy.sh', 'forge-undur.sh', 'gerbang-ujian.sh']) {
    const calls = readFileSync(new URL(`../scripts/${f}`, import.meta.url), 'utf8')
      .split('\n')
      .filter((l) => !l.trim().startsWith('#') && l.includes('npx forge'));
    expect(calls.length, f).toBeGreaterThan(0);
    for (const l of calls) expect(l, f).toContain('PATH="$forge_node:$PATH" npx forge');
  }
});
