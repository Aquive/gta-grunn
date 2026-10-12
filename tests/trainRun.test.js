import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { trackRoutes, pointAt, stopHead } from '../src/lib/trainTrack.js';
import {
  approachDist, approachTime, departDist, departTime, stockFor, consistFor, planTrains, activeTrains, trainHead, carPoses, runLegs, STAND_REAL, MOTION,
} from '../src/lib/trainRun.js';
import { T } from '../src/lib/trains.js';

const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url)));
const schedule = JSON.parse(readFileSync(new URL('../public/trains.json', import.meta.url)));
const routes = trackRoutes(city.railways);

describe('rijdynamiek', () => {
  it('aanrijden en optrekken zijn elkaars inverse en monotoon', () => {
    for (const d of [5, 100, 278, 600]) {
      expect(approachDist(approachTime(d))).toBeCloseTo(d, 6);
      expect(departDist(departTime(d))).toBeCloseTo(d, 6);
    }
    expect(approachDist(0)).toBe(0);
    expect(approachDist(10)).toBeLessThan(approachDist(20));
  });
  it('snelheid bij aankomst 0, daarvoor hooguit v', () => {
    const v = (t) => (approachDist(t + 0.01) - approachDist(t)) / 0.01;
    expect(v(0)).toBeLessThan(0.1);
    expect(v(100)).toBeCloseTo(MOTION.v, 3);
  });
});

describe('materieel', () => {
  it('type uit vervoerder en treinsoort', () => {
    expect(stockFor('Arriva', 'Stoptrein')).toBe('gtw');
    expect(stockFor('Arriva', 'Sneltrein')).toBe('spurt');
    expect(stockFor('NS', 'Sprinter')).toBe('sng');
    expect(stockFor('NS', 'Intercity')).toBe('icng');
  });
  it('kleuren: NS geel/blauw, Arriva turquoise', () => {
    expect(consistFor({ agency: 'NS', kind: 'Intercity', no: '1' }).colors.a).toBe('#ffc917');
    expect(consistFor({ agency: 'Arriva', kind: 'Stoptrein', no: '1' }).colors.a).toBe('#19b3bf');
  });
  it('koppen voor- en achteraan, GTW met aandrijfmodule, deterministisch per treinnummer', () => {
    const c = consistFor({ agency: 'Arriva', kind: 'Stoptrein', no: '37812' });
    expect(c.cars[0].kind).toBe('cab');
    expect(c.cars[c.cars.length - 1].kind).toBe('cab');
    expect(c.cars.some((x) => x.kind === 'module')).toBe(true);
    expect(consistFor({ agency: 'Arriva', kind: 'Stoptrein', no: '37812' })).toEqual(c);
  });
  it('perron begrenst de lengte: ICNG past altijd op het perron (min. één stel)', () => {
    for (let i = 0; i < 40; i++) {
      const long = consistFor({ agency: 'NS', kind: 'Intercity', no: String(500 + i) }, 150);
      expect(long.length).toBeLessThanOrEqual(140);
    }
    const nos = Array.from({ length: 60 }, (_, i) => String(3000 + i));
    expect(Math.max(...nos.map((no) => consistFor({ agency: 'NS', kind: 'Intercity', no }, 400).cars.length))).toBe(8);
  });
});

