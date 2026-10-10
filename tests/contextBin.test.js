import { describe, it, expect } from 'vitest';
import { simplifyLine, simplifyRing, ringArea, hashId, dedupeById, encodeContext, decodeContext, FLAT_KINDS } from '../src/lib/contextBin.js';
import { buildingTriangles, orientedBox, flatTriangles, sideOf, mutedColor, quayTriangles } from '../src/lib/contextGeom.js';
import { joinRings, flatKindOf, ringFlats } from '../src/lib/contextOsm.js';
import { ringStrips, ringOsmTiles, ringBbox } from '../src/lib/contextRing.js';

describe('vereenvoudiging (Douglas-Peucker)', () => {
  it('haalt bijna-collineaire punten weg, houdt hoeken', () => {
    const line = [[0, 0], [5, 0.2], [10, 0], [10, 10]];
    expect(simplifyLine(line, 0.5)).toEqual([[0, 0], [10, 0], [10, 10]]);
    expect(simplifyLine(line, 0.1)).toHaveLength(4);
  });
  it('ring: gesloten in, open uit; vierkant met ruis blijft 4 hoeken', () => {
    const r = [[0, 0], [5, 0.3], [10, 0], [10.2, 5], [10, 10], [5, 9.8], [0, 10], [0.1, 5], [0, 0]];
    const s = simplifyRing(r, 0.5);
    expect(s).toHaveLength(4);
    expect(ringArea(s)).toBeCloseTo(100, 0);
  });
  it('ring die instort → null', () => {
    expect(simplifyRing([[0, 0], [10, 0], [5, 0.1], [0, 0]], 0.5)).toBeNull();
  });
});

describe('ontdubbelen', () => {
  it('eerste wint, hoofd-BAG-ids vallen weg', () => {
    const r = dedupeById([{ id: 'a' }, { id: 'b' }, { id: 'a' }, { id: 'c' }], new Set(['c']));
    expect(r.kept.map((x) => x.id)).toEqual(['a', 'b']);
    expect(r.duplicate).toBe(1);
    expect(r.inMain).toBe(1);
  });
  it('hashId is deterministisch', () => {
    expect(hashId('0014100010903865')).toBe(hashId('0014100010903865'));
    expect(hashId('a')).not.toBe(hashId('b'));
  });
});

describe('context.bin', () => {
  const data = {
    ring: { minX: -1200, minZ: -1011.5, maxX: 1266.3, maxZ: 1562 },
    buildings: [
      { footprint: [[-1100.1, 5.2], [-1090, 5.2], [-1090, 15], [-1100.1, 15]], eave: 6.3, top: 11.7, bouwjaar: 1912, roof: 1, wall: '#b8603f', roofPitched: '#8c3f2c', roofFlat: '#5e5650' },
      { footprint: [[900, -800], [920, -800], [910, -780]], eave: 0, top: 20.4, bouwjaar: null, roof: 0, wall: '#efebe2', roofPitched: '#000000', roofFlat: '#ffffff' },
    ],
    flats: [
      { kind: 'green', width: 0, points: [[0, 0], [10, 0], [10, 10]] },
      { kind: 'road', width: 6, points: [[-1000, 1500], [-990.3, 1490.7]] },
    ],
  };
  it('roundtrip', () => {
    const bin = encodeContext(data);
    expect(bin.byteLength).toBe(28 + (18 + 16) + (18 + 12) + (4 + 12) + (4 + 8));
    const back = decodeContext(bin);
    expect(back).toEqual(data);
  });
  it('weigert coördinaten buiten het Int16-bereik en onbekende soorten', () => {
    expect(() => encodeContext({ ...data, flats: [{ kind: 'road', width: 2, points: [[4000, 0], [0, 0]] }] })).toThrow(/buiten/);
    expect(() => encodeContext({ ...data, flats: [{ kind: 'lava', width: 0, points: [[0, 0], [1, 1], [0, 1]] }] })).toThrow(/soort/);
  });
  it('grotere schaal in de header (Hoogkerk, x ≈ −4400 m): 0,2 m per eenheid', () => {
    const far = { ring: { minX: -5100, minZ: -1000, maxX: 1300, maxZ: 1600 }, buildings: [], flats: [{ kind: 'road', width: 6, points: [[-4400.2, 300.4], [-4390, 310]] }] };
    const back = decodeContext(encodeContext(far, 0.2));
    expect(back.ring).toEqual(far.ring);
    expect(back.flats[0].points).toEqual([[-4400.2, 300.4], [-4390, 310]]);
  });
  it('weigert ander bestand', () => {
    expect(() => decodeContext(new Uint8Array([1, 2, 3, 4, 0, 0, 0, 0]).buffer)).toThrow(/context/);
  });
  it('FLAT_KINDS: wegen bovenop', () => {
    expect(FLAT_KINDS.at(-1)).toBe('bridge-road');
    expect(FLAT_KINDS.indexOf('road')).toBeLessThan(FLAT_KINDS.indexOf('bridge-path'));
    expect(FLAT_KINDS[0]).toBe('ground');
  });
});

