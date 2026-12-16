// The valid half of the accuracy corpus (PELAN J6a): SYNTHETIC plot files that a careful operator would upload, drawn
// with a seed inside the producing countries listed in config/accuracy.json. None of them should come back Blocked.
import type { BorderData } from '../../engine/borders.js';
import type { Borders, CheckContext } from '../../engine/index.js';
import { between, closed, ellipsePlot, featureCollection, offset, pick, square, type FeatureSpec, type LonLat, type Outline, type Rng } from './shapes.js';

export interface AccuracyConfig {
  readonly seed: number;
  readonly countries: readonly string[];
  readonly anchorsPerCountry: number;
  readonly interiorMarginKm: number;
  readonly polygonHa: readonly [number, number];
  readonly pointHa: readonly [number, number];
  readonly cattlePointHa: readonly [number, number];
  readonly vertices: readonly [number, number];
  readonly aspect: readonly [number, number];
  readonly fineDecimals: number;
  readonly fewDecimals: number;
  readonly neighbourSideM: number;
  readonly multiGapM: number;
  readonly overlapShift: number;
  readonly denseSpacingM: number;
  readonly borderEdgeKm: readonly [number, number];
  readonly nearBorderKm: readonly [number, number];
  readonly pointGridDeg: number;
  readonly productionPeriod: { readonly start: string; readonly end: string };
}

/** What the corpus needs from config/rules.json → geometry. */
export interface CorpusRules {
  readonly decimals: number;
  readonly metresPerDegree: number;
  readonly commodities: readonly string[];
  readonly point: { readonly areaProperty: string; readonly pointOnlyCommodities: readonly string[] };
  readonly properties: { readonly country: string; readonly producer: string; readonly place: string };
  readonly border: { readonly toleranceKm: number; readonly nearKm: number };
  readonly limits: { readonly placesPerProduct: number; readonly placesPerStatement: number; readonly warnShare: number };
  readonly dense: { readonly minVertices: number; readonly maxMedianEdgeM: number };
  readonly overlap: { readonly minShare: number };
}

export interface Kit {
  readonly cfg: AccuracyConfig;
  readonly rules: CorpusRules;
  readonly borders: Borders;
  readonly data: BorderData;
  readonly r: Rng;
}

export const VARIANTS = ['polygon', 'polygon-cw', 'polygon-fine', 'multipolygon', 'point', 'point-no-area', 'cattle-point', 'neighbours', 'border-edge'] as const;
export type Variant = (typeof VARIANTS)[number];

export interface Sample {
  readonly id: string;
  readonly variant: Variant;
  readonly country: string;
  readonly anchor: LonLat;
  readonly features: readonly FeatureSpec[];
  readonly decimals: number;
  readonly context: CheckContext;
  /** Single-polygon samples: the outline the mutations start from. */
  readonly outline?: Outline;
  /** Single-point samples: the declared area in hectares. */
  readonly pointHa?: number;
}

export const textOf = (s: Pick<Sample, 'features' | 'decimals'>) => featureCollection(s.features, s.decimals);

const ALL_DIRECTIONS: readonly LonLat[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]];

function bbox(rings: readonly (readonly (readonly number[])[])[]): [number, number, number, number] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of rings[0] ?? []) {
    x0 = Math.min(x0, p[0] as number); x1 = Math.max(x1, p[0] as number);
    y0 = Math.min(y0, p[1] as number); y1 = Math.max(y1, p[1] as number);
  }
  return [x0, y0, x1, y1];
}

/** The country's largest outline polygon (the mainland), so anchors do not land on small islands. */
function mainland(kit: Kit, country: string) {
  const polys = kit.data.countries[country];
  if (!polys || polys.length === 0) throw new Error(`accuracy: no boundary for ${country}`);
  const size = (rings: (typeof polys)[number]) => { const [a, b, c, d] = bbox(rings); return (c - a) * (d - b); };
  return [...polys].sort((a, b) => size(b) - size(a))[0]!;
}

/** Points inside the country with the whole interior margin around them inside as well. */
export function anchorsFor(kit: Kit, country: string, count: number): LonLat[] {
  const [x0, y0, x1, y1] = bbox(mainland(kit, country));
  const margin = kit.cfg.interiorMarginKm * 1000;
  const out: LonLat[] = [];
  for (let tries = 0; out.length < count; tries++) {
    if (tries > 20_000) throw new Error(`accuracy: no interior anchor found in ${country}`);
    const p: LonLat = [x0 + (x1 - x0) * kit.r(), y0 + (y1 - y0) * kit.r()];
    const around = ALL_DIRECTIONS.map(([e, n]) => offset(p, e * margin, n * margin, kit.rules.metresPerDegree));
    if ([p, ...around].every((q) => kit.borders.contains(country, q))) out.push(p);
  }
  return out;
}

/**
 * A point whose distance OUTSIDE the country's outline lies in [minKm, maxKm]: found by stepping out from outline
 * vertices. Used for plots the coarse boundary data puts just outside (pass) or near the border (review).
 */
