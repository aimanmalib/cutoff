// Shape guards for geometry that arrives from Custom UI (resolver payloads). No Node imports: Custom UI type-checks it too.
import type { PolygonRings, Position } from '../engine/index.js';

export const isLonLat = (p: unknown): p is Position =>
  Array.isArray(p) &&
  p.length >= 2 &&
  typeof p[0] === 'number' &&
  typeof p[1] === 'number' &&
  Number.isFinite(p[0]) &&
  Number.isFinite(p[1]) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 90;

const isRing = (r: unknown): r is Position[] => Array.isArray(r) && r.length >= 4 && r.every(isLonLat);
export const isPolygon = (p: unknown): p is PolygonRings => Array.isArray(p) && p.length >= 1 && p.every(isRing);
