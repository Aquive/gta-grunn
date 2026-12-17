import { describe, it, expect } from 'vitest';
import {
  validateSpec, validateFile, decodeStreetRefs, specSide, specEdges, planeOnEdge, signPoisWithSpecs, specDetailQuads,
  cornerOf, reclameList, detailFloors,
} from '../src/lib/streetRef.js';
import { streetEdge, streetEdges } from '../src/lib/streetEdge.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';
import { placeSignOnEdge, SIGN_OFFSET } from '../src/lib/signPlacement.js';
import { pointInPolygon } from '../src/lib/polygon.js';

// hoekpand 0..10 × 0..6: lange zijde (z = 0) aan de Zijstraat (z = −5), korte zijde (x = 10) aan de Hoofdstraat (x = 15)
const fp = [[0, 0], [10, 0], [10, 6], [0, 6], [0, 0]];
const roads = [
  { name: 'Zijstraat', points: [[-20, -5], [30, -5]] },
  { name: 'Hoofdstraat', points: [[15, -30], [15, 30]] },
];
const index = createRoadIndex(roads);

describe('schema straatref3', () => {
  it('accepteert puibekleding, voorzijde, hoek, toren en een lijst reclame', () => {
    expect(validateSpec({
      puibekleding: { kleur: '#151515', materiaal: 'natuursteen' }, voorzijde: 'Hoofdstraat', hoek: 'beide',
      toren: { pos: 'hoek', van: 1, boven: 2, straal: 1.6, dak: 'spits', kleur: '#6b3a2a', dakkleur: '#333333' },
      reclame: [{ tekst: 'ZAAL', vorm: 'letters', pos: 'links' }, { tekst: 'Zaal', vorm: 'uithang', zijde: 'zij' }],
    })).toEqual([]);
    expect(validateSpec({ voorzijde: 'NO' })).toEqual([]);
  });
  it('meldt foute waarden in de nieuwe velden', () => {
    const e = validateSpec({
      puibekleding: { kleur: '#151515', materiaal: 'marmer', glans: 1 }, voorzijde: '', hoek: 'half',
      toren: { pos: 'boven', van: -1, straal: 9, dak: 'ui', x: 1 }, reclame: [{ tekst: 'A', zijde: 'achter', foo: 1 }, { tekst: 'B' }, { tekst: 'C' }, { tekst: 'D' }],
    }).join('\n');
    for (const k of ['puibekleding.materiaal', 'puibekleding.glans', 'voorzijde', 'hoek', 'toren.pos', 'toren.van', 'toren.straal', 'toren.dak', 'toren.x', 'reclame.zijde', 'reclame.foo', 'reclame:']) expect(e).toContain(`.${k}`);
    expect(validateSpec({ puibekleding: { materiaal: 'hout' } })[0]).toMatch(/puibekleding/);
  });
  it('bestandszijde straat|auto; oude specs (reclame-object) blijven geldig', () => {
    expect(validateFile({ v: 1, straat: 'X', zijde: 'auto', panden: {} })).toEqual([]);
    expect(validateFile({ v: 1, straat: 'X', zijde: 'links', panden: {} })[0]).toMatch(/zijde/);
    expect(reclameList({ reclame: { tekst: 'a' } })).toEqual([{ tekst: 'a' }]);
    expect(reclameList({ reclame: null })).toEqual([]);
  });
});

describe('straatgevel van hoekpanden', () => {
  it('streetEdge: gewone keuze = dichtstbijzijnde weg; met straatnaam of kompas de gevraagde zijde', () => {
    expect(streetEdge(fp, index).length).toBeCloseTo(10); // Zijstraat ligt op 5 m, Hoofdstraat op 5 m: eerste/langste
    const h = streetEdge(fp, index, 25, 'Hoofdstraat');
    expect(h.length).toBeCloseTo(6);
    expect(h.n).toEqual([1, -0]);
    expect(streetEdge(fp, index, 25, 'Z').n[1]).toBeCloseTo(1); // achterkant, ook zonder weg
    expect(streetEdge(fp, index, 25, 'Bestaatniet').length).toBeCloseTo(10); // terugval
    expect(streetEdges(fp, index).map((e) => Math.round(e.length))).toEqual(expect.arrayContaining([10, 6]));
  });
  it('specSide: voorzijde > bestandsstraat > auto', () => {
    expect(specSide({ straat: 'Hoofdstraat' })).toBe('Hoofdstraat');
    expect(specSide({ straat: 'Hoofdstraat', voorzijde: 'W' })).toBe('W');
    expect(specSide({ straat: 'Grote Markt', zijdeAuto: true })).toBeNull();
    const m = decodeStreetRefs({ v: 1, straat: 'Grote Markt', zijde: 'auto', panden: { '0014100010903957': { kleur: '#aaaaaa' } } });
    expect(specSide(m.get('0014100010903957'))).toBeNull();
  });
  it('specEdges: voorzijde aan de eigen straat en de zijgevel aan de andere straat', () => {
    const { voor, zij } = specEdges({ footprint: fp, sr: { straat: 'Hoofdstraat' } }, index);
    expect(voor.length).toBeCloseTo(6);
    expect(zij.length).toBeCloseTo(10);
    expect(cornerOf(voor, zij)).toBe(0); // a = (10,0) ligt aan de Zijstraat
    expect(specEdges({ footprint: fp, sr: { straat: 'Zijstraat' } }, index).voor.length).toBeCloseTo(10);
    expect(specEdges({ footprint: fp, sr: { straat: 'Hoofdstraat' } }, createRoadIndex([roads[1]])).zij).toBeNull();
  });
  it('planeOnEdge: alleen muurvlakken op die zijde', () => {
    const e = streetEdge(fp, index, 25, 'Hoofdstraat');
    expect(planeOnEdge([10, 3], [1, 0], e)).toBe(true);
    expect(planeOnEdge([5, 0], [0, -1], e)).toBe(false);
    expect(planeOnEdge([10, 30], [1, 0], e)).toBe(false);
  });
});

