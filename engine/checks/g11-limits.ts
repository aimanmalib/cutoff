// G11 — Information System limits: 25 MB of geolocation per statement, 1,000 production places per product and 10,000 per
// statement (Validation Rules; FAQ 7.12). Warn from the configured share of a limit, block above it.
import type { Finding } from '../types.js';
import { fails, passes, round, type Env, type FileCheck } from './common.js';

export const G11: FileCheck = {
  id: 'G11',
  scope: 'file',
  run({ plots, bytes }, env) {
    const { limits } = env.rules;
    const statement = plots.length + (env.context.statementPlacesBesides ?? 0);
    const out = [
      measure(env, 'bytes', bytes, limits.fileBytes),
      measure(env, 'placesPerProduct', plots.length, limits.placesPerProduct),
      measure(env, 'placesPerStatement', statement, limits.placesPerStatement),
    ].filter((f): f is Finding => f !== null);
    return out.length > 0 ? out : [passes('G11', 'ok', { places: plots.length, mb: round(bytes / 1048576, 2) })];
  },
};

function measure(env: Env, limit: string, value: number, max: number): Finding | null {
  const params = { limit, value, max };
  if (value > max) return fails(env, 'G11', 'overLimit', params);
  if (value >= max * env.rules.limits.warnShare) return fails(env, 'G11', 'nearLimit', params);
  return null;
}
