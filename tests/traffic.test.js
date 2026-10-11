import { describe, it, expect } from 'vitest';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32, SPEC, RESPAWN, HIDDEN_ANGLE } from '../src/lib/traffic.js';
import { findDynamicCollision, resolveCollisions } from '../src/lib/collision.js';
import { createCar } from '../src/lib/car.js';

const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });

/** Rooster van wegen, -span..span, om de `step` m. */
function lattice(span = 1000, step = 100) {
  const roads = [];
  const ticks = [];
  for (let v = -span; v <= span; v += step) ticks.push(v);
  for (const v of ticks) {
    roads.push(road(ticks.map((u) => [u, v])));
    roads.push(road(ticks.map((u) => [v, u])));
  }
  return buildRoadGraph(roads);
}

const DT = 1 / 60;

describe('traffic: kanten en knopen', () => {
  const graph = buildRoadGraph([road([[-50, 0], [0, 0], [50, 0]]), road([[0, -50], [0, 0], [0, 50]])]);

  it('agent bereikt het knoopeinde en kiest een nieuwe uitgaande kant (niet terug)', () => {
    const tr = createTraffic(graph, { cars: 1, bikes: 0, rng: mulberry32(1) });
    const a = tr.agents[0];
    const e0 = graph.edges.findIndex((e) => e.to === graph.nodes.findIndex((n) => n.x === 0 && n.z === 0));
    a.edge = e0; a.t = graph.edges[e0].length - 1; a.target = -1;
    a.target = graph.out[graph.edges[e0].to].find((n) => graph.edges[n].seg !== graph.edges[e0].seg);
    a.speed = 8;
    for (let i = 0; i < 30; i++) tr.step(DT, null);
    expect(a.edge).not.toBe(e0);
    expect(graph.edges[a.edge].from).toBe(graph.edges[e0].to);
    expect(graph.edges[a.edge].seg).not.toBe(graph.edges[e0].seg);
    expect(a.target).toBeGreaterThanOrEqual(0);
    expect(graph.edges[a.target].from).toBe(graph.edges[a.edge].to);
  });

  it('keert op een doodlopend einde', () => {
    const g = buildRoadGraph([road([[0, 0], [0, -60]])]);
    const tr = createTraffic(g, { cars: 1, bikes: 0, rng: mulberry32(2) });
    const a = tr.agents[0];
    const seen = new Set([a.edge]);
    for (let i = 0; i < 60 * 20; i++) { tr.step(DT, null); seen.add(a.edge); }
    expect(seen.size).toBe(2);
  });
});

describe('traffic: remmen', () => {
  const graph = buildRoadGraph([road([[0, 0], [0, -200]])]);
  const north = graph.edges.findIndex((e) => e.points[1][1] < e.points[0][1]);

  it('remt voor een voorganger', () => {
    const tr = createTraffic(graph, { cars: 2, bikes: 0, rng: mulberry32(3) });
    const [lead, follow] = tr.agents;
    for (const a of tr.agents) { a.edge = north; a.target = -1; a.lat = 0; a.heading = 0; }
    lead.t = 60; lead.speed = 0; lead.stun = 10; // staat stil
    follow.t = 50; follow.speed = 8;
    tr.step(DT, null); // posities bijwerken
    const v0 = follow.speed;
    tr.step(DT, null);
    expect(follow.speed).toBeLessThan(v0);
    for (let i = 0; i < 120; i++) tr.step(DT, null);
    expect(follow.speed).toBe(0);
    expect(lead.t - follow.t).toBeGreaterThan(SPEC.car.length);
  });

  it('remt voor de speler op de rijstrook', () => {
    const tr = createTraffic(graph, { cars: 1, bikes: 0, rng: mulberry32(4) });
    const [a] = tr.agents;
    a.edge = north; a.target = -1; a.t = 50; a.speed = 8; a.heading = 0;
    tr.step(DT, null);
    const player = { x: a.x, z: a.z - 12, heading: 0 };
    const v0 = a.speed;
    tr.step(DT, player);
    expect(a.speed).toBeLessThan(v0);
  });

  it('rijdt zonder obstakel naar doelsnelheid', () => {
    const tr = createTraffic(graph, { cars: 0, bikes: 1, rng: mulberry32(5) });
    const [b] = tr.agents;
    b.edge = north; b.target = -1; b.t = 10; b.speed = 0;
    for (let i = 0; i < 60 * 5; i++) tr.step(DT, null);
    expect(b.speed).toBeCloseTo(SPEC.bike.speed);
  });
});

