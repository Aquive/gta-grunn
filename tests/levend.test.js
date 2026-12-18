import { describe, it, expect } from 'vitest';
import { activityLevels, rushFactor, activityRate, pickActivity, activityDuration, headingTo, nearestNeighbour, loopPhase, WaveBack } from '../src/lib/levend.js';

const fri = { y: 2026, m: 12, d: 18 }; // vrijdag
describe('levend: ritme', () => {
  it('markt di/vr/za, open overdag, kratten bij op-/afbouw', () => {
    expect(activityLevels({ hours: 10, date: fri }).market).toBe('open');
    expect(activityLevels({ hours: 6.5, date: fri }).market).toBe('crates');
    expect(activityLevels({ hours: 20, date: fri }).market).toBe(null);
    expect(activityLevels({ hours: 10, date: { y: 2026, m: 12, d: 16 } }).market).toBe(null); // woensdag
  });
  it('donker in de winter vanaf 17:00', () => {
    expect(activityLevels({ hours: 17.5, date: fri }).dark).toBe(true);
    expect(activityLevels({ hours: 17.5, date: { y: 2026, m: 6, d: 1 } }).dark).toBe(false);
  });
  it('spits en lunch vol, tussendoor 0.8..1', () => {
    expect(rushFactor(8, 1)).toBeCloseTo(1, 1);
    expect(rushFactor(12.8, 3)).toBeCloseTo(1, 1);
    expect(rushFactor(10.5, 2)).toBeLessThan(0.9);
    expect(rushFactor(10.5, 0)).toBe(1);
  });
  it('activiteitskans: druk bij lunch/markt/hotspot, laag in donker en regen', () => {
    const base = activityRate(activityLevels({ hours: 10, date: { y: 2026, m: 6, d: 3 } }));
    expect(activityRate(activityLevels({ hours: 13, date: { y: 2026, m: 6, d: 3 } }))).toBeGreaterThan(base);
    expect(activityRate(activityLevels({ hours: 10, date: fri }))).toBeGreaterThan(base);
    expect(activityRate(activityLevels({ hours: 10, date: fri }), { hot: true })).toBeGreaterThan(activityRate(activityLevels({ hours: 10, date: fri })));
    expect(activityRate(activityLevels({ hours: 23, date: fri }))).toBeLessThan(base);
    expect(activityRate(activityLevels({ hours: 10, date: fri, rain: 0.8 }))).toBeLessThan(base);
  });
});
describe('levend: activiteiten', () => {
  it('keuze en duur', () => {
    expect(pickActivity(0.2, true)).toBe('chat');
    expect(pickActivity(0.2, false)).toBe('phone');
    expect(pickActivity(0.9, true)).toBe('phone');
    expect(activityDuration('phone', 0)).toBe(7); expect(activityDuration('chat', 1)).toBe(18);
  });
  it('kijkrichting en buurkeuze', () => {
    expect(headingTo({ x: 0, z: 0 }, { x: 0, z: -1 })).toBeCloseTo(0);
    expect(headingTo({ x: 0, z: 0 }, { x: 1, z: 0 })).toBeCloseTo(Math.PI / 2);
    const a = { x: 0, z: 0 }, b = { x: 2, z: 0 }, c = { x: 1, z: 0 };
    expect(nearestNeighbour(a, [a, b, c], 3, () => true)).toBe(c);
    expect(nearestNeighbour(a, [a, b, c], 3, (q) => q !== c)).toBe(b);
    expect(nearestNeighbour(a, [a, b], 1, () => true)).toBe(null);
  });
  it('lusfase', () => { expect(loopPhase(2, 4)).toBeCloseTo(0.5); expect(loopPhase(-1, 4)).toBeCloseTo(0.75); });
});
describe('levend: terugzwaaien (WaveBack)', () => {
  const p = { x: 0, z: 0, heading: 0 }; // kijkt naar -z
  it('biedt aan als de speler vóór hem staat, niet erachter', () => {
    const w = new WaveBack(); w.update(p, { x: 0, z: -3 }, 0.1);
    expect(w.offered).toBe(true);
    const v = new WaveBack(); v.update(p, { x: 0, z: 3 }, 0.1);
    expect(v.offered).toBe(false);
  });
  it('geeft op na 4,2 s en antwoordt alleen na aanbod', () => {
    const w = new WaveBack();
    expect(w.answer()).toBe(false);
    for (let i = 0; i < 50; i++) w.update(p, { x: 0, z: -3 }, 0.1);
    expect(w.offered).toBe(false);
    const x = new WaveBack(); x.update(p, { x: 0, z: -3 }, 0.1);
    expect(x.answer()).toBe(true); expect(x.acknowledged).toBe(true);
  });
  it('zwaait na het antwoord en niet bij reduced', () => {
    const w = new WaveBack(); w.update(p, { x: 0, z: -3 }, 0.1); w.answer();
    w.update(p, { x: 0, z: -3 }, 0.3);
    expect(w.wave).toBeGreaterThan(0.5);
    const r = new WaveBack(); r.update(p, { x: 0, z: -3 }, 0.1, true); r.answer(); r.update(p, { x: 0, z: -3 }, 0.3, true);
    expect(r.wave).toBe(0);
  });
});
