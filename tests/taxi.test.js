import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildRoadGraph, strongCore } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32, TAXI_DWELL } from '../src/lib/traffic.js';
import { isTaxi, TAXI_PERCENT, taxiOptions, taxiColor } from '../src/lib/taxi.js';
import { plateGeometry, taxiGeometry, paintedPlateGeometry, ATLAS } from '../src/taxi-mesh.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carGeometries } from '../src/traffic.js';
import { createCarMesh } from '../src/car-mesh.js';

const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });
const DT = 1 / 60;

/**
 * Lus A(0,0)–B(200,0)–C(200,200)–D(0,200) voor iedereen; psv-busbaan B–E(400,0)–F(400,200)–C; bus-only B–K(200,-200);
 * taxiweg A–H(0,-200);
 * voetgangersgebied D–G(-200,200); eenrichtingsfuik C→I(200,400); bestemmingsstraat A–J(-200,0).
 */
function town() {
  return buildRoadGraph([
    road([[0, 0], [200, 0]]), road([[200, 0], [200, 200]]), road([[200, 200], [0, 200]]), road([[0, 200], [0, 0]]),
    road([[200, 0], [400, 0], [400, 200], [200, 200]], { kind: 'busway', access: 'psv' }),
    road([[200, 0], [200, -200]], { kind: 'busway', access: 'bus' }),
    road([[0, 0], [0, -200]], { access: 'taxi' }),
    road([[0, 200], [-200, 200]], { access: 'none' }),
    road([[200, 200], [200, 400]], { oneway: true }),
    road([[0, 0], [-200, 0]], { access: 'dest' }),
  ]);
}
const isFuik = (g, e) => g.nodes[e.to].z === 400 || g.nodes[e.from].z === 400;

describe('graafselectie per voertuigsoort', () => {
  const g = town();
  it('kanten dragen access (default all)', () => {
    expect(new Set(g.edges.map((e) => e.access))).toEqual(new Set(['all', 'psv', 'bus', 'taxi', 'none', 'dest']));
  });

  it('strongCore: eenrichtingsfuik valt weg, de lus blijft; taxi-kern bevat psv-busbaan en taxiweg, niet bus-only', () => {
    const car = strongCore(g, (e) => e.access === 'all');
    const taxi = strongCore(g, (e) => ['all', 'psv', 'taxi'].includes(e.access));
    g.edges.forEach((e, i) => {
      if (isFuik(g, e)) { expect(car[i]).toBe(0); expect(taxi[i]).toBe(0); }
      else if (e.access === 'all') expect(car[i]).toBe(1);
      if (e.access === 'psv' || e.access === 'taxi') { expect(car[i]).toBe(0); expect(taxi[i]).toBe(1); }
      if (e.access === 'bus') { expect(car[i]).toBe(0); expect(taxi[i]).toBe(0); }
      if (e.access === 'none' || e.access === 'dest') { expect(car[i]).toBe(0); expect(taxi[i]).toBe(0); }
    });
  });

  it('auto’s alleen op all (en dest als heen-en-terug), taxi’s ook op bus/taxi, niemand op none of in de fuik', () => {
    const tr = createTraffic(g, { cars: 60, bikes: 0, classDensity: false, rng: mulberry32(7), center: { x: 100, z: 100 } });
    const cars = tr.agents.filter((a) => a.kind === 'car');
    expect(cars.some((a) => a.taxi)).toBe(true);
    const seen = { car: new Set(), taxi: new Set() };
    let destBack = 0;
    for (let i = 0; i < 60 * 240; i++) {
      tr.step(DT, { x: 100, z: 100, heading: 0 });
      if (i % 10) continue;
      for (const a of cars) {
        if (a.removed) continue; // slaapt (autobudget klein net)
        const e = g.edges[a.edge];
        seen[a.taxi ? 'taxi' : 'car'].add(e.access);
        expect(isFuik(g, e)).toBe(false);
        if (e.access === 'dest' && g.nodes[e.from].x === 0) { // op weg naar binnen: daarna terug
          expect(g.edges[a.target].access).toBe('dest');
          expect(g.edges[a.target].to).toBe(e.from);
          destBack++;
        }
      }
    }
    expect([...seen.car].sort()).toEqual(['all', 'dest']);
    expect(seen.taxi.has('none')).toBe(false);
    expect(seen.taxi.has('bus')).toBe(false); // bus-only: geen taxi's
    expect(seen.taxi.has('psv') || seen.taxi.has('taxi')).toBe(true);
    expect(destBack).toBeGreaterThan(0);
  });

  it('auto’s spawnen niet in de fuik of op gesloten wegen', () => {
    for (let s = 1; s < 20; s++) {
      const tr = createTraffic(g, { cars: 20, bikes: 0, classDensity: false, rng: mulberry32(s), center: { x: 100, z: 100 } });
      for (const a of tr.agents) {
        if (a.removed) continue; // geen ruimte: wacht
        const e = g.edges[a.edge];
        expect(isFuik(g, e)).toBe(false);
        expect(a.taxi ? ['all', 'psv', 'taxi'] : ['all']).toContain(e.access);
      }
    }
  });
});

