// Text of one sample shipment work item in the caller's language (locales/<lang>.json → sample.issue), and the live
// screening «Re-run live» uses (the page's own `screen` code, one plot per invoke).
import type { SampleData } from './sample/types.js';
import type { TaskText } from './shipment-api.js';
import { stringsFor } from './follow-up-text.js';
import { screenOne, type PageDeps } from './page-api.js';
import type { PlotGeometry, StoredScreening } from './storage/shipment-store.js';

const fill = (t: string, p: Readonly<Record<string, string | number>>) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m));

export function sampleIssueText(sh: SampleData['shipments'][number], data: SampleData, locale: string | null): TaskText {
  const s = stringsFor(locale).sample;
  const t = s.issue;
  const lines = [fill(t.intro, { notice: s.notice }), fill(t.exporter, { exporter: data.exporter }), fill(t.quantity, { kg: sh.quantityKg.toLocaleString('en-US') }), t.sets];
  for (const key of sh.sets) {
    const set = data.sets.find((x) => x.key === key);
    if (set) lines.push(fill(t.set, { supplier: set.supplier, plots: set.plots.length, commodity: set.commodity, country: set.country }));
  }
  lines.push(t.next);
  return { summary: fill(t.summary, { summary: sh.summary, ref: sh.ref }).slice(0, 250), lines };
}

/**
 * Screens a stored plot with the page's resolver code; the stored form carries the GetMap URL for the panel map.
 * «Live» means the map is read now: an answer kept from an earlier read is never returned, the new one replaces it.
 */
export function liveScreen(deps: () => Promise<PageDeps>): (g: PlotGeometry) => Promise<StoredScreening | null> {
  return async (g) => {
    if (g.kind === 'other') return null;
    const reply = await screenOne({ index: 0, kind: g.kind, points: g.points, polygons: g.polygons, areaHa: g.areaHa }, liveOnly(await deps()));
    const r = reply.result;
    if (!r) return null;
    const { status, signal, forestShare, layer, at, bbox, width, height, metresPerPixel, assumedHa, centrePixel, notice } = r;
    return { status, signal, forestShare, layer, at, bbox, width, height, metresPerPixel, assumedHa, centrePixel, notice, imageUrl: reply.imageUrl };
  };
}

const liveOnly = (deps: PageDeps): PageDeps => {
  const { cache } = deps;
  return cache ? { ...deps, cache: { get: async () => null, put: (fp, result) => cache.put(fp, result) } } : deps;
};
