import { describe, it, expect } from 'vitest';
import { LANDMARKS } from '../src/lib/verkenLandmarks.js';
import { STRINGS, t } from '../src/strings.js';
import {
  vliegtuigMode, nextDelay, canFly, planRoute, routeAt, minTurnRadius, MIN_RADIUS, SPEED, ALT_MIN, ALT_MAX, bankFor, dopplerRate, propGain,
  TEKSTEN, conditionsOf, pickBanner, varsOf, bannerLength, bannerGeometryData, triangleNormal, routeTargets, BANNER_MIN, BANNER_MAX, ROPE, PLAATSEN,
} from '../src/lib/vliegtuig.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const targets = routeTargets(LANDMARKS);
const tr = (k, v) => t(k, v, 'nl');

describe('modus en planning', () => {
  it('url-parameter', () => {
    expect(vliegtuigMode('?vliegtuig=0')).toBe('uit');
    expect(vliegtuigMode('?vliegtuig=1')).toBe('nu');
    expect(vliegtuigMode('')).toBe('auto');
  });
  it('volgende vlucht over 3-6 minuten', () => {
    for (let i = 0; i < 50; i++) { const d = nextDelay(Math.random); expect(d).toBeGreaterThanOrEqual(180); expect(d).toBeLessThanOrEqual(360); }
    expect(nextDelay(() => 0, true)).toBe(120);
  });
  it('alleen overdag, droog en weinig wind (tenzij geforceerd)', () => {
    expect(canFly({ hours: 12, weather: 'droog' })).toBe(true);
    expect(canFly({ hours: 23, weather: 'droog' })).toBe(false);
    expect(canFly({ hours: 5, weather: 'droog' })).toBe(false);
    expect(canFly({ hours: 12, weather: 'regen', rain: 0.8 })).toBe(false);
    expect(canFly({ hours: 12, weather: 'buien' })).toBe(false);
    expect(canFly({ hours: 12, weather: 'droog', wind: 0.9 })).toBe(false);
    expect(canFly({ hours: 3, weather: 'regen', forced: true })).toBe(true);
  });
});

describe('route', () => {
  it('routedoelen: genoeg herkenbare plekken met zinsnaam', () => {
    expect(targets.length).toBeGreaterThanOrEqual(15);
    for (const k of ['martinitoren', 'grotemarkt', 'forum', 'paviljoen']) expect(targets.some((x) => x.id === k), k).toBe(true);
  });
  it('vloeiend (bochtstraal), hoogte 120-250 m, komt langs de plek bij de speler', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = seeded(seed), player = { x: (rng() - 0.5) * 1200, z: (rng() - 0.5) * 1200 };
      const r = planRoute({ targets, player, rng });
      expect(minTurnRadius(r), `seed ${seed}`).toBeGreaterThanOrEqual(MIN_RADIUS - 1);
      expect(r.length).toBeGreaterThan(1500);
      expect(r.stops.length).toBeGreaterThanOrEqual(1);
      expect(r.stops.length).toBeLessThanOrEqual(4);
      let near = Infinity;
      for (let s = 0; s <= r.length; s += 20) {
        const p = routeAt(r, s);
        expect(p.y).toBeGreaterThanOrEqual(ALT_MIN); expect(p.y).toBeLessThanOrEqual(ALT_MAX);
        near = Math.min(near, Math.hypot(p.x - r.focus.x, p.z - r.focus.z));
      }
      expect(near, `seed ${seed}`).toBeLessThan(40);
    }
  });
  it('de plek bij de speler is de focus', () => {
    const r = planRoute({ targets, player: { x: 103, z: 26 }, rng: seeded(3) });
    expect(r.focus.id).toBe('martinitoren');
  });
  it('routeAt: begin ver weg, einde gemarkeerd, koers volgt het pad', () => {
    const r = planRoute({ targets, player: { x: 50, z: 86 }, rng: seeded(7) });
    const a = routeAt(r, 0), b = routeAt(r, r.length + 1), m = routeAt(r, 400), m2 = routeAt(r, 440);
    expect(Math.hypot(a.x - r.focus.x, a.z - r.focus.z)).toBeGreaterThan(800);
    expect(b.done).toBe(true); expect(a.done).toBe(false);
    const dir = Math.atan2(m2.x - m.x, m2.z - m.z), d = Math.atan2(Math.sin(dir - m.heading), Math.cos(dir - m.heading));
    expect(Math.abs(d)).toBeLessThan(0.15);
  });
  it('rolhoek begrensd en neemt met kromming toe', () => {
    expect(bankFor(0)).toBe(0);
    expect(bankFor(1 / 200)).toBeGreaterThan(0.05);
    expect(bankFor(1)).toBeLessThanOrEqual(0.5);
    expect(bankFor(-1 / 200)).toBeLessThan(0);
    expect(SPEED).toBeGreaterThan(25);
  });
});

