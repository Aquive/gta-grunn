import { describe, it, expect } from 'vitest';
import { isLargeBridge, bridgeLamps, underpassLamps, sagCurve, sagLampY, SAG_FRACTION } from '../src/lib/brugVerlichting.js';
import { edgeIndex, placeWallLamps, placeSpanLamps, mastFallbacks } from '../src/lib/gevelLampen.js';

describe('doorhang', () => {
  it('lamp in het laagste punt, ~3% onder het laagste ophangpunt, met ondergrens', () => {
    expect(sagLampY(7, 7, 30, 0)).toBeCloseTo(7 - SAG_FRACTION * 30);
    expect(sagLampY(7, 6.5, 30, 0)).toBeCloseTo(6.5 - 0.9);
    expect(sagLampY(7, 7, 30, 6.5)).toBe(6.5);
  });
  it('kabel loopt van gevel a via de lamp j naar gevel b en j is het laagste punt', () => {
    const a = [0, 7, 0], b = [30, 7, 0], j = [12, 6.1, 0];
    const c = sagCurve(a, j, b);
    expect(c[0]).toEqual(a);
    expect(c[c.length - 1]).toEqual(b);
    expect(c).toContainEqual(j);
    expect(Math.min(...c.map((p) => p[1]))).toBe(6.1);
    for (let i = 1; i < c.length; i++) expect(Math.abs(c[i][0] - c[i - 1][0])).toBeGreaterThan(0);
  });
  it('kabel is niet recht: tussenpunt hangt onder de koorde', () => {
    const a = [0, 7, 0], b = [30, 7, 0], j = [15, 6.1, 0];
    const c = sagCurve(a, j, b, 8);
    const mid = c[4]; // halverwege a en j
    const chord = 7 + (6.1 - 7) * (mid[0] / 15);
    expect(mid[1]).toBeLessThan(chord);
  });
  it('één kant: eindigt bij de lamp', () => {
    const c = sagCurve([0, 7, 0], [10, 6.5, 0], null);
    expect(c[c.length - 1]).toEqual([10, 6.5, 0]);
  });
});

describe('brugverlichting', () => {
  it('alleen grote bruggen', () => {
    expect(isLargeBridge({ length: 29, width: 6 })).toBe(true);
    expect(isLargeBridge({ length: 31, width: 3 })).toBe(false);
    expect(isLargeBridge({ length: 14, width: 6 })).toBe(false);
    expect(isLargeBridge({ length: 30, width: 6, deck: true })).toBe(false);
  });
  it('leuninglampen afwisselend aan beide kanten, binnen de brug, arm naar het midden', () => {
    const br = { x: 100, z: 50, rot: 0, length: 30, width: 6 };
    const L = bridgeLamps(br);
    expect(L.length).toBeGreaterThanOrEqual(3);
    const sides = new Set(L.map((l) => Math.sign(l.z - 50)));
    expect(sides).toEqual(new Set([-1, 1]));
    for (const l of L) {
      expect(Math.abs(l.x - 100)).toBeLessThanOrEqual(15);
      // arm (+x na Ry(rot)) wijst naar de brugas: (cos rot, -sin rot)
      const ax = Math.cos(l.rot), az = -Math.sin(l.rot);
      expect(az * (50 - l.z)).toBeGreaterThan(0);
      expect(Math.abs(ax)).toBeLessThan(1e-9);
    }
  });
});

describe('onderdoorgang', () => {
  const deck = { a: [0, 0], b: [40, 0], hw: 4, road: 1 };
  const lift = (x) => (x > 10 && x < 30 ? 4 : 0), low = () => 0;
  it('plafondlampen alleen in de uitsnede, op rijen binnen de breedte', () => {
    const u = underpassLamps([deck], lift, low);
    expect(u.ceiling.length).toBeGreaterThanOrEqual(2);
    for (const c of u.ceiling) { expect(c.x).toBeGreaterThanOrEqual(10); expect(c.x).toBeLessThanOrEqual(30); expect(Math.abs(c.z)).toBeLessThan(4); }
  });
  it('leuninglampen aan beide dekranden', () => {
    const u = underpassLamps([deck], lift, low);
    expect(new Set(u.rail.map((r) => Math.sign(r.z)))).toEqual(new Set([-1, 1]));
  });
  it('geen uitsnede: niets', () => {
    expect(underpassLamps([deck], () => 0, low)).toEqual({ ceiling: [], rail: [] });
  });
});

describe('afgewezen gevellampen', () => {
  const rect = (x0, z0, x1, z1, height = 12) => ({ height, footprint: [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]] });
  const idx = edgeIndex([rect(-50, -30, 50, -6)]);
  it('wandlamp zonder gevel in de buurt wordt afgewezen en wordt een mast', () => {
    const w = placeWallLamps([{ x: 0, z: 40 }, { x: 0, z: -4 }], idx);
    expect(w.lamps).toHaveLength(1);
    expect(w.rejected).toEqual([{ x: 0, z: 40 }]);
    expect(mastFallbacks(w.rejected, [])).toEqual([{ kind: 'lamp', x: 0, z: 40, src: 'gem' }]);
  });
  it('overspanning zonder gevel: afgewezen; lage gevel (4,5-5,5 m) draagt nu wel een kabel', () => {
    const low = edgeIndex([rect(-50, -30, 50, -6, 5.1)]);
    expect(placeSpanLamps([{ x: 0, z: 0 }], low).lamps).toHaveLength(1);
    const s = placeSpanLamps([{ x: 0, z: 200 }], idx);
    expect(s.rejected).toHaveLength(1);
  });
  it('geen mast als er al een binnen 6 m staat; dubbele fallbacks vallen samen', () => {
    expect(mastFallbacks([{ x: 0, z: 0 }], [{ x: 3, z: 0 }])).toEqual([]);
    expect(mastFallbacks([{ x: 0, z: 0 }, { x: 2, z: 0 }], [])).toHaveLength(1);
  });
});

import { ceilingLampY, DECK_PLATE } from '../src/lib/brugVerlichting.js';
describe('plafondlampen onder onderdoorgangen', () => {
  it('hangt plat tegen de onderkant van het dek, niet eronder', () => {
    expect(ceilingLampY(6)).toBeCloseTo(6 - DECK_PLATE);
    expect(ceilingLampY(6)).toBeGreaterThan(6 - 0.85);
  });
  it('draait de lamp langs de richting van de doorgang', () => {
    const lift = (x) => (x > 2 && x < 18 ? 5 : 0);
    const { ceiling } = underpassLamps([{ a: [0, 0], b: [20, 0], hw: 3 }], lift, () => 0);
    expect(ceiling.length).toBeGreaterThan(0);
    for (const c of ceiling) expect(Math.abs(c.rot)).toBeCloseTo(0);
    const v = underpassLamps([{ a: [0, 0], b: [0, 20], hw: 3 }], (x, z) => (z > 2 && z < 18 ? 5 : 0), () => 0).ceiling;
    for (const c of v) expect(c.rot).toBeCloseTo(-Math.PI / 2);
  });
});
