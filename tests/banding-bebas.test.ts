import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import independent from '../config/independent-check.json' with { type: 'json' };
import rules from '../config/rules.json' with { type: 'json' };
import { compareTable, pairOf, type CompareRow } from '../src/real-data/banding.js';

// PELAN JG12b: the comparison with a second, independent tree-cover source is frozen before the full run (method + threshold
// committed first). These tests lock the frozen rule on a small fixture, so a changed threshold or pairing goes red.
const root = fileURLToPath(new URL('../', import.meta.url));
const frozen = independent.comparison;

const row = (wayId: number, cell: [string, string], jrc: CompareRow['jrc'], wc: number | null, skipped: string | null = null): CompareRow => ({
  wayId,
  country: cell[0],
  commodity: cell[1],
  tile: 'N00E102',
  jrc,
  worldcover: wc === null ? null : { share: wc, pixels: 100 },
  skipped,
  pair: null,
});
const MY: [string, string] = ['MY', 'rubber'];
const ID: [string, string] = ['ID', 'oil palm'];
const fixture: CompareRow[] = [
  row(1, MY, { signal: 'forest', share: 0.62 }, 0.9), // both
  row(2, MY, { signal: 'forest', share: 0.04 }, 0.005), // Cutoff only: 0.5 % trees is under 1 %
  row(3, MY, { signal: 'none', share: 0 }, 0.97), // WorldCover only: a mature plantation
  row(4, ID, { signal: 'edge', share: 0.004 }, 0), // neither: an edge signal is not a forest flag
  row(5, ID, { signal: 'none', share: 0 }, 0.01), // WorldCover only: exactly at the threshold counts
  row(6, ID, null, 0.5), // no JRC screening
  row(7, ID, { signal: 'none', share: 0 }, null, 'tile edge N00E102, N03E102'),
];

describe('frozen comparison rule (src/real-data/banding.ts, config/independent-check.json)', () => {
  it('freezes the threshold at the app forest threshold, and the method page states the same value', () => {
    expect(frozen.thresholdPct).toBe(rules.screening.evidenceSharePct);
    const doc = readFileSync(`${root}docs/INDEPENDENT-CHECK.md`, 'utf8');
    expect(doc).toContain(`tree-cover share of **${frozen.thresholdPct} %** or more`);
    expect(doc).toContain(`frozen on ${frozen.frozenOn}`);
  });

  it('pairs the app forest signal with the WorldCover share at the threshold', () => {
    expect(pairOf('forest', 0.9, 1)).toBe('both');
    expect(pairOf('forest', 0.0099, 1)).toBe('cutoffOnly');
    expect(pairOf('none', 0.01, 1)).toBe('worldcoverOnly');
    expect(pairOf('edge', 0.5, 1)).toBe('worldcoverOnly');
    expect(pairOf('edge', 0, 1)).toBe('neither');
  });

  it('counts the fixture into the expected table at the frozen threshold', () => {
    const t = compareTable(fixture, frozen.thresholdPct);
    expect(t.all).toEqual({
      outlines: 7, compared: 5, both: 1, cutoffOnly: 1, worldcoverOnly: 2, neither: 1, notCompared: 2, agreePct: 40, cutoffFlagsSeenPct: 50,
    });
    expect(t.byCell['MY · rubber']).toEqual({ outlines: 3, compared: 3, both: 1, cutoffOnly: 1, worldcoverOnly: 1, neither: 0 });
    expect(t.byCell['ID · oil palm']).toEqual({ outlines: 4, compared: 2, both: 0, cutoffOnly: 0, worldcoverOnly: 1, neither: 1 });
    expect(t.cutoffOnly).toEqual([{ wayId: 2, cell: 'MY · rubber', jrcPct: 4, worldcoverPct: 0.5 }]);
    expect(t.notCompared).toEqual([
      { wayId: 6, why: 'no JRC screening' },
      { wayId: 7, why: 'tile edge N00E102, N03E102' },
    ]);
  });
});
