// G2 — WGS 84 longitude, latitude in range. Values far beyond ±180 are metres from a projected system, not degrees.
import { fails, passes, vertices, type PlotCheck } from './common.js';

export const G2: PlotCheck = {
  id: 'G2',
  scope: 'plot',
  run(plot, env) {
    const all = vertices(plot);
    const bad = all.find((p) => Math.abs(p[0]) > 180 || Math.abs(p[1]) > 90);
    if (!bad) return [passes('G2')];
    const params = { lon: bad[0], lat: bad[1] };
    const limit = env.rules.projectedAbove;
    if (all.some((p) => Math.abs(p[0]) > limit || Math.abs(p[1]) > limit)) {
      return [fails(env, 'G2', 'projected', params)];
    }
    if (all.every((p) => Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180)) return [fails(env, 'G2', 'swappedRange', params)];
    return [fails(env, 'G2', 'outOfRange', params)];
  },
};
