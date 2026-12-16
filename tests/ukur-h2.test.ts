import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '../data/sample.json' with { type: 'json' };
import { judgesPlots, plotsInText } from '../scripts/ukur-h2-banding.js';
import { adf } from '../src/jira.js';
import type { SampleData } from '../src/sample/types.js';
import { sampleIssueText } from '../src/sample-text.js';

const sample = data as unknown as SampleData;
const judges = readFileSync(new URL('../docs/JUDGES.md', import.meta.url), 'utf8');

describe('H2 read-back (scripts/ukur-h2.ts)', () => {
  it('reads one plots figure per sample shipment from the JUDGES table', () => {
    const table = judgesPlots(judges);
    expect([...table.keys()].sort()).toEqual(sample.shipments.map((s) => s.ref).sort());
  });

  it('counts the plots a Load sample description states, and they match the JUDGES table', () => {
    const table = judgesPlots(judges);
    for (const sh of sample.shipments) {
      const plots = sh.sets.reduce((n, k) => n + (sample.sets.find((s) => s.key === k)?.plots.length ?? 0), 0);
      expect(plotsInText(adf(sampleIssueText(sh, sample, 'en').lines))).toBe(plots);
      expect(table.get(sh.ref)).toBe(plots);
    }
  });

  it('ignores lines that are not plot-set lines', () => {
    expect(plotsInText(adf(['Quantity: 61,000 kg', '- Somebody: 3 plots of cocoa from CI']))).toBe(3);
    expect(plotsInText(null)).toBe(0);
  });
});
