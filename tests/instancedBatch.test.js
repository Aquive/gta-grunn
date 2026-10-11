import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { InstancedBatch, createBatchedMesh } from '../src/instancedBatch.js';

const mat = (x) => new THREE.Matrix4().makeTranslation(x, 0, 0);
const box = () => new THREE.BoxGeometry(1, 1, 1);
const xOf = (G, slot) => G.mesh.instanceMatrix.array[slot * 16 + 12];

describe('InstancedBatch', () => {
  it('houdt per geometrie één InstancedMesh met alleen zichtbare instances', () => {
    const b = new InstancedBatch(4, new THREE.MeshStandardMaterial());
    const a = b.addGeometry(box()), c = b.addGeometry(box());
    const ids = [0, 1, 2].map((i) => { const id = b.addInstance(i === 2 ? c : a); b.setMatrixAt(id, mat(i + 1)); return id; });
    expect(b.children.length).toBe(2);
    expect(b.drawCalls).toBe(2);
    expect(b.children[0].count).toBe(2);
    b.setVisibleAt(ids[0], false);
    expect(b.children[0].count).toBe(1);
    expect(xOf(b._geos[a], 0)).toBe(2); // laatste is naar het gat gezet
    b.setVisibleAt(ids[0], true);
    expect(b.children[0].count).toBe(2);
    expect(xOf(b._geos[a], 1)).toBe(1);
  });

  it('verplaatst een instance bij setGeometryIdAt en bewaart matrix en kleur', () => {
    const b = new InstancedBatch(2, new THREE.MeshStandardMaterial());
    const a = b.addGeometry(box()), c = b.addGeometry(box());
    const id = b.addInstance(a);
    b.setMatrixAt(id, mat(7)); b.setColorAt(id, new THREE.Color('#ff0000'));
    b.setGeometryIdAt(id, c);
    expect(b._geos[a].mesh.count).toBe(0);
    expect(b._geos[c].mesh.count).toBe(1);
    expect(xOf(b._geos[c], 0)).toBe(7);
    expect(b._geos[c].mesh.instanceColor.array[0]).toBeCloseTo(1);
    expect(b._geos[c].mesh.instanceColor.array[1]).toBeCloseTo(0);
  });

  it('groeit voorbij de startcapaciteit en hergebruikt verwijderde ids', () => {
    const b = new InstancedBatch(2, new THREE.MeshStandardMaterial());
    const a = b.addGeometry(box());
    const ids = [];
    for (let i = 0; i < 40; i++) { const id = b.addInstance(a); b.setMatrixAt(id, mat(i)); ids.push(id); }
    expect(b._geos[a].mesh.count).toBe(40);
    for (let i = 0; i < 40; i++) expect(b.getMatrixAt(ids[i]).elements[12]).toBe(i);
    b.deleteInstance(ids[3]);
    expect(b._geos[a].mesh.count).toBe(39);
    expect(b.addInstance(a)).toBe(ids[3]);
  });

  it('zet castShadow en customDepthMaterial door op de kind-meshes', () => {
    const b = new InstancedBatch(2, new THREE.MeshStandardMaterial());
    const a = b.addGeometry(box());
    b.castShadow = true; const dm = new THREE.MeshDepthMaterial(); b.customDepthMaterial = dm;
    b.addInstance(a);
    expect(b.children[0].castShadow).toBe(true);
    expect(b.children[0].customDepthMaterial).toBe(dm);
    b.receiveShadow = true;
    expect(b.children[0].receiveShadow).toBe(true);
    expect(b.children[0].userData.noLift).toBe(true);
  });

  it('createBatchedMesh geeft zonder DOM de standaard BatchedMesh', () => {
    expect(createBatchedMesh(1, 10, 10, new THREE.MeshBasicMaterial()).isBatchedMesh).toBe(true);
  });
});
