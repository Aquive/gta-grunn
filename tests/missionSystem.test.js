// Missies en score (src/missionSystem.js, stap 6a): toestand zoals de oude framelus in main.js hem bijhield.
import { describe, it, expect, beforeEach } from 'vitest';
import { createMissions } from '../src/missionSystem.js';

function memStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

function setup({ roads = [], buildings = [] } = {}) {
  const log = [];
  const ui = {
    setScore: (s) => log.push(['score', s]), flash: (m) => log.push(['flash', m]), flashDrift: (m) => log.push(['drift', m]),
    hide: () => log.push(['hide']), show: (m) => log.push(['show', m]), setPhoto: () => {}, update: () => log.push(['update']),
  };
  const hud = { currentStreet: null, setTarget: (p) => log.push(['target', p]) };
  const onFoot = { active: false, actor: { x: 0, z: 0, prevX: 0, prevZ: 0, speed: 0 } };
  const car = { speed: 0, lateral: 0 };
  const missions = createMissions({ city: { roads, buildings }, ui, hud, onFoot, car });
  return { missions, log, hud, onFoot, car };
}

const road = (name, x0, x1) => ({ name, group: 'road', points: [[x0, 0], [x1, 0]] });
const noSkip = { consumeSkip: () => false };

describe('createMissions', () => {
  beforeEach(() => { globalThis.localStorage = memStorage({ 'gta-grun-score': '120' }); });

  it('leest de score uit localStorage en toont hem meteen', () => {
    const { missions, log } = setup();
    expect(missions.score).toBe(120);
    expect(log[0]).toEqual(['score', 120]);
  });

  it('addScore bewaart en toont', () => {
    const { missions } = setup();
    missions.addScore(-500);
    expect(missions.score).toBe(-380);
    expect(localStorage.getItem('gta-grun-score')).toBe('-380');
  });

  it('pedHits: −50 per aanrijding met melding, 0 doet niets', () => {
    const { missions, log } = setup();
    missions.pedHits(0);
    expect(missions.score).toBe(120);
    missions.pedHits(2);
    expect(missions.score).toBe(20);
    expect(log.at(-1)).toEqual(['flash', 'Kijk uit! −50']);
  });

  it('eerste gas: begroeting, na 3 s de eerste missie (straat)', () => {
    const { missions, log } = setup({ roads: [road('Herestraat', 300, 400)] });
    missions.maybeStart(1000, { throttle: 0, steer: 0 }, noSkip);
    expect(missions.active).toBeNull();
    missions.maybeStart(1000, { throttle: 1, steer: 0 }, noSkip);
    expect(log.some(([k]) => k === 'flash')).toBe(true);
    missions.maybeStart(3999, { throttle: 1, steer: 0 }, noSkip);
    expect(missions.active).toBeNull();
    missions.maybeStart(4000, { throttle: 1, steer: 0 }, noSkip);
    expect(missions.active?.target.name).toBe('Herestraat');
    expect(missions.active.kind).toBe('street');
  });

  it('botsingen tellen per nieuwe botsing; prevHit na endStep', () => {
    const { missions } = setup({ roads: [road('Herestraat', 300, 400)] });
    missions.maybeStart(0, { throttle: 1 }, noSkip); missions.maybeStart(3000, { throttle: 1 }, noSkip);
    const a = { x: 3, z: 4, prevX: 0, prevZ: 0 };
    missions.trackMove(a, { agent: {} }); missions.endStep(true, 1 / 60);
    expect(missions.prevHit).toBe(true);
    missions.trackMove(a, { agent: {} }); missions.endStep(true, 1 / 60);
    expect(missions.active.collisions).toBe(1);
    missions.endStep(false, 1 / 60);
    expect(missions.prevHit).toBe(false);
  });

  it('aankomen in de straat: punten, highscore, missie weg', () => {
    const { missions, hud } = setup({ roads: [road('Herestraat', 300, 400)] });
    missions.maybeStart(0, { throttle: 1 }, noSkip); missions.maybeStart(3000, { throttle: 1 }, noSkip);
    hud.currentStreet = 'Herestraat';
    const a = { x: 350, z: 0, speed: 0 };
    missions.update(10000, a, false);
    expect(missions.active).not.toBeNull(); // 1 s in de straat nodig
    missions.update(11000, a, false);
    expect(missions.active).toBeNull();
    expect(missions.score).toBeGreaterThan(120);
    expect(JSON.parse(localStorage.getItem('gta-groningen.highscores')).length).toBe(1);
  });
});
