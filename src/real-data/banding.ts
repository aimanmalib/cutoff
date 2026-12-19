// PELAN JG12b: the frozen comparison between Cutoff's forest screening (JRC GFC2020, the app's own signal) and a second,
// independent tree-cover read (ESA WorldCover 2020) on the N4 outlines. Pure: rows in, table out. The threshold comes from
// config/independent-check.json `comparison.thresholdPct` (docs/INDEPENDENT-CHECK.md § Method), never from the results.
import type { Signal } from '../screening/signal.js';

/** both = both sources flag the outline; cutoffOnly / worldcoverOnly = one does; neither = none does. */
export type Pair = 'both' | 'cutoffOnly' | 'worldcoverOnly' | 'neither';

export interface CompareRow {
  wayId: number;
  country: string;
  commodity: string;
  tile: string;
  /** The app's JRC screening: signal and forest share (0–1); null when it had no answer. */
  jrc: { signal: Signal; share: number } | null;
  /** WorldCover tree-cover share (0–1) and the pixels it was taken over; null when the read failed. */
  worldcover: { share: number; pixels: number } | null;
  /** Why the outline was not compared (tile edge, read error, no screening); null when it was. */
  skipped: string | null;
  pair: Pair | null;
}

/** Cutoff flags = the app's forest signal; WorldCover flags = tree share at or above thresholdPct. */
export function pairOf(jrc: Signal, worldcoverShare: number, thresholdPct: number): Pair {
  const c = jrc === 'forest';
  const w = worldcoverShare * 100 >= thresholdPct;
  return c && w ? 'both' : c ? 'cutoffOnly' : w ? 'worldcoverOnly' : 'neither';
}

export interface PairCount {
  outlines: number;
  compared: number;
  both: number;
  cutoffOnly: number;
  worldcoverOnly: number;
  neither: number;
}

export interface CompareTable {
  thresholdPct: number;
  all: PairCount & { notCompared: number; agreePct: number; cutoffFlagsSeenPct: number };
  byCell: Record<string, PairCount>;
  /** Outlines Cutoff flags as forest where WorldCover sees under the threshold: listed one by one. */
  cutoffOnly: { wayId: number; cell: string; jrcPct: number; worldcoverPct: number }[];
  notCompared: { wayId: number; why: string }[];
}

const empty = (): PairCount => ({ outlines: 0, compared: 0, both: 0, cutoffOnly: 0, worldcoverOnly: 0, neither: 0 });
const pct1 = (num: number, den: number) => (den ? Math.round((num / den) * 1000) / 10 : 0);
export const cellOf = (r: Pick<CompareRow, 'country' | 'commodity'>) => `${r.country} · ${r.commodity}`;

export function compareTable(rows: readonly CompareRow[], thresholdPct: number): CompareTable {
  const all = empty();
  const byCell: Record<string, PairCount> = {};
  const cutoffOnly: CompareTable['cutoffOnly'] = [];
  const notCompared: CompareTable['notCompared'] = [];
  for (const r of rows) {
    const cell = (byCell[cellOf(r)] ??= empty());
    all.outlines++;
    cell.outlines++;
    if (!r.jrc || !r.worldcover || r.skipped) {
      notCompared.push({ wayId: r.wayId, why: r.skipped ?? (r.jrc ? 'no WorldCover read' : 'no JRC screening') });
      continue;
    }
    const pair = pairOf(r.jrc.signal, r.worldcover.share, thresholdPct);
    for (const c of [all, cell]) {
      c.compared++;
      c[pair]++;
    }
    if (pair === 'cutoffOnly')
      cutoffOnly.push({ wayId: r.wayId, cell: cellOf(r), jrcPct: pct1(r.jrc.share, 1), worldcoverPct: pct1(r.worldcover.share, 1) });
  }
  return {
    thresholdPct,
    all: {
      ...all,
      notCompared: notCompared.length,
      agreePct: pct1(all.both + all.neither, all.compared),
      cutoffFlagsSeenPct: pct1(all.both, all.both + all.cutoffOnly),
    },
    byCell: Object.fromEntries(Object.entries(byCell).sort(([a], [b]) => a.localeCompare(b))),
    cutoffOnly: cutoffOnly.sort((a, b) => a.wayId - b.wayId),
    notCompared: notCompared.sort((a, b) => a.wayId - b.wayId),
  };
}
