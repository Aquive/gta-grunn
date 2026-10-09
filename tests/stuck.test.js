// Reproductie "auto loopt vast na botsingen": zelfde volgorde als de vaste stap in main.js
// (stepCar → verkeer → resolveCollisions), met echte botsfuncties.
import { describe, it, expect } from 'vitest';
import { createGrid, findCollision, resolveCollisions, lastImpact } from '../src/lib/collision.js';
import { createPolice } from '../src/lib/police.js';
import { createCar, stepCar, carCorners } from '../src/lib/car.js';
import { rectIntersectsPolygon } from '../src/lib/polygon.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';

const DT = 1 / 60;
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
const GAS = { throttle: 1, steer: 0, handbrake: false };
const BACK = { throttle: -1, steer: 0, handbrake: false };
const IDLE = { throttle: 0, steer: 0, handbrake: false };

/** Draait `secs` s met `input`; meet verplaatsing en de langste aaneengesloten stilstand. */
function drive(car, grid, input, secs, dyn = () => [null, null], onStep = () => {}) {
  const x0 = car.x, z0 = car.z;
  let still = 0, maxStill = 0, hits = 0;
  for (let i = 0; i < Math.round(secs * 60); i++) {
    stepCar(car, input, DT);
    onStep(car);
    const [a, b] = dyn();
    if (resolveCollisions(car, grid, a, b)) hits++;
    expect(findCollision(grid, car)).toBeNull(); // nooit in een statisch object blijven
    const mv = Math.hypot(car.x - car.prevX, car.z - car.prevZ);
    still = mv < 0.005 ? still + DT : 0;
    maxStill = Math.max(maxStill, still);
  }
  return { moved: Math.hypot(car.x - x0, car.z - z0), maxStill, hits };
}

