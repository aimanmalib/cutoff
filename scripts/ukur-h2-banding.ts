// Pure parts of scripts/ukur-h2.ts (unit-tested in tests/ukur-h2.test.ts): the plots column of the JUDGES sample table and
// the plot count a sample work item's description states (locales/en.json → sample.issue.set).
import en from '../locales/en.json' with { type: 'json' };

export interface Issue {
  key: string;
  fields: {
    summary: string;
    description: unknown;
    issuetype: { subtask: boolean };
    parent?: { key: string };
    status: { name: string };
  };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Shipment ref → «Plots» column of the shipment table in docs/JUDGES.md (rows `| n | Summary (REF) | sets | plots | …`). */
export function judgesPlots(markdown: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of markdown.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    const ref = /\(([A-Z]{2}-\d{2}-\d{3})\)$/.exec(cells[2] ?? '')?.[1];
    if (/^\d+$/.test(cells[1] ?? '') && ref && /^\d+$/.test(cells[4] ?? '')) out.set(ref, Number(cells[4]));
  }
  return out;
}

const texts = (node: unknown): string[] => {
  if (!node || typeof node !== 'object') return [];
  const n = node as { type?: string; text?: string; content?: unknown[] };
  return n.type === 'text' && typeof n.text === 'string' ? [n.text] : (n.content ?? []).flatMap(texts);
};

/** Sum of «{plots} plots of …» over the plot-set lines of an ADF description written by «Load sample». */
export function plotsInText(description: unknown): number {
  const template = en.sample.issue.set.replace(/^- /, '');
  const pattern = new RegExp(`^${escape(template).replace('\\{plots\\}', '(\\d+)').replace(/\\\{\w+\\\}/g, '.+')}$`);
  return texts(description).reduce((sum, t) => sum + Number(pattern.exec(t)?.[1] ?? 0), 0);
}
