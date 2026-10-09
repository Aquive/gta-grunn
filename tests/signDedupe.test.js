import { describe, it, expect } from 'vitest';
import { dedupeSigns, signRect, rectsOverlap, filterAdsBySigns } from '../src/lib/signDedupe.js';

// gevel langs de x-as, normaal +z (naar buiten), tangent +x
const P = (o = {}) => ({
  id: 1, buildingId: 'b1', inside: false, brand: false,
  cx: 0, cz: 0.05, nx: 0, nz: 1, tx: 1, tz: 0, along: 0, w: 3, y0: 3.5, y1: 4.5, ...o,
});

describe('dedupeSigns', () => {
  it('twee overlappende borden op dezelfde gevel: 1 over', () => {
    expect(dedupeSigns([P({ id: 1 }), P({ id: 2, along: 1 })])).toHaveLength(1);
  });
  it('niet-overlappend langs de gevel: beide blijven', () => {
    expect(dedupeSigns([P({ id: 1 }), P({ id: 2, along: 3.5 })])).toHaveLength(2);
  });
  it('niet-overlappend verticaal: beide blijven', () => {
    expect(dedupeSigns([P({ id: 1 }), P({ id: 2, y0: 4.6, y1: 5.6 })])).toHaveLength(2);
  });
  it('verschillende gevels (andere normaal of ver weg in het vlak): beide blijven', () => {
    expect(dedupeSigns([P({ id: 1 }), P({ id: 2, nx: 1, nz: 0, tx: 0, tz: 1 })])).toHaveLength(2);
    expect(dedupeSigns([P({ id: 1 }), P({ id: 2, cz: 2.0 })])).toHaveLength(2);
  });
  it('bijna-coplanair (binnen 0,3 m) telt als overlap', () => {
    expect(dedupeSigns([P({ id: 1 }), P({ id: 2, cz: 0.25 })])).toHaveLength(1);
  });
  it('deterministisch, onafhankelijk van invoervolgorde', () => {
    const a = [P({ id: 1 }), P({ id: 2, along: 0.5 }), P({ id: 3, along: 1 })];
    const r1 = dedupeSigns(a).map((s) => s.id);
    const r2 = dedupeSigns([...a].reverse()).map((s) => s.id);
    expect(r1).toEqual(r2);
  });
  it('prioriteit: POI in het pand wint van POI ernaast', () => {
    const r = dedupeSigns([P({ id: 1, brand: true, w: 6 }), P({ id: 2, inside: true })]);
    expect(r.map((s) => s.id)).toEqual([2]);
  });
  it('prioriteit: keten wint van generiek', () => {
    const r = dedupeSigns([P({ id: 1, w: 6 }), P({ id: 2, brand: true })]);
    expect(r.map((s) => s.id)).toEqual([2]);
  });
  it('prioriteit: groter oppervlak, dan laagste id', () => {
    expect(dedupeSigns([P({ id: 1 }), P({ id: 2, w: 4 })]).map((s) => s.id)).toEqual([2]);
    expect(dedupeSigns([P({ id: 7 }), P({ id: 3 })]).map((s) => s.id)).toEqual([3]);
  });
  it('lege invoer', () => {
    expect(dedupeSigns([])).toEqual([]);
  });
});

describe('filterAdsBySigns', () => {
  it('muurreclame die een gevelbord overlapt vervalt, gevelbord wint', () => {
    const sign = P();
    const ad = { x: 0, z: 0.05, nx: 0, nz: 1, w: 5, y0: 3, y1: 6 };
    expect(filterAdsBySigns([ad], [signRect(sign)])).toEqual([]);
    const far = { ...ad, x: 20 };
    expect(filterAdsBySigns([far], [signRect(sign)])).toEqual([far]);
  });
});

describe('rectsOverlap', () => {
  it('raakt alleen is geen overlap', () => {
    expect(rectsOverlap(signRect(P()), signRect(P({ along: 3 })))).toBe(false);
  });
});
