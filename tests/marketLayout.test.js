import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { unpackCity } from '../src/lib/cityPack.js';
import { marketLayout, stallRect, polylineDistance, createObstacles } from '../src/market.js';
import { rowMarket, rectAt, kindOf, KINDS, KIND_WEIGHTS, marketPhase, vendorSpot, customerSpot, STALL_D } from '../src/lib/marketLayout.js';
import { marketStandsAt } from '../src/lib/marketSchedule.js';
import { pointInPolygon, bboxOf } from '../src/lib/polygon.js';

const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
const vis = city.plazas.find((p) => p.name === 'Vismarkt');
const layout = marketLayout(city, createObstacles(city));
const onVis = layout.stalls.filter((s) => pointInPolygon([s.x, s.z], vis.polygon));
const ringOf = (s) => stallRect(s.x, s.z, s.rot, s.w, s.d);

describe('warenmarkt Vismarkt: echte kaart', () => {
  it('staat er: genoeg kramen en wagens, elke soort aanwezig, een paar verkoopwagens en busjes', () => {
    expect(onVis.length).toBeGreaterThanOrEqual(80);
    const kinds = new Set(onVis.map((s) => s.kind));
    for (const k of KINDS) expect(kinds.has(k), k).toBe(true);
    const trucks = onVis.filter((s) => s.type === 'truck');
    expect(trucks.length).toBeGreaterThanOrEqual(2);
    expect(trucks.every((s) => s.kind === 'vis' || s.kind === 'kaas')).toBe(true);
    expect(layout.vehicles.length).toBeGreaterThanOrEqual(6);
    expect(layout.stacks.length).toBeGreaterThanOrEqual(3);
  });
  it('alles ligt binnen het plein en op afstand van de rijbanen en gevels', () => {
    const roads = city.roads.filter((r) => r.group === 'road');
    for (const s of [...onVis, ...layout.vehicles]) {
      const r = ringOf(s);
      expect(r.slice(0, 4).every((c) => pointInPolygon(c, vis.polygon))).toBe(true);
      const bb = bboxOf(r);
      for (const rd of roads) {
        if (!rd.points.some(([x, z]) => Math.abs(x - s.x) < 60 && Math.abs(z - s.z) < 60)) continue;
        expect(polylineDistance(r, rd.points)).toBeGreaterThan((rd.width ?? 6) / 2 + 1.4);
      }
      for (const b of city.buildings) {
        const fb = bboxOf(b.footprint);
        if (fb.minX > bb.maxX + 2 || fb.maxX < bb.minX - 2 || fb.minZ > bb.maxZ + 2 || fb.maxZ < bb.minZ - 2) continue;
        expect(polylineDistance(r, b.footprint, true)).toBeGreaterThan(1.4);
      }
    }
  });
  it('niets overlapt: kramen, wagens en busjes', () => {
    const all = [...onVis, ...layout.vehicles].map(ringOf);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = bboxOf(all[i]), b = bboxOf(all[j]);
      if (a.minX > b.maxX || b.minX > a.maxX || a.minZ > b.maxZ || b.minZ > a.maxZ) continue;
      expect(polylineDistance(all[i], all[j], true), `${i}-${j}`).toBeGreaterThan(0.1);
    }
  });
  it('looppaden blijven vrij: een strook van 2 m langs elk pad raakt geen kraam of wagen', () => {
    expect(layout.walks.length).toBeGreaterThanOrEqual(4);
    const all = [...onVis, ...layout.vehicles].map(ringOf);
    for (const [a, b] of layout.walks) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const strip = rectAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]) , len, 2);
      for (const r of all) expect(polylineDistance(strip, r, true)).toBeGreaterThan(0);
    }
  });
  it('ruggen naar elkaar: elke kraam heeft een overbuur aan de achterkant (strook) of een looppad voor zich', () => {
    let backToBack = 0;
    for (const s of onVis) {
      const bx = -Math.sin(s.rot), bz = -Math.cos(s.rot);
      if (onVis.some((t) => t !== s && Math.abs(Math.cos(t.rot - s.rot) + 1) < 1e-6 && Math.hypot(t.x - s.x, t.z - s.z) < 9 && ((t.x - s.x) * bx + (t.z - s.z) * bz) > 2)) backToBack++;
    }
    expect(backToBack / onVis.length).toBeGreaterThan(0.6);
  });
});

describe('Grote Markt in dezelfde stijl', () => {
  it('kramen met soort', () => {
    const gm = layout.stalls.filter((s) => !pointInPolygon([s.x, s.z], vis.polygon));
    expect(gm.length).toBeGreaterThan(10);
    expect(gm.every((s) => KINDS.includes(s.kind) && s.type === 'stall')).toBe(true);
  });
});

describe('marktlogica', () => {
  it('soortenmix volgt de gewichten', () => {
    const n = 4000, cnt = Object.fromEntries(KINDS.map((k) => [k, 0]));
    for (let i = 0; i < n; i++) cnt[kindOf(i)]++;
    for (const k of KINDS) expect(Math.abs(cnt[k] / n - KIND_WEIGHTS[k] / 100)).toBeLessThan(0.03);
  });
  it('fases: opbouw zonder waren, open met bezoekers, afbouw', () => {
    expect(marketPhase(6.8)).toEqual({ goods: false, vendors: true, shoppers: false });
    expect(marketPhase(11)).toEqual({ goods: true, vendors: true, shoppers: true });
    expect(marketPhase(18)).toEqual({ goods: false, vendors: true, shoppers: false });
    // marktdag zaterdag 19 december 2026 om 11 uur: kramen staan; zondag niet
    expect(marketStandsAt({ y: 2026, m: 12, d: 19 }, 11)).toBe(true);
    expect(marketStandsAt({ y: 2026, m: 12, d: 20 }, 11)).toBe(false);
  });
  it('koopman staat achter de tafel binnen de kraam, klant ervoor erbuiten', () => {
    for (const s of onVis.slice(0, 30)) {
      const v = vendorSpot(s, 1), c = customerSpot(s, 1), r = ringOf(s);
      expect(pointInPolygon([v.x, v.z], r)).toBe(true);
      expect(pointInPolygon([c.x, c.z], r)).toBe(false);
      // klant kijkt naar de kraam: kijkrichting (people.js: 0 = -z) wijst naar het midden
      const fx = Math.sin(c.heading), fz = -Math.cos(c.heading);
      expect((s.x - c.x) * fx + (s.z - c.z) * fz).toBeGreaterThan(0);
      expect(Math.hypot(c.x - s.x, c.z - s.z)).toBeLessThan(s.w / 2 + STALL_D + 1.5);
    }
  });
  it('rowMarket op een leeg rechthoekig plein: twee dubbele rijen met middenpad', () => {
    const sq = [[0, 0], [120, 0], [120, 34], [0, 34], [0, 0]];
    const L = rowMarket(sq, { axis: [1, 0], fits: (r) => r.slice(0, 4).every((c) => c[0] > 1 && c[0] < 119 && c[1] > 3 && c[1] < 31) });
    const rows = new Set(L.stalls.map((s) => Math.round(s.z)));
    expect(rows.size).toBeGreaterThanOrEqual(4);
    expect(L.walks.length).toBeGreaterThan(0);
    expect(rowMarket(sq, { axis: [1, 0], fits: () => true })).toEqual(rowMarket(sq, { axis: [1, 0], fits: () => true }));
  });
});
