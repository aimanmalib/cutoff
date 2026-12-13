// Reason sentences for the Rovo answers, from the same locale texts as the panel (locales/<lang>.json → checks, panel.reason).
import type { DecisionReason } from '../../engine/index.js';
import type { stringsFor } from '../follow-up-text.js';

export type Strings = ReturnType<typeof stringsFor>;
const fill = (t: string, p: Readonly<Record<string, string | number>>) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m));

/** What is wrong (with the plot it concerns) and the repair advice, if the locale has one. */
export function reasonText(s: Strings, r: Pick<DecisionReason, 'code' | 'check' | 'reason' | 'params' | 'plotLabel'>): { what: string; fix: string | null } {
  const params = r.params ?? {};
  let what: string;
  let fix: string | null = null;
  if (r.code === 'check' && r.check && r.reason) {
    const check = (s.checks as unknown as Record<string, Record<string, { reason?: string; fix?: string } | string>>)[r.check];
    const node = check?.[r.reason];
    const title = typeof check?.title === 'string' ? check.title : r.check;
    what = typeof node === 'object' && node.reason ? `${r.check} ${title}: ${fill(node.reason, params)}` : `${r.check} ${title}: ${r.reason}`;
    fix = typeof node === 'object' && node.fix ? fill(node.fix, params) : null;
  } else {
    what = fill(s.panel.reason[r.code as Exclude<DecisionReason['code'], 'check'>], params);
  }
  return { what: r.plotLabel ? `${r.plotLabel}: ${what}` : what, fix };
}
