// The part of the text system that client components may import. It carries no data: every script a page loads is public,
// even while the late reveal keeps the site closed, so kit.config.json and messages/*.json must never be reachable from
// here (tests/static.test.mjs follows the imports). The root layout hands the values over as props.
import type { Locale } from "@/lib/i18n";

export type { Locale };
export type Vars = Record<string, string | number>;
export type T = (key: string, vars?: Vars) => string;

export const LOCALE_COOKIE = "lang";

/** `shared` = values every text may use without passing them (lib/i18n.ts `sharedVars`). */
export function createT(messages: object, shared: Vars): T {
  return (key, vars) => {
    let node: unknown = messages;
    for (const part of key.split(".")) node = (node as Record<string, unknown> | undefined)?.[part];
    if (typeof node !== "string") {
      console.error(`[i18n] missing message: ${key}`);
      return key;
    }
    const all = { ...shared, ...vars };
    return node.replace(/\{(\w+)\}/g, (whole, name) => (name in all ? String(all[name]) : whole));
  };
}
