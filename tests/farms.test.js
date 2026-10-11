import { describe, it, expect } from 'vitest';
import { classifyFarms, farmLook, footprintArea, isShedLike } from '../src/lib/farms.js';
import { FACADE_PALETTES, ROOF_PALETTES } from '../src/lib/facadePalette.js';
import { buildingTagsOf } from '../src/lib/osmBuildingTags.js';

const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]];
const bld = (id, x, z, w, d, o = {}) => ({ id, footprint: rect(x, z, w, d), height: 6, bouwjaar: 1920, dakType: 'slanted', ...o });

describe('footprintArea', () => {
  it('rekent m² uit', () => expect(footprintArea(rect(0, 0, 10, 20))).toBeCloseTo(200));
});

describe('classifyFarms', () => {
  it('erf: oude schuur + woonhuis ernaast', () => {
    const m = classifyFarms([bld('h', 0, 0, 10, 12, { use: 'wonen' }), bld('s', 30, 0, 12, 30, { height: 7 })]);
    expect(m.get('s')).toEqual({ role: 'schuur', modern: false });
    expect(m.get('h').role).toBe('voorhuis');
  });
  it('moderne stal (bouwjaar >= 1960) is een loods', () => {
    expect(classifyFarms([bld('s', 0, 0, 20, 40, { bouwjaar: 1998, use: 'overig' })]).get('s').role).toBe('loods');
  });
  it('platte daken zonder bouwjaar tellen als modern', () => {
    expect(classifyFarms([bld('s', 0, 0, 20, 40, { bouwjaar: null, dakType: 'horizontal' })]).get('s').role).toBe('loods');
  });
  it('kop-hals-romp: los groot woonpand in open veld is een voorhuis', () => {
    expect(classifyFarms([bld('k', 0, 0, 14, 32, { use: 'wonen', bouwjaar: 1885, height: 6 })]).get('k').role).toBe('voorhuis');
  });
  it('nieuw groot woonpand of dik bebouwd gebied is geen boerderij', () => {
    expect(classifyFarms([bld('n', 0, 0, 14, 32, { use: 'wonen', bouwjaar: 2020 })]).size).toBe(0);
    const dorp = [bld('s', 0, 0, 12, 30)];
    for (let i = 0; i < 12; i++) dorp.push(bld(`w${i}`, 20 + i * 8, 40, 7, 9, { use: 'wonen' }));
    expect(classifyFarms(dorp).has('s')).toBe(false);
  });
  it('winkel, kantoor, woningen en bedrijfshallen vallen af', () => {
    for (const o of [{ use: 'winkel' }, { use: 'kantoor' }, { use: 'wonen' }, { landmark: 'x' }]) expect(isShedLike(bld('a', 0, 0, 12, 30, o), 360)).toBe(false);
    expect(isShedLike(bld('a', 0, 0, 80, 60), 4800)).toBe(false);
    expect(isShedLike(bld('a', 0, 0, 12, 30, { height: 14 }), 360)).toBe(false);
  });
  it('OSM building=barn telt ook als klein en in dichter gebied', () => {
    const b = bld('b', 0, 0, 6, 12, { kind: 'barn' });
    expect(classifyFarms([b]).get('b').role).toBe('schuur');
  });
  it('building=farm wordt voorhuis', () => {
    expect(classifyFarms([bld('f', 0, 0, 10, 14, { kind: 'farm', use: 'wonen' })]).get('f').role).toBe('voorhuis');
  });
  it('bijgebouw klein bij een voorhuis wordt schuur', () => {
    const m = classifyFarms([bld('k', 0, 0, 14, 32, { use: 'wonen', bouwjaar: 1885 }), bld('x', 30, 0, 6, 10, { bouwjaar: 1885 })]);
    expect(m.get('x').role).toBe('schuur');
  });
  it('deterministisch', () => {
    const a = [bld('s', 0, 0, 12, 30), bld('h', 30, 0, 10, 12, { use: 'wonen' })];
    expect([...classifyFarms(a)]).toEqual([...classifyFarms(a)]);
  });
});

describe('osm-tags', () => {
  it('building=barn/farm_auxiliary → kind barn, building=farm → farm', () => {
    expect(buildingTagsOf({ building: 'barn' }).kind).toBe('barn');
    expect(buildingTagsOf({ building: 'farm_auxiliary' }).kind).toBe('barn');
    expect(buildingTagsOf({ building: 'farm' }).kind).toBe('farm');
    expect(buildingTagsOf({ building: 'yes' }).kind).toBeUndefined();
  });
});

describe('farmLook', () => {
  const P = { FACADE_PALETTES, ROOF_PALETTES };
  it('voorhuis: baksteen/pleister met wit kozijnwerk, schuin dak, wel ramen', () => {
    for (let i = 0; i < 40; i++) {
      const l = farmLook(`h${i}`, 'voorhuis', P);
      expect(l.blank).toBe(false);
      expect(l.frame).toBe('#f3f0e6');
      expect(['brick', 'plaster']).toContain(l.facade.material);
      expect(l.roof.pitched).toMatch(/^#[0-9a-f]{6}$/);
    }
    const reds = Array.from({ length: 60 }, (_, i) => farmLook(`h${i}`, 'voorhuis', P).facade.category);
    expect(reds.filter((c) => c === 'redOrange' || c === 'deepRed').length).toBeGreaterThan(30);
  });
  it('schuur: blinde wand, donker (geen witte pleister)', () => {
    for (let i = 0; i < 40; i++) {
      const l = farmLook(`s${i}`, 'schuur', P);
      expect(l.blank).toBe(true);
      expect(l.roofMaterial).toBeUndefined();
    }
  });
  it('loods: blinde, gladde damwand en metalen dak', () => {
    const l = farmLook('x', 'loods', P);
    expect(l.blank).toBe(true);
    expect(l.facade.material).toBe('plaster');
    expect(l.roofMaterial).toBe('metal');
  });
  it('deterministisch en variërend per pand', () => {
    expect(farmLook('a', 'loods', P)).toEqual(farmLook('a', 'loods', P));
    const hexes = new Set(Array.from({ length: 30 }, (_, i) => farmLook(`l${i}`, 'loods', P).facade.hex));
    expect(hexes.size).toBeGreaterThan(5);
  });
});
