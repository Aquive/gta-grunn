import { describe, it, expect } from 'vitest';
import { classifyFarms, farmLook, footprintArea, isShedLike, barnDoors, skylightQuads, THATCH_HEX } from '../src/lib/farms.js';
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
    for (let i = 0; i < 24; i++) dorp.push(bld(`w${i}`, 20 + (i % 12) * 6, 40 + Math.floor(i / 12) * 10, 7, 9, { use: 'wonen' }));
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

describe('bedrijventerrein en buurtschap', () => {
  const unit = (id, x, z) => bld(id, x, z, 12, 20, { bouwjaar: 1979, use: 'overig', height: 6 });
  const winkel = (id, x, z) => bld(id, x, z, 20, 30, { bouwjaar: 1990, use: 'winkel' });
  it('moderne loods tussen winkel-/kantoorpanden is een bedrijfsunit, geen stal', () => {
    const m = classifyFarms([unit('u', 0, 0), winkel('w1', 60, 0), winkel('w2', 60, 50), winkel('w3', -60, 40)]);
    expect(m.has('u')).toBe(false);
  });
  it('dezelfde loods zonder bedrijfsburen blijft een stal', () => {
    expect(classifyFarms([unit('u', 0, 0)]).get('u').role).toBe('loods');
  });
  it('oude schuur blijft schuur, ook tussen kantoren en in een buurtschap met 15 buren', () => {
    const list = [bld('s', 0, 0, 12, 30, { use: undefined }), winkel('w1', 60, 0), winkel('w2', 60, 50)];
    for (let i = 0; i < 15; i++) list.push(bld(`h${i}`, 20 + (i % 5) * 8, 60 + Math.floor(i / 5) * 12, 7, 9, { use: 'wonen', bouwjaar: 1950 }));
    expect(classifyFarms(list).get('s').role).toBe('schuur');
  });
});

describe('schuurdeuren en rieten dak', () => {
  const P = { FACADE_PALETTES, ROOF_PALETTES };
  it('schuur: dubbele deur in de korte gevel, geen deur op te korte of te lage vlakken', () => {
    const d = barnDoors('s', 'schuur', [{ len: 12, eave: 4 }, { len: 30, eave: 3.5 }, { len: 12, eave: 4 }, { len: 30, eave: 3.5 }, { len: 3, eave: 4 }, { len: 12, eave: 1.5 }]);
    expect(d[0]).toMatchObject({ c: 6 });
    expect(d[0].w).toBeGreaterThan(3.9); expect(d[0].h).toBeLessThanOrEqual(4.2);
    expect(d[4]).toBeNull(); expect(d[5]).toBeNull();
    for (const x of d.filter(Boolean)) expect(x.c - x.w / 2).toBeGreaterThanOrEqual(0);
  });
  it('voorhuis krijgt geen deuren; deterministisch', () => {
    expect(barnDoors('h', 'voorhuis', [{ len: 12, eave: 4 }])).toEqual([null]);
    expect(barnDoors('s', 'schuur', [{ len: 30, eave: 3.5 }, { len: 12, eave: 4 }])).toEqual(barnDoors('s', 'schuur', [{ len: 30, eave: 3.5 }, { len: 12, eave: 4 }]));
  });
  it('een deel van de oude schuren heeft een rieten dak, met riet-kleur en lichtstraat alleen bij pannen', () => {
    const looks = Array.from({ length: 200 }, (_, i) => farmLook(`s${i}`, 'schuur', P));
    const riet = looks.filter((l) => l.thatch);
    expect(riet.length).toBeGreaterThan(8);
    expect(riet.length).toBeLessThan(60);
    for (const l of riet) { expect(l.skylight).toBe(false); expect(THATCH_HEX.length).toBeGreaterThan(0); }
    expect(looks.some((l) => l.skylight)).toBe(true);
    expect(looks.every((l) => /^#[0-9a-f]{6}$/.test(l.doorHex))).toBe(true);
  });
  it('lichtstraat: platen op de helling van een zadeldak', () => {
    const fp = [[0, 0], [30, 0], [30, 10], [0, 10], [0, 0]];
    // zadeldak langs x: nok op z=5 (y=7), goot y=3 op z=0 en z=10
    const tris = [];
    const tri = (a, b, c) => tris.push(...a, ...b, ...c);
    tri([0, 3, 0], [30, 3, 0], [30, 7, 5]); tri([0, 3, 0], [30, 7, 5], [0, 7, 5]);
    tri([0, 7, 5], [30, 7, 5], [30, 3, 10]); tri([0, 7, 5], [30, 3, 10], [0, 3, 10]);
    const q = skylightQuads('s', Float32Array.from(tris), fp);
    expect(q.length).toBeGreaterThan(5);
    for (const quad of q) for (const [, y, z] of quad) {
      const roofY = z <= 5 ? 3 + 0.8 * z : 7 - 0.8 * (z - 5);
      expect(y).toBeGreaterThan(roofY - 0.01); expect(y).toBeLessThan(roofY + 0.1);
    }
  });
  it('lichtstraat: geen platen op een plat dak of een te klein pand', () => {
    const flat = [0, 3, 0, 30, 3, 0, 30, 3, 10, 0, 3, 0, 30, 3, 10, 0, 3, 10];
    expect(skylightQuads('s', Float32Array.from(flat), [[0, 0], [30, 0], [30, 10], [0, 10]])).toEqual([]);
    expect(skylightQuads('s', Float32Array.from(flat), [[0, 0], [6, 0], [6, 4], [0, 4]])).toEqual([]);
  });
});
