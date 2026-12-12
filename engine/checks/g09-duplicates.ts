// G9 — the same plot listed twice in one set (good practice). Plots are compared after truncation to six decimals, with
// ring start and direction ignored.
import { canonicalRing, truncate } from '../geo/ring.js';
import type { Finding, Plot } from '../types.js';
import { fails, type Env, type SetCheck } from './common.js';

export const G9: SetCheck = {
  id: 'G9',
  scope: 'set',
  run(plots, env) {
    const seen = new Map<string, number>();
    const out = new Map<number, Finding[]>();
    for (const plot of plots) {
      const key = keyOf(plot, env.rules.decimals);
      if (key === null) continue;
      const first = seen.get(key);
      if (first === undefined) seen.set(key, plot.index);
      else out.set(plot.index, [fails(env, 'G9', 'duplicate', { first: first + 1 })]);
    }
    return out;
  },
};

function keyOf(plot: Plot, decimals: number): string | null {
  const cut = (p: readonly number[]) => [truncate(p[0] ?? 0, decimals), truncate(p[1] ?? 0, decimals)] as const;
  if (plot.kind === 'point' && plot.points.length > 0) {
    return 'P|' + plot.points.map((p) => cut(p).join(',')).sort().join(';');
  }
  if (plot.kind === 'polygon' && plot.polygons.length > 0) {
    const polys = plot.polygons.map((rings) => rings.map((r) => canonicalRing(r.map((p) => cut(p)))).join('/'));
    return 'A|' + polys.sort().join('|');
  }
  return null;
}
