import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import {
  PANEL_W, PANEL_H, BOUWHEK_SITES, bouwhekSurfaceId, siteRing, planPanels, planBouwhekken, panelRing,
  assignBouwhekAssets, fallbackBouwhekCampaigns, BOUW_FORMATS,
} from '../src/lib/bouwhek.js';
import { createCampaignRegistry } from '../src/lib/campaigns.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { unpackCity } from '../src/lib/cityPack.js';

const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];

describe('bouwhek: panelen langs de omtrek', () => {
  const s = { id: 't', x: 0, z: 0, a: 0.4, w: 10, d: 6 };
  it('ring heeft 4 hoeken op de juiste afstanden', () => {
    const r = siteRing(s);
    expect(r).toHaveLength(4);
    expect(Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1])).toBeCloseTo(10, 6);
    expect(Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1])).toBeCloseTo(6, 6);
  });
  it('panelen ~3,5 m, aaneengesloten, normaal wijst naar buiten', () => {
    const p = planPanels(s);
    expect(p.length).toBeGreaterThanOrEqual(8);
    for (const q of p) {
      expect(q.w).toBeGreaterThan(PANEL_W - 0.7); expect(q.w).toBeLessThan(PANEL_W + 0.7);
      expect(Math.hypot(q.nx, q.nz)).toBeCloseTo(1, 6);
      expect(q.x * q.nx + q.z * q.nz).toBeGreaterThan(2); // van het midden af
    }
    const total = p.reduce((a, q) => a + q.w, 0);
    expect(total).toBeCloseTo(32, 6);
  });
  it('botsingsring is een rechthoek rond het paneel', () => {
    const q = planPanels(s)[0], ring = panelRing(q);
    expect(ring).toHaveLength(4);
    const cx = ring.reduce((a, v) => a + v[0], 0) / 4, cz = ring.reduce((a, v) => a + v[1], 0) / 4;
    expect(cx).toBeCloseTo(q.x, 6); expect(cz).toBeCloseTo(q.z, 6);
  });
});

describe('bouwhek: plan', () => {
  it('ids bouwhek:<n>:<k>, formaten en doeken passen op het hek', () => {
    const { sites, cloths } = planBouwhekken();
    expect(sites.length).toBe(BOUWHEK_SITES.length);
    expect(BOUWHEK_SITES.length).toBeGreaterThanOrEqual(4); expect(BOUWHEK_SITES.length).toBeLessThanOrEqual(6);
    const ids = new Set(cloths.map((c) => c.surfaceId));
    expect(ids.size).toBe(cloths.length);
    for (const s of sites) {
      const mine = cloths.filter((c) => c.site === s.n);
      expect(mine.length).toBeGreaterThanOrEqual(2); expect(mine.length).toBeLessThanOrEqual(3);
      mine.forEach((c, k) => expect(c.surfaceId).toBe(bouwhekSurfaceId(s.n, k)));
    }
    for (const c of cloths) {
      expect(BOUW_FORMATS).toContain(c.format);
      expect(c.h).toBeLessThanOrEqual(PANEL_H);
      expect(c.w / c.h).toBeCloseTo(c.format === 'banner' ? 3 : 16 / 9, 2);
      expect(c.y0).toBeGreaterThanOrEqual(0);
    }
    expect(cloths.some((c) => c.format === 'banner')).toBe(true);
    expect(cloths.some((c) => c.format === 'billboard')).toBe(true);
  });
  it('een doek hoort bij een of twee aaneengesloten panelen van dezelfde zijde', () => {
    const { sites, cloths } = planBouwhekken();
    for (const c of cloths) {
      const s = sites[c.site];
      const ps = c.panels.map((i) => s.panels[i]);
      expect(ps.length).toBe(c.format === 'banner' ? 2 : 1);
      expect(new Set(ps.map((p) => p.side)).size).toBe(1);
      expect(c.w).toBeLessThanOrEqual(ps.reduce((a, p) => a + p.w, 0));
    }
  });
  it('overslaan als de plek niet op verharding ligt', () => {
    const s = { id: 'x', x: 5, z: 5, a: 0, w: 10, d: 6 };
    const good = createSiteIndex({ ground: [{ cls: 'verhard', rings: [rect(-20, -20, 30, 30)] }], buildings: [], water: [], roads: [] });
    const bad = createSiteIndex({ ground: [{ cls: 'asfalt', rings: [rect(-20, -20, 30, 30)] }], buildings: [], water: [], roads: [] });
    expect(planBouwhekken({ sites: [s], site: good }).sites).toHaveLength(1);
    expect(planBouwhekken({ sites: [s], site: bad }).sites).toHaveLength(0);
  });
  it.skipIf(!existsSync(new URL('../public/ground.bin', import.meta.url)))('alle vaste plekken staan op BGT-verharding zonder gebouw', async () => {
    const { decodeGround, assignGroundTiles } = await import('../src/lib/bgt.js');
    const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
    const b = readFileSync(new URL('../public/ground.bin', import.meta.url));
    city.ground = assignGroundTiles(decodeGround(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), city.core);
    const { sites } = planBouwhekken({ site: createSiteIndex(city) });
    expect(sites.length).toBe(BOUWHEK_SITES.length);
  });
});

describe('bouwhek: keuze', () => {
  const { cloths } = planBouwhekken();
  const reg = createCampaignRegistry(json);
  it('deterministisch, per formaat, met speldatum', () => {
    const a = assignBouwhekAssets(reg, cloths, { date: '2026-10-15' }), b = assignBouwhekAssets(reg, cloths, { date: '2026-10-15' });
    expect(a.size).toBe(cloths.length);
    for (const c of cloths) { expect(a.get(c.surfaceId).campaignId).toBe(b.get(c.surfaceId).campaignId); expect(a.get(c.surfaceId).format).toBe(c.format); }
  });
  it('campaigns.json heeft bouwhekcampagnes (Gemeente Grunn) voor banner en billboard', () => {
    const bouw = json.campaigns.filter((c) => c.placements?.includes('bouwhek'));
    expect(bouw.every((c) => c.category === 'gemeente')).toBe(true);
    expect(bouw.length).toBeGreaterThanOrEqual(2);
    expect(bouw.some((c) => c.assets.banner)).toBe(true); expect(bouw.some((c) => c.assets.billboard)).toBe(true);
    for (const c of bouw) expect(c.source.license).toBeTruthy();
  });
  it('terugval levert assets voor beide formaten', () => {
    const r = createCampaignRegistry(fallbackBouwhekCampaigns());
    for (const f of BOUW_FORMATS) expect(r.assets(f).length).toBeGreaterThan(0);
  });
});
