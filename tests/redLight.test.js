import { describe, it, expect } from 'vitest';
import {
  STREETS, WIN, planWindows, openFraction, isOpen, hasWoman, glowLevel, pavementGlow, redLightRoads, redLightIndex, pickShops,
  doorPositionOnEdge, walkPaths, makeWalker, stepWalker, walkerCount, loiterCount, SHOP_NAMES,
} from '../src/lib/redLight.js';
import { streetEdge } from '../src/lib/streetEdge.js';
import { WINDOW_CELLS, cellPalette, ATLAS } from '../src/lib/people.js';

const road = (name, points, kind = 'residential') => ({ name, kind, points, width: 4 });
// Nieuwstad langs de x-as; panden ten noorden (z < 0) en zuiden
const roads = [road('Nieuwstad', [[0, 0], [60, 0]]), road('Haddingestraat', [[0, 30], [60, 30]]), road('Folkingestraat', [[0, 20], [100, 20]]), road('Folkingestraat', [[100, 20], [300, 20]])];
const north = (x0, x1, id) => ({ id, footprint: [[x0, -2], [x1, -2], [x1, -12], [x0, -12], [x0, -2]], height: 9 });

describe('raamplekken', () => {
  it('te korte gevelzijde krijgt niets', () => {
    expect(planWindows(2.5, 'a')).toEqual([]);
  });
  it('ramen passen binnen de gevel, met marge en onderlinge ruimte', () => {
    for (const id of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']) {
      const len = 14;
      const ws = planWindows(len, id, { density: 1 });
      for (const w of ws) {
        expect(w.t - w.w / 2).toBeGreaterThanOrEqual(WIN.margin - 1e-9);
        expect(w.t + w.w / 2).toBeLessThanOrEqual(len - WIN.margin + 1e-9);
      }
      for (let i = 1; i < ws.length; i++) expect(ws[i].t - ws[i - 1].t).toBeGreaterThanOrEqual(WIN.w + WIN.gap - 1e-9);
      expect(ws.length).toBeLessThanOrEqual(WIN.maxPerEdge);
    }
  });
  it('deterministisch en per gevelzijde in rijtjes (kans op zijde-niveau)', () => {
    expect(planWindows(12, 'x', { density: 1 })).toEqual(planWindows(12, 'x', { density: 1 }));
    let used = 0;
    for (let i = 0; i < 200; i++) if (planWindows(12, `b${i}`, { density: 0.5 }).length) used++;
    expect(used).toBeGreaterThan(70); expect(used).toBeLessThan(130);
    expect(planWindows(12, 'z', { density: 0 })).toEqual([]);
  });
  it('houdt de plek van een bestaande voordeur vrij', () => {
    const ws = planWindows(15, 'door', { density: 1, doorAt: 5 });
    for (const w of ws) expect(Math.abs(w.t - 5)).toBeGreaterThanOrEqual(WIN.w / 2 + 0.7 - 1e-9);
  });
});

describe('dag en nacht', () => {
  const wins = planWindows(40, 'dn', { density: 1 }).concat(planWindows(40, 'dn2', { density: 1 }), planWindows(40, 'dn3', { density: 1 }));
  it('open aandeel groeit met de nacht', () => {
    expect(openFraction(0)).toBeLessThan(0.2);
    expect(openFraction(1)).toBeGreaterThan(0.85);
    const day = wins.filter((w) => isOpen(w, 0)).length, night = wins.filter((w) => isOpen(w, 1)).length, eve = wins.filter((w) => isOpen(w, 0.5)).length;
    expect(day).toBeLessThanOrEqual(night); expect(eve).toBeGreaterThanOrEqual(day); expect(eve).toBeLessThanOrEqual(night);
    expect(night / wins.length).toBeGreaterThan(0.7);
    expect(day / wins.length).toBeLessThan(0.3);
  });
  it('een raam dat overdag open is, blijft open als het donker wordt', () => {
    for (const w of wins) if (isOpen(w, 0.2)) expect(isOpen(w, 0.8)).toBe(true);
  });
  it('vrouw alleen achter een open raam', () => {
    for (const w of wins) for (const n of [0, 0.3, 1]) if (hasWoman(w, n)) expect(isOpen(w, n)).toBe(true);
    const women = wins.filter((w) => hasWoman(w, 1)).length;
    expect(women / wins.length).toBeGreaterThan(0.4); expect(women / wins.length).toBeLessThan(0.8);
  });
  it('licht en stoepgloed', () => {
    expect(glowLevel(0)).toBeLessThan(0.3); expect(glowLevel(1)).toBe(1);
    expect(pavementGlow(0)).toBe(0); expect(pavementGlow(1)).toBe(1);
    expect(pavementGlow(0.4)).toBeGreaterThan(0);
  });
});

