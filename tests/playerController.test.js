// PlayerController (src/playerController.js): speler-toestand tussen de vaste stappen en resync-varianten,
// zoals main.js ze vóór de refactor per plek uitschreef.
import { describe, it, expect } from 'vitest';
import { createPlayerState } from '../src/playerController.js';

const cams = () => {
  const log = [];
  return { log, chase: { snap: () => log.push('chase') }, walkChase: { snap: () => log.push('walk') } };
};

describe('createPlayerState', () => {
  it('start: prev = kopie van de startpose, acc 0, footY null', () => {
    const car = { x: 1, z: 2, heading: 0.5, speed: 3 };
    const ps = createPlayerState(car, cams());
    expect(ps.prev).toEqual({ x: 1, z: 2, heading: 0.5 });
    expect(ps.prev).not.toBe(car);
    expect(ps.acc).toBe(0);
    expect(ps.footY).toBeNull();
  });
  it('resync standaard: prev, acc 0, footY blijft, chase dan walkChase', () => {
    const c = cams(), ps = createPlayerState({ x: 0, z: 0, heading: 0 }, c);
    ps.acc = 0.01; ps.footY = 4;
    const a = { x: 5, z: 6, heading: 1, speed: 2 };
    ps.resync(a);
    expect(ps.prev).toEqual({ x: 5, z: 6, heading: 1 });
    expect(ps.prev).not.toBe(a);
    expect(ps.acc).toBe(0);
    expect(ps.footY).toBe(4);
    expect(c.log).toEqual(['chase', 'walk']);
  });
  it('clearFoot, keepAcc en snap walk/none', () => {
    const c = cams(), ps = createPlayerState({ x: 0, z: 0, heading: 0 }, c);
    ps.acc = 0.02; ps.footY = 4;
    ps.resync({ x: 1, z: 1, heading: 2 }, { clearFoot: true, snap: 'walk' });
    expect(ps.footY).toBeNull(); expect(ps.acc).toBe(0); expect(c.log).toEqual(['walk']);
    ps.acc = 0.03; ps.footY = 7;
    ps.resync({ x: 2, z: 2, heading: 3 }, { keepAcc: true, snap: 'none' });
    expect(ps.acc).toBe(0.03); expect(ps.footY).toBe(7); expect(c.log).toEqual(['walk']);
    ps.resync({ x: 3, z: 3, heading: 4 }, { keepAcc: true });
    expect(ps.acc).toBe(0.03); expect(c.log).toEqual(['walk', 'chase', 'walk']);
    expect(ps.prev).toEqual({ x: 3, z: 3, heading: 4 });
  });
  it('cams als functie: pas bij resync opgevraagd', () => {
    let c = null;
    const ps = createPlayerState({ x: 0, z: 0, heading: 0 }, () => c);
    c = cams();
    ps.resync({ x: 1, z: 1, heading: 1 });
    expect(c.log).toEqual(['chase', 'walk']);
  });
});
