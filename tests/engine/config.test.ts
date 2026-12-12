import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };
import borders from '../../data/borders-ne50m.json' with { type: 'json' };
import { CHECK_IDS, CHECKS, geometryRules } from '../../engine/index.js';

type Texts = Record<string, Record<string, { reason?: string; fix?: string } | string>>;
const PASS_REASONS: Record<string, string[]> = {
  G1: ['ok', 'fileOk'], G4: ['ok', 'notApplicable'], G5: ['ok', 'polygonArea'], G6: ['ok', 'notApplicable'], G12: ['ok', 'notApplicable'],
};

describe('geometry config', () => {
  it('is accepted by the engine', () => {
    expect(() => geometryRules(rules.geometry)).not.toThrow();
  });

  it('rejects an unknown outcome name', () => {
    const bad = structuredClone(rules.geometry) as { outcomes: Record<string, Record<string, string>> };
    bad.outcomes.G4!.hole = 'fatal';
    expect(() => geometryRules(bad)).toThrow(/G4\.hole/);
  });

  it('rejects a missing check', () => {
    const bad = structuredClone(rules.geometry) as { outcomes: Record<string, unknown> };
    delete bad.outcomes.G13;
    expect(() => geometryRules(bad)).toThrow(/G13/);
  });

  it('registers one module per check, in order', () => {
    expect(CHECKS.map((c) => c.id)).toEqual([...CHECK_IDS]);
  });

  it('keeps the PRD outcomes for the stopping cases', () => {
    const o = rules.geometry.outcomes;
    expect([o.G1.badType, o.G2.projected, o.G4.hole, o.G5.pointTooLarge, o.G7.outside, o.G8.mixedCountries, o.G11.overLimit]).toEqual(
      Array(7).fill('blocked'),
    );
    expect([o.G7.nearBorder, o.G10.overlap, o.G13.noPeriod]).toEqual(['review', 'review', 'review']);
    expect([o.G3.fewDecimals, o.G9.duplicate, o.G11.nearLimit]).toEqual(['warn', 'warn', 'warn']);
  });
});

describe('check texts', () => {
  it.each([['en', en], ['ms', ms]] as const)('%s has a title, every reason and a fix for every failing reason', (_lang, cat) => {
    const texts = cat.checks as unknown as Texts;
    const missing: string[] = [];
    for (const id of CHECK_IDS) {
      const t = texts[id] ?? {};
      if (typeof t.title !== 'string') missing.push(`${id}.title`);
      const failing = Object.keys(rules.geometry.outcomes[id]);
      for (const r of [...failing, ...(PASS_REASONS[id] ?? ['ok'])]) {
        const entry = t[r];
        if (typeof entry !== 'object' || !entry.reason) missing.push(`${id}.${r}.reason`);
        if (failing.includes(r) && (typeof entry !== 'object' || !entry.fix)) missing.push(`${id}.${r}.fix`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('never calls anything compliant', () => {
    expect(JSON.stringify([en.checks, ms.checks]).toLowerCase()).not.toMatch(/\bcompliant\b/);
  });
});

describe('boundary data', () => {
  const data = borders as unknown as { countries: Record<string, unknown[]>; simplifyDeg: number; roundDecimals: number };

  it('was generated with the tolerance in config', () => {
    expect(data.simplifyDeg).toBe(rules.geometry.border.simplifyDeg);
    expect(data.roundDecimals).toBe(rules.geometry.border.roundDecimals);
  });

  it('covers the main producer countries of every EUDR commodity', () => {
    for (const c of ['BR', 'CI', 'GH', 'ID', 'MY', 'CO', 'VN', 'ET', 'PY', 'AR', 'CM', 'TH', 'PG', 'SO', 'CY']) {
      expect(data.countries[c]?.length, c).toBeGreaterThan(0);
    }
  });

  it('uses two-letter codes only', () => {
    expect(Object.keys(data.countries).filter((k) => !/^[A-Z]{2}$/.test(k))).toEqual([]);
  });
});
