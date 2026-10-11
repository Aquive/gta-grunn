// Laadtijd-optimalisaties die de uitkomst niet mogen veranderen: surfaceY met gesorteerde cellen (vroege stop),
// memoXZ in liftTriangles/liftStanding, en de graffiti-atlas zonder DOM (worker).
import { describe, it, expect } from 'vitest';
import { createSurfaceIndex } from '../src/lib/surface.js';
import { memoXZ, liftTriangles, liftStanding } from '../src/lib/liftGeometry.js';
import { drawGraffitiAtlas, ATLAS_W, ATLAS_H } from '../src/graffitiAtlas.js';
import { LAYER_Y, GROUND, GREEN, PED } from '../src/layers.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { matchSites, sideVector } from '../src/lib/ndwIntensity.js';
import { createPlacer } from '../src/lib/placement.js';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

describe('surfaceY: hoogste laag wint, ook met vroege stop', () => {
  // willekeurige, overlappende BGT-vlakken op alle lagen; referentie = maximum over alle vlakken die het punt bevatten
  const r = rng(7), layers = Object.keys(LAYER_Y), ground = [];
  for (let i = 0; i < 300; i++) {
    const cx = r() * 200, cz = r() * 200, n = 3 + Math.floor(r() * 8), rad = 2 + r() * 25;
    const ring = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, d = rad * (0.4 + r() * 0.6); return [cx + Math.cos(a) * d, cz + Math.sin(a) * d]; });
    ground.push({ layer: layers[Math.floor(r() * layers.length)], rings: [ring] });
  }
  const f = createSurfaceIndex({ ground }, () => 0);
  it('gelijk aan het maximum over alle vlakken (2000 punten)', () => {
    for (let i = 0; i < 2000; i++) {
      const x = r() * 220 - 10, z = r() * 220 - 10;
      let want = GROUND;
      for (const g of ground) if (pointInPolygon([x, z], g.rings[0])) want = Math.max(want, LAYER_Y[g.layer] ?? GREEN);
      expect(f(x, z)).toBe(want);
    }
  });
  it('verhoogde stoep op een oprit: max(SIDEWALK − lift, PED) blijft meetellen', () => {
    const sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const g = createSurfaceIndex({ ground: [{ layer: 'SIDEWALK', rings: [sq] }, { layer: 'GREEN', rings: [sq] }] }, () => 0.5);
    expect(g(5, 5)).toBeCloseTo(Math.max(LAYER_Y.SIDEWALK - 0.5, PED, LAYER_Y.GREEN) + 0.5, 9);
  });
});

describe('memoXZ', () => {
  it('zelfde waarden als f, f één keer per punt, ook na groeien', () => {
    let calls = 0;
    const g = (x, z) => Math.sin(x) * 3 + z * 0.25;
    const m = memoXZ((x, z) => { calls++; return g(x, z); }), r = rng(3), pts = Array.from({ length: 20000 }, () => [r() * 100, r() * 100]);
    for (let pass = 0; pass < 3; pass++) for (const [x, z] of pts) expect(m(x, z)).toBe(g(x, z));
    expect(calls).toBe(pts.length);
  });
  it('NaN wordt niet onthouden, gewone getallen wel', () => {
    let calls = 0;
    const m = memoXZ(() => { calls++; return 1; });
    m(NaN, 1); m(NaN, 1); m(2, 3); m(2, 3);
    expect(calls).toBe(3);
  });
});

describe('liftTriangles/liftStanding met memo', () => {
  const lift = (x, z) => (x > 0 ? 0.1 * x + 0.01 * z : 0);
  it('elk uniek hoekpunt één keer door het veld, uitkomst = y + lift', () => {
    let calls = 0;
    const counted = (x, z) => { calls++; return lift(x, z); };
    const pos = new Float32Array([0, 0, 0, 8, 0, 0, 0, 0, 8, 8, 0, 0, 8, 0, 8, 0, 0, 8]); // twee driehoeken, 8 m
    const res = liftTriangles(pos, {}, counted, () => true, 1);
    const p = res.pos, uniq = new Set();
    for (let i = 0; i < p.length; i += 3) { uniq.add(`${p[i]},${p[i + 2]}`); expect(p[i + 1]).toBeCloseTo(lift(p[i], p[i + 2]), 6); }
    expect(calls).toBe(uniq.size);
    expect(p.length / 9).toBe(2 * 4 ** 4); // schuine zijde 11,3 m → ≤ 1 m: vier keer halveren
  });
  it('liftStanding: muurvertices met dezelfde (x, z) delen één veldwaarde', () => {
    let calls = 0;
    const pos = new Float32Array([4, 0, 1, 4, 3, 1, 4, 0, 1, 6, 0, 1, 6, 3, 1, 4, 3, 1]);
    const n = liftStanding(pos, (x, z) => { calls++; return lift(x, z); });
    expect(n).toBe(6);
    expect(calls).toBe(2); // (4, 1) en (6, 1)
    expect(pos[4]).toBeCloseTo(3 + lift(4, 1), 6);
  });
});

