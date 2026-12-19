// PELAN JG12: ESA WorldCover 2020 as a second, independent tree-cover read on an outline. Pure: no fetch, no file system.
// Tile naming, the pixel window under an outline and the tree-cover count; the grid (origin, pixel size) comes from the
// GeoTIFF itself, the tile size and tree class from config/independent-check.json.
import type { ScreeningArea } from '../screening/area.js';
import { countArea } from '../screening/mask.js';
import type { LatLonBox } from '../screening/wms.js';

export interface WorldCoverConfig {
  baseUrl: string;
  fileTemplate: string;
  tileDeg: number;
  treeClass: number;
  timeoutMs: number;
  licence: string;
  attribution: string;
  citation: string;
  source: string;
}

/** Geographic grid of one tile, as the GeoTIFF reports it. */
export interface TileGrid {
  /** Upper-left corner: [lon, lat]. */
  origin: [number, number];
  /** Degrees per pixel: [x, y]; y is negative (rows run south). */
  resolution: [number, number];
  width: number;
  height: number;
}

/** Pixel window [x0, y0, x1, y1) (end-exclusive, the order geotiff readRasters takes) and the box it covers. */
export interface PixelWindow {
  window: [number, number, number, number];
  bbox: LatLonBox;
}

const pad = (n: number, digits: number) => String(Math.abs(n)).padStart(digits, '0');

/** Tile name of the tileDeg × tileDeg cell holding a point, named by its south-west corner (N03E102, S06W009). */
export function tileId(lat: number, lon: number, tileDeg: number): string {
  const la = Math.floor(lat / tileDeg) * tileDeg;
  const lo = Math.floor(lon / tileDeg) * tileDeg;
  return `${la < 0 ? 'S' : 'N'}${pad(la, 2)}${lo < 0 ? 'W' : 'E'}${pad(lo, 3)}`;
}

/** Every tile a box touches (an outline on a tile edge needs more than one). */
export function tilesFor(box: LatLonBox, tileDeg: number): string[] {
  const out = new Set<string>();
  for (const lat of [box.minLat, box.maxLat]) for (const lon of [box.minLon, box.maxLon]) out.add(tileId(lat, lon, tileDeg));
  return [...out].sort();
}

export const tileUrl = (cfg: WorldCoverConfig, tile: string) => `${cfg.baseUrl}${cfg.fileTemplate.replace('{tile}', tile)}`;

/** The smallest whole-pixel window covering a box, clamped to the tile; null when the box lies outside it. */
export function windowFor(box: LatLonBox, grid: TileGrid): PixelWindow | null {
  const [lon0, lat0] = grid.origin;
  const [dx, dy] = grid.resolution;
  // Pixel steps are 1/12000°: a tolerance keeps an edge exactly on a pixel line from taking one more pixel.
  const down = (v: number) => Math.floor(v + 1e-6);
  const up = (v: number) => Math.ceil(v - 1e-6);
  const x0 = Math.max(0, down((box.minLon - lon0) / dx));
  const x1 = Math.min(grid.width, up((box.maxLon - lon0) / dx));
  const y0 = Math.max(0, down((box.maxLat - lat0) / dy));
  const y1 = Math.min(grid.height, up((box.minLat - lat0) / dy));
  if (x1 <= x0 || y1 <= y0) return null;
  return {
    window: [x0, y0, x1, y1],
    bbox: { minLon: lon0 + x0 * dx, maxLon: lon0 + x1 * dx, maxLat: lat0 + y0 * dy, minLat: lat0 + y1 * dy },
  };
}

export interface TreeCount {
  pixelsInside: number;
  treePixels: number;
  treeShare: number;
  centrePixel: boolean;
}

const TREE: readonly [number, number, number, number] = [1, 1, 1, 255];

/** Tree-cover pixels whose centre lies inside the area, counted by the same row scan as the JRC screening. */
export function countTrees(classes: ArrayLike<number>, win: PixelWindow, area: ScreeningArea, treeClass: number, metresPerDegree: number): TreeCount {
  const [x0, y0, x1, y1] = win.window;
  const width = x1 - x0;
  const height = y1 - y0;
  if (classes.length !== width * height) throw new RangeError('raster size differs from the window');
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < classes.length; i++) if (classes[i] === treeClass) data.set(TREE, i * 4);
  const plan = { bbox: win.bbox, width, height, metresPerPixel: 0 };
  const c = countArea({ width, height, channels: 4, data }, plan, area, TREE, metresPerDegree);
  return { pixelsInside: c.pixelsInside, treePixels: c.forestPixels, treeShare: c.forestPixels / c.pixelsInside, centrePixel: c.centrePixel };
}
