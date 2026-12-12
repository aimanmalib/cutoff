// Contract shared by the check modules G1–G13.
import type { Borders } from '../borders.js';
import { outcomeOf, type GeometryRules } from '../rules.js';
import type { CheckContext, CheckId, Finding, Params, Plot } from '../types.js';

export interface Env {
  readonly rules: GeometryRules;
  readonly borders: Borders;
  readonly context: CheckContext;
}

/** Runs on one plot. */
export interface PlotCheck {
  readonly id: CheckId;
  readonly scope: 'plot';
  run(plot: Plot, env: Env): Finding[];
}

/** Compares plots with each other; returns findings by plot index (plots without a problem get a pass from the runner). */
export interface SetCheck {
  readonly id: CheckId;
  readonly scope: 'set';
  run(plots: readonly Plot[], env: Env): Map<number, Finding[]>;
}

/** Runs once for the whole file. */
export interface FileCheck {
  readonly id: CheckId;
  readonly scope: 'file';
  run(file: { readonly plots: readonly Plot[]; readonly bytes: number }, env: Env): Finding[];
}

export type Check = PlotCheck | SetCheck | FileCheck;

/** A failing result; its outcome comes from config/rules.json → geometry.outcomes. */
export const fails = (env: Env, check: CheckId, reason: string, params: Params = {}): Finding => ({
  check,
  outcome: outcomeOf(env.rules, check, reason),
  reason,
  params,
});

export const passes = (check: CheckId, reason = 'ok', params: Params = {}): Finding => ({ check, outcome: 'pass', reason, params });

export const round = (value: number, digits: number): number => {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
};

/** Country of production of a plot: its ProducerCountry property, else the country declared for the set. */
export function countryOf(plot: Plot, env: Env): string | undefined {
  const own = plot.properties[env.rules.properties.country];
  if (typeof own === 'string' && own.trim() !== '') return own.trim().toUpperCase();
  return env.context.country?.trim().toUpperCase() || undefined;
}

export function supplierOf(plot: Plot, env: Env): string {
  const own = plot.properties[env.rules.properties.producer];
  if (typeof own === 'string' && own.trim() !== '') return own.trim();
  return env.context.supplier ?? '';
}

/** How a plot is named to the user: its ProductionPlace, else its position in the file. */
export function labelOf(plot: Plot, env: Env): string {
  const place = plot.properties[env.rules.properties.place];
  return typeof place === 'string' && place.trim() !== '' ? place.trim() : `#${plot.index + 1}`;
}

export const isPointOnlyCommodity = (env: Env): boolean =>
  env.context.commodity !== undefined &&
  env.rules.point.pointOnlyCommodities.includes(env.context.commodity.trim().toLowerCase());

/** Every vertex of a plot (points, or outer and inner rings without the closing repeat). */
export function vertices(plot: Plot): readonly (readonly [number, number, ...number[]])[] {
  if (plot.kind === 'point') return plot.points;
  return plot.polygons.flatMap((poly) => poly.flatMap((ring) => ring.slice(0, -1)));
}
