// Spawnplek (src/lib/playerSpawn.js): zelfde voorrang en Forum/toren-regels als main.js vóór de refactor.
import { describe, it, expect } from 'vitest';
import { resolveSpawn } from '../src/lib/playerSpawn.js';

const city = { spawn: { x: 1, z: 2, heading: 0.3 }, playArea: null };
const q = (s) => new URLSearchParams(s);

describe('resolveSpawn', () => {
  it('zonder alles: city.spawn, in de auto', () => {
    const r = resolveSpawn({ q: q(''), city, resume: null, returnSaved: null });
    expect(r).toMatchObject({ spawn: { x: 1, z: 2, heading: 0.3 }, forumSpawn: null, returnSpawn: null, startOnFoot: false });
  });
  it('?x=&z=&h= gaat voor hervatten en terugkeerpunt', () => {
    const r = resolveSpawn({ q: q('?x=10&z=-5&h=1.5'), city, resume: { x: 0, z: 0, h: 0, foot: true }, returnSaved: null });
    expect(r.spawn).toEqual({ x: 10, z: -5, heading: 1.5 });
    expect(r.startOnFoot).toBe(true); // resume.foot telt nog steeds (zoals vroeger)
    expect(resolveSpawn({ q: q('?x=abc&z=1'), city, resume: null, returnSaved: null }).spawn).toBe(city.spawn);
  });
  it('dev-hervatten en terugkeerpunt (te voet)', () => {
    expect(resolveSpawn({ q: q(''), city, resume: { x: 3, z: 4, h: 2 }, returnSaved: null }).spawn).toEqual({ x: 3, z: 4, heading: 2 });
    const saved = { x: 7, z: 8, yaw: 0.5, foot: true, t: Date.now() };
    const r = resolveSpawn({ q: q(''), city, resume: null, returnSaved: saved });
    if (r.returnSpawn) { // usableReturn kan oude/ongeldige punten weigeren
      expect(r.spawn).toEqual({ x: 7, z: 8, heading: 0.5 });
      expect(r.startOnFoot).toBe(true);
    } else expect(r.spawn).toBe(city.spawn);
  });
  it('Forum: auto buiten de westingang, speler te voet op de plek (&fy = hoogte)', () => {
    const forumB = { y0: 2, inside: () => true, outsideSpot: () => ({ x: 100, z: 200, heading: 1 }) };
    const r = resolveSpawn({ q: q('?x=5&z=6&fy=44'), city, resume: null, returnSaved: null, forumB });
    expect(r.forumSpawn).toEqual({ x: 5, z: 6, heading: 0, y: 46 });
    expect(r.spawn).toEqual({ x: 100, z: 200, heading: 1 });
    expect(r.startOnFoot).toBe(true);
  });
  it('?toren=omloop: te voet op de trans, auto op de Grote Markt', () => {
    const toren = { U: [1, 0], gallerySpot: () => ({ x: 50, z: 60, y: 30 }), toWorld: (a, b) => [a + 1000, b + 1000] };
    const r = resolveSpawn({ q: q('?toren=omloop'), city: { ...city, spawn: { x: 1, z: 2, heading: 0.3 } }, resume: null, returnSaved: null, toren });
    expect(r.forumSpawn).toEqual({ x: 50, z: 60, y: 30, heading: Math.atan2(-1, 0) });
    expect(r.spawn).toMatchObject({ x: 984, z: 995 });
  });
});
