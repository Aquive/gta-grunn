import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  STOEP_FORMAT, STOEP_CATEGORY, STOEP_AANDEEL, assignStoepPosters, stoepTint, stoepSurfaceId, stoepSurfaceDesc, stoepRegistry, pickStoepPoster, planStoepborden, stoepSpotOk, stoepOpen, stoepRing,
} from '../src/lib/stoepbord.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { createSurfaceRegistry } from '../src/lib/surfaces.js';
import { hash01 } from '../src/lib/abriPosters.js';

const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];

/** Straat z 0..6, trottoir z 6..9, winkels z 9..15 (id's zo gekozen dat het aandeel 1 op 3 gehaald wordt via fraction 1). */
function fixture(n = 12) {
  const buildings = [], ground = [
    { cls: 'asfalt', rings: [rect(-10, 0, n * 12 + 10, 6)] },
    { cls: 'trottoir', rings: [rect(-10, 6, n * 12 + 10, 9)] },
  ];
  for (let i = 0; i < n; i++) buildings.push({ id: `b${i}`, use: i % 4 === 3 ? 'wonen' : 'winkel', oh: i + 1, footprint: rect(i * 12, 9, i * 12 + 10, 15) });
  return { buildings, ground, water: [], roads: [{ group: 'road', kind: 'residential', width: 6, points: [[-10, 3], [n * 12 + 10, 3]] }], plazas: [] };
}
const none = { sets: [], bistros: [] };

describe('stoepbord: ids en surface', () => {
  it('surface-id stoepbord:<n>:<a|b> en geldige surface', () => {
    expect(stoepSurfaceId(3, 'a')).toBe('stoepbord:3:a');
    const reg = createSurfaceRegistry();
    const s = reg.register({ ...stoepSurfaceDesc(3, 'b', [1, 0.5, 2]) });
    expect(s.format).toBe(STOEP_FORMAT);
    expect(s.type).toBe('stoepbord_poster');
  });
});

describe('stoepbord: campagnes', () => {
  it('campaigns.json heeft stoepbordcampagnes met poster_vertical (Eierbal Express, GrunnFit)', () => {
    const reg = stoepRegistry(json);
    const a = reg.assets(STOEP_FORMAT);
    expect(a.length).toBeGreaterThanOrEqual(2);
    expect(a.every((x) => x.path && x.campaign.placements.includes('stoepbord'))).toBe(true);
    expect(reg.errors).toEqual([]);
  });
  it('terugval op ingebouwde ontwerpen zonder bestand', () => {
    const reg = stoepRegistry({ campaigns: [] });
    expect(reg.assets(STOEP_FORMAT).length).toBeGreaterThanOrEqual(3);
  });
  it('keuze is deterministisch, alleen stoepbordcampagnes, en volgt de speldatum', () => {
    const reg = stoepRegistry(json);
    for (let n = 0; n < 20; n++) {
      const a = pickStoepPoster(reg, n, { date: { y: 2027, m: 3, d: 1 } });
      expect(a.campaign.placements).toContain('stoepbord');
      expect(pickStoepPoster(reg, n, { date: '2027-03-01' })).toBe(a);
    }
    expect(new Set(Array.from({ length: 30 }, (_, n) => pickStoepPoster(reg, n).campaignId)).size).toBeGreaterThan(1);
  });
});

