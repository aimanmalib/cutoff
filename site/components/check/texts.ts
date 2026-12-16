import type { AppTexts, Citation, Params, Reason, TryData } from "@/lib/engine";

// The app's own texts (locales/ at the repo root, copied into data/try.json), so a reason reads the same on this site
// as in the Jira panel.
export const fillIn = (text: string, params: Params = {}) => text.replace(/\{(\w+)\}/g, (whole, k: string) => (k in params ? String(params[k]) : whole));

export function checkTitle(texts: AppTexts, check: string): string {
  return texts.checks[check]?.title ?? check;
}

/** Sentence and fix of one shipment reason; null text = a site-specific reason the caller words itself. */
export function reasonText(texts: AppTexts, r: Reason): { text: string | null; fix?: string } {
  if (r.code === "check" && r.check && r.reason) {
    const entry = texts.checks[r.check]?.[r.reason] as { reason: string; fix?: string } | undefined;
    return entry ? { text: fillIn(entry.reason, r.params), fix: entry.fix && fillIn(entry.fix, r.params) } : { text: r.reason };
  }
  if (r.code === "screeningUnavailable") return { text: null };
  const sentence = texts.reason[r.code];
  return { text: sentence ? fillIn(sentence, r.params) : r.code };
}

type Documents = TryData["documents"];
export const citeDoc = (documents: Documents, c: Citation) => (documents as Record<string, { title: string; short: string; url: string }>)[c.doc];
export const citeShort = (documents: Documents, c: Citation) => `${citeDoc(documents, c)?.short ?? c.doc} ${c.at}`;
