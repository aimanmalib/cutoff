// The waiting page prints "x % of this y ha plot was forest on 31 Dec 2020". Those numbers come from
// scripts/jana-dunia.mjs; this test recounts them with the app's own screening code, on the image the app itself requests
// for that plot, so the site cannot print a different share from the one Jira shows.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { decode } from 'fast-png';
import rules from '../config/rules.json' with { type: 'json' };
import input from '../site/data/world-input.json' with { type: 'json' };
import world from '../site/data/world.json' with { type: 'json' };
import type { PolygonRings } from '../engine/index.js';
import { polygonAreaM2, M2_PER_HA } from '../engine/geo/sphere.js';
import { areaBox } from '../src/screening/area.js';
import { planTile } from '../src/screening/grid.js';
import { countArea } from '../src/screening/mask.js';
import { buildWorld } from '../scripts/jana-dunia.mjs';

const forest = rules.screening.forestRgba as unknown as [number, number, number, number];
const mpd = rules.geometry.metresPerDegree;

describe('waiting-page world (site/data/world.json)', () => {
  it('is not stale: the generator reproduces the committed files byte for byte', async () => {
    const { world: json, svg, svgDark } = buildWorld();
    expect(await readFile(new URL('../site/data/world.json', import.meta.url), 'utf8')).toBe(json);
    expect(await readFile(new URL('../site/public/world.svg', import.meta.url), 'utf8')).toBe(svg);
    expect(await readFile(new URL('../site/public/world-dark.svg', import.meta.url), 'utf8')).toBe(svgDark);
  });

  it('counts the same pixels as the app: the engine plan for DEMO-PLOT-07 is the recorded image, and the share matches', async () => {
    const bytes = await readFile(new URL(`../${input.engineTile.file}`, import.meta.url));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(input.engineTile.sha256);
    const img = decode(bytes);
    const area = { polygons: [[input.plot.ring] as unknown as PolygonRings], circles: [], assumedHa: null };
    // The very request the app makes in Jira (src/screening/grid.ts + config/rules.json), not a hand-made box.
    const plan = planTile(areaBox(area, mpd), rules.screening, mpd);
    expect([plan.width, plan.height]).toEqual([img.width, img.height]);
    const { col, row } = input.engineTile;
    const deg = { lon: (input.tile.bbox.maxLon - input.tile.bbox.minLon) / input.tile.width, lat: (input.tile.bbox.maxLat - input.tile.bbox.minLat) / input.tile.height };
    expect(plan.bbox.minLon).toBeCloseTo(input.tile.bbox.minLon + col * deg.lon, 9);
    expect(plan.bbox.maxLat).toBeCloseTo(input.tile.bbox.maxLat - row * deg.lat, 9);
    expect(plan.bbox.maxLon - plan.bbox.minLon).toBeCloseTo(plan.width * deg.lon, 9);
    expect(plan.bbox.maxLat - plan.bbox.minLat).toBeCloseTo(plan.height * deg.lat, 9);
    expect(countArea(img as unknown as Parameters<typeof countArea>[0], plan, area, forest, mpd)).toEqual({
      pixelsInside: world.pixelsInside,
      forestPixels: world.forestPixels,
      centrePixel: false,
    });
    expect(world.forestPercent).toBe(Math.round((world.forestPixels / world.pixelsInside) * 100));
    expect(world.metresPerPixel).toBe(Number(plan.metresPerPixel.toFixed(1)));
  });

  it('draws the wider picture on the same grid: the app image sits inside it pixel for pixel', async () => {
    const wideBytes = await readFile(new URL(`../${input.tile.file}`, import.meta.url));
    expect(createHash('sha256').update(wideBytes).digest('hex')).toBe(input.tile.sha256);
    const wide = decode(wideBytes);
    const app = decode(await readFile(new URL(`../${input.engineTile.file}`, import.meta.url)));
    expect([wide.width, wide.height]).toEqual([input.tile.width, input.tile.height]);
    const { col, row } = input.engineTile;
    for (let r = 0; r < app.height; r++) {
      const from = ((row + r) * wide.width + col) * 4;
      expect(Buffer.from(wide.data.subarray(from, from + app.width * 4)).equals(Buffer.from(app.data.subarray(r * app.width * 4, (r + 1) * app.width * 4)))).toBe(true);
    }
  });

  it('prints a plot size within 0.1 ha of the engine geodesic area', () => {
    const ha = polygonAreaM2([input.plot.ring] as unknown as Parameters<typeof polygonAreaM2>[0]) / M2_PER_HA;
    expect(Math.abs(ha - world.hectares)).toBeLessThanOrEqual(0.1);
  });
});
