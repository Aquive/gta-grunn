import { describe, it, expect } from 'vitest';
import { liftTriangles } from '../src/lib/liftGeometry.js';

// lange smalle driehoek (earcut-reepje van een weide): 400 m lang, 2 m breed
const sliver = new Float32Array([0, 0, 0, 400, 0, 1, 0, 0, 2]);
const lift = (x) => x / 100; // helling 1 %
const all = () => true;
const area = (p) => {
  let s = 0;
  for (let t = 0; t < p.length; t += 9) s += ((p[t + 3] - p[t]) * (p[t + 8] - p[t + 2]) - (p[t + 6] - p[t]) * (p[t + 5] - p[t + 2])) / 2;
  return s;
};
const maxEdge = (p) => {
  let m = 0;
  for (let t = 0; t < p.length; t += 9) for (let k = 0; k < 3; k++) {
    const a = t + k * 3, b = t + ((k + 1) % 3) * 3;
    m = Math.max(m, Math.hypot(p[a] - p[b], p[a + 2] - p[b + 2]));
  }
  return m;
};

describe('liftTriangles grid (raster-knippen)', () => {
  it('verdeelt een reepje in ~L/maxEdge stukken i.p.v. (L/maxEdge)²', () => {
    const quad = liftTriangles(sliver, {}, lift, all, 4);
    const g = liftTriangles(sliver, {}, lift, all, 4, null, { grid: true });
    expect(maxEdge(g.pos)).toBeLessThanOrEqual(4 + 1e-6);
    expect(g.pos.length / 9).toBeLessThan(600);
    expect(g.pos.length / 9 * 20).toBeLessThan(quad.pos.length / 9);
  });

  it('houdt oppervlak en omloop gelijk en tilt elke vertex op', () => {
    const g = liftTriangles(sliver, {}, lift, all, 4, null, { grid: true });
    expect(area(g.pos)).toBeCloseTo(area(sliver), 3);
    for (let t = 0; t < g.pos.length; t += 9) expect(Math.sign(area(g.pos.subarray(t, t + 9)))).toBe(Math.sign(area(sliver)));
    for (let i = 0; i < g.pos.length; i += 3) expect(g.pos[i + 1]).toBeCloseTo(lift(g.pos[i]), 4);
  });

  it('interpoleert attributen en laat ongeraakte driehoeken heel', () => {
    const uv = new Float32Array([0, 0, 1, 0, 0, 1]);
    const g = liftTriangles(sliver, { uv: { array: uv, itemSize: 2 } }, lift, all, 4, null, { grid: true });
    const u = g.attrs.uv.array;
    for (let i = 0, v = 0; i < g.pos.length; i += 3, v += 2) expect(u[v]).toBeCloseTo(g.pos[i] / 400, 4);
    const none = liftTriangles(sliver, {}, lift, () => false, 4, null, { grid: true });
    expect(none.changed).toBe(false);
  });
});

describe('liftTriangles grid: aansluiting en lift-0-reeksen', () => {
  // twee driehoeken met een gedeelde schuine rand, lift alleen in een strook x < 10
  const quad = new Float32Array([0, 0, 0, 40, 0, 0, 40, 0, 30, 0, 0, 0, 40, 0, 30, 0, 0, 30]);
  const bump = (x) => (x < 10 ? (10 - x) / 10 : 0);
  const res = liftTriangles(quad, {}, bump, () => true, 4, null, { grid: true });
  it('alle punten op de gedeelde rand komen in beide driehoeken voor (geen T-knooppunten)', () => {
    const onDiag = (x, z) => Math.abs(z - x * 0.75) < 1e-6;
    const sides = [new Set(), new Set()];
    for (let t = 0; t < res.pos.length; t += 9) {
      const p = res.pos;
      const cz = (p[t + 2] + p[t + 5] + p[t + 8]) / 3, cx = (p[t] + p[t + 3] + p[t + 6]) / 3;
      const side = cz < cx * 0.75 ? 0 : 1;
      for (let k = 0; k < 9; k += 3) if (onDiag(p[t + k], p[t + k + 2]) && p[t + k] < 10) sides[side].add(p[t + k].toFixed(6));
    }
    expect([...sides[0]].sort()).toEqual([...sides[1]].sort());
  });
  it('lift-0-gebied blijft grof, oppervlak klopt', () => {
    expect(area(res.pos)).toBeCloseTo(area(quad), 3);
    let flatTris = 0;
    for (let t = 0; t < res.pos.length; t += 9) if (res.pos[t] >= 10 && res.pos[t + 3] >= 10 && res.pos[t + 6] >= 10) flatTris++;
    expect(flatTris).toBeLessThan(60); // 30×30 m zonder lift: per kolom één veelhoek i.p.v. ~110 cellen
  });
});

