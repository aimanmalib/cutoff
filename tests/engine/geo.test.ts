import { describe, expect, it } from 'vitest';
import { canonicalRing, decimalsOf, distanceM, inPolygon, overlapShare, polygonAreaM2, ringAreaM2, selfCrossing, truncate } from '../../engine/index.js';
import { repeatedVertex } from '../../engine/geo/ring.js';
import type { Position, Ring } from '../../engine/index.js';

const square = (x: number, y: number, d: number): Position[] => [[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]];

describe('geodesic area', () => {
  // Reference values: exact WGS 84 ellipsoid area of a 0.01° latitude–longitude cell, b²·Δλ/2·(q(φ2) − q(φ1)).
  it('matches the ellipsoid for a 0.01° cell at the equator (123.0907 ha)', () => {
    expect(ringAreaM2(square(0, 0, 0.01)) / 1e4).toBeCloseTo(123.0907, 3);
  });

  it('shrinks with latitude: a 0.01° cell at 60° N is 62.1587 ha', () => {
    const ha = ringAreaM2(square(10, 60, 0.01)) / 1e4;
    expect(ha).toBeCloseTo(62.1587, 3);
  });

  it('does not depend on ring direction', () => {
    const r = square(101.5, 3.1, 0.001);
    expect(ringAreaM2([...r].reverse())).toBeCloseTo(ringAreaM2(r), 6);
  });

  it('subtracts holes', () => {
    const outer = square(0, 0, 0.02);
    const hole = square(0.005, 0.005, 0.01);
    expect(polygonAreaM2([outer, hole])).toBeCloseTo(ringAreaM2(outer) - ringAreaM2(hole), 3);
  });

  it('handles a plot that crosses the antimeridian', () => {
    const r: Position[] = [[179.995, 0], [-179.995, 0], [-179.995, 0.01], [179.995, 0.01], [179.995, 0]];
    expect(ringAreaM2(r) / 1e4).toBeCloseTo(123.0907, 3);
  });

  it('measures great-circle distance (1° of latitude ≈ 111.2 km)', () => {
    expect(distanceM([0, 0], [0, 1]) / 1000).toBeCloseTo(111.2, 0);
  });
});

describe('truncation to six decimals', () => {
  it('cuts toward zero like the Information System', () => {
    expect(truncate(-5.8227391234, 6)).toBe(-5.822739);
    expect(truncate(144.2567074567, 6)).toBe(144.256707);
  });

  it('keeps a value that already has six decimals', () => {
    expect(truncate(0.000001, 6)).toBe(0.000001);
    expect(truncate(-49.004616, 6)).toBe(-49.004616);
  });

  it('finds two vertices that become one after truncation (official example)', () => {
    const ring: Ring = [[144.2567071234, -5.8227391234], [144.2567074567, -5.8227394567], [144.26, -5.83], [144.25, -5.83], [144.2567071234, -5.8227391234]]
      .map((p) => [truncate(p[0]!, 6), truncate(p[1]!, 6)] as Position);
    expect(repeatedVertex(ring)).toBe(1);
  });
});

describe('self-crossing', () => {
  it('passes a simple square', () => {
    expect(selfCrossing(square(0, 0, 1))).toBeNull();
  });

  it('passes a concave L shape', () => {
    const l: Position[] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2], [0, 0]];
    expect(selfCrossing(l)).toBeNull();
  });

  it('finds a figure-eight', () => {
    const bow: Position[] = [[0, 0], [1, 1], [1, 0], [0, 1], [0, 0]];
    expect(selfCrossing(bow)).toEqual([0, 2]);
  });

  it('finds a side that folds back over the previous one', () => {
    const fold: Position[] = [[0, 0], [2, 0], [1, 0], [1, 1], [0, 0]];
    expect(selfCrossing(fold)).not.toBeNull();
  });

  it('finds a ring that touches itself at a vertex', () => {
    const touch: Position[] = [[0, 0], [2, 0], [1, 1], [2, 2], [0, 2], [1, 1], [0, 0]];
    expect(selfCrossing(touch)).not.toBeNull();
  });
});

describe('canonical ring', () => {
  it('ignores start vertex and direction', () => {
    const a: Position[] = [[0, 0], [1, 0], [1, 1], [0, 0]];
    const b: Position[] = [[1, 1], [0, 0], [1, 0], [1, 1]];
    const c: Position[] = [[0, 0], [1, 1], [1, 0], [0, 0]];
    expect(canonicalRing(b)).toBe(canonicalRing(a));
    expect(canonicalRing(c)).toBe(canonicalRing(a));
  });

  it('tells different rings apart', () => {
    expect(canonicalRing(square(0, 0, 1))).not.toBe(canonicalRing(square(0, 0, 2)));
  });
});

describe('planar tests', () => {
  it('treats a hole as outside', () => {
    const rings = [square(0, 0, 4), square(1, 1, 2)];
    expect(inPolygon([0.5, 0.5], rings)).toBe(true);
    expect(inPolygon([2, 2], rings)).toBe(false);
  });

  it('estimates the overlap share of the smaller plot', () => {
    expect(overlapShare([[square(0, 0, 0.01)]], [[square(0.005, 0, 0.01)]], 64)).toBeCloseTo(0.5, 2);
    expect(overlapShare([[square(0, 0, 0.01)]], [[square(0.02, 0, 0.01)]], 64)).toBe(0);
    expect(overlapShare([[square(0, 0, 0.01)]], [[square(0.0025, 0.0025, 0.005)]], 64)).toBeCloseTo(1, 2);
  });
});

describe('decimals as written', () => {
  it.each([
    ['101.500000', 6],
    ['-49.004616', 6],
    ['3.1', 1],
    ['12', 0],
    ['1.5e-3', 4],
    ['2E+2', 0],
  ])('%s has %i decimals', (text, n) => {
    expect(decimalsOf(text)).toBe(n);
  });
});
