import { describe, it, expect } from 'vitest';
import {
  streetSlug, streetOfFacade, buildStreetIndex, orderAlong, imagesToFetch, matchPointsToBuildings, parseOsmNodes, addressLabel, distToFootprint,
} from '../src/lib/streetRefIndex.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';

// straat langs z = 10 (oost-west); panden ten noorden (z < 8) met de gevel naar het zuiden
const roads = [{ name: 'Teststraat', points: [[-50, 10], [50, 10]] }, { name: 'Dwarsstraat', points: [[60, -40], [60, 40]] }];
const roadIndex = createRoadIndex(roads);
const bld = (id, x0) => ({ id, footprint: [[x0, 0], [x0 + 6, 0], [x0 + 6, 8], [x0, 8], [x0, 0]], source: 'bag' });
const facade = (id, x0, picks = []) => ({ key: `${id}:2`, id, len: 6, a: [x0 + 6, 8], b: [x0, 8], mid: [x0 + 3, 8], normal: [0, 1], picks });

describe('streetSlug', () => {
  it('maakt een bestandsnaam', () => {
    expect(streetSlug('Grote Markt')).toBe('grote-markt');
    expect(streetSlug("Oude Kijk in 't Jatstraat")).toBe('oude-kijk-in-t-jatstraat');
  });
});

describe('streetOfFacade', () => {
  it('vindt de evenwijdige weg vóór de gevel', () => expect(streetOfFacade(facade('a', 0), roadIndex)).toBe('Teststraat'));
  it('negeert een weg achter het pand of loodrecht erop', () => {
    expect(streetOfFacade({ ...facade('a', 0), normal: [0, -1] }, roadIndex)).toBeNull();
    expect(streetOfFacade({ id: 'b', len: 4, a: [54, 30], b: [58, 30], mid: [56, 30], normal: [0, 1] }, roadIndex)).toBeNull();
  });
});

describe('buildStreetIndex', () => {
  const buildings = [bld('1', 0), bld('2', 6), bld('3', 12)];
  const picks = (n, s) => Array.from({ length: n }, (_, i) => ({ id: `${s}${i}`, score: 10 - i, angle: 20, dist: 10, pxPerM: 30 }));
  const facades = [facade('2', 6, picks(4, 'p')), facade('1', 0, picks(1, 'q')), facade('3', 12), { ...facade('3', 12), key: '3:9', len: 1 }];
  it('groepeert per straat, sorteert langs de straat en beperkt picks', () => {
    const idx = buildStreetIndex({ facades, buildings, roadIndex });
    const s = idx.get('Teststraat');
    expect(s.slug).toBe('teststraat');
    expect(s.buildings.map((b) => b.id)).toEqual(['1', '2', '3']);
    expect(s.buildings[1].facades[0].picks.length).toBe(3);
    expect(s.buildings[2].facades.length).toBe(1); // korte gevel (< 2,5 m) valt af
  });
  it('geforceerde straat (Grote Markt) gaat voor de weg', () => {
    const idx = buildStreetIndex({ facades, buildings, roadIndex, forced: new Map([['2', 'Grote Markt']]) });
    expect(idx.get('Grote Markt').buildings.map((b) => b.id)).toEqual(['2']);
  });
  it('imagesToFetch: beste per pand, uniek', () => {
    const s = buildStreetIndex({ facades, buildings, roadIndex }).get('Teststraat');
    expect(imagesToFetch(s, 2)).toEqual(['q0', 'p0', 'p1']);
  });
});

describe('orderAlong', () => {
  it('noord → zuid en zijde L/R', () => {
    const list = [{ id: 'b', centroid: [5, 50] }, { id: 'a', centroid: [-5, 0] }, { id: 'c', centroid: [5, 100] }, { id: 'd', centroid: [-5, 60] }];
    const o = orderAlong(list);
    expect(o.map((b) => b.id)).toEqual(['a', 'b', 'd', 'c']);
    expect(new Set(o.map((b) => b.side))).toEqual(new Set(['L', 'R']));
  });
});

describe('feiten koppelen', () => {
  it('punt in of vlak bij een pand', () => {
    const m = matchPointsToBuildings([{ x: 3, z: 4, n: 1 }, { x: 7, z: 9, n: 2 }, { x: 40, z: 40, n: 3 }], [bld('1', 0), bld('2', 6)], 3);
    expect(m.get('1').map((p) => p.n)).toEqual([1]);
    expect(m.get('2').map((p) => p.n)).toEqual([2]);
    expect(distToFootprint([3, 4], bld('1', 0).footprint)).toBe(0);
  });
  it('parseOsmNodes leest tags en filtert', () => {
    const xml = `<osm><node id="1" lat="53.2" lon="6.5"><tag k="name" v="A &amp; B"/><tag k="addr:housenumber" v="7"/></node>
      <node id="2" lat="53.3" lon="6.6"><tag k="highway" v="crossing"/></node></osm>`;
    expect(parseOsmNodes(xml)).toEqual([{ lat: 53.2, lon: 6.5, tags: { name: 'A & B', 'addr:housenumber': '7' } }]);
  });
  it('addressLabel', () => {
    expect(addressLabel([{ street: 'Herestraat', nr: '27' }, { street: 'Herestraat', nr: '25' }, { street: 'Herestraat', nr: '29' }])).toBe('Herestraat 25-29');
    expect(addressLabel([{ street: 'Herestraat', nr: '5a' }, { street: 'Herestraat', nr: '5' }])).toBe('Herestraat 5, 5a');
    expect(addressLabel([])).toBeNull();
  });
});
