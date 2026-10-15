import { describe, it, expect } from 'vitest';
import {
  FREESTANDING_BILLBOARDS, FREE_PANEL, BILLBOARD_FORMAT, billboardSurfaceId, wallPanelSize, planBillboards, panelCorners,
  freeFrameParts, assignBillboardAssets, fallbackBillboardCampaigns, thinWalls,
} from '../src/lib/billboards.js';
import { createCampaignRegistry } from '../src/lib/campaigns.js';
import { createSurfaceRegistry } from '../src/lib/surfaces.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { readFileSync } from 'node:fs';

const walls = [
  { id: 'a:0', x: 10, z: 20, nx: 0, nz: 1, w: 5, y0: 6, y1: 8.8, dist: 0.15 },
  { id: 'b:1', x: -4, z: 9, nx: 1, nz: 0, w: 4, y0: 3, y1: 5.25, dist: 0.2 },
];
const campaigns = JSON.parse(readFileSync('public/campaigns.json', 'utf8'));

describe('billboards als surfaces', () => {
  it('nummert vrijstaande eerst, daarna gevel, met surface-id billboard:<n>', () => {
    const items = planBillboards(walls);
    expect(items).toHaveLength(FREESTANDING_BILLBOARDS.length + 2);
    expect(items[0].surfaceId).toBe('billboard:0');
    expect(items.map((i) => i.kind)).toEqual([...FREESTANDING_BILLBOARDS.map(() => 'free'), 'wall', 'wall']);
    expect(new Set(items.map((i) => i.surfaceId)).size).toBe(items.length);
    expect(billboardSurfaceId(7)).toBe('billboard:7');
  });

  it('gevelpaneel is 16:9 en past op de muur', () => {
    const s = wallPanelSize({ width: 12, height: 15 });
    expect(s.w).toBe(5);
    expect(s.w / (s.y1 - s.y0)).toBeCloseTo(16 / 9);
    expect(s.y1).toBeLessThan(14);
    expect(wallPanelSize({ width: 6.5, height: 8 }).w).toBeCloseTo(5);
    expect(wallPanelSize({ width: 6.5, height: 8 }).y0).toBeGreaterThan(0);
  });

  it('vrijstaande billboards liggen binnen het speelgebied, hebben een eenheidsnormaal en 16:9', () => {
    const city = JSON.parse(readFileSync('public/city.json', 'utf8'));
    expect(FREE_PANEL.w / FREE_PANEL.h).toBeCloseTo(16 / 9);
    expect(FREESTANDING_BILLBOARDS.length).toBeGreaterThanOrEqual(4);
    for (const b of FREESTANDING_BILLBOARDS) {
      expect(Math.hypot(b.nx, b.nz)).toBeCloseTo(1);
      expect(pointInPolygon([b.x, b.z], city.playArea)).toBe(true);
    }
  });

  it('panelCorners: vier hoeken op de juiste hoogte en breedte, vóór de muur', () => {
    const [it] = planBillboards([], [{ id: 'k', x: 0, z: 0, nx: 0, nz: 1 }]);
    const c = panelCorners(it, 2);
    expect(c).toHaveLength(4);
    expect(c[0][1]).toBeCloseTo(2 + FREE_PANEL.y0);
    expect(c[2][1]).toBeCloseTo(2 + FREE_PANEL.y0 + FREE_PANEL.h);
    expect(Math.abs(c[1][0] - c[0][0])).toBeCloseTo(FREE_PANEL.w);
    const wall = planBillboards(walls, [])[0];
    expect(panelCorners(wall, 0)[0][2]).toBeCloseTo(20.15);
  });

  it('freeFrameParts: twee masten en een achterplaat achter het paneel', () => {
    const [it] = planBillboards([], [{ id: 'k', x: 5, z: 5, nx: 0, nz: 1 }]);
    const parts = freeFrameParts(it, 1);
    expect(parts.map((p) => p.kind)).toEqual(['mast', 'mast', 'frame']);
    for (const p of parts) expect(p.cz).toBeLessThan(5); // achter het vlak (normaal +z)
    expect(parts[2].cy).toBeCloseTo(1 + FREE_PANEL.y0 + FREE_PANEL.h / 2);
    expect(parts[0].cy - parts[0].sy / 2).toBeCloseTo(1);
  });
});