describe('stoepbord: plaatsing', () => {
  const city = fixture();
  const site = createSiteIndex(city);
  const plan = planStoepborden(city, { site, terraces: none, fraction: 1 });

  it('alleen winkel/horeca, één per pand, deterministisch', () => {
    expect(plan.length).toBe(9); // 12 panden, 3 wonen
    expect(new Set(plan.map((p) => p.buildingId)).size).toBe(plan.length);
    expect(plan.every((p) => p.use === 'winkel')).toBe(true);
    expect(planStoepborden(city, { site, terraces: none, fraction: 1 })).toEqual(plan);
  });
  it('staat op de stoep, 0,8 m vóór de gevel, niet op de rijbaan', () => {
    for (const p of plan) {
      expect(site.classAt(p.x, p.z)).toBe('trottoir');
      expect(p.z).toBeCloseTo(9 - 0.8, 1);
      expect(stoepSpotOk(site, [], p.x, p.z, p.rot)).toBe(true);
    }
  });
  it('minimaal 4 m onderling', () => {
    for (let i = 0; i < plan.length; i++) for (let j = i + 1; j < plan.length; j++) expect(Math.hypot(plan[i].x - plan[j].x, plan[i].z - plan[j].z)).toBeGreaterThanOrEqual(4);
  });
  it('geen bord waar geen stoep is (gevel direct aan de rijbaan)', () => {
    const c = fixture(4); c.ground = [{ cls: 'asfalt', rings: [rect(-10, 0, 100, 9)] }];
    expect(planStoepborden(c, { site: createSiteIndex(c), terraces: none, fraction: 1 })).toEqual([]);
  });
  it('terras blokkeert het bord', () => {
    const t = { sets: plan.map((p) => ({ x: p.x, z: p.z })), bistros: [] };
    expect(planStoepborden(city, { site, terraces: t, fraction: 1 })).toEqual([]);
  });
  it('standaardaandeel ~1 op 8 winkels en komt overeen met de hash', () => {
    const big = fixture(400), s = createSiteIndex(big);
    const p = planStoepborden(big, { site: s, terraces: none });
    const winkels = big.buildings.filter((b) => b.use === 'winkel').length;
    expect(p.length).toBeGreaterThan(winkels * 0.06);
    expect(p.length).toBeLessThan(winkels * 0.2);
    expect(p.every((x) => hash01(`stoep|${x.buildingId}`) < STOEP_AANDEEL.winkel)).toBe(true);
  });
  it('bewaart openingstijden-index en botsingsring', () => {
    expect(plan[0].oh).toBe(1);
    expect(stoepRing(plan[0]).length).toBe(8);
  });
});

describe('stoepbord: open/dicht', () => {
  it('255 open, 0 dicht, geen tijden = altijd open', () => {
    const data = new Uint8Array(4); data[1] = 255; data[2] = 0;
    expect(stoepOpen(1, data)).toBe(true);
    expect(stoepOpen(2, data)).toBe(false);
    expect(stoepOpen(0, data)).toBe(true);
    expect(stoepOpen(2, null)).toBe(true);
  });
});

describe('stoepbord: verdeling (winkel-eigen + campagnes)', () => {
  const reg = stoepRegistry(json);
  const plan = Array.from({ length: 200 }, (_, n) => ({ x: (n % 20) * 50, z: Math.floor(n / 20) * 50, buildingId: `p${n}`, use: n % 3 ? 'winkel' : 'horeca' }));
  const picks = assignStoepPosters(reg, plan);
  it('het gros eigen krijtborden, ≤ ~20 % campagnes, deterministisch', () => {
    expect(assignStoepPosters(reg, plan)).toEqual(picks);
    const camp = picks.filter((a) => a.campaign.category !== 'shop').length;
    expect(camp).toBeGreaterThan(10);
    expect(camp / plan.length).toBeLessThan(0.25);
  });
  it('campagnes en eigen ontwerpen passen bij de zaak', () => {
    picks.forEach((a, n) => { const s = a.campaign.shops; if (s.length) expect(s).toContain(plan[n].use); });
    expect(picks.some((a) => a.campaignId === 'eierbal-express-stoep')).toBe(true);
  });
  it('dezelfde campagne niet binnen 60 m', () => {
    picks.forEach((a, i) => picks.forEach((b, j) => {
      if (i < j && a.campaign.category !== 'shop' && a.campaign.brand === b.campaign.brand) expect(Math.hypot(plan[i].x - plan[j].x, plan[i].z - plan[j].z)).toBeGreaterThanOrEqual(60);
    }));
  });
  it('tint alleen voor eigen uitingen', () => {
    const own = picks.findIndex((a) => a.campaign.category === 'shop'), camp = picks.findIndex((a) => a.campaign.category !== 'shop');
    expect(stoepTint(plan[own], picks[own])).toMatch(/^#[0-9a-f]{6}$/);
    expect(stoepTint(plan[camp], picks[camp])).toBeNull();
  });
});
