import { describe, it, expect } from 'vitest';
import { missionPoints, comboMultiplier, driftPoints, insertHighscore, loadHighscores, saveHighscore, HIGHSCORE_KEY } from '../src/score.js';

describe('missionPoints', () => {
  it('gemiddelde snelheid x 60, minimaal 100', () => {
    expect(missionPoints(60, 1000)).toBe(1000);
    expect(missionPoints(60, 10)).toBe(100);
  });
});
describe('comboMultiplier', () => {
  it('1 + 0,25 per streak, max 8', () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(4)).toBe(2);
    expect(comboMultiplier(20)).toBe(3);
  });
});
describe('driftPoints', () => {
  it('0 onder de drempels, positief erboven', () => {
    expect(driftPoints(0.2, 20, 0.1)).toBe(0);
    expect(driftPoints(0.5, 5, 0.1)).toBe(0);
    expect(driftPoints(0.5, 20, 0.1)).toBeCloseTo(20);
    expect(driftPoints(-0.5, 20, 0.1)).toBeCloseTo(20);
  });
});
describe('highscores', () => {
  it('houdt gesorteerd, max 10', () => {
    let l = [];
    for (let i = 0; i < 12; i++) l = insertHighscore(l, { score: (i * 7) % 12, date: 'd' });
    expect(l).toHaveLength(10);
    expect(l.map((e) => e.score)).toEqual([...l.map((e) => e.score)].sort((a, b) => b - a));
    expect(l[0].score).toBe(11);
  });
  it('slaat op via geinjecteerde storage', () => {
    const mem = {}; const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
    expect(loadHighscores(st)).toEqual([]);
    saveHighscore(st, { score: 5, date: 'a' });
    saveHighscore(st, { score: 9, date: 'b' });
    expect(JSON.parse(mem[HIGHSCORE_KEY]).map((e) => e.score)).toEqual([9, 5]);
  });
});
