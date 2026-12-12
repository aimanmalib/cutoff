// G8 — one country per production place: coordinates are entered separately for each country (FAQ 7.13). A file that
// mixes countries is blocked; splitByCountry() produces one file per country for the user to upload separately.
import { countryOf, fails, passes, type Env, type FileCheck } from './common.js';
import type { Plot } from '../types.js';

export const G8: FileCheck = {
  id: 'G8',
  scope: 'file',
  run({ plots }, env) {
    const countries = countriesIn(plots, env);
    if (countries.length <= 1) return [passes('G8', 'ok', { country: countries[0] ?? '' })];
    return [fails(env, 'G8', 'mixedCountries', { countries: countries.join(', '), count: countries.length })];
  },
};

export function countriesIn(plots: readonly Plot[], env: Env): string[] {
  const set = new Set<string>();
  for (const p of plots) {
    const c = countryOf(p, env);
    if (c) set.add(c);
  }
  return [...set].sort();
}