describe('geluid', () => {
  it('doppler: nadert = hoger, verwijdert = lager, dwars = ongewijzigd', () => {
    const p = { x: 0, y: 150, z: 0 };
    expect(dopplerRate(p, { x: 0, y: 0, z: 38 }, { x: 0, y: 0, z: 500 })).toBeGreaterThan(1.05);
    expect(dopplerRate(p, { x: 0, y: 0, z: 38 }, { x: 0, y: 0, z: -500 })).toBeLessThan(0.95);
    expect(dopplerRate(p, { x: 0, y: 0, z: 38 }, { x: 500, y: 150, z: 0 })).toBeCloseTo(1, 2);
  });
  it('gain zacht en valt met de afstand', () => {
    expect(propGain(0)).toBeLessThan(0.1);
    expect(propGain(100)).toBeGreaterThan(propGain(400));
    expect(propGain(3000)).toBeLessThan(0.002);
  });
});

describe('teksten', () => {
  const nlKeys = Object.keys(STRINGS.nl).filter((k) => k.startsWith('vt.'));
  const ctx0 = { mode: 'car', minutes: 12, kmh: 90, hours: 12.5, score: 450, explored: 4, total: 36, weather: 'droog', plaats: 'de Martinitoren' };
  it('minstens 40 teksten, allemaal in strings.js (nl), geen dubbele sleutels', () => {
    expect(TEKSTEN.length).toBeGreaterThanOrEqual(40);
    expect(new Set(TEKSTEN.map((e) => e.key)).size).toBe(TEKSTEN.length);
    for (const e of TEKSTEN) expect(STRINGS.nl[e.key], e.key).toBeTruthy();
    expect(nlKeys.sort()).toEqual(TEKSTEN.map((e) => e.key).sort());
  });
  it('Gronings (gn) alleen voor bestaande sleutels en met dezelfde variabelen', () => {
    for (const k of Object.keys(STRINGS.gn).filter((x) => x.startsWith('vt.'))) {
      expect(STRINGS.nl[k], k).toBeTruthy();
      expect([...STRINGS.gn[k].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), k).toEqual([...STRINGS.nl[k].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort());
    }
  });
  it('elke tekst: ingevuld, kort genoeg, geen kwetsende of persoonlijke woorden', () => {
    const bad = /(dom|stom|lelijk|dik|idioot|kanker|tering|mongool|homo|neger|jood|moslim|verstappen)/i;
    for (const lang of ['nl', 'gn']) for (const e of TEKSTEN) {
      const txt = t(e.key, varsOf(ctx0), lang);
      expect(txt, e.key).not.toMatch(/\{\w+\}/);
      expect(txt.length, e.key).toBeLessThanOrEqual(52);
      expect(txt, e.key).not.toMatch(bad);
    }
  });
  it('voorwaarden: auto-teksten alleen in de auto, wandel-teksten alleen te voet', () => {
    expect(conditionsOf(ctx0).has('car')).toBe(true);
    expect(conditionsOf({ ...ctx0, mode: 'foot' }).has('car')).toBe(false);
    for (let i = 0; i < 80; i++) {
      const k = pickBanner({ ...ctx0, mode: 'foot', explored: 0 }, { rng: seeded(i + 1), tr }).key;
      const need = TEKSTEN.find((e) => e.key === k).need ?? [];
      expect(need.includes('car') || need.includes('bike') || need.includes('boat'), k).toBe(false);
    }
    for (let i = 0; i < 80; i++) {
      const k = pickBanner({ ...ctx0, mode: 'car' }, { rng: seeded(i + 1), tr }).key;
      expect((TEKSTEN.find((e) => e.key === k).need ?? []).includes('foot'), k).toBe(false);
    }
  });
  it('tijd, score, ontdekt en weer sturen de selectie', () => {
    const c = conditionsOf({ ...ctx0, hours: 12, score: 0, explored: 0, weather: 'regen', minutes: 3 });
    expect(c.has('lunch') && c.has('noscore') && c.has('newbie') && c.has('rain') && !c.has('dry') && !c.has('long')).toBe(true);
    const d = conditionsOf({ ...ctx0, hours: 8, minutes: 45 });
    expect(d.has('morning') && d.has('long') && d.has('vlong') && d.has('fast') && d.has('score')).toBe(true);
  });
  it('contextuele teksten wegen zwaarder en recente keren niet terug', () => {
    const counts = {};
    for (let i = 0; i < 400; i++) { const k = pickBanner(ctx0, { rng: seeded(i * 7 + 1), tr }).key; counts[k] = (counts[k] ?? 0) + 1; }
    expect(Object.keys(counts).length).toBeGreaterThan(15);
    const recent = TEKSTEN.map((e) => e.key).filter((k) => k !== 'vt.moi');
    expect(pickBanner({ ...ctx0, mode: 'foot', explored: 0, minutes: 1, score: 0 }, { rng: seeded(2), tr, recent }).key).toBe('vt.moi');
  });
  it('variabelen en plaatsnaam komen in de tekst', () => {
    const b = pickBanner(ctx0, { rng: () => 0, tr: (k, v) => `${k}|${v.min}|${v.plaats}|${v.tijd}` });
    expect(b.text).toContain('de Martinitoren'); expect(b.text).toContain('12:30');
    expect(tr('vt.rondjes', varsOf({ minutes: 14.6 }))).toContain('15 minuten');
    expect(Object.values(PLAATSEN).every((n) => /^(de|het|De) /.test(n))).toBe(true);
  });
});

describe('banner', () => {
  it('lengte past zich aan de tekst aan, binnen grenzen', () => {
    expect(bannerLength(300, 130)).toBeGreaterThanOrEqual(BANNER_MIN);
    expect(bannerLength(1e5, 130)).toBe(BANNER_MAX);
    expect(bannerLength(2400, 130)).toBeGreaterThan(bannerLength(1200, 130));
  });
  it('geometrie: voorkant kijkt naar -x, achterkant naar +x, uv gespiegeld, kabel dun', () => {
    const d = bannerGeometryData(50, 20), n = d.index.length / 3;
    expect(triangleNormal(d.pos, d.index, 0)[0]).toBeLessThan(0);
    expect(triangleNormal(d.pos, d.index, n / 2)[0]).toBeGreaterThan(0);
    expect(d.pos.length / 3).toBe(d.uv.length / 2);
    expect(d.aS.length).toBe(d.pos.length / 3);
    expect(Math.max(...d.pos.filter((_, i) => i % 3 === 2).map(Math.abs))).toBeCloseTo(ROPE + 50, 5);
    // eerste kolom van de voorkant (kabel): dun
    const ys = []; for (let i = 0; i < 4; i++) ys.push(d.pos[i * 3 + 1]);
    expect(Math.max(...ys.map(Math.abs))).toBeLessThan(0.1);
    // voorkant: staart (u) = 0, vliegtuigkant = 1; achterkant omgekeerd
    const tailIdxFront = (d.pos.length / 3 / 2 - 1), tailIdxBack = d.pos.length / 3 - 1;
    expect(d.uv[tailIdxFront * 2]).toBeCloseTo(0, 5);
    expect(d.uv[tailIdxBack * 2]).toBeCloseTo(1, 5);
  });
});

describe('Diepenring als routeplek', () => {
  it('staat tussen de routedoelen', () => {
    const d = routeTargets(LANDMARKS).find((x) => x.id === 'diepenring');
    expect(d).toMatchObject({ name: 'de Diepenring' });
    expect(Number.isFinite(d.x) && Number.isFinite(d.z)).toBe(true);
  });
});
