import { describe, it, expect, vi } from 'vitest';
import {
  openingsOn, openingAt, openingHours, phaseAt, crossesGate, gateAhead, brugOpenMode, blinkOn, seasonOf,
  newRun, runElapsed, runDone, scheduledRun, HOLD_E, CLEAR_MAX,
  PHASE_S, OPEN_REAL, OPEN_MINUTES, WINDOWS, CLOSED,
} from '../src/lib/bridgeOpenings.js';
import { bridgeSupports } from '../src/lib/abutments.js';
import { movableBridgeParts, splitAlong, axisOf, railingParts, BRIDGE_PALETTES } from '../src/lib/bridgeModels.js';
import { WATER } from '../src/layers.js';
import { buildCanals } from '../src/canals.js';
import { findBridges } from '../src/lib/bridges.js';
import { createGrid, findCollision } from '../src/lib/collision.js';
import { createCar, stepCar } from '../src/lib/car.js';
import { createPedestrians } from '../src/lib/pedestrians.js';

const HPS = 1 / 60; // standaardklok: 1 speluur per echte minuut
const summerWk = { y: 2026, m: 6, d: 10 }, summerSu = { y: 2026, m: 6, d: 14 }, winterSu = { y: 2026, m: 1, d: 11 };

describe('schema', () => {
  it('deterministisch per brug en dag, verschilt per brug', () => {
    expect(openingsOn('Herebrug#0', summerWk, { hps: HPS })).toEqual(openingsOn('Herebrug#0', summerWk, { hps: HPS }));
    const all = (id) => [...Array(30)].map((_, i) => openingsOn(id, { y: 2026, m: 6, d: 1 + i }, { hps: HPS }).length).join();
    expect(all('Herebrug#0')).not.toBe(all('Abrug#3'));
  });
  it('alleen binnen de bedieningsvensters (niet in de spits, niet \'s nachts), zonder overlap', () => {
    let n = 0;
    for (let d = 1; d <= 30; d++) for (const id of ['A', 'B', 'C', 'D']) {
      const date = { y: 2026, m: 6, d }, list = openingsOn(id, date, { hps: HPS });
      n += list.length;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        expect(o.end).toBeGreaterThan(o.start);
        for (const spits of [[7, 9], [16, 18]]) if (new Date(Date.UTC(2026, 5, d)).getUTCDay() % 6 !== 0) expect(o.end <= spits[0] || o.start >= spits[1]).toBe(true);
        expect(o.start).toBeGreaterThanOrEqual(9);
        expect(o.end).toBeLessThanOrEqual(19);
        if (i) expect(o.start).toBeGreaterThanOrEqual(list[i - 1].end);
      }
    }
    expect(n).toBeGreaterThan(30); // er gaat echt iets open
  });
  it('winterzondag: geen openingen; zomerzondag wel vensters', () => {
    expect(seasonOf(winterSu)).toBe('winter');
    expect(openingsOn('X', winterSu, { hps: HPS })).toEqual([]);
    expect(WINDOWS.summer.su.length).toBeGreaterThan(0);
    expect(openingsOn('X', summerSu, { hps: HPS, chance: 1 }).length).toBeGreaterThan(0);
  });
  it('duur: 4–6 min speltijd bij een echte klok, minstens OPEN_REAL echte seconden bij een versnelde', () => {
    expect(openingHours(0, 1 / 3600) * 60).toBeCloseTo(OPEN_MINUTES[0], 5);
    expect(openingHours(0.999, 1 / 3600) * 60).toBeCloseTo(OPEN_MINUTES[1], 1);
    expect(openingHours(0, HPS) / HPS).toBeCloseTo(OPEN_REAL[0], 5);
    expect(openingHours(0.5, 0) * 60).toBeCloseTo(5, 5); // stilstaande klok
  });
  it('openingAt vindt de lopende opening', () => {
    const list = [{ start: 10, end: 11.5 }];
    expect(openingAt(list, 10.2)).toBe(list[0]);
    expect(openingAt(list, 11.5)).toBeNull();
  });
});

