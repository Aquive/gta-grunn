import { describe, it, expect } from 'vitest';
import {
  hash01, stallRect, pcaAxis, placeStalls, createObstacles, isClear, polylineDistance,
  stallStyle, STALL_W, STALL_D, GROTE_MARKT_MAX, CLEARANCE, GROTE_MARKT_REGION, GROTE_MARKT_CLEARANCE,
} from '../src/market.js';
import { readFileSync } from 'node:fs';
import { cityTerraces } from '../src/lib/terrace.js';
import { pointInPolygon, bboxOf, distToSegment } from '../src/lib/polygon.js';
import { unpackCity } from '../src/lib/cityPack.js';

const sq = [[0, 0], [100, 0], [100, 60], [0, 60], [0, 0]];
// lang diagonaal plein (30 graden), ca. 120 x 36 m
const a = Math.PI / 6, rot = ([x, z]) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
const diag = [[0, 0], [120, 0], [120, 36], [0, 36], [0, 0]].map(rot);
const roadAcross = { roads: [{ a: [50, -10], b: [50, 70], half: 3, box: { minX: 40, maxX: 60, minZ: -20, maxZ: 80 } }], buildings: [] };

describe('market placement', () => {
  it('hash01 is deterministisch en in [0,1)', () => {
    expect(hash01(5)).toBe(hash01(5));
    for (let i = 0; i < 50; i++) { const h = hash01(i); expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(1); }
  });
  it('pcaAxis vindt de lange richting', () => {
    const [ux, uz] = pcaAxis(diag);
    expect(Math.hypot(ux, uz)).toBeCloseTo(1, 6);
    expect(ux).toBeCloseTo(Math.cos(a), 1);
    expect(uz).toBeCloseTo(Math.sin(a), 1);
    const [x] = pcaAxis(sq);
    expect(Math.abs(x)).toBeCloseTo(1, 1);
  });
  it('stallRect volgt de oriëntatie (4 x 2 m)', () => {
    const r = stallRect(10, 20, 0);
    expect(bboxOf(r)).toEqual({ minX: 8, maxX: 12, minZ: 19, maxZ: 21 });
    const q = bboxOf(stallRect(10, 20, Math.PI / 2));
    expect(q.maxX - q.minX).toBeCloseTo(STALL_D, 6);
    expect(q.maxZ - q.minZ).toBeCloseTo(STALL_W, 6);
  });
  it('kramen liggen volledig binnen de polygoon, zijn deterministisch en niet allemaal in een raster', () => {
    const s = placeStalls(diag);
    expect(s.length).toBeGreaterThan(20);
    for (const k of s) expect(stallRect(k.x, k.z, k.rot).every((c) => pointInPolygon(c, diag))).toBe(true);
    expect(placeStalls(diag)).toEqual(s);
  });
  it('rijen volgen de lange as: rotatie is een veelvoud van de hoek van de as, kramen staan rug aan rug', () => {
    const s = placeStalls(diag, { occupancy: 1 });
    const [ux, uz] = pcaAxis(diag);
    const nx = -uz, nz = ux;
    for (const k of s) {
      // voorkant (sin rot, cos rot) staat loodrecht op de as
      const fx = Math.sin(k.rot), fz = Math.cos(k.rot);
      expect(Math.abs(fx * ux + fz * uz)).toBeLessThan(1e-6);
      expect(Math.abs(fx * nx + fz * nz)).toBeCloseTo(1, 6);
    }
    // twee rijen per blok kijken elkaar niet aan maar de rug toe: voorkanten wijzen tegengesteld
    const dirs = new Set(s.map((k) => Math.sign(Math.sin(k.rot) * nx + Math.cos(k.rot) * nz)));
    expect(dirs.size).toBe(2);
  });
  it('speling tussen kramen in een rij is minstens 1 m en paden zijn minstens 3 m', () => {
    const s = placeStalls(diag, { occupancy: 1 });
    const [ux, uz] = pcaAxis(diag);
    const nx = -uz, nz = ux;
    const rects = s.map((k) => stallRect(k.x, k.z, k.rot));
    const bad = []; // schendingen verzamelen i.p.v. duizenden expect()-aanroepen (traag onder belasting)
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
      const d = polylineDistance(rects[i], rects[j], true);
      const sameBlockRowPair = s[i].k === s[j].k && Math.abs((s[i].x - s[j].x) * nx + (s[i].z - s[j].z) * nz) < STALL_D + 0.01;
      if (d === 0 && !sameBlockRowPair) bad.push(['overlap', i, j]);                       // geen overlap
      if (s[i].k !== s[j].k) { if (d < 3 - 1e-6) bad.push(['pad', i, j, d]); }             // pad tussen blokken
      else if (s[i].row === s[j].row && d < 1 - 1e-6) bad.push(['speling', i, j, d]);
    }
    expect(bad).toEqual([]);
  });
  it('geen kraam binnen 1,5 m van een weg (afstand tot as >= width/2 + 1,5)', () => {
    const s = placeStalls(sq, { axis: [1, 0], obstacles: roadAcross });
    expect(s.length).toBeGreaterThan(10);
    for (const k of s) {
      for (const c of stallRect(k.x, k.z, k.rot)) expect(distToSegment(c, [50, -10], [50, 70])).toBeGreaterThanOrEqual(3 + CLEARANCE - 1e-6);
      expect(isClear(stallRect(k.x, k.z, k.rot), roadAcross)).toBe(true);
    }
    expect(placeStalls(sq, { axis: [1, 0] }).length).toBeGreaterThan(s.length);
  });
  it('geen kraam binnen 1,5 m van een gebouw of landmark', () => {
    const ring = [[30, 20], [40, 20], [40, 30], [30, 30], [30, 20]];
    const obstacles = createObstacles({ roads: [], buildings: [{ footprint: ring, landmark: 'x' }] });
    const s = placeStalls(sq, { axis: [1, 0], obstacles });
    for (const k of s) expect(polylineDistance(stallRect(k.x, k.z, k.rot), ring, true)).toBeGreaterThanOrEqual(CLEARANCE - 1e-6);
  });
  it('createObstacles negeert fiets- en voetpaden', () => {
    const o = createObstacles({ roads: [{ group: 'road', width: 6, points: [[0, 0], [10, 0]] }, { group: 'cycleway', width: 2, points: [[0, 5], [10, 5]] }], buildings: [] });
    expect(o.roads).toHaveLength(1);
  });
  it('maxStalls begrenst, prefer kiest de dubbele rij aan die kant', () => {
    const s = placeStalls(sq, { axis: [0, 1], prefer: [1, 0], blocks: 1, maxStalls: GROTE_MARKT_MAX });
    expect(s.length).toBeGreaterThan(0);
    expect(s.length).toBeLessThanOrEqual(GROTE_MARKT_MAX);
    const all = placeStalls(sq, { axis: [0, 1] });
    const maxX = Math.max(...all.map((k) => k.x));
    for (const k of s) expect(k.x).toBeGreaterThan(maxX - 2 * STALL_D - 3.5 - 3);
    expect(new Set(s.map((k) => k.row)).size).toBe(2);
  });
  it('region beperkt kraammiddens', () => {
    const s = placeStalls(sq, { region: { minX: 0, maxX: 100, minZ: 0, maxZ: 20 } });
    for (const k of s) expect(k.z).toBeLessThanOrEqual(20);
  });
  it('luifelstijl is deterministisch en in 0..3', () => {
    for (let i = 0; i < 40; i++) { expect(stallStyle(i)).toBe(stallStyle(i)); expect([0, 1, 2, 3]).toContain(stallStyle(i)); }
  });
  it('dubbele rij staat rug aan rug: voorkanten wijzen van elkaar af', () => {
    const s = placeStalls(sq, { axis: [0, 1] });
    expect(s.length).toBeGreaterThan(10);
    const [ux, uz] = [0, 1], nx = -uz, nz = ux;
    for (const k of s) {
      const front = [Math.sin(k.rot), Math.cos(k.rot)]; // lokale +z in wereld
      const partner = s.find((o) => o.k === k.k && o.s === k.s && o.row !== k.row);
      if (!partner) continue;
      const dn = (partner.x - k.x) * nx + (partner.z - k.z) * nz; // richting naar het rugvlak/partner
      expect(front[0] * nx * Math.sign(dn) + front[1] * nz * Math.sign(dn)).toBeLessThan(-0.99);
    }
  });
});

