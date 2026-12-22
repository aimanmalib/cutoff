import kit from "@/kit.config.json";

// Identity of this entry (name, URL, event, accent, radius) lives in kit.config.json.
export const config = kit as {
  name: string;
  slug: string;
  url: string;
  repo: string;
  slides: string;
  video: string;
  /** Jira install (Sharing) link from the developer console; empty until the production build (J2). */
  install: string;
  event: string;
  defaultLocale: string;
  locales: string[];
  /** "auto" follows the reader's device; both palettes come from design/tokens.json. */
  theme: "auto" | "light" | "dark";
  accent: string;
  radius: number;
  currencySymbol: string;
  /** Late reveal: before publicAt every page is the waiting page (lib/launch.ts, proxy.ts, lib/gate.ts). */
  site: { publicAt: string; previewCookie: string; previewParam: string };
};

/** Public address. KIT_URL overrides kit.config.json for local checks and previews; production reads the file. */
export const siteUrl = (process.env.KIT_URL || config.url).replace(/\/$/, "");
