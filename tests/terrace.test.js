import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  rectRing, rotAlong, ringSegmentDistance, distToRing, mainAxis, createFitTest, plazaTerraces, terraceInputs,
  SET_SIZE, PARASOL_R, BISTRO_W, BISTRO_D, PATH_GAP, ROAD_GAP, WALL_GAP, HORECA,
} from '../src/lib/terrace.js';
import { pointInPolygon, bboxOf, distToSegment } from '../src/lib/polygon.js';
import { unpackCity } from '../src/lib/cityPack.js';

// Synthetisch horecaplein: 60 x 24 m, gevels noord (z = 0) en zuid (z = 24), looppaden op z = 6 en z = 19.
const plaza = [[0, 0], [60, 0], [60, 24], [0, 24], [0, 0]];
const north = [[0, -10], [60, -10], [60, 0], [0, 0], [0, -10]];
const south = [[0, 24], [60, 24], [60, 34], [0, 34], [0, 24]];
const paths = [{ points: [[-5, 6], [65, 6]], width: 3 }, { points: [[-5, 19], [65, 19]], width: 3 }];
const anchors = [{ x: 15, z: 26, name: 'Café Zuid' }, { x: 40, z: -2, name: 'Bar Noord' }];
const opts = { paths, buildings: [north, south], anchors };

const minPathDist = (ring) => Math.min(...paths.map((p) => ringSegmentDistance(ring, p.points[0], p.points[1])));

describe('terras: geometrie-hulpen', () => {
  it('rectRing en rotAlong: lokale x ligt langs de opgegeven richting', () => {
    const b = bboxOf(rectRing(10, 5, rotAlong(1, 0), 4, 2));
    expect(b.maxX - b.minX).toBeCloseTo(4, 6);
    expect(b.maxZ - b.minZ).toBeCloseTo(2, 6);
    const q = bboxOf(rectRing(10, 5, rotAlong(0, 1), 4, 2));
    expect(q.maxX - q.minX).toBeCloseTo(2, 6);
    expect(q.maxZ - q.minZ).toBeCloseTo(4, 6);
  });
  it('ringSegmentDistance: 0 bij snijden, anders kortste afstand', () => {
    const r = rectRing(0, 0, 0, 2, 2);
    expect(ringSegmentDistance(r, [-5, 0], [5, 0])).toBe(0);
    expect(ringSegmentDistance(r, [-5, 3], [5, 3])).toBeCloseTo(2, 6);
    expect(distToRing([0, 5], plaza)).toBeCloseTo(0, 6);
    expect(distToRing([30, 12], plaza)).toBeCloseTo(12, 6);
  });
  it('mainAxis volgt de lange zijde', () => {
    const [ux, uz] = mainAxis(plaza);
    expect(Math.abs(ux)).toBeCloseTo(1, 3);
    expect(Math.abs(uz)).toBeLessThan(1e-3);
  });
  it('fit-test weigert looppad, gebouw en buiten het plein', () => {
    const { fits } = createFitTest(plaza, { paths, buildings: [north, south] });
    expect(fits(rectRing(30, 12.5, 0, 2, 2), [30, 12.5])).toBe(true);
    expect(fits(rectRing(30, 6, 0, 2, 2))).toBe(false);       // op het pad
    expect(fits(rectRing(30, 0.5, 0, 2, 2))).toBe(false);     // in de gevel
    expect(fits(rectRing(70, 12, 0, 2, 2))).toBe(false);      // buiten het plein
    expect(fits(rectRing(30, 2.2, 0, 1.9, 0.7))).toBe(true);  // bistro tegen de gevel
    expect(fits(rectRing(30, 1.3, 0, 2, 2))).toBe(true);           // set zelf past nog
    expect(fits(rectRing(30, 1.3, 0, 2, 2), [30, 1.3])).toBe(false); // maar het parasoldoek zou in de gevel steken
  });
});

