import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { abriPosterQuads, createPosterAtlas } from '../src/abri.js';

describe('abri-posters als reclame-surfaces', () => {
  it('registreert per abri voor/achter/info met positie in de wereld', () => {
    const atlas = createPosterAtlas();
    const geos = [], quads = [];
    let vtx = 0;
    [[0, 0], [200, -50]].forEach(([x, z], i) => {
      const m = new THREE.Matrix4().makeTranslation(x, 1, z);
      for (const q of abriPosterQuads()) {
        q.geo.applyMatrix4(m);
        quads.push({ abri: i, slot: q.slot, start: vtx, uv0: Array.from(q.geo.attributes.uv.array) });
        vtx += q.geo.attributes.position.count; geos.push(q.geo);
      }
    });
    atlas.setTargets({ ids: ['Halte A@0,0', 'Halte A@0,0'], geo: mergeGeometries(geos), quads });
    const list = atlas.surfaces.list();
    expect(list.length).toBe(6);
    expect(list.map((s) => s.id)).toContain('abri:Halte A@0,0:front');
    expect(list.map((s) => s.id)).toContain('abri:Halte A@0,0:front#1'); // dubbele stopId blijft uniek
    const f = atlas.surfaces.get('abri:Halte A@0,0:front');
    expect(f).toMatchObject({ format: 'poster_abri', fit: 'cover', lit: true });
    expect(atlas.surfaces.near(200, -50, 5).length).toBe(3);
  });
});
