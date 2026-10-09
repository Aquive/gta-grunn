import { describe, it, expect } from 'vitest';
import { createCar, stepCar } from '../src/lib/car.js';
import { createGrid, resolveCollisions } from '../src/lib/collision.js';
import {
  HORSE, GAITS, HOOGKERK_TARGET, makePath, pointAt, projectOnPath, pickKerkstraat, nearestRoadPath, parseHorseParam,
  createHorseSim, legAngles, horsePose, footfalls, hoofGain, horseRing,
} from '../src/lib/horse.js';

const road = (name, points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 8, name, points, ...extra });
const DT = 1 / 60;
const run = (sim, seconds, actor = null) => { for (let i = 0; i < Math.round(seconds / DT); i++) sim.step(DT, actor); };

describe('horse: pad', () => {
  it('pointAt loopt over de polylijn met tangent', () => {
    const p = makePath([[0, 0], [10, 0], [10, 10]]);
    expect(p.length).toBeCloseTo(20);
    const a = pointAt(p, 5);
    expect(a.x).toBeCloseTo(5); expect(a.z).toBeCloseTo(0); expect(a.fx).toBeCloseTo(1);
    const b = pointAt(p, 15);
    expect(b.x).toBeCloseTo(10); expect(b.z).toBeCloseTo(5); expect(b.fz).toBeCloseTo(1);
    expect(pointAt(p, 99).z).toBeCloseTo(10); // geklemd
    expect(projectOnPath(p, 4, 3)).toBeCloseTo(4);
  });

  it('kiest de Kerkstraat het dichtst bij Hoogkerk, niet Akerkstraat of een Kerkstraat ver weg', () => {
    const roads = [
      road('Akerkstraat', [[-4400, 700], [-4380, 700]]),
      road('Kerkstraat', [[500, 0], [600, 0]]), // ergens anders (bijv. stad)
      road('Kerkstraat', [[-4450, 720], [-4400, 715]], { width: 7 }),
      road('Kerkstraat', [[-4400, 715], [-4350, 705]]), // vervolg: wordt aangeplakt
      road('Hoofdweg', [[-4450, 700], [-4300, 700]]),
    ];
    const r = pickKerkstraat(roads, HOOGKERK_TARGET);
    expect(r).not.toBeNull();
    expect(r.points.length).toBe(3);
    expect(r.points[0]).toEqual([-4450, 720]);
    expect(r.points[2]).toEqual([-4350, 705]);
    expect(r.width).toBe(7);
  });

  it('plakt ook omgekeerd getekende stukken aan', () => {
    const roads = [road('Kerkstraat', [[-4430, 712], [-4400, 712]]), road('Kerkstraat', [[-4370, 712], [-4400, 712]])];
    const r = pickKerkstraat(roads, HOOGKERK_TARGET);
    expect(r.points).toEqual([[-4430, 712], [-4400, 712], [-4370, 712]]);
  });

  it('geen Kerkstraat in Hoogkerk (huidige fase1-data) → null', () => {
    expect(pickKerkstraat([road('Kerkstraat', [[500, 0], [600, 0]]), road('Akerkstraat', [[0, 0], [10, 0]])], HOOGKERK_TARGET)).toBeNull();
    expect(HOOGKERK_TARGET.x).toBeLessThan(-4000);
    expect(HOOGKERK_TARGET.z).toBeGreaterThan(600);
  });

  it('nearestRoadPath vindt de dichtstbijzijnde weg (debug)', () => {
    const roads = [road('A', [[0, 0], [100, 0]]), road('B', [[0, 50], [100, 50]]), road(null, [[0, 40], [10, 40]], { group: 'path' })];
    expect(nearestRoadPath(roads, 30, 44).points[0]).toEqual([0, 50]);
  });

  it('parseHorseParam: uit, spawn en x,z', () => {
    const spawn = { x: 22, z: -15 };
    expect(parseHorseParam('', spawn)).toBeNull();
    expect(parseHorseParam('?horse=1', spawn)).toMatchObject({ x: 22, z: -15, still: null });
    expect(parseHorseParam('?horse=-5.5,12', spawn)).toMatchObject({ x: -5.5, z: 12 });
    expect(parseHorseParam('?horse=3,4&horsestill=0.25&horseh=1.5', spawn)).toMatchObject({ x: 3, z: 4, still: 0.25, heading: 1.5 });
    expect(parseHorseParam('?horse=abc', spawn)).toBeNull();
  });
});