describe('reclame: meerdere items, zijgevel en hoek', () => {
  const inside = (b, x, z) => pointInPolygon([x, z], b.footprint);
  const voor = streetEdge(fp, index, 25, 'Hoofdstraat'), zij = streetEdge(fp, index, 25, 'Zijstraat');
  it('tweede item wordt een extra poi; zijde zij krijgt de zijgevel', () => {
    const b = { id: 'h', footprint: fp, srEdge: voor, srSide: zij, sr: { reclame: [{ tekst: 'ZAAL', vorm: 'letters' }, { tekst: 'Leer', vorm: 'uithang' }, { tekst: 'Zij', zijde: 'zij' }] } };
    const r = signPoisWithSpecs([{ name: 'Zaal', kind: 'shop', x: 5, z: 3 }], [b], inside);
    expect(r).toMatchObject({ linked: 1, added: 2 });
    expect(r.pois[0]).toMatchObject({ sr: { tekst: 'ZAAL' }, srEdge: voor, specOf: 'h' });
    expect(r.pois[1]).toMatchObject({ name: 'Leer', srExtra: true, srEdge: voor });
    expect(r.pois[2]).toMatchObject({ name: 'Zij', srEdge: zij });
  });
  it('hoek beide herhaalt het eerste item op de zijgevel; zonder zijgevel geen zij-reclame', () => {
    const b = { id: 'h', footprint: fp, srEdge: voor, srSide: zij, sr: { hoek: 'beide', reclame: { tekst: 'HOEK' } } };
    const r = signPoisWithSpecs([], [b], inside);
    expect(r.added).toBe(2);
    expect(r.pois[1]).toMatchObject({ name: 'HOEK', srDup: true, srEdge: zij });
    expect(signPoisWithSpecs([], [{ ...b, srSide: null, sr: { reclame: { tekst: 'x', zijde: 'zij' } } }], inside).added).toBe(0);
  });
  it('placeSignOnEdge: bord midden op de gegeven zijde, naar buiten', () => {
    const s = placeSignOnEdge({ name: 'ZAAL', specOf: 'h' }, voor);
    expect(s).toMatchObject({ mx: 10, mz: 3, nx: 1, edgeLen: 6, buildingId: 'h', inside: true });
    expect(s.cx).toBeCloseTo(10 + SIGN_OFFSET);
  });
});

