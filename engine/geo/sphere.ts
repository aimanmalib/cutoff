// Geodesic measures on the WGS 84 ellipsoid, without a library.
// Area: latitudes are mapped to authalic latitudes, then the spherical-excess sum is taken on the authalic sphere, which
// has the ellipsoid's total area (equal-area mapping), so plot areas match ellipsoidal results to well under 0.1 %.
import type { Position, Ring } from '../types.js';

const A = 6378137; // WGS 84 semi-major axis, metres
const F = 1 / 298.257223563; // WGS 84 flattening
const E2 = F * (2 - F);
const E = Math.sqrt(E2);
const E4 = E2 * E2;
const E6 = E4 * E2;
/** Radius of the sphere with the same surface area as the WGS 84 ellipsoid. */
const RQ = A * Math.sqrt((1 + ((1 - E2) / (2 * E)) * Math.log((1 + E) / (1 - E))) / 2);
const RAD = Math.PI / 180;

/** Authalic latitude (radians) from geodetic latitude (radians); series to e⁶ (Snyder 1987, eq. 3-18 inverse form). */
function authalic(phi: number): number {
  return (
    phi -
    (E2 / 3 + (31 * E4) / 180 + (517 * E6) / 5040) * Math.sin(2 * phi) +
    ((23 * E4) / 360 + (251 * E6) / 3780) * Math.sin(4 * phi) -
    ((761 * E6) / 45360) * Math.sin(6 * phi)
  );
}

/** Unsigned area of one ring in square metres. */
export function ringAreaM2(ring: Ring): number {
  const n = ring.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n - 1; i++) {
    const p = ring[i] as Position;
    const q = ring[i + 1] as Position;
    let dl = (q[0] - p[0]) * RAD;
    if (dl > Math.PI) dl -= 2 * Math.PI;
    if (dl < -Math.PI) dl += 2 * Math.PI;
    sum += dl * (2 + Math.sin(authalic(p[1] * RAD)) + Math.sin(authalic(q[1] * RAD)));
  }
  return Math.abs((sum * RQ * RQ) / 2);
}

/** Area of a polygon (outer ring minus holes) in square metres. */
export function polygonAreaM2(rings: readonly Ring[]): number {
  let area = 0;
  rings.forEach((ring, i) => {
    area += i === 0 ? ringAreaM2(ring) : -ringAreaM2(ring);
  });
  return Math.max(0, area);
}

export const M2_PER_HA = 10_000;

/** Great-circle distance in metres (haversine on the authalic sphere; good to about 0.5 % for this use). */
export function distanceM(p: Position, q: Position): number {
  const dphi = (q[1] - p[1]) * RAD;
  const dl = (q[0] - p[0]) * RAD;
  const h = Math.sin(dphi / 2) ** 2 + Math.cos(p[1] * RAD) * Math.cos(q[1] * RAD) * Math.sin(dl / 2) ** 2;
  return 2 * RQ * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Longitude difference folded into [-180, 180]. */
export function lonDelta(a: number, b: number): number {
  let d = a - b;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/**
 * Distance in kilometres from point p to segment a–b, measured in a local equirectangular plane centred on p.
 * Adequate for the tens-of-kilometres decisions of check G7.
 */
export function pointSegmentKm(p: Position, a: Position, b: Position, metresPerDegree: number): number {
  const k = metresPerDegree / 1000;
  const c = Math.cos(p[1] * RAD);
  const ax = lonDelta(a[0], p[0]) * c * k;
  const ay = (a[1] - p[1]) * k;
  const bx = lonDelta(b[0], p[0]) * c * k;
  const by = (b[1] - p[1]) * k;
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len));
  return Math.hypot(ax + t * dx, ay + t * dy);
}
