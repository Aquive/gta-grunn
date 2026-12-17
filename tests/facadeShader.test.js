import { describe, it, expect } from 'vitest';
import {
  WALL_MAT, wallMaterialCode, windowMaskOf, WINDOW_MASK, encodeOpen, decodeOpen, OPEN_BITS, lodWeights, LOD,
  packWindowTable, WIN_KIND, MAX_WINDOWS, MAX_PER_CELL, FACADE_SHADER_GLSL, GLASS_ALPHA,
} from '../src/lib/facadeShader.js';
import { photoFacadeChoice, BUCKET } from '../src/lib/facadeStyleData.js';
import { MATERIALS, psWithSpec } from '../src/lib/streetRef.js';

describe('wallMaterialCode', () => {
  it('volgt de fotometing/spec alleen als de kleur eruit komt', () => {
    expect(wallMaterialCode({ material: 'plaster', source: 'photo' }, { m: 'stone' })).toBe(WALL_MAT.stone);
    expect(wallMaterialCode({ material: 'plaster', source: 'photo' }, { m: 'wood' })).toBe(WALL_MAT.wood);
    expect(wallMaterialCode({ material: 'plaster', source: 'photo' }, { m: 'plaster' })).toBe(WALL_MAT.plaster);
    expect(wallMaterialCode({ material: 'brick', source: 'photo' }, { m: 'brick' })).toBe(WALL_MAT.brick);
    // palet (geen foto): ps.m telt niet
    expect(wallMaterialCode({ material: 'plaster', source: 'period', category: 'plasterLight' }, { m: 'wood' })).toBe(WALL_MAT.plaster);
  });
  it('categorie beton/natuursteen en OSM building:material', () => {
    expect(wallMaterialCode({ material: 'plaster', category: 'concrete', source: 'period' })).toBe(WALL_MAT.concrete);
    expect(wallMaterialCode({ material: 'plaster', category: 'stone', source: 'monument' })).toBe(WALL_MAT.stone);
    expect(wallMaterialCode({ material: 'plaster', category: 'osm', source: 'osm' }, null, 'wood')).toBe(WALL_MAT.wood);
  });
  it('code past altijd bij de tintbasis (baksteenfoto alleen in de baksteenbucket)', () => {
    expect(wallMaterialCode({ material: 'brick', source: 'photo' }, { m: 'stone' })).toBe(WALL_MAT.brick);
    expect(wallMaterialCode({ material: 'plaster', category: 'osm', source: 'osm' }, null, 'brick')).toBe(WALL_MAT.painted);
    expect(wallMaterialCode(null)).toBe(WALL_MAT.brick);
  });
  it('spec geverfd/beton loopt via psWithSpec en photoFacadeChoice naar de pleisterbucket', () => {
    expect(MATERIALS.geverfd).toBe('painted');
    expect(MATERIALS.beton).toBe('concrete');
    for (const [nl, code] of [['geverfd', WALL_MAT.painted], ['beton', WALL_MAT.concrete], ['pleister', WALL_MAT.plaster], ['natuursteen', WALL_MAT.stone]]) {
      const ps = psWithSpec(null, { kleur: '#d8d0c0', materiaal: nl });
      const choice = photoFacadeChoice(ps);
      expect(choice.material).toBe('plaster');
      expect(wallMaterialCode(choice, ps)).toBe(code);
    }
    expect(BUCKET.painted).toBe('plaster');
  });
});

describe('aOpen-codering', () => {
  it('openingstijden, materiaal en masker heen en terug', () => {
    for (const [o, m, k] of [[0, 0, 0], [1023, 7, 3], [17, 5, 2], [512, 1, 1]]) {
      const v = encodeOpen(o, m, k);
      expect(v).toBeLessThan(65536);
      expect(decodeOpen(v)).toEqual({ open: o, mat: m, mask: k });
    }
    expect(decodeOpen(encodeOpen(5000, 0, 0)).open).toBe(OPEN_BITS - 1);
    // zonder materiaal en masker = oude waarde
    expect(encodeOpen(42)).toBe(42);
  });
});

describe('windowMaskOf (afspraak met gevel3d)', () => {
  it('true/alles = hele straatgevel, boven = alleen boven de pui', () => {
    expect(windowMaskOf({})).toBe(WINDOW_MASK.none);
    expect(windowMaskOf({ noShaderWindows: true })).toBe(WINDOW_MASK.all);
    expect(windowMaskOf({ noShaderWindows: 'alles' })).toBe(WINDOW_MASK.all);
    expect(windowMaskOf({ noShaderWindows: 'boven' })).toBe(WINDOW_MASK.upper);
    expect(windowMaskOf(null)).toBe(WINDOW_MASK.none);
  });
});

describe('lodWeights', () => {
  it('dichtbij volle detail, ver alleen banden, monotoon', () => {
    expect(lodWeights(0.01)).toEqual({ near: 1, far: 0 });
    expect(lodWeights(0.2)).toEqual({ near: 0, far: 1 });
    let prev = lodWeights(0);
    for (let px = 0.005; px < 0.2; px += 0.005) {
      const w = lodWeights(px);
      expect(w.near).toBeLessThanOrEqual(prev.near + 1e-9);
      expect(w.far).toBeGreaterThanOrEqual(prev.far - 1e-9);
      prev = w;
    }
    expect(LOD.near1).toBeLessThanOrEqual(LOD.far0 + 1e-9); // geen gat: banden pas als de kamer weg is
  });
});

describe('packWindowTable', () => {
  const rec = (cell, x, y, w, h, kind = WIN_KIND.window) => ({ cell, x, y, w, h, W: 2, H: 4, kind });
  it('per cel grootste raam eerst, genormaliseerd, soort in x', () => {
    const t = packWindowTable([rec(0, 0.5, 1, 1, 2), rec(0, 0, 0, 0.2, 0.2, WIN_KIND.pane), rec(2, 0, 0, 2, 4, WIN_KIND.shop)], 4);
    expect(Array.from(t.cells)).toEqual([0, 2, 2, 0, 2, 1, 3, 0]);
    expect(Array.from(t.wins.subarray(0, 4))).toEqual([0.5, 0.5, 0.25, 0.25]);
    expect(t.wins[4]).toBeCloseTo(0.05 + 10 * WIN_KIND.pane);
    expect(t.wins[8]).toBeCloseTo(0.5 + 10 * WIN_KIND.shop);
    expect(t.count).toBe(3);
  });
  it('begrenst per cel en in totaal', () => {
    const many = Array.from({ length: 20 }, (_, i) => rec(1, i * 0.01, 0, 0.1, 0.1));
    const t = packWindowTable(many, 2);
    expect(t.cells[3]).toBe(MAX_PER_CELL);
    const all = Array.from({ length: 20 }, (_, c) => Array.from({ length: 8 }, () => rec(c, 0, 0, 1, 1))).flat();
    expect(packWindowTable(all, 20).count).toBe(MAX_WINDOWS);
  });
});

describe('GLSL', () => {
  it('bevat de functies die facadegen gebruikt', () => {
    for (const fn of ['fsWall(', 'fsRoom(', 'fsShop(', 'fsNear(', 'fsFar(', 'fsNoise(']) expect(FACADE_SHADER_GLSL).toContain(fn);
    expect(GLASS_ALPHA).toBeGreaterThan(200);
    expect(GLASS_ALPHA).toBeLessThan(250);
  });
});