describe('welke gevels', () => {
  it('alleen de rosse straten, Folkingestraat alleen bij Nieuwstad', () => {
    expect(STREETS.map((s) => s.name)).toContain('Nieuwstad');
    const list = redLightRoads(roads);
    const names = new Set(list.map((r) => r.name));
    expect(names.has('Nieuwstad')).toBe(true); expect(names.has('Haddingestraat')).toBe(false);
    // Folkingestraat: stuk (0,20)-(100,20) ligt 20 m van Nieuwstad (≤ 70), het stuk (100..300) niet
    const folk = list.filter((r) => r.name === 'Folkingestraat');
    expect(folk.length).toBeGreaterThan(0);
    for (const r of folk) expect(Math.max(...r.points.map((p) => p[0]))).toBeLessThanOrEqual(100);
  });
  it('gevelzijde krijgt de Nieuwstad als straat, een pand aan een andere straat niet', () => {
    const { index } = redLightIndex(roads);
    const aanNieuwstad = streetEdge(north(5, 25, 'n1').footprint, index, WIN.maxDist);
    expect(aanNieuwstad).not.toBeNull();
    expect(aanNieuwstad.n[1]).toBeGreaterThan(0.9); // naar buiten = zuid = naar de straat toe
    const aanAnder = streetEdge([[5, 40], [25, 40], [25, 50], [5, 50], [5, 40]], index, WIN.maxDist);
    expect(aanAnder).toBeNull();
  });
  it('seksshops: 3 stuks, genoeg uit elkaar, alleen op Nieuwstad, lange gevels', () => {
    const cands = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}`, x: i * 8, z: 0, length: i % 3 ? 8 : 3, street: i % 5 ? 'Nieuwstad' : 'Folkingestraat' }));
    const picks = pickShops(cands);
    expect(picks.length).toBe(3);
    for (const p of picks) { expect(p.street).toBe('Nieuwstad'); expect(p.length).toBeGreaterThanOrEqual(5); }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(picks[i].x - picks[j].x, picks[i].z - picks[j].z)).toBeGreaterThanOrEqual(22);
    expect(SHOP_NAMES.length).toBeGreaterThanOrEqual(3);
  });
});

describe('kijkers en figuren', () => {
  const paths = walkPaths(roads);
  it('lopen binnen het pad, keren om, staan soms stil', () => {
    expect(paths.length).toBe(1);
    const w = makeWalker(3, paths);
    stepWalker(w, paths, 0);
    let stopped = 0, minX = 1e9, maxX = -1e9;
    for (let i = 0; i < 60 * 600; i++) { stepWalker(w, paths, 1 / 60); if (w.speed === 0) stopped++; minX = Math.min(minX, w.x); maxX = Math.max(maxX, w.x); expect(w.t).toBeGreaterThanOrEqual(0); expect(w.t).toBeLessThanOrEqual(paths[0].length); }
    expect(maxX - minX).toBeGreaterThan(30);
    expect(stopped).toBeGreaterThan(0);
    expect(Math.abs(w.z)).toBeLessThan(3);
  });
  it('aantallen volgen de nacht', () => {
    expect(walkerCount(16, 0)).toBeLessThan(walkerCount(16, 1)); expect(walkerCount(16, 1)).toBe(16);
    expect(loiterCount(5, 0)).toBe(0); expect(loiterCount(5, 1)).toBe(5); expect(loiterCount(5, 0.3)).toBeGreaterThanOrEqual(1);
  });
  it('raamvrouwen hebben eigen bodywear-cellen binnen de atlas', () => {
    for (const c of WINDOW_CELLS) { expect(c).toBeLessThan(ATLAS.cells); expect(ATLAS.cols * ATLAS.rows).toBeGreaterThan(c); expect(cellPalette(c).base).toBe('skaterFemaleA'); }
  });
});

describe('echte voordeur', () => {
  it('zonder bouwdata geen positie', () => {
    expect(doorPositionOnEdge({ id: 'x', wallStart: 0, wallCount: 18 }, { a: [0, 0], u: [1, 0], n: [0, -1], length: 10 }, null)).toBeNull();
  });
  it('volgt de deur-as van het muurvlak (binnen de gevel)', () => {
    // één noordgevel (z = -2, van x 0 tot 12), buitennormaal -z: twee driehoeken van 9 m hoog
    const t = new Float32Array([0, 0, -2, 12, 9, -2, 12, 0, -2, 0, 0, -2, 0, 9, -2, 12, 9, -2]); // windingsrichting: normaal naar -z
    const e = { a: [0, -2], u: [1, 0], n: [0, -1], length: 12 };
    const hit = doorPositionOnEdge({ id: 'p1', wallStart: 0, wallCount: 18, fc: [0, 3, 0, 0, 0, 3, 0] }, e, t);
    expect(hit).toBeGreaterThan(0); expect(hit).toBeLessThan(12);
  });
});

import { emberLevel, emberPulse, smokePuff } from '../src/lib/redLight.js';
describe('sigaret en rook portiekfiguren', () => {
  it('gloed alleen in het donker', () => {
    expect(emberLevel(0)).toBe(0);
    expect(emberLevel(1)).toBe(1);
    expect(emberPulse(3, 0.4)).toBeGreaterThanOrEqual(0.55);
    expect(emberPulse(3, 0.4)).toBeLessThanOrEqual(1);
  });
  it('rookwolkje is er af en toe en loopt netjes af', () => {
    expect(smokePuff(5, 0)).toBeNull();
    const a = smokePuff(0.1, 0), b = smokePuff(3, 0);
    expect(a.rise).toBeLessThan(b.rise);
    expect(a.alpha).toBeGreaterThan(0);
    expect(b.alpha).toBeLessThan(0.42);
    for (let t = 0; t < 30; t += 0.5) { const p = smokePuff(t, 0.3); if (p) expect(p.alpha).toBeGreaterThanOrEqual(0); }
  });
});
