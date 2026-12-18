import { describe, it, expect } from 'vitest';
import { scatter, pigeon, PIGEON_COATS } from '../src/lib/pigeons.js';
import { createMallardFamily, canalLoop, waterCentreline, duckSize } from '../src/lib/mallards.js';
import { butterflyPose } from '../src/lib/butterflyMotion.js';
import { chimeFor, follow, phrase, pitch, strikesFor, QUARTER_PHRASE } from '../src/lib/carillon.js';
import { readMusic, prelude } from '../src/lib/organ.js';
import { ranks, tuning } from '../src/lib/organSound.js';
import { dierenEnabled, kiesDuivenPlekken, vlindersActief } from '../src/lib/dieren.js';

describe('duiven (pigeons.ts)', () => {
  const player = { x: 0, z: 0 }, home = { x: 3, z: 0 };
  it('scatter kiest een landing weg van de speler, met de vluchtduur uit het origineel', () => {
    const f = scatter(home, player, 5);
    expect(f.perch.x).toBeGreaterThan(home.x);
    expect(f.length).toBeCloseTo(11.5, 5);
    expect(f.duration).toBeCloseTo(0.91 + 11.5 * 0.203, 5);
  });
  it('scatter probeert dichterbij als de route dicht zit', () => {
    const nav = { positionOpen: (p) => Math.hypot(p.x - 3, p.z) < 5 };
    const f = scatter(home, player, 0, nav);
    expect(f.length).toBeLessThan(5);
    expect(scatter(home, player, 0, { positionOpen: () => false })).toBeUndefined();
  });
  it('pigeon tekent 6 onderdelen en vliegt tijdens de vlucht boven de grond', () => {
    const f = scatter(home, player, 0);
    const calls = [];
    pigeon((...a) => calls.push(a), () => 0, home, 0, 1, 0.3 + f.duration / 2, f);
    expect(calls.map((c) => c[0])).toEqual(['bird', 'pigeon head', 'wing', 'pigeon foot', 'wing', 'pigeon foot']);
    expect(calls[0][2]).toBeGreaterThan(0.6); // in de lucht
    const ground = [];
    pigeon((...a) => ground.push(a), () => 0, home, 0, 1, 1);
    expect(ground[0][2]).toBeLessThan(0.2); // op de grond
    expect(calls[0][5]).toBe(PIGEON_COATS[1]);
  });
});

describe('eenden (mallards.ts)', () => {
  const loop = [[0, 0], [20, 2], [40, 0], [40, 6], [20, 8], [0, 6]];
  it('zes banen, kuikens kleiner dan volwassenen, positie blijft op de lus', () => {
    const fam = createMallardFamily(loop, -1.2);
    expect(fam.lanes).toHaveLength(6);
    expect(duckSize(0)).toBe(1); expect(duckSize(5)).toBeLessThan(0.6);
    for (let t = 0; t < 200; t += 37) for (let i = 0; i < 6; i++) {
      const { p } = fam.pose(t, i);
      expect(p.x).toBeGreaterThan(-3); expect(p.x).toBeLessThan(43);
      expect(p.z).toBeGreaterThan(-3); expect(p.z).toBeLessThan(10);
    }
  });
  it('canalLoop: heen en terug langs de oevers, ≥ 1,2 m van de wal', () => {
    const l = canalLoop([[0, 0], [30, 0], [60, 0], [90, 0]], 10);
    expect(l.length).toBeGreaterThan(8);
    expect(Math.max(...l.map((p) => Math.abs(p[1])))).toBeLessThanOrEqual(3.8 + 1e-9);
    expect(Math.max(...l.map((p) => p[0]))).toBeLessThanOrEqual(70.01);
  });
  it('waterCentreline: lijn en lange polygoon', () => {
    expect(waterCentreline({ line: [[0, 0], [100, 0]], width: 8 }).length).toBe(100);
    const poly = [[0, 0], [100, 0], [100, 12], [0, 12]];
    const c = waterCentreline({ polygon: poly });
    expect(c.width).toBeCloseTo(12, 0);
    expect(c.centre.every((p) => Math.abs(p[1] - 6) < 1)).toBe(true);
  });
});

