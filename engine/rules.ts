// Typed view of config/rules.json → geometry. The engine never holds a threshold of its own; it reads this object.
import { CHECK_IDS, OUTCOMES, type CheckId, type Outcome } from './types.js';

export interface GeometryRules {
  readonly decimals: number;
  readonly metresPerDegree: number;
  /** A coordinate whose magnitude exceeds this is a projected (metre) value, not a mistyped degree (G2). */
  readonly projectedAbove: number;
  readonly point: {
    readonly maxHa: number;
    readonly minHa: number;
    readonly defaultHa: number;
    readonly areaProperty: string;
    readonly pointOnlyCommodities: readonly string[];
  };
  readonly commodities: readonly string[];
  readonly properties: { readonly country: string; readonly producer: string; readonly place: string };
  readonly geometryTypes: readonly string[];
  readonly ring: { readonly minAreaM2: number };
  readonly border: {
    readonly toleranceKm: number;
    readonly nearKm: number;
    readonly maxTestPoints: number;
  };
  readonly overlap: { readonly minShare: number; readonly sampleGrid: number };
  readonly limits: {
    readonly fileBytes: number;
    readonly placesPerProduct: number;
    readonly placesPerStatement: number;
    readonly warnShare: number;
  };
  readonly dense: { readonly minVertices: number; readonly maxMedianEdgeM: number };
  readonly outcomes: Readonly<Record<CheckId, Readonly<Record<string, Outcome>>>>;
}

const isOutcome = (v: unknown): v is Outcome => typeof v === 'string' && (OUTCOMES as readonly string[]).includes(v);

/** Checks the shape of the geometry block and returns it typed. Throws on a missing check or an unknown outcome name. */
export function geometryRules(json: unknown): GeometryRules {
  const g = json as GeometryRules;
  if (!g || typeof g !== 'object' || typeof g.decimals !== 'number' || !g.outcomes) {
    throw new Error('config/rules.json geometry block is missing or malformed');
  }
  for (const id of CHECK_IDS) {
    const table = g.outcomes[id];
    if (!table) throw new Error(`config/rules.json geometry.outcomes.${id} is missing`);
    for (const [reason, outcome] of Object.entries(table)) {
      if (!isOutcome(outcome)) throw new Error(`geometry.outcomes.${id}.${reason}: unknown outcome ${String(outcome)}`);
    }
  }
  return g;
}

/** The outcome configured for a failing reason. A reason missing from config is a programming error, so it throws. */
export function outcomeOf(rules: GeometryRules, check: CheckId, reason: string): Outcome {
  const o = rules.outcomes[check][reason];
  if (!o) throw new Error(`geometry.outcomes.${check}.${reason} is not configured`);
  return o;
}
