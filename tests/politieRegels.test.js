import { describe, it, expect } from 'vitest';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createPathFinder, createPolice, normalRules, urgentRules, copTurnOk, COP } from '../src/lib/police.js';
import { createPedZoneIndex, inPedZone, createPedZoneWatch, isPedZoneRoad, PED_ZONE } from '../src/lib/pedZone.js';

const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });
const nodeAt = (g, x, z) => g.nodes.findIndex((n) => Math.abs(n.x - x) < 0.5 && Math.abs(n.z - z) < 0.5);
const edgeBetween = (g, a, b) => g.edges.findIndex((e) => e.from === a && e.to === b);

// A(0,0) - B(100,0) kort, eenrichting B->A; omweg A - C(50,86) - B (2 x 100 m)
function oneWayGraph() {
  return buildRoadGraph([road([[100, 0], [0, 0]], { oneway: true }), road([[0, 0], [50, 86.6], [100, 0]])], { reverseOneway: true });
}

describe('politie: gewone regels vs sirene', () => {
  it('zonder sirene de omweg, met sirene tegen de eenrichting in', () => {
    const g = oneWayGraph();
    const A = nodeAt(g, 0, 0), B = nodeAt(g, 100, 0);
    const path = [];
    const normal = createPathFinder(g, normalRules, { turnOk: null });
    // van B naar A (tegen de eenrichting A->B? de weg gaat B->A: B naar A is mee), dus test A -> B
    const eA = g.edges.findIndex((e) => e.to === A && e.kind === 'road');
    const nN = normal.findRoute(eA, B, path);
    expect(nN).toBe(1); // de omweg (eigen, langere kant), niet de tegenkant
    expect(g.edges[path[0]].contra).toBeFalsy();
    expect(g.edges[path[0]].length).toBeGreaterThan(150);
    const urgent = createPathFinder(g, urgentRules);
    const nU = urgent.findRoute(eA, B, path);
    expect(nU).toBe(1);
    expect(g.edges[path[0]].contra).toBe(true);
  });

  it('normalRules: geen fietspad, geen contra, geen paaltje; urgentRules: wel paaltje/bussluis, geen fietspad of afgesloten weg', () => {
    const g = buildRoadGraph([
      road([[0, 0], [50, 0], [100, 0]], { bars: [[50, 0, 'none']] }),
      road([[0, 50], [100, 50]], { access: 'none' }),
      road([[0, 90], [100, 90]], { group: 'cycleway', kind: 'cycleway', access: 'none' }),
      road([[0, 130], [100, 130]], { oneway: true }),
    ], { reverseOneway: true });
    const at = (z, dir) => g.edges.find((e) => Math.abs(e.points[0][1] - z) < 2 && (dir > 0 ? e.dir > 0 : e.dir < 0));
    const bar = at(0, 1), closed = at(50, 1), cyc = at(90, 1), ow = at(130, -1);
    expect(bar.barred).toBe(true);
    expect(normalRules(bar)).toBe(false); expect(urgentRules(bar)).toBe(true);
    expect(normalRules(closed)).toBe(false); expect(urgentRules(closed)).toBe(false);
    expect(normalRules(cyc)).toBe(false); expect(urgentRules(cyc)).toBe(false);
    expect(ow.contra).toBe(true);
    expect(normalRules(ow)).toBe(false); expect(urgentRules(ow)).toBe(true);
  });

  it('afslagverbod: zonder sirene een omweg, met sirene niet', () => {
    // T-kruispunt bij (100,0): van west (0,0) rechtsaf naar zuid is verboden; omweg via blok eromheen
    const roads = [road([[0, 0], [100, 0]]), road([[100, 0], [200, 0]]), road([[100, 0], [100, 100]]),
      road([[0, 0], [0, 100], [100, 100]])];
    const probe = buildRoadGraph(roads);
    const O = nodeAt(probe, 0, 0), J = nodeAt(probe, 100, 0), S = nodeAt(probe, 100, 100);
    const from = probe.edges.findIndex((e) => e.from === O && e.to === J), to = probe.edges.findIndex((e) => e.from === J && e.to === S);
    const turns = [{ from: probe.nodes[O], via: probe.nodes[J], to: probe.nodes[S], type: 'no' }];
    expect(from).toBeGreaterThanOrEqual(0); expect(to).toBeGreaterThanOrEqual(0);
    const g = buildRoadGraph(roads);
    g.turns = { ban: new Map([[from, new Map([[to, 1]])]]), triple: new Map() }; // car-bit
    expect(copTurnOk(g)(from, to)).toBe(false);
    const normal = createPathFinder(g, normalRules, { turnOk: copTurnOk(g) });
    const urgent = createPathFinder(g, urgentRules);
    const p = [];
    const O2 = nodeAt(g, 0, 0), S2 = nodeAt(g, 100, 100);
    const eIn = g.edges.findIndex((e) => e.to === O2); // kant naar O toe is er niet (O is eind); gebruik kant O->J
    expect(normal.findRoute(from, S2, p)).toBeGreaterThan(1); // niet via 'to'
    expect(urgent.findRoute(from, S2, p)).toBe(1);
    expect(eIn).toBeDefined(); expect(turns.length).toBe(1);
  });

  it('createPolice: 1 ster gewone regels, 2 sterren sirene', () => {
    const g = oneWayGraph();
    expect(createPolice(g, { stars: 1 }).urgent).toBe(false);
    expect(createPolice(g, { stars: COP.urgentStars }).urgent).toBe(true);
    expect(createPolice(g, { stars: 0 }).urgent).toBe(false);
  });

  it('politie rijdt niet in een voetgangersgebied tenzij de speler daar is (dan stapvoets)', () => {
    const g = buildRoadGraph([road([[-100, 0], [100, 0]])]);
    const zone = (x, z) => x > 20 && x < 60 && z < -6 && z > -30;
    const run = (player) => {
      const pol = createPolice(g, { stars: 1, zone, spawnBehind: 40 });
      let inside = 0, maxSpeed = 0;
      for (let i = 0; i < 60 * 30; i++) {
        pol.step(1 / 60, { ...player, heading: 0, speed: 0 });
        for (const c of pol.cops) if (c.active && zone(c.x, c.z)) { inside++; maxSpeed = Math.max(maxSpeed, c.speed); }
      }
      return { inside, maxSpeed };
    };
    // speler vlak achter de zone (z=-35, buiten): de rechte lijn loopt erdoor, maar de politie blijft eruit
    expect(run({ x: 40, z: -35 }).inside).toBe(0);
    // speler in de zone: hij mag erin, maar langzaam
    const r = run({ x: 40, z: -15 });
    expect(r.inside).toBeGreaterThan(0);
    expect(r.maxSpeed).toBeLessThanOrEqual(COP.zoneSpeed + 0.01);
  });
});

