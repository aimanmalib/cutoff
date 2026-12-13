import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sources from '../config/sources.json' with { type: 'json' };
import en from '../locales/en.json' with { type: 'json' };

// Every citation the app shows must be a verbatim quote from evidence stored in the repo (docs/bukti/c3).
// Whitespace is ignored because PDF and HTML extraction break lines in different places.
const root = fileURLToPath(new URL('..', import.meta.url));
const squash = (s: string) => s.replace(/\s+/g, '');

type Cite = { doc: string; at: string; quote: string };
const docs = sources.documents as Record<string, { title: string; url: string; evidence: string }>;
const checks = sources.checks as Record<string, { basis: string; cite: Cite[] }>;
const reasons = Object.fromEntries(Object.entries(sources.reasons).filter(([k]) => !k.startsWith('_'))) as Record<string, { basis: string; cite: Cite[] }>;
const evidence = (doc: string) => squash(readFileSync(root + docs[doc]!.evidence, 'utf8'));

describe('config/sources.json', () => {
  it('lists every geometry check G1–G13 from PRD §5.3', () => {
    const ids = Array.from({ length: 13 }, (_, i) => `G${i + 1}`);
    expect(Object.keys(checks).sort()).toEqual(ids.sort());
  });

  it('points every document at an evidence file that exists and an https URL', () => {
    for (const [key, d] of Object.entries(docs)) {
      expect(existsSync(root + d.evidence), key).toBe(true);
      expect(d.url.startsWith('https://'), key).toBe(true);
    }
  });

  it('gives each official check at least one citation and good-practice checks none', () => {
    for (const [id, c] of Object.entries(checks)) {
      expect(['official', 'good-practice'], id).toContain(c.basis);
      if (c.basis === 'official') expect(c.cite.length, id).toBeGreaterThan(0);
      else expect(c.cite, id).toEqual([]);
    }
  });

  it('cites a source for every shipment reason that is not a geometry check (PRD §5.5)', () => {
    expect(Object.keys(reasons).sort()).toEqual(Object.keys(en.panel.reason).sort());
    for (const [code, r] of Object.entries(reasons)) {
      expect(r.basis, code).toBe('official');
      expect(r.cite.length, code).toBeGreaterThan(0);
    }
  });

  const all: [string, Cite][] = [
    ...Object.entries(reasons).flatMap(([id, c]) => c.cite.map((x): [string, Cite] => [id, x])),
    ...Object.entries(checks).flatMap(([id, c]) => c.cite.map((x): [string, Cite] => [id, x])),
    ...sources.screening.cite.map((x): [string, Cite] => ['screening', x]),
  ];

  it.each(all)('%s quote is verbatim in its evidence file', (_id, cite) => {
    expect(docs[cite.doc], cite.doc).toBeDefined();
    expect(cite.at.length).toBeGreaterThan(0);
    expect(evidence(cite.doc)).toContain(squash(cite.quote));
  });

  it('uses the dataset citation the JRC asks for', () => {
    const want = squash(sources.screening.attribution);
    expect(evidence('gfc2020')).toContain(want);
    expect(squash(readFileSync(root + 'docs/bukti/c3/forobs-gfc-lesen.txt', 'utf8'))).toContain(want);
  });

  it('never uses the word compliant as a claim', () => {
    const text = JSON.stringify(sources).replace(/non-compliance|for compliance|compliance decision/g, '');
    expect(text.toLowerCase()).not.toMatch(/\bcompliant\b/);
  });
});
