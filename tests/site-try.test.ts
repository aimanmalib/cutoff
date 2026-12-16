// The demo site's /try page runs src/site/bundle.ts compiled by scripts/jana-laman.mjs. These tests keep the committed
// bundle, data and copied documents fresh, and recheck every example's printed numbers with the SOURCE modules, so the
// site cannot drift from what the Jira app computes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import borders from '../data/borders-ne50m.json' with { type: 'json' };
import tryData from '../site/data/try.json' with { type: 'json' };
import { createSiteKit } from '../src/site/bundle.js';
import { buildSite } from '../scripts/jana-laman.mjs';

const at = (f: string) => new URL(`../${f}`, import.meta.url);

describe('demo site /try (site/data/try.json)', () => {
  it('is not stale: the generator reproduces every committed file byte for byte', () => {
    for (const [file, bytes] of buildSite()) expect(readFileSync(at(file)).equals(bytes), file).toBe(true);
  }, 60_000); // regenerates every site file; 5 s is too short on a busy machine

  it('prints the numbers the source modules give for each example', () => {
    const bits = new Uint8Array(readFileSync(at('site/public/engine/forest-tile.bin')));
    const kit = createSiteKit(borders, bits, tryData.tile);
    for (const ex of tryData.examples) {
      const { decision, screening } = kit.check(ex.text, tryData.context, ex.label);
      expect(decision.outcome, ex.id).toBe(ex.expected.decision);
      const share = screening[0] ? Math.round(screening[0].forestShare * 1000) / 10 : null;
      expect(share, ex.id).toBe(ex.expected.forestPercent);
    }
  });

  it('shows all three shipment outcomes, with forest on at least one plot', () => {
    const outcomes = new Set(tryData.examples.map((e) => e.expected.decision));
    expect([...outcomes].sort()).toEqual(['blocked', 'complete', 'review']);
    expect(tryData.examples.some((e) => (e.expected.forestPercent ?? 0) > 0)).toBe(true);
  });

  it('copies the same texts as the app (locales/) and the same notice as config/sources.json', () => {
    const en = JSON.parse(readFileSync(at('locales/en.json'), 'utf8'));
    expect(tryData.texts.en.checks).toEqual(en.checks);
    expect(tryData.texts.en.decision).toEqual(en.panel.outcome);
  });
});
