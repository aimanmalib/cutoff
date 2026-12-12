// G12 — outlines traced with far more vertices than their shape needs (FAQ 7.16: significant corner points rather than a
// point every 0.5 m). A note with the numbers, never a block.
import { distanceM } from '../geo/sphere.js';
import type { Position } from '../types.js';
import { fails, passes, round, type PlotCheck } from './common.js';

export const G12: PlotCheck = {
  id: 'G12',
  scope: 'plot',
  run(plot, env) {
    if (plot.kind !== 'polygon') return [passes('G12', 'notApplicable')];
    const edges: number[] = [];
    for (const rings of plot.polygons) {
      for (const ring of rings) {
        for (let i = 0; i < ring.length - 1; i++) edges.push(distanceM(ring[i] as Position, ring[i + 1] as Position));
      }
    }
    const vertices = edges.length;
    const median = medianOf(edges);
    const { minVertices, maxMedianEdgeM } = env.rules.dense;
    if (vertices >= minVertices && median <= maxMedianEdgeM) {
      return [fails(env, 'G12', 'dense', { vertices, medianM: round(median, 2) })];
    }
    return [passes('G12', 'ok', { vertices })];
  },
};

function medianOf(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? (s[mid] as number) : ((s[mid - 1] as number) + (s[mid] as number)) / 2;
}
