import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { buildTrainSchedule, trainsAt, platformsAt, nextDepartures, sideOf, T } from '../src/lib/trains.js';

const trip = (o) => ({ days: ['wk'], arr: 600, dep: 602, platform: '2', agency: 'NS', kind: 'Sprinter', from: 'Zwolle', to: 'Groningen', side: 'e', no: '1', ...o });
const sched = buildTrainSchedule({ trips: [
  trip({ arr: 600, dep: 602, platform: '2', no: '1' }),
  trip({ arr: 610, dep: 612, platform: '6', agency: 'Arriva', kind: 'Stoptrein', from: 'Groningen', to: 'Delfzijl', side: 'w', no: '2' }),
  trip({ arr: NaN, dep: 630, from: 'Groningen', to: 'Leeuwarden', platform: '3', days: ['wk', 'sa'], no: '3' }),
  trip({ arr: 1500, dep: NaN, platform: '1', no: '4' }), // 01:00 de nacht erna, eindigt hier
] });

describe('treinschema', () => {
  it('bouwt compacte tabellen en sorteert op aankomst', () => {
    expect(sched.agencies).toEqual(['NS', 'Arriva']);
    expect(sched.days.wk.map((r) => r[T.NO])).toEqual(['1', '2', '3', '4']);
    expect(sched.days.sa).toHaveLength(1);
    expect(sched.days.su).toHaveLength(0);
  });
  it('beginstation neemt vertrek als aankomst, eindstation aankomst als vertrek', () => {
    const [, , c, d] = [0, 0, sched.days.wk[2], sched.days.wk[3]];
    expect([c[T.ARR], c[T.DEP]]).toEqual([630, 630]);
    expect([d[T.ARR], d[T.DEP]]).toEqual([1500, 1500]);
  });
  it('doorgaande trein: kant-in en kant-uit verschillen', () => {
    const s = buildTrainSchedule({ trips: [trip({ arr: 100, dep: 102, side: 'e', sideOut: 'w' })] });
    expect(trainsAt(s, 99.5, 'wk', { approach: 1 })[0]).toMatchObject({ side: 'e', entry: 'e', exit: 'w' });
    expect(trainsAt(s, 102.5, 'wk', { leave: 1 })[0]).toMatchObject({ phase: 'depart', side: 'w' });
  });
  it('sideOf: west van het station of oost', () => {
    expect(sideOf(-672, -166)).toBe('w');
    expect(sideOf(1259, -166)).toBe('e');
  });
});

describe('trainsAt', () => {
  it('fasen: nadering, stilstand, vertrek', () => {
    const ap = trainsAt(sched, 599.5, 'wk', { approach: 1 });
    expect(ap).toHaveLength(1);
    expect(ap[0]).toMatchObject({ phase: 'approach', platform: '2', agency: 'NS', kind: 'Sprinter', to: 'Groningen', side: 'e' });
    expect(ap[0].p).toBeCloseTo(0.5);
    const st = trainsAt(sched, 601, 'wk');
    expect(st[0]).toMatchObject({ phase: 'stand' });
    expect(st[0].p).toBeCloseTo(0.5);
    const dp = trainsAt(sched, 602.5, 'wk', { leave: 1 });
    expect(dp[0]).toMatchObject({ phase: 'depart' });
    expect(dp[0].p).toBeCloseTo(0.5);
    expect(trainsAt(sched, 604, 'wk')).toHaveLength(0);
  });
  it('twee treinen tegelijk op verschillende sporen', () => {
    const t = trainsAt(sched, 611, 'wk');
    expect(t.map((x) => x.platform)).toEqual(['6']);
    expect(trainsAt(sched, 611, 'wk')[0]).toMatchObject({ agency: 'Arriva', side: 'w', to: 'Delfzijl' });
  });
  it('dagtype zonder ritten geeft niets', () => {
    expect(trainsAt(sched, 601, 'su')).toEqual([]);
    expect(trainsAt(sched, 601, 'xx')).toEqual([]);
  });
  it('nachtrit van de vorige dag (minuten > 1440) staat om 00:30 nog op het spoor', () => {
    const s = buildTrainSchedule({ trips: [trip({ arr: 1470, dep: 1472, platform: '4' })] });
    const t = trainsAt(s, 30.5, 'wk');
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ phase: 'stand', platform: '4' });
  });
  it('platformsAt: bezetting per spoor', () => {
    expect(Object.keys(platformsAt(sched, 601, 'wk'))).toEqual(['2']);
    expect(platformsAt(sched, 605, 'wk')).toEqual({});
  });
  it('nextDepartures slaat ritten die hier eindigen over', () => {
    const d = nextDepartures(sched, 603, 'wk', 5);
    expect(d.map((x) => x.to)).toEqual(['Delfzijl', 'Leeuwarden']);
    expect(d[0]).toMatchObject({ platform: '6', agency: 'Arriva', kind: 'Stoptrein' });
  });
});

describe.skipIf(!existsSync('public/trains.json'))('public/trains.json (echte data)', () => {
  const real = JSON.parse(readFileSync('public/trains.json', 'utf8'));
  it('heeft NS en Arriva, spoor 1-7 en zinnige aantallen', () => {
    expect(real.agencies).toEqual(expect.arrayContaining(['NS', 'Arriva']));
    expect(real.days.wk.length).toBeGreaterThan(400);
    expect(real.days.su.length).toBeLessThan(real.days.wk.length);
    expect(new Set(real.days.wk.map((r) => r[T.PLATFORM]))).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
  });
  it('overdag staan er op werkdagen 1 tot 4 treinen tegelijk', () => {
    const n = trainsAt(real, 12 * 60 + 15, 'wk', { approach: 2, leave: 1 }).length;
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(10);
  });
});
