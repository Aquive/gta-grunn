import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  MAST_ROWS, MAST, WALL_FLAG, WIND, SEGMENTS, planWallFlags, planVlaggen, flagCloth, poleParts, assignVlagAssets,
  fallbackVlagCampaigns, vlagSurfaceId, VLAG_FORMAT,
} from '../src/lib/vlag.js';
import { createFootprintIndex, insideOther } from '../src/lib/facadeLayout.js';
import { createCampaignRegistry } from '../src/lib/campaigns.js';
import { FORMATS } from '../src/lib/adAtlas.js';
import { buildVlaggen } from '../src/vlag.js';
import { createAdAtlas } from '../src/adAtlas.js';
import { unpackCity } from '../src/lib/cityPack.js';

const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
const campaigns = JSON.parse(readFileSync('public/campaigns.json', 'utf8'));
const index = createFootprintIndex(city.buildings);
const items = planVlaggen(city, { index });
const masts = items.filter((i) => i.kind === 'mast'), walls = items.filter((i) => i.kind === 'wall');

describe('vlag: plekken', () => {
  it('formaat flag is 2:3', () => { expect(FORMATS.flag.aspect).toBeCloseTo(2 / 3, 6); });
  it('alle mastrijen blijven over en elke mast staat buiten panden', () => {
    expect(masts.length).toBe(MAST_ROWS.reduce((a, r) => a + r.pts.length, 0));
    expect(MAST_ROWS.length).toBeGreaterThanOrEqual(8); expect(MAST_ROWS.length).toBeLessThanOrEqual(12);
    for (const m of masts) expect(insideOther(index, null, [m.x, m.z])).toBe(false);
  });
  it('10-15 gevelvlaggen, één per pand, op een muur, buiten het pand', () => {
    expect(walls.length).toBeGreaterThanOrEqual(10); expect(walls.length).toBeLessThanOrEqual(15);
    expect(new Set(walls.map((w) => w.building)).size).toBe(walls.length);
    for (const w of walls) {
      expect(Math.hypot(w.nx, w.nz)).toBeCloseTo(1, 5);
      expect(insideOther(index, null, [w.x + w.nx * 0.5, w.z + w.nz * 0.5])).toBe(false);
    }
  });
  it('gevelvlaggen zijn deterministisch en liggen minstens 25 m uit elkaar', () => {
    const again = planWallFlags(city.buildings, city.pois, { index });
    expect(again.map((w) => w.id)).toEqual(walls.map((w) => w.id));
    for (let i = 0; i < walls.length; i++) for (let j = i + 1; j < walls.length; j++) expect(Math.hypot(walls[i].x - walls[j].x, walls[i].z - walls[j].z)).toBeGreaterThanOrEqual(WALL_FLAG.spacing);
  });
  it('surface-ids vlag:<n>, doorlopend genummerd, masten eerst', () => {
    items.forEach((it, i) => { expect(it.n).toBe(i); expect(it.surfaceId).toBe(vlagSurfaceId(i)); expect(it.surfaceId).toMatch(/^vlag:\d+$/); });
    expect(items.findIndex((i) => i.kind === 'wall')).toBe(masts.length);
  });
  it('vlakmaten 2:3: mast 1,0 × 1,5 m, gevel 0,6 × 0,9 m', () => {
    for (const it of items) expect(it.w / it.h).toBeCloseTo(2 / 3, 6);
    expect(masts[0].w).toBe(1.0); expect(masts[0].h).toBe(1.5); expect(walls[0].w).toBe(0.6); expect(walls[0].h).toBe(0.9);
  });
});

