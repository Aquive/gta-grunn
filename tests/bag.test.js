import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { parseBagFeature, triangulateSurface, packBuildings, BUILDINGS_FORMAT, validateBuildings, decodeBuildings, buildingOrigin,
  encodeBuildingsV6, expandV6, isBuildingsV6, buildingsLength } from '../src/lib/bag.js';
import { localFrame } from '../src/lib/rd.js';
import { ORIGIN } from '../src/lib/coords.js';
import { unpackCity } from '../src/lib/cityPack.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/bag-pand.json', import.meta.url), 'utf8'));
const transform = fixture.transform ?? fixture.metadata.transform;
const frame = localFrame(ORIGIN);
// Eenmalig berekend met de affiene localFrame (rd.js), niet met kale RD-aftrek; vangt regressies in de projectie.
const PIN_X = -266.11, PIN_Z = -142.36;

function normalOf(tri, pts) {
  const [a, b, c] = tri.map((i) => pts[i]);
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

describe('parseBagFeature', () => {
  const b = parseBagFeature(fixture.feature, frame, transform);
  it('leest de attributen', () => {
    expect(b.id).toBe('0014100010903956');
    expect(b.bouwjaar).toBe(1979);
    expect(b.dakType).toBe('slanted');
    expect(b.levels).toBe(3);
    expect(b.status).toBe('Pand in gebruik');
    expect(b.height).toBeCloseTo(15.053 - 6.569, 2);
  });
  it('footprint is de GroundSurface-ring in lokale meters, gesloten', () => {
    expect(b.footprint.length).toBe(5);
    expect(b.footprint[0]).toEqual(b.footprint[4]);
    const ground = b.surfaces.find((s) => s.kind === 'ground');
    expect(b.footprint.slice(0, 4)).toEqual(ground.ring.map(([x, , z]) => [x, z]));
    for (const p of b.footprint) expect(p.length).toBe(2);
  });
  it('eerste grondpunt vastgepind (lokale meters via de affiene localFrame)', () => {
    const [x, , z] = b.surfaces.find((s) => s.kind === 'ground').ring[0];
    expect(x).toBeCloseTo(PIN_X, 2);
    expect(z).toBeCloseTo(PIN_Z, 2);
  });
  it('LoD 2.2: 4 muren, 1 dak, 1 grondvlak', () => {
    expect(b.surfaces.filter((s) => s.kind === 'wall').length).toBe(4);
    expect(b.surfaces.filter((s) => s.kind === 'roof').length).toBe(1);
    expect(b.surfaces.filter((s) => s.kind === 'ground').length).toBe(1);
  });
  it('Y relatief aan maaiveld, X/Z lokaal', () => {
    for (const s of b.surfaces) for (const [x, y, z] of s.ring) {
      expect(y).toBeGreaterThanOrEqual(-0.1);
      expect(Math.abs(x)).toBeLessThan(1000);
      expect(Math.abs(z)).toBeLessThan(1000);
    }
    const roof = b.surfaces.find((s) => s.kind === 'roof');
    for (const [, y] of roof.ring) expect(y).toBeGreaterThan(7);
  });
  it('zonder dakhoogte-attributen: hoogte = hoogste dakpunt', () => {
    const f = structuredClone(fixture.feature);
    const attrs = f.CityObjects['NL.IMBAG.Pand.0014100010903956'].attributes;
    delete attrs.b3_h_dak_50p; delete attrs.b3_h_dak_max;
    const c = parseBagFeature(f, frame, transform);
    const roofMax = Math.max(...c.surfaces.filter((s) => s.kind === 'roof').flatMap((s) => s.ring.map((p) => p[1])));
    expect(c.height).toBe(roofMax);
  });
  it('geen LoD 2.2 → null', () => {
    const f = structuredClone(fixture.feature);
    for (const o of Object.values(f.CityObjects)) if (o.geometry) o.geometry = o.geometry.filter((g) => g.lod !== '2.2');
    expect(parseBagFeature(f, frame, transform)).toBeNull();
  });
  it('dak wijst omhoog en muren naar buiten na triangulatie', () => {
    const roof = b.surfaces.find((s) => s.kind === 'roof');
    for (const t of triangulateSurface(roof)) expect(normalOf(t, roof.ring)[1]).toBeGreaterThan(0);
    const [cx, cz] = b.footprint.slice(0, 4).reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    for (const w of b.surfaces.filter((s) => s.kind === 'wall')) {
      const mx = w.ring.reduce((a, p) => a + p[0], 0) / w.ring.length, mz = w.ring.reduce((a, p) => a + p[2], 0) / w.ring.length;
      for (const t of triangulateSurface(w)) {
        const n = normalOf(t, w.ring);
        expect(n[0] * (mx - cx) + n[2] * (mz - cz)).toBeGreaterThan(0);
      }
    }
  });
});

describe('triangulateSurface', () => {
  it('horizontaal vierkant → 2 driehoeken met opwaartse normaal (ook als ring andersom staat)', () => {
    // van boven gezien tegen de klok in in (x, -z): opwaarts georiënteerd
    const up = { kind: 'roof', ring: [[0, 5, 0], [0, 5, 2], [2, 5, 2], [2, 5, 0]], holes: [] };
    const tris = triangulateSurface(up);
    expect(tris.length).toBe(2);
    for (const t of tris) expect(normalOf(t, up.ring)[1]).toBeGreaterThan(0);
    const down = { kind: 'roof', ring: [...up.ring].reverse(), holes: [] };
    for (const t of triangulateSurface(down)) expect(normalOf(t, down.ring)[1]).toBeLessThan(0);
  });
  it('verticale muur → 2 driehoeken met de normaal van de ring', () => {
    const w = { kind: 'wall', ring: [[0, 0, 0], [4, 0, 0], [4, 3, 0], [0, 3, 0]], holes: [] };
    const tris = triangulateSurface(w);
    expect(tris.length).toBe(2);
    for (const t of tris) expect(normalOf(t, w.ring)[2]).toBeGreaterThan(0);
  });
  it('concave L-vorm → 4 driehoeken', () => {
    const l = { kind: 'roof', ring: [[0, 1, 0], [0, 1, 2], [2, 1, 2], [2, 1, 1], [1, 1, 1], [1, 1, 0]], holes: [] };
    expect(triangulateSurface(l).length).toBe(4);
  });
  it('vlak met gat: indexen lopen door over ring + holes', () => {
    const s = {
      kind: 'roof',
      ring: [[0, 1, 0], [0, 1, 4], [4, 1, 4], [4, 1, 0]],
      holes: [[[1, 1, 1], [3, 1, 1], [3, 1, 3], [1, 1, 3]]],
    };
    const tris = triangulateSurface(s);
    expect(tris.length).toBe(8);
    expect(Math.max(...tris.flat())).toBeGreaterThanOrEqual(4);
  });
  it('gedegenereerde ring → []', () => {
    expect(triangulateSurface({ kind: 'wall', ring: [[0, 0, 0], [1, 0, 0]], holes: [] })).toEqual([]);
  });
});

describe('packBuildings', () => {
  const b = parseBagFeature(fixture.feature, frame, transform);
  const { bin, meta, stats } = packBuildings([b]);
  const pos = new Int16Array(bin);
  it('muren dan daken, 9 waarden per driehoek, start/count in Int16-elementen', () => {
    const m = meta[0];
    expect(m.wallStart).toBe(0);
    expect(m.wallCount).toBe(9 * 8); // 4 muren × 2 driehoeken
    expect(m.roofStart).toBe(m.wallCount);
    expect(m.roofCount).toBe(9 * 2);
    expect(pos.length).toBe(m.wallCount + m.roofCount);
    expect(stats.triangles).toBe(10);
  });
  it('meta draagt de BAG-velden en geen geometrie', () => {
    expect(meta[0]).toMatchObject({ id: '0014100010903956', bouwjaar: 1979, dakType: 'slanted', levels: 3, name: null, landmark: null, source: 'bag' });
    expect(meta[0].footprint.length).toBe(5);
    for (const [x, z] of meta[0].footprint) { expect(x * 10).toBeCloseTo(Math.round(x * 10), 6); expect(z * 10).toBeCloseTo(Math.round(z * 10), 6); }
    expect(meta[0].surfaces).toBeUndefined();
  });
  it('Int16 in eenheden van 4 cm: 1,000 m → 25', () => {
    expect(BUILDINGS_FORMAT).toEqual({ type: 'int16', scale: 0.04, version: 6 });
    const wall = { kind: 'wall', onEdge: true, ring: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], holes: [] };
    const q = new Int16Array(packBuildings([{ id: 'q', footprint: [[0, 0], [1, 0], [1, 1], [0, 0]], surfaces: [wall] }]).bin);
    expect(q.length).toBe(18);
    expect([...q].filter((v) => v !== 0).every((v) => v === 25)).toBe(true);
    const roof = b.surfaces.find((s) => s.kind === 'roof');
    const maxY = Math.max(...roof.ring.map((p) => p[1]));
    expect(Math.max(...pos.subarray(meta[0].roofStart).filter((_, i) => i % 3 === 1))).toBe(Math.round(maxY / 0.04));
  });
  it('v5: zuidrand (station, z ≈ 1065 m) absoluut zonder oorsprong; een gebouw groter dan ±1310 m → fout met id', () => {
    const south = { kind: 'wall', ring: [[0, 0, 1065], [1, 0, 1065], [1, 1, 1065]], holes: [] };
    const { meta } = packBuildings([{ id: 'station', footprint: [[0, 1065], [1, 1065], [1, 1066], [0, 1065]], surfaces: [south] }]);
    expect(meta[0].o).toBeUndefined();
    const huge = { kind: 'wall', ring: [[-1400, 0, 0], [1400, 0, 0], [1400, 1, 0]], holes: [] };
    expect(() => packBuildings([{ id: 'reus', footprint: [], surfaces: [huge] }])).toThrow(/reus/);
  });
  it('binnenmuren (on_footprint_edge: false) optioneel weglaten', () => {
    const c = structuredClone(b);
    c.surfaces.find((s) => s.kind === 'wall').onEdge = false;
    expect(packBuildings([c], { dropInnerWalls: true }).meta[0].wallCount).toBe(9 * 6);
    expect(packBuildings([c]).meta[0].wallCount).toBe(9 * 6);
  });
  it('v3: binnenmuren in een eigen run tussen buitenmuren en daken', () => {
    const c = structuredClone(b);
    c.surfaces.find((s) => s.kind === 'wall').onEdge = false;
    const { meta: [m], bin: buf } = packBuildings([c]);
    expect(m.wallStart).toBe(0);
    expect(m.wallCount).toBe(9 * 6);
    expect(m.innerWallStart).toBe(9 * 6);
    expect(m.innerWallCount).toBe(9 * 2);
    expect(m.roofStart).toBe(9 * 8);
    expect(new Int16Array(buf).length).toBe(m.roofStart + m.roofCount);
  });
  it('v3: zonder binnenmuren geen inner-velden (city.json blijft klein)', () => {
    const [m] = packBuildings([b]).meta;
    expect(m.innerWallCount).toBeUndefined();
    expect(m.innerWallStart).toBeUndefined();
  });
});

