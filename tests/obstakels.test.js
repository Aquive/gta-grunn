import { describe, it, expect } from 'vitest';
import { rectCircles, terraceCircles, createBlockerIndex, pushOut } from '../src/lib/obstacles.js';
import { buildWalkAreas, createPedestrians, PED } from '../src/lib/pedestrians.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';
import { createGrid, findCollision } from '../src/lib/collision.js';
import { BEERBIKE, beerbikePolygon, SOCIETIES, doorWidth, drinkHand, drinkPhase, drinkTilt, DRINK_SECONDS, HAND, MOUTH_HAND } from '../src/lib/students.js';
import { SET_SIZE } from '../src/lib/terrace.js';

const DT = 1 / 60;

describe('obstacles: cirkels en wegduwen', () => {
  it('rectCircles dekt de lengte langs de heading', () => {
    const c = rectCircles(10, 20, 0, 2.4, 0.8); // heading 0 = noord (−z)
    expect(c.length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...c.map((k) => k.z)) - Math.min(...c.map((k) => k.z))).toBeCloseTo(2.4 - 0.8, 1);
    expect(c.every((k) => k.x === 10 && k.r === 0.4)).toBe(true);
  });
  it('terraceCircles: set, bistro, scherm, plantenbak, heater', () => {
    const c = terraceCircles({ sets: [{ x: 0, z: 0 }], bistros: [{ x: 10, z: 0, rot: 0 }], heaters: [{ x: 5, z: 5 }] });
    expect(c[0].r).toBeGreaterThanOrEqual(SET_SIZE / 2);
    expect(c.length).toBeGreaterThan(3);
    const xs = c.filter((k) => k.x > 8).map((k) => k.x); // bistro rot 0: lokale x = oost
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.8);
  });
  it('pushOut duwt een punt uit de cirkel en laat vrije punten staan', () => {
    const idx = createBlockerIndex([{ x: 0, z: 0, r: 1 }]);
    const out = pushOut(0.3, 0.1, 0.2, idx, null, null);
    expect(out.hit).toBe(true);
    expect(Math.hypot(out.x, out.z)).toBeGreaterThanOrEqual(1.2);
    expect(pushOut(5, 5, 0.2, idx, null, null).hit).toBe(false);
  });
});

describe('voetgangers lopen om terrassen en paard heen', () => {
  const poly = [[0, 0], [40, 0], [40, 20], [0, 20]];
  const walk = () => buildWalkAreas([], [{ name: 'X', polygon: poly }]);
  const terrace = terraceCircles({ sets: [{ x: 20, z: 10 }, { x: 22, z: 10 }, { x: 18, z: 10 }], bistros: [{ x: 20, z: 13, rot: 0 }] });

  it('geen voetganger staat ooit in een terrasset (rand + looppadstraal)', () => {
    const sim = createPedestrians(walk(), { count: 30, rng: mulberry32(5), center: { x: 20, z: 10 } });
    sim.setBlockers(terrace);
    const idx = createBlockerIndex(terrace);
    let inside = 0, steps = 0;
    for (let i = 0; i < 3000; i++) {
      sim.step(DT, null);
      for (const p of sim.peds) { steps++; if (idx.hit(p.x, p.z, PED.radius - 0.05)) inside++; }
    }
    expect(steps).toBeGreaterThan(0);
    expect(inside).toBe(0);
  });

  it('een dynamisch obstakel (paard) wordt omzeild', () => {
    const horse = [{ x: 20, z: 10, r: 0.6 }];
    const sim = createPedestrians(walk(), { count: 20, rng: mulberry32(9), center: { x: 20, z: 10 } });
    sim.setBlockers([], () => horse);
    let inside = 0;
    for (let i = 0; i < 3000; i++) {
      sim.step(DT, null);
      for (const p of sim.peds) if (Math.hypot(p.x - 20, p.z - 10) < 0.6 + PED.radius - 0.05) inside++;
    }
    expect(inside).toBe(0);
  });
});