describe('vlag: doek en masten', () => {
  const m0 = masts[0];
  it('strook met segmenten: stok-zijde gewicht 0, vrije kant 1; uv 0..1', () => {
    const c = flagCloth(m0, 0);
    expect(c.nv).toBe((SEGMENTS + 1) * 2); expect(c.index.length).toBe(SEGMENTS * 6);
    expect(c.wave[0]).toBe(0); expect(c.wave[1]).toBe(0); expect(c.wave.at(-1)).toBe(1);
    expect(c.uv[0]).toEqual([0, 0]); expect(c.uv.at(-1)).toEqual([1, 1]);
  });
  it('voorkant: stok-zijde bij de mast, vrije kant op windlengte; achterkant gespiegeld', () => {
    const f = flagCloth(m0, 0), b = flagCloth(m0, 0, { side: 'back' });
    expect(f.pos[0][0]).toBeCloseTo(m0.x, 1);
    const last = f.pos.at(-1);
    expect(Math.hypot(last[0] - m0.x, last[2] - m0.z)).toBeCloseTo(m0.w, 1);
    expect((last[0] - m0.x) / m0.w).toBeCloseTo(WIND.dx, 1);
    expect(b.wave[0]).toBe(1); expect(b.wave.at(-1)).toBe(0);
    expect(b.f[0]).toBeCloseTo(-f.f[0], 6);
  });
  it('vlag op 4,2-5,7 m, mast 6 m; stok op ~4 m bij gevel', () => {
    const f = flagCloth(m0, 10);
    expect(Math.min(...f.pos.map((p) => p[1]))).toBeCloseTo(10 + MAST.flagBottom, 5);
    expect(Math.max(...f.pos.map((p) => p[1]))).toBeCloseTo(10 + MAST.flagBottom + MAST.flagH, 5);
    expect(poleParts(m0, 0)[0].b[1]).toBe(MAST.height);
    const st = poleParts(walls[0], 0)[0];
    expect(st.a[1]).toBeCloseTo(4, 1);
    expect(Math.hypot(st.b[0] - st.a[0], st.b[2] - st.a[2])).toBeCloseTo(WALL_FLAG.stickLen, 5);
  });
});

describe('vlag: keuze', () => {
  const reg = createCampaignRegistry(campaigns);
  it('campaigns.json heeft flag-assets (PTT en fictieve vlaggen)', () => {
    const names = reg.assets(VLAG_FORMAT).map((a) => a.campaignId);
    expect(names).toContain('ptt'); expect(names.length).toBeGreaterThanOrEqual(5);
  });
  it('elke vlag krijgt een asset; een mastrij deelt één campagne; deterministisch', () => {
    const picks = assignVlagAssets(reg, items, { date: '2026-10-15' });
    expect(picks.size).toBe(items.length);
    for (const row of MAST_ROWS) {
      const ids = new Set(masts.filter((m) => m.row === row.id).map((m) => picks.get(m.n).campaignId));
      expect(ids.size).toBe(1);
    }
    const again = assignVlagAssets(reg, items, { date: '2026-10-15' });
    expect([...again.values()].map((a) => a.campaignId)).toEqual([...picks.values()].map((a) => a.campaignId));
  });
  it('terugval levert flag-placeholders', () => {
    expect(createCampaignRegistry(fallbackVlagCampaigns()).assets(VLAG_FORMAT).length).toBeGreaterThanOrEqual(2);
  });
});

describe('vlag: bouw', () => {
  const ads = createAdAtlas({ dom: false });
  const scene = new THREE.Scene();
  const vl = buildVlaggen(city, { ads });
  scene.add(vl.group);
  ads.build(scene);

  it('surfaces flag, 2:3, in de staande atlas; voor + achter per vlag', () => {
    expect(vl.surfaces.list().length).toBe(items.length);
    for (const s of vl.surfaces.list()) { expect(s.format).toBe('flag'); expect(s.width / s.height).toBeCloseTo(2 / 3, 2); expect(s.position[1]).toBeGreaterThan(3); }
    const src = ads.sources.find((s) => s.name === 'vlag');
    expect(src.group).toBe('portrait'); expect(src.quads).toBe(items.length * 2);
    expect(vl.group.getObjectByName('vlaggen')).toBeUndefined();
  });
  it('wapper-attribuut aanwezig, geometrie lifted, hoekpunten = 2 doeken per vlag', () => {
    const mesh = scene.getObjectByName('reclame-posters');
    const w = mesh.geometry.attributes.adWave;
    expect(w).toBeTruthy();
    let moving = 0; for (let i = 0; i < w.count; i++) if (w.getY(i) > 0 && w.getX(i) > 0) moving++;
    expect(moving).toBeGreaterThan(items.length * 4);
    expect(mesh.geometry.userData.lifted).toBe(true);
    expect(mesh.geometry.attributes.position.count).toBe(items.length * 2 * (SEGMENTS + 1) * 2);
  });
  it('masten in reclame-frames', () => { expect(ads.frames ?? scene.getObjectByName('reclame-frames')).toBeTruthy(); });
});