describe('triangulateSurface met gesloten ringen', () => {
  it('herhaald sluitpunt verschuift de gat-indexen niet', () => {
    const ring = [[0, 1, 0], [0, 1, 4], [4, 1, 4], [4, 1, 0], [0, 1, 0]];
    const hole = [[1, 1, 1], [3, 1, 1], [3, 1, 3], [1, 1, 3], [1, 1, 1]];
    const tris = triangulateSurface({ kind: 'roof', ring, holes: [hole] });
    expect(tris.length).toBe(8);
    expect(Math.max(...tris.flat())).toBe(7);
  });
});

describe('validateBuildings', () => {
  const meta = [{ source: 'bag', wallStart: 0, wallCount: 18, roofStart: 18, roofCount: 9 }];
  it('juist formaat en lengte → geen fout', () => {
    expect(() => validateBuildings({ buildingsFormat: BUILDINGS_FORMAT, buildings: meta }, 27)).not.toThrow();
  });
  it('ander/ontbrekend formaat → fout "formaat"', () => {
    expect(() => validateBuildings({ buildingsFormat: { type: 'float32', version: 1 }, buildings: meta }, 27)).toThrow('formaat');
    expect(() => validateBuildings({ buildings: meta }, 27)).toThrow('formaat');
  });
  it('v2/v3 (schaal 0,025) worden geweigerd: alleen v4', () => {
    expect(() => validateBuildings({ buildingsFormat: { ...BUILDINGS_FORMAT, version: 3 }, buildings: meta }, 27)).toThrow('formaat');
    expect(() => validateBuildings({ buildingsFormat: { ...BUILDINGS_FORMAT, version: 1 }, buildings: meta }, 27)).toThrow('formaat');
  });
  it('laatste roofStart + roofCount ≠ lengte → fout', () => {
    expect(() => validateBuildings({ buildingsFormat: BUILDINGS_FORMAT, buildings: meta }, 36)).toThrow(/lengte/);
  });
});

