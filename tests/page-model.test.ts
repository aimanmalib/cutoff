// Pure logic of the Cutoff page (static/page/src/model.ts): what the engine is told, which plots go to the resolver,
// how shares and templates are written, and the frame the map draws in.
import { describe, expect, it } from 'vitest';
import rules from '../config/rules.json' with { type: 'json' };
import {
  EXAMPLE,
  checkText,
  contextOf,
  fill,
  formatShare,
  pathOf,
  plotBox,
  pointRadiusM,
  projector,
  screenRequestOf,
  EMPTY_META,
  INVOKE_MAX_BYTES,
} from '../static/page/src/model.js';

describe('contextOf', () => {
  it('trims, upper-cases the country and leaves out empty fields', () => {
    expect(contextOf(EMPTY_META)).toEqual({});
    expect(contextOf({ supplier: ' Coop A ', commodity: 'cocoa', country: 'ci', periodStart: '2026-01-01', periodEnd: '' })).toEqual({
      supplier: 'Coop A',
      commodity: 'cocoa',
      country: 'CI',
      productionPeriod: { start: '2026-01-01' },
    });
  });
});

describe('the example plot set', () => {
  it('is checked in the browser with no blocked plot, and every plot can be screened', () => {
    const { report, plots } = checkText(EXAMPLE, { ...EMPTY_META, commodity: 'cocoa', country: 'CI' });
    expect(report.plots.length).toBe(plots.size);
    expect(report.plots.length).toBeGreaterThanOrEqual(2);
    for (const p of report.plots) {
      expect(p.outcome).not.toBe('blocked');
      expect(screenRequestOf(plots.get(p.index)!, p.outcome)).not.toBeNull();
    }
  });
});

describe('screenRequestOf', () => {
  const { report, plots } = checkText(EXAMPLE, EMPTY_META);
  const poly = plots.get(0)!;
  const point = plots.get(1)!;

  it('sends only the normalised geometry of one plot', () => {
    expect(screenRequestOf(poly, 'pass')).toEqual({ index: 0, kind: 'polygon', polygons: poly.polygons });
    expect(screenRequestOf(point, 'pass')).toEqual({ index: 1, kind: 'point', points: point.points, areaHa: null });
    expect(report.plots).toHaveLength(2);
  });

  it('does not screen a blocked plot or a request over the front-end invoke limit', () => {
    expect(screenRequestOf(poly, 'blocked')).toBeNull();
    const huge = { ...poly, polygons: [[Array.from({ length: Math.ceil(INVOKE_MAX_BYTES / 20) }, () => [-7.123456, 5.123456] as const)]] };
    expect(screenRequestOf(huge, 'pass')).toBeNull();
  });

  it('nothing pasted is blocked by G1 and gives no plots', () => {
    const empty = checkText('{', EMPTY_META);
    expect(empty.report.outcome).toBe('blocked');
    expect(empty.plots.size).toBe(0);
  });
});

describe('formatting', () => {
  it('writes the forest share as a whole per cent, one decimal under 1 %, and 0 for none', () => {
    expect(formatShare(0.2883)).toBe('29');
    expect(formatShare(0.004)).toBe('0.4');
    expect(formatShare(0)).toBe('0');
    expect(formatShare(1)).toBe('100');
  });

  it('fills placeholders and keeps unknown ones visible', () => {
    expect(fill('{share} % forest {x}', { share: 29 })).toBe('29 % forest {x}');
  });
});

describe('map frame', () => {
  it('projects north up into the frame and closes every ring', () => {
    const { plots } = checkText(EXAMPLE, EMPTY_META);
    const plot = plots.get(0)!;
    const box = plotBox(plot, 0)!;
    const project = projector(box, 100, 50);
    expect(project(box.minLon, box.maxLat)).toEqual([0, 0]);
    expect(project(box.maxLon, box.minLat)).toEqual([100, 50]);
    expect(pathOf(plot, project)).toMatch(/^M[\d.]+ [\d.]+( L[\d.]+ [\d.]+)+ Z$/);
  });

  it('widens a point by its buffer radius (default area from config)', () => {
    const { plots } = checkText(EXAMPLE, EMPTY_META);
    const point = plots.get(1)!;
    const r = pointRadiusM(point);
    expect(r).toBeCloseTo(Math.sqrt((rules.geometry.point.defaultHa * 10_000) / Math.PI), 9);
    const box = plotBox(point, r)!;
    expect((box.maxLat - box.minLat) * rules.geometry.metresPerDegree).toBeCloseTo(2 * r, 6);
  });
});
