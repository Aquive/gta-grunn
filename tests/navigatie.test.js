import { describe, it, expect } from 'vitest';
import { walkingRoute, walkingDirections, nextBend } from '../src/lib/walkingRoute.js';
import { createWalkGrid, clearPath } from '../src/lib/walkGrid.js';
import { Path, approach } from '../src/lib/routes.js';
import { locationLink, linkedView, copyLocation } from '../src/lib/locationLink.js';
import { returnPoints, usableReturn } from '../src/lib/returnPoint.js';
import { galleryCamera } from '../src/lib/galleryCamera.js';
import { loadLook, lookRates, nextLookStep, LOOK_KEY } from '../src/lib/cameraLook.js';
import { PROGRESS_CATEGORIES, describeSaved, savedValue, clearCategory } from '../src/lib/localProgress.js';
import { createWalkTipState, firstVisit, walkTipText, flightTipText } from '../src/lib/walkTips.js';
import { formatDistance, bendText, routeLine, hasArrived, createTourRun } from '../src/lib/navigation.js';
import { WANDELROUTES, playableTours, tourLength } from '../src/lib/wandelroutes.js';
import { LANDMARKS } from '../src/lib/verkenLandmarks.js';

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
// Wereld 60 × 40 m met een muur op x = 30 en één opening bij z 5..8.
const wall = (x, z) => !(x > 29 && x < 31 && !(z > 5 && z < 8));
const mkNav = (open = wall) => createWalkGrid({ open, bounds: [0, 0, 60, 40], step: 1 });
const solve = (nav, a, b) => { const g = walkingRoute(nav, a, b); let r; do { r = g.next(); } while (!r.done); return r.value; };

describe('walkingRoute (port van leuven.site)', () => {
  it('zoekt een pad door de opening in de muur', () => {
    const path = solve(mkNav(), { x: 5, z: 30 }, { x: 55, z: 30 });
    expect(path).toBeTruthy();
    expect(path[path.length - 1]).toEqual({ x: 55, z: 30 });
    const gap = path.find((p) => p.x > 28 && p.x < 32);
    expect(gap === undefined || (gap.z > 4.5 && gap.z < 8.5)).toBe(true);
    // geen enkel segment door de muur
    for (let i = 1; i < path.length; i++) expect(clearPath(mkNav(), path[i - 1], path[i])).toBe(true);
  });
  it('geeft niets terug als start of doel dicht is', () => {
    expect(solve(mkNav(), { x: 30, z: 20 }, { x: 55, z: 30 })).toBeUndefined();
  });
  it('geeft niets terug zonder verbinding en stopt bij de zoekgrens', () => {
    const dicht = mkNav((x) => !(x > 29 && x < 31));
    const g = walkingRoute(dicht, { x: 5, z: 20 }, { x: 55, z: 20 }, 500);
    let r; do { r = g.next(); } while (!r.done);
    expect(r.value).toBeUndefined();
  });
  it('walkingDirections levert afstand en volgt de speler', () => {
    const nav = mkNav(), dir = walkingDirections(), target = { x: 55, z: 30 };
    let d;
    for (let i = 0; i < 400 && !d; i++) d = dir(nav, { x: 5, z: 30 }, target);
    expect(d).toBeTruthy();
    expect(d.metres).toBeGreaterThan(50);
    const bend = nextBend({ x: 5, z: 30 }, d);
    expect(bend === undefined || ['Rechts', 'Links', 'Keer om'].includes(bend.direction)).toBe(true);
  });
  it('nextBend meldt rechts en links op de noord-op-kaart', () => {
    // pad oost → dan zuid (z neemt toe) = rechtsaf op de kaart
    expect(nextBend({ x: 0, z: 0 }, { path: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }], next: 1 })).toEqual({ direction: 'Rechts', metres: 10 });
    expect(nextBend({ x: 0, z: 0 }, { path: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: -10 }], next: 1 })).toEqual({ direction: 'Links', metres: 10 });
  });
});

describe('walkGrid', () => {
  it('index/point zijn elkaars inverse en nearest vindt open grond', () => {
    const nav = mkNav();
    const c = nav.index({ x: 12.3, z: 4.7 });
    expect(nav.index(nav.point(c))).toBe(c);
    const p = nav.nearest({ x: 30, z: 20 });
    expect(nav.positionOpen(p)).toBe(true);
  });
  it('move blijft staan bij een muur', () => {
    const nav = mkNav(), end = { x: 28, z: 20 };
    nav.move(end, 4, 0);
    expect(end.x).toBe(28);
    nav.move(end, -2, 0);
    expect(end.x).toBe(26);
  });
});

