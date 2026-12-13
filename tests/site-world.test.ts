// The waiting page prints "x % of this y ha plot was forest on 31 Dec 2020". Those numbers come from
// scripts/jana-dunia.mjs; this test recounts them with the app's own screening code so the site cannot drift from it.
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { decode } from 'fast-png';
import rules from '../config/rules.json' with { type: 'json' };
import input from '../site/data/world-input.json' with { type: 'json' };
import world from '../site/data/world.json' with { type: 'json' };
import type { PolygonRings } from '../engine/index.js';
import { polygonAreaM2, M2_PER_HA } from '../engine/geo/sphere.js';
import { countArea } from '../src/screening/mask.js';
import { buildWorld } from '../scripts/jana-dunia.mjs';

const forest = rules.screening.forestRgba as unknown as [number, number, number, number];
const mpd = rules.geometry.metresPerDegree;

describe('waiting-page world (site/data/world.json)', () => {
  it('is not stale: the generator reproduces the committed files byte for byte', async () => {
    const { world: json, svg } = buildWorld();
    expect(await readFile(new URL('../site/data/world.json', import.meta.url), 'utf8')).toBe(json);
    expect(await readFile(new URL('../site/public/world.svg', import.meta.url), 'utf8')).toBe(svg);
  });

  it('agrees with the screening code (countArea) on the recorded JRC tile', async () => {
    const tile = decode(await readFile(new URL(`../${input.tile.file}`, import.meta.url)));
    const { col, row, width, height } = input.window;
    const data = new Uint8Array(width * height * 4);
    for (let r = 0; r < height; r++) {
      const from = ((row + r) * tile.width + col) * 4;
      data.set(tile.data.subarray(from, from + width * 4), r * width * 4);
    }
    const deg = (input.tile.bbox.maxLon - input.tile.bbox.minLon) / input.tile.size;
    const bbox = {
      minLon: input.tile.bbox.minLon + col * deg,
      maxLon: input.tile.bbox.minLon + (col + width) * deg,
      maxLat: input.tile.bbox.maxLat - row * deg,
      minLat: input.tile.bbox.maxLat - (row + height) * deg,
    };
    const img = { width, height, channels: 4, data, depth: 8 } as unknown as Parameters<typeof countArea>[0];
    const plan = { bbox, width, height, metresPerPixel: world.metresPerPixel };
    const area = { polygons: [[input.plot.ring] as unknown as PolygonRings], circles: [], assumedHa: null };
    expect(countArea(img, plan, area, forest, mpd)).toEqual({
      pixelsInside: world.pixelsInside,
      forestPixels: world.forestPixels,
      centrePixel: false,
    });
    expect(world.forestPercent).toBe(Math.round((world.forestPixels / world.pixelsInside) * 100));
  });

  it('prints a plot size within 0.1 ha of the engine geodesic area', () => {
    const ha = polygonAreaM2([input.plot.ring] as unknown as Parameters<typeof polygonAreaM2>[0]) / M2_PER_HA;
    expect(Math.abs(ha - world.hectares)).toBeLessThanOrEqual(0.1);
  });
});
