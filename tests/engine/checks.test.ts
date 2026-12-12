import { describe, expect, it } from 'vitest';
import { splitByCountry } from '../../engine/index.js';
import { base, BR, check, CI, fileResult, fileVerdict, geojson, point, polygon, result, square, verdict } from './helpers.js';

const one = (f: Parameters<typeof geojson>[0][number], ctx = base) => check(geojson([f]), ctx);

describe('G1 format', () => {
  it('blocks text that is not JSON', () => {
    const r = check('{"type":"FeatureCollection","features":[');
    expect(r.outcome).toBe('blocked');
    expect(fileVerdict(r, 'G1')).toBe('blocked:invalidJson');
    expect(r.plots).toEqual([]);
  });

  it('blocks JSON that is not GeoJSON', () => {
    expect(fileVerdict(check('{"plots":[]}'), 'G1')).toBe('blocked:notGeoJson');
  });

  it('blocks an empty FeatureCollection', () => {
    expect(fileVerdict(check('{"type":"FeatureCollection","features":[]}'), 'G1')).toBe('blocked:noFeatures');
  });

  it('blocks a LineString plot and skips geometry checks for it', () => {
    const r = one({ type: 'LineString', coordinates: [[CI.x, CI.y], [CI.x + 0.01, CI.y]] });
    expect(verdict(r, 0, 'G1')).toBe('blocked:badType');
    expect(result(r, 0, 'G4')).toEqual([]);
  });

  it('blocks a polygon whose coordinates are text', () => {
    const r = check('{"type":"Feature","properties":{},"geometry":{"type":"Polygon","coordinates":[[["-5.3","6.8"]]]}}', base);
    expect(verdict(r, 0, 'G1')).toBe('blocked:badCoordinates');
  });

  it('accepts a bare geometry and a single Feature', () => {
    expect(check('{"type":"Point","coordinates":[-5.300000,6.800000]}').plots).toHaveLength(1);
    expect(check(geojson([point(CI.x, CI.y)]).replace(/^.*?"features":\[|\]\}$/g, '')).plots).toHaveLength(1);
  });

  it('accepts MultiPoint (D23)', () => {
    const r = one({ type: 'MultiPoint', coordinates: [[CI.x, CI.y], [CI.x + 0.01, CI.y]] });
    expect(verdict(r, 0, 'G1')).toBe('pass:ok');
  });

  it('carries the official citation on each result', () => {
    const g1 = fileResult(check('nope'), 'G1')[0]!;
    expect(g1.basis).toBe('official');
    expect(g1.cite[0]?.quote).toContain('GeoJson');
  });
});

describe('G2 coordinate range', () => {
  it('blocks projected metre coordinates', () => {
    const r = one(polygon(500000, 750000, 100));
    expect(verdict(r, 0, 'G2')).toBe('blocked:projected');
  });

  it('blocks latitude beyond 90 that looks swapped', () => {
    const r = one(point(3.1, 101.5));
    expect(verdict(r, 0, 'G2')).toBe('blocked:swappedRange');
  });

  it('blocks a plain out-of-range longitude', () => {
    const r = one(point(181.5, 95.2));
    expect(verdict(r, 0, 'G2')).toBe('blocked:outOfRange');
  });

  it('passes coordinates in range', () => {
    expect(verdict(one(point(CI.x, CI.y)), 0, 'G2')).toBe('pass:ok');
  });
});

describe('G3 precision', () => {
  it('warns when coordinates have fewer than six decimals and states the real precision', () => {
    const r = check(geojson([polygon(CI.x, CI.y, 0.01)], 3));
    const [g3] = result(r, 0, 'G3');
    expect(g3?.outcome).toBe('warn');
    expect(g3?.params).toMatchObject({ decimals: 3, want: 6, metres: 111.3 });
  });

  it('counts decimals as written, so trailing zeros count', () => {
    expect(verdict(one(point(-5.5, 6.5)), 0, 'G3')).toBe('pass:ok');
  });
});

