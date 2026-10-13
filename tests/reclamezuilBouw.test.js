import { describe, it, expect } from 'vitest';
import { buildReclamezuilen, zuilFrameGeometry, zuilPosterQuads } from '../src/reclamezuil.js';
import { ZUIL_SITES, ZUIL_FACES, ZUIL_HEIGHT, zuilFaces } from '../src/lib/reclamezuil.js';

describe('reclamezuil bouw', () => {
  const z = buildReclamezuilen({ groundAt: () => 1.5 });
  it('twee meshes (constructie instanced + posters samengevoegd) = 2 draw calls', () => {
    expect(z.group.children.map((c) => c.name)).toEqual(['reclamezuil-frame', 'reclamezuil-posters']);
    const [frame, posters] = z.group.children;
    expect(frame.isInstancedMesh).toBe(true);
    expect(frame.count).toBe(ZUIL_SITES.length);
    expect(frame.userData.lifted).toBe(true);
    expect(posters.geometry.userData.lifted).toBe(true);
    expect(posters.geometry.attributes.position.count).toBe(ZUIL_SITES.length * ZUIL_FACES * 4);
  });
  it('hoogte via groundAt, ~3 m hoog en ~1,2 m breed', () => {
    const e = z.group.children[0].instanceMatrix.array;
    expect(e[13]).toBeCloseTo(1.5); // y-translatie van instance 0
    const g = zuilFrameGeometry(); g.computeBoundingBox();
    expect(g.boundingBox.max.y).toBeGreaterThanOrEqual(ZUIL_HEIGHT);
    expect(g.boundingBox.max.y).toBeLessThan(3.2);
    const w = g.boundingBox.max.x - g.boundingBox.min.x;
    expect(w).toBeGreaterThan(1.0);
    expect(w).toBeLessThan(1.6);
  });
  it('posters liggen vlak voor hun zijde (normaal wijst naar buiten)', () => {
    const faces = zuilFaces();
    for (const q of zuilPosterQuads()) {
      const n = q.geo.attributes.normal;
      expect(n.getX(0)).toBeCloseTo(faces[q.face].normal[0]);
      expect(n.getZ(0)).toBeCloseTo(faces[q.face].normal[1]);
    }
  });
  it('surfaces zuil:<n>:<face> staan in de registry met positie', () => {
    expect(z.surfaces.size).toBe(ZUIL_SITES.length * ZUIL_FACES);
    expect(z.surfaces.get('zuil:0:0').position[1]).toBeGreaterThan(1.5);
    expect(z.surfaces.near(ZUIL_SITES[3].x, ZUIL_SITES[3].z, 2).length).toBe(3);
  });
});
