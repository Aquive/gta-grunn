import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildMuseum, mergeSouth, museumSolids } from '../src/landmarks-south.js';
import { bboxOf, pointInPolygon } from '../src/lib/polygon.js';
import { createSurfaceIndex } from '../src/lib/surface.js';
import { unpackCity } from '../src/lib/cityPack.js';

const city = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
const ring = city.buildings.find((b) => b.landmark === 'museum').footprint;
const group = buildMuseum(city);
group.updateMatrixWorld(true);

/** Per onderdeel (userData.part): de meshes met hun wereld-bbox. */
const parts = new Map();
group.traverse((o) => {
  if (!o.isMesh || !o.userData.part) return;
  if (!parts.has(o.userData.part)) parts.set(o.userData.part, []);
  parts.get(o.userData.part).push({ mesh: o, box: new THREE.Box3().setFromObject(o) });
});
const union = (list) => list.reduce((b, p) => b.union(p.box), new THREE.Box3());
const centre = (b) => b.getCenter(new THREE.Vector3());
const fp = bboxOf(ring);

describe('Groninger Museum', () => {
  it('heeft alle herkenbare onderdelen', () => {
    for (const name of ['baksteen', 'starck', 'gang', 'trap', 'luchtbrug', 'roze', 'toren', 'entree', 'schakel', 'oost', 'coop']) {
      expect(parts.has(name), name).toBe(true);
    }
  });

  it('volgorde west → oost: baksteen/Starck, passage, toren, schakel, Coop Himmelb(l)au', () => {
    const x = (n) => centre(union(parts.get(n))).x;
    expect(x('starck')).toBeLessThan(x('luchtbrug'));
    expect(x('luchtbrug')).toBeLessThan(x('toren'));
    expect(x('toren')).toBeLessThan(x('schakel'));
    expect(x('schakel')).toBeLessThan(x('coop'));
  });

  it('de gouden toren is het hoogste deel (~30 m) en geel', () => {
    const tops = [...parts].map(([n, l]) => [n, union(l).max.y]);
    const [highest, y] = tops.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(highest).toBe('toren');
    expect(y).toBeGreaterThan(28);
    const c = parts.get('toren')[0].mesh.material.color;
    expect(c.r).toBeGreaterThan(0.8);
    expect(c.b).toBeLessThan(0.3);
    expect(parts.get('toren')[0].mesh.material.userData.glow).toBe(1); // 's nachts aangelicht
  });

  it('Starck: zilveren cilinder op de bakstenen onderbouw', () => {
    const brick = union(parts.get('baksteen')), starck = union(parts.get('starck'));
    expect(starck.max.y).toBeGreaterThan(brick.max.y + 5);
    expect(Math.abs(centre(starck).x - centre(brick).x)).toBeLessThan(2);
  });

  it('alle onderdelen liggen in de footprint of erboven op het water', () => {
    for (const [name, list] of parts) {
      for (const { box } of list) {
        expect(box.min.x, name).toBeGreaterThan(fp.minX - 8);
        expect(box.max.x, name).toBeLessThan(fp.maxX + 8);
        expect(box.min.z, name).toBeGreaterThan(fp.minZ - 8);
        expect(box.max.z, name).toBeLessThan(fp.maxZ + 8);
      }
      const c = centre(union(list));
      if (name !== 'trap') expect(pointInPolygon([c.x, c.z], ring), name).toBe(true);
    }
  });

  it('laat de doorgang van de fiets-/voetbrug op straatniveau vrij', () => {
    const paths = city.roads.filter((r) => /Museumeiland|Werkmanbrug/.test(r.name ?? '')).map((r) => r.points);
    const samples = [];
    for (const pts of paths) {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
        for (let k = 0; k <= n; k++) {
          const p = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
          if (p[0] > fp.minX && p[0] < fp.maxX && p[1] > fp.minZ - 2 && p[1] < fp.maxZ + 2) samples.push(p);
        }
      }
    }
    expect(samples.length).toBeGreaterThan(50); // het pad loopt echt door het museum
    const half = 1 + 0.2; // halve padbreedte + marge
    for (const [name, list] of parts) {
      for (const { box } of list) {
        if (box.min.y > 4.5) continue; // erboven (luchtbrug) mag
        for (const [x, z] of samples) {
          const inside = x > box.min.x - half && x < box.max.x + half && z > box.min.z - half && z < box.max.z + half;
          expect(inside, `${name} blokkeert het pad bij ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(false);
        }
      }
    }
  });

  it('de luchtbrug overspant het pad', () => {
    const b = union(parts.get('luchtbrug'));
    const path = city.roads.find((r) => r.name === 'Museumeiland' && r.points.some(([, z]) => z > 800)).points;
    const x = path[0][0];
    expect(b.min.x).toBeLessThan(x - 2);
    expect(b.max.x).toBeGreaterThan(x + 2);
    expect(b.min.y).toBeGreaterThan(4.5);
  });

  it('museum samengevoegd tot 3 meshes (effen, metaal, verlicht), verlichte mesh met windowGate', () => {
    const merged = mergeSouth(buildMuseum(city)); // station (skin, canvas) zit er in het spel als 4e mesh bij
    const meshes = merged.children.filter((o) => o.isMesh);
    expect(meshes.length).toBe(3);
    const glow = meshes.find((m) => m.material.customProgramCacheKey?.() === 'museum-glow');
    expect(glow).toBeTruthy();
    const kinds = new Set();
    const uv = glow.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) kinds.add(uv.getX(i));
    expect([...kinds].sort()).toEqual([1, 2]);
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <emissivemap_fragment>' };
    glow.material.onBeforeCompile(sh);
    expect(sh.fragmentShader).toContain('windowGate(');
    expect(sh.uniforms.uHour).toBeTruthy();
  });
});

describe('Groninger Museum: botsing', () => {
  const solids = museumSolids(city);
  const inSolid = (x, z) => solids.some((r) => pointInPolygon([x, z], r));
  it('heeft botsingsringen voor de gronddelen (gesloten)', () => {
    expect(solids.length).toBeGreaterThan(8);
    for (const r of solids) expect(r[0]).toEqual(r.at(-1));
  });
  it('de gouden toren en de baksteenvleugel zijn massief, de passage is vrij', () => {
    const toren = centre(union(parts.get('toren').filter((p) => p.box.min.y < 0.1)));
    expect(inSolid(toren.x, toren.z)).toBe(true);
    const brick = centre(union(parts.get('baksteen')));
    expect(inSolid(brick.x, brick.z)).toBe(true);
    // lokale passage u -19,6 … -12,4 (tussen westvleugel en entree) op v = 0: midden vrij
    const lu = centre(union(parts.get('luchtbrug')));
    expect(inSolid(lu.x, lu.z)).toBe(false);
  });
});

describe('Groninger Museum: vloer', () => {
  it('geen punt in de footprint dat vrij én in het water ligt zonder dek eronder (surfaceY > 0)', () => {
    const solids = museumSolids(city);
    const bb = bboxOf(ring), sy = createSurfaceIndex(city);
    const wet = (x, z) => city.water.some((w) => w.polygon && pointInPolygon([x, z], w.polygon));
    const bad = [];
    for (let x = bb.minX; x <= bb.maxX; x += 1) for (let z = bb.minZ; z <= bb.maxZ; z += 1) {
      if (!pointInPolygon([x, z], ring) || solids.some((r) => pointInPolygon([x, z], r))) continue;
      if (wet(x, z) && sy(x, z) <= 0.001) bad.push([x, z]);
    }
    expect(bad).toEqual([]);
  });
});
