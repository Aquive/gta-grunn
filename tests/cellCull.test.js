import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { batchByCell, cullInstancesByCell } from '../src/cellCull.js';

function frustumAround(x, z, half = 50) {
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 500);
  cam.position.set(x, 200, z); cam.lookAt(x, 0, z); cam.updateMatrixWorld();
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
}

describe('cullInstancesByCell', () => {
  const make = () => {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 4);
    const xs = [0, 1000, 5, 2000];
    xs.forEach((x, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)));
    mesh.setColorAt(0, new THREE.Color(1, 0, 0));
    for (let i = 1; i < 4; i++) mesh.setColorAt(i, new THREE.Color(0, 0, 1));
    return mesh;
  };
  it('tekent alleen instances in cellen binnen een frustum, met de goede kleur', () => {
    const mesh = make();
    const ctl = cullInstancesByCell(mesh, { cell: 100 });
    ctl.update([frustumAround(0, 0)]);
    expect(mesh.count).toBe(2);
    const xs = [0, 1].map((k) => mesh.instanceMatrix.array[k * 16 + 12]).sort((a, b) => a - b);
    expect(xs).toEqual([0, 5]);
    const reds = [0, 1].map((k) => mesh.instanceColor.array[k * 3]);
    expect(reds.sort()).toEqual([0, 1]);
    ctl.update([frustumAround(0, 0), frustumAround(2000, 0)]);
    expect(mesh.count).toBe(3);
  });
  it('setMatrixAt/getMatrixAt houden de oorspronkelijke nummers', () => {
    const mesh = make();
    const ctl = cullInstancesByCell(mesh, { cell: 100 });
    mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(1000, 7, 0));
    const m = mesh.getMatrixAt(1, new THREE.Matrix4());
    expect(m.elements[13]).toBe(7);
    ctl.update([frustumAround(1000, 0)]);
    expect(mesh.count).toBe(1);
    expect(mesh.instanceMatrix.array[13]).toBe(7);
  });
});

describe('cullInstancesByCell met LOD-paar', () => {
  it('verdeelt instances op afstand over de nabije en verre mesh, met lift-filter en kleur', () => {
    const near = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 4);
    const far = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), near.material, 4);
    far.count = 0;
    near.userData.matrixFilters = [(m) => { m.elements[13] += 2; return m; }];
    near.userData.lodFar = { mesh: far, dist: 70 };
    [0, 30, 100, 160].forEach((x, i) => { near.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)); near.setColorAt(i, new THREE.Color(i === 2 ? 0.5 : 1, 1, 1)); });
    const ctl = cullInstancesByCell(near, { cell: 100 });
    near.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, 0)); // nu mét filter
    near.setMatrixAt(2, new THREE.Matrix4().makeTranslation(100, 0, 0));
    const cam = new THREE.Vector3(0, 0, 0);
    ctl.update([frustumAround(80, 0, 400)], cam);
    expect(near.count).toBe(2);
    expect(far.count).toBe(2);
    const xs = (m) => [...Array(m.count).keys()].map((k) => m.instanceMatrix.array[k * 16 + 12]).sort((a, b) => a - b);
    expect(xs(near)).toEqual([0, 30]);
    expect(xs(far)).toEqual([100, 160]);
    expect(far.instanceMatrix.array[13]).toBe(2); // eerste verre = x 100 // lift blijft bij de verre variant
    expect(far.instanceColor).toBeTruthy();
    ctl.update([frustumAround(80, 0, 400)], new THREE.Vector3(100, 0, 0)); // camera verplaatst: andere verdeling
    expect(xs(near)).toEqual([100, 160]);
    expect(xs(far)).toEqual([0, 30]);
  });
});

describe('LOD-hysterese', () => {
  it('wisselt voorbij dist naar ver en pas binnen distNear terug, per instance', () => {
    const near = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 3);
    const far = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), near.material, 3);
    far.count = 0;
    near.userData.lodFar = { mesh: far, dist: 70, distNear: 62 };
    [0, 65, 600].forEach((x, i) => near.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)));
    const ctl = cullInstancesByCell(near, { cell: 200 });
    const fr = [frustumAround(300, 0, 800)];
    const at = (x) => { ctl.update(fr, new THREE.Vector3(x, 0, 0)); return [near.count, far.count]; };
    expect(at(0)).toEqual([2, 1]);     // 65 m: nabij; 600 m: ver
    expect(at(-6)).toEqual([1, 2]);    // 71 m: ver
    expect(at(-3)).toEqual([1, 2]);    // 68 m: blijft ver (hysterese)
    expect(at(0)).toEqual([1, 2]);     // 65 m: blijft ver
    expect(at(4)).toEqual([2, 1]);     // 61 m: weer nabij
    expect(at(0)).toEqual([2, 1]);     // 65 m: blijft nabij
  });
});

describe('batchByCell', () => {
  it('splitst een samengevoegde mesh in cellen, zelfde driehoeken, op dezelfde plek in de ouder', () => {
    const a = new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2).translate(50, 0, 50), b = new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2).translate(550, 0, 50);
    const pos = new Float32Array([...a.toNonIndexed().attributes.position.array, ...b.toNonIndexed().attributes.position.array]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const parent = new THREE.Group();
    const first = new THREE.Mesh(new THREE.BoxGeometry()), mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial()), last = new THREE.Mesh(new THREE.BoxGeometry());
    mesh.name = 'kademuren'; mesh.receiveShadow = true; mesh.renderOrder = -2;
    parent.add(first, mesh, last);
    const bm = batchByCell(mesh, { cell: 100 });
    expect(bm.isBatchedMesh).toBe(true);
    expect(bm.userData.cells).toBe(2);
    expect(parent.children[1]).toBe(bm);
    expect(bm.name).toBe('kademuren');
    expect(bm.receiveShadow).toBe(true);
    expect(bm.renderOrder).toBe(-2);
    expect(bm.geometry.attributes.position.count).toBeGreaterThanOrEqual(12);
  });
  it('laat een mesh in één cel ongemoeid', () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    expect(batchByCell(mesh, { cell: 100 })).toBeNull();
  });
});