describe('billboardcampagnes', () => {
  const reg = createCampaignRegistry(campaigns);

  it('campaigns.json heeft meerdere billboard-assets en de PTT-campagne heeft er ook één', () => {
    expect(reg.errors).toEqual([]);
    expect(reg.assets(BILLBOARD_FORMAT).length).toBeGreaterThanOrEqual(5);
    expect(reg.get('ptt').assets[BILLBOARD_FORMAT]).toBeTruthy();
    expect(reg.get('ptt').assets.poster_abri).toBeTruthy();
  });

  it('keuze is deterministisch en gebruikt de campagnes', () => {
    const items = planBillboards(walls);
    const a = assignBillboardAssets(reg, items), b = assignBillboardAssets(createCampaignRegistry(campaigns), items);
    expect(a.size).toBe(items.length);
    expect([...a].map(([n, x]) => [n, x.campaignId])).toEqual([...b].map(([n, x]) => [n, x.campaignId]));
    expect(new Set([...a.values()].map((x) => x.campaignId)).size).toBeGreaterThan(1);
  });

  it('weight 0 en geldigheidsdatum worden gerespecteerd', () => {
    const items = planBillboards(walls);
    const only = createCampaignRegistry({ campaigns: campaigns.campaigns.map((c) => ({ ...c, weight: c.id === 'ptt' ? 1 : 0 })) });
    for (const x of assignBillboardAssets(only, items).values()) expect(x.campaignId).toBe('ptt');
    const none = createCampaignRegistry({ campaigns: campaigns.campaigns.map((c) => ({ ...c, valid: { from: '2099-01-01' } })) });
    expect(assignBillboardAssets(none, items, { date: '2026-10-01' }).size).toBe(0);
  });

  it('billboards en abri-posters delen één campagne zonder extra code', () => {
    const items = planBillboards(walls);
    const reg2 = createCampaignRegistry({ campaigns: campaigns.campaigns.filter((c) => c.id === 'ptt') });
    expect(assignBillboardAssets(reg2, items).get(0).campaignId).toBe('ptt');
    expect(reg2.assets('poster_abri')[0].campaignId).toBe('ptt');
  });

  it('surfaces registreren met formaat billboard (16:9, contain)', () => {
    const items = planBillboards(walls);
    const surfaces = createSurfaceRegistry();
    for (const it of items) surfaces.register({ id: it.surfaceId, type: it.kind === 'free' ? 'billboard_free' : 'billboard_wall', format: BILLBOARD_FORMAT, width: it.w, height: it.h, lit: true, position: [it.x, 0, it.z] });
    expect(surfaces.byFormat(BILLBOARD_FORMAT)).toHaveLength(items.length);
    expect(surfaces.get('billboard:0').aspectRatio).toBeCloseTo(FREE_PANEL.w / FREE_PANEL.h);
    expect(surfaces.fitFor(BILLBOARD_FORMAT)).toBe('contain');
  });

  it('terugvalcampagnes geven een geldig register', () => {
    const r = createCampaignRegistry(fallbackBillboardCampaigns());
    expect(r.errors).toEqual([]);
    expect(r.assets(BILLBOARD_FORMAT).length).toBe(5);
  });
});

describe('billboards: uitdunnen', () => {
  it('houdt de grootste helft, niet te dicht bij elkaar, in de oorspronkelijke volgorde', () => {
    const ws = Array.from({ length: 10 }, (_, i) => ({ id: `w${i}`, x: i * 100, z: 0, w: 1 + i, y0: 0, y1: 1 }));
    ws.push({ id: 'buur', x: 905, z: 0, w: 20, y0: 0, y1: 1 }); // groter, maar binnen 35 m van w9
    const kept = thinWalls(ws);
    expect(kept.length).toBe(6);
    expect(kept.map((w) => w.id)).toEqual(['w4', 'w5', 'w6', 'w7', 'w8', 'buur']); // w9 valt weg naast de grotere buur
  });
});
