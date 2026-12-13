// The demo site's copy of Cutoff: the SAME engine, shipment decision and pixel count the Jira app runs, bundled for the
// browser by scripts/jana-laman.mjs into site/public/engine/cutoff-engine.js (global `CutoffEngine`). Rules and citations
// come from config/ as in the app; the country outlines and the recorded JRC map window are fetched by the site.
import rules from '../../config/rules.json' with { type: 'json' };
import sources from '../../config/sources.json' with { type: 'json' };
import { createEngine, type Engine } from '../../engine/run.js';
import { decide, decisionRules, type Decision, type DecisionPlot } from '../../engine/decision.js';
import type { BorderData } from '../../engine/borders.js';
import type { CheckContext, Report } from '../../engine/types.js';
import { countArea } from '../screening/mask.js';
import { screeningArea, type ScreeningArea } from '../screening/area.js';
import { signalFor, type Signal } from '../screening/signal.js';
import type { DecodedImage } from '../screening/pixels.js';
import { parseGeoJson } from '../../engine/parse.js';

export interface TileWindow {
  bbox: { minLat: number; minLon: number; maxLat: number; maxLon: number };
  size: number;
}

/** One plot's forest count on the recorded window, or null when the plot lies (partly) outside it. */
export interface SiteScreening {
  signal: Signal;
  forestShare: number;
  pixelsInside: number;
  forestPixels: number;
  assumedHa: number | null;
  area: ScreeningArea;
}

export interface SiteResult {
  report: Report;
  screening: (SiteScreening | null)[];
  decision: Decision;
}

export interface SiteKit {
  check(text: string, context: CheckContext, label: string): SiteResult;
  /** True when a pixel of the recorded window is forest (for drawing). */
  isForest(col: number, row: number): boolean;
  readonly tile: TileWindow;
}

const forest = rules.screening.forestRgba as [number, number, number, number];

/** The recorded window travels as one bit per pixel (forest or not); the count wants RGBA, so it is widened here. */
export function unpackMask(bits: Uint8Array, size: number): DecodedImage {
  const data = new Uint8Array(size * size * 4);
  for (let p = 0; p < size * size; p++) {
    if (!((bits[p >> 3]! >> (7 - (p & 7))) & 1)) continue;
    data.set(forest, p * 4);
  }
  return { width: size, height: size, channels: 4, data };
}

const inside = (area: ScreeningArea, t: TileWindow, mpd: number): boolean => {
  const ok = (lon: number, lat: number) => lon >= t.bbox.minLon && lon <= t.bbox.maxLon && lat >= t.bbox.minLat && lat <= t.bbox.maxLat;
  for (const poly of area.polygons) for (const ring of poly) for (const p of ring) if (!ok(p[0], p[1])) return false;
  for (const c of area.circles) {
    const dLat = c.radiusM / mpd;
    if (!ok(c.lon, c.lat - dLat) || !ok(c.lon, c.lat + dLat)) return false;
  }
  return true;
};

export function createSiteKit(borders: unknown, bits: Uint8Array, tile: TileWindow): SiteKit {
  const engine: Engine = createEngine({ rules: rules.geometry, sources, borders: borders as BorderData });
  const img = unpackMask(bits, tile.size);
  const mpd = rules.geometry.metresPerDegree;
  const midLat = ((tile.bbox.minLat + tile.bbox.maxLat) / 2) * (Math.PI / 180);
  const metresPerPixel = ((tile.bbox.maxLon - tile.bbox.minLon) * mpd * Math.cos(midLat)) / tile.size;
  const plan = { bbox: tile.bbox, width: tile.size, height: tile.size, metresPerPixel };
  const share = rules.screening.evidenceSharePct;
  const dRules = decisionRules(rules.decision, share);
  const point = { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty };

  return {
    tile,
    isForest: (col, row) => img.data[(row * tile.size + col) * 4 + 3] === forest[3],
    check(text, context, label) {
      const report = engine.check(text, context);
      const parsed = parseGeoJson(text);
      const plots = parsed.ok ? parsed.plots : [];
      const screening = report.plots.map((pr): SiteScreening | null => {
        const plot = plots[pr.index];
        if (!plot || pr.outcome === 'blocked') return null;
        const area = screeningArea(plot, point);
        if (!area || !inside(area, tile, mpd)) return null;
        const count = countArea(img, plan, area, forest, mpd);
        const forestShare = count.pixelsInside ? count.forestPixels / count.pixelsInside : 0;
        return { signal: signalFor(count.forestPixels, count.pixelsInside, share), forestShare, pixelsInside: count.pixelsInside, forestPixels: count.forestPixels, assumedHa: area.assumedHa, area };
      });
      const decisionPlots: DecisionPlot[] = report.plots.map((pr, i) => ({
        id: `p${pr.index}`,
        index: pr.index,
        label: pr.label,
        findings: pr.results,
        screening: screening[i] ? { status: 'done', forestShare: screening[i]!.forestShare } : { status: 'unavailable', forestShare: null },
        evidence: [],
      }));
      const decision = decide([{ id: 'demo', label, findings: report.file, plots: decisionPlots }], dRules);
      return { report, screening, decision };
    },
  };
}