describe('traffic: spawn en despawn', () => {
  const graph = lattice();

  it('agenten ver van de speler worden verplaatst; aantallen blijven gelijk', () => {
    const tr = createTraffic(graph, { cars: 60, bikes: 80, rng: mulberry32(6), center: { x: 0, z: 0 } });
    expect(tr.agents.filter((a) => a.kind === 'car')).toHaveLength(60);
    expect(tr.agents.filter((a) => a.kind === 'bike')).toHaveLength(80);
    expect(tr.agents.every((a) => Math.hypot(a.x, a.z) <= 400 + 5)).toBe(true);
    const player = { x: 700, z: 0, heading: 0 }; // rijdt naar het noorden
    const far = tr.agents.filter((a) => Math.hypot(a.x - player.x, a.z - player.z) > 450);
    expect(far.length).toBeGreaterThan(10);
    tr.step(DT, player);
    expect(tr.agents.filter((a) => a.kind === 'car')).toHaveLength(60);
    expect(tr.agents.filter((a) => a.kind === 'bike')).toHaveLength(80);
    for (const a of far) {
      const d = Math.hypot(a.x - player.x, a.z - player.z);
      expect(d).toBeGreaterThan(RESPAWN[0] - 5);
      expect(d).toBeLessThan(RESPAWN[1] + 5);
      // niet in beeld: hoek t.o.v. kijkrichting (noord) > 70°
      const ang = Math.abs(Math.atan2(a.x - player.x, -(a.z - player.z)));
      expect(ang).toBeGreaterThan(HIDDEN_ANGLE - 0.05);
    }
  });

  it('deterministisch met dezelfde rng', () => {
    const a = createTraffic(graph, { cars: 5, bikes: 5, rng: mulberry32(9) });
    const b = createTraffic(graph, { cars: 5, bikes: 5, rng: mulberry32(9) });
    for (let i = 0; i < 100; i++) { a.step(DT, null); b.step(DT, null); }
    expect(a.agents.map((x) => [x.x, x.z])).toEqual(b.agents.map((x) => [x.x, x.z]));
  });
});

describe('traffic: bussen', () => {
  it('bus volgt de route en stopt 8-20 s bij een halte', () => {
    const graph = buildRoadGraph([road([[0, 0], [400, 0]])]);
    const tr = createTraffic(graph, { cars: 0, bikes: 0, buses: [{ ref: '3', points: [[0, 0], [400, 0]], stops: [[100, 3]] }], rng: mulberry32(7) });
    const bus = tr.agents[0];
    expect(bus.kind).toBe('bus');
    bus.t = 40; bus.nextStop = 0; bus.speed = 7;
    let stoppedAt = null, waited = 0;
    for (let i = 0; i < 60 * 50; i++) {
      tr.step(DT, null);
      if (bus.speed === 0 && bus.t > 90 && bus.t < 101) { stoppedAt ??= bus.t; waited += DT; }
    }
    expect(stoppedAt).toBeGreaterThan(93);
    expect(waited).toBeGreaterThan(7.9);
    expect(waited).toBeLessThan(20.5);
    expect(bus.t).toBeGreaterThan(150);
  });
});

describe('traffic: botsing met de speler', () => {
  const graph = buildRoadGraph([road([[0, 0], [0, -200]])]);
  const north = graph.edges.findIndex((e) => e.points[1][1] < e.points[0][1]);

  it('findDynamicCollision raakt de rechthoek; agent staat 2 s stil en schuift 0,3 m opzij', () => {
    const tr = createTraffic(graph, { cars: 1, bikes: 0, rng: mulberry32(8) });
    const [a] = tr.agents;
    a.edge = north; a.target = -1; a.t = 100; a.speed = 8; a.heading = 0;
    tr.step(DT, null);
    const car = createCar({ x: a.x + 5, z: a.z, heading: 0 });
    expect(findDynamicCollision(car, tr.nearbyRects(car))).toBeNull();
    car.x = a.x + 1.5; // overlapt de zijkant
    tr.step(DT, car);
    const hit = findDynamicCollision(car, tr.nearbyRects(car));
    expect(hit).not.toBeNull();
    expect(hit.agent).toBe(a);
    expect(a.speed).toBe(0);
    car.speed = 5;
    expect(resolveCollisions(car, null, tr.nearbyRects(car))).toBe(hit);
    expect(car.speed).toBeCloseTo(5); // zijdelings contact: snelheid langs de agent blijft
    expect(findDynamicCollision(car, tr.nearbyRects(car))).toBeNull(); // agent is opzij geduwd
    const x0 = a.x;
    tr.step(DT, null);
    expect(a.x - x0).toBeCloseTo(-0.3, 1); // weg van de speler (speler zat oostelijk)
    for (let i = 0; i < 60 * 1.9; i++) tr.step(DT, null);
    expect(a.speed).toBe(0);
    for (let i = 0; i < 60; i++) tr.step(DT, null);
    expect(a.speed).toBeGreaterThan(0);
  });

  it('nearbyRects alleen binnen 30 m, met maten per soort', () => {
    const tr = createTraffic(graph, { cars: 1, bikes: 0, rng: mulberry32(8) });
    const [a] = tr.agents;
    a.edge = north; a.target = -1; a.t = 100; a.speed = 0; a.stun = 5;
    tr.step(DT, null);
    expect(tr.nearbyRects({ x: a.x + 31, z: a.z })).toHaveLength(0);
    const [r] = tr.nearbyRects({ x: a.x + 10, z: a.z });
    expect(r).toHaveLength(5);
    // maten per carrosserie (lib/carModels.js)
    expect(Math.hypot(r[0][0] - r[1][0], r[0][1] - r[1][1])).toBeCloseTo(a.wid);
    expect(Math.hypot(r[1][0] - r[2][0], r[1][1] - r[2][1])).toBeCloseTo(a.len);
    expect(a.len).toBeGreaterThan(3.4); expect(a.len).toBeLessThan(4.8);
  });
});

