// Verhoogde stoep: stoep een trottoirband boven de rijbaan, banden op de BGT-grens, pleinen/winkelstraten vlak,
// surfaceY volgt, auto's rijden er zacht op (footprintPose-rol + rideSmooth).
import { describe, it, expect } from 'vitest';
import { ROAD, PED, SIDEWALK, KERB_RISE, MARKING, MIN_GAP, GROUND, LAYER_Y, STACK } from '../src/layers.js';
import { applyGroundProfiles, isRaised, kerbCarriage, raisedSide } from '../src/lib/groundSurface.js';
import { raisedEdges } from '../src/lib/groundCover.js';
import { createSurfaceIndex, footprintPose } from '../src/lib/surface.js';
import { createRideSmoother } from '../src/lib/rideSmooth.js';
import { raisedKerbTris } from '../src/roadDetails.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Woonstraat langs z = 2 (rijbaan z 0..4), stoepen erlangs, berm, plein, winkelstraat en een erf waar een weg over loopt
const make = () => ({
  roads: [
    { id: 1, name: 'Woonstraat', group: 'road', kind: 'residential', width: 6, points: [[1, 2], [39, 2]] },
    { id: 2, name: 'Folkingestraat', group: 'pedestrian', kind: 'pedestrian', width: 6, points: [[100, 2], [140, 2]] },
    { id: 3, name: 'Erfweg', group: 'road', kind: 'service', width: 4, points: [[205, 2], [235, 2]] },
  ],
  plazas: [{ name: 'Plein', polygon: rect(0, 20, 10, 30) }],
  ground: [
    { cls: 'asfalt', surf: 'asfalt', rings: [rect(0, 0, 40, 4)] },               // 0 rijbaan
    { cls: 'trottoir', surf: 'tegels', rings: [rect(0, 4, 40, 7)] },              // 1 stoep noord
    { cls: 'gras', surf: '', rings: [rect(0, 7, 40, 10)] },                       // 2 berm
    { cls: 'trottoir', surf: 'tegels', rings: [rect(0, -3, 40, 0)] },             // 3 stoep zuid (zuidrand: gebouw = niets)
    { cls: 'trottoir', surf: 'tegels', rings: [rect(0, 20, 10, 30)] },            // 4 plein
    { cls: 'rijklinker', surf: 'gebakken klinkers', rings: [rect(100, 0, 140, 4)] }, // 5 winkelstraat
    { cls: 'trottoir', surf: 'gebakken klinkers', rings: [rect(100, 4, 140, 7)] },   // 6 winkelstraat-stoep
    { cls: 'verhard', surf: 'betonstraatstenen', rings: [rect(200, -2, 240, 6)] },   // 7 erf met weg erover
  ],
});
const build = () => { const city = make(); const res = applyGroundProfiles(city, { inRing: (x) => x >= 100 && x < 150 }); return { city, ...res }; };

describe('laag: verhoogde stoep', () => {
  it('ligt 10–12 cm boven de rijbaan en ruim boven de markering, buiten de laagstapel', () => {
    expect(SIDEWALK - ROAD).toBeCloseTo(KERB_RISE, 9);
    expect(KERB_RISE).toBeGreaterThanOrEqual(0.1);
    expect(KERB_RISE).toBeLessThanOrEqual(0.12);
    expect(SIDEWALK - MARKING).toBeGreaterThanOrEqual(MIN_GAP);
    expect(STACK.some((l) => l.name === 'SIDEWALK')).toBe(false);
    expect(LAYER_Y.SIDEWALK).toBe(SIDEWALK);
    expect(LAYER_Y.ROAD).toBe(ROAD);
  });
  it('raisedSide: alleen stoepklassen, niet vlak, niet in een plein', () => {
    expect(raisedSide('trottoir')).toBe(true);
    expect(raisedSide('verhard')).toBe(true);
    expect(raisedSide('trottoir', { flat: true })).toBe(false);
    expect(raisedSide('trottoir', { plaza: true })).toBe(false);
    expect(raisedSide('fietspad')).toBe(false);
    expect(raisedSide('asfalt')).toBe(false);
    expect(raisedSide('gras')).toBe(false);
  });
});

describe('applyGroundProfiles: welke stoep ligt verhoogd', () => {
  it('woonstraat-stoep verhoogd; plein, winkelstraat en bereden erf op één niveau', () => {
    const { city, stats } = build();
    const g = city.ground;
    expect(g[1].layer).toBe('SIDEWALK');
    expect(g[3].layer).toBe('SIDEWALK');
    expect(g[0].layer).toBe('ROAD');
    expect(g[2].layer).toBe('GREEN');
    expect(g[4].layer).toBe('PED'); // plein
    expect(g[6].flat).toBe(true);
    expect(g[6].layer).toBe('PED'); // winkelstraat (profiel vlak)
    expect(g[7].layer).toBe('PED'); // er loopt een rijweg overheen
    expect(stats.raised).toBe(2);
    expect(isRaised(g[1])).toBe(true);
    expect(isRaised(g[4])).toBe(false);
  });
  it('echte winkelstraten en de Grote Markt blijven vlak (profielen)', () => {
    const { city } = build();
    expect(city.ground[5].flat).toBe(true);
    expect(isRaised(city.ground[5])).toBe(false);
  });
});