export function outsideOutline(kit: Kit, country: string, [minKm, maxKm]: readonly [number, number]): LonLat {
  const ring = mainland(kit, country)[0] ?? [];
  for (let tries = 0; tries < 5_000; tries++) {
    const v = pick(kit.r, ring);
    const [e, n] = pick(kit.r, ALL_DIRECTIONS);
    const km = between(kit.r, [minKm, maxKm]);
    const p = offset([v[0] as number, v[1] as number], e * km * 1000, n * km * 1000, kit.rules.metresPerDegree);
    const d = kit.borders.distanceKm(country, p);
    if (d >= minKm && d <= maxKm) return p;
  }
  throw new Error(`accuracy: no point ${minKm}–${maxKm} km outside ${country}`);
}

function plotCommodity(kit: Kit): string {
  return pick(kit.r, kit.rules.commodities.filter((c) => !kit.rules.point.pointOnlyCommodities.includes(c)));
}

function baseContext(kit: Kit, country: string, commodity: string, supplier: string): CheckContext {
  return { commodity, country, supplier, productionPeriod: { ...kit.cfg.productionPeriod } };
}

function outline(kit: Kit, at: LonLat): Outline {
  const { cfg, rules } = kit;
  const n = Math.round(between(kit.r, cfg.vertices));
  return ellipsePlot(kit.r, at, between(kit.r, cfg.polygonHa), n, between(kit.r, cfg.aspect), rules.metresPerDegree);
}

/** Every valid sample of one anchor (and one border-edge sample beside it). */
export function validSamples(kit: Kit, country: string, anchor: LonLat, n: number): Sample[] {
  const { rules, cfg } = kit;
  const id = (v: Variant) => `${country}-${n}-${v}`;
  const props = (place: string, extra: Record<string, unknown> = {}) => ({
    [rules.properties.place]: place,
    ...(n % 2 === 0 ? { [rules.properties.country]: country } : {}),
    ...extra,
  });
  const supplier = `Supplier ${country}${n} (fictional)`;
  const ctx = (commodity = plotCommodity(kit)) => baseContext(kit, country, commodity, supplier);
  const poly = (o: Outline) => [closed(o.ring)];
  const main = outline(kit, anchor);
  const second = outline(kit, offset(anchor, cfg.multiGapM, cfg.multiGapM, rules.metresPerDegree));
  const pointHa = Math.round(between(kit.r, cfg.pointHa) * 100) / 100;
  const cattleHa = Math.round(between(kit.r, cfg.cattlePointHa) * 10) / 10;
  const side = cfg.neighbourSideM;
  const cells = [0, 1, 2].map((k) => square(offset(anchor, k * side, 0, rules.metresPerDegree), side, rules.metresPerDegree));
  const edge = outsideOutline(kit, country, cfg.borderEdgeKm);
  const place = `DEMO-${country}-${n}`;
  const area = rules.point.areaProperty;
  return [
    { id: id('polygon'), variant: 'polygon', country, anchor, decimals: rules.decimals, context: ctx(), outline: main,
      features: [{ type: 'Polygon', coordinates: poly(main), properties: props(place) }] },
    { id: id('polygon-cw'), variant: 'polygon-cw', country, anchor, decimals: rules.decimals, context: ctx(),
      features: [{ type: 'Polygon', coordinates: [closed([...main.ring].reverse())], properties: props(place) }] },
    { id: id('polygon-fine'), variant: 'polygon-fine', country, anchor, decimals: cfg.fineDecimals, context: ctx(),
      features: [{ type: 'Polygon', coordinates: poly(main), properties: props(place) }] },
    { id: id('multipolygon'), variant: 'multipolygon', country, anchor, decimals: rules.decimals, context: ctx(),
      features: [{ type: 'MultiPolygon', coordinates: [poly(main), poly(second)], properties: props(place) }] },
    { id: id('point'), variant: 'point', country, anchor, decimals: rules.decimals, context: ctx(), pointHa,
      features: [{ type: 'Point', coordinates: anchor, properties: props(place, { [area]: pointHa }) }] },
    { id: id('point-no-area'), variant: 'point-no-area', country, anchor, decimals: rules.decimals, context: ctx(),
      features: [{ type: 'Point', coordinates: anchor, properties: props(place) }] },
    { id: id('cattle-point'), variant: 'cattle-point', country, anchor, decimals: rules.decimals,
      context: ctx(rules.point.pointOnlyCommodities[0] ?? 'cattle'),
      features: [{ type: 'Point', coordinates: anchor, properties: props(place, { [area]: cattleHa }) }] },
    { id: id('neighbours'), variant: 'neighbours', country, anchor, decimals: rules.decimals, context: ctx(),
      features: cells.map((c, k) => ({ type: 'Polygon', coordinates: [closed(c)],
        properties: props(`${place}-${k + 1}`, { [rules.properties.producer]: `Grower ${k + 1} (fictional)` }) })) },
    { id: id('border-edge'), variant: 'border-edge', country, anchor: edge, decimals: rules.decimals, context: ctx(),
      features: [{ type: 'Polygon', coordinates: [closed(square(edge, 60, rules.metresPerDegree))], properties: props(place) }] },
  ];
}
