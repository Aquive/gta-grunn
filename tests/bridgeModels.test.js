import { describe, it, expect, vi } from 'vitest';
import { bridgeSupports } from '../src/lib/abutments.js';
import {
  groupKind, groupRange, waterRuns, movableLayout, movableBridgeParts, railingParts, bridgePalette,
  BRIDGE_PALETTES, VAL_LEN, LEAF_MAX, SLAB_BOTTOM, SEAM, LAMP_RED, GLOW_RED,
} from '../src/lib/bridgeModels.js';
import { BRIDGE_SLAB, WATER } from '../src/layers.js';
import { buildCanals } from '../src/canals.js';
import { findBridges } from '../src/lib/bridges.js';
import { createGrid, findCollision } from '../src/lib/collision.js';
import { createCar, stepCar } from '../src/lib/car.js';

// brug langs +x over een water van x = -6..6 (12 m breed), dek 30 m lang
const mk = (props = {}) => [{ x: 0, z: 0, rot: 0, length: 30, width: 6, name: 'Testbrug', gn: 'Testbrug', p: 1, ...props }];
const inWater = (half = 6) => (x) => Math.abs(x) < half;
const groupOf = (bridges, half = 6) => bridgeSupports(bridges, inWater(half)).find((g) => !g.fallback);
const H = 1.5;
const opts = (extra = {}) => ({ H, level: () => WATER, deckTop: () => 0.14 + H, groundAt: () => 0.25, inWater: inWater(), name: 'Testbrug', ...extra });

describe('soort en palet', () => {
  it('bascule en draaibrug uit bt, ophaalbrug en vast niet', () => {
    expect(groupKind(groupOf(mk({ bt: 'b' })), mk({ bt: 'b' }))).toBe('bascule');
    expect(groupKind(groupOf(mk({ bt: 'd' })), mk({ bt: 'd' }))).toBe('draai');
    expect(groupKind(groupOf(mk({ bt: 'o' })), mk({ bt: 'o' }))).toBeNull();
    expect(groupKind(groupOf(mk({ bt: 'v' })), mk({ bt: 'v' }))).toBeNull();
    expect(groupKind(groupOf(mk()), mk())).toBeNull();
  });
  it('palet is vast per naam en uit de Groningse kleuren', () => {
    expect(bridgePalette('Herebrug')).toBe(bridgePalette('Herebrug'));
    expect(BRIDGE_PALETTES).toContain(bridgePalette('Abrug'));
  });
});

describe('indeling langs de as', () => {
  const g = groupOf(mk({ bt: 'b' }));
  it('as-bereik en natte strook', () => {
    const { a0, a1 } = groupRange(g);
    expect(a0).toBeCloseTo(-15, 1);
    expect(a1).toBeCloseTo(15, 1);
    const runs = waterRuns(g);
    expect(runs).toHaveLength(1);
    expect(runs[0][0]).toBeCloseTo(-6, 0);
    expect(runs[0][1]).toBeCloseTo(6, 0);
  });
  it('bascule: scharnier op de oever, punt aan de overkant, val erachter', () => {
    const l = movableLayout(g, 'bascule');
    expect(l.hinge).toBeCloseTo(l.r0 - 0.3, 5);
    expect(l.tip).toBeCloseTo(l.r1 + 0.3, 5);
    expect(l.valStart).toBeCloseTo(l.hinge - VAL_LEN, 5);
    expect(l.restPier).toBeNull();
    expect(l.seams).toEqual([l.valStart, l.hinge, l.tip]);
    expect(l.ends[0]).toBeLessThan(l.valStart);
    expect(l.ends[1]).toBeGreaterThan(l.r1);
  });
  it('bascule over breed water: klapdeel max LEAF_MAX met rustpijler', () => {
    const wide = groupOf(mk({ bt: 'b', length: 50 }), 15);
    const l = movableLayout(wide, 'bascule');
    expect(l.tip - l.hinge).toBeCloseTo(LEAF_MAX, 5);
    expect(l.restPier).toBeGreaterThan(l.tip);
    expect(l.restPier).toBeLessThan(l.r1);
  });
  it('draaibrug: pijler midden in het water, draaideel over de hele doorvaart', () => {
    const l = movableLayout(groupOf(mk({ bt: 'd' })), 'draai');
    expect(l.pier).toBeCloseTo((l.r0 + l.r1) / 2, 5);
    expect(l.deck[0]).toBeLessThan(l.r0);
    expect(l.deck[1]).toBeGreaterThan(l.r1);
    expect(l.passages).toHaveLength(2);
    expect(l.passages[0]).toBeLessThan(l.pier - l.pierR);
    expect(l.passages[1]).toBeGreaterThan(l.pier + l.pierR);
  });
  it('pijlermaat schaalt met de dekbreedte (begrensd)', () => {
    const r = (w) => movableLayout(groupOf(mk({ bt: 'd', width: w })), 'draai').pierR;
    expect(r(2)).toBe(1.0);
    expect(r(6)).toBeGreaterThan(r(4));
    expect(r(20)).toBe(2.2);
  });
  it('zonder water geen model', () => {
    const dry = bridgeSupports(mk({ bt: 'b' }), () => false);
    expect(dry[0].fallback).toBe(true);
  });
});

