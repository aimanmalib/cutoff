import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import rules from '../config/rules.json' with { type: 'json' };
import { defaultEngine } from '../engine/bundled.js';
import type { CheckContext, CheckResult, Report } from '../engine/index.js';

// Golden files: one synthetic plot file for every failing reason of PRD §5.3 (as configured in config/rules.json →
// geometry.outcomes), with the declared context beside it and the expected verdict in <name>.expect.json.
// Regenerate the expectations after an intended change with: EMAS_KEMAS=1 npx vitest run tests/emas.test.ts
const dir = fileURLToPath(new URL('./emas/', import.meta.url));
const names = readdirSync(dir)
  .filter((f) => f.endsWith('.geojson'))
  .map((f) => f.slice(0, -'.geojson'.length))
  .sort();

const line = (r: CheckResult) => `${r.check} ${r.outcome} ${r.reason} ${JSON.stringify(r.params)}`;
const compact = (report: Report) => ({
  outcome: report.outcome,
  file: report.file.map(line),
  plots: report.plots.map((p) => ({ label: p.label, outcome: p.outcome, areaHa: p.areaHa, results: p.results.map(line) })),
});

const run = (name: string) => {
  const text = readFileSync(`${dir}${name}.geojson`, 'utf8');
  const context = JSON.parse(readFileSync(`${dir}${name}.context.json`, 'utf8')) as CheckContext;
  return compact(defaultEngine().check(text, context));
};

describe('golden files', () => {
  it.each(names)('%s matches its expected verdict', (name) => {
    const got = run(name);
    const target = `${dir}${name}.expect.json`;
    if (process.env.EMAS_KEMAS === '1') writeFileSync(target, JSON.stringify(got, null, 2) + '\n');
    expect(existsSync(target), `${name}.expect.json missing; run with EMAS_KEMAS=1`).toBe(true);
    expect(got).toEqual(JSON.parse(readFileSync(target, 'utf8')));
  });

  it('cover every failing reason configured for G1–G13', () => {
    const seen = new Set<string>();
    for (const name of names) {
      const expect_ = JSON.parse(readFileSync(`${dir}${name}.expect.json`, 'utf8')) as ReturnType<typeof compact>;
      for (const l of [...expect_.file, ...expect_.plots.flatMap((p) => p.results)]) {
        const [check, outcome, reason] = l.split(' ');
        if (outcome !== 'pass') seen.add(`${check}.${reason}`);
      }
    }
    const configured = Object.entries(rules.geometry.outcomes).flatMap(([id, table]) => Object.keys(table).map((r) => `${id}.${r}`));
    expect(configured.filter((r) => !seen.has(r))).toEqual([]);
  });

  it('name each golden file after the reason it proves, with the clean file passing', () => {
    expect(run('g00-clean-cocoa-ci').outcome).toBe('pass');
    for (const name of names.filter((n) => n !== 'g00-clean-cocoa-ci')) {
      const id = `G${Number(name.slice(1, 3))}`;
      const got = run(name);
      const lines = [...got.file, ...got.plots.flatMap((p) => p.results)].filter((l) => l.startsWith(`${id} `) && !l.includes(' pass '));
      expect(lines.length, name).toBeGreaterThan(0);
    }
  });
});
