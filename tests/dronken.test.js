import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { unpackCity } from '../src/lib/cityPack.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { isDrunkHours, dronkenActive, pickSpot, boysAt, poseAt, lineFor, screamFor, dodgeDir, clampToHome, laughGain, VINDICAT, LINES } from '../src/lib/dronken.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const file = path.join(ROOT, 'public/city.json');

describe('tijdvenster', () => {
  it('21–05 u', () => {
    for (const h of [21, 23.5, 0, 3, 4.99]) expect(isDrunkHours(h)).toBe(true);
    for (const h of [5, 12, 20.9]) expect(isDrunkHours(h)).toBe(false);
    expect(isDrunkHours(24 + 22)).toBe(true);
  });
  it('?dronken=1 altijd, =0 nooit', () => {
    expect(dronkenActive('?dronken=1', 12)).toBe(true);
    expect(dronkenActive('?dronken=0', 23)).toBe(false);
    expect(dronkenActive('', 23)).toBe(true);
    expect(dronkenActive('?x=1', 12)).toBe(false);
  });
});

describe('plek', () => {
  it('kiest de boom recht voor Vindicat, binnen 8–32 m, en laat de jongens vrij van bomen', () => {
    const trees = [{ x: 106.1, z: 49.6 }, { x: 102.1, z: 50.9 }, { x: 300, z: 0 }, { x: 99, z: 82 }];
    const s = pickSpot(trees);
    expect(s).toBeTruthy();
    expect(Math.hypot(s.tree.x - VINDICAT.x, s.tree.z - VINDICAT.z)).toBeLessThan(32);
    for (const b of boysAt(s)) for (const t of trees) expect(Math.hypot(b.x - t.x, b.z - t.z)).toBeGreaterThan(0.9);
  });
  it('null zonder bomen; slaat geblokkeerde plekken over', () => {
    expect(pickSpot([])).toBeNull();
    expect(pickSpot([{ x: 104, z: 47 }], { blocked: () => true })).toBeNull();
    expect(boysAt(null)).toEqual([]);
  });
  it.skipIf(!fs.existsSync(file))('in de echte stadsdata: bij de bomen, niet in een pand', () => {
    const city = unpackCity(JSON.parse(fs.readFileSync(file, 'utf8')));
    const trees = city.props.filter((p) => p.kind === 'tree');
    const fps = city.buildings.map((b) => b.footprint).filter(Boolean);
    const blocked = (x, z) => fps.some((f) => pointInPolygon([x, z], f));
    const s = pickSpot(trees, { blocked });
    expect(s).toBeTruthy();
    expect(Math.hypot(s.x - VINDICAT.x, s.z - VINDICAT.z)).toBeGreaterThan(10);
    expect(Math.hypot(s.x - VINDICAT.x, s.z - VINDICAT.z)).toBeLessThan(32);
    const boys = boysAt(s);
    expect(boys).toHaveLength(2);
    for (const b of boys) expect(blocked(b.x, b.z)).toBe(false);
  });
});

describe('animatie', () => {
  it('rolt heen en weer, komt soms half overeind, en heeft een arm omhoog', () => {
    let maxSit = 0, maxArm = 0, minRoll = 9, maxRoll = -9;
    for (let t = 0; t < 120; t += 0.1) {
      const p = poseAt(t, 1);
      maxSit = Math.max(maxSit, p.sit); maxArm = Math.max(maxArm, p.arm);
      minRoll = Math.min(minRoll, p.roll); maxRoll = Math.max(maxRoll, p.roll);
      expect(p.sit).toBeGreaterThanOrEqual(0); expect(p.sit).toBeLessThanOrEqual(1);
      expect(p.arm).toBeGreaterThanOrEqual(0); expect(p.arm).toBeLessThanOrEqual(1);
    }
    expect(maxSit).toBeGreaterThan(0.5); expect(maxArm).toBeGreaterThan(0.9);
    expect(minRoll).toBeLessThan(-1.5); expect(maxRoll).toBeGreaterThan(1.5);
  });
  it('de twee jongens lopen niet gelijk', () => {
    expect(poseAt(5, 1).roll).not.toBeCloseTo(poseAt(5, 2).roll, 2);
  });
});

describe('tekst en auto', () => {
  it('brabbelzinnen deterministisch, uit de lijst', () => {
    expect(lineFor(0, 3)).toBe(lineFor(0, 3));
    expect(LINES).toContain(lineFor(1, 7));
    expect(typeof screamFor(0, 1)).toBe('string');
  });
  it('rolt weg van een snelle auto dichtbij, niet van een trage of verre', () => {
    const boy = { x: 0, z: 0 };
    expect(dodgeDir(boy, { x: -3, z: 0, speed: 8 })).toEqual({ x: 1, z: 0 });
    expect(dodgeDir(boy, { x: -3, z: 0, speed: 0.5 })).toBeNull();
    expect(dodgeDir(boy, { x: -30, z: 0, speed: 8 })).toBeNull();
    expect(dodgeDir(boy, null)).toBeNull();
  });
  it('begrenst de verplaatsing en het gelal', () => {
    const p = clampToHome({ x: 10, z: 0 }, { x: 0, z: 0 }, 6);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(6);
    expect(laughGain(16)).toBe(0); expect(laughGain(0)).toBe(1);
    expect(laughGain(5)).toBeGreaterThan(laughGain(10));
  });
});

describe('figuren (Survivor-portret, ontbloot bovenlijf)', () => {
  it('elke jongen heeft een eigen portret en een huidkleur voor het bovenlijf', () => {
    const boys = boysAt({ x: 108, z: 50, heading: 1.4 });
    expect(new Set(boys.map((b) => b.portrait)).size).toBe(2);
    for (const b of boys) expect(b.chest).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
