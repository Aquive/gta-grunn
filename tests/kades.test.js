import { describe, it, expect } from 'vitest';
import { BOEZEM_NAP, boezemNap, WATER_NAP } from '../src/lib/ahn.js';
import { createWaterLevel, DROP_MIN, DROP_MAX } from '../src/lib/waterLevel.js';
import { createLiftField, deckHeights } from '../src/lib/ramps.js';
import { liftStanding } from '../src/lib/liftGeometry.js';
import { bridgeSupports } from '../src/lib/abutments.js';
import { buildContext } from '../src/context.js';

// fix-kades: brughoogtes volgens AHN, panden op de oprit, landhoofden per brug, boezempeil en ringwater

describe('boezempeil', () => {
  it('Diepenring op de Eemsboezem (NAP +0,55), Hoendiep/Van Starkenborghkanaal op Electra (−0,93)', () => {
    expect(BOEZEM_NAP.eems).toBeCloseTo(0.55);
    expect(BOEZEM_NAP.electra).toBeCloseTo(-0.93);
    expect(WATER_NAP).toBe(BOEZEM_NAP.electra);
    expect(boezemNap(243, 753)).toBe(BOEZEM_NAP.eems); // Herebrug
    expect(boezemNap(-245, -209)).toBe(BOEZEM_NAP.eems); // Boteringebrug (Noorderhaven)
    expect(boezemNap(-1620, 735)).toBe(BOEZEM_NAP.electra); // Laan 1940-1945 over het Hoendiep
    expect(boezemNap(700, -450)).toBe(BOEZEM_NAP.electra); // Van Starkenborghkanaal
  });
  it('waterpeil 1,0–3,0 m onder de kade', () => {
    expect(DROP_MIN).toBe(1.0);
    const f = createWaterLevel([[0, 0, 0.4], [50, 0, 5]]);
    expect(f(0, 0)).toBeLessThanOrEqual(-DROP_MIN + 1e-6);
    expect(f(50, 0)).toBeGreaterThanOrEqual(-DROP_MAX - 1e-6);
  });
});

describe('hoogteprofiel per brug (AHN-waarden uit city.json)', () => {
  const cases = [
    ['Herebrug', { movable: true, h: 2.46 }, 2.46],
    ['Emmabrug', { movable: true, h: 2.17 }, 2.17],
    ['Werkmanbrug', { movable: true, h: 1.85 }, 1.85],
    ['Laan 1940-1945', { h: 7.79 }, 7.79],
    ['Suikerbrug', { h: 3.63 }, 3.63],
    ['Maagdenbrug (laag, beweegbaar)', { movable: true, h: 0.4 }, 0.8],
  ];
  for (const [name, extra, want] of cases) {
    it(`${name}: ${want} m`, () => {
      const br = { x: 0, z: 0, rot: 0, length: 14, width: 6, name, ...extra };
      expect(deckHeights([br])[0]).toBeCloseTo(want, 2);
      const f = createLiftField([br]);
      expect(f.lift(0, 0)).toBeCloseTo(want, 2);
    });
  }
});

describe('panden aan het bruggenhoofd (liftStanding)', () => {
  const field = createLiftField([{ x: 0, z: 0, rot: 0, length: 14, width: 6, h: 2.5, movable: true }]);
  it('gevel volgt de oprit: voet op (net onder) het maaiveld, bovenkant even ver omhoog', () => {
    // muur van 10 m hoog langs de oprit, 8 m naast de brugas
    const x0 = 9, x1 = 15, z = 8;
    const pos = new Float32Array([x0, 0, z, x1, 0, z, x1, 10, z, x0, 10, z]);
    const n = liftStanding(pos, field.lift);
    expect(n).toBe(4);
    for (const [i, x] of [[0, x0], [1, x1]]) {
      const L = field.lift(x, z);
      expect(L).toBeGreaterThan(0.5);
      expect(pos[i * 3 + 1]).toBeLessThanOrEqual(L + 1e-6); // voet niet boven de oprit: geen kier
      expect(pos[i * 3 + 1]).toBeGreaterThanOrEqual(L - 0.3 - 1e-6); // en hooguit 0,3 m erin (was: tot L)
    }
    expect(pos[2 * 3 + 1]).toBeCloseTo(10 + field.lift(x1, z), 5);
  });
  it('panden buiten de oprit blijven staan', () => {
    const pos = new Float32Array([500, 0, 500, 500, 12, 500]);
    expect(liftStanding(pos, field.lift)).toBe(0);
    expect([...pos]).toEqual([500, 0, 500, 500, 12, 500]);
  });
});

describe('landhoofden per brug (bridgeSupports)', () => {
  // gracht van 20 m breed (z −10..10), brug langs z in drie stukken (rijbaan + 2 stoepen) en langs de as gesplitst
  const inWater = (x, z) => Math.abs(z) < 10;
  const pieces = [
    { x: 0, z: -4, rot: Math.PI / 2, length: 18, width: 6 },
    { x: 0, z: 6, rot: Math.PI / 2, length: 12, width: 6 },
    { x: 4, z: 0, rot: Math.PI / 2, length: 26, width: 2 },
    { x: -4, z: 0, rot: -Math.PI / 2, length: 26, width: 2 },
  ];
  const [g] = bridgeSupports(pieces, inWater);
  it('één plaat over alle stukken, landhoofden precies op de twee oevers', () => {
    expect(g.fallback).toBeFalsy();
    expect(g.members).toHaveLength(4);
    expect(g.width).toBeCloseTo(10, 1);
    expect(g.shores).toHaveLength(2);
    const zs = g.shores.map((s) => s.z).sort((a, b) => a - b);
    expect(zs[0]).toBeCloseTo(-10, 0);
    expect(zs[1]).toBeCloseTo(10, 0);
    for (const s of g.shores) expect(inWater(s.x, s.z + Math.sign(s.z) * 0.5)).toBe(false); // land aan de buitenkant
    expect(g.piers).toHaveLength(1); // 20 m overspanning > 16 m
  });
  it('niet-evenwijdige stukken: oud model per stuk', () => {
    const [h] = bridgeSupports([pieces[0], { ...pieces[2], rot: 0.3 }], inWater);
    expect(h.fallback).toBe(true);
  });
});

describe('contextring-water op het peilveld', () => {
  it('ringwater ligt 3 cm onder het veld, niet op het oude vaste −2,03', async () => {
    const data = {
      ring: { minX: -100, minZ: -100, maxX: 100, maxZ: 100 }, buildings: [],
      flats: [{ kind: 'water', width: 0, points: [[10, 10], [40, 10], [40, 40], [10, 40]] }],
    };
    const level = () => -1.25;
    const g = await buildContext(data, { minX: -1, minZ: -1, maxX: 1, maxZ: 1 }, { pause: async () => {}, level });
    const m = g.getObjectByName('context-gebouwen');
    const p = m.geometry.attributes.position.array;
    const ys = new Set();
    for (let i = 1; i < p.length; i += 3) ys.add(Math.round(p[i] * 100) / 100);
    expect(ys.has(-1.28)).toBe(true);
    expect(ys.has(-2.03)).toBe(false);
  });
});
