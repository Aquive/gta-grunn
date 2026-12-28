// ?schil=bag: BAG-blok blijft staan, van het gebakken model alleen de gevel (src/lib/schilBag.js).
import { describe, it, expect } from 'vitest';
import { bagRoofField, insideBag, filterPrim, schilBagMode, GEVEL_STROOK } from '../src/lib/schilBag.js';
import { partMatrix, fitShells, parsePlacements } from '../src/lib/panden.js';

// BAG-pand: footprint x −3..3, z −10..0, plat dak op 10 m (twee driehoeken)
const roof = [-3, 10, 0, 3, 10, 0, 3, 10, -10, -3, 10, 0, 3, 10, -10, -3, 10, -10];
const positions = new Float32Array(roof);
const b = { id: '1', source: 'bag', roofStart: 0, roofCount: roof.length, wallStart: 0, wallCount: 0 };

describe('bagRoofField', () => {
  const f = bagRoofField(positions, [b]);
  it('hoogte binnen de footprint, -Infinity erbuiten', () => {
    expect(f.heightAt(0, -5)).toBeCloseTo(10);
    expect(f.heightAt(2.9, -0.1)).toBeCloseTo(10);
    expect(f.heightAt(0, 1)).toBe(-Infinity);
    expect(f.heightAt(5, -5)).toBe(-Infinity);
  });
  it('schuin dak: interpolatie, hoogste driehoek telt', () => {
    const P = new Float32Array([0, 5, 0, 4, 5, 0, 0, 9, -4, 0, 7, 0, 4, 7, 0, 0, 7, -4]);
    const g = bagRoofField(P, [{ roofStart: 0, roofCount: 18 }]);
    expect(g.heightAt(1, -2)).toBeCloseTo(7); // vlak dak 7 > schuin 7 op z = −2 … gelijk
    expect(g.heightAt(0.5, -3)).toBeCloseTo(8);
  });
  it('panden zonder dak: leeg veld', () => expect(bagRoofField(positions, [{}]).tris).toBe(0));
});

describe('insideBag / filterPrim', () => {
  const field = bagRoofField(positions, [b]);
  const m = partMatrix({ anker: [0, 0], richting: 180 }, 0); // normaal +z: model-z = wereld-z
  const P = new Float32Array([
    -3, 0, 0, 3, 0, 0, 0, 9, 0, // 0: gevelplaat op z = 0
    -2, 8, -2, 2, 8, -2, 0, 9, -5, // 1: zijkant/dakkapel binnen het BAG-volume
    -2, 11, -2, 2, 11, -2, 0, 12, -5, // 2: boven het BAG-dak (topgevel/dakkapel)
    -2, 8, -9, 2, 8, -14, 0, 9, -15, // 3: steekt achter de footprint uit
  ]);
  const rest = insideBag(field, m);
  const dak = insideBag(field, m, { dak: true });
  it('gevelplaat blijft altijd, ook onder het BAG-dak', () => expect(rest(P, 0, 1, 2)).toBe(false));
  it('binnen het BAG-volume: weg', () => expect(rest(P, 3, 4, 5)).toBe(true));
  it('boven het BAG-dak: blijft', () => expect(rest(P, 6, 7, 8)).toBe(false));
  it('buiten de footprint: blijft', () => expect(rest(P, 9, 10, 11)).toBe(false));
  it('modeldak boven het BAG-dak maar binnen de footprint: weg (BAG-dak is het dak)', () => expect(dak(P, 6, 7, 8)).toBe(true));
  it('modeldak vlak achter de gevel (mansarde) boven het BAG-dak: blijft', () => {
    const Q = new Float32Array([-2, 11, -1, 2, 11, -1, 0, 12, -2]);
    expect(dak(Q, 0, 1, 2)).toBe(false);
    expect(dak(new Float32Array([-2, 8, -1, 2, 8, -1, 0, 9, -2]), 0, 1, 2)).toBe(true); // eronder: weg
  });
  it('modeldak achter de footprint: blijft', () => expect(dak(P, 9, 10, 11)).toBe(false));
  it('gevelstrook = GEVEL_STROOK', () => {
    const Q = new Float32Array([-1, 2, -GEVEL_STROOK + 0.1, 1, 2, -GEVEL_STROOK + 0.1, 0, 3, -GEVEL_STROOK + 0.1]);
    expect(dak(Q, 0, 1, 2)).toBe(false);
  });
  it('filterPrim houdt de rest en laat de prim staan als er niets weg hoeft', () => {
    const prim = { material: 'baksteen', positions: P, indices: new Uint16Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) };
    const out = filterPrim(prim, rest);
    expect([...out.indices]).toEqual([0, 1, 2, 6, 7, 8, 9, 10, 11]);
    expect(filterPrim(prim, () => false)).toBe(prim);
  });
  it('met draaiing: anker en richting tellen', () => {
    const m2 = partMatrix({ anker: [0, -10], richting: 0 }, 0); // achtergevel, normaal −z
    expect(insideBag(field, m2)(new Float32Array([-1, 5, -2, 1, 5, -2, 0, 6, -3]), 0, 1, 2)).toBe(true);
  });
});

describe('schilBagMode / fitShells cap: false', () => {
  it('alleen ?schil=bag', () => {
    expect(schilBagMode('?schil=bag')).toBe(true);
    expect(schilBagMode('?schil=0')).toBe(false);
    expect(schilBagMode('')).toBe(false);
  });
  it('BAG-schil blijft heel (niet verlaagd)', () => {
    const node = { name: 'g', prims: [{ material: 'baksteen', positions: new Float32Array([-3, 0, 0, 3, 0, 0, 0, 6, 0]), indices: new Uint16Array([0, 1, 2]) }] };
    const pl = parsePlacements({ v: 1, panden: [{ naam: 't', glb: 't.glb', bag: ['1'], delen: [{ knoop: 'g', bag: '1', anker: [0, 0], richting: 180, breedte: 6 }] }] });
    const city = { buildings: [{ ...b, pand3d: true }] };
    const glbs = new Map([['t.glb', { nodes: [node], materials: [] }]]);
    const a = new Float32Array(positions), c = new Float32Array(positions);
    fitShells(city, a, pl, glbs, { cap: false });
    const ys = (arr) => [...arr].filter((_, i) => i % 3 === 1);
    expect(ys(a)).toEqual(ys(positions)); // hoogtes ongemoeid (pushShell schuift alleen in het vlak)
    expect(fitShells(city, c, pl, glbs).hoekpunten).toBeGreaterThan(0);
  });
});
