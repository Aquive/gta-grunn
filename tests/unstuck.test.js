import { describe, it, expect } from 'vitest';
import { createStuckDetector, findNearestValid, laneHeading, headingOf, unstuckTarget } from '../src/lib/unstuck.js';

describe('createStuckDetector', () => {
  it('vast na 3 s gas zonder voortgang', () => {
    const d = createStuckDetector();
    let stuck = false;
    for (let i = 0; i < 29; i++) stuck = d.update(0.1, { x: 0, z: 0, wantsMove: true });
    expect(stuck).toBe(false);
    for (let i = 0; i < 3; i++) stuck = d.update(0.1, { x: 0.1, z: 0, wantsMove: true });
    expect(stuck).toBe(true);
  });
  it('niet vast als je beweegt of stilstaat zonder gas', () => {
    const d = createStuckDetector();
    for (let i = 0; i < 100; i++) expect(d.update(0.1, { x: i * 0.2, z: 0, wantsMove: true })).toBe(false);
    d.reset();
    for (let i = 0; i < 100; i++) expect(d.update(0.1, { x: 0, z: 0, wantsMove: false })).toBe(false);
  });
  it('gas loslaten reset de teller', () => {
    const d = createStuckDetector();
    for (let i = 0; i < 25; i++) d.update(0.1, { x: 0, z: 0, wantsMove: true });
    d.update(0.1, { x: 0, z: 0, wantsMove: false });
    for (let i = 0; i < 25; i++) expect(d.update(0.1, { x: 0, z: 0, wantsMove: true })).toBe(false);
  });
  it('blijft vast bij kruipen langs een muur en laat los na 1,5 m', () => {
    const d = createStuckDetector();
    let s = false;
    for (let i = 0; i < 80; i++) s = d.update(0.1, { x: i * 0.005, z: 0, wantsMove: true }); // 0,05 m/s
    expect(s).toBe(true);
    expect(d.update(0.1, { x: 3, z: 0, wantsMove: true })).toBe(false);
  });
  it('ongeldige plek (gebouw/water) → snel vast', () => {
    const d = createStuckDetector();
    let s = false;
    for (let i = 0; i < 9; i++) s = d.update(0.1, { x: 0, z: 0, wantsMove: false, bad: true });
    expect(s).toBe(true);
    expect(d.update(0.1, { x: 0, z: 0, wantsMove: false, bad: false })).toBe(false);
  });
});

describe('findNearestValid', () => {
  it('geeft het punt zelf als het geldig is', () => {
    expect(findNearestValid(5, 5, () => true)).toMatchObject({ x: 5, z: 5, dist: 0 });
  });
  it('vindt de rand van een gebouw', () => {
    const inside = (x, z) => x > -10 && x < 10 && z > -10 && z < 10;
    const p = findNearestValid(0, 0, (x, z) => !inside(x, z));
    expect(p).not.toBeNull();
    expect(inside(p.x, p.z)).toBe(false);
    expect(p.dist).toBeLessThan(13);
  });
  it('kosten sturen naar de stoep boven de weg', () => {
    const valid = (x) => x >= 3;
    const cost = (x) => (x < 5 ? 4 : 0); // x 3..5 is weg
    const p = findNearestValid(0, 0, valid, { cost });
    expect(p.x).toBeGreaterThanOrEqual(5);
  });
  it('null als niets binnen bereik', () => {
    expect(findNearestValid(0, 0, () => false, { maxR: 10 })).toBeNull();
  });
});

describe('rijrichting', () => {
  it('kiest de richting het dichtst bij de huidige', () => {
    const a = [0, 0], b = [0, -10]; // noordwaarts = heading 0
    expect(laneHeading(a, b, 0.2)).toBeCloseTo(0);
    expect(laneHeading(a, b, Math.PI - 0.2)).toBeCloseTo(Math.PI);
  });
  it('eenrichting forceert a→b', () => {
    expect(laneHeading([0, 0], [10, 0], Math.PI, true)).toBeCloseTo(headingOf(10, 0));
  });
  it('unstuckTarget auto neemt headingAt', () => {
    const t = unstuckTarget({ mode: 'car', x: 0, z: 0, heading: 1, valid: (x) => x > 4, headingAt: () => 2 });
    expect(t.heading).toBe(2);
    expect(t.x).toBeGreaterThan(4);
  });
  it('unstuckTarget te voet houdt heading', () => {
    expect(unstuckTarget({ mode: 'foot', x: 0, z: 0, heading: 1, valid: () => true }).heading).toBe(1);
  });
});
