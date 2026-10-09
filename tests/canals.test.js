import { describe, it, expect } from 'vitest';
import { segmentCrossesWater, findBridges, quayEdges, quayPieces, onBridge } from '../src/lib/bridges.js';
import { pointInPolygon } from '../src/lib/polygon.js';

const pond = { id: 1, polygon: [[0, 0], [20, 0], [20, 10], [0, 10], [0, 0]] };
const pondCw = { id: 2, polygon: [[0, 0], [0, 10], [20, 10], [20, 0], [0, 0]] };
const canal = { id: 3, line: [[0, 0], [100, 0]], width: 10 };

describe('segmentCrossesWater', () => {
  it('segment dat een polygoonrand snijdt', () => {
    expect(segmentCrossesWater([10, -5], [10, 5], pond)).toBe(true);
    expect(segmentCrossesWater([-5, -5], [-5, 15], pond)).toBe(false);
  });
  it('segment dat de hartlijn van een waterlijn kruist', () => {
    expect(segmentCrossesWater([50, -20], [50, 20], canal)).toBe(true);
    expect(segmentCrossesWater([50, 8], [60, 8], canal)).toBe(false);
  });
  it('brugnaam telt ook binnen width/2 + 2 van de lijn', () => {
    expect(segmentCrossesWater([50, 6], [60, 6], canal, 'Poelebrug')).toBe(true);
    expect(segmentCrossesWater([50, 8], [60, 8], canal, 'Poelebrug')).toBe(false);
  });
});

describe('findBridges', () => {
  it('geeft positie, rotatie, lengte en breedte', () => {
    const city = { water: [canal], roads: [{ id: 1, group: 'road', width: 6, name: 'X', points: [[50, -30], [50, 30]] }] };
    const [b] = findBridges(city);
    expect(b.x).toBeCloseTo(50, 0);
    expect(b.z).toBeCloseTo(0, 0);
    expect(b.rot).toBeCloseTo(Math.PI / 2, 2);
    expect(b.length).toBeCloseTo(14, 0); // 10 m water + 2 × 2 m
    expect(b.width).toBe(6);
  });
  it('weg langs het water geeft geen brug', () => {
    const city = { water: [canal], roads: [{ id: 1, group: 'road', width: 6, name: 'Y', points: [[0, 9], [100, 9]] }] };
    expect(findBridges(city)).toHaveLength(0);
  });
});

describe('quayEdges', () => {
  it.each([['ccw', pond], ['cw', pondCw]])('normaal wijst het land in (%s)', (_, w) => {
    const edges = quayEdges(w);
    expect(edges).toHaveLength(4);
    for (const e of edges) {
      const mid = [(e.a[0] + e.b[0]) / 2 + e.nx * 0.2, (e.a[1] + e.b[1]) / 2 + e.nz * 0.2];
      expect(pointInPolygon(mid, w.polygon)).toBe(false);
      expect(Math.hypot(e.nx, e.nz)).toBeCloseTo(1);
    }
  });
  it('waterlijn krijgt kades op ±width/2', () => {
    const edges = quayEdges(canal);
    expect(edges).toHaveLength(2);
    expect(edges.map((e) => e.a[1]).sort((p, q) => p - q)).toEqual([-5, 5]);
    for (const e of edges) expect(Math.sign(e.nz)).toBe(Math.sign(e.a[1]));
  });
});

describe('quayPieces', () => {
  const br = { x: 50, z: 5, rot: Math.PI / 2, length: 14, width: 6 };
  it('laat kade onder de brug weg', () => {
    const edge = quayEdges(canal).find((e) => e.a[1] === 5);
    const pieces = quayPieces(edge, [br]);
    expect(pieces.length).toBeGreaterThan(1);
    for (const p of pieces) expect(onBridge([(p.a[0] + p.b[0]) / 2, 5], br)).toBe(false);
  });
  it('zonder bruggen blijft de kade heel', () => {
    const edge = quayEdges(canal)[0];
    expect(quayPieces(edge, [])).toEqual([edge]);
  });
});

describe('benoemde bruggen', () => {
  const city = { water: [canal], roads: [] };
  it('knoop zonder weg krijgt een brug dwars op de waterlijn met dek', () => {
    const [b] = findBridges(city, [{ name: 'Herebrug', x: 40, z: 1 }]);
    expect(b.name).toBe('Herebrug');
    expect(b.deck).toBe(true);
    expect(Math.abs(Math.sin(b.rot))).toBeCloseTo(1, 2);
    expect(b.length).toBe(14);
  });
  it('knoop ver van water levert niets op', () => {
    expect(findBridges(city, [{ name: 'Herebrug', x: 40, z: 50 }])).toHaveLength(0);
  });
});

import { boatSpots, buildCanals } from '../src/canals.js';

describe('bootjes', () => {
  const lake = { id: 9, polygon: [[0, 0], [200, 0], [200, 100], [0, 100], [0, 0]] };
  const city = { water: [lake], roads: [] };
  it('deterministisch, in het water en ≥ 3 m van de rand', () => {
    const a = boatSpots(city, [], 8), b = boatSpots(city, [], 8);
    expect(a).toEqual(b);
    expect(a.length).toBe(8);
    for (const s of a) {
      expect(pointInPolygon([s.x, s.z], lake.polygon)).toBe(true);
      expect(Math.min(s.x, 200 - s.x, s.z, 100 - s.z)).toBeGreaterThanOrEqual(3);
    }
  });
  it('buildCanals geeft ≤ 6 meshes en botsingspolygonen', () => {
    globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) }; // canvas-stub
    const { group, collisionPolygons } = buildCanals({ ...city, bridges: [] });
    expect(group.children.length).toBeLessThanOrEqual(6);
    expect(collisionPolygons.length).toBe(4);
  });
});
