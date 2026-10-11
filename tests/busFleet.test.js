import { describe, it, expect } from 'vitest';
import { gtfsBusLines, busesFor, planFleet, gtfsStopsOnRoute } from '../src/lib/busFleet.js';
import { buildBusRoutes } from '../src/lib/busRoutes.js';
import { parseOsmXml } from '../src/lib/osm.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';

describe('busFleet', () => {
  it('rangschikt GTFS-lijnen op totale frequentie en slaat lijnen zonder ritten over', () => {
    const gtfs = { lines: [{ ref: '9', dirs: [{ perHour: 2 }] }, { ref: '15', dirs: [{ perHour: 5 }, { perHour: 5 }] }, { ref: '7', dirs: [{ perHour: 0 }] }] };
    expect(gtfsBusLines(gtfs)).toEqual(['15', '9']);
  });
  it('busesFor: 1 per 2 ritten/uur, tussen 1 en 3', () => {
    expect([null, 0.1, 2, 3.8, 5.6, 11].map(busesFor)).toEqual([1, 1, 1, 2, 3, 3]);
  });
  it('planFleet houdt het plafond aan en laat de drukste lijnen hun bussen', () => {
    const ph = [11, 6, 6, 4, 4, 0.2];
    expect(planFleet(ph, 100)).toEqual([3, 3, 3, 2, 2, 1]);
    const c = planFleet(ph, 12);
    expect(c.reduce((s, n) => s + n, 0)).toBe(12);
    expect(c[5]).toBe(1);
    expect(c[0]).toBe(3);
    expect(planFleet(ph, 2).every((n) => n === 1)).toBe(true); // nooit minder dan 1 per route
  });
  it('gtfsStopsOnRoute geeft de haltes langs de route in rijvolgorde en laat verre weg', () => {
    const stops = [{ x: 300, z: 5, name: 'C' }, { x: 100, z: -4, name: 'A' }, { x: 200, z: 80, name: 'ver' }];
    const r = gtfsStopsOnRoute([[0, 0], [400, 0]], [0, 1, 2], stops);
    expect(r.map((s) => s.name)).toEqual(['A', 'C']);
  });
});

// Twee richtingen van lijn 3 (+ een variant) en een lijn zonder GTFS over dezelfde weg.
const way = (id, a, b) => `<way id="${id}"><nd ref="${a}"/><nd ref="${b}"/><tag k="highway" v="primary"/></way>`;
const rel = (id, ref, ways, name) => `<relation id="${id}">${ways.map((w) => `<member type="way" ref="${w}" role=""/>`).join('')}<tag k="type" v="route"/><tag k="route" v="bus"/><tag k="ref" v="${ref}"/><tag k="name" v="${name}"/></relation>`;
const xml = `<osm><node id="1" lat="0" lon="0"/><node id="2" lat="0" lon="0.004"/><node id="3" lat="0" lon="0.008"/>
  ${way(100, 1, 2)}${way(101, 2, 3)}
  ${rel(500, '3', [100, 101], 'Bus 3: A => B')}${rel(501, '3', [101, 100], 'Bus 3: B => A')}${rel(502, '3', [100, 101], 'Bus 3: A => B (variant)')}
  ${rel(503, '99', [100, 101], 'Bus 99: A => B')}</osm>`;

