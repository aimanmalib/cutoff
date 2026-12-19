import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import independent from '../config/independent-check.json' with { type: 'json' };
import type { ScreeningArea } from '../src/screening/area.js';
import { countTrees, tileId, tilesFor, tileUrl, windowFor, type TileGrid, type WorldCoverConfig } from '../src/real-data/worldcover.js';

// PELAN JG12a: the second, independent tree-cover read (ESA WorldCover 2020). The live read needs the public bucket, so CI
// locks the pure parts: tile names, the pixel window, the count, and that the evidence file came from this config.
const root = fileURLToPath(new URL('../', import.meta.url));
const wc = independent.worldcover as WorldCoverConfig;
const px = 1 / 12_000;
const grid: TileGrid = { origin: [108, 3], resolution: [px, -px], width: 36_000, height: 36_000 };
const square = (lon0: number, lat0: number, lon1: number, lat1: number): ScreeningArea => ({
  polygons: [[[[lon0, lat0], [lon1, lat0], [lon1, lat1], [lon0, lat1], [lon0, lat0]]]],
  circles: [],
  assumedHa: null,
});

describe('ESA WorldCover tiles (src/real-data/worldcover.ts)', () => {
  it('names the 3° tile by its south-west corner, in every hemisphere', () => {
    expect(tileId(2.75, 102.25, wc.tileDeg)).toBe('N00E102');
    expect(tileId(5.9, 108.1, wc.tileDeg)).toBe('N03E108');
    expect(tileId(5.35, -4.81, wc.tileDeg)).toBe('N03W006');
    expect(tileId(-0.5, 110.2, wc.tileDeg)).toBe('S03E108');
  });

  it('lists both tiles for a box across a tile edge', () => {
    expect(tilesFor({ minLat: 2.99, maxLat: 3.01, minLon: 102.1, maxLon: 102.2 }, wc.tileDeg)).toEqual(['N00E102', 'N03E102']);
    expect(tilesFor({ minLat: 2.1, maxLat: 2.2, minLon: 102.1, maxLon: 102.2 }, wc.tileDeg)).toEqual(['N00E102']);
  });

  it('builds the bucket URL from the config template', () => {
    expect(tileUrl(wc, 'N03E102')).toBe(`${wc.baseUrl}ESA_WorldCover_10m_2020_v100_N03E102_Map.tif`);
  });

  it('takes the smallest whole-pixel window over a box, clamps it to the tile, and refuses a box outside', () => {
    const w = windowFor({ minLon: 108 + 10.5 * px, maxLon: 108 + 20.2 * px, maxLat: 3 - 5.5 * px, minLat: 3 - 9.1 * px }, grid)!;
    expect(w.window).toEqual([10, 5, 21, 10]);
    expect(w.bbox.minLon).toBeCloseTo(108 + 10 * px, 12);
    expect(w.bbox.maxLat).toBeCloseTo(3 - 5 * px, 12);
    expect(windowFor({ minLon: 107.9, maxLon: 108 + 2 * px, maxLat: 3.1, minLat: 3 - 2 * px }, grid)!.window).toEqual([0, 0, 2, 2]);
    expect(windowFor({ minLon: 100, maxLon: 101, minLat: 1, maxLat: 2 }, grid)).toBeNull();
  });
});

describe('tree-cover count', () => {
  // A 10 × 10 window: the western five columns are tree cover (class 10), the rest cropland (40).
  const win = windowFor({ minLon: 108, maxLon: 108 + 10 * px, maxLat: 3, minLat: 3 - 10 * px }, grid)!;
  const classes = Array.from({ length: 100 }, (_, i) => (i % 10 < 5 ? wc.treeClass : 40));

  it('counts tree-cover pixels whose centre lies inside the outline', () => {
    expect(countTrees(classes, win, square(108, 3 - 10 * px, 108 + 10 * px, 3), wc.treeClass, 111_320)).toEqual({
      pixelsInside: 100,
      treePixels: 50,
      treeShare: 0.5,
      centrePixel: false,
    });
    const east = countTrees(classes, win, square(108 + 6 * px, 3 - 4 * px, 108 + 9 * px, 3 - px), wc.treeClass, 111_320);
    expect([east.pixelsInside, east.treePixels]).toEqual([9, 0]);
  });

  it('counts only the configured tree class', () => {
    const other = classes.map((c) => (c === wc.treeClass ? 20 : c));
    expect(countTrees(other, win, square(108, 3 - 10 * px, 108 + 10 * px, 3), wc.treeClass, 111_320).treePixels).toBe(0);
  });

  it('refuses a raster that does not match the window', () => {
    expect(() => countTrees(classes.slice(1), win, square(108, 3 - px, 108 + px, 3), wc.treeClass, 111_320)).toThrow(RangeError);
  });
});

describe('source record and evidence', () => {
  it('carries the licence and the attribution wording ESA asks for', () => {
    expect(wc.licence).toMatch(/^CC BY 4\.0/);
    expect(wc.attribution).toBe('© ESA WorldCover project 2020 / Contains modified Copernicus Sentinel data (2020) processed by ESA WorldCover consortium');
    expect(wc.citation).toContain('https://doi.org/10.5281/zenodo.5571936');
  });

  it('keeps the Forge app egress on the JRC map alone (analysis script only)', () => {
    expect(readFileSync(`${root}manifest.yml`, 'utf8')).not.toMatch(/worldcover|amazonaws/i);
  });

  it('JG12a evidence was produced by this config and reads one outline with a whole-pixel count', () => {
    const e = JSON.parse(readFileSync(`${root}docs/bukti/jg12a/satu.json`, 'utf8'));
    expect(e.url).toBe(tileUrl(wc, e.tile));
    expect(e.source.attribution).toBe(wc.attribution);
    expect(e.worldcover.treePixels).toBeLessThanOrEqual(e.worldcover.pixelsInside);
    expect(e.worldcover.treeShare).toBeCloseTo(e.worldcover.treePixels / e.worldcover.pixelsInside, 12);
    expect(e.sample.outlines).toBe(JSON.parse(readFileSync(`${root}data/real-data/ringkasan.json`, 'utf8')).plots);
  });
});