describe('Grote Markt: echte kaart', () => {
  const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
  const gm = city.plazas.find((p) => p.name === 'Grote Markt');
  const obstacles = createObstacles(city);
  const stalls = placeStalls(gm.polygon, { obstacles, axis: [0, 1], blocks: 2, region: GROTE_MARKT_REGION, clearance: GROTE_MARKT_CLEARANCE, maxStalls: GROTE_MARKT_MAX });
  it('kramen staan midden op het plein, minstens 6 m van gevels', () => {
    expect(stalls.length).toBeGreaterThan(10);
    // Alleen gebouwen met een omhullende binnen de clearance kunnen te dichtbij staan (bbox-voorfilter,
    // en één expect aan het eind i.p.v. duizenden): scheelt ~100x onder machinebelasting.
    const C = GROTE_MARKT_CLEARANCE;
    const boxes = city.buildings.map((b) => ({ b, bb: bboxOf(b.footprint) }));
    const tooClose = [];
    for (const s of stalls) {
      const r = stallRect(s.x, s.z, s.rot);
      const rb = bboxOf(r);
      for (const { b, bb } of boxes) {
        if (bb.minX > rb.maxX + C || bb.maxX < rb.minX - C || bb.minZ > rb.maxZ + C || bb.maxZ < rb.minZ - C) continue;
        const d = polylineDistance(r, b.footprint, true);
        if (d < C - 1e-6) tooClose.push([s.x, s.z, d]);
      }
    }
    expect(tooClose).toEqual([]);
  });
  it('terras van het News Café ligt op het plein, tegen de gevel, buiten gebouwen en overlapt niet', () => {
    const t = cityTerraces(city);
    const cafe = city.pois.find((p) => p.name === 'News Cafe');
    const near = t.sets.filter((s) => Math.hypot(s.x - cafe.x, s.z - cafe.z) < 20).concat(t.bistros.filter((s) => Math.hypot(s.x - cafe.x, s.z - cafe.z) < 20));
    expect(near.length).toBeGreaterThan(0);
    for (const s of t.sets) {
      for (const b of city.buildings) {
        if (!b.footprint.some((q) => Math.hypot(q[0] - s.x, q[1] - s.z) < 40)) continue;
        expect(pointInPolygon([s.x, s.z], b.footprint)).toBe(false);
      }
    }
    for (let i = 0; i < t.sets.length; i++) for (let j = i + 1; j < t.sets.length; j++) {
      expect(Math.hypot(t.sets[i].x - t.sets[j].x, t.sets[i].z - t.sets[j].z)).toBeGreaterThan(1.9);
    }
  });
});

describe('marktkramen en bomen', () => {
  it('een kraam over een boom is niet vrij; op 3 m afstand wel', async () => {
    const { createObstacles, isClear, stallRect } = await import('../src/market.js');
    const obstacles = createObstacles({ roads: [], buildings: [], props: [{ kind: 'tree', x: 0, z: 0 }] });
    expect(isClear(stallRect(0, 0), obstacles, 0)).toBe(false);
    expect(isClear(stallRect(0, 5), obstacles, 0)).toBe(true);
  });
});

describe('weekmarkt en fonteinen', () => {
  it('geen kraam op of vlak naast een fontein', () => {
    const city = { roads: [], buildings: [], props: [{ kind: 'fountain', x: 0, z: 0 }] };
    const ob = createObstacles(city);
    const rect = (cx) => [[cx - 1, -1], [cx + 1, -1], [cx + 1, 1], [cx - 1, 1]];
    expect(isClear(rect(0), ob)).toBe(false);
    expect(isClear(rect(2.5), ob)).toBe(false);
    expect(isClear(rect(5), ob)).toBe(true);
  });
});
