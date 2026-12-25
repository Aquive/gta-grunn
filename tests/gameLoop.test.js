// GameLoop (src/gameLoop.js, stap 6c): vaste stappen in de oude volgorde (= Math.random-volgorde), pauze, politie.
import { describe, it, expect } from 'vitest';
import { createGameLoop } from '../src/gameLoop.js';
import { FIXED_DT } from '../src/playerController.js';

function setup(over = {}) {
  const log = [];
  const step = (name, ret) => ({ step: () => { log.push(name); return ret; } });
  const bounds = { minX: -1000, maxX: 1000, minZ: -1000, maxZ: 1000 };
  const deps = {
    safe: (n, fn, fb) => { try { return fn(); } catch { return fb; } }, game: { paused: false }, city: { bounds },
    cs: { shake: 0 }, ps: { acc: 0 },
    player: { step: () => { log.push('speler'); return null; } },
    missions: { trackMove: () => log.push('missie'), pedHits: () => {}, prevHit: false, endStep: () => log.push('eind'), addScore: (n) => log.push(`score${n}`) },
    ui: { flash: () => {} }, audio: {}, onFoot: { active: false, actor: { x: 0, z: 0 } }, car: { x: 0, z: 0, speed: 0, lateral: 0, heading: 0 }, ride: null,
    traffic: step('verkeer'), police: { ...step('politie', false), incident: () => {}, busted: () => log.push('busted'), nearest: Infinity }, peds: step('voetgangers', 0), boys: step('jongens', 0),
    levend: step('levend'), redLight: step('rosse'), wrongWay: step('spook', false), pedZone: step('zone', false),
    respawn: () => log.push('respawn'),
    ...over,
  };
  return { loop: createGameLoop(deps), deps, log };
}

describe('createGameLoop.fixedSteps', () => {
  it('één stap per FIXED_DT in de oude volgorde; rest blijft in acc', () => {
    const { loop, deps, log } = setup();
    deps.ps.acc = FIXED_DT * 2.5;
    loop.fixedSteps({ throttle: 0 });
    const one = ['speler', 'verkeer', 'politie', 'missie', 'voetgangers', 'jongens', 'levend', 'rosse', 'spook', 'zone', 'eind'];
    expect(log).toEqual([...one, ...one]);
    expect(deps.ps.acc).toBeCloseTo(FIXED_DT * 0.5);
  });

  it('pauze: geen stap', () => {
    const { loop, deps, log } = setup();
    deps.ps.acc = 1; deps.game.paused = true;
    expect(loop.fixedSteps({})).toBe(0);
    expect(log).toEqual([]);
  });

  it('gepakt door de politie: −500 en respawn', () => {
    const { loop, deps, log } = setup();
    deps.police.step = () => true;
    deps.ps.acc = FIXED_DT;
    loop.fixedSteps({});
    expect(log).toContain('score-500');
    expect(log.indexOf('respawn')).toBeLessThan(log.indexOf('eind'));
  });

  it('fout in een subsysteem: stap loopt door', () => {
    const { loop, deps, log } = setup();
    deps.traffic.step = () => { throw new Error('x'); };
    deps.ps.acc = FIXED_DT;
    loop.fixedSteps({});
    expect(log.at(-1)).toBe('eind');
  });
});