describe('traffic: uitgestelde plaatsing', () => {
  it('center: null plaatst rond de speler bij de eerste stap', () => {
    const tr = createTraffic(lattice(), { cars: 20, bikes: 20, rng: mulberry32(11), center: null });
    const player = { x: 500, z: -500, heading: 1 };
    tr.step(DT, player);
    expect(tr.agents.every((a) => Math.hypot(a.x - player.x, a.z - player.z) <= 405)).toBe(true);
  });
  it('haltes als props-objecten {x, z}', () => {
    const graph = buildRoadGraph([road([[0, 0], [400, 0]])]);
    const tr = createTraffic(graph, { cars: 0, bikes: 0, buses: [{ points: [[0, 0], [400, 0]] }], stops: [{ kind: 'busstop', x: 200, z: 4 }] });
    expect(tr.routes[0].stops).toHaveLength(1);
    expect(tr.routes[0].stops[0]).toBeCloseTo(200 - 4.7, 0);
  });
});

describe('traffic: regressie (zelfde seed → zelfde posities)', () => {
  it('600 stappen geven dezelfde posities (bijgewerkt na bochtpaden en het spawn-raster)', () => {
    const roads = [];
    const ticks = [];
    for (let v = -600; v <= 600; v += 100) ticks.push(v);
    for (const v of ticks) { roads.push(road(ticks.map((u) => [u, v]), { width: 6.4 })); roads.push(road(ticks.map((u) => [v, u]), { width: 6.4 })); }
    const tr = createTraffic(buildRoadGraph(roads), { cars: 30, bikes: 30, classDensity: false, buses: [{ points: [[-600, 0], [600, 0]], stops: [[0, 3]] }], rng: mulberry32(42), center: { x: 0, z: 0 } });
    const player = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 600; i++) { player.x = i * 0.5; tr.step(DT, player); }
    // bijgewerkt na rijstijl per agent (lib/carModels.js): andere doelsnelheden en volgafstanden
    const expected = [[101.6, 74.657, 0], [403.107, 201.6, 1.571], [45.422, 101.6, 1.571], [84.329, 2.5, 1.571], [-2.5, 273.215, -3.142], [130.923, 1.611, 1.571]];
    [0, 7, 29, 30, 45, 60].forEach((i, k) => {
      expect(tr.agents[i].x).toBeCloseTo(expected[k][0], 2);
      expect(tr.agents[i].z).toBeCloseTo(expected[k][1], 2);
      expect(tr.agents[i].heading).toBeCloseTo(expected[k][2], 2);
    });
    expect(tr.agents.reduce((s, a) => s + a.x + a.z, 0)).toBeCloseTo(13645.897, 1);
  });
});

describe('traffic: placed', () => {
  it('false tot de eerste stap bij center: null', () => {
    const tr = createTraffic(lattice(), { cars: 2, bikes: 2, rng: mulberry32(1), center: null });
    expect(tr.placed).toBe(false);
    tr.step(DT, { x: 0, z: 0, heading: 0 });
    expect(tr.placed).toBe(true);
  });
});

describe('traffic: fietsers en eenrichting', () => {
  const ring = (extra) => {
    // twee parallelle eenrichtingswegen (heen/terug) die een lus vormen: fietsers rijden alleen tegen de richting in met bikeContra
    const roads = [
      { id: 1, kind: 'residential', group: 'road', width: 6, points: [[-200, 0], [200, 0]], oneway: true, ...extra },
      { id: 2, kind: 'residential', group: 'road', width: 6, points: [[200, 0], [200, 100], [-200, 100], [-200, 0]], oneway: true },
    ];
    return buildRoadGraph(roads);
  };
  const dirs = (graph, seed) => {
    const tr = createTraffic(graph, { cars: 0, bikes: 40, rng: mulberry32(seed), center: { x: 0, z: 50 } });
    const seen = new Set();
    for (let i = 0; i < 60 * 20; i++) { tr.step(DT, null); for (const a of tr.agents) if (a.edge >= 0) seen.add(graph.edges[a.edge].dir); }
    return seen;
  };
  it('zonder bikeContra alleen met de richting mee; met bikeContra ook ertegenin', () => {
    expect(dirs(ring({}), 7).has(-1)).toBe(false);
    expect(dirs(ring({ bikeContra: true }), 7).has(-1)).toBe(true);
  });
});
