import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createAdAtlas } from '../src/adAtlas.js';
import { buildReclamezuilen } from '../src/reclamezuil.js';
import { buildLantaarnposters } from '../src/lantaarnposter.js';
import { createVerkiezingsbord } from '../src/verkiezingsbord.js';
import { createPosterAtlas, abriPosterQuads } from '../src/abri.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ZUIL_SITES, ZUIL_FACES } from '../src/lib/reclamezuil.js';
import { BORD_LOCATIONS, BORD_SLOTS } from '../src/lib/verkiezingsbord.js';
import { createCampaignRegistry, dayKey, sloganOf } from '../src/lib/campaigns.js';
import { adItems } from '../src/lib/interactSources.js';

const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
const canvas = () => ({ width: 0, height: 0, getContext: () => ctx });
const lamps = Array.from({ length: 200 }, (_, i) => ({ x: (i % 20) * 12 - 100, z: Math.floor(i / 20) * 12 - 100, style: 'classic', rot: 0 }));

function day(date) {
  const cbs = [];
  return { date, onDayChange: (cb) => cbs.push(cb), fire(d) { this.date = d; for (const cb of cbs) cb(d); } };
}

function world({ date = { y: 2026, m: 10, d: 15 }, fetchJson = async () => json } = {}) {
  const ads = createAdAtlas({ dom: true, fetchJson, loadImage: async (p) => ({ naturalWidth: 512, naturalHeight: 768, src: p }), createCanvas: canvas }); // alle campagnes hebben een webp
  const scene = new THREE.Scene();
  const zuil = buildReclamezuilen({ groundAt: () => 0, ads });
  const lp = buildLantaarnposters(lamps, { groundAt: () => 0, skip: () => false, ads });
  scene.add(zuil.group, lp.group);
  const d = day(date);
  const bord = createVerkiezingsbord({ scene, day: d, ads });
  // abri: twee haltes via de bestaande adapter
  const pa = createPosterAtlas(ads), geos = [], quads = [];
  let vtx = 0;
  [[0, 0], [40, 0]].forEach(([x, z], i) => {
    for (const q of abriPosterQuads()) {
      q.geo.applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0, z));
      quads.push({ abri: i, slot: q.slot, start: vtx, uv0: Array.from(q.geo.attributes.uv.array) });
      vtx += 4; geos.push(q.geo);
    }
  });
  const abriGeo = mergeGeometries(geos);
  scene.add(new THREE.Mesh(abriGeo, pa.material));
  pa.setTargets({ ids: ['A', 'B'], geo: abriGeo, quads });
  ads.build(scene, d.date);
  return { ads, scene, zuil, lp, bord, d };
}

describe('gedeelde reclame-atlas (src/adAtlas.js)', () => {
  it('alle staande postervlakken in één mesh, losse postermeshes weg, lifted', async () => {
    const { ads, scene, lp } = world();
    const names = [];
    scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) names.push(o.name); });
    expect(names).toEqual(['reclame-posters', 'reclame-frames']); // geen billboards in deze wereld → geen brede mesh
    expect(scene.getObjectByName('reclamezuil-frame')).toBeUndefined(); // frames opgegaan in de BatchedMesh
    const mesh = ads.meshes.portrait;
    const nQuads = ZUIL_SITES.length * ZUIL_FACES + lp.sites.length * 2 + BORD_LOCATIONS.length * (BORD_SLOTS + 1) + 2 * 3;
    expect(mesh.geometry.attributes.position.count).toBe(nQuads * 4);
    expect(mesh.geometry.index.count).toBe(nQuads * 6);
    expect(mesh.geometry.userData.lifted).toBe(true);
    await ads.ready;
    expect(ads.materials.portrait.map).toBeTruthy();
    const L = ads.layouts.portrait;
    expect(L.width).toBeLessThanOrEqual(4096); expect(L.height).toBeLessThanOrEqual(4096);
  });

  it('kiest per surface een asset en zet uv binnen de atlas', async () => {
    const { ads, zuil, lp } = world();
    await ads.ready;
    const a = ads.assetOf('zuil:0:0');
    expect(a?.format).toBe('poster_vertical');
    expect(zuil.surfaces.get('zuil:0:0').asset).toBe(a);
    expect(ads.assetOf(`lantaarn:${lp.sites[0].lamp}:front`)).toBe(ads.assetOf(`lantaarn:${lp.sites[0].lamp}:back`));
    expect(ads.assetOf('abri:A:front')?.format).toBe('poster_abri');
    const uv = ads.meshes.portrait.geometry.attributes.uv;
    for (let v = 0; v < uv.count; v++) { expect(uv.getX(v)).toBeGreaterThanOrEqual(0); expect(uv.getX(v)).toBeLessThanOrEqual(1); }
    // abri-dienstregeling en verkiezingskopstrook hebben een eigen vak (niet op 0,0)
    expect(ads.sources.find((s) => s.name === 'verkiezing').entries).toBe(json.campaigns.filter((c) => c.placements.includes('verkiezingsbord')).length); // alleen placement `verkiezingsbord` in de atlas
    expect(ads.sources.find((s) => s.name === 'verkiezing').entries).toBe(8);
  });

  it('frames: één BatchedMesh; verkiezing op datum, lantaarns voorbij 70 m en bij omrijden weg', () => {
    const { ads, lp, bord, d } = world();
    const bm = ads.frames;
    expect(bm.isBatchedMesh).toBe(true);
    expect(bm.castShadow).toBe(true);
    const vis = () => { let n = 0; for (let i = 0; i < ZUIL_SITES.length + lp.sites.length + BORD_LOCATIONS.length; i++) n += bm.getVisibleAt(i) ? 1 : 0; return n; };
    expect(vis()).toBe(ZUIL_SITES.length); // lantaarns pas na de eerste frame (afstand), borden buiten verkiezingstijd uit
    const cam = new THREE.PerspectiveCamera(); cam.position.set(lp.sites[0].x, 2, lp.sites[0].z); cam.updateMatrixWorld();
    bm.onBeforeRender({}, new THREE.Scene(), cam, bm.geometry, bm.material);
    const near = vis() - ZUIL_SITES.length;
    expect(near).toBeGreaterThan(0); expect(near).toBeLessThan(lp.sites.length);
    lp.breakLamp(lp.sites[0].lamp);
    expect(vis() - ZUIL_SITES.length).toBe(near - 1);
    d.fire({ y: 2027, m: 3, d: 1 });
    expect(vis() - ZUIL_SITES.length - (near - 1)).toBe(BORD_LOCATIONS.length);
    expect(bord.frames.batched).toBe(true);
  });

  it('verkiezingsposters aan/uit op de speldatum zonder nieuwe atlas', async () => {
    const { ads, d } = world({ date: { y: 2026, m: 10, d: 15 } });
    await ads.ready;
    const tex = ads.materials.portrait.map;
    expect(ads.surfaceVisible('verkiezing:0:0')).toBe(false);
    d.fire({ y: 2027, m: 3, d: 1 });
    ads.setDate(d.date);
    expect(ads.surfaceVisible('verkiezing:0:0')).toBe(true);
    expect(ads.materials.portrait.map).toBe(tex);
    expect(ads.assetOf('verkiezing:0:0')?.category).toBe('fictional_politics');
  });

  it('speldatum: alleen opnieuw kiezen als een campagne een geldigheidsdatum heeft', async () => {
    const dated = { campaigns: json.campaigns.map((c) => (c.id === 'ptt' ? { ...c, valid: { from: '2026-10-01', to: '2026-10-20' } } : c)) };
    const { ads } = world({ fetchJson: async () => dated, date: { y: 2026, m: 10, d: 15 } });
    await ads.ready;
    expect(ads.assetOf('zuil:0:0')).toBeTruthy();
    const faces = () => ZUIL_SITES.flatMap((s, n) => [0, 1, 2].map((f) => ads.assetOf(`zuil:${n}:${f}`)?.campaignId));
    const ptt = faces();
    ads.setDate({ y: 2026, m: 11, d: 1 }); // PTT niet meer geldig → andere keuze
    const after = faces();
    expect(after.every(Boolean)).toBe(true);
    expect(ptt).toContain('ptt');
    expect(after).not.toContain('ptt');
  });
});