describe('horse: heen-en-weer', () => {
  const route = { points: [[0, 0], [60, 0]], width: 8 };

  it('loopt rustig (~1,5 m/s) aan de rechter straatkant', () => {
    const sim = createHorseSim(route, { start: { x: 10, z: 0 }, seed: 3 });
    run(sim, 2);
    const s = sim.state;
    expect(s.mode).toBe('walk');
    expect(s.x).toBeGreaterThan(10 + 2 * HORSE.walkSpeed * 0.9);
    // rijrichting +x (heading π/2): rechts = +z; zijkant = breedte/2 − marge
    expect(s.z).toBeCloseTo(8 / 2 - HORSE.edgeMargin, 1);
    expect(s.heading).toBeCloseTo(Math.PI / 2, 1);
  });

  it('keert aan het eind en loopt terug aan de andere kant, blijft binnen het pad', () => {
    const sim = createHorseSim(route, { start: { x: 40, z: 0 }, seed: 5 });
    let minX = Infinity, maxX = -Infinity, turned = false;
    for (let i = 0; i < 60 * 70; i++) {
      sim.step(DT);
      minX = Math.min(minX, sim.state.x); maxX = Math.max(maxX, sim.state.x);
      if (sim.state.dir < 0 && sim.state.mode === 'walk') turned = true;
    }
    expect(turned).toBe(true);
    expect(maxX).toBeLessThanOrEqual(60);
    expect(minX).toBeGreaterThanOrEqual(0);
    // terug: rechts van rijrichting −x is −z
    const sim2 = createHorseSim(route, { start: { x: 50, z: 0 }, seed: 5 });
    for (let i = 0; i < 60 * 60 && !(sim2.state.dir < 0 && sim2.state.mode === 'walk' && sim2.state.x < 45); i++) sim2.step(DT);
    expect(sim2.state.z).toBeLessThan(-2);
    expect(Math.abs(Math.abs(sim2.state.heading) - Math.PI / 2)).toBeLessThan(0.2);
  });

  it('staat soms even stil en loopt daarna weer verder (deterministisch)', () => {
    const a = createHorseSim({ points: [[0, 0], [400, 0]], width: 8 }, { start: { x: 5, z: 0 }, seed: 9 });
    const b = createHorseSim({ points: [[0, 0], [400, 0]], width: 8 }, { start: { x: 5, z: 0 }, seed: 9 });
    let stood = 0, walkedAfter = false;
    for (let i = 0; i < 60 * 120; i++) {
      a.step(DT); b.step(DT);
      if (a.state.mode === 'stand') stood++;
      else if (stood > 0 && a.state.mode === 'walk') walkedAfter = true;
    }
    expect(stood * DT).toBeGreaterThan(2.5);
    expect(walkedAfter).toBe(true);
    expect(a.state.x).toBe(b.state.x);
  });

  it('te kort pad: blijft staan', () => {
    const sim = createHorseSim({ points: [[0, 0], [4, 0]], width: 6 }, {});
    run(sim, 3);
    expect(sim.state.mode).toBe('stand');
  });

  it('schrikt bij een duw (botsing): korte draf, dan stilstaan, en keert terug naar de lijn', () => {
    const sim = createHorseSim({ points: [[0, 0], [300, 0]], width: 8 }, { start: { x: 50, z: 0 }, seed: 2 });
    run(sim, 0.5);
    const ring = horseRing(sim.state);
    // resolveCollisions duwt de agent: a.x += dx; a.ox += dx
    ring.agent.z += 0.4; ring.agent.oz += 0.4;
    sim.step(DT);
    expect(sim.state.mode).toBe('trot');
    expect(sim.state.gait).toBe('trot');
    const x0 = sim.state.x;
    run(sim, 1);
    expect(sim.state.x - x0).toBeGreaterThan(HORSE.walkSpeed * 1.3); // sneller dan stap
    run(sim, 1);
    expect(sim.state.mode).toBe('stand');
    run(sim, 6);
    expect(Math.hypot(sim.state.ox, sim.state.oz)).toBeLessThan(0.01);
  });

  it('schrikt van een snel passerende auto vlakbij', () => {
    const sim = createHorseSim({ points: [[0, 0], [300, 0]], width: 8 }, { start: { x: 50, z: 0 }, seed: 2 });
    sim.step(DT, { x: 300, z: 300, speed: 15 });
    expect(sim.state.mode).toBe('walk');
    sim.step(DT, { x: sim.state.x + 1, z: sim.state.z - 2, speed: 12 });
    expect(sim.state.mode).toBe('trot');
  });

  it('stilstaand debugpaard (horsestill) blijft op zijn plek', () => {
    const sim = createHorseSim(null, { start: { x: 7, z: 8 }, still: 0.3, heading: 1 });
    run(sim, 1);
    expect(sim.state.x).toBe(7); expect(sim.state.z).toBe(8);
    expect(sim.state.phase).toBe(0.3);
    expect(sim.state.move).toBe(1);
  });
});

