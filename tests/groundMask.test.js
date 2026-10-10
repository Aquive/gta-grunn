import { describe, it, expect } from 'vitest';
import { buildGroundMask, maskAt, fillPolygon, COVER } from '../src/lib/groundMask.js';
import { placeTufts, tuftChance, TUFT } from '../src/lib/tufts.js';

const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];
const city = {
  bounds: { minX: -400, maxX: 100, minZ: -100, maxZ: 100 },
  core: { minX: 0, maxX: 100, minZ: -100, maxZ: 100 },
  roads: [{ group: 'pedestrian', width: 3, points: [[-400, 0], [100, 0]] }],
  buildings: [{ footprint: sq(-300, 20, 10) }, { footprint: sq(50, 20, 10) }],
  green: [{ kind: 'meadow', polygon: sq(-200, 10, 40) }],
  water: [{ polygon: sq(-120, -60, 20) }],
  rural: [{ type: 'paved', sub: 'industrial', polygon: sq(-380, -90, 50) }, { type: 'ditch', width: 3, points: [[-250, -50], [-150, -50]] }],
};

describe('fillPolygon', () => {
  it('vult texelmiddens binnen het vlak', () => {
    const grid = { w: 10, h: 10, x0: 0, z0: 0, res: 1 };
    let n = 0;
    fillPolygon(grid, sq(2, 2, 4), () => n++);
    expect(n).toBe(16);
  });
});

describe('buildGroundMask', () => {
  const m = buildGroundMask(city, 2);
  it('afmetingen', () => { expect(m.w).toBe(250); expect(m.h).toBe(100); });
  it('padafstand: negatief op het pad, ~afstand tot de rand ernaast', () => {
    expect(maskAt(m, -350, 0).roadDist).toBeLessThan(0);
    expect(maskAt(m, -350, 5.5).roadDist).toBeCloseTo(3.5, 1);
  });
  it('binnenstad blijft kaal (geen gras), buiten de rechthoek gras als standaard', () => {
    expect(maskAt(m, 50, -50).rural).toBe(0);
    expect(maskAt(m, -100, 50).rural).toBeGreaterThan(0.95);
    expect(maskAt(m, -20, 50).rural).toBeGreaterThan(0.2); // overgangszone
    expect(maskAt(m, -20, 50).rural).toBeLessThan(0.8);
  });
  it('verhard terrein en erf om panden', () => {
    const p = maskAt(m, -350, -60);
    expect(p.paved).toBeGreaterThan(0.9); expect(p.rural).toBe(0);
    const y = maskAt(m, -295, 31.5);
    expect(y.yard).toBeGreaterThan(0.9);
    expect(maskAt(m, 49, 32).yard).toBe(0); // binnenstad: geen erf
  });
  it('cover: groen, water, sloot, gras', () => {
    expect(maskAt(m, -180, 30).cover).toBe(COVER.green + 1); // meadow
    expect(maskAt(m, -110, -50).cover).toBe(COVER.none);
    expect(maskAt(m, -200, -47).cover).toBe(COVER.ditch);
    expect(maskAt(m, -200, -50).cover).toBe(COVER.none);
    expect(maskAt(m, -100, 60).cover).toBe(COVER.ground);
    expect(maskAt(m, 50, 60).cover).toBe(COVER.none);
    expect(maskAt(m, 1000, 0)).toBeNull();
  });
});

describe('tufts', () => {
  const m = buildGroundMask(city, 2);
  it('kansen: padrand hoog, sportveld 0, sloot riet', () => {
    expect(tuftChance(COVER.ground, 0.5).p).toBeGreaterThan(0.4);
    expect(tuftChance(COVER.green + 3, 5).p).toBe(0);
    expect(tuftChance(COVER.ditch, 5).reed).toBe(true);
    expect(tuftChance(COVER.none, 1).p).toBe(0);
  });
  it('strooien rond de camera: deterministisch, binnen de straal, niet op het pad', () => {
    const a = placeTufts(m, -200, 0, 30);
    expect(a.length).toBeGreaterThan(100);
    expect(placeTufts(m, -200, 0, 30)).toEqual(a);
    for (const t of a) {
      expect(Math.hypot(t.x + 200, t.z)).toBeLessThanOrEqual(30);
      expect(Math.abs(t.z)).toBeGreaterThan(1.5);
    }
    // dichter langs de padrand dan verder weg
    const edge = a.filter((t) => Math.abs(t.z) < 3).length, far = a.filter((t) => Math.abs(t.z) > 8 && Math.abs(t.z) < 9.5).length;
    expect(edge).toBeGreaterThan(far);
    expect(a.some((t) => t.v === TUFT.flower)).toBe(true);
    expect(placeTufts(m, 50, 50, 20)).toEqual([]); // binnenstad
    expect(placeTufts(m, -200, -50, 6).some((t) => t.v === TUFT.reed)).toBe(true);
  });
});

import { ruralFromBuildings } from '../src/lib/groundMask.js';
describe('ruralFromBuildings', () => {
  it('0 tussen de panden, 255 ver ervandaan', () => {
    const fps = [sq(0, 0, 10), sq(20, 0, 10)];
    const r = ruralFromBuildings(fps, { minX: -200, minZ: -200, maxX: 200, maxZ: 200 }, { cell: 8 });
    const at = (x, z) => r.data[Math.floor((z + 200) / 8) * r.w + Math.floor((x + 200) / 8)];
    expect(at(5, 5)).toBe(0);
    expect(at(15, 12)).toBe(0);
    expect(at(150, 150)).toBe(255);
    expect(at(0, 45)).toBeGreaterThan(0);
    expect(at(0, 45)).toBeLessThan(255);
  });
});
