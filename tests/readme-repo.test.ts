import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// PELAN J5a (D75): what the README says about the test suite must match the repo, and the house comparison that names
// other entries (D60 d) stays out of the tree before the repo goes public.
const root = fileURLToPath(new URL('../', import.meta.url));

/** Same rule as vitest.config.ts `include: ['tests/**\/*.test.ts']`. */
const testFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : testFiles(p);
    return e.name.endsWith('.test.ts') ? [p] : [];
  });

describe('README and repo contents', () => {
  it('names the real number of test files', () => {
    const readme = readFileSync(join(root, 'README.md'), 'utf8');
    const m = readme.match(/`npx vitest run`: (\d+) tests in (\d+) files pass on \d{1,2} \w+ 20\d\d\./);
    expect(m, 'README line «`npx vitest run`: N tests in M files pass on <date>.»').not.toBeNull();
    expect(Number(m![2])).toBe(testFiles(join(root, 'tests')).length);
    expect(Number(m![1])).toBeGreaterThanOrEqual(60); // PRD H3 floor for unit tests
  });

  it('keeps the house comparison of other entries out of the repo', () => {
    expect(existsSync(join(root, 'docs/juri'))).toBe(false);
  });

  // J5 takes the agent notes (CLAUDE.md, NEXT.md) out of the tree before the repo goes public (PL-72): no public page
  // may point a reader at them.
  it('public pages do not point at the internal notes', () => {
    const pages = ['README.md', 'README.ms.md', 'site/README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'THIRD_PARTY.md',
      'docs/JUDGES.md', 'docs/SUBMISSION.md'];
    for (const page of pages) {
      const text = readFileSync(join(root, page), 'utf8');
      expect(text, page).not.toMatch(/\b(CLAUDE|NEXT)(\.local)?\.md\b/);
    }
  });

  // PL-59: the README tells readers to run scripts/gerbang-ujian.sh; macOS runs it with bash 3.2. The shell check runs
  // here with the host bash and in CI inside the bash:3.2 image.
  it('the gate script the README names is checked under bash 3.2', () => {
    const readme = readFileSync(join(root, 'README.md'), 'utf8');
    expect(readme).toContain('bash scripts/gerbang-ujian.sh');
    const workflow = readFileSync(join(root, '.github/workflows/bash32.yml'), 'utf8');
    expect(workflow).toMatch(/bash:3\.2 bash scripts\/uji-bash32\.sh/);
    expect(workflow).toContain('BASH32_WAJIB=1');
    const out = execFileSync('bash', ['scripts/uji-bash32.sh'], { cwd: root, encoding: 'utf8' });
    expect(out).toMatch(/^uji-bash32 ok/m);
  }, 60_000); // a busy host took 5.5 s for 0.1 s of work
});