describe('vastlopen na botsingen', () => {
  const wall = createGrid([rect(-50, -20, 50, -10)], 50); // gevel noordelijk, wand op z=-10

  it('frontaal tegen een muur, daarna achteruit wegrijden', () => {
    const car = createCar({ x: 0, z: 0, heading: 0 });
    expect(drive(car, wall, GAS, 2).hits).toBeGreaterThan(0);
    const r = drive(car, wall, BACK, 1.5);
    expect(r.moved).toBeGreaterThan(2);
    expect(r.maxStill).toBeLessThan(0.5);
  });

  it('bijna frontaal (9°): achteruit met sturen en dan vooruit langs de muur weg', () => {
    const car = createCar({ x: 0, z: 0, heading: 0.15 });
    drive(car, wall, GAS, 2);
    const b = drive(car, wall, { ...BACK, steer: -1 }, 1);
    expect(b.moved).toBeGreaterThan(1);
    expect(b.maxStill).toBeLessThan(0.5);
    const f = drive(car, wall, { ...GAS, steer: 1 }, 1.5);
    expect(f.maxStill).toBeLessThan(0.5);
    expect(f.moved).toBeGreaterThan(2);
  });

  it('schuin (34°) tegen een muur: blijft langs de muur glijden, nooit stil', () => {
    const car = createCar({ x: 0, z: 0, heading: 0.6 });
    const r = drive(car, wall, GAS, 3);
    expect(r.hits).toBeGreaterThan(0);
    expect(r.maxStill).toBeLessThan(0.5);
    const x0 = car.x;
    const s = drive(car, wall, GAS, 1); // aan de muur: glijdt verder oostwaarts
    expect(car.x - x0).toBeGreaterThan(1);
    expect(s.maxStill).toBeLessThan(0.5);
  });

  it('schampend (57°) tegen een muur: glijdt met snelheid door en kan wegsturen', () => {
    const car = createCar({ x: 0, z: 0, heading: 1.0 });
    const r = drive(car, wall, GAS, 3);
    expect(r.hits).toBeGreaterThan(0);
    expect(car.x).toBeGreaterThan(20);
    expect(Math.abs(car.speed)).toBeGreaterThan(5);
    drive(car, wall, { ...GAS, steer: 1 }, 1);
    expect(car.z).toBeGreaterThan(-6); // weggestuurd naar het zuiden
  });

  it('binnenhoek (twee muren): achteruit en zijwaarts wegrijden', () => {
    const corner = createGrid([rect(-50, -20, 50, -10), rect(5, -20, 20, 50)], 50);
    const car = createCar({ x: 0, z: 0, heading: Math.PI / 4 });
    drive(car, corner, GAS, 2);
    const r = drive(car, corner, { ...BACK, steer: 1 }, 1.5);
    expect(r.moved).toBeGreaterThan(2);
    expect(r.maxStill).toBeLessThan(0.5);
    const s = drive(car, corner, { ...GAS, steer: -1 }, 2);
    expect(s.maxStill).toBeLessThan(0.5);
    expect(s.moved).toBeGreaterThan(2);
  });

  it('dunne paal: niet erdoorheen, achteruit en om de paal heen sturen werkt', () => {
    const pole = createGrid([rect(0.2, -10.15, 0.5, -9.85)], 50);
    const car = createCar({ x: 0, z: 0, heading: 0 });
    drive(car, pole, GAS, 2);
    expect(car.z).toBeGreaterThan(-10); // voor de paal gebleven
    const r = drive(car, pole, BACK, 1);
    expect(r.moved).toBeGreaterThan(1);
    const s = drive(car, pole, { ...GAS, steer: -0.3 }, 2.5);
    expect(s.maxStill).toBeLessThan(0.5);
    expect(car.z).toBeLessThan(-12); // erlangs
  });

  it('dunne reling bij hoge snelheid: niet erdoorheen getunneld', () => {
    const rail = createGrid([rect(-50, -10.075, 50, -9.925)], 50);
    const car = Object.assign(createCar({ x: 0, z: 10, heading: 0 }), { speed: 28 });
    drive(car, rail, GAS, 1.5);
    expect(car.z).toBeGreaterThan(-9.9);
    expect(drive(car, rail, BACK, 1).moved).toBeGreaterThan(1);
  });

  it('stilstaande verkeersauto (echte traffic-sim): achteruit weg, verkeer wordt niet in de speler gezet', () => {
    const graph = buildRoadGraph([{ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points: [[0, 0], [0, -200]] }]);
    const north = graph.edges.findIndex((e) => e.points[1][1] < e.points[0][1]);
    const tr = createTraffic(graph, { cars: 1, bikes: 0, rng: mulberry32(8) });
    const [a] = tr.agents;
    a.edge = north; a.target = -1; a.t = 100; a.speed = 0; a.stun = 100;
    tr.step(DT, null);
    const empty = createGrid([], 50);
    const car = createCar({ x: a.x + 0.4, z: a.z + 12, heading: 0 });
    const dyn = () => [tr.nearbyRects(car), null];
    const onStep = (c) => tr.step(DT, c);
    const r = drive(car, empty, GAS, 2, dyn, onStep);
    expect(r.hits).toBeGreaterThan(0);
    const b = drive(car, empty, BACK, 1.5, dyn, onStep);
    expect(b.moved).toBeGreaterThan(2);
    expect(b.maxStill).toBeLessThan(0.5);
    expect(rectIntersectsPolygon(carCorners(car), tr.nearbyRects(car)[0] ?? rect(1e6, 1e6, 1e6 + 1, 1e6 + 1))).toBe(false);
  });

  it('verkeersauto rijdt van opzij tegen de speler aan: speler blijft bestuurbaar', () => {
    const empty = createGrid([], 50);
    // agent rijdt oostwaarts (heading π/2) over z = 0 en stopt pas als hij 1 m ín de speler zit
    const ag = { x: -6, z: 0, heading: Math.PI / 2, ox: 0, oz: 0 };
    let path = -6;
    const ring = Object.assign([[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], { agent: ag });
    const place = () => {
      ag.x = path + ag.ox; ag.z = ag.oz;
      const c = carCorners({ x: ag.x, z: ag.z, heading: ag.heading });
      for (let i = 0; i < 4; i++) { ring[i][0] = c[i][0]; ring[i][1] = c[i][1]; }
      ring[4][0] = c[0][0]; ring[4][1] = c[0][1];
      return [[ring], null];
    };
    const car = createCar({ x: 0, z: 0, heading: 0 });
    const dyn = () => { path = Math.min(path + 8 * DT, -2.2); return place(); };
    drive(car, empty, IDLE, 1, dyn);
    expect(rectIntersectsPolygon(carCorners(car), ring)).toBe(false);
    const g = drive(car, empty, GAS, 1.5, dyn);
    expect(g.moved).toBeGreaterThan(2);
    expect(g.maxStill).toBeLessThan(0.5);
  });

  it('verkeer wordt weggeduwd, de speler niet in een muur', () => {
    // speler staat tegen een muur aan de oostkant; verkeer schuift van het westen in de speler
    const g = createGrid([rect(1.0, -20, 10, 20)], 50);
    const ag = { x: -2.0, z: 0, heading: 0, ox: 0, oz: 0 };
    const ring = Object.assign(rect(ag.x - 0.9, -2.1, ag.x + 0.9, 2.1), { agent: ag });
    const car = createCar({ x: 0, z: 0, heading: 0 });
    car.x = -0.5; // hw 0.95: rechterflank op 0.45, vrij van de muur; agent overlapt links
    car.prevX = car.x;
    ring.forEach((p) => { p[0] += 0.8; }); ag.x += 0.8;
    resolveCollisions(car, g, [ring], null);
    expect(findCollision(g, car)).toBeNull();
    expect(rectIntersectsPolygon(carCorners(car), ring)).toBe(false);
    expect(car.x).toBeCloseTo(-0.5, 5);
    expect(ag.ox).toBeLessThan(0);
  });

  it('achteruit van een muur af wordt nooit gedempt', () => {
    const car = createCar({ x: 0, z: -10 + 2.1 - 0.02, heading: 0 }); // voorkant 2 cm in de muur
    car.speed = -3; car.prevZ = car.z + 0.05;
    resolveCollisions(car, wall, null, null);
    expect(car.speed).toBeCloseTo(-3, 5);
    expect(findCollision(wall, car)).toBeNull();
  });

  it('politieauto wordt weggeduwd (ox/oz), de speler blijft staan', () => {
    const roads = [];
    for (let v = -300; v <= 300; v += 100) {
      roads.push({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points: [[-300, v], [300, v]] });
      roads.push({ id: 2, kind: 'residential', group: 'road', width: 6, name: null, points: [[v, -300], [v, 300]] });
    }
    const pol = createPolice(buildRoadGraph(roads), { stars: 3 });
    const far = createCar({ x: 0, z: 0, heading: 0 });
    for (let i = 0; i < 600 && !pol.cops.some((c) => c.active); i++) pol.step(DT, far);
    const c = pol.cops.find((k) => k.active);
    expect(c).toBeTruthy();
    // speler naast de flank van de agent, 1,5 m hart-op-hart (overlap ~0,35 m)
    const rx = Math.cos(c.heading), rz = Math.sin(c.heading);
    const car = createCar({ x: c.x + rx * 1.5, z: c.z + rz * 1.5, heading: c.heading });
    const x0 = car.x, z0 = car.z, ox0 = c.ox, oz0 = c.oz;
    const hit = resolveCollisions(car, createGrid([], 50), null, pol.nearbyRects(car));
    expect(hit?.agent).toBe(c);
    expect(car.x).toBeCloseTo(x0, 6);
    expect(car.z).toBeCloseTo(z0, 6);
    expect(Math.hypot(c.ox - ox0, c.oz - oz0)).toBeGreaterThan(0.3);
    expect(rectIntersectsPolygon(carCorners(car), pol.nearbyRects(car)[0])).toBe(false);
  });

  it('impact: schampen onder 20° geeft impact > 0, evenredig met de snelheid', () => {
    const glance = (v) => {
      // rijdt oostwaarts, 20° richting de muur (noord); voorhoek net door de gevel bij z = -10
      const h = Math.PI / 2 - (20 * Math.PI) / 180;
      const car = createCar({ x: 0, z: -10 + 1.2, heading: h });
      car.speed = v;
      car.prevX = car.x; car.prevZ = car.z;
      stepCar(car, IDLE, DT);
      let n = 0;
      while (!resolveCollisions(car, wall, null, null) && n++ < 120) stepCar(car, IDLE, DT);
      return lastImpact();
    };
    const a = glance(8), b = glance(16);
    expect(a).toBeGreaterThan(0.8); // boven de crash-drempel van audioMath
    expect(b / a).toBeGreaterThan(1.6);
    expect(b / a).toBeLessThan(2.4);
    expect(a).toBeLessThan(8 * 0.5); // alleen de normaalcomponent (sin 20° ≈ 0,34)
  });

  it('heading-snap door botsingen is begrensd tot 0,15 rad per stap', () => {
    const corner = createGrid([rect(-50, -20, 50, -10), rect(5, -20, 20, 50)], 50);
    for (const h of [0.3, 0.6, 0.9, 1.2]) {
      const car = createCar({ x: 0, z: 0, heading: h });
      for (let i = 0; i < 240; i++) {
        stepCar(car, { ...GAS, steer: 0.5 }, DT);
        const before = car.heading;
        resolveCollisions(car, corner, null, null);
        expect(Math.abs(car.heading - before)).toBeLessThanOrEqual(0.15 + 1e-9);
      }
    }
  });
});
