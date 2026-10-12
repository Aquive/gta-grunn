import { describe, it, expect } from 'vitest';
import { extentToKerb, scanKerbs, laneProfile, densify, carriagewayTest, CAR_CLEARANCE } from '../src/lib/carriageway.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { parkedCars } from '../src/lib/parking.js';

// rijbaan langs de x-as: |z| ≤ half, stoep daarbuiten
const strip = (half, mid = 0) => (x, z) => Math.abs(z - mid) <= half;
const road = (extra = {}) => ({ id: 1, group: 'road', kind: 'residential', width: 6, points: [[0, 0], [100, 0]], ...extra });

describe('carriagewayTest', () => {
  it('rijbaan (ROAD) is rijbaan, verhoogde stoep en groen niet', () => {
    const t = carriagewayTest((x) => x);
    expect(t(0.14, 0)).toBe(true);
    expect(t(0.13, 0)).toBe(true);   // brugdek
    expect(t(0.25, 0)).toBe(false);  // stoep
    expect(t(0.02, 0)).toBe(false);  // groen
    expect(t(0.1, 0)).toBe(false);   // fietspad
  });
});

describe('extentToKerb', () => {
  it('afstand tot de rijbaanrand, -1 als de start niet op de rijbaan ligt', () => {
    expect(extentToKerb(strip(2.5), 0, 0, 0, 1)).toBeCloseTo(2.5, 0);
    expect(extentToKerb(strip(2.5), 0, 0, 0, -1)).toBeCloseTo(2.5, 0);
    expect(extentToKerb(strip(2.5), 0, 9, 0, 1)).toBe(-1);
  });
});

describe('rijstrook binnen de BGT-rijbaan', () => {
  const lane = (half, r, mid = 0) => {
    const g = buildRoadGraph([road(r)], { roadAt: strip(half, mid) });
    return g.edges.map((e) => ({ z: e.points[2][1], dir: e.points[1][0] - e.points[0][0] }));
  };
  it('brede rijbaan (7 m, as in het midden): gewone ligging ~1,75 m rechts', () => {
    const [oost, west] = lane(3.5);
    expect(oost.dir).toBeGreaterThan(0);
    expect(oost.z).toBeCloseTo(1.75, 0); // oostwaarts: rechts = +z
    expect(west.z).toBeCloseTo(-1.75, 0);
  });
  it('auto blijft met zijn breedte op de rijbaan (kern van de rijstrook ≥ CAR_CLEARANCE van de rand)', () => {
    for (const half of [2.0, 2.5, 3, 3.5, 4.5]) {
      for (const e of lane(half)) expect(Math.abs(e.z)).toBeLessThanOrEqual(Math.max(half - CAR_CLEARANCE, 0) + 0.1);
    }
  });
  it('smalle straat (3,6 m): beide richtingen rijden in het midden', () => {
    const [a, b] = lane(1.8);
    expect(a.z).toBeCloseTo(0, 1);
    expect(b.z).toBeCloseTo(0, 1);
  });
  it('as ligt naast het midden van de rijbaan: rijstrook volgt de rijbaan, niet de as', () => {
    const [oost] = lane(3, {}, 1.0); // rijbaan z = -2 … 4
    expect(oost.z).toBeGreaterThan(1.5); // midden 1 + kwart van 6 = 2,5 → begrensd op 4 − 1,15
    expect(oost.z).toBeLessThanOrEqual(4 - CAR_CLEARANCE + 0.1);
  });
  it('geen BGT (as niet op de rijbaan): standaard laneOffset', () => {
    const g = buildRoadGraph([road()], { roadAt: () => false });
    expect(g.edges[0].points[2][1]).toBeCloseTo(1.5);
  });
  it('geparkeerde auto\'s aan de rand verkleinen de vrije rijbaan: verkeer rijdt in het midden daartussen', () => {
    const g = buildRoadGraph([road({ parking: 'both' })], { roadAt: strip(3.5) }); // 7 − 2·1,95 = 3,1 vrij
    for (const e of g.edges) expect(Math.abs(e.points[2][1])).toBeLessThan(0.3);
  });
  it('zonder roadAt blijft alles zoals het was', () => {
    const g = buildRoadGraph([road()]);
    expect(g.edges[0].off).toBeNull();
    expect(g.edges[0].points).toHaveLength(2);
    expect(g.edges[0].points[1][1]).toBeCloseTo(1.5);
  });
});

describe('geparkeerde auto\'s op de rijbaan', () => {
  const dims = () => ({ length: 4.2, width: 1.8 });
  const roads = [{ id: 5, group: 'road', kind: 'residential', width: 7, parking: 'both', points: [[0, 0], [200, 0]] }];
  it('staan langs de rijbaanrand en nooit half op de stoep', () => {
    const roadAt = strip(3.5);
    const cars = parkedCars(roads, { size: dims, roadAt });
    expect(cars.length).toBeGreaterThan(5);
    for (const c of cars) {
      expect(c.ring.slice(0, 4).every(([x, z]) => roadAt(x, z))).toBe(true);
      expect(Math.abs(c.z)).toBeCloseTo(3.5 - 0.15 - 0.9, 1); // 15 cm van de band
    }
    expect(new Set(cars.map((c) => Math.sign(c.z)))).toEqual(new Set([1, -1]));
  });
  it('te smalle straat: geen geparkeerde auto\'s', () => {
    expect(parkedCars(roads, { size: dims, roadAt: strip(2.4) })).toHaveLength(0);
  });
});

describe('densify', () => {
  it('geen segment langer dan de maximale afstand, uiteinden blijven', () => {
    const d = densify([[0, 0], [23, 0]], 5);
    expect(d[0]).toEqual([0, 0]);
    expect(d.at(-1)).toEqual([23, 0]);
    for (let i = 1; i < d.length; i++) expect(d[i][0] - d[i - 1][0]).toBeLessThanOrEqual(5.0001);
  });
});

describe('smalle eilandstrook naast de rijstrook', () => {
  // rijbaan |z| <= 5 met een 0,5 m brede, licht schuine stoepstrook (x 30..70) op de plek van de rechterrijstrook
  const roadAt = (x, z) => Math.abs(z) <= 5 && !(x > 30 && x < 70 && Math.abs(z - (3 + 0.03 * (x - 50))) <= 0.25);
  it('de auto-omtrek (ook tussen de oude steekpunten) raakt de strook niet', () => {
    const g = buildRoadGraph([road({ width: 10, oneway: true })], { roadAt });
    const e = g.edges[0];
    for (let t = 35; t < 65; t += 0.25) {
      const i = e.cum.findIndex((c) => c >= t), a = e.points[i - 1], b = e.points[i];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), fx = (b[0] - a[0]) / l, fz = (b[1] - a[1]) / l;
      const f = (t - e.cum[i - 1]) / (e.cum[i] - e.cum[i - 1]), px = a[0] + (b[0] - a[0]) * f, pz = a[1] + (b[1] - a[1]) * f;
      for (const [s, r] of [[1.26, 0.8], [1.26, -0.8], [-1.26, 0.8], [-1.26, -0.8]]) expect(roadAt(px + fx * s - fz * r, pz + fz * s + fx * r)).toBe(true);
    }
  });
});
