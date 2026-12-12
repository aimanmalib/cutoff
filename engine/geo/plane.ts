// Planar helpers in degree space: point-in-polygon, bounding boxes, and the sampled overlap share used by check G10.
import type { PolygonRings, Position, Ring } from '../types.js';

export interface Box {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export function boxOf(rings: readonly Ring[]): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ring of rings) {
    for (const p of ring) {
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    }
  }
  return { minX, minY, maxX, maxY };
}

export const boxesMeet = (a: Box, b: Box): boolean =>
  a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;

/** Even-odd ray test over every ring of one polygon, so holes count as outside. */
export function inPolygon(p: Position, rings: PolygonRings): boolean {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i] as Position;
      const b = ring[j] as Position;
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
  }
  return inside;
}

export const inAny = (p: Position, polygons: readonly PolygonRings[]): boolean => polygons.some((poly) => inPolygon(p, poly));

/**
 * Share of the smaller of two plots that the other one covers, estimated on a grid×grid lattice of cell centres over
 * the box both plots share. Deterministic; at the default 64×64 lattice the error is well below the 5 % threshold.
 */
export function overlapShare(a: readonly PolygonRings[], b: readonly PolygonRings[], grid: number): number {
  const ba = boxOf(a.flat());
  const bb = boxOf(b.flat());
  if (!boxesMeet(ba, bb)) return 0;
  const common: Box = {
    minX: Math.max(ba.minX, bb.minX),
    minY: Math.max(ba.minY, bb.minY),
    maxX: Math.min(ba.maxX, bb.maxX),
    maxY: Math.min(ba.maxY, bb.maxY),
  };
  const both = countInside(common, grid, (p) => inAny(p, a) && inAny(p, b));
  if (both === 0) return 0;
  const cell = ((common.maxX - common.minX) * (common.maxY - common.minY)) / (grid * grid);
  const smaller = Math.min(planarArea(a), planarArea(b));
  return smaller === 0 ? 0 : Math.min(1, (both * cell) / smaller);
}

function countInside(box: Box, grid: number, test: (p: Position) => boolean): number {
  const dx = (box.maxX - box.minX) / grid;
  const dy = (box.maxY - box.minY) / grid;
  let count = 0;
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      if (test([box.minX + (i + 0.5) * dx, box.minY + (j + 0.5) * dy])) count++;
    }
  }
  return count;
}

/** Shoelace area in square degrees (outer minus holes); only used as a ratio between nearby plots. */
export function planarArea(polygons: readonly PolygonRings[]): number {
  let total = 0;
  for (const poly of polygons) {
    poly.forEach((ring, k) => {
      let s = 0;
      for (let i = 0; i < ring.length - 1; i++) {
        const p = ring[i] as Position;
        const q = ring[i + 1] as Position;
        s += p[0] * q[1] - q[0] * p[1];
      }
      total += (k === 0 ? 1 : -1) * Math.abs(s / 2);
    });
  }
  return total;
}
