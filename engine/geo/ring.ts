// Ring tests for check G4 (RFC 7946 §3.1.6 and the Information System's list of rejected shapes).
import type { Position, Ring } from '../types.js';

/** True when a ring has at least four positions and its first and last positions are identical (altitude ignored). */
export function ringIsClosed(ring: Ring): boolean {
  if (ring.length < 4) return false;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first === undefined || last === undefined) return false;
  return first[0] === last[0] && first[1] === last[1];
}

/** Cuts a coordinate to `decimals` digits toward zero, as the Information System does before storing. */
export function truncate(value: number, decimals: number): number {
  const f = 10 ** decimals;
  // The small nudge keeps values such as 0.000001 (stored as 9.99…e-7) from losing their last digit.
  const scaled = value * f + Math.sign(value) * 1e-7;
  return Math.trunc(scaled) / f;
}

export function truncateRing(ring: Ring, decimals: number): Position[] {
  return ring.map((p) => [truncate(p[0], decimals), truncate(p[1], decimals)] as Position);
}

/** Index of the first vertex equal to the one before it (closing vertex excluded), or -1. */
export function repeatedVertex(ring: Ring): number {
  for (let i = 1; i < ring.length - 1; i++) {
    const p = ring[i - 1] as Position;
    const q = ring[i] as Position;
    if (p[0] === q[0] && p[1] === q[1]) return i;
  }
  return -1;
}

const orient = (a: Position, b: Position, c: Position): number =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

const onSegment = (a: Position, b: Position, p: Position): boolean =>
  Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);

/** True when closed segments a–b and c–d share at least one point. */
export function segmentsTouch(a: Position, b: Position, c: Position, d: Position): boolean {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true;
  return (
    (o1 === 0 && onSegment(a, b, c)) ||
    (o2 === 0 && onSegment(a, b, d)) ||
    (o3 === 0 && onSegment(c, d, a)) ||
    (o4 === 0 && onSegment(c, d, b))
  );
}

/**
 * First pair of non-adjacent edges that touch or cross, as edge indices, or null. Covers figure-eights, folded sides and
 * a ring that runs back over itself. Sweep over edges sorted by their west end, so typical rings cost far less than n².
 */
export function selfCrossing(ring: Ring): [number, number] | null {
  const n = ring.length - 1; // edges of a closed ring
  if (n < 3) return null;
  const edges = Array.from({ length: n }, (_, i) => {
    const a = ring[i] as Position;
    const b = ring[i + 1] as Position;
    return { i, a, b, minX: Math.min(a[0], b[0]), maxX: Math.max(a[0], b[0]) };
  }).sort((p, q) => p.minX - q.minX);
  for (let s = 0; s < edges.length; s++) {
    const e = edges[s]!;
    for (let t = s + 1; t < edges.length; t++) {
      const f = edges[t]!;
      if (f.minX > e.maxX) break;
      const gap = Math.abs(e.i - f.i);
      if (gap === 1 || gap === n - 1) {
        // Neighbours share one vertex by construction; they are only wrong when they fold back over each other.
        const shared = gap === 1 ? Math.max(e.i, f.i) : 0;
        const first = gap === 1 ? Math.min(e.i, f.i) : n - 1;
        const p = ring[first] as Position;
        const v = ring[shared] as Position;
        const q = ring[(shared + 1) % (n + 1)] as Position;
        if (orient(p, v, q) === 0 && (q[0] - v[0]) * (p[0] - v[0]) + (q[1] - v[1]) * (p[1] - v[1]) > 0) return [first, shared];
        continue;
      }
      if (segmentsTouch(e.a, e.b, f.a, f.b)) return [Math.min(e.i, f.i), Math.max(e.i, f.i)];
    }
  }
  return null;
}

/** Ring with a canonical start and direction, so the same outline written differently compares equal (check G9). */
export function canonicalRing(ring: Ring): string {
  const open = ring.slice(0, -1).map((p) => `${p[0]},${p[1]}`);
  if (open.length === 0) return '';
  const forward = fromSmallest(open);
  const backward = fromSmallest([...open].reverse());
  return forward < backward ? forward : backward;
}

/** Joins the items starting at the smallest one (first occurrence). Linear, unlike trying every rotation. */
function fromSmallest(items: string[]): string {
  let start = 0;
  items.forEach((s, i) => {
    if (s < (items[start] as string)) start = i;
  });
  return [...items.slice(start), ...items.slice(0, start)].join(';');
}