describe('taxi’s', () => {
  it(`ongeveer ${TAXI_PERCENT} % van de auto’s, deterministisch op id`, () => {
    const n110 = Array.from({ length: 110 }, (_, i) => i).filter(isTaxi).length;
    expect(n110 / 110).toBeGreaterThanOrEqual(0.1);
    expect(n110 / 110).toBeLessThanOrEqual(0.15);
    const n = Array.from({ length: 10000 }, (_, i) => i).filter(isTaxi).length;
    expect(n / 10000).toBeGreaterThan(0.1);
    expect(n / 10000).toBeLessThan(0.15);
    expect(Array.from({ length: 50 }, (_, i) => isTaxi(i))).toEqual(Array.from({ length: 50 }, (_, i) => isTaxi(i)));
  });

  it('ids zijn uniek over alle soorten; fietsers krijgen verschillende ids (jaskleuren)', () => {
    const tr = createTraffic(town(), { cars: 30, bikes: 20, buses: [{ points: [[0, 0], [200, 0]] }], rng: mulberry32(4) });
    const ids = tr.agents.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(ids.map((_, i) => i));
    expect(new Set(tr.agents.filter((a) => a.kind === 'bike').map((a) => a.id % 6)).size).toBe(6);
  });

  it('alleen auto’s kunnen taxi zijn; taxikleur zwart of donkerblauw', () => {
    const tr = createTraffic(town(), { cars: 40, bikes: 40, rng: mulberry32(3) });
    expect(tr.agents.filter((a) => a.taxi).every((a) => a.kind === 'car')).toBe(true);
    expect(tr.agents.filter((a) => a.taxi).map((a) => a.id)).toEqual(tr.agents.filter((a) => a.kind === 'car' && isTaxi(a.id)).map((a) => a.id));
    for (let i = 0; i < 6; i++) expect(['#141518', '#1b2a4e']).toContain(taxiColor(i));
  });

  it('stopt af en toe 5 s aan de stoeprand bij een standplaats', () => {
    const g = buildRoadGraph([road([[0, 0], [200, 0]]), road([[200, 0], [200, 200]]), road([[200, 200], [0, 200]]), road([[0, 200], [0, 0]])]);
    const tr = createTraffic(g, { cars: 30, bikes: 0, rng: mulberry32(5), center: { x: 100, z: 100 }, taxiStands: [{ x: 100, z: 4 }] });
    let longest = 0, kerb = 0;
    const dwellT = new Map();
    for (let i = 0; i < 60 * 300; i++) {
      tr.step(DT, { x: 100, z: 100, heading: 0 });
      for (const a of tr.agents) {
        if (!a.taxi || a.dwell <= 0) { dwellT.delete(a); continue; }
        dwellT.set(a, (dwellT.get(a) ?? 0) + DT);
        longest = Math.max(longest, dwellT.get(a));
        kerb = Math.max(kerb, a.lat);
        expect(Math.hypot(a.x - 100, a.z) < 30).toBe(true);
      }
    }
    expect(longest).toBeGreaterThan(TAXI_DWELL - 0.2);
    expect(longest).toBeLessThan(TAXI_DWELL + 0.2);
    expect(kerb).toBeGreaterThan(0.3); // schuift naar rechts, naar de stoep
  });

  it('?taxi=x,z zet een taxi stil bij dat punt', () => {
    const opts = taxiOptions({ props: [{ kind: 'taxi', x: 1, z: 2 }, { kind: 'tree', x: 0, z: 0 }] }, '?taxi=60,-3');
    expect(opts).toEqual({ taxiStands: [{ x: 1, z: 2 }], pinTaxi: { x: 60, z: -3 } });
    const tr = createTraffic(town(), { cars: 20, bikes: 0, rng: mulberry32(9), center: null, ...opts });
    for (let i = 0; i < 600; i++) tr.step(DT, { x: 300, z: 300, heading: 0 });
    const t = tr.agents.find((a) => a.taxi);
    expect(t.pinned).toBe(true);
    expect(Math.hypot(t.x - 60, t.z)).toBeLessThan(4);
    expect(t.speed).toBe(0);
  });
});

