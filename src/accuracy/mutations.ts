// The failing half of the accuracy corpus (PELAN J6a): every failure reason of PRD §5.3 planted into copies of the valid
// samples (corpus.ts) the way it happens in real exports: a truncated upload, swapped axes, a projected CRS, an outline
// left open, a point standing for a large plot, the wrong country declared, a plot listed twice, and so on.
import type { CheckContext } from '../../engine/index.js';
import { anchorsFor, outsideOutline, textOf, type Kit, type Sample } from './corpus.js';
import { closed, featureCollection, offset, square, type Coords, type FeatureSpec, type LonLat } from './shapes.js';

/** One planted failure: the file, its context and the `check.reason` the engine must report. */
export interface Case {
  readonly id: string;
  readonly expect: string;
  readonly text: string;
  readonly context: CheckContext;
}

type Make = (s: Sample, kit: Kit) => Case | null;

const withFeatures = (s: Sample, features: readonly FeatureSpec[], decimals = s.decimals) => featureCollection(features, decimals);
const only = (s: Sample) => s.features[0] as FeatureSpec;
const swapAll = (c: Coords): Coords => (Array.isArray(c) && typeof c[0] === 'number' ? [c[1], c[0]] : Array.isArray(c) ? c.map(swapAll) : c);
const mapPositions = (c: Coords, f: (p: LonLat) => LonLat): Coords =>
  Array.isArray(c) && typeof c[0] === 'number' ? f(c as LonLat) : Array.isArray(c) ? c.map((x) => mapPositions(x, f)) : c;
const ring = (s: Sample): LonLat[] => s.outline?.ring ?? [];
const polygonOf = (s: Sample, r: readonly LonLat[]): FeatureSpec[] => [{ ...only(s), coordinates: [closed(r)] }];
const R_EARTH = 6378137;
const mercator = ([lon, lat]: LonLat): LonLat => [
  (R_EARTH * lon * Math.PI) / 180,
  R_EARTH * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)),
];
const withProps = (f: FeatureSpec, extra: Record<string, unknown>): FeatureSpec => ({ ...f, properties: { ...f.properties, ...extra } });
const withoutProp = (f: FeatureSpec, key: string): FeatureSpec => {
  const { [key]: _, ...rest } = (f.properties ?? {}) as Record<string, unknown>;
  return { ...f, properties: rest };
};

function plant(s: Sample, expect: string, text: string, context: CheckContext = s.context): Case {
  return { id: `${s.id}:${expect}`, expect, text, context };
}

