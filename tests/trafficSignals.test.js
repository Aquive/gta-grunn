import { describe, expect, it } from 'vitest';
import { approachesFromRight, mustStopForSignal, trafficSignalState, turnIndicator } from '../src/lib/trafficSignals.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';

const road = (points) => ({ id: 1, kind: 'residential', group: 'road', width: 6, points });

describe('verkeerslichten en richtingaanwijzers', () => {
  it('wisselt tegengesteld voor noord-zuid en oost-west', () => {
    expect(trafficSignalState(1, Math.PI / 2)).toBe('green');
    expect(trafficSignalState(1, 0)).toBe('red');
    expect(mustStopForSignal(10, Math.PI / 2)).toBe(true); // oranje
  });

  it('geeft alleen vlak voor een duidelijke afslag richting aan', () => {
    expect(turnIndicator(0, Math.PI / 2, 10)).toBe(1);
    expect(turnIndicator(0, -Math.PI / 2, 10)).toBe(-1);
    expect(turnIndicator(0, 0.1, 10)).toBe(0);
    expect(turnIndicator(0, Math.PI / 2, 30)).toBe(0);
  });

  it('herkent verkeer dat vanaf rechts hetzelfde kruispunt nadert', () => {
    expect(approachesFromRight(0, 0, 0, 5, 0)).toBe(true);
    expect(approachesFromRight(0, 0, 0, -5, 0)).toBe(false);
  });

  it('laat een auto afremmen voor een rood OSM-verkeerslicht', () => {
    const graph = buildRoadGraph([road([[0, 50], [0, 0]]), road([[0, 0], [50, 0]])]);
    const traffic = createTraffic(graph, { cars: 1, bikes: 0, signals: [{ x: 0, z: 0 }], rng: mulberry32(3) });
    const car = traffic.agents[0];
    const edge = graph.edges.findIndex((e) => e.points[0][1] > e.points.at(-1)[1]);
    car.edge = edge;
    car.target = graph.out[graph.edges[edge].to][0];
    car.t = graph.edges[edge].length - 8;
    car.heading = 0;
    car.speed = 8;
    traffic.step(1 / 60, null);
    expect(car.braking).toBe(true);
    expect(car.speed).toBeLessThan(8);
  });
});