describe('bouwkit: puibekleding en toren', () => {
  const edge = { a: [10, 20], b: [18, 20], u: [1, 0], n: [0, -1], length: 8, mid: [14, 20] };
  const ys = (q) => q.flatMap((d) => d.pos.filter((_, i) => i % 3 === 1));
  const zs = (q) => q.flatMap((d) => d.pos.filter((_, i) => i % 3 === 2));
  it('puibekleding: kader in de puikleur op de begane grond, voor de gevel', () => {
    const q = specDetailQuads(edge, { puibekleding: { kleur: '#141414', materiaal: 'natuursteen' } }, { height: 12 });
    expect(q.length).toBeGreaterThan(10);
    expect(new Set(q.map((d) => d.color))).toEqual(new Set(['#141414']));
    const { gH } = detailFloors({}, 12);
    expect(Math.max(...ys(q))).toBeLessThanOrEqual(gH);
    expect(Math.max(...zs(q))).toBeLessThanOrEqual(20 + 1e-6);
    const alu = specDetailQuads(edge, { puibekleding: { kleur: '#222222', materiaal: 'aluminium' } }, { height: 12 });
    expect(Math.min(...zs(alu))).toBeGreaterThan(Math.min(...zs(q))); // dunner
  });
  it('puibekleding kleurt ook de puivorm groot; zijgevel alleen de bekleding', () => {
    const q = specDetailQuads(edge, { puivorm: 'groot', puibekleding: { kleur: '#5a1e1a', materiaal: 'hout' } }, {});
    expect(q.some((d) => d.color === '#5a1e1a')).toBe(true);
    expect(q.some((d) => d.color === '#e6e0d2')).toBe(false);
    expect(specDetailQuads(edge, { erker: {}, puibekleding: { kleur: '#5a1e1a' } }, { side: true }).every((d) => d.color === '#5a1e1a')).toBe(true);
    expect(specDetailQuads(edge, { erker: {} }, { side: true })).toEqual([]);
  });
  it('toren: achthoek tot boven de goot met dak, aan de hoek naar de zijstraat', () => {
    const sr = { maten: { goot: 12, bron: 'BAG' }, toren: { pos: 'hoek', straal: 1.5, dak: 'spits', boven: 2 } };
    const q = specDetailQuads(edge, sr, { height: 12, cornerT: 8 });
    expect(q.length).toBeGreaterThan(24);
    expect(Math.max(...ys(q))).toBeGreaterThan(12 + 2 + 1.5 * 2); // spits
    const xs = q.flatMap((d) => d.pos.filter((_, i) => i % 3 === 0));
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeGreaterThan(16); // bij b (x = 18)
    const q0 = specDetailQuads(edge, sr, { height: 12, cornerT: 0 });
    const xs0 = q0.flatMap((d) => d.pos.filter((_, i) => i % 3 === 0));
    expect((Math.min(...xs0) + Math.max(...xs0)) / 2).toBeLessThan(12);
    for (const dak of ['koepel', 'plat']) expect(specDetailQuads(edge, { ...sr, toren: { ...sr.toren, dak } }, { height: 12 }).length).toBeGreaterThan(16);
    const { gH } = detailFloors(sr, 12);
    expect(Math.min(...ys(q))).toBeCloseTo(gH, 5); // van laag 1
  });
});

describe('folkinge-wensen: kozijnkleur en balkonhek', () => {
  const edge = { a: [10, 20], b: [18, 20], u: [1, 0], n: [0, -1], length: 8, mid: [14, 20] };
  it('kozijn geel/rood/blauw of hex komt door tot frameHex', async () => {
    const { psWithSpec } = await import('../src/lib/streetRef.js');
    const { frameHex } = await import('../src/lib/facadeStyleData.js');
    expect(validateSpec({ kozijn: 'geel' })).toEqual([]);
    expect(validateSpec({ kozijn: '#123456' })).toEqual([]);
    expect(validateSpec({ kozijn: 'paars' })[0]).toMatch(/kozijn/);
    expect(frameHex(psWithSpec({}, { kozijn: 'geel' }))).toBe('#d9b13b');
    expect(frameHex(psWithSpec({}, { kozijn: '#123456' }))).toBe('#123456');
    expect(frameHex(psWithSpec({}, { kozijn: 'wit' }))).toBe('#f2efe8');
  });
  it('balkon.hek: kleur, true of false', () => {
    expect(validateSpec({ balkon: [{ hek: true }, { hek: false }, { hek: '#112233' }] })).toEqual([]);
    expect(validateSpec({ balkon: { hek: 'ja' } })[0]).toMatch(/hek/);
    const met = specDetailQuads(edge, { balkon: { hek: true } }, { height: 11 }), zonder = specDetailQuads(edge, { balkon: { hek: false } }, { height: 11 });
    expect(met.some((q) => q.color === '#1f2327')).toBe(true);
    expect(zonder.length).toBe(5);
  });
});

describe('spec-lagen gaan voor een lage BAG-goot (Vismarkt 32)', () => {
  it('3 lagen op 7,2 m goot: begane grond krimpt, geen laag valt af', async () => {
    const { layoutPlane } = await import('../src/lib/facadeLayout.js');
    const L = layoutPlane({ len: 4.6, eave: 7.2 }, { style: 'S03', gType: 1, id: 'v32', floors: 2 });
    expect(L.floors).toBe(2);
    expect(L.gH).toBeGreaterThanOrEqual(2.4);
    expect(L.fH).toBeGreaterThanOrEqual(1.9);
    expect(layoutPlane({ len: 4.6, eave: 7.2 }, { style: 'S03', gType: 1, id: 'v32' }).floors).toBeGreaterThanOrEqual(0); // zonder spec ongewijzigd pad
  });
});