/** Mutations of a single-polygon sample, keyed by what they plant. */
const ON_POLYGON: Readonly<Record<string, Make>> = {
  'G1.invalidJson': (s) => plant(s, 'G1.invalidJson', textOf(s).trimEnd().slice(0, -2)),
  'G1.notGeoJson': (s) => plant(s, 'G1.notGeoJson', JSON.stringify({ plots: ring(s).map(([lon, lat]) => ({ lat, lon })) })),
  'G1.noFeatures': (s) => plant(s, 'G1.noFeatures', '{"type":"FeatureCollection","features":[]}'),
  'G1.badType': (s) => plant(s, 'G1.badType', withFeatures(s, [{ ...only(s), type: 'LineString', coordinates: closed(ring(s)) }])),
  'G1.badCoordinates': (s) => {
    const [first, ...rest] = closed(ring(s));
    const coords: Coords = [[[first![0].toFixed(s.decimals), first![1].toFixed(s.decimals)], ...rest]];
    return plant(s, 'G1.badCoordinates', withFeatures(s, [{ ...only(s), coordinates: coords }]));
  },
  'G2.outOfRange': (s) => {
    const r = ring(s).map((p, k): LonLat => (k === 1 ? [p[0] < 0 ? p[0] + 360 : p[0] - 360, p[1]] : p));
    return plant(s, 'G2.outOfRange', withFeatures(s, polygonOf(s, r)));
  },
  'G2.projected': (s) => plant(s, 'G2.projected', withFeatures(s, polygonOf(s, ring(s).map(mercator)), 2)),
  // Swapped axes: the engine either sees a latitude beyond ±90 (G2) or finds the swapped plot back in the country (G7).
  swap: (s, kit) => plant(s, swapExpect(s, kit), withFeatures(s, [{ ...only(s), coordinates: swapAll(only(s).coordinates) }])),
  'G3.fewDecimals': (s, kit) => plant(s, 'G3.fewDecimals', withFeatures(s, s.features, kit.cfg.fewDecimals)),
  'G4.hole': (s) => {
    const [cx, cy] = s.anchor;
    const inner = ring(s).map(([x, y]): LonLat => [cx + 0.3 * (x - cx), cy + 0.3 * (y - cy)]).reverse();
    return plant(s, 'G4.hole', withFeatures(s, [{ ...only(s), coordinates: [closed(ring(s)), closed(inner)] }]));
  },
  'G4.tooFew': (s) => plant(s, 'G4.tooFew', withFeatures(s, polygonOf(s, ring(s).slice(0, 2)))),
  'G4.open': (s) => plant(s, 'G4.open', withFeatures(s, [{ ...only(s), coordinates: [ring(s)] }])),
  'G4.duplicateAfterTruncation': (s, kit) => {
    // Two vertices 0.03 m apart that the Information System's six decimals turn into one (moved away from zero, so
    // truncation keeps them in the same micro-degree whatever the sign).
    const r = ring(s);
    const cell = (x: number) => Math.trunc(x * 1e6) / 1e6;
    const at = (k: number): LonLat => [cell(r[1]![0]) + Math.sign(r[1]![0]) * k, cell(r[1]![1]) + Math.sign(r[1]![1]) * k];
    return plant(s, 'G4.duplicateAfterTruncation', withFeatures(s, polygonOf(s, [r[0]!, at(3e-7), at(6e-7), ...r.slice(2)]), kit.cfg.fineDecimals));
  },
  // Two neighbouring vertices exchanged: on a convex outline the edges either side of them always cross.
  'G4.selfCrossing': (s) => {
    const r = [...ring(s)];
    [r[1], r[2]] = [r[2]!, r[1]!];
    return plant(s, 'G4.selfCrossing', withFeatures(s, polygonOf(s, r)));
  },
  // The outline collapsed onto its first vertex (a unit slip: centimetres instead of metres).
  'G4.zeroArea': (s) => {
    const [x, y] = ring(s)[0]!;
    return plant(s, 'G4.zeroArea', withFeatures(s, polygonOf(s, [[x, y], [x + 5e-6, y], [x, y + 5e-6]])));
  },
  'G7.noCountry': (s, kit) => plant(s, 'G7.noCountry', withFeatures(s, [withoutProp(only(s), kit.rules.properties.country)]), { ...s.context, country: '' }),
  'G7.unknownCountry': (s, kit) => {
    const f = withProps(only(s), { [kit.rules.properties.country]: 'ZZ' });
    return plant(s, 'G7.unknownCountry', withFeatures(s, [f]), { ...s.context, country: 'ZZ' });
  },
  // The set declared for the wrong country: the next listed country whose outline is beyond nearKm from the plot.
  'G7.outside': (s, kit) => {
    const list = kit.cfg.countries;
    const start = list.indexOf(s.country);
    for (let k = 1; k < list.length; k++) {
      const other = list[(start + k) % list.length]!;
      if (kit.borders.distanceKm(other, s.anchor) <= kit.rules.border.nearKm * 2) continue;
      const f = withProps(only(s), { [kit.rules.properties.country]: other });
      return plant(s, 'G7.outside', withFeatures(s, [f]), { ...s.context, country: other });
    }
    return null;
  },
  'G9.duplicate': (s) => {
    const r = ring(s);
    const again = [...r.slice(2), ...r.slice(0, 2)].reverse();
    return plant(s, 'G9.duplicate', withFeatures(s, [only(s), ...polygonOf(s, again)]));
  },
  'G10.overlap': (s, kit) => {
    const shift = (s.outline?.radiusM ?? 0) * kit.cfg.overlapShift;
    const moved = ring(s).map((p) => offset(p, shift, 0, kit.rules.metresPerDegree));
    const other = withProps(polygonOf(s, moved)[0]!, { [kit.rules.properties.producer]: 'Another grower (fictional)' });
    return plant(s, 'G10.overlap', withFeatures(s, [only(s), other]));
  },
  'G11.nearLimit': (s, kit) => {
    const { placesPerStatement: max, warnShare } = kit.rules.limits;
    return plant(s, 'G11.nearLimit', textOf(s), { ...s.context, statementPlacesBesides: Math.ceil(max * warnShare) - 1 });
  },
  'G11.overLimit': (s, kit) => plant(s, 'G11.overLimit', textOf(s), { ...s.context, statementPlacesBesides: kit.rules.limits.placesPerStatement }),
  // Traced with a GPS logger: a vertex every metre or so along every edge.
  'G12.dense': (s, kit) => {
    const r = ring(s);
    const perimeter = r.reduce((sum, p, k) => sum + metres(p, r[(k + 1) % r.length]!, kit.rules.metresPerDegree), 0);
    const step = Math.min(kit.cfg.denseSpacingM, perimeter / (kit.rules.dense.minVertices + 20));
    const dense: LonLat[] = [];
    r.forEach((p, k) => {
      const q = r[(k + 1) % r.length]!;
      const parts = Math.max(1, Math.ceil(metres(p, q, kit.rules.metresPerDegree) / step));
      for (let j = 0; j < parts; j++) dense.push([p[0] + ((q[0] - p[0]) * j) / parts, p[1] + ((q[1] - p[1]) * j) / parts]);
    });
    return plant(s, 'G12.dense', withFeatures(s, polygonOf(s, dense), kit.cfg.fineDecimals));
  },
  'G13.noPeriod': (s) => {
    const { productionPeriod: _, ...context } = s.context;
    return plant(s, 'G13.noPeriod', textOf(s), context);
  },
};

