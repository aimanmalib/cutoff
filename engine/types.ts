// Shared types of the geometry engine. No Forge, DOM or Node imports: the same code runs in the Jira app and on the demo site.

/** A GeoJSON position: [longitude, latitude] (RFC 7946 §3.1.1), optional altitude ignored. */
export type Position = readonly [number, number, ...number[]];

/** A linear ring: the first and last positions must be equal (RFC 7946 §3.1.6). */
export type Ring = readonly Position[];

/** Polygon rings: the first is the outer boundary, any further ring is a hole. */
export type PolygonRings = readonly Ring[];

/** Ordered from harmless to stopping. A plot or file takes the worst outcome of its results. */
export const OUTCOMES = ['pass', 'note', 'warn', 'review', 'blocked'] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const CHECK_IDS = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10', 'G11', 'G12', 'G13'] as const;
export type CheckId = (typeof CHECK_IDS)[number];

export type Params = Readonly<Record<string, string | number>>;

/**
 * One result of one check. `reason` is a message id: the text lives in locales/<lang>.json under
 * `checks.<check>.<reason>.reason`, and the repair advice (when the result is not a pass) under `.fix`.
 */
export interface Finding {
  readonly check: CheckId;
  readonly outcome: Outcome;
  readonly reason: string;
  readonly params: Params;
}

/** A finding with the citation the app shows beside it (config/sources.json). */
export interface Citation {
  readonly doc: string;
  readonly at: string;
  readonly quote: string;
}
export interface CheckResult extends Finding {
  readonly basis: 'official' | 'good-practice';
  readonly cite: readonly Citation[];
}

/** One feature of the uploaded file, normalised. */
export interface Plot {
  /** Zero-based position of the feature in the file. */
  readonly index: number;
  readonly geometryType: string;
  readonly kind: 'point' | 'polygon' | 'other';
  /** Point plots: every point (MultiPoint keeps each member). */
  readonly points: readonly Position[];
  /** Polygon plots: every polygon of a Polygon or MultiPolygon. */
  readonly polygons: readonly PolygonRings[];
  readonly properties: Readonly<Record<string, unknown>>;
  /** Fewest decimal digits written on any coordinate of this feature, read from the file text when the runtime allows. */
  readonly minDecimals: number;
  /** Set when the coordinates are not arrays of numbers of the right depth. */
  readonly malformed: boolean;
}

/** What the user declared about the plot set, outside the file itself. */
export interface CheckContext {
  readonly commodity?: string;
  /** ISO 3166-1 alpha-2 country of production declared for the set. A feature's ProducerCountry overrides it. */
  readonly country?: string;
  readonly productionPeriod?: { readonly start?: string; readonly end?: string };
  /** Supplier of the set; a feature's ProducerName overrides it for the overlap check. */
  readonly supplier?: string;
  /** Production places already on the statement besides this file (G11 per-statement limit). */
  readonly statementPlacesBesides?: number;
  /** Plots of other suppliers already stored, for G10. */
  readonly others?: readonly OtherPlot[];
}

export interface OtherPlot {
  readonly supplier: string;
  readonly label: string;
  readonly polygons: readonly PolygonRings[];
}

export interface PlotReport {
  readonly index: number;
  readonly label: string;
  readonly outcome: Outcome;
  readonly areaHa: number | null;
  readonly results: readonly CheckResult[];
}

export interface Report {
  readonly outcome: Outcome;
  readonly file: readonly CheckResult[];
  readonly plots: readonly PlotReport[];
  readonly counts: Readonly<Record<Outcome, number>>;
}

export function worst(outcomes: Iterable<Outcome>): Outcome {
  let rank = 0;
  for (const o of outcomes) rank = Math.max(rank, OUTCOMES.indexOf(o));
  return OUTCOMES[rank] ?? 'pass';
}