describe('G4 rings', () => {
  it('blocks a polygon with a hole (D23)', () => {
    const r = one({ type: 'Polygon', coordinates: [square(CI.x, CI.y, 0.02), square(CI.x + 0.005, CI.y + 0.005, 0.005)] });
    expect(verdict(r, 0, 'G4')).toBe('blocked:hole');
  });

  it('blocks an open ring', () => {
    const r = one({ type: 'Polygon', coordinates: [square(CI.x, CI.y, 0.01).slice(0, 4)] });
    expect(verdict(r, 0, 'G4')).toBe('blocked:open');
  });

  it('blocks a ring with fewer than four positions', () => {
    const r = one({ type: 'Polygon', coordinates: [[[CI.x, CI.y], [CI.x + 0.01, CI.y], [CI.x, CI.y]]] });
    expect(verdict(r, 0, 'G4')).toBe('blocked:tooFew');
  });

  it('blocks a figure-eight', () => {
    const { x, y } = CI;
    const r = one({ type: 'Polygon', coordinates: [[[x, y], [x + 0.01, y + 0.01], [x + 0.01, y], [x, y + 0.01], [x, y]]] });
    expect(verdict(r, 0, 'G4')).toBe('blocked:selfCrossing');
  });

  it('blocks points on a straight line', () => {
    const { x, y } = CI;
    const r = one({ type: 'Polygon', coordinates: [[[x, y], [x + 0.01, y], [x + 0.02, y], [x, y]]] });
    expect(result(r, 0, 'G4')[0]?.outcome).toBe('blocked');
  });

  it('blocks two vertices that become equal after truncation to six decimals', () => {
    const text = `{"type":"Feature","properties":{},"geometry":{"type":"Polygon","coordinates":[[[-5.3000001234,6.8000001234],[-5.3000004567,6.8000004567],[-5.290000,6.800000],[-5.290000,6.810000],[-5.3000001234,6.8000001234]]]}}`;
    expect(verdict(check(text), 0, 'G4')).toBe('blocked:duplicateAfterTruncation');
  });

  it('checks every polygon of a MultiPolygon', () => {
    const r = one({ type: 'MultiPolygon', coordinates: [[square(CI.x, CI.y, 0.01)], [square(CI.x + 0.1, CI.y, 0.01).slice(0, 4)]] });
    expect(result(r, 0, 'G4').map((f) => f.params.polygon)).toEqual([2]);
  });

  it('is not applicable to points', () => {
    expect(verdict(one(point(CI.x, CI.y)), 0, 'G4')).toBe('pass:notApplicable');
  });
});

describe('G5 and G6 points', () => {
  it('blocks a point stating more than 4 ha for cocoa', () => {
    expect(verdict(one(point(CI.x, CI.y, { Area: 12.5 })), 0, 'G5')).toBe('blocked:pointTooLarge');
  });

  it('accepts a point stating more than 4 ha for cattle, with a note', () => {
    const r = one(point(BR.x, BR.y, { Area: 120 }), { ...base, commodity: 'cattle', country: 'BR' });
    expect(verdict(r, 0, 'G5')).toBe('pass:ok');
    expect(verdict(r, 0, 'G6')).toBe('note:cattlePoint');
  });

  it('blocks an Area written as text (read as 0 by the Information System)', () => {
    expect(verdict(one(point(CI.x, CI.y, { Area: '3' })), 0, 'G5')).toBe('blocked:areaNotNumber');
  });

  it('blocks an Area below the smallest accepted value', () => {
    expect(verdict(one(point(CI.x, CI.y, { Area: 0.00001 })), 0, 'G5')).toBe('blocked:pointTooSmall');
  });

  it('notes the assumed 4 ha when a point has no Area', () => {
    const r = one(point(CI.x, CI.y));
    expect(verdict(r, 0, 'G6')).toBe('note:assumedArea');
    expect(r.plots[0]?.areaHa).toBe(4);
  });

  it('passes a point of 3 ha', () => {
    const r = one(point(CI.x, CI.y, { Area: 3 }));
    expect(verdict(r, 0, 'G5')).toBe('pass:ok');
    expect(verdict(r, 0, 'G6')).toBe('pass:ok');
  });

  it('reports the geodesic area of a polygon', () => {
    const r = one(polygon(CI.x, CI.y, 0.01));
    expect(r.plots[0]?.areaHa).toBeGreaterThan(122);
    expect(r.plots[0]?.areaHa).toBeLessThan(123);
  });
});