describe('vlinders (butterflyMotion.ts)', () => {
  it('pose blijft begrensd en rust in de eindfase', () => {
    for (let t = 0; t < 30; t += 0.37) {
      const p = butterflyPose(t, 3);
      expect(Math.abs(p.u)).toBeLessThan(0.9); expect(p.d).toBeGreaterThanOrEqual(-1e-9); expect(p.h).toBeLessThan(1.4);
    }
    const still = butterflyPose(10, 2, true);
    expect(still.h).toBeCloseTo(0.015, 2);
  });
  it('seizoen: apr–sep, overdag, niet bij regen', () => {
    expect(vlindersActief({ date: { m: 6 }, hours: 14 })).toBe(true);
    expect(vlindersActief({ date: { m: 12 }, hours: 14 })).toBe(false);
    expect(vlindersActief({ date: { m: 6 }, hours: 22 })).toBe(false);
    expect(vlindersActief({ date: { m: 6 }, hours: 14, rain: 1 })).toBe(false);
    expect(vlindersActief({ date: { m: 12 }, hours: 3 }, true)).toBe(true);
  });
});

describe('carillon (carillon.ts) en orgel (organ.ts)', () => {
  it('follow en toonhoogte zoals het origineel', () => {
    expect(follow(0, phrase[0])).toBe(1);
    expect(follow(1, 3)).toBe(0);
    expect(pitch(0)).toBeCloseTo(261.63, 1);
  });
  it('kwartiergrenzen: kwart, half, drie kwart en uur met slagen', () => {
    expect(chimeFor(13.9, 13.95)).toBeNull();
    expect(chimeFor(13.98, 14.01)).toMatchObject({ quarter: 4, hour: 14, strikes: 2 });
    expect(chimeFor(14.24, 14.26)).toMatchObject({ quarter: 1, strikes: 0, notes: QUARTER_PHRASE[0] });
    expect(chimeFor(14.49, 14.51)).toMatchObject({ quarter: 2 });
    expect(chimeFor(14.74, 14.76)).toMatchObject({ quarter: 3 });
    expect(chimeFor(23.98, 0.01)).toMatchObject({ quarter: 4, hour: 0, strikes: 12 });
  });
  it('sprongen in de speltijd slaan niet', () => {
    expect(chimeFor(10, 14)).toBeNull();
    expect(chimeFor(14, 10)).toBeNull();
    expect(strikesFor(13)).toBe(1); expect(strikesFor(0)).toBe(12); expect(strikesFor(12)).toBe(12);
  });
  it('readMusic filtert en het voorspel past binnen de grenzen', () => {
    expect(readMusic(null)).toEqual([]);
    expect(readMusic('geen json')).toEqual([]);
    expect(readMusic(JSON.stringify([{ at: 0, duration: 100, note: 3, stops: 2 }, { at: 0, duration: 100, note: 99, stops: 2 }]))).toHaveLength(1);
    expect(prelude.length).toBeGreaterThan(30);
    expect(readMusic(JSON.stringify(prelude))).toHaveLength(prelude.length);
    expect(ranks).toHaveLength(5); expect(tuning(0)).toBeCloseTo(261.63, 1);
  });
});

describe('plekken en schakelaar', () => {
  it('?dieren=0 zet ze uit', () => {
    expect(dierenEnabled('')).toBe(true); expect(dierenEnabled('?dieren=0')).toBe(false); expect(dierenEnabled('?dieren=1')).toBe(true);
  });
  it('duivenplekken liggen binnen een plein, op afstand van elkaar en alleen waar het open is', () => {
    const plazas = [{ polygon: [[0, 0], [100, 0], [100, 100], [0, 100]] }];
    const plekken = [['Test', 50, 50, 40, 4]];
    const a = kiesDuivenPlekken(plazas, () => true, plekken, 14);
    expect(a).toHaveLength(4);
    for (const p of a) { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(100); }
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) expect(Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z)).toBeGreaterThanOrEqual(14);
    expect(kiesDuivenPlekken(plazas, () => false, plekken)).toEqual([]);
    expect(kiesDuivenPlekken(plazas, () => true, plekken)).toEqual(a); // deterministisch
  });
});