describe('fasen', () => {
  const T = 90;
  it('volgorde: knipperen + slagboom → open → dicht → slagboom omhoog', () => {
    expect(phaseAt(-1, T)).toBe(CLOSED);
    expect(phaseAt(T, T)).toBe(CLOSED);
    const s0 = phaseAt(1, T);
    expect(s0.phase).toBe('waarschuwen');
    expect(s0.lights && s0.hold).toBe(true);
    expect(s0.barrier).toBe(0); // eerst alleen knipperen
    expect(s0.leafOut).toBe(false);
    const s1 = phaseAt(PHASE_S.warn - 0.01, T);
    expect(s1.barrier).toBeGreaterThan(0.99);
    expect(s1.leaf).toBe(0);
    const s2 = phaseAt(PHASE_S.warn + PHASE_S.raise / 2, T);
    expect(s2.phase).toBe('openen');
    expect(s2.leaf).toBeGreaterThan(0.3);
    expect(s2.leaf).toBeLessThan(0.7);
    expect(s2.leafOut && s2.blocked).toBe(true);
    expect(phaseAt(40, T)).toMatchObject({ phase: 'open', leaf: 1, barrier: 1 });
    const s4 = phaseAt(T - PHASE_S.clear - 0.01, T);
    expect(s4.leaf).toBeLessThan(0.01);
    const s5 = phaseAt(T - 0.5, T);
    expect(s5.phase).toBe('vrijgeven');
    expect(s5.leafOut).toBe(false);
    expect(s5.hold).toBe(false);
    expect(s5.barrier).toBeLessThan(0.1);
  });
  it('knipperlicht: twee lampen om en om', () => {
    for (const t of [0.1, 0.5, 1.3]) expect(blinkOn(0, t)).toBe(!blinkOn(1, t));
  });
  it('?brugopen', () => {
    expect(brugOpenMode('?brugopen=0')).toBe('off');
    expect(brugOpenMode('?brugopen=nu')).toBe('now');
    expect(brugOpenMode('?x=1')).toBe('schedule');
  });
});

describe('wachtlijn', () => {
  const gate = { x: 0, z: 0, dx: 1, dz: 0, w: 4 };
  it('alleen in de inrijrichting en binnen de breedte', () => {
    expect(crossesGate(gate, -0.5, 0, 0.5, 0)).toBe(true);
    expect(crossesGate(gate, 0.5, 0, -0.5, 0)).toBe(false); // de brug af mag
    expect(crossesGate(gate, -0.5, 6, 0.5, 6)).toBe(false);
  });
  it('gateAhead: afstand als het voertuig erop afrijdt', () => {
    // heading: voorwaarts = (sin h, −cos h); h = π/2 → +x
    expect(gateAhead(gate, -20, 1, 1, 0)).toBeCloseTo(20, 5);
    expect(gateAhead(gate, 20, 1, -1, 0)).toBe(Infinity); // andere kant op
    expect(gateAhead(gate, -20, 9, 1, 0)).toBe(Infinity);
  });
  it('voetgangers blijven staan vóór een actieve wachtlijn', () => {
    const line = { type: 'line', points: [[-30, 0], [30, 0]], cum: [0, 60], length: 60, half: 0, weight: 60 };
    const sim = createPedestrians({ areas: [line], cumWeight: new Float64Array([60]) }, { count: 1, rng: () => 0.9, center: { x: -25, z: 0 } });
    const p = sim.peds[0];
    p.area = 0; p.t = 5; p.tt = 59; p.lat = 0; p.ox = p.oz = 0; // loopt van x = −25 naar +29
    for (let i = 0; i < 60; i++) sim.step(1 / 60, null);
    expect(p.x).toBeGreaterThan(-24.5); // hij loopt echt
    sim.setGates(() => [gate]);
    for (let i = 0; i < 60 * 40; i++) sim.step(1 / 60, null);
    expect(p.x).toBeLessThan(0.01);
    expect(p.x).toBeGreaterThan(-1);
    sim.setGates(() => []);
    for (let i = 0; i < 60 * 5; i++) sim.step(1 / 60, null);
    expect(p.x).toBeGreaterThan(1);
  });
});

