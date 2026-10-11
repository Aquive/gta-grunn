import { describe, it, expect } from 'vitest';
import { bendPath, arcViolations, cornerControl, bezierAt, roundCorners, busProfile, BUS_CLEARANCE, CAR_CLEARANCE } from '../src/lib/carriageway.js';
import { buildRoadGraph, pointAlong } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';

// L-vormige rijbaan, 6 m breed: oost-west langs z = 0 (x <= 3) en noord-zuid langs x = 0 (z >= -3); alles daarbuiten is stoep
const lRoad = (x, z) => (Math.abs(z) <= 3 && x <= 3) || (Math.abs(x) <= 3 && z >= -3);
const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });

describe('bochtpad (bendPath)', () => {
  // rechtsaf: oostwaarts op z = +1,75 → zuidwaarts (+z) op x = -1,75; de binnenhoek (-3, 3) steekt de rechte boog af
  const p0 = [-6, 1.75], t0 = [1, 0], p2 = [-1.75, 6], t2 = [0, 1];
  it('de kale Bezier-boog snijdt de binnenhoek (auto-omtrek op de stoep)', () => {
    const ctrl = cornerControl(p0, t0, p2, t2);
    expect(arcViolations(p0, ctrl, p2, lRoad, 0.95)).toBeGreaterThan(0);
  });
  it('bendPath houdt de auto-omtrek op de rijbaan en laat begin en eind staan', () => {
    const path = bendPath(p0, t0, p2, t2, lRoad);
    expect(path.pts[0]).toEqual(p0);
    expect(path.pts.at(-1)[0]).toBeCloseTo(p2[0]); expect(path.pts.at(-1)[1]).toBeCloseTo(p2[1]);
    expect(path.bad).toBe(0);
    for (const [x, z] of path.pts) expect(lRoad(x, z)).toBe(true);
  });
  it('kering (> 125 graden): geen bochtpad', () => {
    expect(bendPath([0, 0], [1, 0], [0, 3], [-1, 0], lRoad)).toBeNull();
  });
  it('Bezier eindigt in de opgegeven richtingen', () => {
    const c = cornerControl(p0, t0, p2, t2), q = bezierAt(p0, c, p2, 1);
    expect(q.dx).toBeCloseTo(0); expect(q.dz).toBeCloseTo(1);
  });
});

describe('bus-ligging', () => {
  it('busProfile houdt BUS_CLEARANCE tot de rand, breder dan een auto', () => {
    const n = 6, kerbs = { R: new Array(n).fill(2.9), L: new Array(n).fill(2.9) };
    const bus = busProfile(kerbs, new Array(n).fill(1.7));
    for (const v of bus) expect(v).toBeLessThanOrEqual(2.9 - BUS_CLEARANCE + 1e-9);
    expect(BUS_CLEARANCE).toBeGreaterThan(CAR_CLEARANCE);
  });
  it('te smal voor de marge: het midden van de rijbaan', () => {
    const bus = busProfile({ R: [1.4, 1.4, 1.4], L: [1.4, 1.4, 1.4] }, [1, 1, 1]);
    for (const v of bus) expect(v).toBeCloseTo(0);
  });
  it('buslijn in een smalle straat ligt verder van de rand dan de autostrook', () => {
    const half = 2.9, strip = (x, z) => Math.abs(z) <= half;
    const graph = buildRoadGraph([road([[0, 0], [200, 0]], { width: 5.8 })], { roadAt: strip });
    const tr = createTraffic(graph, { cars: 0, bikes: 0, buses: [{ points: [[0, 0], [200, 0]] }], center: { x: 100, z: 0 } });
    const pts = tr.routes[0].points;
    for (const [, z] of pts) expect(Math.abs(z)).toBeLessThanOrEqual(half - BUS_CLEARANCE + 1e-6);
    const car = graph.edges[0].points[2][1];
    expect(Math.abs(car)).toBeGreaterThanOrEqual(Math.abs(pts[2][1]) - 1e-9); // eerste kant = oostwaarts (rechts = +z)
  });
  it('buslijn met een hoek van 90 graden: afgeronde bocht, alle punten op de rijbaan', () => {
    const route = [[-60, 0], [0, 0], [0, 60]];
    const flat = roundCorners(route, null, { dmax: 9 });
    expect(flat.length).toBeGreaterThan(route.length);
    const graph = buildRoadGraph([road([[-60, 0], [0, 0]], { width: 6 }), road([[0, 0], [0, 60]], { width: 6 })], { roadAt: lRoad });
    const tr = createTraffic(graph, { cars: 0, bikes: 0, buses: [{ points: route }], center: { x: 0, z: 0 } });
    expect(tr.routes[0].points.length).toBeGreaterThan(5);
    for (const [x, z] of tr.routes[0].points) expect(lRoad(x, z)).toBe(true);
  });
});