describe('Path (routes.ts)', () => {
  it('booglengte, positie en dichtstbijzijnde punt', () => {
    const p = new Path([[0, 0], [10, 0], [10, 10]]);
    expect(p.length).toBe(20);
    expect(p.at(5).x).toBeCloseTo(5);
    expect(p.at(15).z).toBeCloseTo(5);
    expect(p.nearest({ x: 12, z: 5 })).toEqual({ at: 15, distance: 2 });
  });
  it('approach remt voor een halte', () => {
    expect(approach(0, 5, 0.1).travel).toBe(0);
    expect(approach(100, 0, 0.1).speed).toBeGreaterThan(0);
  });
});

describe('locationLink', () => {
  it('maakt ?x=&z=&h= (+ time/date) en neemt niets anders mee', () => {
    const u = new URL(locationLink('https://spel.example/pad?geheim=1#frag', { x: 12.345, z: -6.78, heading: 1.2345, hours: 21.5, date: '2026-06-23' }));
    expect(u.origin + u.pathname).toBe('https://spel.example/');
    expect([...u.searchParams.keys()]).toEqual(['x', 'z', 'h', 'time', 'date']);
    expect(u.searchParams.get('x')).toBe('12.3');
    expect(u.searchParams.get('time')).toBe('21:30');
    expect(u.hash).toBe('');
  });
  it('accepteert devState-vorm (h) en slaat een ongeldige datum over', () => {
    const u = new URL(locationLink('https://a.b', { x: 1, z: 2, h: 3, date: 'morgen' }));
    expect(u.searchParams.get('h')).toBe('3');
    expect(u.searchParams.has('date')).toBe(false);
  });
  it('leest een gelinkte plek terug', () => {
    expect(linkedView(new URLSearchParams('x=1.5&z=-2&h=0.5'))).toEqual({ x: 1.5, z: -2, heading: 0.5 });
    expect(linkedView(new URLSearchParams('x=1'))).toBeUndefined();
  });
  it('copyLocation valt terug zonder klembord', async () => {
    expect((await copyLocation('u', { writeText: async () => {} })).ok).toBe(true);
    expect((await copyLocation('u', { writeText: async () => { throw new Error('nee'); } })).ok).toBe(false);
    expect((await copyLocation('u', undefined)).ok).toBe(false);
  });
});

describe('returnPoint', () => {
  it('bewaart, leest terug, wist en negeert rommel', () => {
    const s = memory();
    const a = returnPoints(() => s);
    expect(a.saved).toBeUndefined();
    a.remember({ x: 10, z: 20, yaw: 1, foot: true });
    const b = returnPoints(() => s);
    expect(b.saved).toEqual({ x: 10, z: 20, yaw: 1, foot: true });
    b.clear();
    const c = returnPoints(() => s);
    expect(c.saved).toBeUndefined();
    expect(c.disabled).toBe(true);
    s.setItem('gta-grun.terugkeer.v1', '{kapot');
    expect(returnPoints(() => s).saved).toBeUndefined();
    s.setItem('gta-grun.terugkeer.v1', JSON.stringify({ x: 1e9, z: 0, yaw: 0 }));
    expect(returnPoints(() => s).saved).toBeUndefined();
  });
  it('usableReturn eist het speelgebied', () => {
    expect(usableReturn({ x: 1, z: 1 }, () => true)).toBe(true);
    expect(usableReturn({ x: 1, z: 1 }, () => false)).toBe(false);
    expect(usableReturn(undefined, () => true)).toBe(false);
  });
});

describe('galleryCamera', () => {
  it('blijft 0 op vlakke grond en dempt een sprong in vloerhoogte niet door', () => {
    const cam = galleryCamera();
    expect(cam(0, 0.016)).toBe(0);
    for (let i = 0; i < 30; i++) expect(Math.abs(cam(0, 0.016))).toBeLessThan(1e-9);
  });
  it('volgt een stijgende trap met beperkte vertraging en reset bij een grote sprong', () => {
    const cam = galleryCamera();
    let level = 0, off = 0;
    for (let i = 0; i < 60; i++) { level += 0.01; off = cam(level, 0.016); }
    expect(Math.abs(off)).toBeLessThan(0.1);
    expect(cam(level + 5, 0.016)).toBe(0);
  });
});

describe('cameraLook', () => {
  it('standaard 100 %, bewaard waarde en ongeldige waarde', () => {
    expect(loadLook(() => memory())).toEqual({ sensitivity: 100, invert: false });
    const s = memory(); s.setItem(LOOK_KEY, JSON.stringify({ sensitivity: 150, invert: true }));
    expect(loadLook(() => s)).toEqual({ sensitivity: 150, invert: true });
    s.setItem(LOOK_KEY, JSON.stringify({ sensitivity: 5000 }));
    expect(loadLook(() => s).sensitivity).toBe(100);
  });
  it('100 % = de huidige gevoeligheid (0,004), omkeren spiegelt verticaal', () => {
    expect(lookRates({ sensitivity: 100, invert: false })).toEqual({ horizontal: 0.004, verticalScale: 1 });
    expect(lookRates({ sensitivity: 50, invert: true }).verticalScale).toBe(-1);
  });
  it('nextLookStep loopt rond', () => {
    expect(nextLookStep(100)).toBe(150);
    expect(nextLookStep(250)).toBe(25);
  });
});

