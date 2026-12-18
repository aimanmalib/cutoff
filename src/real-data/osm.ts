// PELAN N4: OpenStreetMap plantation outlines → one-plot GeoJSON files for the engine. Pure: no fetch, no file system.
// The Overpass query, the tag → commodity rule and the sample all come from config/real-data.json.

export interface RealDataConfig {
  overpassUrl: string;
  userAgent: string;
  timeoutS: number;
  pauseMs: number;
  retries: number;
  backoffMs: number;
  cacheDir: string;
  landuse: string[];
  countries: { iso: string; name: string }[];
  commodities: Record<string, { trees: string[]; crop: string[] }>;
  sample: { seed: number; perCell: number };
  screening: { pauseMs: number };
  productionPeriod: { start: string; end: string };
  attribution: string;
}

/** One element of an Overpass `out geom` answer (ways only). */
export interface OsmWay {
  type: string;
  id: number;
  tags?: Record<string, string>;
  nodes?: number[];
  geometry?: { lat: number; lon: number }[];
}

export interface Outline {
  country: string;
  commodity: string;
  wayId: number;
  /** Closed ring as OSM stores it: [lon, lat] at 7 decimal places. */
  ring: [number, number][];
}

/** Why a way that answered the query is not in the sampling frame. */
export type Excluded = 'notClosed' | 'noGeometry' | 'noCommodity' | 'mixedCommodity';

const escape = (v: string) => v.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
const listRegex = (values: string[]) => `(^|;)(${values.map(escape).join('|')})(;|$)`;

/** One Overpass QL request for every listed landuse with a trees= or crop= value of a listed commodity, in one country. */
export function overpassQuery(cfg: RealDataConfig, iso: string): string {
  if (!/^[A-Z]{2}$/.test(iso)) throw new RangeError(`country must be ISO 3166-1 alpha-2, got ${iso}`);
  const all = Object.values(cfg.commodities);
  const landuse = `^(${cfg.landuse.map(escape).join('|')})$`;
  const pick = (key: 'trees' | 'crop') => `way(area.a)["landuse"~"${landuse}"]["${key}"~"${listRegex(all.flatMap((c) => c[key]))}"];`;
  return `[out:json][timeout:${cfg.timeoutS}];area["ISO3166-1"="${iso}"][admin_level=2]->.a;(${pick('trees')}${pick('crop')});out geom;`;
}

/** The single commodity a way's trees=/crop= values name, or why there is none. */
export function commodityOf(cfg: RealDataConfig, tags: Record<string, string> = {}): string | Excluded {
  const found = new Set<string>();
  for (const key of ['trees', 'crop'] as const) {
    for (const value of (tags[key] ?? '').split(';').map((v) => v.trim()).filter(Boolean)) {
      for (const [name, c] of Object.entries(cfg.commodities)) if (c[key].includes(value)) found.add(name);
    }
  }
  if (found.size === 0) return 'noCommodity';
  if (found.size > 1) return 'mixedCommodity';
  return [...found][0]!;
}

const at7 = (v: number) => Number(v.toFixed(7));

/** A way as an outline, or why it cannot be one. A way is closed when its first and last node are the same node. */
export function outlineOf(cfg: RealDataConfig, country: string, way: OsmWay): Outline | Excluded {
  const geometry = way.geometry ?? [];
  if (way.type !== 'way' || geometry.length === 0) return 'noGeometry';
  const nodes = way.nodes ?? [];
  if (nodes.length < 4 || nodes[0] !== nodes[nodes.length - 1]) return 'notClosed';
  const commodity = commodityOf(cfg, way.tags);
  if (commodity === 'noCommodity' || commodity === 'mixedCommodity') return commodity;
  return { country, commodity, wayId: way.id, ring: geometry.map((p) => [at7(p.lon), at7(p.lat)]) };
}

/** Deterministic 0..1 stream (mulberry32). */
export function seeded(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export const cellOf = (o: Pick<Outline, 'country' | 'commodity'>) => `${o.country} · ${o.commodity}`;

/**
 * Up to perCell outlines from every country × commodity cell, drawn with one seed. Outlines are sorted by way id first,
 * so the draw does not depend on the order Overpass answered in.
 */
export function sample(outlines: readonly Outline[], cfg: RealDataConfig): Outline[] {
  const cells = new Map<string, Outline[]>();
  for (const o of [...outlines].sort((a, b) => a.wayId - b.wayId)) {
    const key = cellOf(o);
    cells.set(key, [...(cells.get(key) ?? []), o]);
  }
  const next = seeded(cfg.sample.seed);
  const out: Outline[] = [];
  for (const key of [...cells.keys()].sort()) {
    const pool = [...cells.get(key)!];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [pool[i], pool[j]] = [pool[j]!, pool[i]!];
    }
    out.push(...pool.slice(0, cfg.sample.perCell));
  }
  return out;
}

/**
 * The outline as a one-plot GeoJSON file, coordinates written at the 7 decimal places OSM stores (a GIS export keeps
 * them; JSON.stringify would drop trailing zeros and make G3 count digits OSM never lost). No OSM tags are copied.
 */
export function geoJsonOf(o: Outline): string {
  const ring = o.ring.map(([lon, lat]) => `[${lon.toFixed(7)},${lat.toFixed(7)}]`).join(',');
  return `{"type":"FeatureCollection","features":[{"type":"Feature","properties":{},"geometry":{"type":"Polygon","coordinates":[[${ring}]]}}]}`;
}