/** Mutations of a single-point sample (the point rules G5/G6, and the file-level ones a point file can carry). */
const ON_POINT: Readonly<Record<string, Make>> = {
  'G5.pointTooLarge': (s, kit) => plant(s, 'G5.pointTooLarge', withFeatures(s, [withProps(only(s), { [kit.rules.point.areaProperty]: 4 + (s.pointHa ?? 1) * 10 })])),
  'G5.pointTooSmall': (s, kit) => plant(s, 'G5.pointTooSmall', withFeatures(s, [withProps(only(s), { [kit.rules.point.areaProperty]: 0.00005 })])),
  'G5.areaNotNumber': (s, kit) => plant(s, 'G5.areaNotNumber', withFeatures(s, [withProps(only(s), { [kit.rules.point.areaProperty]: `${s.pointHa} ha` })])),
  'G6.assumedArea': (s, kit) => plant(s, 'G6.assumedArea', withFeatures(s, [withoutProp(only(s), kit.rules.point.areaProperty)])),
  'G6.cattlePoint': (s, kit) => plant(s, 'G6.cattlePoint', textOf(s), { ...s.context, commodity: kit.rules.point.pointOnlyCommodities[0] ?? 'cattle' }),
  'G1.badCoordinates': (s) => {
    const [lon, lat] = s.anchor;
    return plant(s, 'G1.badCoordinates', withFeatures(s, [{ ...only(s), coordinates: [lon.toFixed(s.decimals), lat.toFixed(s.decimals)] }]));
  },
  swap: (s, kit) => plant(s, swapExpect(s, kit), withFeatures(s, [{ ...only(s), coordinates: [s.anchor[1], s.anchor[0]] }])),
  'G2.projected': (s) => plant(s, 'G2.projected', withFeatures(s, [{ ...only(s), coordinates: mercator(s.anchor) }], 2)),
  'G3.fewDecimals': (s, kit) => plant(s, 'G3.fewDecimals', withFeatures(s, s.features, kit.cfg.fewDecimals)),
  'G9.duplicate': (s) => plant(s, 'G9.duplicate', withFeatures(s, [only(s), only(s)])),
};

/** Expected reason when latitude and longitude are exchanged: a latitude beyond ±90 (G2), the plot found back in its
 * country when swapped again (G7), or — when the swapped plot still lies inside the declared country — nothing a file
 * check can see (counted apart as a limit, LIMIT_SWAP). */
export const LIMIT_SWAP = 'limit:swapInsideCountry';
function swapExpect(s: Sample, kit: Kit): string {
  if (Math.abs(s.anchor[0]) > 90) return 'G2.swappedRange';
  return kit.borders.contains(s.country, [s.anchor[1], s.anchor[0]]) ? LIMIT_SWAP : 'G7.swapped';
}

function metres(a: LonLat, b: LonLat, mPerDeg: number): number {
  const k = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((b[0] - a[0]) * k, b[1] - a[1]) * mPerDeg;
}

export function casesFor(s: Sample, kit: Kit): Case[] {
  const table = s.variant === 'polygon' ? ON_POLYGON : s.variant === 'point' ? ON_POINT : {};
  return Object.values(table).flatMap((make) => make(s, kit) ?? []);
}

/** Failures that belong to a country rather than to one plot: near the border, mixed countries, places per product. */
export function countryCases(kit: Kit, country: string, own: readonly Sample[], next: Sample | undefined): Case[] {
  const { rules, cfg } = kit;
  const out: Case[] = [];
  const ctx = own[0]?.context ?? {};
  own.forEach((s, k) => {
    const at = outsideOutline(kit, country, cfg.nearBorderKm);
    const text = featureCollection([{ type: 'Polygon', coordinates: [closed(square(at, 80, rules.metresPerDegree))], properties: {} }], rules.decimals);
    out.push({ id: `${country}-${k}:G7.nearBorder`, expect: 'G7.nearBorder', text, context: s.context });
  });
  const first = own.find((s) => s.variant === 'polygon');
  if (first && next) {
    const a = { ...first.features[0]!, properties: { ...first.features[0]!.properties, [rules.properties.country]: country } };
    const b = { ...next.features[0]!, properties: { ...next.features[0]!.properties, [rules.properties.country]: next.country } };
    out.push({ id: `${country}+${next.country}:G8.mixedCountries`, expect: 'G8.mixedCountries', text: featureCollection([a, b], rules.decimals), context: ctx });
  }
  const anchor = anchorsFor(kit, country, 1)[0]!;
  const grid = (n: number) => {
    const side = Math.ceil(Math.sqrt(n));
    return Array.from({ length: n }, (_, k): FeatureSpec => ({
      type: 'Point',
      coordinates: [anchor[0] + (k % side) * cfg.pointGridDeg, anchor[1] + Math.floor(k / side) * cfg.pointGridDeg],
      properties: { [rules.point.areaProperty]: 1 },
    }));
  };
  const { placesPerProduct: max, warnShare } = rules.limits;
  out.push({ id: `${country}:G11.nearLimit.places`, expect: 'G11.nearLimit', text: featureCollection(grid(Math.ceil(max * warnShare)), rules.decimals), context: ctx });
  out.push({ id: `${country}:G11.overLimit.places`, expect: 'G11.overLimit', text: featureCollection(grid(max + 1), rules.decimals), context: ctx });
  return out;
}
