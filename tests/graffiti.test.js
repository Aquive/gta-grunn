import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { graffitiSpots, isNarrowRoad, hash32, fencePanels, fenceCollision, fenceGraffiti, FORUM_SITE, ccwRing, weedPoints, snapToWall, GRAFFITI_LIFT, GRAFFITI_LIFT_WALL, GRAFFITI_MIN_Y,KINDS,ASPECT,LAYER_STEP, GRAFFITI_MAX_Y } from '../src/lib/graffiti.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { project } from '../src/lib/coords.js';
import { decodeBuildings } from '../src/lib/bag.js';
import { unpackCity } from '../src/lib/cityPack.js';

const sq = (id, x0, z0, x1, z1, extra = {}) => ({ id, footprint: [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], ...extra });
const lane = { id: 1, group: 'pedestrian', kind: 'footway', width: 3, points: [[-50, 0], [2600, 0]] };
const wide = { id: 2, group: 'road', kind: 'residential', width: 6, points: [[-50, 0], [2600, 0]] };
const mk = (road, n = 300) => ({ roads: [road], buildings: Array.from({ length: n }, (_, i) => sq(i + 1, i * 8, 2.5, i * 8 + 7, 12)) });

describe('isNarrowRoad', () => {
  it('smal voetpad/servicepad ja; brede weg en fietspad nee', () => {
    expect(isNarrowRoad(lane)).toBe(true);
    expect(isNarrowRoad({ group: 'road', kind: 'service', width: 4 })).toBe(true);
    expect(isNarrowRoad(wide)).toBe(false);
    expect(isNarrowRoad({ group: 'cycleway', kind: 'cycleway', width: 2 })).toBe(false);
  });
});

describe('graffitiSpots', () => {
  const city = mk(lane);
  const spots = graffitiSpots(city, { max: 1000 });
  it('is sporadisch: ongeveer 1 op 10 van de geschikte gevelstukken', () => {
    const eligible = graffitiSpots(city, { every: 1, max: 100000 }).length;
    expect(eligible).toBeGreaterThan(200);
    const ratio = spots.length / eligible;
    expect(ratio).toBeGreaterThan(0.05);
    expect(ratio).toBeLessThan(0.2);
  });
  it('is deterministisch', () => {
    expect(graffitiSpots(city, { max: 1000 })).toEqual(spots);
  });
  it('niet langs brede straten', () => {
    expect(graffitiSpots(mk(wide), { max: 1000 })).toHaveLength(0);
  });
  it('niet op monumenten of landmarks', () => {
    const blocked = { ...city, buildings: city.buildings.map((b) => ({ ...b, monument: true })) };
    expect(graffitiSpots(blocked, { max: 1000 })).toHaveLength(0);
    const lm = { ...city, buildings: city.buildings.map((b) => ({ ...b, landmark: 'forum' })) };
    expect(graffitiSpots(lm, { max: 1000 })).toHaveLength(0);
  });
  it('niet op winkel- of horecapuien', () => {
    const shops = { ...city, buildings: city.buildings.map((b) => ({ ...b, use: 'winkel' })) };
    expect(graffitiSpots(shops, { max: 1000 })).toHaveLength(0);
  });
  it('hoogte 0,3–2,6 m, voor de gevel (≥ 0,03 m) en richting de straat', () => {
    for (const s of spots) {
      expect(s.y0).toBeGreaterThanOrEqual(GRAFFITI_MIN_Y - 1e-9);
      expect(s.y0 + s.h).toBeLessThanOrEqual(GRAFFITI_MAX_Y + 1e-9);
      expect(GRAFFITI_LIFT_WALL).toBeGreaterThanOrEqual(0.03);
      expect(s.nz).toBeLessThan(-0.99); // gebouwen liggen z>2,5, straat op z=0: gevel kijkt naar -z
      expect(s.z).toBeCloseTo(2.5 - GRAFFITI_LIFT_WALL - s.layer * LAYER_STEP, 5);
      expect(s.variant).toBeGreaterThanOrEqual(0);
      expect(s.variant).toBeLessThan(KINDS.tag.count);
      expect(s.kind).toBe('tag');
      expect(s.w).toBeLessThanOrEqual(1.0 + 1e-9);
      expect(s.w / s.h).toBeCloseTo(ASPECT, 5);
    }
  });
  it('respecteert max', () => {
    expect(graffitiSpots(city, { every: 1, max: 5 })).toHaveLength(5);
  });
});