describe('surfaceY op stoep en rijbaan', () => {
  it('stoep een trottoirband hoger dan de rijbaan, plein en winkelstraat zonder trede', () => {
    const { city } = build();
    const y = createSurfaceIndex(city, () => 0);
    expect(y(20, 2)).toBeCloseTo(ROAD);
    expect(y(20, 5.5)).toBeCloseTo(SIDEWALK);
    expect(y(20, -1.5)).toBeCloseTo(SIDEWALK);
    expect(y(20, 5.5) - y(20, 2)).toBeGreaterThanOrEqual(0.1);
    expect(y(5, 25)).toBeCloseTo(PED); // plein: vlak
    // winkelstraat: rijbaan en stoep binnen 2 cm (laagstapel), geen trottoirband
    expect(Math.abs(y(120, 5.5) - y(120, 2))).toBeLessThanOrEqual(0.02 + 1e-9);
    expect(y(220, 4)).toBeLessThan(SIDEWALK); // bereden erf
  });
  it('op een brugoprit: zichtbare bovenkant max(SIDEWALK, PED + lift)', () => {
    const { city } = build();
    const lift = (x) => (x > 30 ? (x - 30) * 0.05 : 0);
    const y = createSurfaceIndex(city, lift);
    expect(y(20, 5.5)).toBeCloseTo(SIDEWALK);
    expect(y(32, 5.5)).toBeCloseTo(SIDEWALK); // lift 0,1: stoep ligt nog hoger dan de opgetilde voetgangersstrook
    expect(y(39, 5.5)).toBeCloseTo(PED + 0.45); // lift 0,45: de opgetilde strook
    expect(y(39, 2)).toBeCloseTo(ROAD + 0.45);
    // continu langs de oprit
    let prev = y(30, 5.5);
    for (let x = 30.1; x < 40; x += 0.1) { const v = y(x, 5.5); expect(Math.abs(v - prev)).toBeLessThan(0.02); prev = v; }
  });
});

describe('raisedEdges: banden op de BGT-grens', () => {
  it('hoge band naar de rijbaan, opsluitband naar de berm, niets naar een gebouw; normaal naar de stoep', () => {
    const { city, index } = build();
    const e = raisedEdges(city.ground, index, { isRaised, isCarriage: kerbCarriage });
    const kerbs = e.filter((p) => p.kind === 'kerb'), edges = e.filter((p) => p.kind === 'edge');
    const len = (l) => l.reduce((s, p) => s + Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), 0);
    expect(len(kerbs)).toBeCloseTo(80, 5); // twee kanten van 40 m
    expect(len(edges)).toBeCloseTo(40, 5); // stoep noord | berm
    for (const p of kerbs) {
      if (Math.abs(p.a[1] - 4) < 1e-9) expect(p.nz).toBeCloseTo(1); // noordstoep: van de rijbaan (z < 4) naar de stoep
      else { expect(p.a[1]).toBeCloseTo(0); expect(p.nz).toBeCloseTo(-1); }
    }
    for (const p of edges) { expect(p.a[1]).toBeCloseTo(7); expect(p.nz).toBeCloseTo(-1); }
    expect(kerbs.length).toBeLessThanOrEqual(2); // per polygoonzijde samengevoegd
    // geen rand langs de winkelstraat (vlak) of het plein
    expect(e.every((p) => p.a[0] <= 40 && p.b[0] <= 40)).toBe(true);
  });
  it('skip slaat stukken over (brugopritten)', () => {
    const { city, index } = build();
    const e = raisedEdges(city.ground, index, { isRaised, isCarriage: kerbCarriage, skip: (x) => x > 20 });
    expect(e.every((p) => Math.max(p.a[0], p.b[0]) <= 20 + 1e-9)).toBe(true);
  });
  it('gaten in een stoepvlak: normaal wijst ook dan de stoep in', () => {
    const items = [
      { cls: 'trottoir', layer: 'SIDEWALK', rings: [rect(0, 0, 10, 10), rect(4, 4, 6, 6)] },
      { cls: 'asfalt', layer: 'ROAD', rings: [rect(4, 4, 6, 6)] },
    ];
    const index = { at: (x, z) => (x > 4 && x < 6 && z > 4 && z < 6 ? items[1] : x >= 0 && x <= 10 && z >= 0 && z <= 10 ? items[0] : null) };
    const e = raisedEdges(items, index, { isRaised, isCarriage: kerbCarriage });
    expect(e.length).toBe(4);
    for (const p of e) {
      const mx = (p.a[0] + p.b[0]) / 2, mz = (p.a[1] + p.b[1]) / 2;
      const ix = mx + p.nx * 0.5, iz = mz + p.nz * 0.5; // een halve meter de stoep in: buiten het gat
      expect(ix < 4 || ix > 6 || iz < 4 || iz > 6).toBe(true);
    }
  });
});

