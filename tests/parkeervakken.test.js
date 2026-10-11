import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { project } from '../src/lib/coords.js';
import { bayType, bayKind, minRect, bayFromFeature, deriveBays, baySlots, bayMarkings, bayGrid, inBay, parkedFromBays, mergeParked, roadFlow, OCCUPANCY, hash01 } from '../src/lib/parkeervakken.js';
import { parkedRing, parkedCars } from '../src/lib/parking.js';
import { createSegIndex } from '../src/lib/roadDetails.js';

// polygoon (lon/lat) van een rechthoek met middelpunt (x, z) m, lengte l langs richting (dx, dz) en breedte w
const ORIGIN = { lat: 53.2194, lon: 6.5665 };
const lonlat = (x, z) => {
  const R = 6371000, D = Math.PI / 180;
  return [ORIGIN.lon + x / (R * D * Math.cos(ORIGIN.lat * D)), ORIGIN.lat - z / (R * D)];
};
function feature(x, z, l, w, ang, props = {}) {
  const ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux;
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => lonlat(x + ux * a * l / 2 + vx * b * w / 2, z + uz * a * l / 2 + vz * b * w / 2));
  return { geometry: { type: 'Polygon', coordinates: [[...c, c[0]]] }, properties: { GROEPERING: 'Betaald', SOORT: 'langsparkeren', MARKERING: 'gemarkeerd', ...props } };
}

describe('typen en soorten', () => {
  it('mapt GROEPERING en SOORT', () => {
    expect(bayType('Gehandicapten kenteken')).toBe('i');
    expect(bayType('Elektrisch autodate')).toBe('e');
    expect(bayType('Autodate')).toBe('a');
    expect(bayType('Laden en lossen')).toBe('l');
    expect(bayType('Vergunninghouder')).toBe('v');
    expect(bayType('Betaald')).toBe('b');
    expect(bayType('Taxi')).toBe('t');
    expect(bayType(null)).toBe('o');
    expect(bayKind('haaksparkeren')).toBe('h');
    expect(bayKind('visgraatparkeren')).toBe('v');
    expect(bayKind('langsparkeren')).toBe('l');
    expect(bayKind(null)).toBe('l');
  });
});

describe('omzetting WFS-polygoon', () => {
  it('geeft middelpunt, maten en richting van de lange as', () => {
    const p = project(...[lonlat(100, -50)[1], lonlat(100, -50)[0]]);
    const b = bayFromFeature(feature(100, -50, 5.5, 2, 0));
    expect(b[0]).toBeCloseTo(p.x, 1); expect(b[1]).toBeCloseTo(p.z, 1);
    expect(b[2]).toBeCloseTo(5.5, 1); expect(b[3]).toBeCloseTo(2, 1);
    expect(b[4]).toBeCloseTo(Math.PI / 2, 2); // as naar oost: heading π/2 (0 = -z)
    expect(b.slice(5)).toEqual(['b', 'l', 1]);
  });
  it('richting is mod π: een as naar het noorden en zuiden zijn gelijk', () => {
    const h = bayFromFeature(feature(0, 0, 5, 2, Math.PI / 2))[4];
    expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(Math.PI);
    expect(Math.min(h, Math.PI - h)).toBeLessThan(0.02);
  });
  it('wijst onbruikbare vormen af en filtert op speelgebied', () => {
    expect(bayFromFeature({ geometry: null })).toBeNull();
    expect(bayFromFeature(feature(0, 0, 60, 2, 0))).toBeNull();
    expect(bayFromFeature(feature(0, 0, 5, 0.5, 0))).toBeNull();
    const fs = [feature(0, 0, 5, 2, 0), feature(500, 0, 5, 2, 0, { GROEPERING: 'Gehandicapten algemeen' })];
    const r = deriveBays(fs, { inside: (x) => x < 100 });
    expect(r.bays).toHaveLength(1); expect(r.stats.weg).toBe(1);
  });
  it('minRect van een schuine rechthoek', () => {
    const r = minRect([[0, 0], [4, 3], [3.4, 3.8], [-0.6, 0.8]]);
    expect(r.len).toBeGreaterThan(r.wid);
    expect(r.len).toBeCloseTo(5, 1);
  });
});

