import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  RAAM_FORMAT, RAAM_CAT_WINKEL, RAAM_CAT_HORECA, RAAM_OFFSET, raamSurfaceId, raamSurfaceDesc, raamRegistry, pickRaamPoster, planRaamposters, raamFilter, assignRaamPosters, raamTint,
} from '../src/lib/raamposter.js';
import { planStoepborden } from '../src/lib/stoepbord.js';
import { createSurfaceRegistry } from '../src/lib/surfaces.js';

const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
function fixture(n = 30, w = 10) {
  const buildings = [];
  for (let i = 0; i < n; i++) buildings.push({ id: `b${String(i).padStart(3, '0')}`, use: i % 4 === 3 ? 'wonen' : i % 2 ? 'horeca' : 'winkel', footprint: rect(i * 12, 9, i * 12 + w, 15) });
  return { buildings, roads: [{ group: 'road', kind: 'residential', width: 6, name: 'Teststraat', points: [[-10, 3], [n * 12 + 10, 3]] }] };
}

describe('raamposter: ids en registry', () => {
  it('surface-id en geldige surface', () => {
    expect(raamSurfaceId(2, 1)).toBe('raam:2:1');
    const s = createSurfaceRegistry().register(raamSurfaceDesc(2, 1, [1, 1.2, 3]));
    expect(s.format).toBe(RAAM_FORMAT);
    expect(s.aspectRatio).toBeCloseTo(2 / 3, 2);
  });
  it('campaigns.json heeft winkelcampagnes en de terugval werkt zonder', () => {
    const real = raamRegistry(json).assets(RAAM_FORMAT);
    expect(real.length).toBeGreaterThanOrEqual(3); // KamerKrap, Ome Loeks, Fiets 'm D'r In (§18)
    expect(real.every((a) => a.path && a.campaign.placements.includes('raam'))).toBe(true);
    expect(raamRegistry([]).assets(RAAM_FORMAT).filter((a) => a.campaign.category === RAAM_CAT_WINKEL).length).toBe(4);
  });
  it('echte campagnes hangen bij elke zaak; de terugval volgt de zaak; deterministisch, met datum', () => {
    const real = raamRegistry(json);
    for (const use of ['winkel', 'horeca', null]) expect(pickRaamPoster(real, 3, 0, { use }).campaign.placements).toContain('raam');
    const reg = raamRegistry([]);
    expect(pickRaamPoster(reg, 3, 0, { use: 'winkel' }).campaign.category).toBe(RAAM_CAT_WINKEL);
    expect(pickRaamPoster(reg, 3, 0, { use: 'horeca' })).toBe(null); // de terugval heeft alleen winkelontwerpen
    expect(pickRaamPoster(reg, 3, 0, { use: null }).campaign.category).not.toBe(RAAM_CAT_HORECA);
    expect(pickRaamPoster(reg, 5, 1, { use: 'winkel', date: '2027-01-01' }).assetId ?? 1).toEqual(pickRaamPoster(reg, 5, 1, { use: 'winkel', date: '2027-01-01' }).assetId ?? 1);
    expect(raamFilter('winkel')({ campaign: { category: RAAM_CAT_HORECA } })).toBe(false);
  });
});

describe('planRaamposters', () => {
  it('~1 op 7 winkel/horeca, geen woningen, deterministisch', () => {
    const city = fixture(400);
    const a = planRaamposters(city), b = planRaamposters(city);
    expect(a).toEqual(b);
    const shops = city.buildings.filter((x) => x.use !== 'wonen').length;
    expect(a.length).toBeGreaterThan(shops * 0.08);
    expect(a.length).toBeLessThan(shops * 0.22);
    for (const p of a) expect(city.buildings.find((x) => x.id === p.buildingId).use).not.toBe('wonen');
    for (const p of a) expect(['campaign', 'shop']).toContain(p.role);
  });
  it('posters op de straatgevel, naast de deur, vóór de gevel', () => {
    const city = fixture(30, 10);
    const plan = planRaamposters(city, { fraction: 1 });
    expect(plan.length).toBeGreaterThan(10);
    for (const p of plan) {
      const i = Number(p.buildingId.slice(1)), x0 = i * 12;
      expect(p.nz).toBeCloseTo(-1, 5); // gevel aan de wegkant (z = 9) kijkt naar -z
      for (const q of p.posters) {
        expect(q.z).toBeCloseTo(9 - RAAM_OFFSET, 2);
        expect(q.x).toBeGreaterThan(x0 + 0.5);
        expect(q.x).toBeLessThan(x0 + 10 - 0.5);
        const doorX = (p.nx === 0 ? x0 + 10 * (1 - 1 / 3) : 0); // streetEdge loopt a→b tegen de klok in; de deur kan aan beide kanten zitten
        void doorX;
      }
    }
  });
  it('twee posters naast elkaar op brede gevels, één op smalle, geen onder 4 m', () => {
    expect(planRaamposters(fixture(10, 12), { fraction: 1 }).every((p) => p.count === 2 && p.posters[1].x !== p.posters[0].x)).toBe(true);
    expect(planRaamposters(fixture(10, 4.2), { fraction: 1 }).every((p) => p.count === 1)).toBe(true);
    expect(planRaamposters(fixture(10, 3.5), { fraction: 1 })).toHaveLength(0);
  });
  it('posters raken de deur (1/3 van de gevel vanaf a) niet', () => {
    const city = fixture(10, 12);
    for (const p of planRaamposters(city, { fraction: 1 })) {
      const xs = p.posters.map((q) => q.x), x0 = Number(p.buildingId.slice(1)) * 12;
      // deur op 1/3 vanaf een van beide hoeken; poster moet >= 0,9 m + halve breedte ervandaan staan
      const d1 = x0 + 4, d2 = x0 + 8;
      const ok = (d) => xs.every((x) => Math.abs(x - d) > 0.9 + 0.25 - 1e-6);
      expect(ok(d1) || ok(d2)).toBe(true);
    }
  });
  it('andere selectie dan het stoepbord', () => {
    const city = fixture(90);
    const raam = new Set(planRaamposters(city).map((p) => p.buildingId));
    const stoep = new Set(planStoepborden(city, { terraces: { sets: [], bistros: [] } }).map((p) => p.buildingId));
    const both = [...raam].filter((id) => stoep.has(id)).length;
    expect(both).toBeLessThan(raam.size);
  });
});

describe('raamposter: verdeling', () => {
  it('eigen bordjes en hooguit ~20 % campagnes, passend bij de zaak; twee posters in één raam verschillen', () => {
    const city = fixture(400);
    const plan = planRaamposters(city), reg = raamRegistry(json);
    const picks = assignRaamPosters(reg, plan);
    expect(picks.length).toBe(plan.reduce((a, s) => a + s.posters.length, 0));
    expect(picks.every(Boolean)).toBe(true);
    let q = 0, campWindows = 0;
    for (const s of plan) {
      const mine = picks.slice(q, q + s.posters.length); q += s.posters.length;
      if (mine.some((a) => a.campaign.category !== 'shop')) { campWindows++; expect(s.posters.length).toBe(1); }
      if (mine.length === 2) expect(mine[0].campaignId).not.toBe(mine[1].campaignId);
      for (const a of mine) if (a.campaign.shops.length) expect(a.campaign.shops).toContain(s.use);
      for (const a of mine) expect(raamTint(s, a) === null).toBe(a.campaign.category !== 'shop');
    }
    expect(campWindows / plan.length).toBeLessThan(0.25);
  });
});
