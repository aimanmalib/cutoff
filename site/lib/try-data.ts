import data from "@/data/try.json";
import type { TryData } from "@/lib/engine";

/** What the checker needs, in one language. Server side only: the page hands it over as a prop (see lib/engine.ts). */
export function tryDataFor(locale: string): TryData {
  const { _note, texts, ...rest } = data;
  void _note;
  return { ...rest, texts: (texts as unknown as Record<string, TryData["texts"]>)[locale] ?? (texts.en as unknown as TryData["texts"]) };
}
