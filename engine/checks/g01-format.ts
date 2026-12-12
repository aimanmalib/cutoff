// G1 — the file is GeoJSON and each geometry is a type the Information System accepts (FAQ 7.8; GeoJSON File Description).
// File-level failures (not JSON, not GeoJSON, empty) come from parse.ts; this module judges each feature's geometry.
import { fails, passes, type PlotCheck } from './common.js';

export const G1: PlotCheck = {
  id: 'G1',
  scope: 'plot',
  run(plot, env) {
    if (!env.rules.geometryTypes.includes(plot.geometryType)) {
      return [fails(env, 'G1', 'badType', { type: plot.geometryType })];
    }
    if (plot.malformed) return [fails(env, 'G1', 'badCoordinates', { type: plot.geometryType })];
    return [passes('G1', 'ok', { type: plot.geometryType })];
  },
};
