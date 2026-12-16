import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import rules from '../config/rules.json' with { type: 'json' };
import accuracy from '../config/accuracy.json' with { type: 'json' };
import borders from '../data/borders-ne50m.json' with { type: 'json' };
import { defaultEngine } from '../engine/bundled.js';
import { Borders, type BorderData, type Engine, type Report } from '../engine/index.js';
import { textOf, type AccuracyConfig, type CorpusRules, type Kit } from '../src/accuracy/corpus.js';
import { corpus, measure } from '../src/accuracy/measure.js';
import { headline, readGolden, write } from '../src/accuracy/node.js';
import { rng } from '../src/accuracy/shapes.js';

// PELAN J6a: locks the accuracy SCRIPT (scripts/ukur-ketepatan.mjs), not its numbers — the published block must match a
// fresh run, every configured reason must be planted, and a broken check must show up as a miss.
const root = fileURLToPath(new URL('../', import.meta.url));
const data = borders as unknown as BorderData;
const small = (over: Partial<AccuracyConfig> = {}): Kit => {
  const cfg = { ...(accuracy as unknown as AccuracyConfig), countries: ['CI', 'NG', 'ID'], anchorsPerCountry: 1, ...over };
  return { cfg, rules: rules.geometry as unknown as CorpusRules, borders: new Borders(data, rules.geometry.metresPerDegree), data, r: rng(cfg.seed) };
};
const golden = readGolden(fileURLToPath(new URL('./emas/', import.meta.url)));
const outcomes = rules.geometry.outcomes as Record<string, Record<string, string>>;

/** The real engine with one check.reason removed from every report: what a regression in that check looks like. */
const without = (key: string): Engine => {
  const real = defaultEngine();
  const keep = (r: { check: string; reason: string }) => `${r.check}.${r.reason}` !== key;
  return {
    rules: real.rules,
    check(text, context) {
      const rep = real.check(text, context);
      const plots = rep.plots.map((p) => ({ ...p, results: p.results.filter(keep) }));
      return { ...rep, file: rep.file.filter(keep), plots } as Report;
    },
  };
};

describe('engine accuracy measurement', { timeout: 30_000 }, () => {
  it('docs/TEST-RESULTS.md and docs/bukti/j6a/ketepatan.json match a fresh run (else: node scripts/ukur-ketepatan.mjs)', () => {
    const { stale } = write(root, { check: true });
    expect(stale).toEqual([]);
  }, 120_000);

  it('plants every configured failure reason and finds a golden file for each', () => {
    const a = measure(defaultEngine(), small(), outcomes, golden);
    const configured = Object.entries(outcomes).flatMap(([id, t]) => Object.keys(t).map((r) => `${id}.${r}`));
    expect(a.classes.map((c) => c.reason)).toEqual(configured);
    expect(a.classes.filter((c) => c.planted === 0).map((c) => c.reason)).toEqual([]);
    expect(a.classes.filter((c) => c.golden === 0).map((c) => c.reason)).toEqual([]);
  });

  it('draws the same corpus from the same seed, and a different one from another seed', () => {
    const texts = (k: Kit) => corpus(k).valid.map(textOf);
    expect(texts(small())).toEqual(texts(small()));
    expect(texts(small({ seed: 7 }))).not.toEqual(texts(small()));
  });

  it('counts a check that stops reporting as a miss in both the planted and the golden files', () => {
    const a = measure(without('G4.selfCrossing'), small(), outcomes, golden);
    const row = a.classes.find((c) => c.reason === 'G4.selfCrossing')!;
    expect(row.planted).toBeGreaterThan(0);
    expect(row.caught).toBe(0);
    expect(row.goldenCaught).toBe(0);
    const full = measure(defaultEngine(), small(), outcomes, golden);
    expect(a.totals.reasonsCaught).toBeLessThan(full.totals.reasonsCaught);
  });

  it('counts a valid file the engine blocks as wrongly Blocked', () => {
    const strict: Engine = { rules: defaultEngine().rules, check: (t, c) => ({ ...defaultEngine().check(t, c), outcome: 'blocked' }) };
    const a = measure(strict, small(), outcomes, golden);
    expect(a.valid.blocked.length).toBe(a.valid.files);
  });

  it('README EN and BM and the submission text quote the published numbers', () => {
    const json = JSON.parse(readFileSync(`${root}docs/bukti/j6a/ketepatan.json`, 'utf8'));
    const h = headline(json);
    for (const f of ['README.md', 'README.ms.md', 'docs/SUBMISSION.md']) {
      const text = readFileSync(`${root}${f}`, 'utf8');
      for (const v of Object.values(h)) expect(text, `${f} lacks «${v}»`).toContain(v);
    }
  });
});
