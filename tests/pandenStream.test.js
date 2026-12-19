// Perf-ronde gebakken panden: GLB-compressie (src/lib/glb.js), index zonder GLB (src/lib/pandenIndex.js) en streamen
// per afstand met LOD (src/lib/pandenStream.js).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptEncoder } from 'meshoptimizer';
import { createKit, MATERIALS } from '../scripts/bake/kit.mjs';
import { writeGlb, readGlb, glbCompressed } from '../src/lib/glb.js';
import { indexEntry, glbsFromIndex, frontSegments, INDEX_VERSION } from '../src/lib/pandenIndex.js';
import { parsePlacements, shellPlanes, fitShells, modelProfile, materialHex } from '../src/lib/panden.js';
import { modelSegments } from '../src/signObstacles.js';
import { pandBounds, lodRadius, streamPlan, preloadSet, shouldFlush, pandDistance, LOD_BASE, LOD_MAX, HYSTERESE } from '../src/lib/pandenStream.js';

await MeshoptEncoder.ready;
const ROOT = path.resolve(import.meta.dirname, '..');

function model() {
  const k = createKit();
  k.node('gevel').box(0, 4, 0, 8, 8, 0.3, 'a0522d');
  k.box(0, 5, 0.6, 2, 1, 0.6, '888888'); // uitsteeksel (erker) op bordhoogte
  k.mat('glas').box(-2, 2, 0.32, 1.4, 1.6, 0.02, '223344');
  k.mat('dak').box(0, 8.5, -2, 8, 1, 4, '804020');
  k.node('zij').mat('baksteen').box(0, 3, -3, 0.3, 6, 6, 'a0522d');
  return k.build();
}

const sameTriangles = (P, Q) => { // driehoek voor driehoek, tot op een rotatie van de hoekpunten (meshopt-indexcodec)
  let max = 0;
  for (let t = 0; t < P.indices.length; t += 3) {
    let best = Infinity;
    for (let r = 0; r < 3; r++) {
      let e = 0;
      for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) e = Math.max(e, Math.abs(P.positions[P.indices[t + v] * 3 + k] - Q.positions[Q.indices[t + (v + r) % 3] * 3 + k]));
      best = Math.min(best, e);
    }
    max = Math.max(max, best);
  }
  return max;
};

describe('GLB-compressie (meshopt + quantize)', () => {
  it('gecomprimeerd teruglezen: zelfde knopen, materialen, driehoeken (±1 mm), kleuren en normalen', () => {
    const m = model();
    const raw = writeGlb(m), packed = writeGlb(m, { encoder: MeshoptEncoder });
    expect(glbCompressed(raw)).toBe(false);
    expect(glbCompressed(packed)).toBe(true);
    const a = readGlb(raw), b = readGlb(packed);
    expect(b.nodes.map((n) => n.name)).toEqual(a.nodes.map((n) => n.name));
    expect(b.materials.map((x) => x.name)).toEqual(Object.keys(MATERIALS));
    for (let i = 0; i < a.nodes.length; i++) for (let j = 0; j < a.nodes[i].prims.length; j++) {
      const P = a.nodes[i].prims[j], Q = b.nodes[i].prims[j];
      expect(Q.material).toBe(P.material);
      expect(Q.positions).toBeInstanceOf(Float32Array);
      expect(Q.indices.length).toBe(P.indices.length);
      expect(sameTriangles(P, Q)).toBeLessThan(0.001);
      const colorsOf = (X) => [...X.indices].map((v) => X.colors[v * 3]).sort().join();
      expect(colorsOf(Q)).toBe(colorsOf(P));
      for (let v = 0; v < Q.normals.length; v += 3) expect(Math.hypot(Q.normals[v], Q.normals[v + 1], Q.normals[v + 2])).toBeCloseTo(1, 1);
    }
    expect(b.json.extensionsRequired).toEqual(['EXT_meshopt_compression', 'KHR_mesh_quantization']);
  });

  it('echte GLB\'s in public/models: allemaal gecomprimeerd (scripts/panden-compress.mjs) en leesbaar', () => {
    const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/placements.json'), 'utf8'));
    const raw = [];
    for (const name of new Set(doc.panden.map((p) => p.glb))) {
      const f = path.join(ROOT, 'public/models', name);
      if (!fs.existsSync(f)) continue;
      const buf = fs.readFileSync(f);
      if (!glbCompressed(buf)) raw.push(name);
      expect(readGlb(buf).nodes.length).toBeGreaterThan(0);
    }
    expect(raw, 'ongecomprimeerd: draai node scripts/panden-compress.mjs').toEqual([]);
  });
});

