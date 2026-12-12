// G4 — closed rings of four or more positions, no self-crossing, real area, no holes (RFC 7946 §3.1.6; GeoJSON File
// Description; D23: rings are judged after truncation to six decimals, as the Information System stores them).
import { repeatedVertex, ringIsClosed, selfCrossing, truncateRing } from '../geo/ring.js';
import { ringAreaM2 } from '../geo/sphere.js';
import type { Finding } from '../types.js';
import { fails, passes, round, type Env, type PlotCheck } from './common.js';

export const G4: PlotCheck = {
  id: 'G4',
  scope: 'plot',
  run(plot, env) {
    if (plot.kind !== 'polygon') return [passes('G4', 'notApplicable')];
    const out: Finding[] = [];
    plot.polygons.forEach((rings, k) => {
      const polygon = k + 1;
      if (rings.length > 1) out.push(fails(env, 'G4', 'hole', { polygon, holes: rings.length - 1 }));
      const outer = rings[0];
      if (outer) {
        const f = outerRing(outer, polygon, env);
        if (f) out.push(f);
      }
    });
    return out.length > 0 ? out : [passes('G4')];
  },
};

function outerRing(ring: readonly (readonly [number, number, ...number[]])[], polygon: number, env: Env): Finding | null {
  if (ring.length < 4) return fails(env, 'G4', 'tooFew', { polygon, positions: ring.length });
  if (!ringIsClosed(ring)) return fails(env, 'G4', 'open', { polygon });
  const cut = truncateRing(ring, env.rules.decimals);
  const repeat = repeatedVertex(cut);
  if (repeat >= 0) {
    const p = cut[repeat]!;
    return fails(env, 'G4', 'duplicateAfterTruncation', { polygon, vertex: repeat + 1, lon: p[0], lat: p[1] });
  }
  const crossing = selfCrossing(cut);
  if (crossing) return fails(env, 'G4', 'selfCrossing', {
      polygon,
      edgeA: Math.min(...crossing) + 1,
      edgeB: Math.max(...crossing) + 1,
    });
  const area = ringAreaM2(cut);
  if (area < env.rules.ring.minAreaM2) return fails(env, 'G4', 'zeroArea', { polygon, m2: round(area, 2) });
  return null;
}