describe('plekken', () => {
  it('splitst langsvakken en haaksstroken', () => {
    expect(baySlots([0, 0, 5.5, 2, 0, 'b', 'l', 1])).toHaveLength(1);
    const two = baySlots([0, 0, 11.4, 2, 0, 'b', 'l', 1]);
    expect(two).toHaveLength(2);
    expect(two[1].z - two[0].z).toBeCloseTo(-5.7, 1); // richting 0 = -z
    const strip = baySlots([0, 0, 12.5, 5, 0, 'b', 'h', 1]); // strook: diepte = breedte
    expect(strip).toHaveLength(5);
    expect(strip[0].depth).toBe(5);
    expect(Math.abs(strip[0].ax)).toBeCloseTo(1, 5); // autoas haaks op de strook
    const single = baySlots([0, 0, 5, 2.5, 0, 'b', 'h', 1]);
    expect(single).toHaveLength(1);
    expect(single[0].az).toBeCloseTo(-1, 5); // diepte langs de lange as
  });
  it('visgraat staat schuin', () => {
    const [s] = baySlots([0, 0, 5, 2.5, 0, 'b', 'v', 1]);
    expect(Math.abs(s.az)).toBeLessThan(0.9);
    expect(Math.abs(s.ax)).toBeGreaterThan(0.3);
  });
});

describe('markering', () => {
  it('tekent lijnen voor gemarkeerde vakken, niets voor ongemarkeerd (behalve laden/lossen geel)', () => {
    const m1 = bayMarkings([[0, 0, 5.5, 2, 0, 'b', 'l', 1]]);
    expect(m1.line.tris.length).toBeGreaterThan(0);
    expect(new Set(m1.line.colors)).toEqual(new Set(['#f2f2ee']));
    expect(m1.fill.tris).toHaveLength(0);
    expect(bayMarkings([[0, 0, 5.5, 2, 0, 'b', 'l', 0]]).line.tris).toHaveLength(0);
    const l = bayMarkings([[0, 0, 5.5, 2, 0, 'l', 'l', 0]]);
    expect(l.line.tris.length).toBeGreaterThan(0);
    expect(new Set(l.line.colors)).toEqual(new Set(['#e2b91f', '#f2f2ee'])); // gele lijnen + witte tekst LADEN LOSSEN
  });
  it('invalidenvak is blauw met wit symbool, laadpaalvak groen', () => {
    const i = bayMarkings([[0, 0, 5, 2.5, 0, 'i', 'h', 1]]);
    expect(new Set(i.fill.colors)).toEqual(new Set(['#1f5fb4']));
    expect(i.line.tris.length).toBeGreaterThan(30); // lijnen + symbool
    const e = bayMarkings([[0, 0, 5.5, 2, 0, 'e', 'l', 1]]);
    expect(new Set(e.fill.colors)).toEqual(new Set(['#2f9a55']));
  });
  it('driehoeken kijken omhoog  en blijven rond het vak', () => {
    const { line, fill } = bayMarkings([[10, 20, 5.5, 2, 0.7, 'i', 'l', 1]]);
    for (const t of [...line.tris, ...fill.tris]) {
      const a = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
      expect(a).toBeLessThan(0); // omhoog = negatief kruisproduct in x/z (zoals roadDetails)
      for (const [x, z] of t) expect(Math.hypot(x - 10, z - 20)).toBeLessThan(4);
    }
  });
  it('accept laat vakken weg', () => {
    expect(bayMarkings([[0, 0, 5.5, 2, 0, 'b', 'l', 1]], () => false).line.tris).toHaveLength(0);
  });
});

const size = () => ({ length: 4.4, width: 1.8 });
const opts = (o = {}) => ({ size, ringOf: parkedRing, ...o });

