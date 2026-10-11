import { describe, it, expect } from 'vitest';
import { snapToKerb, haltePalen } from '../src/lib/haltepaal.js';
import { gtfsStopFor, routeDirectionAt, stopHeadings, applyGtfsStopNames } from '../src/lib/gtfsMatch.js';
import { junctionNodes, clearStop, busOnJunction } from '../src/lib/busStopClear.js';
import { nextDepartures, nextScheduled, departureText, serviceFactor } from '../src/lib/departures.js';
import { abriItems } from '../src/lib/interactSources.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
const cumulative = (pts) => pts.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), a), []);
import { createSiteIndex } from '../src/lib/abriGround.js';

// weg langs z = 0 (oost), asfalt tot |z| < 4; stoep daarbuiten
const ground = [{ cls: 'asfalt', rings: [[[-200, -4], [200, -4], [200, 4], [-200, 4], [-200, -4]]] }, { cls: 'trottoir', rings: [[[-200, 4], [200, 4], [200, 12], [-200, 12], [-200, 4]]] }, { cls: 'trottoir', rings: [[[-200, -12], [200, -12], [200, -4], [-200, -4], [-200, -12]]] }];
const site = createSiteIndex({ ground });

describe('haltepaal: snappen op de stoeprand', () => {
  it('paal rechts van de rijrichting, net achter de rand', () => {
    const p = snapToKerb([[-100, 0], [100, 0]], { x: 0, z: 0 }, site);
    expect(p.snapped).toBe(true);
    expect(p.z).toBeGreaterThan(4); // rechts van oostwaarts = zuid = +z
    expect(p.z).toBeLessThan(5.5);
    expect(p.yaw).toBeCloseTo(Math.PI / 2);
    const back = snapToKerb([[100, 0], [-100, 0]], { x: 0, z: 0 }, site); // tegenrichting: andere stoep
    expect(back.z).toBeLessThan(-4);
  });
  it('zonder grondlaag: vaste afstand rechts', () => {
    const p = snapToKerb([[-100, 0], [100, 0]], { x: 0, z: 0 }, null);
    expect(p.z).toBeCloseTo(4);
  });
  it('buiten het speelgebied: geen paal', () => {
    const ring = [[-50, -50], [50, -50], [50, 50], [-50, 50], [-50, -50]];
    const routes = [{ points: [[-300, 0], [300, 0]], gtfsStops: [{ x: 0, z: 0, name: 'In' }, { x: 200, z: 0, name: 'Uit' }] }];
    expect(haltePalen(routes, [], 25, { playArea: ring }).map((p) => p.name)).toEqual(['In']);
  });
  it('houdt de GTFS-index voor het bord', () => {
    const routes = [{ points: [[-100, 0], [100, 0]], gtfsStops: [{ x: 0, z: 0, name: 'A', idx: 7 }] }];
    expect(haltePalen(routes, [], 25, { site })[0]).toMatchObject({ idx: 7, name: 'A' });
  });
});

describe('abri: rijrichting bij het koppelen aan GTFS', () => {
  // twee platforms op 12 m van elkaar, zelfde naam: 0 voor oostwaarts (zuidkant), 1 voor westwaarts (noordkant)
  const gtfs = {
    stops: [{ id: 'o', name: 'Plein', x: 0, z: 6 }, { id: 'w', name: 'Plein', x: 0, z: -6 }, { id: 'a', name: 'West', x: -300, z: 6 }, { id: 'b', name: 'Oost', x: 300, z: 6 }, { id: 'c', name: 'West2', x: -300, z: -6 }, { id: 'd', name: 'Oost2', x: 300, z: -6 }],
    lines: [{ ref: '1', dirs: [{ headsign: 'Oost', perHour: 4, stops: [2, 0, 3] }, { headsign: 'West', perHour: 4, stops: [5, 1, 4] }] }],
  };
  const east = { points: [[-300, 3], [300, 3]] }, west = { points: [[300, -3], [-300, -3]] };
  it('stopHeadings: oostwaarts / westwaarts per platform', () => {
    const h = stopHeadings(gtfs);
    expect(h.get(0)[0]).toBeGreaterThan(0.9);
    expect(h.get(1)[0]).toBeLessThan(-0.9);
  });
  it('routeDirectionAt: route met de halte aan de rechterkant', () => {
    expect(routeDirectionAt([east, west], 0, 5)[0]).toBeCloseTo(1);
    expect(routeDirectionAt([east, west], 0, -5)[0]).toBeCloseTo(-1);
  });
  it('halte iets naar de overkant verschoven: de richting wint van de afstand', () => {
    const stop = { x: 0, z: -3, name: 'Plein' }; // OSM-punt dichter bij het westwaartse platform... maar rijrichting oost
    expect(gtfsStopFor(stop, gtfs).idx).toBe(1);
    expect(gtfsStopFor(stop, gtfs, 40, 250, [1, 0]).idx).toBe(0);
  });
  it('applyGtfsStopNames gebruikt de busroutes', () => {
    const props = [{ kind: 'busstop', x: 0, z: 0.5, name: 'Plein' }];
    applyGtfsStopNames(props, gtfs, 40, [east, west]);
    expect(props[0].gtfsHow).toBe('afstand');
    expect(props[0].board[0].dests[0].dest).toBe('Oost');
  });
});