describe('voetgangersstraat-detectie', () => {
  const roads = [
    { id: 1, group: 'pedestrian', kind: 'pedestrian', width: 8, points: [[0, 0], [100, 0]] },
    { id: 2, group: 'pedestrian', kind: 'footway', width: 2, points: [[0, 50], [100, 50]] },
    { id: 3, group: 'road', kind: 'living_street', width: 6, access: 'all', points: [[0, 100], [100, 100]] },
    { id: 4, group: 'road', kind: 'residential', width: 6, access: 'none', points: [[0, 150], [100, 150]] },
    { id: 5, group: 'road', kind: 'service', width: 4, access: 'none', points: [[0, 200], [100, 200]] },
    { id: 6, group: 'road', kind: 'residential', width: 6, access: 'all', points: [[0, 250], [100, 250]] },
  ];
  const cells = createPedZoneIndex(roads);
  it('herkent wandelstraat, woonerf en autovrije weg; geen trottoir, service of gewone straat', () => {
    expect(inPedZone(cells, 50, 0)).toBe(true);
    expect(inPedZone(cells, 50, 3)).toBe(true);
    expect(inPedZone(cells, 50, 8)).toBe(false);
    expect(inPedZone(cells, 50, 50)).toBe(false);
    expect(inPedZone(cells, 50, 100)).toBe(true);
    expect(inPedZone(cells, 50, 150)).toBe(true);
    expect(inPedZone(cells, 50, 200)).toBe(false);
    expect(inPedZone(cells, 50, 250)).toBe(false);
    expect(roads.map(isPedZoneRoad)).toEqual([true, false, true, true, false, false]);
  });
  it('melding na sustain s sneller dan stapvoets, dan elke cooldown; niet stapvoets of buiten', () => {
    const w = createPedZoneWatch(roads);
    const car = { x: 50, z: 0, speed: 8 };
    let hits = [];
    for (let t = 0; t < 12; t += 0.1) if (w.step(0.1, car)) hits.push(Math.round(t * 10) / 10);
    expect(hits[0]).toBeGreaterThanOrEqual(PED_ZONE.sustain - 0.1);
    expect(hits[0]).toBeLessThanOrEqual(PED_ZONE.sustain + 0.2);
    expect(hits.length).toBe(4);
    expect(hits[1] - hits[0]).toBeCloseTo(PED_ZONE.cooldown, 0);
    const slow = createPedZoneWatch(roads);
    for (let t = 0; t < 10; t += 0.1) expect(slow.step(0.1, { x: 50, z: 0, speed: 1 })).toBe(false);
    const out = createPedZoneWatch(roads);
    for (let t = 0; t < 10; t += 0.1) expect(out.step(0.1, { x: 50, z: 250, speed: 9 })).toBe(false);
  });
});
