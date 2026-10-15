import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createAdAtlas } from '../src/adAtlas.js';
import { createPrikbord, prikbordFrameGeometry } from '../src/prikbord.js';
import { PRIKBORD_SITES, prikbordLayout } from '../src/lib/prikbord.js';
import { adItems } from '../src/lib/interactSources.js';
import { createVerkiezingsbord } from '../src/verkiezingsbord.js';

const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
const canvas = () => ({ width: 0, height: 0, getContext: () => ctx });

async function world(date = { y: 2026, m: 10, d: 15 }) {
  const ads = createAdAtlas({ dom: true, fetchJson: async () => json, loadImage: async (p) => ({ naturalWidth: 512, naturalHeight: 768, src: p }), createCanvas: canvas, multiDraw: true });
  const scene = new THREE.Scene();
  const pb = createPrikbord({ scene, ads });
  ads.build(scene, date);
  await ads.ready;
  return { ads, scene, pb };
}
const total = PRIKBORD_SITES.reduce((a, s) => a + prikbordLayout(s.n).length, 0);

describe('prikbord (bouw)', () => {
  it('flyers op de gedeelde atlas (poster_small staand, square breed), frames in de BatchedMesh', async () => {
    const { ads, scene } = await world();
    const nSq = PRIKBORD_SITES.flatMap((s) => prikbordLayout(s.n)).filter((f) => f.format === 'square').length;
    expect(ads.meshes.portrait.geometry.attributes.position.count).toBe((total - nSq) * 4);
    expect(ads.meshes.wide.geometry.attributes.position.count).toBe(nSq * 4);
    expect(scene.getObjectByName('prikbord-frames')).toBeUndefined();
    expect(ads.frames).toBeTruthy();
    expect(ads.frames.name).toBe('reclame-frames');
  });
  it('registreert een surface per flyer met id prikbord:<n>:<slot> en normaal naar voren', async () => {
    const { pb } = await world();
    const list = pb.surfaces.list();
    expect(list).toHaveLength(total);
    const s = list.find((x) => x.id === 'prikbord:0:0');
    const site = PRIKBORD_SITES[0];
    expect(s.type).toBe('prikbord_flyer');
    expect(s.normal[0]).toBeCloseTo(Math.sin(site.facing), 2);
    expect(Math.hypot(s.position[0] - site.x, s.position[2] - site.z)).toBeLessThan(1.2);
    expect(s.position[1]).toBeGreaterThan(1.0);
    expect(s.position[1]).toBeLessThan(2.3);
  });
  it('flyers liggen 1-4 cm voor het kurk (kurk zit op 2,5 cm)', async () => {
    const { pb } = await world();
    for (const site of PRIKBORD_SITES) for (const s of pb.surfaces.list().filter((x) => x.id.startsWith(`prikbord:${site.n}:`))) {
      const d = (s.position[0] - site.x) * Math.sin(site.facing) + (s.position[2] - site.z) * Math.cos(site.facing); // afstand tot de muur
      expect(d).toBeGreaterThan(0.025 + 0.01 - 0.006) // positie is op 1 cm afgerond;
      expect(d).toBeLessThan(0.025 + 0.04 + 0.006);
    }
  });
  it('keuze: elke flyer een prikbordcampagne; geen verkiezings- of lantaarnbleed', async () => {
    const { ads } = await world();
    const a = ads.assetOf('prikbord:0:0');
    expect(a.campaign.category).toBe('prikbord');
    const ids = new Set(PRIKBORD_SITES[0] && prikbordLayout(0).map((f) => ads.assetOf(`prikbord:0:${f.slot}`)?.campaignId));
    expect(ids.size).toBeGreaterThanOrEqual(7);
  });
  it('verkiezingsbord kiest nooit een flyer', async () => {
    const ads = createAdAtlas({ dom: true, fetchJson: async () => json, loadImage: async () => null, createCanvas: canvas, multiDraw: true });
    const scene = new THREE.Scene();
    const bord = createVerkiezingsbord({ scene, ads });
    createPrikbord({ scene, ads });
    ads.build(scene, { y: 2027, m: 3, d: 1 });
    await ads.ready;
    for (const s of bord.surfaces.list()) expect(ads.assetOf(s.id)?.campaign.category).not.toBe('prikbord');
  });
  it('geldigheidsperiode: flyers verdwijnen (vlak uit) als geen campagne meer actief is', async () => {
    const { ads } = await world();
    const before = PRIKBORD_SITES.flatMap((s) => prikbordLayout(s.n).map((f) => `prikbord:${s.n}:${f.slot}`));
    expect(before.every((id) => ads.surfaceVisible(id))).toBe(true);
    // een periode waarin alleen de campagnes zonder geldigheid (of nog geldig) overblijven: minder actieve dan flyers
    ads.setDate({ y: 2030, m: 1, d: 1 });
    const open = before.filter((id) => ads.surfaceVisible(id));
    expect(open.length).toBeGreaterThan(0);
    const ids = new Set(open.map((id) => ads.assetOf(id).campaignId));
    for (const id of ids) {
      const c = json.campaigns.find((x) => x.id === id);
      expect(!c.valid?.to || c.valid.to >= '2030-01-01').toBe(true);
    }
  });
  it('bekijkmodus: adItems herkent de flyers', async () => {
    const { ads } = await world();
    const items = adItems(ads.surfaces().filter((s) => ads.surfaceVisible(s.id)), () => 0, ads.assetOf);
    const it0 = items.find((i) => i.id === 'reclame:prikbord:0:0');
    expect(it0).toBeTruthy();
    expect(it0.info().titel).toBeTruthy();
  });
  it('frame-geometrie heeft kleur en geen uv; post-variant is hoger', () => {
    const w = prikbordFrameGeometry(false), p = prikbordFrameGeometry(true);
    expect(w.attributes.color).toBeTruthy(); expect(w.attributes.uv).toBeUndefined();
    p.computeBoundingBox(); w.computeBoundingBox();
    expect(p.boundingBox.min.y).toBeCloseTo(0); expect(w.boundingBox.min.y).toBeGreaterThan(0.9);
  });
});