describe('campagnes: datum, slogan', () => {
  it('dayKey leest ook de speldatum {y, m, d}', () => {
    expect(dayKey({ y: 2027, m: 3, d: 1 })).toBe('2027-03-01');
    expect(dayKey('2027-03-01T10:00')).toBe('2027-03-01');
  });
  it('registry.dated alleen bij een geldigheidsdatum', () => {
    expect(createCampaignRegistry({ campaigns: json.campaigns.filter((c) => c.category !== 'prikbord') }).dated).toBe(false); // flyers hebben wel een geldigheidsdatum
    expect(createCampaignRegistry({ campaigns: [{ ...json.campaigns[0], valid: { to: '2027-01-01' } }] }).dated).toBe(true);
  });
  it('sloganOf: campagne-slogan, anders uit het ontwerp', () => {
    const reg = createCampaignRegistry(json);
    expect(sloganOf(reg.assets('poster_vertical').find((a) => a.campaignId === 'ptt'))).toMatch(/wind draait/);
    expect(sloganOf(reg.assets('billboard').find((a) => a.campaignId === 'ptt'))).toBe('Samen naar wind mee.'); // eigen tekst per formaat
    const kk = json.campaigns.find((c) => c.id === 'kamerkrap');
    const own = createCampaignRegistry({ campaigns: [{ ...kk, slogan: 'Eigen slogan' }] });
    expect(sloganOf(own.assets('poster_abri')[0])).toBe('Eigen slogan');
    expect(sloganOf(own.assets('billboard')[0])).toBe('Klein wonen. Groot betalen.');
    expect(sloganOf(null)).toBe(null);
  });
});

describe('bekijkmodus reclame (adItems)', () => {
  it('items met campagnenaam en slogan; abri-types overgeslagen', () => {
    const reg = createCampaignRegistry(json);
    const asset = reg.assets('poster_vertical').find((a) => a.campaignId === 'ptt');
    const surfaces = [
      { id: 'zuil:0:0', type: 'zuil_poster', position: [10, 1.7, 5], normal: [0, 0, 1], width: 0.9, height: 1.35 },
      { id: 'billboard:0', type: 'billboard_free', position: [0, 7, 0], normal: [1, 0, 0], width: 7.2, height: 4.05 },
      { id: 'abri:A:front', type: 'abri_poster', position: [0, 1, 0], normal: [0, 0, 1] },
    ];
    const items = adItems(surfaces, () => 0.5, (id) => (id === 'zuil:0:0' ? asset : null));
    expect(items.map((i) => i.id)).toEqual(['reclame:zuil:0:0', 'reclame:billboard:0']);
    const info = items[0].info();
    expect(info.titel).toBe('Partij Tegen Tegenwind');
    expect(info.omschrijving).toMatch(/wind draait/);
    expect(items[0].framing.lookY).toBeCloseTo(1.2);
    expect(items[1].framing.dist).toBeGreaterThanOrEqual(6);
    expect(items[1].info().titel).toBeTruthy(); // zonder asset: label als titel
  });
});
