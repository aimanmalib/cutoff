import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// Impact figures (PELAN J6b): each row of the table in docs/SOURCES.md quotes a stored page of an official document, and the
// README (EN, BM), the deck and the submission text (J7) all carry the same figures.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const squash = (s: string) => s.replace(/\s+/g, '');

const section = read('docs/SOURCES.md').split('## Numbers on the size of the problem')[1]!.split('\n## ')[0]!;
const rows = section
  .split('\n')
  .filter((l) => l.startsWith('|'))
  .slice(2)
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

describe('impact figures', () => {
  it('has two or three of them', () => {
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows.length).toBeLessThanOrEqual(3);
  });

  it.each(rows)('%s: the quote is in the stored page and the link is an EU address', (_figure, _what, doc, quote, copy) => {
    const words = quote!.match(/“(.+)”/)![1]!;
    expect(squash(read(`docs/bukti/j6b/${copy!.replaceAll('`', '')}`))).toContain(squash(words));
    expect(doc).toMatch(/\]\(https:\/\/[a-z.-]+\.europa\.eu\//);
  });

  it.each(rows)('%s is in the README, its Malay version, the deck and the submission text', (figure) => {
    const number = new RegExp(`(?<![\\d,.])${figure!.replace(' billion', '')}(?![\\d]|,\\d)`);
    const deck = JSON.stringify((JSON.parse(read('deck/kandungan.json')) as { slaid: { kriteria?: string }[] }).slaid.filter((s) => s.kriteria === 'Potential Impact'));
    for (const text of [read('README.md'), read('README.ms.md'), deck, read('docs/SUBMISSION.md')]) expect(text).toMatch(number);
  });
});
