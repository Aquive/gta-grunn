import { describe, it, expect, vi, afterEach } from 'vitest';
import { boatSpots, buildCanals } from '../src/canals.js';
import { createGrid, findCollision } from '../src/lib/collision.js';
import { createCar, stepCar } from '../src/lib/car.js';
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
  it('een smalle pijler tussen twee brugdelen krijgt geen kade dwars over het pad', () => {
    // twee stukken langs de z-as met een pijler van 1,45 m ertussen (H.N. Werkmanbrug); kaderand 0,6 m voorbij het eerste
    const a = { x: 0, z: 0, rot: Math.PI / 2, length: 9, width: 2 }, b = { x: 0, z: 12.7, rot: Math.PI / 2, length: 13.5, width: 2 };
    const pier = { a: [-1.5, 5.1], b: [1.5, 5.1], nx: 0, nz: -1 };
    expect(quayPieces(pier, [a, b])).toEqual([]);
    expect(quayPieces(pier, [a])).toHaveLength(2); // gewoon brugeinde (hoek naast de brug): hek blijft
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


afterEach(() => vi.unstubAllGlobals());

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
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) }); // canvas-stub
    const { group, collisionPolygons } = buildCanals({ ...city, bridges: [] });
    expect(group.children.length).toBeLessThanOrEqual(6);
    expect(collisionPolygons.length).toBe(4);
  });
});

describe('botsing met kades en brug', () => {
  const lake = { id: 5, polygon: [[-30, -10], [30, -10], [30, 10], [-30, 10], [-30, -10]] };
  const road = { id: 1, group: 'road', width: 6, name: 'Brugweg', points: [[0, -40], [0, 40]] };
  const city = { water: [lake], roads: [road] };
  const drive = (x, z, heading, steps = 400) => {
    const car = createCar({ x, z, heading });
    let hit = null;
    for (let i = 0; i < steps && !hit; i++) {
      stepCar(car, { throttle: 1, steer: 0, handbrake: false }, 1 / 60);
      hit = findCollision(grid, car);
    }
    return { hit, car };
  };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
  const bridges = findBridges(city);
  const { collisionPolygons } = buildCanals({ ...city, bridges });
  vi.unstubAllGlobals();
  const grid = createGrid(collisionPolygons, 50);

  it('vindt de brug', () => expect(bridges).toHaveLength(1));
  it('rijden over de brug (heading 0 = noord, -z) is botsingsvrij', () => {
    const { hit, car } = drive(0, 30, 0, 300);
    expect(hit).toBeNull();
    expect(car.z).toBeLessThan(-10); // aan de overkant
  });
  it('het water in rijden elders botst op een kade', () => {
    expect(drive(15, 30, 0, 300).hit).not.toBeNull();
  });
});

describe('dubbele kadedetails bij overlappende wateren', () => {
  const mk = (id, dz) => ({ id, polygon: [[-60, -10 + dz], [60, -10 + dz], [60, 10 + dz], [-60, 10 + dz], [-60, -10 + dz]] });
  const run = (water) => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
    const { stats } = buildCanals({ water, roads: [], bridges: [], green: [], buildings: [], plazas: [] });
    vi.unstubAllGlobals();
    return stats;
  };
  it('twee identieke wateren geven even veel bolders, ringen en trappen als één', () => {
    const one = run([mk(1, 0)]), two = run([mk(1, 0), { ...mk(2, 0), polygon: mk(2, 0).polygon.slice(1, -1).concat([mk(2, 0).polygon[1]]) }]);
    expect(two.bollards).toBe(one.bollards);
    expect(two.rings).toBe(one.rings);
    expect(two.stairs).toBe(one.stairs);
  });
});
