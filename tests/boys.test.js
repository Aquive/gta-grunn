import { describe, it, expect } from 'vitest';
import { createBoysSim, BOYS_HOME, BOYS_SPAWN, BOY_SPECS, KERKSTRAAT_86, parseBoysParam, boyLook } from '../src/lib/boys.js';
import { ATLAS, BOY_CELLS, cellPalette } from '../src/lib/people.js';

const DT = 1 / 60;
describe('boys: Kerkstraat 86', () => {
  it('staan bij het adres (PDOK) op het trottoir, niet op de rijbaan (x ≈ -4394 hartlijn, rand -4398,3)', () => {
    expect(Math.hypot(BOYS_HOME.x - KERKSTRAAT_86.x, BOYS_HOME.z - KERKSTRAAT_86.z)).toBeLessThan(8);
    const sim = createBoysSim();
    for (let i = 0; i < 60 * 120; i++) {
      sim.step(DT);
      for (const b of sim.boys) {
        expect(b.x).toBeLessThan(-4397.9); expect(b.x).toBeGreaterThan(-4399.4); // BGT-trottoir, niet erf/rijbaan
        expect(Math.hypot(b.x - BOYS_HOME.x, b.z - BOYS_HOME.z)).toBeLessThan(6);
      }
    }
  });
  it('8 en 10 jaar: verschillende lengte, haar en kleding; nooit verborgen', () => {
    const [a, b] = BOY_SPECS.map(boyLook);
    expect(a.scale).toBeLessThan(b.scale);
    expect(a.hairRGB).not.toEqual(b.hairRGB);
    expect(a.cell).not.toBe(b.cell);
    expect(a.age).toBe('child');
    const sim = createBoysSim();
    sim.step(DT);
    expect(sim.boys.every((x) => x.hidden === false && x.look.age === 'child')).toBe(true);
  });
  it('eigen atlascellen: licht huidtype, zwart en donkerblond haar, buiten de menigtegroepen', () => {
    const k = cellPalette(BOY_CELLS.black), d = cellPalette(BOY_CELLS.darkBlond);
    expect(BOY_CELLS.darkBlond).toBeLessThan(ATLAS.cells);
    expect(k.hair).toBe('#0b0908'); expect(d.hair).toBe('#7a5a2c');
    expect(k.skin).toBe('#f3d2b8'); expect(d.skin).toBe('#f3d2b8');
    expect(Object.values(ATLAS.groups).every(([, b]) => b <= BOY_CELLS.black)).toBe(true);
    expect(cellPalette(43).skin).not.toBe(undefined); // bestaande cellen ongewijzigd
    expect([k.base, d.base]).toEqual(['skaterMaleA', 'skaterMaleA']); // geen snor (criminalMaleA)
    for (let c = ATLAS.groups.child[0]; c < ATLAS.groups.child[1]; c++) expect(cellPalette(c).base).not.toBe('criminalMaleA'); // kinderen: geen snor
    expect(BOY_SPECS.map((s) => s.cell)).toEqual([BOY_CELLS.darkBlond, BOY_CELLS.black]);
  });
  it('wijken voor een speler en komen terug', () => {
    const sim = createBoysSim();
    const b = sim.boys[0], hx = b.x, hz = b.z;
    const player = { x: hx - 0.3, z: hz, heading: 0, speed: 0 };
    for (let i = 0; i < 30; i++) sim.step(DT, player);
    expect(Math.hypot(b.x - hx, b.z - hz)).toBeGreaterThan(0.5);
    for (let i = 0; i < 60 * 30; i++) sim.step(DT, null);
    expect(Math.abs(b.x - b.hx)).toBeLessThan(0.05);
  });
  it('aanrijding telt één keer per cooldown', () => {
    const sim = createBoysSim(), b = sim.boys[0];
    sim.boys[1].x = b.x + 20; sim.boys[1].hx = b.x + 20; // buiten bereik
    const player = { x: b.x, z: b.z, heading: 0, speed: 8 };
    expect(sim.step(DT, player)).toBe(1);
    expect(sim.step(DT, { ...player, x: b.x, z: b.z })).toBe(0);
  });
  it('?boys=1 en ?boys=x,z', () => {
    expect(parseBoysParam('?x=1', BOYS_SPAWN)).toBeNull();
    expect(parseBoysParam('?boys=-10,5', BOYS_SPAWN)).toEqual({ x: -10, z: 5 });
    const p = parseBoysParam('?boys=1', { x: 0, z: 0, heading: 0 });
    expect(p.x).toBeCloseTo(0); expect(p.z).toBeCloseTo(-5);
    expect(parseBoysParam('?boys=a,b', BOYS_SPAWN)).toBeNull();
  });
});