describe('graffiti-atlas zonder DOM (worker)', () => {
  it('tekent alleen via de 2D-context, deterministisch', () => {
    const log = () => {
      const ops = [];
      const ctx = new Proxy({}, {
        get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => { ops.push([k, ...a.map((v) => (typeof v === 'number' ? Math.round(v * 1000) : typeof v))]); }),
        set: (t, k, v) => { t[k] = v; ops.push(['=', k, String(v)]); return true; },
      });
      drawGraffitiAtlas(ctx);
      return ops;
    };
    const a = log();
    expect(a.length).toBeGreaterThan(10000);
    expect(log()).toEqual(a);
    expect(ATLAS_W * ATLAS_H).toBe(2048 * 2240);
  });
});

describe('matchSites met omhullende per kant', () => {
  // referentie: de vorige versie (alle kanten, alleen de segmenttest)
  const nearest = (p, a, b) => {
    const sx = b[0] - a[0], sz = b[1] - a[1], l2 = sx * sx + sz * sz;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * sx + (p[1] - a[1]) * sz) / l2)) : 0;
    const l = Math.sqrt(l2) || 1;
    return { d: Math.hypot(p[0] - (a[0] + t * sx), p[1] - (a[1] + t * sz)), dx: sx / l, dz: sz / l };
  };
  const HW = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential']);
  const reference = (sites, edges, maxDist = 25) => {
    const out = [];
    for (const site of sites) {
      const dir = site.dir ?? sideVector(site.side);
      if (!dir) continue;
      let best = -1, bd = maxDist;
      edges.forEach((e, i) => {
        if (e.kind !== 'road' || !HW.has(e.hw) || (e.access ?? 'all') !== 'all') return;
        for (let j = 0; j + 1 < e.points.length; j++) {
          const a = e.points[j], b = e.points[j + 1];
          if (Math.min(a[0], b[0]) - bd > site.x || Math.max(a[0], b[0]) + bd < site.x || Math.min(a[1], b[1]) - bd > site.z || Math.max(a[1], b[1]) + bd < site.z) continue;
          const s = nearest([site.x, site.z], a, b);
          if (s.d < bd && s.dx * dir[0] + s.dz * dir[1] >= 0.5) { bd = s.d; best = i; }
        }
      });
      if (best >= 0) out.push({ site, edge: best, dist: bd });
    }
    return out;
  };
  it('zelfde koppelingen als zonder voorfilter (willekeurig net)', () => {
    const r = rng(11), hws = ['primary', 'residential', 'service', 'tertiary'];
    const edges = Array.from({ length: 400 }, () => {
      let x = r() * 1000, z = r() * 1000;
      const points = [[x, z]];
      for (let k = 0; k < 1 + Math.floor(r() * 5); k++) { x += (r() - 0.5) * 80; z += (r() - 0.5) * 80; points.push([x, z]); }
      return { kind: r() < 0.9 ? 'road' : 'cycleway', hw: hws[Math.floor(r() * hws.length)], access: r() < 0.9 ? undefined : 'psv', points };
    });
    const sides = ['north', 'east', 'south', 'west', 'northEast', null];
    const sites = Array.from({ length: 500 }, () => ({ x: r() * 1000, z: r() * 1000, side: sides[Math.floor(r() * sides.length)] }));
    const want = reference(sites, edges);
    expect(want.length).toBeGreaterThan(20);
    expect(matchSites(sites, edges)).toEqual(want);
  });
});

describe('createPlacer: pandenrooster', () => {
  it('footprintAt geeft hetzelfde (eerste) pand als alle panden aflopen', () => {
    const r = rng(5), buildings = [];
    for (let i = 0; i < 300; i++) {
      const cx = r() * 600, cz = r() * 600, w = 3 + r() * 30, d = 3 + r() * 30;
      buildings.push({ footprint: [[cx, cz], [cx + w, cz], [cx + w, cz + d], [cx, cz + d], [cx, cz]] }); // overlap mag
    }
    const pl = createPlacer([], buildings);
    for (let i = 0; i < 3000; i++) {
      const x = r() * 640 - 20, z = r() * 640 - 20;
      const first = buildings.find((b) => pointInPolygon([x, z], b.footprint))?.footprint ?? null;
      expect(pl.footprintAt(x, z)).toBe(first);
    }
  });
});
