import { describe, it, expect } from 'vitest';
import { heightClass, treeHeight, latinGenus, treeFromRow, mergeTrees, DEDUP_RADIUS } from '../src/lib/gemeenteBomen.js';
import { treeTypeOf, treeDims } from '../src/lib/treeTypes.js';
import { project } from '../src/lib/coords.js';

const row = (o = {}) => ({ lat: 53.2194, lon: 6.5665, BOOMSOORT: 'Hollandse linde', LATIJNSE_NAAM: "Tilia x vulgaris 'Pallida'", BOOMHOOGTE: '12 tot 15 m.', MONUMENTAAL: null, ...o });

describe('heightClass', () => {
  it('leest alle klassen van het bestand', () => {
    expect(heightClass('tot 6 m.')).toEqual([3, 6]);
    expect(heightClass('6 tot 9 m.')).toEqual([6, 9]);
    expect(heightClass('18 tot 24 m.')).toEqual([18, 24]);
    expect(heightClass('24 m. en hoger')).toEqual([24, 27]);
    expect(heightClass(null)).toBeNull();
    expect(heightClass('onbekend')).toBeNull();
  });
  it('hoogte ligt in de klasse, is deterministisch, monumentaal is groter en max 25', () => {
    const h = treeHeight('12 tot 15 m.', 10, 20);
    expect(h).toBeGreaterThanOrEqual(12); expect(h).toBeLessThanOrEqual(15);
    expect(treeHeight('12 tot 15 m.', 10, 20)).toBe(h);
    expect(treeHeight('12 tot 15 m.', 10, 20, true)).toBeGreaterThan(h);
    expect(treeHeight('24 m. en hoger', 1, 2, true)).toBeLessThanOrEqual(25);
    expect(treeHeight(null, 1, 2)).toBeUndefined();
  });
});

describe('soort-mapping', () => {
  it('Latijns geslacht → boomtype', () => {
    expect(latinGenus("Tilia x vulgaris 'Pallida'")).toBe('tilia');
    expect(latinGenus('Verwijderd Storm')).toBe('');
    const type = (latin, dutch = '') => treeTypeOf(treeFromRow(row({ LATIJNSE_NAAM: latin, BOOMSOORT: dutch }), project));
    expect(type('Tilia cordata')).toBe('linde');
    expect(type('Fraxinus excelsior')).toBe('es');
    expect(type('Quercus robur')).toBe('eik');
    expect(type('Populus canescens')).toBe('populier');
    expect(type('Salix alba')).toBe('wilg');
    expect(type('Alnus glutinosa')).toBe('els');
    expect(type('Prunus serrulata')).toBe('fruit');
    expect(type('Acer campestre')).toBe('esdoorn');
  });
  it('onbekend geslacht met Nederlandse naam valt terug op de naam', () => {
    expect(treeTypeOf(treeFromRow(row({ LATIJNSE_NAAM: 'Xyz abc', BOOMSOORT: 'Rode eik' }), project))).toBe('eik');
  });
});

describe('treeFromRow', () => {
  it('projecteert, zet hoogte en monumentaal', () => {
    const t = treeFromRow(row({ MONUMENTAAL: 'Monumentale boom' }), project);
    expect(t).toMatchObject({ kind: 'tree', genus: 'tilia', mon: 1, src: 'gem' });
    expect(Math.abs(t.x)).toBeLessThan(1); expect(Math.abs(t.z)).toBeLessThan(1);
    expect(t.height).toBeGreaterThan(13);
  });
  it('slaat verwijderde bomen, kapotte coördinaten en buiten-speelgebied over', () => {
    expect(treeFromRow(row({ LATIJNSE_NAAM: 'Verwijderd Storm', BOOMSOORT: 'Verwijderd tgv storm' }), project)).toBeNull();
    expect(treeFromRow(row({ lat: NaN }), project)).toBeNull();
    expect(treeFromRow(row(), project, () => false)).toBeNull();
  });
  it('monumentale boom heeft grotere hoogte en kroon dan een gewone', () => {
    const a = treeFromRow(row(), project), b = treeFromRow(row({ MONUMENTAAL: 'Monumentale boom' }), project);
    const da = treeDims(a, 'linde'), db = treeDims(b, 'linde');
    expect(db.height).toBeGreaterThan(da.height);
    expect(db.crownScale).toBeGreaterThan(da.crownScale);
  });
  it('hogere boom krijgt bredere kroon', () => {
    const lo = treeDims({ x: 1, z: 1, height: 5 }, 'linde'), hi = treeDims({ x: 1, z: 1, height: 20 }, 'linde');
    expect(hi.crownScale).toBeGreaterThan(lo.crownScale);
  });
});

describe('mergeTrees', () => {
  it('OSM-boom binnen de dedup-straal vervalt, verderop blijft', () => {
    const gem = [{ kind: 'tree', x: 0, z: 0 }];
    const osm = [{ kind: 'tree', x: DEDUP_RADIUS - 0.5, z: 0 }, { kind: 'tree', x: DEDUP_RADIUS + 0.5, z: 0 }, { kind: 'tree', x: 50, z: 50 }];
    const { trees, dropped } = mergeTrees(gem, osm);
    expect(dropped).toBe(1);
    expect(trees).toHaveLength(3);
    expect(trees[0]).toBe(gem[0]);
  });
});