describe('geparkeerde auto\'s in vakken', () => {
  const bays = [];
  for (let i = 0; i < 40; i++) bays.push([i * 6, 0, 5.5, 2, Math.PI / 2, 'b', 'l', 1]);
  it('staat in het midden van een plek, langs het vak, met de verwachte bezetting', () => {
    const cars = parkedFromBays(bays, opts());
    expect(cars.length).toBeGreaterThan(40 * 0.55); expect(cars.length).toBeLessThan(40 * 0.95);
    for (const c of cars) {
      expect(Math.abs(c.z)).toBeLessThan(0.01);
      expect(Math.abs(Math.sin(c.heading))).toBeGreaterThan(0.99); // langs oost-west
      expect(c.ring).toHaveLength(5);
    }
  });
  it('is deterministisch en laat invalidenvakken vrijwel leeg', () => {
    expect(parkedFromBays(bays, opts()).map((c) => c.id)).toEqual(parkedFromBays(bays, opts()).map((c) => c.id));
    const inv = bays.map((b) => [...b.slice(0, 5), 'i', 'l', 1]);
    expect(parkedFromBays(inv, opts()).length).toBeLessThan(10);
    expect(OCCUPANCY.i).toBeLessThan(OCCUPANCY.b);
    const laden = bays.map((b) => [...b.slice(0, 5), 'l', 'l', 1]);
    expect(parkedFromBays(laden, opts()).length).toBeLessThan(bays.length * 0.4);
  });
  it('respecteert blocked', () => {
    expect(parkedFromBays(bays, opts({ blocked: () => true }))).toHaveLength(0);
  });
  it('rijdt mee met de weg: rechts mee, links tegen de tekenrichting', () => {
    // weg naar oost langs z = 0: een vak ten zuiden (z = +4, rechts in de tekenrichting) → neus naar oost, ten noorden → west
    const index = createSegIndex([{ id: 1, group: 'road', points: [[-50, 0], [250, 0]], width: 6 }]);
    const flow = roadFlow(index);
    expect(flow(10, 4)).toMatchObject({ side: 1 });
    expect(flow(10, -4)).toMatchObject({ side: -1 });
    const south = parkedFromBays([[0, 4, 5.5, 2, Math.PI / 2, 'b', 'l', 1]], opts({ flowDir: flow, occupancy: { b: 1 } }));
    const north = parkedFromBays([[0, -4, 5.5, 2, Math.PI / 2, 'b', 'l', 1]], opts({ flowDir: flow, occupancy: { b: 1 } }));
    expect(Math.sin(south[0].heading)).toBeGreaterThan(0.99);
    expect(Math.sin(north[0].heading)).toBeLessThan(-0.99);
  });
  it('haaksstrook: auto\'s haaks op de strook', () => {
    const cars = parkedFromBays([[0, 0, 12.5, 5, Math.PI / 2, 'b', 'h', 1]], opts({ occupancy: { b: 1 } }));
    expect(cars).toHaveLength(5);
    for (const c of cars) expect(Math.abs(Math.cos(c.heading))).toBeGreaterThan(0.99); // noord-zuid
    expect(new Set(cars.map((c) => Math.round(c.x))).size).toBe(5);
  });
});

describe('samenvoegen met straatrandplaatsing', () => {
  it('oude auto\'s binnen een vak vervallen, daarbuiten blijven ze', () => {
    const bays = [[0, 0, 5.5, 2, Math.PI / 2, 'b', 'l', 1]];
    const cells = bayGrid(bays);
    expect(inBay(cells, 1, 0.5)).toBe(true);
    expect(inBay(cells, 1, 6)).toBe(false);
    expect(inBay(cells, 80, 0)).toBe(false);
    const road = [{ id: 1, x: 1, z: 0.5 }, { id: 2, x: 80, z: 0 }];
    const merged = mergeParked(road, [{ id: 9, x: 0, z: 0, bay: true }], cells);
    expect(merged.map((c) => c.id)).toEqual([2, 9]);
  });
  it('hash01 ligt in [0, 1)', () => {
    for (let i = 0; i < 200; i++) { const h = hash01(i, 5); expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(1); }
  });
});