describe('terras: plazaTerraces', () => {
  const t = plazaTerraces(plaza, opts);
  const centre = t.sets.filter((s) => s.zone === 'midden'), side = t.sets.filter((s) => s.zone === 'zij');
  it('groot terrasblok in het midden, tussen de looppaden', () => {
    expect(centre.length).toBeGreaterThanOrEqual(15);
    for (const s of centre) {
      expect(s.z).toBeGreaterThan(6);
      expect(s.z).toBeLessThan(19);
    }
  });
  it('niets op de looppaden: alles houdt halve padbreedte + PATH_GAP vrij', () => {
    for (const s of t.sets) expect(minPathDist(rectRing(s.x, s.z, s.rot, SET_SIZE, SET_SIZE))).toBeGreaterThanOrEqual(1.5 + PATH_GAP - 1e-9);
    for (const b of t.bistros) expect(minPathDist(rectRing(b.x, b.z, b.rot, BISTRO_W, BISTRO_D))).toBeGreaterThanOrEqual(1.5 + PATH_GAP - 1e-9);
    for (const s of t.screens) expect(minPathDist(rectRing(s.x, s.z, s.rot, s.len, 0.32))).toBeGreaterThanOrEqual(1.5 + PATH_GAP - 1e-9);
  });
  it('alles binnen het plein, niet in gebouwen; parasoldoek vrij van gevels', () => {
    const all = [...t.sets, ...t.bistros, ...t.screens, ...t.planters, ...t.heaters];
    expect(all.length).toBeGreaterThan(0);
    for (const o of all) {
      expect(pointInPolygon([o.x, o.z], plaza)).toBe(true);
      expect(pointInPolygon([o.x, o.z], north) || pointInPolygon([o.x, o.z], south)).toBe(false);
    }
    for (const s of t.sets) expect(Math.min(distToRing([s.x, s.z], north), distToRing([s.x, s.z], south))).toBeGreaterThanOrEqual(PARASOL_R);
  });
  it('zijterrassen alleen bij horecazaken en tegen de gevel', () => {
    expect(side.length + t.bistros.length).toBeGreaterThan(3);
    for (const s of [...side, ...t.bistros]) {
      expect(Math.min(...anchors.map((a) => Math.hypot(a.x - s.x, a.z - s.z)))).toBeLessThanOrEqual(9);
      expect(s.z < 6 || s.z > 19).toBe(true);
    }
    // zuidstrook (24 - 19 - 1,5 = 3,5 m) is diep genoeg voor sets, noordstrook (6 - 1,5 = 4,5 m) ook
    expect(side.some((s) => s.z > 19)).toBe(true);
  });
  it('sets overlappen elkaar niet (parasols raken elkaar niet)', () => {
    for (let i = 0; i < t.sets.length; i++) {
      for (let j = i + 1; j < t.sets.length; j++) {
        expect(Math.hypot(t.sets[i].x - t.sets[j].x, t.sets[i].z - t.sets[j].z)).toBeGreaterThanOrEqual(2.5);
      }
    }
  });
  it('smalle strook: bistrotafeltjes i.p.v. sets', () => {
    const narrowPaths = [{ points: [[-5, 4.2], [65, 4.2]], width: 3 }, ...paths.slice(1)];
    const n = plazaTerraces(plaza, { ...opts, paths: narrowPaths });
    expect(n.bistros.some((b) => b.z < 4)).toBe(true);
    expect(n.sets.some((s) => s.z < 4)).toBe(false);
  });
  it('geen horeca: geen zijterrassen, wel het midden', () => {
    const n = plazaTerraces(plaza, { ...opts, anchors: [] });
    expect(n.sets.every((s) => s.zone === 'midden')).toBe(true);
    expect(n.bistros.length).toBe(0);
    expect(n.sets.length).toBeGreaterThan(10);
  });
  it('rijbaan dwars over het plein blijft vrij', () => {
    const roads = [{ points: [[30, -20], [30, 40]], width: 6 }];
    const n = plazaTerraces(plaza, { ...opts, roads });
    for (const s of n.sets) expect(ringSegmentDistance(rectRing(s.x, s.z, s.rot, SET_SIZE, SET_SIZE), [30, -20], [30, 40])).toBeGreaterThanOrEqual(3 + ROAD_GAP - 1e-9);
  });
  it('deterministisch', () => {
    expect(plazaTerraces(plaza, opts)).toEqual(t);
  });
  it('windschermen hebben doorgangen, heaters staan tussen sets', () => {
    expect(t.screens.length).toBeGreaterThan(0);
    expect(t.heaters.length).toBeGreaterThan(0);
    const longSide = centre.filter((s) => !centre.some((o) => o !== s && Math.abs(o.x - s.x) < 0.1 && o.z > s.z)).length;
    expect(t.screens.filter((s) => s.z > 12).length).toBeLessThan(longSide);
  });
});

describe('terras: echt Poeleplein (city.json)', () => {
  const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
  const pl = city.plazas.find((p) => p.name === 'Poeleplein');
  it('terraceInputs: horeca-ankers en splitsing rijbaan/voetpad', () => {
    const inp = terraceInputs(city);
    expect(inp.anchors.length).toBeGreaterThan(50);
    expect(inp.roads.length).toBeGreaterThan(0);
    expect(inp.paths.length).toBeGreaterThan(0);
    for (const k of ['bar', 'cafe', 'restaurant', 'pub']) expect(HORECA.has(k)).toBe(true);
  });
  it('midden en beide zijkanten bezet, Poelestraat-looppaden vrij, niets in gebouwen', () => {
    expect(pl).toBeTruthy();
    const t = plazaTerraces(pl.polygon, terraceInputs(city));
    const centre = t.sets.filter((s) => s.zone === 'midden');
    expect(centre.length).toBeGreaterThanOrEqual(20);
    expect(t.sets.length - centre.length + t.bistros.length).toBeGreaterThanOrEqual(15);
    const walk = city.roads.filter((r) => ['Poelestraat', 'Peperstraat', 'Achter de Muur', 'Schoolstraat'].includes(r.name));
    for (const s of t.sets) {
      const ring = rectRing(s.x, s.z, s.rot, SET_SIZE, SET_SIZE);
      for (const r of walk) for (let i = 0; i < r.points.length - 1; i++) expect(ringSegmentDistance(ring, r.points[i], r.points[i + 1])).toBeGreaterThanOrEqual(r.width / 2);
    }
    const blds = city.buildings.filter((b) => b.footprint.some(([x, z]) => Math.abs(x - 290) < 50 && Math.abs(z - 117) < 40));
    for (const o of [...t.sets, ...t.bistros, ...t.heaters, ...t.screens]) {
      expect(blds.some((b) => pointInPolygon([o.x, o.z], b.footprint))).toBe(false);
      expect(blds.every((b) => Math.min(...b.footprint.slice(0, -1).map((p, i) => distToSegment([o.x, o.z], p, b.footprint[i + 1]))) >= WALL_GAP)).toBe(true);
    }
  });
});
