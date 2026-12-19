import { describe, it, expect } from 'vitest';
import { ENGINE, gearRpm, pedalOf, createEngineModel, engineTone, tyreTone, skidGain, collisionGain, carillonGain, noteFrequency, MELODY, hourStrikes, shouldCrash } from '../src/lib/audioMath.js';

describe('audioMath', () => {
  it('gearRpm: lineair per versnelling, redline aan het eind van elke versnelling', () => {
    expect(gearRpm(ENGINE.gears[0], 1)).toBeCloseTo(ENGINE.redline);
    expect(gearRpm(ENGINE.gears[2] / 2, 3)).toBeCloseTo(ENGINE.redline / 2);
    expect(gearRpm(-ENGINE.reverse, -1)).toBeCloseTo(ENGINE.redline);
  });
  it('pedalOf: gas tegen de rijrichting in = remmen = gas los', () => {
    expect(pedalOf(10, 1)).toBe(1);
    expect(pedalOf(10, -1)).toBe(0);
    expect(pedalOf(-5, 1)).toBe(0);
    expect(pedalOf(-5, -0.5)).toBe(0.5);
    expect(pedalOf(0, -1)).toBe(1); // stilstand: achteruit wegrijden
  });
  const drive = (fn, seconds, dt = 1 / 60) => {
    const m = createEngineModel(); const out = [];
    for (let t = 0; t < seconds; t += dt) { const [v, th] = fn(t); out.push({ t, v, ...m.step(dt, v, th) }); }
    return out;
  };
  it('stationair: rustig 850 tpm, eerste versnelling, geen belasting', () => {
    const r = drive(() => [0, 0], 2).at(-1);
    expect(r.rpm).toBeCloseTo(ENGINE.idle, 0);
    expect(r.gear).toBe(1);
    expect(r.load).toBeCloseTo(0);
  });
  it('optrekken: toeren stijgen per versnelling, schakelt op en zakt na het schakelen terug', () => {
    const r = drive((t) => [Math.min(28, t * 7), 1], 4.5);
    const gears = [...new Set(r.map((s) => s.gear))];
    expect(gears).toEqual([1, 2, 3, 4, 5]);
    expect(Math.max(...r.map((s) => s.rpm))).toBeLessThanOrEqual(ENGINE.redline);
    const shift = r.findIndex((s, i) => i > 0 && s.gear === 2 && r[i - 1].gear === 1);
    expect(r[shift - 1].rpm).toBeGreaterThan(4500);
    expect(Math.min(...r.slice(shift, shift + 12).map((s) => s.rpm))).toBeLessThan(r[shift - 1].rpm - 900); // zakt binnen 0,2 s
    expect(r[shift + 6].load).toBeLessThan(0.3); // gas even los tijdens het schakelen
    expect(r.at(-1).load).toBeGreaterThan(0.9);
  });
  it('wegrijden: de koppeling slipt, toeren lopen op vóór de snelheid', () => {
    const r = drive((t) => [t * 2, 1], 0.5).at(-1);
    expect(r.rpm).toBeGreaterThan(gearRpm(1, 1) + 500);
  });
  it('rustig rijden schakelt vroeg op (cruise), gas los geeft load 0', () => {
    const r = drive(() => [14, 0], 2).at(-1);
    expect(r.gear).toBeGreaterThanOrEqual(3);
    expect(r.rpm).toBeLessThan(3200);
    expect(r.load).toBeCloseTo(0);
  });
  it('afremmen schakelt terug, zonder onder stationair te zakken', () => {
    const r = drive((t) => [Math.max(0, 28 - t * 12), -1], 3);
    expect(r.at(-1).gear).toBe(1);
    expect(Math.min(...r.map((s) => s.rpm))).toBeGreaterThanOrEqual(ENGINE.idle - 1);
  });
  it('achteruit: versnelling -1', () => {
    expect(drive(() => [-3, -1], 0.5).at(-1).gear).toBe(-1);
  });
  it('engineTone: gas geven = luider en helderder dan gas los bij hetzelfde toerental', () => {
    const on = engineTone(3500, 1), off = engineTone(3500, 0);
    expect(on.gain).toBeGreaterThan(off.gain);
    expect(on.cutoff).toBeGreaterThan(off.cutoff * 1.8);
    expect(on.noise).toBeGreaterThan(off.noise);
    expect(engineTone(6000, 0).cutoff).toBeGreaterThan(engineTone(1000, 0).cutoff);
    expect(engineTone(3000, 0).fire).toBeCloseTo(100); // 4-cilinder: 2 ontstekingen per omwenteling
    expect(engineTone(ENGINE.redline, 1).gain).toBeLessThan(0.2);
  });
  it('tyreTone: stil bij stilstand, rolt aan met snelheid', () => {
    expect(tyreTone(0).gain).toBe(0);
    expect(tyreTone(20).gain).toBeGreaterThan(tyreTone(5).gain);
    expect(tyreTone(30).freq).toBeGreaterThan(tyreTone(5).freq);
  });
  it('skidGain: dwarsslip, handrem, harde rem; begrensd en stil bij stilstand', () => {
    expect(skidGain(0, false, 10)).toBe(0);
    expect(skidGain(0.8, false, 10)).toBe(0);
    expect(skidGain(3, false, 10)).toBeCloseTo(0.08);
    expect(skidGain(20, true, 20, true)).toBeLessThanOrEqual(0.2);
    expect(skidGain(0, true, 10)).toBeGreaterThan(0.06);
    expect(skidGain(0, true, 2)).toBe(0);
    expect(skidGain(0, false, 20, true)).toBeGreaterThan(0);
    expect(skidGain(5, true, 0.5)).toBe(0);
  });
  it('collisionGain: min(impact/10,1)*0.8', () => {
    expect(collisionGain(5)).toBeCloseTo(0.4);
    expect(collisionGain(50)).toBeCloseTo(0.8);
  });
  it('carillonGain: silent beyond 180 m, loudest at the tower', () => {
    expect(carillonGain(180)).toBe(0);
    expect(carillonGain(500)).toBe(0);
    expect(carillonGain(0)).toBeCloseTo(0.35);
    expect(carillonGain(90)).toBeCloseTo(0.175);
  });
  it('noteFrequency and melody', () => {
    expect(noteFrequency(69)).toBeCloseTo(440);
    expect(noteFrequency(81)).toBeCloseTo(880);
    expect(noteFrequency(67)).toBeCloseTo(392, 0);
    expect(MELODY).toHaveLength(8);
  });
  it('hourStrikes: 12-hour clock', () => {
    expect(hourStrikes(new Date(2026, 0, 1, 0))).toBe(12);
    expect(hourStrikes(new Date(2026, 0, 1, 15))).toBe(3);
    expect(hourStrikes(new Date(2026, 0, 1, 12))).toBe(12);
  });
  it('shouldCrash: threshold and cooldown', () => {
    expect(shouldCrash(0.3, 10, 0)).toBe(false);
    expect(shouldCrash(5, 10.1, 10)).toBe(false);
    expect(shouldCrash(5, 10.3, 10)).toBe(true);
  });
});
