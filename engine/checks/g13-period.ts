// G13 — the date or time range of production is filled in (EUDR Art. 9(1)(d)). It belongs to the plot set, not the file.
import { fails, passes, type FileCheck } from './common.js';

const filled = (v: string | undefined): v is string => typeof v === 'string' && v.trim() !== '';

export const G13: FileCheck = {
  id: 'G13',
  scope: 'file',
  run(_file, env) {
    const period = env.context.productionPeriod;
    if (period && (filled(period.start) || filled(period.end))) {
      return [passes('G13', 'ok', { start: period.start ?? '', end: period.end ?? '' })];
    }
    return [fails(env, 'G13', 'noPeriod')];
  },
};
