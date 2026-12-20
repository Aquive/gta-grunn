import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { unpackCity } from '../src/lib/cityPack.js';
import {
  sceneSpots, planRound, custPose, thiefPose, eventsBetween, flapOpen, nextGap, caught, begRaise, canGive, snackMode,
  reachHand, kneelHand, fleeHand, shrugHand, toWorld, headingTo, along, routeLength, angLerp, gevelFrame, ROUTES, PACE,
  REACH_HAND, CHEST_HAND, LAP_HAND, BEG_HAND, FACET_B, THEATRE, grabSpot, isBeggarHours, isCrowdHours, crowdSpots,
} from '../src/lib/snackcorner.js';

const spots = sceneSpots();
const near = (a, b, eps = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe('handen en assen', () => {
  it('reach: borst → automaat → borst', () => {
    expect(reachHand(0)).toEqual(CHEST_HAND);
    const mid = reachHand(0.5);
    near(mid.x, REACH_HAND.x); near(mid.y, REACH_HAND.y); near(mid.z, REACH_HAND.z);
    near(reachHand(1).z, CHEST_HAND.z);
  });
  it('kneel: schoot → beker naar voren', () => {
    expect(kneelHand(0)).toEqual(LAP_HAND);
    near(kneelHand(0.5).z, BEG_HAND.z);
  });
  it('shrug en flee spiegelen links/rechts', () => {
    expect(shrugHand(1, 0.3).x).toBeCloseTo(-shrugHand(-1, 0.3).x);
    expect(fleeHand(1, 0.25).y).not.toBeCloseTo(fleeHand(-1, 0.25).y); // tegenfase
    for (let i = 0; i < 10; i++) expect(fleeHand(1, i / 10).y).toBeGreaterThan(1.25); // armen boven de schouders
  });
  it('toWorld: modelvooruit (−z) = (sin h, −cos h), rechterhand (+x) rechts', () => {
    for (const h of [0, 1, -2.5]) {
      const f = toWorld({ x: 0, z: 0, heading: h }, { x: 0, y: 0, z: -1 });
      near(f.x, Math.sin(h)); near(f.z, -Math.cos(h));
      near(headingTo(f.x, f.z), Math.atan2(Math.sin(h), Math.cos(h)));
    }
    const r = toWorld({ x: 0, z: 0, heading: 0 }, { x: 1, y: 0, z: 0 }); // noord kijkend: rechts = oost
    near(r.x, 1); near(r.z, 0);
  });
  it('angLerp neemt de korte kant', () => {
    near(angLerp(3, -3, 0.5), Math.PI, 0.3);
  });
});

describe('plekken en routes', () => {
  const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url))));
  const inPoly = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) r = !r; } return r; };
  const inBuilding = (x, z) => city.buildings.some((b) => b.footprint && inPoly(x, z, b.footprint));
  const placements = JSON.parse(readFileSync(new URL('../public/models/placements.json', import.meta.url))).panden.find((p) => p.naam === 'gm-west');

  it('gevelassen kloppen met placements.json (gm34a-b en gm35-voor)', () => {
    for (const [knoop, def] of [['gm34a-b', FACET_B], ['gm35-voor', THEATRE]]) {
      const d = placements.delen.find((q) => q.knoop === knoop);
      near(d.anker[0], def.anker[0], 0.01); near(d.anker[1], def.anker[1], 0.01); near(d.richting, def.richting, 0.01); near(d.breedte, def.breedte, 0.01);
    }
    const f = gevelFrame(FACET_B);
    near(Math.hypot(f.n.x, f.n.z), 1); near(f.n.x * f.t.x + f.n.z * f.t.z, 0);
    expect(f.n.z).toBeLessThan(0); // gevel kijkt naar het noorden (Grote Markt)
  });
  it('alle plekken en routepunten liggen buiten gebouwen', () => {
    for (const k of ['stand', 'lurk', 'custFrom', 'thiefFrom', 'beggar']) expect(inBuilding(spots[k].x, spots[k].z), k).toBe(false);
    const g = grabSpot(spots); expect(inBuilding(g.x, g.z)).toBe(false);
    for (const r of ROUTES) for (let d = 0; d < routeLength(r); d += 1) { const p = along(r, d); expect(inBuilding(p.x, p.z), `${p.x},${p.z}`).toBe(false); }
  });
  it('bedelaar zit tegen het theater, uit de looproute, een paar meter van de snackbar', () => {
    const dWall = Math.hypot(spots.beggar.x - spots.stand.x, spots.beggar.z - spots.stand.z);
    expect(dWall).toBeGreaterThan(5); expect(dWall).toBeLessThan(15);
    // van geen route of looplijn van de scène binnen 1,5 m
    for (const r of ROUTES) for (let d = 0; d < routeLength(r); d += 0.5) { const p = along(r, d); expect(Math.hypot(p.x - spots.beggar.x, p.z - spots.beggar.z)).toBeGreaterThan(1.5); }
  });
  it('along/routeLength', () => {
    const pts = [[0, 0], [3, 4], [3, 10]];
    expect(routeLength(pts)).toBe(11);
    expect(along(pts, 5)).toMatchObject({ x: 3, z: 4 });
    expect(along(pts, 99).done).toBe(true);
  });
});