describe('onderdelen', () => {
  const finite = (b) => [b.w ?? b.r, b.h, b.x, b.y, b.z].every(Number.isFinite);
  it('bascule: naden net boven het dek, kelder onder de plaat, rood-rood seinen, huisje op de kade', () => {
    const g = groupOf(mk({ bt: 'b' }));
    const m = movableBridgeParts(g, 'bascule', opts());
    expect(m.boxes.every(finite)).toBe(true);
    const seams = m.boxes.filter((b) => b.color === SEAM && b.h === 0.03);
    expect(seams.length).toBeGreaterThanOrEqual(3 * 6);
    for (const s of seams) expect(s.y + s.h / 2).toBeCloseTo(0.14 + H + 0.012, 5);
    // alles onder het dek blijft onder de plaat
    const slabBot = SLAB_BOTTOM + H;
    const kelder = m.boxes.find((b) => b.color === '#8f8c85');
    expect(kelder.y + kelder.h / 2).toBeLessThan(slabBot);
    expect(kelder.y - kelder.h / 2).toBeLessThan(WATER);
    // scheepvaart (2 gevels) + wegverkeer (2 kanten): elk 2 rode lampen
    expect(m.boxes.filter((b) => b.color === GLOW_RED)).toHaveLength(4); // scheepvaartseinen gloeien
    expect(m.boxes.filter((b) => b.color === LAMP_RED)).toHaveLength(4); // verkeerslichten uit (brug dicht voor schepen)
    // huisje: één botsingsrechthoek, op het land
    expect(m.collision).toHaveLength(1);
    for (const [x] of m.collision[0]) expect(Math.abs(x)).toBeGreaterThan(6);
    expect(m.skipPiers).toBe(true);
  });
  it('geen huisje als de kade bezet is', () => {
    const m = movableBridgeParts(groupOf(mk({ bt: 'b' })), 'bascule', opts({ blocked: () => true }));
    expect(m.collision).toHaveLength(0);
  });
  it('draaibrug: ronde pijler van onder het water tot onder de plaat, geen huisje', () => {
    const g = groupOf(mk({ bt: 'd' }));
    const m = movableBridgeParts(g, 'draai', opts());
    expect(m.cyls).toHaveLength(2);
    const [pier, krans] = m.cyls;
    expect(pier.y - pier.h / 2).toBeLessThan(WATER);
    expect(krans.y + krans.h / 2).toBeLessThan(SLAB_BOTTOM + H);
    expect(Math.hypot(pier.x, pier.z)).toBeLessThan(1); // midden in het water (x = -6..6)
    expect(m.collision).toHaveLength(0);
  });
  it('gevelplaat schaalt met de lengte van het beweegbare deel en zit buiten de plaat', () => {
    const g = groupOf(mk({ bt: 'd' }));
    const m = movableBridgeParts(g, 'draai', opts());
    const l = m.layout, fascia = m.boxes.filter((b) => b.color === m.pal.steel && b.d === 0.07);
    expect(fascia).toHaveLength(2);
    for (const f of fascia) {
      expect(f.w).toBeCloseTo(l.deck[1] - l.deck[0] - 0.08, 5);
      expect(Math.abs(f.z)).toBeGreaterThan(g.width / 2 + 0.2); // buiten de plaatrand (width + 0.4)
      expect(f.y + f.h / 2).toBeLessThan(BRIDGE_SLAB + H); // onder de rijbaan
    }
  });
});

describe('hekwerk', () => {
  const br = mk()[0], pal = BRIDGE_PALETTES[0];
  it('op de lijnen van de oude leuning, spijlen schalen met de lengte', () => {
    const parts = railingParts(br, () => 1, pal);
    for (const p of parts) expect(Math.abs(Math.abs(p.z) - (br.width / 2 + 0.1))).toBeLessThan(1e-9);
    const bars = (L) => railingParts({ ...br, length: L }, () => 1, pal).filter((p) => p.open).length;
    expect(bars(30)).toBe(2 * 100);
    expect(bars(60)).toBe(2 * 200);
    expect(parts.filter((p) => p.color === pal.accent && p.w === br.length)).toHaveLength(2); // handregels
  });
});

describe('buildCanals met beweegbare bruggen', () => {
  const lake = { id: 5, polygon: [[-30, -10], [30, -10], [30, 10], [-30, 10], [-30, -10]] };
  const road = { id: 1, group: 'road', width: 6, name: 'Brugweg', points: [[0, -40], [0, 40]] };
  const city = { water: [lake], roads: [road] };
  const stub = () => vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
  for (const bt of ['b', 'd']) {
    it(`soort ${bt}: model zonder extra meshes, brug blijft berijdbaar`, () => {
      stub();
      const plain = findBridges(city);
      const bridges = plain.map((b) => ({ ...b, bt, p: 1, gn: 'Testbrug' }));
      const a = buildCanals({ ...city, bridges: plain }), b = buildCanals({ ...city, bridges });
      vi.unstubAllGlobals();
      expect(b.stats.movableModels).toBe(1);
      expect(b.group.children.length).toBe(a.group.children.length);
      const grid = createGrid(b.collisionPolygons, 50);
      const car = createCar({ x: 0, z: 30, heading: 0 });
      let hit = null;
      for (let i = 0; i < 300 && !hit; i++) { stepCar(car, { throttle: 1, steer: 0, handbrake: false }, 1 / 60); hit = findCollision(grid, car); }
      expect(hit).toBeNull();
      expect(car.z).toBeLessThan(-10);
    });
  }
});