describe('G7 country', () => {
  it('passes a plot inside the declared country', () => {
    expect(verdict(one(polygon(CI.x, CI.y, 0.01)), 0, 'G7')).toBe('pass:ok');
  });

  it('blocks a plot far outside the declared country', () => {
    const r = one(point(-1.0, 7.0));
    expect(verdict(r, 0, 'G7')).toBe('blocked:outside');
    expect(result(r, 0, 'G7')[0]?.params.km).toBeGreaterThan(100);
  });

  it('asks for review just across the border', () => {
    expect(verdict(one(point(-2.9, 7.0)), 0, 'G7')).toBe('review:nearBorder');
  });

  it('passes within the boundary data tolerance', () => {
    expect(verdict(one(point(-3.2, 6.5)), 0, 'G7')).toBe('pass:ok');
  });

  it('says latitude and longitude look swapped', () => {
    expect(verdict(one(point(CI.y, CI.x)), 0, 'G7')).toBe('blocked:swapped');
  });

  it('prefers the ProducerCountry property over the declared country', () => {
    expect(verdict(one(point(BR.x, BR.y, { ProducerCountry: 'br' })), 0, 'G7')).toBe('pass:ok');
  });

  it('blocks a country code that does not exist', () => {
    expect(verdict(one(point(CI.x, CI.y, { ProducerCountry: 'XQ' })), 0, 'G7')).toBe('blocked:unknownCountry');
  });

  it('asks for review when no country is declared', () => {
    const { country: _c, ...noCountry } = base;
    expect(verdict(one(point(CI.x, CI.y), noCountry), 0, 'G7')).toBe('review:noCountry');
  });
});

describe('G8 one country per file', () => {
  it('blocks a file mixing countries', () => {
    const r = check(geojson([point(CI.x, CI.y), point(BR.x, BR.y, { ProducerCountry: 'BR' })]));
    expect(fileVerdict(r, 'G8')).toBe('blocked:mixedCountries');
    expect(fileResult(r, 'G8')[0]?.params.countries).toBe('BR, CI');
  });

  it('splits a mixed file into one file per country, keeping feature order', () => {
    const root = JSON.parse(geojson([point(CI.x, CI.y, { ProducerCountry: 'ci' }), point(BR.x, BR.y, { ProducerCountry: 'BR' }), point(CI.x + 0.1, CI.y)]));
    const parts = splitByCountry(root, 'ProducerCountry', 'CI');
    expect([...(parts?.keys() ?? [])]).toEqual(['CI', 'BR']);
    expect(parts?.get('CI')?.features).toEqual([root.features[0], root.features[2]]);
    expect(splitByCountry({ type: 'Point', coordinates: [0, 0] }, 'ProducerCountry')).toBeNull();
  });

  it('passes a single-country file', () => {
    expect(fileVerdict(check(geojson([point(CI.x, CI.y), point(CI.x + 0.1, CI.y)])), 'G8')).toBe('pass:ok');
  });
});

describe('G9 duplicates', () => {
  it('warns on the second copy of the same polygon, even rotated', () => {
    const ring = square(CI.x, CI.y, 0.01);
    const rotated = [...ring.slice(2, 4), ...ring.slice(0, 3)];
    const r = check(geojson([polygon(CI.x, CI.y, 0.01), { type: 'Polygon', coordinates: [rotated] }]));
    expect(verdict(r, 0, 'G9')).toBe('pass:ok');
    expect(verdict(r, 1, 'G9')).toBe('warn:duplicate');
    expect(result(r, 1, 'G9')[0]?.params.first).toBe(1);
  });

  it('warns on a repeated point', () => {
    const r = check(geojson([point(CI.x, CI.y, { Area: 2 }), point(CI.x, CI.y, { Area: 2 })]));
    expect(verdict(r, 1, 'G9')).toBe('warn:duplicate');
  });
});

describe('G10 overlap between suppliers', () => {
  it('asks for review when two suppliers claim the same land', () => {
    const r = check(
      geojson([
        polygon(CI.x, CI.y, 0.01, { ProducerName: 'Grower one (fictional)' }),
        polygon(CI.x + 0.005, CI.y, 0.01, { ProducerName: 'Grower two (fictional)' }),
      ]),
    );
    expect(verdict(r, 0, 'G10')).toBe('review:overlap');
    expect(verdict(r, 1, 'G10')).toBe('review:overlap');
    expect(result(r, 0, 'G10')[0]?.params.share).toBeCloseTo(50, -1);
  });

  it('ignores overlap within one supplier', () => {
    const r = check(geojson([polygon(CI.x, CI.y, 0.01), polygon(CI.x + 0.005, CI.y, 0.01)]));
    expect(verdict(r, 0, 'G10')).toBe('pass:ok');
  });

  it('ignores a sliver below the threshold', () => {
    const r = check(
      geojson([polygon(CI.x, CI.y, 0.01, { ProducerName: 'A' }), polygon(CI.x + 0.0098, CI.y, 0.01, { ProducerName: 'B' })]),
    );
    expect(verdict(r, 0, 'G10')).toBe('pass:ok');
  });

  it('compares with stored plots of other suppliers', () => {
    const r = check(geojson([polygon(CI.x, CI.y, 0.01)]), {
      ...base,
      others: [{ supplier: 'Supplier B (fictional)', label: 'CUT-7 #3', polygons: [[square(CI.x, CI.y, 0.01) as never]] }],
    });
    expect(result(r, 0, 'G10')[0]?.params).toMatchObject({ other: 'CUT-7 #3', share: 100 });
  });
});