describe('scène', () => {
  for (const route of [0, 1]) {
    const plan = planRound(spots, route);
    it(`fasen op volgorde (route ${route})`, () => {
      const order = ['approach', 'pay', 'open', 'take', 'turn', 'snatch', 'stunned', 'sjok', 'linger', 'leave'];
      order.forEach((k, i) => { expect(plan[k][1]).toBeGreaterThan(plan[k][0]); if (i) near(plan[k][0], plan[order[i - 1]][1]); });
      expect(plan.flee[0]).toBe(plan.snatch[1]);
      expect(plan.end).toBeGreaterThanOrEqual(plan.flee[1]);
      expect(plan.thiefIn[1]).toBeLessThanOrEqual(plan.thiefGo[0]);
    });
    it(`klant: loopt in, haalt de kroket, raakt hem kwijt (route ${route})`, () => {
      expect(custPose(spots, plan, -1).hidden).toBe(true);
      expect(custPose(spots, plan, 0.01)).toMatchObject({ clip: 'walk' });
      const take = custPose(spots, plan, plan.take[1] - 0.05);
      expect(take).toMatchObject({ clip: 'reach', kroket: true });
      near(take.x, spots.stand.x); near(take.z, spots.stand.z);
      expect(custPose(spots, plan, plan.turn[0] + 0.1).kroket).toBe(true);
      expect(custPose(spots, plan, plan.snatch[1] - 0.01).kroket).toBe(false);
      expect(custPose(spots, plan, plan.stunned[0] + 0.5).clip).toBe('shrug');
      expect(custPose(spots, plan, plan.leave[1] + 0.1).hidden).toBe(true);
    });
    it(`dief: rondhangen, grissen, sprinten (route ${route})`, () => {
      expect(thiefPose(spots, plan, -0.5).hidden).toBe(true);
      const idle = thiefPose(spots, plan, plan.thiefIn[1] + 0.01);
      expect(idle.clip).toBe('idle');
      expect(thiefPose(spots, plan, plan.snatch[1] - 0.01).kroket).toBe(true);
      const a = thiefPose(spots, plan, plan.flee[0] + 1), b = thiefPose(spots, plan, plan.flee[0] + 2);
      expect(a.clip).toBe('flee'); expect(a.kroket).toBe(true);
      near(b.dist - a.dist, PACE.flee, 0.01); expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(PACE.flee * 0.9);
      expect(PACE.flee).toBeGreaterThan(6); // overdreven hard
      expect(thiefPose(spots, plan, plan.flee[1] + 0.1).hidden).toBe(true);
      expect(thiefPose(spots, plan, plan.flee[0] + 2, plan.flee[0] + 1).kroket).toBe(false); // kroket gevallen
    });
    it(`gebeurtenissen en klepje (route ${route})`, () => {
      const ev = eventsBetween(plan, -1, plan.end + 1).map((e) => e.name);
      expect(ev.filter((n) => n === 'coin').length).toBe(2);
      expect(ev).toContain('flap'); expect(ev).toContain('shout');
      expect(ev.indexOf('coin')).toBeLessThan(ev.indexOf('flap'));
      expect(flapOpen(plan, plan.pay[0])).toBe(0);
      expect(flapOpen(plan, plan.open[1] - 0.05)).toBe(1);
      expect(flapOpen(plan, plan.turn[0] + 0.1)).toBe(0);
    });
  }
  it('inhalen binnen 2 m, alleen tijdens de vlucht met kroket', () => {
    const run = { x: 0, z: 0, running: true, kroket: true };
    expect(caught(run, { x: 1.5, z: 1 })).toBe(true);
    expect(caught(run, { x: 2.5, z: 0 })).toBe(false);
    expect(caught({ ...run, kroket: false }, { x: 0, z: 0 })).toBe(false);
    expect(caught({ ...run, running: false }, { x: 0, z: 0 })).toBe(false);
    expect(caught(run, null)).toBe(false);
  });
  it('wachttijd 1–3 min, snel bij ?snackcorner=1', () => {
    expect(nextGap(0)).toBe(60); expect(nextGap(0.999)).toBeLessThan(180.01);
    expect(nextGap(0.5, true)).toBeLessThan(15);
    expect(snackMode('?snackcorner=1')).toBe('now'); expect(snackMode('?snackcorner=0')).toBe('off'); expect(snackMode('')).toBe('auto');
  });
});