describe('packBuildings footprint', () => {
  it('bijna-collineaire punten (< 0,2 m van de lijn) vallen weg, ring blijft gesloten', () => {
    const fp = [[0, 0], [5, 0.05], [10, 0], [10, 10], [5, 10.5], [0, 10], [0, 0]];
    const { meta } = packBuildings([{ id: 'x', footprint: fp, surfaces: [] }]);
    expect(meta[0].footprint).toEqual([[0, 0], [10, 0], [10, 10], [5, 10.5], [0, 10], [0, 0]]);
  });
});

describe('buildings.bin v5: oorsprong per gebouw', () => {
  const box = (id, x0, z0, h = 6) => ({
    id, footprint: [[x0, z0], [x0 + 10, z0], [x0 + 10, z0 + 8], [x0, z0]],
    surfaces: [
      { kind: 'wall', onEdge: true, ring: [[x0, 0, z0], [x0 + 10, 0, z0], [x0 + 10, h, z0], [x0, h, z0]], holes: [] },
      { kind: 'roof', ring: [[x0, h, z0], [x0 + 10, h, z0], [x0 + 10, h, z0 + 8], [x0, h, z0 + 8]], holes: [] },
    ],
  });
  it('roundtrip: Grote Markt en Hoogkerk (x ≈ −4360 m) komen binnen het 4 cm-raster terug', () => {
    const blds = [box('gm', 3.3, -7.1), box('hk', -4361.2, 322.4, 9), box('vinkhuizen', -2430.7, 521.9)];
    const { bin, meta } = packBuildings(blds);
    expect(meta[0].o).toBeUndefined();
    expect(meta[1].o).toEqual([-4500, 500]);
    expect(meta[2].o).toEqual([-2500, 500]);
    const city = { buildingsFormat: BUILDINGS_FORMAT, buildings: meta };
    const raw = new Int16Array(bin);
    expect(() => validateBuildings(city, raw.length)).not.toThrow();
    const pos = decodeBuildings(raw, meta);
    blds.forEach((b, k) => {
      const m = meta[k];
      const want = b.surfaces[0].ring;
      const got = [];
      for (let i = m.wallStart; i < m.wallStart + m.wallCount; i += 3) got.push([pos[i], pos[i + 1], pos[i + 2]]);
      for (const g of got) expect(Math.min(...want.map((w) => Math.hypot(w[0] - g[0], w[1] - g[1], w[2] - g[2])))).toBeLessThan(0.035); // ≤ 2 cm per as (4 cm-raster)
      for (let i = m.roofStart; i < m.roofStart + m.roofCount; i += 3) expect(pos[i + 1]).toBeCloseTo(b.surfaces[1].ring[0][1], 1);
    });
  });
  it('oorsprong: [0, 0] binnen ±1250 m, anders afgerond op 500 m', () => {
    expect(buildingOrigin([[1000, 0, 1065]])).toEqual([0, 0]);
    expect(buildingOrigin([[-4380, 0, 300], [-4340, 5, 340]])).toEqual([-4500, 500]);
  });
  it('oude versie (v4) wordt geweigerd', () => {
    expect(() => validateBuildings({ buildingsFormat: { type: 'int16', scale: 0.04, version: 4 }, buildings: [] }, 0)).toThrow('formaat');
  });
});