describe('liftTriangles grid: staande vlakken (banden) en lift-0-driehoeken', () => {
  // band 30 m lang, 0,15 m breed, 0,1 m hoog: dak + één zijvlak (staand, x/z-oppervlak 0)
  const L = 30, W = 0.15, H = 0.1;
  const band = new Float32Array([
    0, H, 0, L, H, 0, L, H, W, 0, H, 0, L, H, W, 0, H, W, // dak
    0, 0, 0, L, 0, 0, L, H, 0, 0, 0, 0, L, H, 0, 0, H, 0, // zijvlak z = 0
  ]);
  const area3 = (p) => {
    let s = 0;
    for (let t = 0; t < p.length; t += 9) {
      const ux = p[t + 3] - p[t], uy = p[t + 4] - p[t + 1], uz = p[t + 5] - p[t + 2], vx = p[t + 6] - p[t], vy = p[t + 7] - p[t + 1], vz = p[t + 8] - p[t + 2];
      s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    }
    return s;
  };
  it('knipt dak en zijvlak op hetzelfde raster: zijvlak blijft, oppervlak klopt, minder dan 4-deling', () => {
    const quad = liftTriangles(band, {}, lift, all, 4);
    const g = liftTriangles(band, {}, lift, all, 4, null, { grid: true });
    const flat = new Float32Array(g.pos.length); // zonder lift terugrekenen: zelfde oppervlak als de invoer
    for (let i = 0; i < g.pos.length; i += 3) { flat[i] = g.pos[i]; flat[i + 1] = g.pos[i + 1] - lift(g.pos[i]); flat[i + 2] = g.pos[i + 2]; }
    expect(area3(flat)).toBeCloseTo(area3(band), 4);
    let side = 0;
    for (let t = 0; t < g.pos.length; t += 9) if (Math.abs(g.pos[t + 2]) < 1e-9 && Math.abs(g.pos[t + 5]) < 1e-9 && Math.abs(g.pos[t + 8]) < 1e-9) side++;
    expect(side).toBeGreaterThan(0);
    expect(g.pos.length).toBeLessThan(quad.pos.length / 2); // 84 i.p.v. 256 driehoeken
    // bovenrand van het zijvlak en voorrand van het dak: dezelfde knippunten (geen T-knooppunten)
    const pts = (pred) => new Set(Array.from({ length: g.pos.length / 3 }, (_, i) => i).filter((i) => pred(i)).map((i) => g.pos[i * 3].toFixed(6)));
    const isTop = (i) => Math.abs(g.pos[i * 3 + 2]) < 1e-9 && g.pos[i * 3 + 1] - lift(g.pos[i * 3]) > H / 2;
    const roof = new Set(), wall = new Set();
    for (let t = 0; t < g.pos.length; t += 9) {
      const isWall = Math.abs(g.pos[t + 2]) < 1e-9 && Math.abs(g.pos[t + 5]) < 1e-9 && Math.abs(g.pos[t + 8]) < 1e-9;
      for (let k = 0; k < 3; k++) { const i = t / 3 + k; if (isTop(i)) (isWall ? wall : roof).add(g.pos[i * 3].toFixed(6)); }
    }
    expect([...wall].sort()).toEqual([...roof].sort());
    expect(pts(isTop).size).toBeGreaterThan(L / 3);
  });
  it('driehoek in de zone-omhullende met overal lift 0 blijft heel', () => {
    const tri = new Float32Array([100, 0, 100, 103, 0, 100, 100, 0, 103]);
    const g = liftTriangles(tri, {}, () => 0, all, 4, null, { grid: true });
    expect(g.pos.length).toBe(9);
  });
});
