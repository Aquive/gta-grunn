import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseBagFeature, triangulateSurface, packBuildings } from '../src/lib/bag.js';
import { localFrame } from '../src/lib/rd.js';
import { ORIGIN } from '../src/lib/coords.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/bag-pand.json', import.meta.url), 'utf8'));
const transform = fixture.transform ?? fixture.metadata.transform;
const frame = localFrame(ORIGIN);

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
  const pos = new Float32Array(bin);
  it('muren dan daken, 9 floats per driehoek, start/count in floats', () => {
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
  it('floats afgerond op 0,01', () => {
    for (const v of pos) expect(Math.abs(v * 100 - Math.round(v * 100))).toBeLessThan(1e-3 * Math.max(1, Math.abs(v)));
  });
  it('binnenmuren (on_footprint_edge: false) optioneel weglaten', () => {
    const c = structuredClone(b);
    c.surfaces.find((s) => s.kind === 'wall').onEdge = false;
    expect(packBuildings([c], { dropInnerWalls: true }).meta[0].wallCount).toBe(9 * 6);
    expect(packBuildings([c]).meta[0].wallCount).toBe(9 * 8);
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

describe('packBuildings footprint', () => {
  it('bijna-collineaire punten (< 0,2 m van de lijn) vallen weg, ring blijft gesloten', () => {
    const fp = [[0, 0], [5, 0.05], [10, 0], [10, 10], [5, 10.5], [0, 10], [0, 0]];
    const { meta } = packBuildings([{ id: 'x', footprint: fp, surfaces: [] }]);
    expect(meta[0].footprint).toEqual([[0, 0], [10, 0], [10, 10], [5, 10.5], [0, 10], [0, 0]]);
  });
});
