import { describe, it, expect } from 'vitest';
import { placeAbris, nearestOnPolyline, pointAlong, kerbsAlong, abriRoadSegments } from '../src/lib/abriPlacement.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { validateAbris, footprintSamples, frontClearance } from '../src/lib/abriCheck.js';
import { ABRI } from '../src/abri.js';

const rect = (cls, x0, z0, x1, z1) => ({ cls, rings: [[[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]]] });
const road = { id: 1, name: 'Hoofdstraat', group: 'road', kind: 'tertiary', width: 6, points: [[-100, 0], [100, 0]] };
// straat langs x: rijbaan |z| ≤ 3, stoep 3..8 aan beide kanten, gevels vanaf |z| = 8
const base = (extra = {}) => ({
  roads: [road],
  ground: [rect('asfalt', -100, -3, 100, 3), rect('trottoir', -100, 3, 100, 8), rect('trottoir', -100, -8, 100, -3), ...(extra.ground ?? [])],
  buildings: [{ footprint: [[-100, 8], [100, 8], [100, 20], [-100, 20], [-100, 8]] }, { footprint: [[-100, -8], [100, -8], [100, -20], [-100, -20], [-100, -8]] }, ...(extra.buildings ?? [])],
  water: [],
  busRoutes: extra.busRoutes ?? [],
});
const longAxis = (pl) => [Math.cos(pl.face), -Math.sin(pl.face)];
const facing = (pl) => [Math.sin(pl.face), Math.cos(pl.face)];
const check = (stops, city, pls) => validateAbris(stops, pls, pls.map((p) => p.ref), createSiteIndex(city));

describe('polylijnhulpen', () => {
  const pts = [[0, 0], [10, 0], [10, 10]];
  it('nearestOnPolyline: punt, richting, booglengte en kant', () => {
    const n = nearestOnPolyline(pts, 4, 2);
    expect(n.point).toEqual([4, 0]);
    expect(n.s).toBeCloseTo(4);
    expect(n.offset).toBeCloseTo(2); // links van +x = +z
    expect(nearestOnPolyline(pts, 12, 15).dir).toEqual([0, 1]);
  });
  it('pointAlong: tweede segment en klemmen', () => {
    expect(pointAlong(pts, 15).point).toEqual([10, 5]);
    expect(pointAlong(pts, 99).point).toEqual([10, 10]);
    expect(pointAlong(pts, -5).point).toEqual([0, 0]);
  });
  it('kerbsAlong: stoeprand op de overgang rijbaan → stoep', () => {
    const site = createSiteIndex(base());
    const { kerbs, seenRoad } = kerbsAlong(site, [0, 0], [0, 1]);
    expect(seenRoad).toBe(true);
    expect(kerbs[0]).toBeCloseTo(3, 0);
  });
});

describe('placeAbris: eenvoudige straat', () => {
  const city = base();
  const stops = [{ name: 'A', x: 0, z: 5 }, { name: 'A', x: 30, z: -6 }];
  const pls = placeAbris(stops, city);
  it('op de stoep, voorrand 0,5–1 m achter de stoeprand, lange zijde langs de weg, open kant naar de weg', () => {
    for (const [i, side] of [[0, 1], [1, -1]]) {
      const pl = pls[i];
      expect(pl.fallback).toBeUndefined();
      const front = Math.abs(pl.az) - ABRI.roof.z1;
      expect(front).toBeGreaterThanOrEqual(3.5 - 1e-6);
      expect(front).toBeLessThanOrEqual(4 + 1e-6);
      expect(Math.sign(pl.az)).toBe(side);
      expect(Math.abs(longAxis(pl)[0])).toBeCloseTo(1, 6);
      expect(facing(pl)[1] * side).toBeLessThan(-0.99);
    }
  });
  it('de controle vindt geen enkele overtreding', () => {
    const { counts } = check(stops, city, pls);
    expect(counts).toEqual({ r1: 0, r2: 0, r3: 0, r4: 0, r5: 0, r6: 0 });
  });
});

