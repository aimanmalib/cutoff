// G3 — at least six decimal digits (EUDR Art. 2(28)); the Information System pads shorter values with zeros (FAQ 7.17).
import { fails, passes, round, type PlotCheck } from './common.js';

export const G3: PlotCheck = {
  id: 'G3',
  scope: 'plot',
  run(plot, env) {
    const want = env.rules.decimals;
    if (plot.minDecimals >= want) return [passes('G3', 'ok', { decimals: plot.minDecimals })];
    const metres = round(env.rules.metresPerDegree * 10 ** -plot.minDecimals, 1);
    return [fails(env, 'G3', 'fewDecimals', { decimals: plot.minDecimals, want, metres })];
  },
};