describe('G11 limits', () => {
  it('warns at 80 % of the per-statement limit and blocks above it', () => {
    const text = geojson([point(CI.x, CI.y, { Area: 1 })]);
    expect(fileVerdict(check(text, { ...base, statementPlacesBesides: 7999 }), 'G11')).toBe('warn:nearLimit');
    expect(fileVerdict(check(text, { ...base, statementPlacesBesides: 10000 }), 'G11')).toBe('blocked:overLimit');
  });

  it('blocks more than 1,000 production places for one product', () => {
    const many = Array.from({ length: 1001 }, (_, i) => point(CI.x + i * 0.0001, CI.y, { Area: 1 }));
    const r = check(geojson(many));
    expect(fileResult(r, 'G11').map((f) => `${f.reason}:${f.params.limit}`)).toContain('overLimit:placesPerProduct');
  });

  it('passes a small file', () => {
    expect(fileVerdict(check(geojson([point(CI.x, CI.y)])), 'G11')).toBe('pass:ok');
  });
});

describe('G12 density', () => {
  it('notes an outline traced every half metre', () => {
    const n = 400;
    const ring = Array.from({ length: n }, (_, i) => {
      const t = (2 * Math.PI * i) / n;
      return [CI.x + 0.0003 * Math.cos(t), CI.y + 0.0003 * Math.sin(t)];
    });
    ring.push(ring[0]!);
    const r = one({ type: 'Polygon', coordinates: [ring] });
    expect(verdict(r, 0, 'G12')).toBe('note:dense');
  });

  it('passes a plot with a handful of corners', () => {
    expect(verdict(one(polygon(CI.x, CI.y, 0.01)), 0, 'G12')).toBe('pass:ok');
  });
});

describe('G13 production period', () => {
  it('asks for review when no period is given', () => {
    const { productionPeriod: _p, ...noPeriod } = base;
    expect(fileVerdict(check(geojson([point(CI.x, CI.y)]), noPeriod), 'G13')).toBe('review:noPeriod');
  });

  it('accepts a single production date', () => {
    expect(fileVerdict(check(geojson([point(CI.x, CI.y)]), { ...base, productionPeriod: { start: '2026-04-02' } }), 'G13')).toBe('pass:ok');
  });
});

describe('report', () => {
  it('takes the worst outcome and counts plots per outcome', () => {
    const r = check(geojson([polygon(CI.x, CI.y, 0.01), point(CI.x, CI.y, { Area: 9 }), point(CI.x + 0.2, CI.y)]));
    expect(r.outcome).toBe('blocked');
    expect(r.counts).toMatchObject({ pass: 1, blocked: 1, note: 1 });
  });

  it('labels plots by ProductionPlace, else by position', () => {
    const r = check(geojson([point(CI.x, CI.y, { ProductionPlace: 'Plot Akwaba 4 (fictional)' }), point(CI.x + 0.1, CI.y)]));
    expect(r.plots.map((p) => p.label)).toEqual(['Plot Akwaba 4 (fictional)', '#2']);
  });

  it('checks the official example file (Type I, Brazil) without blocking', () => {
    // GeoJSON File Description, «Type I – geocoordinates list - single producer»: first feature, first five vertices, closed.
    const text = `{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"ProductionPlace":"FAZENDA TABOAO I","Area":23.72,"ProducerCountry":"BR"},"geometry":{"type":"Polygon","coordinates":[[[-49.004616,-22.734322],[-49.004675,-22.734318],[-49.00683,-22.73526],[-49.00909,-22.736299],[-49.009249,-22.740009],[-49.004541,-22.734322],[-49.004616,-22.734322]]]}}]}`;
    const r = check(text, { ...base, commodity: 'coffee', country: 'BR' });
    expect(verdict(r, 0, 'G7')).toBe('pass:ok');
    expect(verdict(r, 0, 'G4')).toBe('pass:ok');
  });
});
