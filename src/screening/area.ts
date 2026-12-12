// What part of the ground a plot screens: its polygons (holes kept, D23), or a circle around each point.
// A point with a numeric Area > 0 uses that many hectares; without one it uses geometry.point.defaultHa and is labelled
// «assumed N ha buffer» (PRD §5.4, GeoJSON File Description). Values come from config/rules.json, not code.
import type { Plot, PolygonRings } from '../../engine/index.js';
import type { LatLonBox } from './wms.js';

export interface PointRules {
  defaultHa: number;
  areaProperty: string;
}

export interface Circle {
  lon: number;
  lat: number;
  radiusM: number;
}

export interface ScreeningArea {
  polygons: readonly PolygonRings[];
  circles: readonly Circle[];
  /** Hectares assumed for points without an Area; null when nothing was assumed. */
  assumedHa: number | null;
}

const statedHa = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null);

export const radiusForHa = (ha: number): number => Math.sqrt((ha * 10_000) / Math.PI);

/** The screening area of one plot, or null when the plot has no usable geometry to screen. */
export function screeningArea(plot: Plot, point: PointRules): ScreeningArea | null {
  if (plot.malformed) return null;
  if (plot.kind === 'polygon' && plot.polygons.length > 0) return { polygons: plot.polygons, circles: [], assumedHa: null };
  if (plot.kind !== 'point' || plot.points.length === 0) return null;
  const stated = statedHa(plot.properties[point.areaProperty]);
  const ha = stated ?? point.defaultHa;
  const radiusM = radiusForHa(ha);
  return { polygons: [], circles: plot.points.map((p) => ({ lon: p[0], lat: p[1], radiusM })), assumedHa: stated === null ? ha : null };
}

/** Tight lat/lon box around the area. */
export function areaBox(area: ScreeningArea, metresPerDegree: number): LatLonBox {
  let minLat = Infinity;
  let minLon = Infinity;
  let maxLat = -Infinity;
  let maxLon = -Infinity;
  const take = (lon: number, lat: number) => {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  };
  for (const poly of area.polygons) for (const ring of poly) for (const p of ring) take(p[0], p[1]);
  for (const c of area.circles) {
    const dLat = c.radiusM / metresPerDegree;
    const dLon = c.radiusM / (metresPerDegree * Math.cos((c.lat * Math.PI) / 180));
    take(c.lon - dLon, c.lat - dLat);
    take(c.lon + dLon, c.lat + dLat);
  }
  return { minLat, minLon, maxLat, maxLon };
}
