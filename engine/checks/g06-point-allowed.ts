// G6 — points are accepted for plots up to 4 ha and for cattle establishments (FAQ 1.2); with no `Area` the Information
// System assumes 4 ha (Validation Rules), the same circle the forest screening uses.
import { isPointOnlyCommodity, fails, passes, type PlotCheck } from './common.js';

export const G6: PlotCheck = {
  id: 'G6',
  scope: 'plot',
  run(plot, env) {
    if (plot.kind !== 'point') return [passes('G6', 'notApplicable')];
    if (isPointOnlyCommodity(env)) return [fails(env, 'G6', 'cattlePoint', { commodity: env.context.commodity ?? '' })];
    if (plot.properties[env.rules.point.areaProperty] === undefined) {
      return [fails(env, 'G6', 'assumedArea', { ha: env.rules.point.defaultHa })];
    }
    return [passes('G6')];
  },
};
