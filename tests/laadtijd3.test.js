// Laadtijd ronde 3: optimalisaties die de uitkomst niet mogen veranderen.
//  - skinnedBox (character.js) = SkinnedMesh.computeBoundingBox, getal voor getal;
//  - rijstroken uit de worker (lib/roadLanes.js): inpakken/uitpakken verliesloos, buildRoadGraph met `lanes` = zonder.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { skinnedBox } from '../src/character.js';
import { packLanes, unpackLanes, roadsFingerprint, roadLanesInput, roadLanesWorkerEnabled } from '../src/lib/roadLanes.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { batchByCell } from '../src/cellCull.js';
import { partitionTriangles, compactTriangles } from '../src/lib/cellGrid.js';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function skinnedFixture(seed, normalizedWeights = false) {
  const r = rng(seed), n = 600, nb = 7;
  const pos = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = normalizedWeights ? new Uint8Array(n * 4) : new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (r() - 0.5) * 0.6; pos[i * 3 + 1] = r() * 1.8; pos[i * 3 + 2] = (r() - 0.5) * 0.4;
    const w = [r(), r() * 0.5, r() < 0.5 ? 0 : r() * 0.3, 0]; const s = w[0] + w[1] + w[2];
    for (let c = 0; c < 4; c++) { si[i * 4 + c] = Math.floor(r() * nb); sw[i * 4 + c] = normalizedWeights ? Math.round((w[c] / s) * 255) : w[c] / s; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, normalizedWeights));
  const bones = [];
  for (let j = 0; j < nb; j++) {
    const b = new THREE.Bone(); b.position.set(r() - 0.5, r() * 0.4, r() - 0.5);
    if (j) bones[Math.floor(r() * j)].add(b);
    bones.push(b);
  }
  const mesh = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial());
  mesh.add(bones[0]);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.position.set(1, 2, 3); mesh.rotation.y = 0.7; mesh.scale.setScalar(0.54);
  mesh.updateMatrixWorld(true);
  return { mesh, bones, r };
}