// brug langs +x over een water van x = -6..6, dek 30 m
const mk = (props = {}) => [{ x: 0, z: 0, rot: 0, length: 30, width: 6, name: 'Testbrug', gn: 'Testbrug', p: 1, ...props }];
const inWater = (x) => Math.abs(x) < 6;
const groupOf = (bridges) => bridgeSupports(bridges, inWater).find((g) => !g.fallback);
const opts = { H: 1.5, level: () => WATER, deckTop: () => 1.64, groundAt: () => 0.25, inWater, name: 'Testbrug' };

describe('beweegbare delen (lib/bridgeModels.js)', () => {
  it('splitAlong knipt lange delen op het val en verdeelt korte op hun midden', () => {
    const g = groupOf(mk({ bt: 'b' }));
    const parts = railingParts(mk()[0], () => 1, BRIDGE_PALETTES[0]);
    const { fixed, moving } = splitAlong(parts, g, [-6, 6]);
    const ax = axisOf(g);
    const len = (list) => list.filter((b) => b.w > 1 && b.color === BRIDGE_PALETTES[0].accent).reduce((s, b) => s + b.w, 0);
    expect(len(fixed) + len(moving)).toBeCloseTo(2 * 30, 5); // handregels: niets kwijt
    expect(len(moving)).toBeCloseTo(2 * 12, 5);
    for (const b of moving) { const a = ax.toA(b.x, b.z); expect(a).toBeGreaterThan(-6); expect(a).toBeLessThan(6); }
  });
  it('bascule: scharnier aan de oever, slagbomen + lampen aan beide kanten, wachtlijnen naar de brug toe', () => {
    const m = movableBridgeParts(groupOf(mk({ bt: 'b' })), 'bascule', opts);
    expect(m.moving.axis).toBe('side');
    expect(m.moving.range[0]).toBeCloseTo(m.layout.hinge, 5);
    expect(m.arms).toHaveLength(2);
    expect(m.lights).toHaveLength(4);
    expect(m.gates).toHaveLength(2);
    expect(m.gates[0].dx).toBeCloseTo(1, 5);
    expect(m.gates[1].dx).toBeCloseTo(-1, 5);
    // dekplaat van het val onder de rijbaan
    const deck = m.leaf.find((b) => b.d > 5);
    expect(deck.y + deck.h / 2).toBeLessThan(1.64);
    expect(m.moving.cutY).toBeGreaterThan(1.64);
    // speler op het val → vóór de dichtstbijzijnde slagboom
    expect(m.moving.inLeaf(0, 0)).toBe(true);
    expect(m.moving.inLeaf(0, 20)).toBe(false);
    const e = m.moving.escape(-4, 0);
    expect(e.x).toBeLessThan(m.layout.ends[0]);
    expect(Math.sin(e.heading)).toBeCloseTo(-1, 5); // met de neus van de brug af
  });
  it('draaibrug: draait om de pijler, snede laat de pijler vrij', () => {
    const m = movableBridgeParts(groupOf(mk({ bt: 'd' })), 'draai', opts);
    expect(m.moving.axis).toBe('up');
    expect(m.moving.cuts).toHaveLength(2);
  });
});