describe('plan op het echte schema', () => {
  const plan = planTrains(schedule, routes, { rate: 1 });
  it('elke dag tientallen ritten op elk dagtype, alleen bestaande sporen', () => {
    for (const d of ['wk', 'sa', 'su']) {
      expect(plan.days[d].length).toBeGreaterThan(30);
      for (const r of plan.days[d]) expect(routes[r[T.PLATFORM]]).toBeDefined();
    }
  });
  it('vertrek blijft de GTFS-tijd (bord klopt); standtijd minstens STAND_REAL s', () => {
    const orig = new Map(schedule.days.wk.map((r) => [r[T.NO], r]));
    for (const r of plan.days.wk) {
      const o = orig.get(r[T.NO]);
      if (schedule.places[o[T.TO]] !== 'Groningen') expect(r[T.DEP]).toBe(o[T.DEP]);
      expect(r[T.DEP] - r[T.ARR]).toBeGreaterThanOrEqual(STAND_REAL * plan.rate - 1e-9);
    }
  });
  it('kopsporen 4-7 rijden alleen via de oostkant', () => {
    for (const r of plan.days.wk) if (['4', '5', '6', '7'].includes(r[T.PLATFORM])) expect([r[T.SIDE], r[T.EXIT]]).toEqual([1, 1]);
  });
  it('nooit twee treinen tegelijk op hetzelfde stuk spoor binnen het speelgebied (afstand tussen alle bakken > 3 m)', () => {
    for (let m = 300; m < 1440; m += 0.5) {
      const pts = [];
      activeTrains(plan, m, 'wk').forEach((t, k) => {
        const h = trainHead(t, routes[t.platform], m, plan.rate);
        if (!h) return;
        for (let s = 0; s <= h.consist.length; s += 4) { const p = pointAt(h.path, h.s - h.dir * s); if (p[0] > -699 && p[1] < 1062) pts.push([p[0], p[1], k]); }
      });
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        if (pts[i][2] === pts[j][2]) continue;
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < 3) throw new Error(`botsing op minuut ${m} bij ${pts[i].slice(0, 2).map(Math.round)}`);
      }
    }
  });
  it('op een doordeweekse ochtend staan of rijden er treinen (08:00-09:00)', () => {
    let seen = 0, standing = 0;
    for (let m = 480; m < 540; m += 1) {
      const vis = activeTrains(plan, m, 'wk').filter((t) => trainHead(t, routes[t.platform], m, plan.rate));
      seen += vis.length; standing += vis.filter((t) => t.phase === 'stand').length;
    }
    expect(seen / 60).toBeGreaterThan(3);
    expect(standing).toBeGreaterThan(0);
  });
  it('middernacht: nachtritten van gisteren lopen door na 00:00 met het schema van gisteren', () => {
    const late = plan.days.sa.filter((r) => r[T.ARR] >= 1440);
    const zs = plan.days.su.filter((r) => r[T.ARR] >= 1440);
    if (!late.length) return; // geen nachtritten in deze feed
    const r = late[0], m = r[T.ARR] - 1440 + 0.5;
    const nos = activeTrains(plan, m, 'su', 'sa').map((t) => t.no);
    expect(nos).toContain(r[T.NO]);
    for (const z of zs) if (!late.some((l) => l[T.NO] === z[T.NO])) expect(nos).not.toContain(z[T.NO]);
  });
});

describe('positie op tijd', () => {
  const plan = planTrains(schedule, routes, { rate: 1 });
  const row = plan.days.wk.find((r) => r[T.PLATFORM] === '2' && r[T.SIDE] === 0 && r[T.EXIT] === 1);
  const train = (m) => activeTrains(plan, m, 'wk').find((t) => t.no === row[T.NO]);
  it('nadert, staat aan het perron, vertrekt verder in dezelfde richting', () => {
    const r = routes['2'];
    const a = trainHead(train(row[T.ARR] - 10), r, row[T.ARR] - 10), b = trainHead(train(row[T.ARR] - 2), r, row[T.ARR] - 2);
    expect(a.dir).toBe(1);
    expect(b.s).toBeGreaterThan(a.s);
    const st = trainHead(train(row[T.ARR] + 1), r, row[T.ARR] + 1);
    expect(st.s).toBeCloseTo(stopHead(r, 1, st.consist.length));
    const d = trainHead(train(row[T.DEP] + 10), r, row[T.DEP] + 10);
    expect(d.s).toBeGreaterThan(st.s);
  });
  it('kopmaken (in en uit aan de oostkant): de staart wordt de kop', () => {
    const rr = plan.days.wk.find((x) => x[T.PLATFORM] === '6');
    const t = activeTrains(plan, rr[T.DEP] + 5, 'wk').find((x) => x.no === rr[T.NO]);
    const h = trainHead(t, routes['6'], rr[T.DEP] + 5);
    const L = runLegs(routes['6'], 'e', 'e', h.consist.length);
    expect(h.dir).toBe(1);
    expect(L.start).toBeCloseTo(stopHead(routes['6'], -1, h.consist.length) + h.consist.length);
  });
  it('bakken achter elkaar langs het spoor, koppen naar buiten', () => {
    const r = routes['3'], c = consistFor({ agency: 'Arriva', kind: 'Stoptrein', no: '37812' });
    const p = runLegs(r, 'w', 'e', c.length).pin;
    const poses = carPoses(p, 200, 1, c.cars);
    expect(poses).toHaveLength(c.cars.length);
    for (let i = 1; i < poses.length; i++) expect(poses[i].x).toBeLessThan(poses[i - 1].x); // oostwaarts: kop het verst naar oost
    expect(poses[0].fx).toBeGreaterThan(0.9);
    expect(poses[poses.length - 1].fx).toBeLessThan(-0.9);
  });
});
