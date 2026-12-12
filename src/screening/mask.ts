// Counts the pixels whose CENTRE lies inside the screening area, and how many of those are forest (PRD §5.4).
// Row scan: each image row crosses the polygon edges at a few longitudes; even-odd pairs of crossings across all rings
// of one polygon give the inside spans, so holes count as outside exactly as engine inPolygon() does. Circles add the
// span of each row within radiusM of the centre.
import type { ScreeningArea } from './area.js';
import type { DecodedImage } from './pixels.js';
import type { TilePlan } from './grid.js';

export interface PixelCount {
  pixelsInside: number;
  forestPixels: number;
  /** True when no pixel centre fell inside (plot smaller than a pixel) and the pixel under the area centre was used. */
  centrePixel: boolean;
}

export function countArea(
  img: DecodedImage,
  plan: TilePlan,
  area: ScreeningArea,
  forest: readonly [number, number, number, number],
  metresPerDegree: number,
): PixelCount {
  const { width, height } = plan;
  if (img.width !== width || img.height !== height) throw new RangeError('image size differs from the plan');
  const { minLat, minLon, maxLat, maxLon } = plan.bbox;
  const dLat = (maxLat - minLat) / height;
  const dLon = (maxLon - minLon) / width;
  const isForest = (col: number, row: number) => {
    const i = (row * width + col) * img.channels;
    const a = img.channels === 4 ? img.data[i + 3] : 255;
    return img.data[i] === forest[0] && img.data[i + 1] === forest[1] && img.data[i + 2] === forest[2] && a === forest[3];
  };
  const mask = new Uint8Array(width);
  const fill = (fromLon: number, toLon: number) => {
    const c0 = Math.max(0, Math.ceil((fromLon - minLon) / dLon - 0.5));
    const c1 = Math.min(width - 1, Math.floor((toLon - minLon) / dLon - 0.5));
    for (let c = c0; c <= c1; c++) mask[c] = 1;
  };
  let pixelsInside = 0;
  let forestPixels = 0;
  for (let row = 0; row < height; row++) {
    const lat = maxLat - (row + 0.5) * dLat;
    mask.fill(0);
    for (const poly of area.polygons) {
      const xs: number[] = [];
      for (const ring of poly) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const a = ring[i]!;
          const b = ring[j]!;
          if (a[1] > lat !== b[1] > lat) xs.push(a[0] + ((lat - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) fill(xs[k]!, xs[k + 1]!);
    }
    for (const c of area.circles) {
      const dy = (lat - c.lat) * metresPerDegree;
      if (Math.abs(dy) > c.radiusM) continue;
      const half = Math.sqrt(c.radiusM * c.radiusM - dy * dy) / (metresPerDegree * Math.cos((c.lat * Math.PI) / 180));
      fill(c.lon - half, c.lon + half);
    }
    for (let col = 0; col < width; col++) {
      if (!mask[col]) continue;
      pixelsInside++;
      if (isForest(col, row)) forestPixels++;
    }
  }
  if (pixelsInside > 0) return { pixelsInside, forestPixels, centrePixel: false };
  const centre = areaCentre(area);
  const col = Math.min(width - 1, Math.max(0, Math.floor((centre.lon - minLon) / dLon)));
  const row = Math.min(height - 1, Math.max(0, Math.floor((maxLat - centre.lat) / dLat)));
  return { pixelsInside: 1, forestPixels: isForest(col, row) ? 1 : 0, centrePixel: true };
}

function areaCentre(area: ScreeningArea): { lon: number; lat: number } {
  let lon = 0;
  let lat = 0;
  let n = 0;
  for (const poly of area.polygons) {
    const outer = poly[0] ?? [];
    for (const p of outer) {
      lon += p[0];
      lat += p[1];
      n++;
    }
  }
  for (const c of area.circles) {
    lon += c.lon;
    lat += c.lat;
    n++;
  }
  return n ? { lon: lon / n, lat: lat / n } : { lon: 0, lat: 0 };
}