describe('index zonder GLB', () => {
  const m = model();
  const glb = readGlb(writeGlb(m, { encoder: MeshoptEncoder }));
  const index = { v: INDEX_VERSION, glbs: { 'x.glb': indexEntry(glb, 123) } };
  const proxy = glbsFromIndex(JSON.parse(JSON.stringify(index))).get('x.glb');

  it('profiel en dakkleur uit de index = uit het model', () => {
    for (const node of glb.nodes) {
      const a = modelProfile(node), b = modelProfile(proxy.nodes.find((n) => n.name === node.name));
      for (const k of ['voor', 'diepte', 'achter', 'helling']) expect(b[k]).toBeCloseTo(a[k], 3);
    }
    expect(materialHex(proxy, ['gevel'])).toBe(materialHex(glb, ['gevel']));
    expect(materialHex(proxy, ['zij'])).toBe(null);
  });

  it('schilvlakken met index = met model', () => {
    const placements = [{ naam: 'x', glb: 'x.glb', bag: ['1'], delen: [{ knoop: 'gevel', bag: '1', anker: [5, 0], richting: 0, breedte: 8 }] }];
    const a = shellPlanes(placements, new Map([['x.glb', glb]])).get('1'), b = shellPlanes(placements, new Map([['x.glb', proxy]])).get('1');
    expect(b.length).toBe(a.length);
    for (let i = 0; i < a.length; i++) { expect(b[i].hoogte).toBeCloseTo(a[i].hoogte, 3); expect(b[i].helling).toBeCloseTo(a[i].helling, 3); }
  });

  it('voorkant op bordhoogte: het uitsteeksel komt eruit als muurstuk vóór de gevel, compact', () => {
    const seg = frontSegments(glb.nodes[0]);
    expect(seg.length).toBeGreaterThan(0);
    expect(seg.length).toBeLessThan(20);
    const erker = seg.find((s) => s[1] >= 85); // z = 0,6 + 0,3 = 0,9 m
    expect(erker).toBeTruthy();
    expect(erker[0]).toBeGreaterThanOrEqual(-110); expect(erker[2]).toBeLessThanOrEqual(110);
    // modelSegments leest de index: een muurstuk binnen de gevelbreedte, ~0,9 m voor de gevel (richting 0 = noord, -z)
    const placements = [{ naam: 'x', glb: 'x.glb', bag: ['1'], delen: [{ knoop: 'gevel', bag: '1', anker: [5, 0], richting: 0, breedte: 8 }] }];
    const w = modelSegments(placements, new Map([['x.glb', proxy]]));
    expect(w.some((s) => Math.abs(s.az + 0.9) < 0.05 && Math.min(s.ax, s.bx) > 3.8 && Math.max(s.ax, s.bx) < 6.2 && s.y0 <= 4.6 && s.y1 >= 5.4)).toBe(true);
    expect(w.every((s) => s.y0 >= 2.5 - 1e-6 && s.y1 <= 7 + 1e-6)).toBe(true);
  });

  it('echte panden: fitShells met de index verlaagt dezelfde schil als met de GLB\'s', async () => {
    const { buildPandenIndex } = await import('../scripts/lib/pandenIndexPlugin.mjs');
    const dir = path.join(ROOT, 'public/models');
    const idx = buildPandenIndex(dir);
    const placements = parsePlacements(JSON.parse(fs.readFileSync(path.join(dir, 'placements.json'), 'utf8')));
    expect(Object.keys(idx.glbs).length).toBe(new Set(placements.map((p) => p.glb)).size);
    const real = new Map(placements.map((p) => [p.glb, readGlb(fs.readFileSync(path.join(dir, p.glb)))]));
    const a = shellPlanes(placements, real), b = shellPlanes(placements, glbsFromIndex(idx));
    expect([...b.keys()].sort()).toEqual([...a.keys()].sort());
    for (const [id, va] of a) va.forEach((v, i) => { expect(b.get(id)[i].hoogte).toBeCloseTo(v.hoogte, 3); expect(b.get(id)[i].helling).toBeCloseTo(v.helling, 3); });
    // fitShells: zelfde dakkleuren
    const city = () => ({ buildings: placements.flatMap((p) => p.bag).map((id) => ({ id, pand3d: 'x', source: 'bag' })) });
    const ca = city(), cb = city();
    fitShells(ca, null, placements, real); fitShells(cb, null, placements, glbsFromIndex(idx));
    expect(cb.buildings.map((x) => x.roofColour)).toEqual(ca.buildings.map((x) => x.roofColour));
  });
});

