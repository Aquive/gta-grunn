// PlayerController (src/playerController.js): speler-toestand tussen de vaste stappen en resync-varianten,
// zoals main.js ze vóór de refactor per plek uitschreef.
import { describe, it, expect } from 'vitest';
import { createPlayerState, createPlayerController } from '../src/playerController.js';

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

// Speler met nep-onderdelen: welke besturing een vaste stap krijgt en welke modus de HUD ziet.
const fakePlayer = (o = {}) => {
  const calls = [];
  const actor = { x: 1, z: 2, heading: 0.1 };
  const pl = createPlayerController({ spawn: { x: 0, z: 0, heading: 0 }, walk: {} });
  const flags = { ov: false, boat: false, zip: false, bike: false, board: false, glide: false, foot: true, busy: false, ...o };
  pl.attach({
    car: { x: 0, z: 0, heading: 0 },
    onFoot: { actor, walker: actor, get active() { return flags.foot; }, get busy() { return flags.busy; }, step: () => (calls.push('walk'), 'hitW') },
    ov: { get riding() { return flags.ov; }, follow: () => calls.push('bus') },
    boten: { get driving() { return flags.boat; }, step: () => calls.push('boat') },
    bewegen: { get zipping() { return flags.zip; }, zip: { step: () => (calls.push('zip'), null) } },
    ride: { get active() { return flags.bike; }, get riding() { return flags.bike; }, step: () => (calls.push('bike'), null) },
    glijden: { get active() { return flags.board || flags.glide; }, get riding() { return flags.board; }, get flying() { return flags.glide; }, step: () => (calls.push('glide'), null) },
    grid: null, traffic: { nearbyRects: () => [] }, police: { nearbyRects: () => [] },
  });
  pl.ps = createPlayerState(pl.car, cams());
  return { pl, calls, flags, actor };
};

describe('createPlayerController', () => {
  it('step: één besturing per stap in de vaste voorrang; prev = pose vóór de stap', () => {
    const { pl, calls, flags, actor } = fakePlayer();
    pl.ps.acc = 0.05;
    expect(pl.step({}, 1 / 60)).toBe('hitW');
    expect(pl.ps.prev).toEqual({ x: 1, z: 2, heading: 0.1 }); expect(pl.ps.prev).not.toBe(actor);
    expect(pl.ps.acc).toBe(0.05);
    flags.glide = true; pl.step({}, 1 / 60);
    flags.bike = true; pl.step({}, 1 / 60);
    flags.zip = true; pl.step({}, 1 / 60);
    flags.boat = true; pl.step({}, 1 / 60);
    flags.ov = true; pl.step({}, 1 / 60);
    expect(calls).toEqual(['walk', 'glide', 'bike', 'zip', 'boat', 'bus']);
  });
  it('mode en inCar', () => {
    const { pl, flags } = fakePlayer({ foot: false });
    expect(pl.mode()).toBe('car'); expect(pl.inCar()).toBe(true);
    flags.foot = true; expect(pl.mode()).toBe('foot'); expect(pl.inCar()).toBe(false);
    flags.bike = true; expect(pl.mode()).toBe('bike');
    flags.board = true; expect(pl.mode()).toBe('board');
    flags.glide = true; expect(pl.mode()).toBe('glide');
    flags.boat = true; expect(pl.mode()).toBe('boat');
    flags.ov = true; expect(pl.mode()).toBe('bus');
    pl.ride = null; flags.foot = false; flags.ov = flags.boat = flags.board = flags.glide = false;
    expect(pl.inCar()).toBe(true); // ?fietsen=0: geen fiets
  });
});
