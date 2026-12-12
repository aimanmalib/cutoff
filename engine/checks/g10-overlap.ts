// G10 — plots of different suppliers that overlap by more than the configured share of the smaller plot (good practice:
// the same land claimed twice). Compares plots within the file and against stored plots of other suppliers.
import { boxOf, boxesMeet, overlapShare, type Box } from '../geo/plane.js';
import type { Finding, PolygonRings } from '../types.js';
import { fails, labelOf, round, supplierOf, type SetCheck } from './common.js';

interface Candidate {
  readonly index: number | null;
  readonly label: string;
  readonly supplier: string;
  readonly polygons: readonly PolygonRings[];
  readonly box: Box;
}

export const G10: SetCheck = {
  id: 'G10',
  scope: 'set',
  run(plots, env) {
    const own: Candidate[] = plots
      .filter((p) => p.kind === 'polygon' && p.polygons.length > 0)
      .map((p) => ({ index: p.index, label: labelOf(p, env), supplier: supplierOf(p, env), polygons: p.polygons, box: boxOf(p.polygons.flat()) }));
    const others: Candidate[] = (env.context.others ?? []).map((o) => ({ ...o, index: null, box: boxOf(o.polygons.flat()) }));
    const out = new Map<number, Finding[]>();
    const { minShare, sampleGrid } = env.rules.overlap;
    const flag = (at: number, with_: Candidate, share: number, supplier: string) => {
      const list = out.get(at) ?? [];
      list.push(fails(env, 'G10', 'overlap', { other: with_.label, supplier, share: round(share * 100, 1) }));
      out.set(at, list);
    };
    own.forEach((a, i) => {
      for (const b of [...own.slice(i + 1), ...others]) {
        if (a.supplier === b.supplier || !boxesMeet(a.box, b.box)) continue;
        const share = overlapShare(a.polygons, b.polygons, sampleGrid);
        if (share <= minShare) continue;
        flag(a.index as number, b, share, b.supplier);
        if (b.index !== null) flag(b.index, a, share, a.supplier);
      }
    });
    return out;
  },
};