describe('verkeer remt voor obstakels in de volgafstand', () => {
  const road = (points) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points });
  function setup(obstacle) {
    const g = buildRoadGraph([road([[0, 0], [400, 0]])]);
    const tr = createTraffic(g, { cars: 1, bikes: 0, rng: mulberry32(3), center: null });
    const a = tr.agents[0];
    tr.step(DT, { x: 200, z: 0, heading: 0, speed: 0 }); // plaatst
    const e = g.edges.findIndex((k) => k.points[0][0] < k.points[k.points.length - 1][0]);
    a.edge = e; a.t = 50; a.target = -1; a.speed = 8; a.lat = 0;
    if (obstacle) tr.setObstacles(() => [obstacle]);
    return { tr, a, g, e };
  }
  it('zonder obstakel rijdt de auto door', () => {
    const { tr, a } = setup(null);
    tr.step(DT, { x: 200, z: 0, heading: 0, speed: 0 });
    const x0 = a.x;
    for (let i = 0; i < 300; i++) tr.step(DT, { x: 200, z: 0, heading: 0, speed: 0 });
    expect(a.x).toBeGreaterThan(x0 + 20);
  });
  it('met een paard op de rijbaan blijft de auto er vóór staan', () => {
    const { tr, a } = setup({ x: 120, z: a0z(), r: 0.5 });
    let maxX = -Infinity;
    for (let i = 0; i < 60 * 12; i++) { tr.step(DT, { x: 200, z: 60, heading: 0, speed: 0 }); maxX = Math.max(maxX, a.x); }
    expect(maxX).toBeLessThan(120 - 0.5);
    expect(a.speed).toBeLessThan(0.5);
  });
  it('een obstakel ver naast de weg (bierfiets op de stoep) remt niet', () => {
    const { tr, a } = setup({ x: 120, z: 8, r: 0.9 });
    for (let i = 0; i < 60 * 10; i++) tr.step(DT, { x: 200, z: 60, heading: 0, speed: 0 });
    expect(a.x).toBeGreaterThan(120);
  });
  function a0z() { return 0; }
});

describe('bierfiets: botsing en gevelpolygoon', () => {
  const edge = { u: [1, 0], n: [0, 1] };
  const poly = beerbikePolygon({ x: 100, z: 50 }, edge);
  it('polygoon = BEERBIKE-maat, uitgelijnd met de gevel', () => {
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(BEERBIKE.len);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(BEERBIKE.wid);
    expect(poly[0]).toEqual(poly[4]);
  });
  it('een auto erop botst; ernaast niet', () => {
    const grid = createGrid([poly], 50);
    expect(findCollision(grid, { x: 100, z: 50, heading: 0 })).not.toBeNull();
    expect(findCollision(grid, { x: 100, z: 60, heading: 0 })).toBeNull();
  });
  it('Dizkartes heeft een dubbele deur', () => {
    const d = SOCIETIES.find((s) => s.id === 'dizkartes');
    expect(d.doubleDoor).toBe(true);
    expect(doorWidth(d)).toBeGreaterThan(1.5);
    expect(doorWidth(SOCIETIES.find((s) => s.id === 'vindicat'))).toBe(1);
  });
});

describe('studenten: drink-animatie', () => {
  it('hand: rust op fase 0 en 1, mond in het midden', () => {
    expect(drinkHand(0)).toEqual(HAND);
    expect(drinkHand(1).y).toBeCloseTo(HAND.y);
    const m = drinkHand(0.5);
    expect(m.y).toBeCloseTo(MOUTH_HAND.y);
    expect(drinkTilt(0.5)).toBeGreaterThan(0.8);
    expect(drinkTilt(0)).toBe(0);
  });
  it('drinkPhase: periodiek slokje alleen met bier en een drinkrol', () => {
    const p = { role: 'drink', beer: true, phase: 0 };
    expect(drinkPhase(p, 0)).toBe(0);
    expect(drinkPhase(p, DRINK_SECONDS / 2)).toBeCloseTo(0.5);
    expect(drinkPhase(p, DRINK_SECONDS + 0.1)).toBeNull();
    expect(drinkPhase({ ...p, beer: false }, 1)).toBeNull();
    expect(drinkPhase({ ...p, role: 'cheer' }, 1)).toBeNull();
  });
});
