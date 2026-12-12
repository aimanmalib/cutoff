import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// docs/CHECKS.md is generated from config; a stale table means the docs and the app disagree.
const script = fileURLToPath(new URL('../scripts/jana-checks.mjs', import.meta.url));

describe('docs/CHECKS.md', () => {
  it('matches config/rules.json, config/sources.json and locales/en.json', () => {
    const run = spawnSync(process.execPath, [script, '--semak'], { encoding: 'utf8' });
    expect(run.stderr).toBe('');
    expect(run.status).toBe(0);
  });
});