describe('bus: niet op een kruispunt stoppen', () => {
  const road = (points) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points });
  const graph = buildRoadGraph([road([[-200, 0], [0, 0]]), road([[0, 0], [200, 0]]), road([[0, 0], [0, -100]]), road([[0, 0], [0, 100]])]);
  const points = [[-200, 0], [200, 0]], cum = cumulative(points);
  it('kruispuntknopen', () => {
    expect(junctionNodes(graph)).toEqual([{ x: 0, z: 0 }]);
  });
  it('stop op het kruispunt schuift naar achteren tot de bus vrij staat', () => {
    const j = junctionNodes(graph);
    const t = clearStop(points, cum, 200, j); // midden van de bus op het kruispunt (t = 200 op x = 0)
    expect(t).toBeLessThan(200);
    expect(busOnJunction(points, cum, t, j)).toBe(false);
    expect(200 - t).toBeLessThan(22);
  });
  it('stop ver van een kruispunt blijft staan', () => {
    expect(clearStop(points, cum, 100, junctionNodes(graph))).toBe(100);
  });
});

describe('vertrektijden', () => {
  it('drie vertrekken, oplopend, binnen de tussentijd', () => {
    const t = nextDepartures(4, 12, 3, 'x');
    expect(t).toHaveLength(3);
    expect(t[0]).toBeGreaterThanOrEqual(12);
    expect(t[0] - 12).toBeLessThanOrEqual(15 / 60 + 1e-6);
    expect(t[1] - t[0]).toBeCloseTo(15 / 60, 1);
  });
  it('s nachts geen dienst, vroeg ochtend wel', () => {
    expect(serviceFactor(3)).toBe(0);
    expect(nextDepartures(4, 2, 3, 'x')[0]).toBeGreaterThanOrEqual(5.5);
  });
  it('na middernacht doorlopend (uren > 24)', () => {
    const t = nextDepartures(6, 23.9, 3, 'x');
    expect(t.every((h) => h >= 23.9)).toBe(true);
  });
  it('per lijn drie tijden in tekst, stabiel per halte', () => {
    const board = [{ ref: '5', perHour: 3, dests: [{ dest: 'Annen', perHour: 3 }] }, { ref: '10', perHour: 6, dests: [{ dest: 'Selwerd', perHour: 6 }] }];
    const txt = departureText(board, 12.25, { seed: 'Plein' });
    expect(txt).toMatch(/Lijn 5 → Annen: \d\d:\d\d, \d\d:\d\d, \d\d:\d\d/);
    expect(txt).toMatch(/Lijn 10 → Selwerd/);
    expect(departureText(board, 12.25, { seed: 'Plein' })).toBe(txt);
  });
  it('dienstregelingkaart toont de vertrektijden op de speltijd', () => {
    const stops = [{ name: 'Plein', board: [{ ref: '5', color: '#000', textColor: '#fff', perHour: 4, dests: [{ dest: 'Annen', perHour: 4 }] }] }];
    const it0 = abriItems(stops, [{ ax: 0, az: 0, face: 0 }], () => 0, () => 12).find((i) => i.kind === 'dienstregeling');
    expect(it0.info().omschrijving).toMatch(/Eerstvolgende vertrekken \(12:00/);
  });
});

describe('echte vertrektijden', () => {
  const board = [{ ref: '5', perHour: 4, dests: [{ dest: 'Annen', perHour: 4 }], times: { wk: [600, 612, 640, 700, 1450], sa: [800] } }];
  it('nextScheduled: eerstvolgende echte tijden', () => {
    nextScheduled([600, 612, 640, 700], 10.1, 3).forEach((h, i) => expect(h).toBeCloseTo([612, 640, 700][i] / 60, 6));
  });
  it('na middernacht: ritten >= 1440 lopen door, en de ochtend na laat', () => {
    expect(nextScheduled([400, 1450], 0.1, 2, [400, 1450])).toHaveLength(1);
    expect(nextScheduled([100, 1300], 23.5, 3)[0]).toBeCloseTo(24 + 100 / 60, 5);
  });
  it('departureText gebruikt echte tijden en noemt de dienstregeling', () => {
    const txt = departureText(board, 10.1);
    expect(txt).toMatch(/doordeweeks/);
    expect(txt).toContain('Lijn 5 → Annen: 10:12, 10:40, 11:40');
  });
  it('dagtype zaterdag', () => {
    expect(departureText(board, 12, { dayType: 'sa' })).toContain('13:20');
  });
  it('terugval op de benadering zonder times', () => {
    const b2 = [{ ref: '5', perHour: 4, dests: [{ dest: 'Annen', perHour: 4 }] }];
    expect(departureText(b2, 12)).toMatch(/benadering/);
  });
});
