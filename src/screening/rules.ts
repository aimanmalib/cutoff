// Reads and checks the screening block of config/rules.json, so a bad admin edit fails loudly at start-up, not mid-screen.
import { OUTCOMES, type Outcome } from '../../engine/index.js';
import { SIGNALS, type ScreeningRules, type Signal } from './screen.js';

const num = (v: unknown, name: string, min: number): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min) throw new RangeError(`screening.${name} must be a number ≥ ${min}`);
  return v;
};
const str = (v: unknown, name: string): string => {
  if (typeof v !== 'string' || v === '') throw new RangeError(`screening.${name} must be a non-empty string`);
  return v;
};

export function parseScreeningRules(raw: unknown): ScreeningRules {
  const o = (raw ?? {}) as Record<string, unknown>;
  const rgba = o.forestRgba;
  if (!Array.isArray(rgba) || rgba.length !== 4 || rgba.some((c) => !Number.isInteger(c) || c < 0 || c > 255)) {
    throw new RangeError('screening.forestRgba must be four integers 0..255');
  }
  const outcomesRaw = (o.outcomes ?? {}) as Record<string, unknown>;
  const outcomes = {} as Record<Signal, Outcome>;
  for (const s of SIGNALS) {
    const v = outcomesRaw[s];
    if (!OUTCOMES.includes(v as Outcome)) throw new RangeError(`screening.outcomes.${s} must be one of ${OUTCOMES.join(', ')}`);
    outcomes[s] = v as Outcome;
  }
  if (outcomes.unavailable === 'blocked') throw new RangeError('screening.outcomes.unavailable must not block (PRD §5.4)');
  return {
    wmsUrl: str(o.wmsUrl, 'wmsUrl'),
    wmsVersion: str(o.wmsVersion, 'wmsVersion'),
    layer: str(o.layer, 'layer'),
    crs: str(o.crs, 'crs'),
    format: str(o.format, 'format'),
    forestRgba: rgba as [number, number, number, number],
    maxImagePx: num(o.maxImagePx, 'maxImagePx', 1),
    timeoutMs: num(o.timeoutMs, 'timeoutMs', 1),
    attempts: num(o.attempts, 'attempts', 1),
    gridDeg: num(o.gridDeg, 'gridDeg', 1e-9),
    padM: num(o.padM, 'padM', 0),
    targetPixelM: num(o.targetPixelM, 'targetPixelM', 1e-3),
    evidenceSharePct: num(o.evidenceSharePct, 'evidenceSharePct', 0),
    fingerprintDecimals: num(o.fingerprintDecimals, 'fingerprintDecimals', 0),
    invokeBudgetMs: num(o.invokeBudgetMs, 'invokeBudgetMs', 1),
    outcomes,
  };
}