describe('placeAbris: lastige plekken', () => {
  it('halte midden op een plein: naar de stoeprand, niet op het OSM-punt', () => {
    const city = base({ ground: [rect('voetgangers', -100, 8, 100, 40)] });
    city.buildings = [];
    const [pl] = placeAbris([{ name: 'P', x: 0, z: 22 }], city);
    expect(pl.az - ABRI.roof.z1).toBeLessThan(4.1);
    expect(check([{ name: 'P', x: 0, z: 22 }], city, [pl]).counts.r1).toBe(0);
  });
  it('kiosk op het projectiepunt: schuift langs de weg en blijft vrij van de gevel', () => {
    const city = base({ buildings: [{ footprint: [[-3, 3.6], [3, 3.6], [3, 8], [-3, 8], [-3, 3.6]] }] });
    const stops = [{ name: 'K', x: 0, z: 5 }];
    const [pl] = placeAbris(stops, city);
    expect(Math.abs(pl.slide)).toBeGreaterThan(3);
    expect(pl.fallback).toBeUndefined();
    expect(check(stops, city, [pl]).counts).toMatchObject({ r1: 0, r5: 0 });
  });
  it('fietspad langs de rijbaan: abri op de stoep erachter, niet op het fietspad', () => {
    const city = base({ ground: [rect('fietspad', -100, 3, 100, 5)] });
    city.ground = city.ground.filter((g) => !(g.cls === 'trottoir' && g.rings[0][0][1] === 3));
    city.ground.push(rect('trottoir', -100, 5, 100, 8));
    const stops = [{ name: 'F', x: 0, z: 6 }];
    const [pl] = placeAbris(stops, city);
    const site = createSiteIndex(city);
    expect(footprintSamples(pl, -0.1).every(([x, z]) => site.classAt(x, z) === 'trottoir')).toBe(true);
    expect(frontClearance(pl, site)).toBeGreaterThanOrEqual(2);
    expect(check(stops, city, [pl]).counts).toMatchObject({ r1: 0, r2: 0, r3: 0, r5: 0 });
  });
  it('OSM-punt op de as: de overkant van de gelijknamige halte', () => {
    const city = base();
    const stops = [{ name: 'Z', x: 0, z: 0.3 }, { name: 'Z', x: 20, z: 6 }];
    const pls = placeAbris(stops, city);
    expect(Math.sign(pls[0].az)).toBe(-1);
    expect(Math.sign(pls[1].az)).toBe(1);
  });
  it('fietspad met dezelfde straatnaam telt niet als busweg', () => {
    const city = base();
    city.roads = [road, { name: 'Hoofdstraat', group: 'cycleway', kind: 'cycleway', width: 2, points: [[-100, 6], [100, 6]] }];
    expect(abriRoadSegments([{ x: 0, z: 5 }], city)[0].point[1]).toBe(0);
  });
  it('busroute die vóór de halte afbuigt: de eigen straat', () => {
    const city = base({ busRoutes: [{ points: [[-100, 0], [-20, 0], [-20, -100]] }] });
    const [seg] = abriRoadSegments([{ x: -5, z: 5 }], city);
    expect(seg.name).toBe('Hoofdstraat');
  });
  it('geen weg in de buurt: terugval op OSM-punt, met reden', () => {
    const [pl] = placeAbris([{ name: 'N', x: 900, z: 900, rot: 0 }], base());
    expect(pl.fallback).toMatch(/geen weg/);
    expect([pl.ax, pl.az]).toEqual([900, 900]);
  });
  it('zonder grondlaag: stoeprand op de halve OSM-wegbreedte', () => {
    const city = base();
    city.ground = [];
    const [pl] = placeAbris([{ name: 'O', x: 0, z: 5 }], city);
    const front = pl.az - ABRI.roof.z1;
    expect(front).toBeGreaterThanOrEqual(3.5 - 1e-6);
    expect(front).toBeLessThanOrEqual(4 + 1e-6);
  });
});

describe('validateAbris telt overtredingen', () => {
  const city = base();
  const stops = [{ name: 'V', x: 0, z: 5 }];
  const site = createSiteIndex(city);
  const ref = abriRoadSegments(stops, city)[0];
  const v = (pl) => validateAbris(stops, [pl], [ref], site).counts;
  it('op de rijbaan, scheef, verkeerd om, in de gevel', () => {
    expect(v({ ax: 0, az: 1, face: Math.PI }).r1).toBe(1);
    expect(v({ ax: 0, az: 5, face: Math.PI / 2 }).r2).toBe(1);
    expect(v({ ax: 0, az: 5, face: 0 }).r3).toBe(1);
    expect(v({ ax: 0, az: 7.5, face: Math.PI }).r1).toBe(1);
    expect(v({ ax: 0, az: -5, face: 0 }).r4).toBe(1);
    expect(v({ ax: 0, az: 3.9, face: Math.PI }).r5).toBe(1);
  });
});
