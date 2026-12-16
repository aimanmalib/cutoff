// Building blocks of the accuracy corpus (PELAN J6a): a seeded random source, plot outlines in metres around a centre,
// and a GeoJSON writer that prints coordinates with a fixed number of decimals (JSON.stringify would drop trailing zeros,
// and the engine reads the precision from the file text, PRD §5.3 G3).

export type LonLat = [number, number];
export type Rng = () => number;

/** mulberry32: small, fast and the same on every runtime, so a seed always gives the same corpus. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (r: Rng, [lo, hi]: readonly [number, number]) => lo + (hi - lo) * r();
export const pick = <T>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length) % list.length] as T;

/** Moves a position by east/north metres (equirectangular; plots are a few hundred metres across). */
export function offset([lon, lat]: LonLat, east: number, north: number, mPerDeg: number): LonLat {
  return [lon + east / (mPerDeg * Math.cos((lat * Math.PI) / 180)), lat + north / mPerDeg];
}

export interface Outline {
  /** Open ring (no closing position), counter-clockwise, every vertex on one ellipse = strictly convex. */
  readonly ring: LonLat[];
  /** Larger semi-axis in metres. */
  readonly radiusM: number;
}

/** A convex plot of about `ha` hectares: vertices on a rotated ellipse at jittered angles. */
export function ellipsePlot(r: Rng, centre: LonLat, ha: number, vertices: number, aspect: number, mPerDeg: number): Outline {
  const m2 = ha * 10_000;
  const a = Math.sqrt((m2 * aspect) / Math.PI);
  const b = m2 / (Math.PI * a);
  const turn = r() * Math.PI;
  const ring: LonLat[] = [];
  for (let j = 0; j < vertices; j++) {
    const t = ((j + 0.6 * (r() - 0.5)) / vertices) * 2 * Math.PI;
    const x = a * Math.cos(t);
    const y = b * Math.sin(t);
    ring.push(offset(centre, x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), mPerDeg));
  }
  return { ring, radiusM: a };
}

/** An axis-aligned square of `side` metres with its south-west corner at `sw`. */
export function square(sw: LonLat, side: number, mPerDeg: number): LonLat[] {
  return [sw, offset(sw, side, 0, mPerDeg), offset(sw, side, side, mPerDeg), offset(sw, 0, side, mPerDeg)];
}

export const closed = (ring: readonly LonLat[]): LonLat[] => [...ring, ring[0] as LonLat];

/** Coordinates as written in the file: numbers print with `decimals` digits; strings stay strings (malformed files). */
export type Coords = number | string | readonly Coords[];

export interface FeatureSpec {
  readonly type: string;
  readonly coordinates: Coords;
  readonly properties?: Readonly<Record<string, unknown>>;
}

function coordsText(c: Coords, decimals: number): string {
  if (typeof c === 'number') return c.toFixed(decimals);
  if (typeof c === 'string') return JSON.stringify(c);
  return `[${c.map((x) => coordsText(x, decimals)).join(',')}]`;
}

export function featureCollection(features: readonly FeatureSpec[], decimals: number): string {
  const body = features.map(
    (f) => `{"type":"Feature","properties":${JSON.stringify(f.properties ?? {})},"geometry":{"type":${JSON.stringify(f.type)},"coordinates":${coordsText(f.coordinates, decimals)}}}`,
  );
  return `{"type":"FeatureCollection","features":[\n${body.join(',\n')}\n]}\n`;
}
