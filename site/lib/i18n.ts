import en from "@/messages/en.json";
import ms from "@/messages/ms.json";
import { config } from "@/lib/config";
import type { Vars } from "@/lib/i18n-client";

// Server side only: client components import lib/i18n-client.ts, or every text ships in a public script.
// All visible text lives in messages/*.json. Add a language: add the file, list it here and in kit.config.json.
export const dictionaries = { en, ms } as const;
export type Locale = keyof typeof dictionaries;
export type Messages = typeof en;

export const isLocale = (v: string | undefined): v is Locale => !!v && v in dictionaries && config.locales.includes(v);
export const defaultLocale: Locale = isLocale(config.defaultLocale) ? config.defaultLocale : "en";

/** `{name}` and `{event}` are always available, so copy never hard-codes the product or the event. */
export const sharedVars: Vars = { name: config.name, event: config.event };