describe('taxi-mesh', () => {
  const box = (geo) => { geo.computeBoundingBox(); return geo.boundingBox; };
  const uvIn = (geo, [x0, y0, x1, y1]) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const px = uv.getX(i) * 512, py = (1 - uv.getY(i)) * 256;
      if (px < x0 - 1e-3 || px > x1 + 1e-3 || py < y0 - 1e-3 || py > y1 + 1e-3) return false;
    }
    return true;
  };
  it('kentekens voor en achter op bumperhoogte, uv in de gele plaat', () => {
    const g = plateGeometry();
    const b = box(g);
    expect(b.min.z).toBeCloseTo(-2.125); expect(b.max.z).toBeCloseTo(2.125);
    expect(b.max.x - b.min.x).toBeCloseTo(0.52);
    expect(b.min.y).toBeGreaterThan(0.25); expect(b.max.y).toBeLessThan(0.45);
    expect(uvIn(g, ATLAS.yellow)).toBe(true);
  });
  it('taxi: blauwe platen, daklicht boven het dak, uv binnen de atlas', () => {
    const g = taxiGeometry();
    const b = box(g);
    expect(b.max.y).toBeGreaterThan(1.5); expect(b.max.y).toBeLessThan(1.7);
    expect(b.min.z).toBeCloseTo(-2.125); expect(b.max.z).toBeCloseTo(2.125);
    expect(uvIn(g, [0, 0, 512, 256])).toBe(true);
    expect(g.attributes.uv.count).toBe(6 + 6 + 36);
  });
  it('taxi-opbouw past op de taxi-carrosserie: platen op het bumpervlak, daklicht omsluit het model-daklicht', () => {
    const cg = carGeometries(createCarMesh, 'taxi');
    const car = new THREE.Box3();
    for (const k of ['body', 'detail']) { cg[k].computeBoundingBox(); car.union(cg[k].boundingBox); }
    const g = taxiGeometry({ plateZ: car.max.z + 0.005, signTop: car.max.y });
    const b = box(g);
    expect(b.max.z).toBeGreaterThan(car.max.z);
    expect(b.max.z - car.max.z).toBeLessThan(0.01);
    expect(b.max.y).toBeGreaterThan(car.max.y);
  });
  it('plateGeometry(1) ligt op z = ±1 (instance-schaal zet hem per carrosserie op de bumper)', () => {
    const b = box(plateGeometry(1));
    expect(b.min.z).toBeCloseTo(-1); expect(b.max.z).toBeCloseTo(1);
  });
  it('geparkeerde auto’s: gele platen passen in de bestaande detail-mesh (geen extra draw call)', () => {
    const detail = carGeometries(createCarMesh).detail;
    const merged = mergeGeometries([detail, paintedPlateGeometry()]);
    expect(merged).not.toBeNull();
    expect(merged.attributes.position.count).toBe(detail.attributes.position.count + 12);
  });
});
