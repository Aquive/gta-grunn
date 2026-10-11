import { describe, it, expect } from 'vitest';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createGrid } from '../src/lib/collision.js';
import { createPathFinder, createWanted, wantedIncident, wantedStep, createPolice, WANTED, COP, BUSTED } from '../src/lib/police.js';

const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });
function lattice(span = 500, step = 100) {
  const roads = [], ticks = [];
  for (let v = -span; v <= span; v += step) ticks.push(v);
  for (const v of ticks) { roads.push(road(ticks.map((u) => [u, v]))); roads.push(road(ticks.map((u) => [v, u]))); }
  return buildRoadGraph(roads);
}
const DT = 1 / 60;
const nodeAt = (g, x, z) => g.nodes.findIndex((n) => Math.abs(n.x - x) < 0.5 && Math.abs(n.z - z) < 0.5);

describe('police: kortste pad', () => {
  const g = lattice();
  const pf = createPathFinder(g);

  it('vindt het kortste pad over het rooster (manhattan-lengte)', () => {
    const path = new Int32Array(64);
    const n = pf.findPath(nodeAt(g, -200, -100), nodeAt(g, 100, 200), path);
    expect(n).toBe(6);
    let len = 0, at = nodeAt(g, -200, -100);
    for (let i = 0; i < n; i++) { const e = g.edges[path[i]]; expect(e.from).toBe(at); at = e.to; len += e.length; }
    expect(at).toBe(nodeAt(g, 100, 200));
    expect(len).toBeCloseTo(600, 0);
  });

  it('kiest de korte weg boven de lange en respecteert eenrichting', () => {
    // A→B direct 100 m maar eenrichting B→A; omweg via C (2 × 100 m)
    const gg = buildRoadGraph([road([[100, 0], [0, 0]], { oneway: true }), road([[0, 0], [50, 86.6], [100, 0]])]);
    const p2 = createPathFinder(gg), path = [];
    const n = p2.findPath(nodeAt(gg, 0, 0), nodeAt(gg, 100, 0), path);
    expect(n).toBe(1);
    expect(gg.edges[path[0]].oneway).toBe(false);
    const back = p2.findPath(nodeAt(gg, 100, 0), nodeAt(gg, 0, 0), path);
    expect(back).toBe(1);
    expect(gg.edges[path[0]].oneway).toBe(true);
  });

  it('geen pad → -1; herhaalde zoekopdrachten geven hetzelfde (hergebruikte buffers)', () => {
    const gg = buildRoadGraph([road([[0, 0], [100, 0]]), road([[500, 0], [600, 0]])]);
    const p2 = createPathFinder(gg);
    expect(p2.findPath(nodeAt(gg, 0, 0), nodeAt(gg, 600, 0), [])).toBe(-1);
    const a = [], b = [];
    pf.findPath(nodeAt(g, -500, -500), nodeAt(g, 500, 500), a);
    pf.findPath(nodeAt(g, 0, 0), nodeAt(g, 100, 0), []);
    pf.findPath(nodeAt(g, -500, -500), nodeAt(g, 500, 500), b);
    expect(b).toEqual(a);
  });

  it('dichtstbijzijnde kant', () => {
    const r = pf.nearestEdge(250, 3);
    expect(r.d).toBeLessThan(5);
    expect(g.edges[r.edge].points.some(([, z]) => Math.abs(z) < 3)).toBe(true);
  });
});

describe('police: wanted-sterren', () => {
  it('3 botsingen binnen 60 s = 1 ster, max 3', () => {
    const w = createWanted();
    wantedIncident(w); wantedStep(w, 30); wantedIncident(w);
    expect(w.stars).toBe(0);
    wantedStep(w, 29); wantedIncident(w);
    expect(w.stars).toBe(1);
    wantedIncident(w, 9);
    expect(w.stars).toBe(WANTED.max);
  });

  it('botsingen verder dan 60 s uit elkaar tellen niet op', () => {
    const w = createWanted();
    wantedIncident(w); wantedStep(w, 35); wantedIncident(w); wantedStep(w, 35); wantedIncident(w);
    expect(w.stars).toBe(0);
  });

  it('sterren zakken na 40 s zonder incident, één per 40 s', () => {
    const w = createWanted();
    wantedIncident(w, 6);
    expect(w.stars).toBe(2);
    for (let t = 0; t < 39.9; t += 0.1) wantedStep(w, 0.1);
    expect(w.stars).toBe(2);
    wantedStep(w, 0.2);
    expect(w.stars).toBe(1);
    wantedStep(w, 20); wantedIncident(w); wantedStep(w, 39);
    expect(w.stars).toBe(1); // incident zette de klok terug
    wantedStep(w, 1.1);
    expect(w.stars).toBe(0);
  });
});

