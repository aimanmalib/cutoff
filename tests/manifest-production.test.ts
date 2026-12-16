// J2 (D15, D56): the manifest deployed to production carries no development-only P0 webtrigger, and every
// function key the modules name has a handler exported from src/index.ts.
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';

type Fn = { key: string; handler: string };
const load = async () => {
  const text = await readFile(new URL('../manifest.yml', import.meta.url), 'utf8');
  return { text, manifest: YAML.parse(text) as { modules: Record<string, unknown> & { function: Fn[] } } };
};

describe('production manifest', () => {
  it('has no webtrigger module and no cutoff-p0 key', async () => {
    const { text, manifest } = await load();
    expect(manifest.modules.webtrigger).toBeUndefined();
    expect(text).not.toMatch(/cutoff-p0-|index\.p0/);
  });
  it('every function handler is exported from src/index.ts, and each function is used by a module', async () => {
    const { manifest } = await load();
    const index = await readFile(new URL('../src/index.ts', import.meta.url), 'utf8');
    const used = JSON.stringify(Object.entries(manifest.modules).filter(([k]) => k !== 'function'));
    for (const fn of manifest.modules.function) {
      const name = fn.handler.replace(/^index\./, '');
      expect(index, fn.handler).toMatch(new RegExp(`export (async function|const) ${name}\\b`));
      expect(used, fn.key).toContain(`"${fn.key}"`);
    }
  });
});
