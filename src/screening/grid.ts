// Turns a plot box into one GetMap request: pad, round outward to the grid, size the image so one pixel ≈ targetPixelM,
// capped at maxImagePx per side (larger plots get a coarser effective resolution, reported as metresPerPixel).
import type { LatLonBox } from './wms.js';

export interface GridRules {
  gridDeg: number;
  padM: number;
  targetPixelM: number;
  maxImagePx: number;
}

export interface TilePlan {
  bbox: LatLonBox;
  width: number;
  height: number;
  /** Coarser of the two pixel sides, in metres. */
  metresPerPixel: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Grid steps are decimal; snapping through a fixed number of digits keeps 5.5 from becoming 5.499999999.
const snap = (v: number, grid: number, dir: 'down' | 'up') => {
  const steps = v / grid;
  const n = dir === 'down' ? Math.floor(steps + 1e-9) : Math.ceil(steps - 1e-9);
  return Number((n * grid).toFixed(9));
};

export function planTile(box: LatLonBox, rules: GridRules, metresPerDegree: number): TilePlan {
  const midLat = (box.minLat + box.maxLat) / 2;
  const cos = Math.max(Math.cos((midLat * Math.PI) / 180), 1e-6);
  const padLat = rules.padM / metresPerDegree;
  const padLon = rules.padM / (metresPerDegree * cos);
  const bbox: LatLonBox = {
    minLat: clamp(snap(box.minLat - padLat, rules.gridDeg, 'down'), -90, 90),
    maxLat: clamp(snap(box.maxLat + padLat, rules.gridDeg, 'up'), -90, 90),
    minLon: clamp(snap(box.minLon - padLon, rules.gridDeg, 'down'), -180, 180),
    maxLon: clamp(snap(box.maxLon + padLon, rules.gridDeg, 'up'), -180, 180),
  };
  const heightM = (bbox.maxLat - bbox.minLat) * metresPerDegree;
  const widthM = (bbox.maxLon - bbox.minLon) * metresPerDegree * cos;
  const width = clamp(Math.ceil(widthM / rules.targetPixelM - 1e-9), 1, rules.maxImagePx);
  const height = clamp(Math.ceil(heightM / rules.targetPixelM - 1e-9), 1, rules.maxImagePx);
  return { bbox, width, height, metresPerPixel: Math.max(widthM / width, heightM / height) };
}
