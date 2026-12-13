// Language files for the page (locales/{en,ms}.json, same keys; scripts/semak-i18n.mjs). Jira's locale picks the file.
import en from '../../../locales/en.json' with { type: 'json' };
import ms from '../../../locales/ms.json' with { type: 'json' };
import { fill } from './model.js';

export type Strings = typeof en;
const catalogues: Record<string, Strings> = { en, ms };

export function pick(locale: string | undefined): { lang: string; s: Strings } {
  const lang = (locale ?? 'en').slice(0, 2).toLowerCase();
  return catalogues[lang] ? { lang, s: catalogues[lang] } : { lang: 'en', s: en };
}

type Node = string | { [k: string]: Node };

/** Looks up checks.<check>.<reason>.<part> (reason or fix) and fills its placeholders; null when the key is absent. */
export function checkText(s: Strings, check: string, reason: string, part: 'reason' | 'fix', params: Readonly<Record<string, string | number>>): string | null {
  const node = (s.checks as unknown as Record<string, Node>)[check];
  const leaf = typeof node === 'object' ? node[reason] : undefined;
  const text = typeof leaf === 'object' ? leaf[part] : undefined;
  return typeof text === 'string' ? fill(text, params) : null;
}

export function checkTitle(s: Strings, check: string): string {
  const node = (s.checks as unknown as Record<string, Node>)[check];
  return typeof node === 'object' && typeof node.title === 'string' ? node.title : check;
}

export function formatBytes(bytes: number, lang: string): string {
  const mb = bytes / (1024 * 1024);
  const n = new Intl.NumberFormat(lang, { maximumFractionDigits: mb < 10 ? 1 : 0 });
  return mb >= 1 ? `${n.format(mb)} MB` : `${n.format(bytes / 1024)} KB`;
}