describe('gebouwgeometrie', () => {
  const rect = [[0, 0], [20, 0], [20, 8], [0, 8]];
  const normalsY = (arr) => {
    const ys = [];
    for (let i = 0; i < arr.length; i += 9) {
      const ux = arr[i + 3] - arr[i], uy = arr[i + 4] - arr[i + 1], uz = arr[i + 5] - arr[i + 2];
      const vx = arr[i + 6] - arr[i], vy = arr[i + 7] - arr[i + 1], vz = arr[i + 8] - arr[i + 2];
      ys.push({ x: uy * vz - uz * vy, y: uz * vx - ux * vz, z: ux * vy - uy * vx, cx: (arr[i] + arr[i + 3] + arr[i + 6]) / 3, cz: (arr[i + 2] + arr[i + 5] + arr[i + 8]) / 3 });
    }
    return ys;
  };
  it('plat dak: 4 muren (8 driehoeken) naar buiten, dak omhoog op top', () => {
    const { walls, roof } = buildingTriangles({ footprint: rect, eave: 0, top: 10, roof: 0 });
    expect(walls.length).toBe(8 * 9);
    expect(roof.length).toBe(2 * 9);
    for (const n of normalsY(roof)) expect(n.y).toBeGreaterThan(0);
    for (let i = 1; i < roof.length; i += 3) expect(roof[i]).toBe(10);
    for (const n of normalsY(walls)) expect(n.x * (n.cx - 10) + n.z * (n.cz - 4)).toBeGreaterThan(0); // weg van het midden
  });
  it('werkt ook voor een met de klok mee gegeven ring', () => {
    const { walls } = buildingTriangles({ footprint: rect.slice().reverse(), eave: 0, top: 10, roof: 0 });
    for (const n of normalsY(walls)) expect(n.x * (n.cx - 10) + n.z * (n.cz - 4)).toBeGreaterThan(0);
  });
  it('zadeldak: nok over de lange as op top, goot op eave, kopgevels tot de nok', () => {
    const { walls, roof } = buildingTriangles({ footprint: rect, eave: 6, top: 11, roof: 1 });
    const ys = []; for (let i = 1; i < roof.length; i += 3) ys.push(roof[i]);
    expect(Math.max(...ys)).toBeCloseTo(11);
    expect(Math.min(...ys)).toBeCloseTo(6);
    for (let i = 0; i < roof.length; i += 3) if (Math.abs(roof[i + 1] - 11) < 1e-6) expect(roof[i + 2]).toBeCloseTo(4); // nok op z = 4
    for (const n of normalsY(roof)) expect(n.y).toBeGreaterThan(0);
    const wy = []; for (let i = 1; i < walls.length; i += 3) wy.push(walls[i]);
    expect(Math.max(...wy)).toBeCloseTo(11); // kopgevel
    expect(walls.length).toBe(6 * 2 * 9); // 4 muren + 2 extra door de nok-punten
  });
  it('te breed of L-vormig met meerdere nok-kruisingen → plat', () => {
    const wide = buildingTriangles({ footprint: [[0, 0], [60, 0], [60, 40], [0, 40]], eave: 6, top: 14, roof: 1 });
    const ys = []; for (let i = 1; i < wide.roof.length; i += 3) ys.push(wide.roof[i]);
    expect(new Set(ys).size).toBe(1);
  });
  it('orientedBox vindt lengte en breedte van een gedraaide rechthoek', () => {
    const c = Math.cos(0.5), s = Math.sin(0.5);
    const r = [[0, 0], [20, 0], [20, 8], [0, 8]].map(([x, z]) => [x * c - z * s, x * s + z * c]);
    const b = orientedBox(r);
    expect(b.L).toBeCloseTo(20); expect(b.B).toBeCloseTo(8);
  });
  it('flatTriangles: strook = 2 driehoeken per segment, polygoon trianguleert; alles omhoog', () => {
    expect(flatTriangles({ width: 4, points: [[0, 0], [10, 0], [10, 10]] }, 0.1).length).toBe(4 * 9);
    const poly = flatTriangles({ width: 0, points: [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]] }, 0.1);
    expect(poly.length).toBe(2 * 9);
  });
  it('sideOf verdeelt de ring in vier stukken', () => {
    const b = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
    expect([sideOf([5, -1], b), sideOf([5, 11], b), sideOf([-1, 5], b), sideOf([11, 5], b), sideOf([-5, -5], b)]).toEqual(['n', 's', 'w', 'e', 'n']);
  });
  it('mutedColor: lichter/grijzer dan de era-kleur, tint deterministisch', () => {
    const base = '#8d4a33';
    const m = mutedColor(base, 128);
    expect(m[0]).toBeLessThan(0x8d / 255 + 0.01 + 0.2);
    expect(m[2]).toBeGreaterThan(0x33 / 255); // naar grijs
    expect(mutedColor(base, 0)[0]).toBeLessThan(mutedColor(base, 255)[0]);
  });
});

