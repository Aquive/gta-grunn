import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mergeCityTiles } from '../src/lib/cityTiles.js';
import { decodeGround } from '../src/lib/bgt.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { createSurfaceRegistry } from '../src/lib/surfaces.js';
import { FORMATS } from '../src/lib/adAtlas.js';
import {
  ZUIL_SITES, ZUIL_FACES, ZUIL_FORMAT, ZUIL_POSTER_W, ZUIL_POSTER_H, ZUIL_R, zuilSurfaceId, zuilSurfaceDesc,
  zuilFaces, zuilRing, zuilRegistry, pickZuilPosters,
} from '../src/lib/reclamezuil.js';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url));
const json = JSON.parse(read('campaigns.json'));

describe('zuil-locaties', () => {
  it('8 tot 12 unieke plekken met naam', () => {
    expect(ZUIL_SITES.length).toBeGreaterThanOrEqual(8);
    expect(ZUIL_SITES.length).toBeLessThanOrEqual(12);
    expect(new Set(ZUIL_SITES.map((s) => s.name)).size).toBe(ZUIL_SITES.length);
    for (let i = 0; i < ZUIL_SITES.length; i++) for (let j = i + 1; j < ZUIL_SITES.length; j++) {
      expect(Math.hypot(ZUIL_SITES[i].x - ZUIL_SITES[j].x, ZUIL_SITES[i].z - ZUIL_SITES[j].z)).toBeGreaterThan(20);
    }
  });
  it('elke plek: voetgangersgebied, 3 m vrij van gebouw, water en rijbaan (city.json + ground.bin)', () => {
    const city = JSON.parse(read('city.json'));
    mergeCityTiles(city, city.tiles.map((t) => JSON.parse(read(t.file))));
    city.ground = decodeGround(read('ground.bin'));
    const site = createSiteIndex(city);
    const ok = new Set(['trottoir', 'voetgangers', 'verhard']);
    const bad = [];
    for (const s of ZUIL_SITES) {
      for (let a = 0; a < 16; a++) for (const r of [0, 1.5, 3]) {
        const x = s.x + Math.cos((a / 16) * 6.283) * r, z = s.z + Math.sin((a / 16) * 6.283) * r;
        if (!ok.has(site.classAt(x, z)) || site.inBuilding(x, z) || site.inWater(x, z)) bad.push(`${s.name} (${s.x}, ${s.z}) bij r=${r}`);
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
});

describe('zuilgeometrie', () => {
  it('drie vlakken, uitwaartse normalen 120 graden uit elkaar, vlak breed genoeg voor de poster', () => {
    const f = zuilFaces();
    expect(f).toHaveLength(ZUIL_FACES);
    for (const x of f) {
      expect(Math.hypot(...x.normal)).toBeCloseTo(1);
      expect(x.mid[0] * x.normal[0] + x.mid[1] * x.normal[1]).toBeCloseTo(ZUIL_R / 2); // apothema = R/2
      expect(x.edge).toBeGreaterThan(ZUIL_POSTER_W);
    }
    expect(f[0].normal[0] * f[1].normal[0] + f[0].normal[1] * f[1].normal[1]).toBeCloseTo(-0.5);
  });
  it('poster heeft de verhouding van poster_vertical', () => {
    expect(ZUIL_POSTER_W / ZUIL_POSTER_H).toBeCloseTo(FORMATS[ZUIL_FORMAT].aspect);
  });
  it('botsingsring rond de plek', () => {
    const ring = zuilRing({ x: 10, z: 20 });
    expect(ring).toHaveLength(8);
    for (const [x, z] of ring) expect(Math.hypot(x - 10, z - 20)).toBeCloseTo(0.7);
  });
});

describe('zuil-surfaces en posterkeuze', () => {
  it('surface-ids zuil:<n>:<face> en registratie in de surface-registry', () => {
    const reg = createSurfaceRegistry();
    for (let n = 0; n < ZUIL_SITES.length; n++) for (let f = 0; f < ZUIL_FACES; f++) reg.register(zuilSurfaceDesc(n, f, [n, 1, f]));
    expect(reg.size).toBe(ZUIL_SITES.length * ZUIL_FACES);
    expect(reg.get(zuilSurfaceId(2, 1))).toMatchObject({ id: 'zuil:2:1', type: 'zuil_poster', format: 'poster_vertical', lit: true });
  });
  it('campaigns.json heeft een poster_vertical-asset (PTT) met herkomst', () => {
    const reg = zuilRegistry(json);
    expect(reg.errors).toEqual([]);
    expect(reg.assets(ZUIL_FORMAT).some((a) => a.campaignId === 'ptt')).toBe(true);
  });
  it('terugval op placeholders geeft genoeg verschillende posters', () => {
    expect(zuilRegistry(json).assets(ZUIL_FORMAT).length).toBeGreaterThanOrEqual(4);
  });
  it('deterministisch per zuil, drie verschillende posters per zuil, variatie tussen zuilen', () => {
    const reg = zuilRegistry(json);
    const a = pickZuilPosters(reg, 3), b = pickZuilPosters(reg, 3);
    expect(a).toHaveLength(3);
    expect(a.map((x) => x.campaignId)).toEqual(b.map((x) => x.campaignId));
    expect(new Set(a).size).toBe(3);
    const firsts = new Set(ZUIL_SITES.map((_, n) => pickZuilPosters(reg, n)[0].campaignId));
    expect(firsts.size).toBeGreaterThan(1);
  });
});
