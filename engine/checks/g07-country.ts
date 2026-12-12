// G7 — the plot lies in its declared country of production (EUDR Annex II point 3), judged against simplified Natural Earth
// outlines: within the data's tolerance = pass, up to nearKm outside = review, further = blocked. When the same plot with
// latitude and longitude exchanged would be in the country, the reason says so.
import type { Position } from '../types.js';
import { countryOf, fails, passes, round, vertices, type Env, type PlotCheck } from './common.js';

export const G7: PlotCheck = {
  id: 'G7',
  scope: 'plot',
  run(plot, env) {
    const country = countryOf(plot, env);
    if (!country) return [fails(env, 'G7', 'noCountry')];
    if (!env.borders.has(country)) return [fails(env, 'G7', 'unknownCountry', { country })];
    const probes = testPoints(vertices(plot), env.rules.border.maxTestPoints);
    const km = furthestKm(probes, country, env);
    const { toleranceKm, nearKm } = env.rules.border;
    if (km <= toleranceKm) return [passes('G7', 'ok', { country })];
    const swapped = probes.map((p) => [p[1], p[0]] as Position);
    if (swapped.every((p) => Math.abs(p[1]) <= 90) && furthestKm(swapped, country, env) <= toleranceKm) {
      return [fails(env, 'G7', 'swapped', { country })];
    }
    const params = { country, km: round(km, 1) };
    return [fails(env, 'G7', km <= nearKm ? 'nearBorder' : 'outside', params)];
  },
};

function furthestKm(points: readonly Position[], country: string, env: Env): number {
  let worst = 0;
  for (const p of points) worst = Math.max(worst, env.borders.distanceKm(country, p));
  return worst;
}

/** At most `max` vertices spread evenly over the plot, so a large file stays fast in the browser. */
function testPoints(all: readonly Position[], max: number): Position[] {
  if (all.length <= max) return [...all];
  const step = all.length / max;
  return Array.from({ length: max }, (_, i) => all[Math.floor(i * step)] as Position);
}
