import type data from "@/data/try.json";

// The browser half of /try. public/engine/cutoff-engine.js is src/site/bundle.ts at the repo root (the app's own engine,
// shipment decision and pixel count), built by scripts/jana-laman.mjs; it defines the global `CutoffEngine`.
// The data itself arrives as a prop from the page (lib/try-data.ts): Next names this page's scripts even while the late
// reveal keeps it closed, so a script must hold code only. `import type` brings no data along.
// Types below mirror the parts of engine/ the page reads; tests/site-try.test.ts keeps the bundle and try.json fresh.

export type Outcome = "pass" | "note" | "warn" | "review" | "blocked";
export type ShipmentOutcome = "complete" | "review" | "blocked";
export type Params = Record<string, string | number>;
export type Citation = { doc: string; at: string; quote: string };
export type CheckResult = { check: string; outcome: Outcome; reason: string; params: Params; basis: "official" | "good-practice"; cite: Citation[] };
export type PlotReport = { index: number; label: string; outcome: Outcome; areaHa: number | null; results: CheckResult[] };
export type Report = { outcome: Outcome; file: CheckResult[]; plots: PlotReport[] };
export type Ring = [number, number][];
export type Area = { polygons: Ring[][]; circles: { lon: number; lat: number; radiusM: number }[]; assumedHa: number | null };
export type Screening = { signal: "forest" | "edge" | "none"; forestShare: number; pixelsInside: number; forestPixels: number; assumedHa: number | null; area: Area };
export type Reason = {
  code: "noLink" | "check" | "screeningMissing" | "screeningUnavailable" | "forestNoEvidence";
  outcome: Exclude<ShipmentOutcome, "complete">;
  actor: "supplier" | "compliance";
  plotIndex?: number;
  plotLabel?: string;
  check?: string;
  reason?: string;
  params?: Params;
};
export type Result = { report: Report; screening: (Screening | null)[]; decision: { outcome: ShipmentOutcome; reasons: Reason[]; plots: number } };
type CheckTexts = Record<string, Record<string, unknown> & { title: string }>;
/** The app's own texts (locales/ at the repo root), one language. */
export type AppTexts = {
  checks: CheckTexts;
  reason: Record<string, string>;
  actor: Record<string, string>;
  decision: Record<string, string>;
};
export type TryData = Omit<typeof data, "_note" | "texts"> & { texts: AppTexts };
export type Kit = {
  check(text: string, context: TryData["context"], label: string): Result;
  isForest(col: number, row: number): boolean;
  tile: TryData["tile"];
};

declare global {
  interface Window {
    CutoffEngine?: { createSiteKit(borders: unknown, bits: Uint8Array, tile: TryData["tile"]): Kit };
  }
}

let loading: Promise<Kit> | null = null;

function script(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`could not load ${src}`));
    document.head.appendChild(el);
  });
}

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

/** Loads the engine, the country outlines and the recorded forest window once per page. */
export function loadKit(data: Pick<TryData, "assets" | "tile">): Promise<Kit> {
  loading ??= (async () => {
    const [, borders, bits] = await Promise.all([
      window.CutoffEngine ? Promise.resolve() : script(data.assets.script),
      fetchOk(data.assets.borders).then((r) => r.json()),
      fetchOk(data.assets.tile).then((r) => r.arrayBuffer()),
    ]);
    if (!window.CutoffEngine) throw new Error("engine script did not define CutoffEngine");
    return window.CutoffEngine.createSiteKit(borders, new Uint8Array(bits), data.tile);
  })().catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}