describe.skipIf(!existsSync('public/parkeervakken.json'))('public/parkeervakken.json', () => {
  const doc = JSON.parse(readFileSync('public/parkeervakken.json', 'utf8'));
  it('heeft vakken in het centrum met alle typen', () => {
    expect(doc.bays.length).toBeGreaterThan(1000);
    for (const b of doc.bays) { expect(b).toHaveLength(8); expect(b[2]).toBeGreaterThanOrEqual(b[3]); }
    const types = new Set(doc.bays.map((b) => b[5]));
    for (const t of ['b', 'v', 'i', 'e', 'l']) expect(types.has(t)).toBe(true);
  });
  it('geeft een bruikbare parkeerplaatsing', () => {
    const cars = parkedFromBays(doc.bays, opts());
    expect(cars.length).toBeGreaterThan(500);
    expect(parkedCars).toBeTypeOf('function');
  });
});

describe('laad-/lostekst per wegkant', () => {
  it('draait de tekst 180 graden als de weg aan de +v-kant ligt', async () => {
    const { bayMarkings, textRuns, roadPointNear } = await import('../src/lib/parkeervakken.js');
    const bay = [[0, 0, 6, 2.2, 0, 'l', 'l', 0]], n = textRuns().length * 2;
    const meanX = (r) => { const t = r.line.tris.slice(-n).flat(); return t.reduce((a, p) => a + p[0], 0) / t.length; };
    const none = meanX(bayMarkings(bay)), minus = meanX(bayMarkings(bay, () => true, () => [-5, 0])), plus = meanX(bayMarkings(bay, () => true, () => [5, 0]));
    expect(minus).toBeCloseTo(none, 9);
    expect(Math.sign(plus)).toBe(-Math.sign(minus));
    expect(Math.abs(plus + minus)).toBeLessThan(1e-9);
    expect(bayMarkings(bay, () => true, () => null).line.tris).toHaveLength(bayMarkings(bay).line.tris.length);
    const idx = { cell: 24, cells: new Map([['0,0', [{ a: [4, -10], b: [4, 10] }]]]) };
    const p = roadPointNear(idx)(0, 3);
    expect(p[0]).toBeCloseTo(4); expect(p[1]).toBeCloseTo(3);
  });
});

describe('symbolen en laad-/lostekst', () => {
  it('textRuns levert tekst voor LADEN en LOSSEN binnen een blok van 12 cellen hoog', async () => {
    const { textRuns } = await import('../src/lib/parkeervakken.js');
    const runs = textRuns();
    expect(runs.length).toBeGreaterThan(30);
    for (const [x, y, w, h] of runs) { expect(Math.abs(y) + h / 2).toBeLessThanOrEqual(6); expect(Math.abs(x) + w / 2).toBeLessThanOrEqual(12); }
  });
  it('laadvak (l) krijgt meer markering dan hetzelfde vak zonder tekst (kort vak)', async () => {
    const { bayMarkings } = await import('../src/lib/parkeervakken.js');
    const long = bayMarkings([[0, 0, 6, 2.2, 0, 'l', 'l', 1]]).line.tris.length;
    const short = bayMarkings([[0, 0, 3, 2.2, 0, 'l', 'l', 1]]).line.tris.length;
    expect(long).toBeGreaterThan(short + 60);
  });
  it('iconScale vergroot het symbool tot een maximum en past in kleine plekken', async () => {
    const { iconScale } = await import('../src/lib/parkeervakken.js');
    expect(iconScale(4.5, 2.3)).toBeGreaterThan(1.5);
    expect(iconScale(10, 10)).toBeLessThanOrEqual(2.1);
    expect(iconScale(1.2, 1.0)).toBeLessThan(1.2);
  });
});