describe('buildings.bin v6: gecomprimeerd, verliesvrij t.o.v. v5', () => {
  const box = (id, x0, z0, h = 6) => ({
    id, footprint: [[x0, z0], [x0 + 10, z0], [x0 + 10, z0 + 8], [x0, z0]],
    surfaces: [
      { kind: 'wall', onEdge: true, ring: [[x0, 0, z0], [x0 + 10, 0, z0], [x0 + 10, h, z0], [x0, h, z0]], holes: [] },
      { kind: 'wall', onEdge: false, ring: [[x0, h, z0 + 4], [x0 + 10, h, z0 + 4], [x0 + 10, h + 2, z0 + 4], [x0, h + 2, z0 + 4]], holes: [] },
      { kind: 'roof', ring: [[x0, h, z0], [x0 + 10, h, z0], [x0 + 10, h, z0 + 8], [x0, h, z0 + 8]], holes: [] },
    ],
  });
  const blds = [box('gm', 3.3, -7.1), box('hk', -4361.2, 322.4, 9), box('neg', -1240.5, 1100.2, 30)];
  const { bin, meta } = packBuildings(blds);
  const raw = new Int16Array(bin);
  const v6 = encodeBuildingsV6(raw, meta);
  it('magic, even lengte, kleiner dan v5', () => {
    expect(isBuildingsV6(v6)).toBe(true);
    expect(isBuildingsV6(raw)).toBe(false);
    expect(v6.byteLength % 2).toBe(0);
    expect(v6.byteLength).toBeLessThan(bin.byteLength);
    expect(buildingsLength(v6)).toBe(raw.length);
    expect(buildingsLength(raw)).toBe(raw.length);
  });
  it('uitpakken geeft exact de v5-Int16 terug en decodeBuildings is bit-gelijk', () => {
    expect([...expandV6(v6, BUILDINGS_FORMAT.scale, false)]).toEqual([...raw]);
    const want = decodeBuildings(raw, meta);
    for (const input of [v6, v6.buffer, new Int16Array(v6.buffer)]) expect(decodeBuildings(input, [])).toEqual(want);
    expect(() => validateBuildings({ buildingsFormat: BUILDINGS_FORMAT, buildings: meta }, decodeBuildings(v6, meta).length)).not.toThrow();
  });
  it('v5 blijft geaccepteerd', () => {
    expect(() => validateBuildings({ buildingsFormat: { ...BUILDINGS_FORMAT, version: 5 }, buildings: meta }, raw.length)).not.toThrow();
  });
  it('beschadigd bestand → fout', () => {
    expect(() => expandV6(v6.subarray(0, v6.byteLength - 8))).toThrow(/v6/);
  });
  it('overlappende runs → fout bij encoderen', () => {
    expect(() => encodeBuildingsV6(raw, [meta[0], { ...meta[1], wallStart: 0 }])).toThrow(/overlap|aaneengesloten/);
  });
  const haveData = existsSync('public/buildings.bin') && existsSync('public/city.json');
  it.skipIf(!haveData)('echte stadsdata: v6 ⇄ v5 roundtrip (alle tegels)', () => {
    const file = readFileSync('public/buildings.bin');
    const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
    const all = [...city.buildings];
    for (const t of city.tiles ?? []) all.push(...unpackCity(JSON.parse(readFileSync(`public/${t.file}`, 'utf8'))).buildings);
    let int16 = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    if (isBuildingsV6(int16)) int16 = expandV6(new Uint8Array(int16.buffer), BUILDINGS_FORMAT.scale, false);
    const v = encodeBuildingsV6(int16, all);
    const back = expandV6(v, BUILDINGS_FORMAT.scale, false);
    let diff = back.length === int16.length ? 0 : 1;
    for (let i = 0; i < int16.length && !diff; i++) if (back[i] !== int16[i]) diff = i + 1;
    expect(diff).toBe(0);
    expect(v.byteLength).toBeLessThan(int16.byteLength * 0.45);
    expect(() => validateBuildings({ ...city, buildings: all }, buildingsLength(v))).not.toThrow();
  });
});
