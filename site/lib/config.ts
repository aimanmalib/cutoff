import kit from "@/kit.config.json";
import raw from "@/data/demo.json";

// Identity of this entry (name, URL, event, accent, radius) lives in kit.config.json.
export const config = kit as {
  name: string;
  slug: string;
  url: string;
  repo: string;
  slides: string;
  video: string;
  event: string;
  defaultLocale: string;
  locales: string[];
  theme: "light" | "dark";
  accent: string;
  radius: number;
  currencySymbol: string;
  /** Late reveal: before publicAt every page is the waiting page (lib/launch.ts, proxy.ts, lib/gate.ts). */
  site: { publicAt: string; previewCookie: string; previewParam: string };
};

/** Public address. KIT_URL overrides kit.config.json for local checks and previews; production reads the file. */
export const siteUrl = (process.env.KIT_URL || config.url).replace(/\/$/, "");

export type Step = { id: string; ms: number; simSeconds: number };
export type Scenario = { id: string; paidRatio: number; failsAt: string | null; simSecondsAtFail?: number };
export type LedgerRow = { id: string; customer: string; amount: number; time: string };
export type StatusRow = { id: string; state: "works" | "scripted" | "notBuilt" };

// Everything the demo plays (steps, timings, scenarios, seed rows) lives in data/demo.json.
export const demo = raw as {
  sellerName: string;
  hero: { scenario: string };
  request: { defaultAmount: number; min: number; max: number };
  steps: Step[];
  scenarios: Scenario[];
  clock: { startsAt: string };
  ledger: { arrivedBefore: number; rows: LedgerRow[]; newRow: { id: string; customer: string } };
  build: StatusRow[];
};

export const scenarioById = (id: string) => demo.scenarios.find((s) => s.id === id) ?? demo.scenarios[0];
