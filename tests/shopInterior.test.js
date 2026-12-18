import { describe, it, expect } from 'vitest';
import {
  INTERIOR, interiorOfTags, interiorOfName, pickInterior, assignInteriors, encodeInteriors, decodeInteriors,
  interiorFor, packGround, unpackGround, packPane, seedOf,
} from '../src/lib/shopInterior.js';

const sq = (x, z, s = 10) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s]];

describe('interiorOfTags', () => {
  it('koppelt OSM-soorten aan de acht interieurs', () => {
    expect(interiorOfTags({ shop: 'clothes' })).toBe(INTERIOR.kleding);
    expect(interiorOfTags({ shop: 'supermarket' })).toBe(INTERIOR.super);
    expect(interiorOfTags({ shop: 'chemist' })).toBe(INTERIOR.super);
    expect(interiorOfTags({ shop: 'books' })).toBe(INTERIOR.boek);
    expect(interiorOfTags({ shop: 'gift' })).toBe(INTERIOR.boek);
    expect(interiorOfTags({ shop: 'shoes' })).toBe(INTERIOR.vitrine);
    expect(interiorOfTags({ shop: 'optician' })).toBe(INTERIOR.vitrine);
    expect(interiorOfTags({ shop: 'mobile_phone' })).toBe(INTERIOR.elektro);
    expect(interiorOfTags({ amenity: 'cafe' })).toBe(INTERIOR.horeca);
    expect(interiorOfTags({ amenity: 'bank' })).toBe(INTERIOR.balie);
    expect(interiorOfTags({ shop: 'hairdresser' })).toBe(INTERIOR.balie);
    expect(interiorOfTags({ shop: 'vacant' })).toBe(INTERIOR.leeg);
    expect(interiorOfTags({ 'disused:shop': 'clothes' })).toBe(INTERIOR.leeg);
  });
  it('valt terug op ketennaam en kantoor; onbekend = null', () => {
    expect(interiorOfTags({ shop: 'yes', name: 'H&M' })).toBe(INTERIOR.kleding);
    expect(interiorOfTags({ shop: 'yes', brand: 'Albert Heijn' })).toBe(INTERIOR.super);
    expect(interiorOfTags({ office: 'lawyer' })).toBe(INTERIOR.balie);
    expect(interiorOfTags({ shop: 'yes', name: 'Bij Jan' })).toBeNull();
    expect(interiorOfTags({ highway: 'bus_stop' })).toBeNull();
    expect(interiorOfName('Coolblue')).toBe(INTERIOR.elektro);
  });
});

describe('pickInterior', () => {
  it('meest voorkomende, gelijkspel = eerste, leeg alleen zonder andere', () => {
    expect(pickInterior([INTERIOR.boek, INTERIOR.kleding, INTERIOR.kleding])).toBe(INTERIOR.kleding);
    expect(pickInterior([INTERIOR.boek, INTERIOR.kleding])).toBe(INTERIOR.boek);
    expect(pickInterior([INTERIOR.leeg, INTERIOR.leeg, INTERIOR.super])).toBe(INTERIOR.super);
    expect(pickInterior([INTERIOR.leeg])).toBe(INTERIOR.leeg);
    expect(pickInterior([])).toBeNull();
  });
});

describe('assignInteriors', () => {
  it('poi binnen of vlak naast de footprint telt; landmarks en ver weg niet', () => {
    const b = [
      { id: 'a', footprint: sq(0, 0) },
      { id: 'b', footprint: sq(20, 0) },
      { id: 'c', footprint: sq(40, 0), landmark: 'x' },
      { id: 'd', footprint: sq(60, 0) },
    ];
    const pois = [[5, 5, INTERIOR.kleding], [31, 5, INTERIOR.super], [45, 5, INTERIOR.boek], [60, -5, INTERIOR.elektro]];
    const m = assignInteriors(b, pois);
    expect(m.get('a')).toBe(INTERIOR.kleding);
    expect(m.get('b')).toBe(INTERIOR.super); // 1 m buiten de rand
    expect(m.has('c')).toBe(false);
    expect(m.has('d')).toBe(false);
  });
});

describe('bestand en runtime', () => {
  it('encode/decode is verliesvrij', () => {
    const m = new Map([['1', 2], ['2', 6], ['3', 2]]);
    const doc = JSON.parse(JSON.stringify(encodeInteriors(m)));
    expect(doc.types[2]).toBe('super');
    expect(decodeInteriors(doc)).toEqual(m);
    expect(decodeInteriors(null).size).toBe(0);
  });
  it('interiorFor: lijst gaat voor, dan gebruik, dan mix', () => {
    const m = new Map([['1', INTERIOR.vitrine]]);
    expect(interiorFor({ id: 1, use: 'horeca' }, m)).toBe(INTERIOR.vitrine);
    expect(interiorFor({ id: 2, use: 'horeca' }, m)).toBe(INTERIOR.horeca);
    expect(interiorFor({ id: 2, use: 'winkel' }, m, 3)).toBe(INTERIOR.horeca);
    expect(interiorFor({ id: 2, use: 'kantoor' }, m)).toBe(INTERIOR.balie);
    expect(interiorFor({ id: 2, use: 'winkel' }, m)).toBe(INTERIOR.mix);
    expect(interiorFor({ id: 2 }, null)).toBe(INTERIOR.mix);
  });
  it('pakt gType en type samen in één byte', () => {
    for (let g = 0; g < 8; g++) for (let t = 0; t <= 8; t++) {
      const v = packGround(g, t);
      expect(v).toBeLessThan(256);
      expect(unpackGround(v)).toEqual({ gType: g, interior: t });
    }
    expect(packPane(1, INTERIOR.super)).toBe(9);
    const y = packPane(1, INTERIOR.leeg, 200); // zoals de shader in panden.js het uitpakt
    expect([y % 4, Math.floor(y / 4) % 16, Math.floor(y / 64)]).toEqual([1, INTERIOR.leeg, 200]);
    expect(seedOf('0014100010953490')).toBe(seedOf('0014100010953490'));
    expect(seedOf('a')).toBeGreaterThanOrEqual(0);
    expect(seedOf('a')).toBeLessThan(256);
  });
});
