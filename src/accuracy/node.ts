// Node side of scripts/ukur-ketepatan.mjs (PELAN J6a): reads config/accuracy.json, config/rules.json, the boundary data
// and tests/emas/, runs measure(), and writes docs/bukti/j6a/ketepatan.json plus the «Engine accuracy» block of
// docs/TEST-RESULTS.md. --semak only reports which of the two is stale.
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { Borders, createEngine, type BorderData, type CheckContext } from '../../engine/index.js';
import type { AccuracyConfig, CorpusRules, Kit } from './corpus.js';
import { measure, type Accuracy, type GoldenFile } from './measure.js';
import { accuracyBlock, BLOCK_END, BLOCK_START } from './report.js';

export { headline } from './report.js';
import { rng } from './shapes.js';

export const FILES = { json: 'docs/bukti/j6a/ketepatan.json', doc: 'docs/TEST-RESULTS.md', golden: 'tests/emas' } as const;

export function readGolden(dir: string): GoldenFile[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.geojson'))
    .sort()
    .map((f) => {
      const name = f.slice(0, -'.geojson'.length);
      const expectFile = JSON.parse(readFileSync(path.join(dir, `${name}.expect.json`), 'utf8')) as { file: string[]; plots: { results: string[] }[] };
      const expected = [...expectFile.file, ...expectFile.plots.flatMap((p) => p.results)]
        .map((l) => l.split(' '))
        .filter(([, outcome]) => outcome !== 'pass')
        .map(([check, , reason]) => `${check}.${reason}`);
      return {
        name,
        text: readFileSync(path.join(dir, f), 'utf8'),
        context: JSON.parse(readFileSync(path.join(dir, `${name}.context.json`), 'utf8')) as CheckContext,
        expected: [...new Set(expected)],
      };
    });
}

export function run(root: string): Accuracy {
  const read = (f: string) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
  const rules = read('config/rules.json');
  const cfg = read('config/accuracy.json') as AccuracyConfig;
  const data = read(rules.geometry.border.file) as BorderData;
  const engine = createEngine({ rules: rules.geometry, sources: read('config/sources.json'), borders: data });
  const kit: Kit = {
    cfg,
    rules: rules.geometry as CorpusRules,
    borders: new Borders(data, rules.geometry.metresPerDegree),
    data,
    r: rng(cfg.seed),
  };
  return measure(engine, kit, rules.geometry.outcomes, readGolden(path.join(root, FILES.golden)));
}

export const accuracyJson = (a: Accuracy) => JSON.stringify(a, null, 1) + '\n';

/** Replaces (or appends) the marked block of docs/TEST-RESULTS.md. */
export function withBlock(doc: string, block: string): string {
  const a = doc.indexOf(BLOCK_START);
  const b = doc.indexOf(BLOCK_END);
  if (a < 0 || b < a) return `${doc.trimEnd()}\n\n${block}\n`;
  return doc.slice(0, a) + block + doc.slice(b + BLOCK_END.length);
}

export function write(root: string, opts: { check: boolean }): { stale: string[]; result: Accuracy } {
  const result = run(root);
  const at = (f: string) => path.join(root, f);
  const want: Record<string, string> = {
    [FILES.json]: accuracyJson(result),
    [FILES.doc]: withBlock(readFileSync(at(FILES.doc), 'utf8'), accuracyBlock(result)),
  };
  const stale = Object.keys(want).filter((f) => !existsSync(at(f)) || readFileSync(at(f), 'utf8') !== want[f]);
  if (!opts.check) {
    for (const f of stale) {
      mkdirSync(path.dirname(at(f)), { recursive: true });
      writeFileSync(at(f), want[f]!);
    }
  }
  return { stale, result };
}