describe('autowegen zonder apart profiel: service en access=none', () => {
  it('service-weg krijgt een ligging binnen zijn eigen (smalle) rijbaan', () => {
    const strip = (x, z) => Math.abs(z) <= 1.9;
    const g = buildRoadGraph([road([[0, 0], [60, 0]], { kind: 'service', width: 3.8 })], { roadAt: strip });
    for (const e of g.edges) for (const [, z] of e.points) expect(Math.abs(z)).toBeLessThanOrEqual(1.9 - 0 + 1e-6);
    expect(g.edges[0].off).toBeTruthy();
    const mid = g.edges[0].points[2][1];
    expect(Math.abs(mid)).toBeLessThan(0.3); // te smal voor twee sporen: het midden
  });
});

describe('bochtpad op een kruispunt (simulatie)', () => {
  it('auto\'s rijden de bocht van de L-weg met de hele omtrek over de rijbaan', () => {
    const g = buildRoadGraph([road([[-120, 0], [0, 0]]), road([[0, 0], [0, 120]])], { roadAt: lRoad });
    const tr = createTraffic(g, { cars: 6, bikes: 0, center: { x: -20, z: 20 }, rng: mulberry32(3), classDensity: false });
    const player = { x: -20, z: 20, heading: 0 };
    let n = 0, bad = 0;
    for (let s = 0; s < 3000; s++) {
      tr.step(0.1, player);
      for (const a of tr.agents) {
        if (a.removed || a.edge < 0) continue;
        const near = Math.abs(a.x) < 12 && Math.abs(a.z) < 12;
        if (!near) continue;
        const fx = Math.sin(a.heading), fz = -Math.cos(a.heading), rx = Math.cos(a.heading), rz = Math.sin(a.heading);
        for (const [f, r] of [[1.2, 0.8], [1.2, -0.8], [-1.2, 0.8], [-1.2, -0.8]]) { n++; if (!lRoad(a.x + fx * f + rx * r, a.z + fz * f + rz * r)) bad++; }
      }
    }
    expect(n).toBeGreaterThan(50);
    expect(bad / n).toBeLessThan(0.01);
  });
});

describe('relocate: ruimtelijk raster', () => {
  it('startplaatsen liggen ruim uit elkaar (geen klonten) ook over meerdere kanten', () => {
    const roads = [], ticks = [];
    for (let v = -400; v <= 400; v += 40) ticks.push(v);
    for (const v of ticks) { roads.push(road(ticks.map((u) => [u, v]), { kind: 'tertiary' })); roads.push(road(ticks.map((u) => [v, u]), { kind: 'tertiary' })); }
    const tr = createTraffic(buildRoadGraph(roads), { cars: 120, bikes: 0, center: { x: 0, z: 0 }, rng: mulberry32(9), classDensity: false });
    const cs = tr.agents.filter((a) => !a.removed && a.edge >= 0);
    expect(cs.length).toBeGreaterThan(100);
    let close = 0;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (Math.hypot(cs[i].x - cs[j].x, cs[i].z - cs[j].z) < 6.5) close++;
    expect(close).toBe(0);
  });
  it('veel verplaatsingen blijven snel (geen O(n) per poging)', () => {
    const roads = [], ticks = [];
    for (let v = -800; v <= 800; v += 40) ticks.push(v);
    for (const v of ticks) { roads.push(road(ticks.map((u) => [u, v]), { kind: 'secondary' })); roads.push(road(ticks.map((u) => [v, u]), { kind: 'secondary' })); }
    const t0 = performance.now();
    const tr = createTraffic(buildRoadGraph(roads), { cars: 400, bikes: 0, center: { x: 0, z: 0 }, rng: mulberry32(2), classDensity: false });
    const player = { x: 0, z: 0, heading: 0 };
    for (let s = 0; s < 20; s++) tr.step(0.1, player);
    expect(performance.now() - t0).toBeLessThan(4000);
    expect(tr.agents.filter((a) => !a.removed).length).toBeGreaterThan(300);
  });
});