describe('buildBusRoutes met lines (GTFS)', () => {
  const data = parseOsmXml(xml);
  const toXZ = (n) => [n.lon * 100000, -n.lat * 100000];
  const bounds = { minX: -10, maxX: 2000, minZ: -2000, maxZ: 10 };
  it('neemt beide richtingen van een rijdende lijn, zonder dubbele variant en zonder lijnen buiten de lijst', () => {
    const r = buildBusRoutes(data, toXZ, { bounds, lines: ['3'] });
    expect(r.map((x) => x.name).sort()).toEqual(['Bus 3: A => B', 'Bus 3: B => A']);
    const back = r.find((x) => x.name === 'Bus 3: B => A');
    expect(back.points[0][0]).toBeGreaterThan(back.points.at(-1)[0]); // tegengestelde rijrichting
  });
  it('houdt de volgorde van lines aan (eerste = voorrang) en knipt op max', () => {
    const r = buildBusRoutes(data, toXZ, { bounds, lines: ['99', '3'], max: 1 });
    expect(r.map((x) => x.ref)).toEqual(['99']);
  });
  it('knipt op het speelgebied-polygoon', () => {
    const ring = [[-10, 10], [500, 10], [500, -50], [-10, -50]];
    const r = buildBusRoutes(data, toXZ, { bounds, ring, lines: ['3'] });
    expect(Math.max(...r[0].points.map((p) => p[0]))).toBeLessThanOrEqual(500);
  });
});

describe('traffic: meerdere bussen per lijn', () => {
  const graph = buildRoadGraph([{ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points: [[-300, 0], [900, 0]] }]);
  const route = { ref: '3', points: [[0, 0], [800, 0]], count: 3, gtfsStops: [{ x: 400, z: 4 }] };
  it('maakt count bussen met dezelfde route en de GTFS-halte als stop (dubbele haltes samengevoegd)', () => {
    const tr = createTraffic(graph, { cars: 0, bikes: 0, buses: [route, { ref: '4', points: [[0, 0], [800, 0]], count: 2 }], stops: [{ x: 400, z: 4 }], rng: mulberry32(3), center: { x: 400, z: 0, heading: 0 } });
    expect(tr.agents.filter((a) => a.route === 0)).toHaveLength(3);
    expect(tr.agents.filter((a) => a.route === 1)).toHaveLength(2);
    expect(tr.routes[0].stops).toHaveLength(1);
    // om en om: de eerste twee agents horen bij verschillende routes
    expect(tr.agents[0].route).toBe(0);
    expect(tr.agents[1].route).toBe(1);
  });
  it('bussen op dezelfde lijn staan bij het plaatsen niet op elkaar', () => {
    const tr = createTraffic(graph, { cars: 0, bikes: 0, buses: [route], rng: mulberry32(5), center: { x: 400, z: 0, heading: 0 } });
    tr.step(1 / 60, { x: 400, z: 0, heading: 0 });
    const ts = tr.agents.map((a) => a.t).sort((a, b) => a - b);
    for (let i = 1; i < ts.length; i++) expect(ts[i] - ts[i - 1]).toBeGreaterThan(12);
  });
});

describe('traffic: auto remt voor een bus (ook schuin / achterkant)', () => {
  it('auto achter een stilstaande bus houdt afstand', () => {
    const graph = buildRoadGraph([{ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points: [[0, 0], [600, 0]] }]);
    const tr = createTraffic(graph, { cars: 1, bikes: 0, buses: [{ ref: '3', points: [[0, 0], [600, 0]] }], rng: mulberry32(11), center: { x: 100, z: 0, heading: 1.5708 }, classDensity: false });
    const bus = tr.agents.find((a) => a.kind === 'bus'), car = tr.agents.find((a) => a.kind === 'car');
    tr.step(1 / 60, { x: 100, z: 0, heading: 1.5708 });
    bus.t = 300; bus.dwell = 1e6; bus.speed = 0; bus.nextStop = -1;
    car.edge = 0; car.t = 200; car.speed = 8; car.lat = 0; car.target = -1;
    let minGap = Infinity;
    for (let i = 0; i < 60 * 40; i++) {
      bus.dwell = 1e6; bus.speed = 0;
      tr.step(1 / 60, { x: 100, z: 200, heading: 0 });
      if (i > 5 && car.edge === 0 && !car.removed) minGap = Math.min(minGap, Math.hypot(bus.x - car.x, bus.z - car.z));
    }
    expect(minGap).toBeGreaterThan(6 + 2.1); // halve bus + halve auto, geen overlap
    expect(car.t).toBeGreaterThan(280); // en reed er wel naartoe
  });
});
