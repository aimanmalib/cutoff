import { createHash, timingSafeEqual } from "node:crypto";

// The late reveal (PRD D255, RT-P4). Before `site.publicAt` (kit.config.json) every page answers with the waiting page,
// marked noindex; the full site is reachable only with a preview cookie, granted by `?preview=<token>`. After publicAt
// everything opens with no redeploy. Pure functions: proxy.ts wires them to requests, tests/launch.test.mjs runs them.
// No Next imports and no "@/" paths here, so node --test can load this file directly.

export type LaunchSettings = { publicAt: string; previewCookie: string; previewParam: string };

/** Request header proxy.ts sets on every page request (overwriting anything a client sent); lib/gate.ts reads it. */
export const GATE_HEADER = "x-cutoff-gate";

export type Decision =
  | { kind: "open" } // after publicAt: the page as it is
  | { kind: "preview" } // before publicAt with a valid preview cookie: the page, still noindex
  | { kind: "grant"; cookie: string; expires: Date; location: string } // valid ?preview=: set the cookie, drop the token from the URL
  | { kind: "waiting" }; // before publicAt: the waiting page, noindex

/** Shortest token accepted: a short token is guessable, so previews stay off rather than open. */
export const MIN_TOKEN_LENGTH = 24;
const COOKIE_DAYS_AFTER_LAUNCH = 7;

type Env = Record<string, string | undefined>;

/** Clock. KIT_NOW (ISO time) is for tests that need either side of publicAt; production never sets it. */
export function nowFrom(env: Env): number {
  const injected = env["KIT_NOW"];
  const at = injected ? Date.parse(injected) : NaN;
  return Number.isFinite(at) ? at : Date.now();
}

/** Preview token from the environment (deploy.sh reads it from the 0600 file deploy/preview.token). */
export function tokenFrom(env: Env): string | null {
  const token = (env["PREVIEW_TOKEN"] ?? "").trim();
  return token.length >= MIN_TOKEN_LENGTH ? token : null;
}

export const digest = (token: string) => createHash("sha256").update(token).digest("hex");

function sameDigest(given: string | undefined, token: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(digest(token));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isPublic(now: number, settings: Pick<LaunchSettings, "publicAt">): boolean {
  const at = Date.parse(settings.publicAt);
  // An unreadable date keeps the site closed: opening early is the mistake that cannot be undone.
  return Number.isFinite(at) && now >= at;
}

export function decide(input: {
  url: URL;
  cookie: string | undefined;
  now: number;
  token: string | null;
  settings: LaunchSettings;
}): Decision {
  const { url, cookie, now, token, settings } = input;
  if (isPublic(now, settings)) return { kind: "open" };

  const offered = url.searchParams.get(settings.previewParam);
  if (token && offered !== null && sameDigest(digest(offered), token)) {
    const clean = new URL(url);
    clean.searchParams.delete(settings.previewParam);
    const expires = new Date(Date.parse(settings.publicAt) + COOKIE_DAYS_AFTER_LAUNCH * 86_400_000);
    return { kind: "grant", cookie: digest(token), expires, location: clean.pathname + clean.search };
  }
  if (token && sameDigest(cookie, token)) return { kind: "preview" };
  return { kind: "waiting" };
}
