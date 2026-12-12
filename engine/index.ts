// Cutoff geometry engine: pure TypeScript, no Forge or browser dependency, shared by the Jira app and the demo site.
// Each check (G1–G13, docs/PRD-codegeist-2026.md §5.3) lands here as its own module in slice C4; thresholds come from
// config/rules.json, never from code.

/** A GeoJSON position: [longitude, latitude] (RFC 7946 §3.1.1), optional altitude ignored. */
export type Position = readonly [number, number, ...number[]];

/** A linear ring: the first and last positions must be equal (RFC 7946 §3.1.6). */
export type Ring = readonly Position[];

/** True when a ring has at least four positions and its first and last positions are identical. */
export function ringIsClosed(ring: Ring): boolean {
  if (ring.length < 4) return false;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first === undefined || last === undefined) return false;
  return first[0] === last[0] && first[1] === last[1];
}