describe('bedelaar', () => {
  it('heft de beker af en toe, en zolang er iemand langskomt', () => {
    const vals = Array.from({ length: 220 }, (_, i) => begRaise(i * 0.1));
    expect(Math.max(...vals)).toBeGreaterThan(0.95);
    expect(vals.filter((v) => v === 0).length).toBeGreaterThan(150); // meestal rust
    expect(begRaise(5, true)).toBe(1);
  });
  it('muntje geven binnen 1,8 m', () => {
    expect(canGive(spots.beggar, { x: spots.beggar.x + 1, z: spots.beggar.z })).toBe(true);
    expect(canGive(spots.beggar, { x: spots.beggar.x + 3, z: spots.beggar.z })).toBe(false);
    expect(canGive(spots.beggar, null)).toBe(false);
  });
});

describe('avond: bedelaar en uitgaanspubliek', () => {
  const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url))));
  const inPoly = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) r = !r; } return r; };
  it('bedelaar alleen 19–05 u, publiek 22–05 u', () => {
    expect([12, 18.9].map(isBeggarHours)).toEqual([false, false]);
    expect([19, 23, 2, 4.9].map(isBeggarHours)).toEqual([true, true, true, true]);
    expect([5, 21.9].map(isCrowdHours)).toEqual([false, false]);
    expect([22, 0, 4.5].map(isCrowdHours)).toEqual([true, true, true]);
  });
  it('publiek staat buiten gebouwen en uit de looplijnen van de scène', () => {
    const c = crowdSpots();
    expect(c.length).toBeGreaterThanOrEqual(18);
    const seg = (a, b) => Array.from({ length: 41 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 40, z: a.z + ((b.z - a.z) * i) / 40 }));
    const lines = [...seg(spots.custFrom, spots.stand), ...seg(spots.thiefFrom, spots.lurk), ...seg(spots.lurk, grabSpot(spots)), spots.beggar, spots.stand];
    for (const r of ROUTES) for (let d = 0; d < routeLength(r); d += 0.5) lines.push(along(r, d));
    for (const p of c) {
      expect(city.buildings.some((b) => b.footprint && inPoly(p.x, p.z, b.footprint)), `${p.x},${p.z}`).toBe(false);
      expect(Math.min(...lines.map((q) => Math.hypot(q.x - p.x, q.z - p.z))), `${p.x},${p.z}`).toBeGreaterThan(1.5);
    }
  });
});