it('quayTriangles: kademuren van y0 tot y1, normalen naar het water', () => {
  const sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
  for (const ring of [sq, sq.slice().reverse()]) {
    const t = quayTriangles({ width: 0, points: ring }, -2, 0);
    expect(t.length).toBe(4 * 2 * 9);
    for (let i = 0; i < t.length; i += 9) {
      const u = [t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2]], v = [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const cx = (t[i] + t[i + 3] + t[i + 6]) / 3, cz = (t[i + 2] + t[i + 5] + t[i + 8]) / 3;
      expect(n[0] * (5 - cx) + n[2] * (5 - cz)).toBeGreaterThan(0); // naar het midden van het water
    }
  }
  const line = quayTriangles({ width: 10, points: [[0, 0], [20, 0]] }, -2, 0);
  for (let i = 0; i < line.length; i += 9) {
    const u = [line[i + 3] - line[i], line[i + 4] - line[i + 1], line[i + 5] - line[i + 2]], v = [line[i + 6] - line[i], line[i + 7] - line[i + 1], line[i + 8] - line[i + 2]];
    const nz = u[0] * v[1] - u[1] * v[0];
    expect(nz * -line[i + 2]).toBeGreaterThan(0);
  }
});

describe('OSM-vlakken', () => {
  it('joinRings rijgt losse ways (ook omgedraaid) tot een ring', () => {
    const rings = joinRings([['a', 'b', 'c'], ['a', 'd', 'c'], ['x', 'y']]);
    expect(rings).toHaveLength(1);
    expect(rings[0][0]).toBe(rings[0].at(-1));
    expect(rings[0]).toHaveLength(5);
  });
  it('flatKindOf', () => {
    expect(flatKindOf({ highway: 'residential' }, false)).toEqual({ kind: 'road', width: 6 });
    expect(flatKindOf({ leisure: 'park' }, true).kind).toBe('green');
    expect(flatKindOf({ leisure: 'park' }, false)).toBeNull();
    expect(flatKindOf({ natural: 'water' }, true).kind).toBe('water');
    expect(flatKindOf({ building: 'yes' }, true)).toBeNull();
    expect(flatKindOf({ highway: 'residential', bridge: 'yes' }, false)).toEqual({ kind: 'bridge-road', width: 6 });
    expect(flatKindOf({ highway: 'cycleway', layer: '1' }, false)).toEqual({ kind: 'bridge-path', width: 2 });
    expect(flatKindOf({ railway: 'rail', bridge: 'viaduct' }, false)).toEqual({ kind: 'bridge-rail', width: 3 });
    expect(flatKindOf({ highway: 'residential', bridge: 'no' }, false).kind).toBe('road');
    expect(flatKindOf({ highway: 'residential', layer: '-1' }, false).kind).toBe('road');
  });
  it('ringFlats: ways en multipolygon-buitenringen; onvolledige relaties vallen weg', () => {
    const nodes = new Map(['1', '2', '3', '4', '5'].map((id, i) => [id, { lat: i, lon: i * i }]));
    const data = {
      nodes,
      ways: [
        { id: 'w1', nodeIds: ['1', '2'], tags: { highway: 'primary' } },
        { id: 'w2', nodeIds: ['1', '2', '3'], tags: {} },
        { id: 'w3', nodeIds: ['3', '4', '1'], tags: {} },
      ],
      relations: [
        { id: 'r1', tags: { type: 'multipolygon', natural: 'water' }, members: [{ type: 'way', ref: 'w2', role: 'outer' }, { type: 'way', ref: 'w3', role: 'outer' }] },
        { id: 'r2', tags: { type: 'multipolygon', leisure: 'park' }, members: [{ type: 'way', ref: 'w9', role: 'outer' }] },
      ],
    };
    const f = ringFlats(data, (n) => [n.lon, n.lat]);
    expect(f.map((x) => x.kind)).toEqual(['road', 'water']);
    expect(f[1].points).toHaveLength(5); // gesloten ring
  });
});

describe('ring', () => {
  it('stroken overlappen niet en dekken de ring min de bbox', () => {
    const bb = { minLon: 0, maxLon: 1, minLat: 0, maxLat: 1 };
    const m = { lon: 0.5, lat: 0.25 };
    const r = ringBbox(bb, m);
    const area = (s) => (s.maxLon - s.minLon) * (s.maxLat - s.minLat);
    const total = ringStrips(bb, m).reduce((a, s) => a + area(s), 0);
    expect(total).toBeCloseTo(area(r) - 1);
    const firsts = ringStrips(bb, m).map((s) => s.page);
    expect(new Set(firsts).size).toBe(6);
    expect(Math.min(...firsts)).toBeGreaterThanOrEqual(700);
  });
  it('OSM-tegels zijn klein genoeg voor de API', () => {
    for (const [w, s, e, n] of ringOsmTiles()) { expect(e - w).toBeLessThanOrEqual(0.0095 + 1e-9); expect(n - s).toBeLessThanOrEqual(0.0075 + 1e-9); }
  });
});