describe('bandgeometrie', () => {
  it('band van de grond tot net boven de stoep, goot op de rijbaan; opsluitband zonder goot', () => {
    const tris = [], cols = [];
    raisedKerbTris([{ a: [0, 4], b: [10, 4], nx: 0, nz: 1, kind: 'kerb' }, { a: [0, 7], b: [10, 7], nx: 0, nz: -1, kind: 'edge' }], tris, cols);
    expect(cols.length).toBe(tris.length);
    const ys = tris.flat().map((p) => p[1]);
    expect(Math.min(...ys)).toBe(GROUND);
    expect(Math.max(...ys)).toBeGreaterThan(SIDEWALK);
    expect(Math.max(...ys)).toBeLessThanOrEqual(SIDEWALK + 0.02);
    // band ligt aan de stoepzijde (z ≥ 4), goot aan de rijbaanzijde (z < 4) net boven de rijbaan
    const kerbTris = tris.slice(0, 6), gutter = tris.slice(6, 8), edge = tris.slice(8);
    for (const t of kerbTris) for (const p of t) expect(p[2]).toBeGreaterThanOrEqual(4 - 1e-9);
    for (const t of gutter) for (const p of t) { expect(p[2]).toBeLessThanOrEqual(4 + 1e-9); expect(p[1]).toBeGreaterThan(ROAD); expect(p[1]).toBeLessThan(MARKING); }
    expect(edge.length).toBe(6);
    for (const t of edge) for (const p of t) expect(p[2]).toBeLessThanOrEqual(7 + 1e-9);
  });
});

describe('auto aan de stoeprand', () => {
  const { city } = build();
  const y = createSurfaceIndex(city, () => 0);
  const HL = 1.3, HW = 0.8;

  it('half op de stoep: gemiddelde hoogte en een rolhoek, geen zwevende kant', () => {
    // rijdend langs de straat (koers +x = π/2), rechterwielen (z+) op de noordstoep
    const f = footprintPose(20, 4 - 0.8 + 0.8 + 0.05, Math.PI / 2, HL, HW, y);
    expect(f.y).toBeCloseTo((ROAD + SIDEWALK) / 2, 5);
    expect(Math.abs(f.roll)).toBeGreaterThan(0.05);
    expect(f.pitch).toBeCloseTo(0, 9);
    const flat = footprintPose(20, 2, Math.PI / 2, HL, HW, y);
    expect(flat.y).toBeCloseTo(ROAD); expect(flat.roll).toBe(0); expect(flat.pitch).toBe(0);
  });

  it('dwars de stoep op (langzaam en snel): hoogte blijft tussen rijbaan en stoep, geen lancering, glad', () => {
    for (const speed of [2, 6, 15]) {
      const smooth = createRideSmoother(), dt = 1 / 60;
      let prev = null, maxStep = 0;
      for (let z = 1; z <= 5.5; z += speed * dt) { // tot alle vier de wielen op de stoep (4–7 m) staan
        const f = footprintPose(20, z, 0, HL, HW, y); // koers 0 = −z … rijrichting maakt niet uit voor de hoogte
        const s = smooth(20, z, f.y, f.pitch, dt, f.roll);
        expect(s.y).toBeGreaterThanOrEqual(ROAD - 0.06);
        expect(s.y).toBeLessThanOrEqual(SIDEWALK + 0.06);
        expect(Math.abs(s.pitch)).toBeLessThan(0.1);
        if (prev !== null) maxStep = Math.max(maxStep, Math.abs(s.y - prev));
        prev = s.y;
      }
      let rest = null;
      for (let i = 0; i < 30; i++) { const f = footprintPose(20, 5.5, 0, HL, HW, y); rest = smooth(20, 5.5, f.y, f.pitch, dt, f.roll); }
      expect(rest.y).toBeCloseTo(SIDEWALK, 2); // uitgeveerd: op de stoep
      if (speed <= 6) expect(maxStep).toBeLessThan(0.03); // vering: geen sprong van een halve band per frame
    }
  });

  it('vering laat een gladde oprit ongemoeid en reset bij een teleport', () => {
    const smooth = createRideSmoother(), dt = 1 / 60;
    for (let i = 0; i < 120; i++) {
      const x = i * 0.4, yy = ROAD + x * 0.08; // 24 m/s, 8 % helling
      const s = smooth(x, 0, yy, 0.08, dt);
      expect(s.y).toBeCloseTo(yy, 9);
    }
    const t = smooth(500, 500, 3, 0, dt);
    expect(t.y).toBe(3);
  });
});