describe('skinnedBox = SkinnedMesh.computeBoundingBox', () => {
  for (const normalized of [false, true]) {
    it(`identiek over willekeurige houdingen (gewichten ${normalized ? 'genormaliseerd uint8' : 'float'})`, () => {
      const { mesh, bones, r } = skinnedFixture(11 + (normalized ? 1 : 0), normalized);
      for (let pose = 0; pose < 20; pose++) {
        for (const b of bones) { b.rotation.set((r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2); b.scale.setScalar(0.8 + r() * 0.4); }
        mesh.updateMatrixWorld(true);
        mesh.computeBoundingBox();
        const ref = mesh.boundingBox.clone();
        mesh.boundingBox = null;
        skinnedBox(mesh);
        expect(mesh.boundingBox.min.toArray()).toEqual(ref.min.toArray());
        expect(mesh.boundingBox.max.toArray()).toEqual(ref.max.toArray());
      }
    });
  }
});

describe('rijstroken-worker: lib/roadLanes.js', () => {
  it('packLanes/unpackLanes is verliesloos (null blijft null, lege lijst blijft leeg)', () => {
    const offs = [[1.5, -0.25, 3 / 7], null, [], [Math.PI], null];
    const packed = packLanes(offs);
    expect(packed.len).toBeInstanceOf(Int32Array);
    expect(unpackLanes(packed)).toEqual(offs);
  });

  it('vingerafdruk verandert als een weg verschuift of smaller wordt', () => {
    const roads = [{ points: [[0, 0], [10, 0]], width: 6 }, { points: [[10, 0], [10, 20]], width: 4, oneway: true }];
    const fp = roadsFingerprint(roads);
    expect(roadsFingerprint(structuredClone(roads))).toBe(fp);
    const moved = structuredClone(roads); moved[1].points[1][1] = 20.5;
    expect(roadsFingerprint(moved)).not.toBe(fp);
    const narrow = structuredClone(roads); narrow[0].width = 5;
    expect(roadsFingerprint(narrow)).not.toBe(fp);
  });

  it('invoer is kloonbaar en bevat alleen wat de grondindex leest', () => {
    const city = { roads: [{ points: [[0, 0], [1, 0]] }], ground: [{ layer: 'ROAD', rings: [[[0, 0], [1, 0], [1, 1]]], extra: () => 1 }], railways: [{ kind: 'rail', points: [] }], groundCover: { at: () => 0 } };
    const inp = roadLanesInput(city);
    expect(() => structuredClone(inp)).not.toThrow();
    expect(inp.ground[0]).toEqual({ layer: 'ROAD', rings: city.ground[0].rings });
    expect(inp.railways).toEqual([{ kind: 'rail' }]);
  });

  it('buildRoadGraph met vooraf berekende lanes = zonder', () => {
    // rijbaan: strook |z| < 3 langs x, plus een smalle stoep-eilandstrook; wegen met en zonder tegenrichting
    const roadAt = (x, z) => Math.abs(z) < 3 + (x > 40 ? 1.5 : 0) && !(x > 20 && x < 24 && z > 0.5 && z < 1.2);
    const roads = [
      { group: 'road', points: [[0, 0], [30, 0], [60, 0.5]], width: 7 },
      { group: 'road', points: [[60, 0.5], [90, 0]], width: 5, oneway: true, contra: 'psv' },
      { group: 'road', points: [[30, 0], [30, 30]], width: 5, oneway: true, bikeContra: true },
      { group: 'cycleway', points: [[0, 5], [30, 5]], width: 2 },
    ];
    const ref = buildRoadGraph(roads, { roadAt });
    const lanes = unpackLanes(packLanes(ref.edges.map((e) => e.off)));
    const pre = buildRoadGraph(roads, { roadAt, lanes });
    expect(pre.edges.length).toBe(ref.edges.length);
    expect(JSON.stringify(pre.edges)).toBe(JSON.stringify(ref.edges));
    expect(ref.edges.some((e) => Array.isArray(e.off))).toBe(true);
  });

  it('?roadworker=0 zet de worker uit', () => {
    expect(roadLanesWorkerEnabled('')).toBe(true);
    expect(roadLanesWorkerEnabled('?roadworker=0')).toBe(false);
  });
});

describe('batchByCell: blokkopie = oude kopie per hoekpunt', () => {
  // oude implementatie (vóór ronde 3) als referentie: per hoekpunt, per component
  function oldParts(geo, cell) {
    const attrs = Object.entries(geo.attributes), pos = geo.attributes.position.array, index = geo.index?.array ?? null;
    const remap = index ? new Int32Array(geo.attributes.position.count).fill(-1) : null, out = [];
    for (const tris of partitionTriangles(pos, index, cell).values()) {
      let verts, idx = null;
      if (index) { const c = compactTriangles(index, tris, remap); verts = c.verts; idx = c.index; }
      else { verts = new Uint32Array(tris.length * 3); for (let i = 0; i < tris.length; i++) for (let k = 0; k < 3; k++) verts[i * 3 + k] = tris[i] * 3 + k; }
      const a = {};
      for (const [name, at] of attrs) { const s = at.itemSize, src = at.array, dst = new src.constructor(verts.length * s); for (let i = 0; i < verts.length; i++) for (let k = 0; k < s; k++) dst[i * s + k] = src[verts[i] * s + k]; a[name] = Array.from(dst); }
      out.push({ a, idx: idx && Array.from(idx) });
    }
    return out;
  }
  for (const indexed of [false, true]) {
    it(indexed ? 'geïndexeerd' : 'niet-geïndexeerd', () => {
      const parts = [];
      const r = rng(indexed ? 5 : 3);
      for (let i = 0; i < 60; i++) {
        const g = new THREE.BoxGeometry(1 + r(), 1, 1).translate(r() * 900, 0, r() * 900);
        g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 4).map(() => Math.floor(r() * 255)), 4, true));
        g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).map(() => r()), 1));
        g.clearGroups();
        parts.push(indexed ? g : g.toNonIndexed());
      }
      const merged = BufferGeometryUtils.mergeGeometries(parts, false);
      const ref = oldParts(merged.clone(), 160);
      const mesh = new THREE.Mesh(merged, new THREE.MeshBasicMaterial());
      new THREE.Group().add(mesh);
      const bm = batchByCell(mesh, { cell: 160 });
      expect(bm).not.toBeNull();
      const bg = bm.geometry;
      let vo = 0, io = 0;
      ref.forEach((p) => {
        const nv = p.a.position.length / 3;
        for (const name of Object.keys(p.a)) {
          const at = bg.attributes[name], s = at.itemSize;
          expect(Array.from(at.array.subarray(vo * s, (vo + nv) * s))).toEqual(p.a[name]);
        }
        if (p.idx) { expect(Array.from(bg.index.array.subarray(io, io + p.idx.length)).map((v) => v - vo)).toEqual(p.idx); io += p.idx.length; } // BatchedMesh telt vertexStart op
        vo += nv;
      });
    });
  }
});