describe('police: achtervolging', () => {
  const g = lattice();

  it('spawnt ~150 m achter de speler, één auto per ster', () => {
    const pol = createPolice(g, { stars: 2 });
    const player = { x: 0, z: 0, heading: 0, speed: 10 }; // rijdt naar -z
    pol.step(DT, player);
    const act = pol.cops.filter((c) => c.active);
    expect(act).toHaveLength(2);
    for (const c of act) { expect(c.z).toBeGreaterThan(100); expect(Math.hypot(c.x, c.z)).toBeLessThan(200); }
  });

  it('rijdt over de graaf naar de speler toe', () => {
    const pol = createPolice(g, { stars: 1 });
    const player = { x: 210, z: -300, heading: Math.PI / 2, speed: 0 };
    pol.step(DT, player);
    const c = pol.cops[0];
    const d0 = Math.hypot(c.x - player.x, c.z - player.z);
    expect(g.edges[c.edge].points.at(-1)[0]).toBeGreaterThan(g.edges[c.edge].points[0][0]); // rijstrook richting speler
    for (let i = 0; i < 60 * 8; i++) pol.step(DT, player);
    expect(Math.hypot(c.x - player.x, c.z - player.z)).toBeLessThan(d0 - 100);
  });

  it('gepakt na 5 s stilstaan binnen 6 m, daarna geen sterren meer', () => {
    const pol = createPolice(g, { stars: 1 });
    const player = { x: 0, z: 0, heading: 0, speed: 0 };
    pol.step(DT, player);
    const c = pol.cops[0];
    let busted = 0, t = 0;
    for (; t < 40 && !busted; t += DT) {
      if (t > 4.9 && t < 4.95) expect(busted).toBe(0);
      if (c.active) { c.x = 0; c.z = 5; c.speed = 0; c.stun = 10; c.direct = true; }
      busted = pol.step(DT, player);
    }
    expect(busted).toBe(BUSTED);
    expect(pol.stars).toBe(0);
    expect(pol.cops.every((x) => !x.active)).toBe(true);
  });

  it('gepakt na 3 tikken van een politieauto', () => {
    const pol = createPolice(g, { stars: 1 });
    const player = { x: 0, z: 0, heading: 0, speed: 8 };
    pol.step(DT, player);
    const c = pol.cops[0];
    let busted = 0;
    for (let i = 0; i < 3 && !busted; i++) {
      c.x = 0; c.z = 3; c.heading = 0; c.direct = true; c.stun = 0;
      busted = pol.step(DT, player);
      for (let k = 0; k < Math.ceil(COP.hitCooldown / DT) + 1 && !busted && i < 2; k++) { c.x = 50; c.z = 50; busted = pol.step(DT, player); }
    }
    expect(busted).toBe(BUSTED);
  });

  it('directe modus: ver van de speler en naast de rijbaan terug naar de graaf', () => {
    const pol = createPolice(g, { stars: 1 });
    const player = { x: 30, z: 20, heading: 0, speed: 0 };
    pol.step(DT, player);
    const c = pol.cops[0];
    c.x = 30; c.z = 50 + 20; c.speed = 5; c.heading = Math.PI; c.direct = true; c.stun = 0; c.block = 0; c.losT = 0; // 50 m van de speler, 20 m naast de weg z=100
    for (let i = 0; i < 20; i++) pol.step(DT, player);
    expect(c.direct).toBe(false);
  });

  // Speler 7 m ten zuiden van de weg z=0, met een muur (z 2,6–4) tussen weg en speler.
  const wall = [[0, 2.6], [100, 2.6], [100, 4], [0, 4], [0, 2.6]];
  const chase = (grid, walled) => {
    const pol = createPolice(g, { stars: 1, spawnBehind: 60, grid });
    const player = { x: 50, z: 7, heading: Math.PI / 2, speed: 0 };
    let busted = 0, minD = Infinity;
    for (let i = 0; i < 60 * 30 && !busted; i++) {
      busted = pol.step(DT, player);
      const c = pol.cops[0];
      if (c.active) minD = Math.min(minD, Math.hypot(c.x - player.x, c.z - player.z));
      if (c.active && walled) {
        expect(c.z < 2.6 - 0.5 || c.z > 4 + 0.5 || c.x < -1 || c.x > 101).toBe(true); // nooit in de muur
      }
    }
    return { busted, minD };
  };

  it('geen "gepakt" door een gebouw heen; politie rijdt niet door de muur', () => {
    const { busted, minD } = chase(createGrid([wall], 50), true);
    expect(busted).toBe(0);
    expect(minD).toBeLessThan(COP.stillRadius + 2); // hij kwam wel dichtbij (langs de weg)
  });

  it('zonder muur wel gepakt (controle)', () => {
    const { busted } = chase(createGrid([], 50), false);
    expect(busted).toBe(BUSTED);
  });
});