describe('horse: animatie', () => {
  it('stap: viertakt, elke hoef 1× per cyclus neer', () => {
    expect(footfalls(0, 1, 'walk')).toBe(4);
    expect(footfalls(0.1, 0.35, 'walk')).toBe(1);
    expect(footfalls(0, 0.5, 'trot')).toBe(2); // draf: diagonale paren tegelijk
    const offs = [...GAITS.walk.offsets].sort();
    expect(offs).toEqual([0, 0.25, 0.5, 0.75]);
  });

  it('been: steunfase zwaait van voor naar achter op de grond, zwaaifase tilt de hoef', () => {
    const g = GAITS.walk;
    const touch = legAngles(0, g, false), lift = legAngles(g.duty - 0.001, g, false);
    expect(touch.upper).toBeGreaterThan(0); // vooruit
    expect(lift.upper).toBeLessThan(0); // achteruit
    expect(touch.lower).toBeCloseTo(0); expect(lift.lower).toBeCloseTo(0, 1);
    const mid = legAngles(g.duty + (1 - g.duty) / 2, g, false);
    expect(Math.abs(mid.lower)).toBeGreaterThan(0.5);
    expect(Math.sign(legAngles(g.duty + 0.1, g, true).lower)).toBe(-Math.sign(legAngles(g.duty + 0.1, g, false).lower));
  });

  it('pose: hoofdknik 2× per cyclus, stilstand = benen recht, staart beweegt af en toe', () => {
    const a = horsePose({ phase: 0.125, gait: 'walk', move: 1, t: 0 });
    const b = horsePose({ phase: 0.375, gait: 'walk', move: 1, t: 0 });
    expect(Math.sign(a.head)).toBe(-Math.sign(b.head));
    const c = horsePose({ phase: 0.625, gait: 'walk', move: 1, t: 0 });
    expect(c.head).toBeCloseTo(a.head, 5);
    const still = horsePose({ phase: 0.3, gait: 'walk', move: 0, t: 1 });
    for (const l of still.legs) { expect(l.upper).toBe(0); expect(l.lower).toBe(0); }
    let maxTail = 0, maxHead = 0;
    for (let t = 0; t < 20; t += 0.05) {
      const p = horsePose({ phase: 0, gait: 'walk', move: 0, t });
      maxTail = Math.max(maxTail, Math.abs(p.tailYaw)); maxHead = Math.max(maxHead, Math.abs(p.headYaw));
    }
    expect(maxTail).toBeGreaterThan(0.25);
    expect(maxHead).toBeGreaterThan(0.1);
  });

  it('hoefgeklepper zachter met afstand, stil buiten 45 m', () => {
    expect(hoofGain(2)).toBeGreaterThan(hoofGain(20));
    expect(hoofGain(20)).toBeGreaterThan(0);
    expect(hoofGain(50)).toBe(0);
  });
});

describe('horse: botsrect', () => {
  it('rechthoek langs de rijrichting, iets naar voren (hoofd), met agent', () => {
    const st = { x: 10, z: 20, heading: Math.PI / 2 }; // kijkt naar +x
    const ring = horseRing(st);
    expect(ring.length).toBe(5);
    expect(ring.agent).toBe(st);
    const xs = ring.slice(0, 4).map((p) => p[0]), zs = ring.slice(0, 4).map((p) => p[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(HORSE.length);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(HORSE.width);
    expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(10 + HORSE.rectForward);
    expect(ring[4]).toEqual(ring[0]);
  });

  it('sim.nearbyRects: alleen binnen bereik, samengevoegd met andere rects', () => {
    const sim = createHorseSim({ points: [[0, 0], [100, 0]], width: 8 }, { start: { x: 50, z: 0 } });
    const other = [[[0, 0]]];
    expect(sim.nearbyRects(other, { x: 500, z: 0 })).toEqual(other);
    const near = sim.nearbyRects(other, { x: 52, z: 1 });
    expect(near.length).toBe(2);
    expect(near[1].agent).toBe(sim.state);
    expect(sim.nearbyRects(null, { x: 52, z: 1 }).length).toBe(1);
  });

  it('speler botst ertegen (resolveCollisions via de politie-rects): auto stopt, paard schrikt en wordt niet overreden', () => {
    const sim = createHorseSim(null, { start: { x: 0, z: 0 }, still: 0.2, heading: Math.PI / 2 }); // dwars op de weg
    const car = createCar({ x: 0, z: 12, heading: 0 }); // rijdt naar het noorden (−z), recht op het paard af
    const grid = createGrid([], 50);
    let hits = 0;
    for (let i = 0; i < 60 * 4; i++) {
      stepCar(car, { throttle: 1, steer: 0 }, DT);
      if (resolveCollisions(car, grid, [], sim.nearbyRects([], car))?.agent === sim.state) hits++;
      sim.step(DT, car);
    }
    expect(hits).toBeGreaterThan(0);
    expect(car.z).toBeGreaterThan(sim.state.z); // niet door het paard heen
    expect(Math.hypot(sim.state.x, sim.state.z)).toBeLessThanOrEqual(HORSE.pushMax + 0.5);
  });
});
