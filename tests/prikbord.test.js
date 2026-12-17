import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PRIKBORD, PRIKBORD_SITES, prikbordLayout, prikbordSurfaceId, prikbordPicks, toWorldP } from '../src/lib/prikbord.js';
import { createCampaignRegistry } from '../src/lib/campaigns.js';
import { unpackCity } from '../src/lib/cityPack.js';

const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
const reg = createCampaignRegistry(json);
const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));

describe('prikbord: plekken', () => {
  it('heeft 10-12 plekken met unieke namen en n', () => {
    expect(PRIKBORD_SITES.length).toBeGreaterThanOrEqual(10);
    expect(PRIKBORD_SITES.length).toBeLessThanOrEqual(12);
    expect(new Set(PRIKBORD_SITES.map((s) => s.n)).size).toBe(PRIKBORD_SITES.length);
    PRIKBORD_SITES.forEach((s, i) => { expect(s.n).toBe(i); expect(['wall', 'post']).toContain(s.mount); });
  });
  it('liggen niet in een gebouw (alleen de eigen gevel raakt)', () => {
    const inPoly = (x, z, f) => { let r = false; for (let i = 0, j = f.length - 1; i < f.length; j = i++) { const [xi, zi] = f[i], [xj, zj] = f[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; };
    for (const s of PRIKBORD_SITES) {
      const [fx, fz] = [Math.sin(s.facing), Math.cos(s.facing)];
      const [x, z] = [s.x + fx * 0.8, s.z + fz * 0.8]; // 0,8 m voor het bord
      expect(city.buildings.some((b) => Math.abs(b.footprint[0][0] - x) < 300 && inPoly(x, z, b.footprint))).toBe(false);
    }
  });
});

describe('prikbord: layout', () => {
  it('8-12 flyers per bord, deterministisch', () => {
    for (const s of PRIKBORD_SITES) {
      const a = prikbordLayout(s.n), b = prikbordLayout(s.n);
      expect(a.length).toBeGreaterThanOrEqual(8);
      expect(a.length).toBeLessThanOrEqual(12);
      expect(a).toEqual(b);
    }
  });
  it('mengsel van poster_small en square, vierkanten bovenop', () => {
    const all = PRIKBORD_SITES.flatMap((s) => prikbordLayout(s.n));
    expect(all.some((f) => f.format === 'poster_small')).toBe(true);
    expect(all.some((f) => f.format === 'square')).toBe(true);
    for (const s of PRIKBORD_SITES) {
      const l = prikbordLayout(s.n), firstSq = l.findIndex((f) => f.format === 'square');
      if (firstSq >= 0) expect(l.slice(firstSq).every((f) => f.format === 'square')).toBe(true);
    }
  });
  it('rotatie binnen ±4 graden, formaat klopt met de beeldverhouding', () => {
    for (const s of PRIKBORD_SITES) for (const f of prikbordLayout(s.n)) {
      expect(Math.abs(f.rot)).toBeLessThanOrEqual(4 * Math.PI / 180 + 1e-9);
      expect(f.w / f.h).toBeCloseTo(f.format === 'square' ? 1 : 2 / 3, 3);
    }
  });
  it('blijft binnen het kurkvlak en ligt 1-4 cm voor het bord met oplopende offset', () => {
    const { innerW, innerH, innerY } = PRIKBORD;
    for (const s of PRIKBORD_SITES) {
      const l = prikbordLayout(s.n);
      l.forEach((f, i) => {
        const c = Math.abs(Math.cos(f.rot)), sn = Math.abs(Math.sin(f.rot));
        expect(Math.abs(f.x) + (f.w * c + f.h * sn) / 2).toBeLessThanOrEqual(innerW / 2 + 1e-3);
        expect(Math.abs(f.y - innerY) + (f.h * c + f.w * sn) / 2).toBeLessThanOrEqual(innerH / 2 + 1e-3);
        expect(f.z).toBeGreaterThanOrEqual(0.01);
        expect(f.z).toBeLessThanOrEqual(0.04 + 1e-9);
        if (i) expect(f.z).toBeGreaterThan(l[i - 1].z);
      });
    }
  });
  it('flyers overlappen elkaar deels maar niet volledig', () => {
    let overlaps = 0;
    for (const s of PRIKBORD_SITES) {
      const l = prikbordLayout(s.n);
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const ox = Math.min(l[i].x + l[i].w / 2, l[j].x + l[j].w / 2) - Math.max(l[i].x - l[i].w / 2, l[j].x - l[j].w / 2);
        const oy = Math.min(l[i].y + l[i].h / 2, l[j].y + l[j].h / 2) - Math.max(l[i].y - l[i].h / 2, l[j].y - l[j].h / 2);
        if (ox > 0.01 && oy > 0.01) { overlaps++; expect(ox * oy).toBeLessThan(0.6 * Math.min(l[i].w * l[i].h, l[j].w * l[j].h)); }
      }
    }
    expect(overlaps).toBeGreaterThan(10);
  });
  it('verschillende borden hebben een verschillende layout', () => {
    expect(prikbordLayout(0).map((f) => f.x)).not.toEqual(prikbordLayout(1).map((f) => f.x));
  });
  it('surface-id prikbord:<n>:<slot>', () => { expect(prikbordSurfaceId(3, 7)).toBe('prikbord:3:7'); });
  it('toWorldP draait lokaal naar wereld zoals THREE rotation.y', () => {
    const [x, z] = toWorldP({ x: 10, z: 20, facing: Math.PI / 2 }, 1, 0);
    expect(x).toBeCloseTo(10); expect(z).toBeCloseTo(19);
  });
});

describe('prikbord: campagnekeuze', () => {
  it('flyercampagnes bestaan, in beide formaten, met herkomst', () => {
    const fl = reg.campaigns.filter((c) => c.category === 'prikbord');
    expect(fl.length).toBeGreaterThanOrEqual(6);
    for (const c of fl) { expect(c.assets.poster_small).toBeTruthy(); expect(c.assets.square).toBeTruthy(); expect(c.source.license).toBeTruthy(); }
  });
  it('geeft per flyer een asset van het juiste formaat, alleen prikbordcampagnes', () => {
    const l = prikbordLayout(0), picks = prikbordPicks(reg, 0, l, { date: '2026-10-15' });
    expect(picks).toHaveLength(l.length);
    picks.forEach((a, i) => { expect(a.format).toBe(l[i].format); expect(a.campaign.category).toBe('prikbord'); });
  });
  it('is deterministisch en de campagnes verschillen binnen een bord (zolang er genoeg zijn)', () => {
    const l = prikbordLayout(2), a = prikbordPicks(reg, 2, l, { date: '2026-10-15' }), b = prikbordPicks(reg, 2, l, { date: '2026-10-15' });
    expect(a.map((x) => x.campaignId)).toEqual(b.map((x) => x.campaignId));
    expect(new Set(a.map((x) => x.campaignId)).size).toBeGreaterThanOrEqual(Math.min(a.length, 8));
  });
  it('oude flyers verdwijnen na hun geldigheidsperiode', () => {
    const dated = reg.campaigns.filter((c) => c.category === 'prikbord' && c.valid?.to);
    expect(dated.length).toBeGreaterThan(0);
    const c = dated[0], after = new Date(Date.parse(c.valid.to) + 86400000 * 2).toISOString().slice(0, 10);
    const l = prikbordLayout(1), picks = prikbordPicks(reg, 1, l, { date: after });
    expect(picks.some((a) => a?.campaignId === c.id)).toBe(false);
    const during = c.valid.from ?? c.valid.to;
    const hit = PRIKBORD_SITES.some((s) => prikbordPicks(reg, s.n, prikbordLayout(s.n), { date: during }).some((a) => a?.campaignId === c.id));
    expect(hit).toBe(true);
  });
  it('geeft null-plekken als er geen enkele campagne actief is', () => {
    const empty = createCampaignRegistry([]);
    expect(prikbordPicks(empty, 0, prikbordLayout(0)).every((a) => a === null)).toBe(true);
  });
});
