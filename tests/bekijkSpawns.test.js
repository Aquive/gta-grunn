import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mergeCityTiles } from '../src/lib/cityTiles.js';
import { decodeGround } from '../src/lib/bgt.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { placeAbris } from '../src/lib/abriPlacement.js';
import { createInteractables } from '../src/lib/interactables.js';
import { createFootprintIndex, clearDistance } from '../src/lib/facadeAnchors.js';
import { framingPose, framingForHeight, fovForHeight, MIN_DIST } from '../src/lib/viewMode.js';
import { abriItems, facadeItems, plateItems, bannerItems } from '../src/lib/interactSources.js';
import { unpackCity } from '../src/lib/cityPack.js';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url));
const city = unpackCity(JSON.parse(read('city.json')));
mergeCityTiles(city, city.tiles.map((t) => JSON.parse(read(t.file))));
city.ground = decodeGround(read('ground.bin'));
const index = createFootprintIndex(city.buildings);
const heading = (nx, nz) => Math.atan2(-nx, nz); // kijkrichting tegen de normaal in (0 = -z, π/2 = +x)
const lookingAt = (it) => heading(it.nx, it.nz);

describe('abri-spawns (bekijkmodus)', () => {
  const stops = city.props.filter((p) => p.kind === 'busstop');
  const pls = placeAbris(stops, city, createSiteIndex(city));
  const items = abriItems(stops, pls, () => 0);
  const reg = createInteractables();
  reg.addMany(items);
  it('3 items per abri', () => expect(items).toHaveLength(stops.length * 3));
  it('1,5 m voor elk item, kijkend naar het item, kiest E een item van dezelfde abri', () => {
    const bad = [];
    for (const it of items) {
      const x = it.x + it.nx * 1.5, z = it.z + it.nz * 1.5;
      const hit = reg.pick(x, z, lookingAt(it));
      if (!hit || hit.id.split(':')[1] !== it.id.split(':')[1]) bad.push(it.id);
    }
    expect(bad).toEqual([]);
  });
  it('de bekijkcamera staat nooit in een pand en blijft (ingekort) vóór de eerste gevel', () => {
    const bad = [];
    const clear = (x, z, dx, dz, max) => clearDistance(index, x, z, dx, dz, max);
    for (const it of items) {
      const p = framingPose(it, 1, null, clear);
      if (index.at(p.pos[0], p.pos[2])) bad.push(`${it.id} @${it.x.toFixed(1)},${it.z.toFixed(1)} inPand=${!!index.at(it.x, it.z)} d=${Math.hypot(p.pos[0]-it.x,p.pos[2]-it.z).toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Goudkantoor en hoge torens', () => {
  const clear = (x, z, dx, dz, max) => clearDistance(index, x, z, dx, dz, max);
  const infoApi = { infoForBuilding: (b) => (/goudkantoor/i.test(b.name ?? '') || b.landmark ? { titel: b.name ?? b.landmark } : null) };
  const items = facadeItems(city.buildings, infoApi, () => 0, index);
  it('Goudkantoor heeft gevelankers en een camera buiten het pand', () => {
    const gk = items.filter((i) => /goudkantoor/i.test(i.label));
    expect(gk.length).toBeGreaterThan(0);
    for (const it of gk) expect(index.at(framingPose(it, 1, null, clear).pos[0], framingPose(it, 1, null, clear).pos[2])).toBeNull();
  });
  it('torens: bij elk landmark-pand past de top in beeld (beeldhoek ≤ 95°)', () => {
    for (const it of items.filter((i) => i.framing.topY)) {
      const p = framingPose(it, 1, null, clear);
      expect(p.fov).toBeLessThanOrEqual(95);
      expect(p.fov).toBeGreaterThanOrEqual(60);
    }
  });
});

describe('framing', () => {
  it('lage panden houden de oude framing; hoge krijgen topY en meer afstand', () => {
    expect(framingForHeight(10).topY).toBeUndefined();
    const t = framingForHeight(97);
    expect(t.topY).toBe(97);
    expect(t.dist).toBeGreaterThan(60);
  });
  it('fovForHeight: dichterbij of hoger = bredere beeldhoek, nooit onder de minimale', () => {
    const near = fovForHeight(20, 2, 44, 97), far = fovForHeight(70, 2, 44, 97);
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThanOrEqual(60);
  });
  it('clear kort de afstand in, nooit onder MIN_DIST', () => {
    const it = { x: 0, z: 0, nx: 0, nz: 1, framing: { dist: 8 } };
    expect(framingPose(it, 1, null, () => 3).pos[2]).toBeCloseTo(3);
    expect(framingPose(it, 1, null, () => 0).pos[2]).toBeCloseTo(MIN_DIST);
    expect(framingPose(it, 1, null, null).pos[2]).toBeCloseTo(8);
  });
});

describe('clearDistance', () => {
  const b = { id: 1, footprint: [[10, -5], [20, -5], [20, 5], [10, 5], [10, -5]] };
  const idx = createFootprintIndex([b]);
  it('stopt voor de gevel', () => expect(clearDistance(idx, 0, 0, 1, 0, 30)).toBeGreaterThan(8.5));
  it('geeft max in open ruimte', () => expect(clearDistance(idx, 0, 0, -1, 0, 30)).toBe(30));
  it('staat de wand hoogstens 10 m + marge', () => expect(clearDistance(idx, 0, 0, 1, 0, 30)).toBeLessThan(10));
});

describe('straatnaamborden en spandoeken', () => {
  it('plateItems: normaal volgt rot', () => {
    const [p] = plateItems([{ name: 'Oosterstraat', x: 1, z: 2, rot: Math.PI / 2 }], () => 0.3);
    expect(p.nx).toBeCloseTo(1); expect(p.nz).toBeCloseTo(0, 5);
    expect(p.info().titel).toContain('Oosterstraat');
    expect(p.y).toBe(0.3);
  });
  it('bannerItems: punt ligt voor de gevel op afstand s', () => {
    const layouts = [{ society: { id: 'x', name: 'Vereniging', street: 'Markt' }, edge: { a: [0, 0], u: [1, 0], n: [0, 1] }, banners: [{ s: 4, yTop: 3, w: 3, h: 1, text: 'MOI' }] }];
    const [b] = bannerItems(layouts, () => 0);
    expect(b.x).toBeCloseTo(4); expect(b.z).toBeCloseTo(0.1);
    expect(b.framing.lookY).toBeCloseTo(2.5);
    expect(b.info().omschrijving).toContain('MOI');
  });
});