describe('buildCanals: beweegbaar', () => {
  const lake = { id: 5, polygon: [[-30, -10], [30, -10], [30, 10], [-30, 10], [-30, -10]] };
  const road = { id: 1, group: 'road', width: 6, name: 'Brugweg', points: [[0, -40], [0, 40]] };
  const city = { water: [lake], roads: [road] };
  const stub = () => vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
  it('movable geeft per brug een valgeometrie; botsing pas als de brug opengaat', () => {
    stub();
    const bridges = findBridges(city).map((b) => ({ ...b, bt: 'b', p: 1, gn: 'Testbrug' }));
    const on = buildCanals({ ...city, bridges }), off = buildCanals({ ...city, bridges }, { movable: false });
    vi.unstubAllGlobals();
    expect(on.movable).toHaveLength(1);
    expect(off.movable).toHaveLength(0);
    const d = on.movable[0];
    expect(d.leafGeo.attributes.position.count).toBeGreaterThan(100);
    expect(d.barrierPolys).toHaveLength(2);
    // dicht: de auto rijdt over de brug; slagbomen dicht: botsing
    const drive = () => { const grid = createGrid(on.collisionPolygons, 50), car = createCar({ x: 0, z: 30, heading: 0 }); let hit = null;
      for (let i = 0; i < 300 && !hit; i++) { stepCar(car, { throttle: 1, steer: 0, handbrake: false }, 1 / 60); hit = findCollision(grid, car); } return hit; };
    expect(drive()).toBeNull();
    for (const p of d.barrierPolys) p.broken = false;
    expect(drive()).not.toBeNull();
  });
});

describe('lopende opening op echte tijd', () => {
  it('wacht rond HOLD_E zolang er iets op het val staat, hooguit CLEAR_MAX s', () => {
    const run = newRun(100, 0, 90, 'k');
    expect(runElapsed(run, 101, () => true)).toBeCloseTo(1);
    expect(runElapsed(run, 105, () => true)).toBeCloseTo(HOLD_E); // bezet: blijft staan
    expect(runElapsed(run, 120, () => true)).toBeCloseTo(HOLD_E);
    expect(runElapsed(run, 121, () => false)).toBeCloseTo(HOLD_E + 1); // leeg: loopt weer door
    expect(phaseAt(HOLD_E, 90).blocked).toBe(false); // slagbomen nog omhoog tijdens het wachten
    expect(phaseAt(HOLD_E, 90).hold).toBe(true); // nieuw verkeer wacht wel
  });
  it('wacht niet langer dan CLEAR_MAX', () => {
    const run = newRun(0, 0, 90, 'k');
    let e = 0;
    for (let t = 0; t <= CLEAR_MAX + 12; t += 0.25) e = runElapsed(run, t, () => true); // per frame
    expect(run.delay).toBe(CLEAR_MAX);
    expect(e).toBeGreaterThan(HOLD_E + 8);
  });
  it('vraagt alleen naar bezetting in het wachtvenster', () => {
    const run = newRun(0, 0, 90, 'k'), occ = vi.fn(() => false);
    runElapsed(run, 1, occ);
    expect(occ).not.toHaveBeenCalled(); // nog voor HOLD_E
    runElapsed(run, 4, occ); runElapsed(run, 20, occ);
    expect(occ).toHaveBeenCalledTimes(1); // leeg → klaar met wachten
  });
  it('maakt zich af en is dan klaar', () => {
    const run = newRun(10, 0, 80, 'k');
    expect(runDone(run, 79)).toBe(false);
    expect(runDone(run, 80)).toBe(true);
    expect(phaseAt(80, 80)).toBe(CLOSED);
  });
  it('geplande opening begint alleen als de speltijd loopt en niet twee keer', () => {
    const list = [{ start: 10, end: 10.5 }];
    expect(scheduledRun(list, 10.1, 0, 5, 'd', null)).toBeNull(); // klok stil: niets nieuws
    const r = scheduledRun(list, 10.1, 1 / 60, 5, 'd', null);
    expect(r.t0).toBeCloseTo(5 - 0.1 * 60); // 6 echte seconden eerder begonnen
    expect(r.total).toBeCloseTo(0.5 * 60);
    expect(scheduledRun(list, 10.2, 1 / 60, 9, 'd', r.key)).toBeNull(); // al gedaan
    expect(scheduledRun(list, 9, 1 / 60, 5, 'd', null)).toBeNull(); // buiten een opening
  });
  it('een opening loopt door als de klok stilvalt', () => {
    const run = scheduledRun([{ start: 10, end: 11 }], 10.1, 1 / 60, 0, 'd', null);
    const e = runElapsed(run, 20); // echte tijd, de speltijd doet er niet meer toe
    expect(runDone(run, e)).toBe(false);
    expect(runDone(run, runElapsed(run, 1000))).toBe(true);
  });
});