describe('localProgress', () => {
  it('wist alleen de sleutels van het gekozen onderdeel', () => {
    const s = memory(); s.setItem('gta-grun.verken.ontdekt', '["a","b"]'); s.setItem('gta-groningen.highscores', '[1]');
    const cat = PROGRESS_CATEGORIES.find(([l]) => l === 'Ontdekte plekken');
    expect(describeSaved(savedValue(cat, s).key, savedValue(cat, s).value)).toBe('Bewaard · 2');
    clearCategory(cat, s);
    expect(savedValue(cat, s)).toBeUndefined();
    expect(s.getItem('gta-groningen.highscores')).toBe('[1]');
  });
  it('beschadigde waarde is onleesbaar maar wisbaar', () => {
    expect(describeSaved('x', '{kapot')).toBe('Onleesbaar');
  });
});

describe('walkTips', () => {
  it('eerste bezoek zonder vlag en zonder ontdekte plekken', () => {
    const s = memory();
    expect(firstVisit(() => s)).toBe(true);
    s.setItem('gta-grun.verken.ontdekt', '["x"]');
    expect(firstVisit(() => s)).toBe(false);
  });
  it('stappen: 1,2 m lopen, dan kijkrichting > 0,21 rad, dan klaar', () => {
    const st = createWalkTipState();
    st.update(0.5, 0); expect(st.step).toBe(0);
    st.update(0.8, 0); expect(st.step).toBe(1);
    st.update(0, 0); st.update(0, 0.1); expect(st.step).toBe(1);
    st.update(0, 0.3); expect(st.step).toBe(2);
    st.advance(); expect(st.done).toBe(true);
    st.replay(); expect(st.step).toBe(0);
  });
  it('teksten', () => {
    expect(walkTipText(0)).toMatch(/W A S D/);
    expect(flightTipText()).toMatch(/Spatie/);
    expect(flightTipText(true)).toMatch(/LB/);
  });
});

describe('navigatieteksten', () => {
  it('afstanden', () => {
    expect(formatDistance(7)).toBe('7 m');
    expect(formatDistance(342)).toBe('340 m');
    expect(formatDistance(1234)).toBe('1,2 km');
  });
  it('aanwijzingen', () => {
    expect(bendText({ direction: 'Rechts', metres: 40 })).toBe('Rechtsaf over 40 m');
    expect(bendText({ direction: 'Links', metres: 25 })).toBe('Linksaf over 25 m');
    expect(bendText(undefined)).toBe('Rechtdoor');
  });
  it('regel te voet, zonder route en in de auto', () => {
    expect(routeLine({ name: 'Martinikerk', d: { metres: 210 }, bend: { direction: 'Links', metres: 30 }, straight: 150, onFoot: true, stopIndex: 0, stopCount: 1 })).toBe('Naar Martinikerk · nog 210 m (± 3 min) · Linksaf over 30 m');
    expect(routeLine({ name: 'X', straight: 150, onFoot: true, stopIndex: 1, stopCount: 4 })).toMatch(/2\/4 · route zoeken/);
    expect(routeLine({ name: 'X', straight: 1500, onFoot: false, stopIndex: 0, stopCount: 1 })).toBe('Naar X · 1,5 km in vogelvlucht');
  });
  it('aankomst en wandelroute-run', () => {
    expect(hasArrived({ x: 0, z: 0 }, { x: 10, z: 0 })).toBe(true);
    expect(hasArrived({ x: 0, z: 0 }, { x: 20, z: 0 })).toBe(false);
    expect(hasArrived({ x: 0, z: 0 }, { x: 20, z: 0, radius: 25 })).toBe(true);
    const run = createTourRun([{ name: 'a' }, { name: 'b' }]);
    expect(run.stop.name).toBe('a');
    expect(run.advance().name).toBe('b');
    expect(run.advance()).toBeNull();
  });
});

describe('wandelroutes', () => {
  const ids = new Set(LANDMARKS.map((l) => l.id));
  it('elke stop is een bestaand landmark en een route heeft minstens twee stops', () => {
    for (const t of WANDELROUTES) {
      expect(t.stops.length, t.id).toBeGreaterThanOrEqual(2);
      for (const s of t.stops) expect(ids.has(s), `${t.id}:${s}`).toBe(true);
    }
    expect(new Set(WANDELROUTES.map((t) => t.id)).size).toBe(WANDELROUTES.length);
  });
  it('playableTours laat ontbrekende landmarks weg en rekent de lengte', () => {
    const tours = playableTours(WANDELROUTES, LANDMARKS);
    expect(tours.length).toBe(WANDELROUTES.length);
    expect(tours[0].stops[0]).toHaveProperty('x');
    expect(tourLength(tours[0].stops)).toBeGreaterThan(100);
    expect(playableTours(WANDELROUTES, LANDMARKS.slice(0, 2))).toEqual([]);
  });
});