describe('streamen per afstand + LOD', () => {
  const item = (id, x, z, top = 15, r = 6) => ({ id, x, z, r, top, lodR: lodRadius(top) });

  it('LOD-straal groeit met de hoogte, begrensd', () => {
    expect(lodRadius(12)).toBe(LOD_BASE);
    expect(lodRadius(97)).toBeGreaterThan(1200); // Martinitoren
    expect(lodRadius(500)).toBe(LOD_MAX);
  });

  it('omhullende uit de index: midden en straal rond de gevel(s)', () => {
    const p = { delen: [{ knoop: 'a', anker: [100, 50], richting: 0, breedte: 10 }] };
    const glb = { nodes: [{ name: 'a', box: [-5, -1, -6, 5, 22, 0.5] }] };
    const b = pandBounds(p, glb);
    expect(b.top).toBe(22);
    expect(Math.hypot(b.x - 100, b.z - 52.75)).toBeLessThan(0.01); // z-as van het model wijst naar het noorden (-z)
    expect(b.r).toBeCloseTo(Math.hypot(5, 3.25), 3);
    expect(pandBounds({ delen: [{ knoop: 'weg', anker: [0, 0], richting: 90, breedte: 8 }] }, null).top).toBe(20);
  });

  it('plan: dichtbij eerst laden, ver weg niet, geladen pas voorbij de hysterese weg', () => {
    const items = [item(0, 0, 0), item(1, 250, 0), item(2, 100, 0), item(3, 900, 0), item(4, 800, 0, 97)];
    const st = new Map();
    let p = streamPlan(items, { x: 0, z: 0 }, (id) => st.get(id) ?? 'none');
    expect(p.load).toEqual([0, 2, 4, 1]); // toren op 800 m (straal ~1,4 km) vóór de gevel op 244 m
    expect(p.drop).toEqual([]);
    for (const id of p.load) st.set(id, 'loaded');
    p = streamPlan(items, { x: -100, z: 0 }, (id) => st.get(id) ?? 'none'); // 344 m van pand 1: binnen 300 × 1,3
    expect(p.drop).toEqual([]);
    p = streamPlan(items, { x: -200, z: 0 }, (id) => st.get(id) ?? 'none');
    expect(p.drop).toEqual([1]);
    expect(LOD_BASE * HYSTERESE).toBeLessThan(450);
  });

  it('preload: alleen binnen 200 m (of de eigen straal) van de spawn', () => {
    const items = [item(0, 0, 0), item(1, 150, 0), item(2, 260, 0), { ...item(3, 60, 0), lodR: 40 }];
    expect(preloadSet(items, 0, 0)).toEqual([0, 1]);
  });

  it('toevoegen bundelen: dichtbij meteen, ver weg na een wachttijd', () => {
    const far = { item: item(0, 400, 0), at: 10 }, near = { item: item(1, 50, 0), at: 10 };
    expect(shouldFlush([], { x: 0, z: 0 }, 11)).toBe(false);
    expect(shouldFlush([far], { x: 0, z: 0 }, 10.5)).toBe(false);
    expect(shouldFlush([far], { x: 0, z: 0 }, 11.6)).toBe(true);
    expect(shouldFlush([far, near], { x: 0, z: 0 }, 10.1)).toBe(true);
    expect(pandDistance(item(0, 10, 0), 0, 0)).toBe(4);
  });
});

describe('createPandenStream (three, zonder netwerk)', () => {
  it('preload zonder panden in de buurt is meteen klaar; eager laadt alles in 3 BatchedMeshes', async () => {
    const { createPandenStream } = await import('../src/panden.js');
    const leeg = createPandenStream({ placements: [], glbs: new Map(), base: './', eager: false });
    await leeg.preload(0, 0);
    const glb = readGlb(writeGlb(model(), { encoder: MeshoptEncoder }));
    const placements = [{ naam: 'x', glb: 'x.glb', bag: ['1'], delen: [{ knoop: 'gevel', bag: '1', anker: [5, 0], richting: 0, breedte: 8, y: 0 }] }];
    const s = createPandenStream({ placements, glbs: new Map([['x.glb', glb]]), base: './', eager: true });
    await s.preload(5000, 5000); // eager: ook ver weg alles
    expect(s.stats.geladen).toBe(1);
    expect(s.group.children.map((c) => c.name).sort()).toEqual(['panden-glas', 'panden-neon', 'panden-steen']);
    expect(s.group.children.every((c) => c.isBatchedMesh)).toBe(true);
    expect(s.stats.tris).toBeGreaterThan(0);
  });
});
