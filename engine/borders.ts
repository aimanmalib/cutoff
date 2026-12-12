// Country outlines for check G7 (Natural Earth 1:50m, simplified by scripts/jana-sempadan.mjs into data/borders-ne50m.json).
// The engine receives the data as an argument, so the site can load it lazily and tests can pass a tiny fixture.
import { pointSegmentKm } from './geo/sphere.js';
import { boxOf, inPolygon, type Box } from './geo/plane.js';
import type { PolygonRings, Position } from './types.js';

export interface BorderData {
  readonly version?: string;
  readonly countries: Readonly<Record<string, readonly PolygonRings[]>>;
}

interface Indexed {
  readonly rings: PolygonRings;
  readonly box: Box;
}

export class Borders {
  private readonly index = new Map<string, Indexed[]>();

  constructor(
    private readonly data: BorderData,
    private readonly metresPerDegree: number,
  ) {}

  has(code: string): boolean {
    return Object.hasOwn(this.data.countries, code);
  }

  private polygons(code: string): Indexed[] {
    let list = this.index.get(code);
    if (!list) {
      list = (this.data.countries[code] ?? []).map((rings) => ({ rings, box: boxOf(rings) }));
      this.index.set(code, list);
    }
    return list;
  }

  contains(code: string, p: Position): boolean {
    return this.polygons(code).some(
      ({ rings, box }) => p[0] >= box.minX && p[0] <= box.maxX && p[1] >= box.minY && p[1] <= box.maxY && inPolygon(p, rings),
    );
  }

  /** Kilometres from p to the nearest edge of the country's outline (0 when inside). */
  distanceKm(code: string, p: Position): number {
    if (this.contains(code, p)) return 0;
    let best = Infinity;
    for (const { rings } of this.polygons(code)) {
      for (const ring of rings) {
        for (let i = 0; i < ring.length - 1; i++) {
          const d = pointSegmentKm(p, ring[i] as Position, ring[i + 1] as Position, this.metresPerDegree);
          if (d < best) best = d;
        }
      }
    }
    return best;
  }
}