describe('braakliggend terrein bij het Forum', () => {
  it('polygoon komt uit OSM way 1268354458 (geprojecteerd)', () => {
    const p = project(53.2195035, 6.5705875);
    expect(FORUM_SITE.polygon[0][0]).toBeCloseTo(p.x, 0);
    expect(FORUM_SITE.polygon[0][1]).toBeCloseTo(p.z, 0);
  });
  const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
  const panels = fencePanels(FORUM_SITE.polygon, { buildings: city.buildings.filter((b) => !b.landmark), roads: city.roads });
  it('schutting heeft panelen en wijst met de voorkant naar buiten', () => {
    expect(panels.length).toBeGreaterThan(15);
    for (const p of panels) {
      const m = [(p.ax + p.bx) / 2 + p.nx * 0.5, (p.az + p.bz) / 2 + p.nz * 0.5];
      expect(pointInPolygon(m, ccwRing(FORUM_SITE.polygon))).toBe(false);
    }
  });
  it('botsingsringen zijn gesloten en liggen om de panelen', () => {
    const rings = fenceCollision(panels);
    expect(rings).toHaveLength(panels.length);
    for (const r of rings) { expect(r).toHaveLength(5); expect(r[0]).toEqual(r[4]); }
  });
  it('graffiti op de schutting: sporadisch maar aanwezig, binnen hoogtegrenzen', () => {
    const g = fenceGraffiti(panels);
    expect(g.length).toBeGreaterThan(3);
    expect(g.length).toBeLessThan(panels.length);
    for (const s of g) { expect(s.y0).toBeGreaterThanOrEqual(0.1); expect(s.y0 + s.h).toBeLessThanOrEqual(2.2); }
  });
  it('schutting: pieces van 3,4-4,6 m, throw-ups, tags; grote delen beschilderd, niet alles', () => {
    const g = fenceGraffiti(panels);
    const count = (k) => g.filter((x) => x.kind === k).length;
    expect(count('piece')).toBeGreaterThan(5);
    expect(count('throw')).toBeGreaterThan(5);
    expect(count('tag')).toBeGreaterThan(10);
    for (const s of g.filter((x) => x.kind === 'piece')) { expect(s.w).toBeGreaterThanOrEqual(3.4 * 0.8); expect(s.w).toBeLessThanOrEqual(4.6 + 1e-9); }
    const meters = g.filter((x) => x.layer === 0).reduce((a, x) => a + x.w, 0);
    const total = panels.reduce((a, p) => a + p.len, 0);
    expect(meters / total).toBeGreaterThan(0.4);
    expect(meters / total).toBeLessThan(0.95);
  });
  it('tags over een stuk heen liggen in een hogere laag, voor het stuk', () => {
    const g = fenceGraffiti(panels).filter((x) => x.layer === 1);
    expect(g.length).toBeGreaterThan(2);
    for (const s of g) expect(s.kind).toBe('tag');
  });
  it('onkruid ligt binnen het perceel', () => {
    const w = weedPoints(FORUM_SITE.polygon);
    expect(w.length).toBeGreaterThan(10);
    for (const p of w) expect(pointInPolygon([p.x, p.z], FORUM_SITE.polygon)).toBe(true);
  });
});

describe('echte stad', () => {
  const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
  it('geeft een bescheiden aantal graffiti, geen landmarks', () => {
    const buf = readFileSync(new URL('../public/buildings.bin', import.meta.url));
    const positions = decodeBuildings(new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)), city.buildings);
    const spots = graffitiSpots(city, { positions, scale: 1 });
    expect(spots.length).toBeGreaterThan(30);
    expect(spots.length).toBeLessThanOrEqual(260);
    for (const s of spots) { expect(s.kind).toBe('tag'); expect(s.y0).toBeGreaterThanOrEqual(0.9 - 1e-9); expect(s.y0 + s.h).toBeLessThanOrEqual(2.0); }
    const byId = new Map(city.buildings.map((b) => [b.id, b]));
    for (const s of spots) { const b = byId.get(s.buildingId); expect(b.monument || b.landmark).toBeFalsy(); }
  });
  it('hash is stabiel', () => { expect(hash32('abc')).toBe(hash32('abc')); expect(hash32('abc')).not.toBe(hash32('abd')); });
});

describe('snapToWall', () => {
  // Muur op z = 2,5 + 0,1 (10 cm voor de footprint-lijn), kijkt naar -z; twee driehoeken, eenheid 0,04 m
  const U = 25; // 1 m
  const tri = (pts) => pts.flatMap(([x, y, z]) => [x * U, y * U, z * U]);
  const pos = Int16Array.from([
    ...tri([[0, 0, 2.4], [0, 4, 2.4], [8, 0, 2.4]]),
    ...tri([[8, 0, 2.4], [0, 4, 2.4], [8, 4, 2.4]]),
  ]);
  const b = { wallStart: 0, wallCount: pos.length };
  it('zet het vlak 5 cm voor de werkelijke muur, ook als die voor de footprint ligt', () => {
    const spot = { x: 4, z: 2.5 - GRAFFITI_LIFT, nx: 0, nz: -1, tx: 1, tz: 0, w: 2, h: 1, y0: 1 };
    snapToWall(spot, b, pos);
    expect(spot.z).toBeCloseTo(2.4 - 0.05, 5);
  });
  it('laat het vlak staan zonder muurgegevens', () => {
    const spot = { x: 4, z: 2.44, nx: 0, nz: -1, tx: 1, tz: 0, w: 2, h: 1, y0: 1 };
    snapToWall(spot, { id: 1 }, pos);
    expect(spot.z).toBe(2.44);
  });
});
