// G5 — a point stands for a plot of at most 4 ha unless the commodity is cattle (EUDR Art. 2(28); Validation Rules).
// The point's area is its `Area` property in hectares; a value that is not a number is read as 0 by the Information System.
import { M2_PER_HA, polygonAreaM2 } from '../geo/sphere.js';
import { fails, isPointOnlyCommodity, passes, round, type PlotCheck } from './common.js';

export const G5: PlotCheck = {
  id: 'G5',
  scope: 'plot',
  run(plot, env) {
    if (plot.kind === 'polygon') {
      const m2 = plot.polygons.reduce((sum, rings) => sum + polygonAreaM2(rings), 0);
      return [passes('G5', 'polygonArea', { ha: round(m2 / M2_PER_HA, 4) })];
    }
    const { point } = env.rules;
    const raw = plot.properties[point.areaProperty];
    if (raw === undefined) return [passes('G5', 'ok', { ha: point.defaultHa })];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return [fails(env, 'G5', 'areaNotNumber', { value: String(raw) })];
    if (raw < point.minHa) return [fails(env, 'G5', 'pointTooSmall', { ha: raw, min: point.minHa })];
    if (raw > point.maxHa && !isPointOnlyCommodity(env)) return [fails(env, 'G5', 'pointTooLarge', { ha: raw, max: point.maxHa })];
    return [passes('G5', 'ok', { ha: raw })];
  },
};
