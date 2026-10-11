import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { fastBatchedCull, supportsFastCull } from '../src/batchedCull.js';

// Dezelfde set instances als three's eigen per-instance culling, bij verschillende camera's en na wijzigingen.
function build(n = 600, seed = 3) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mesh = new THREE.BatchedMesh(n + 10, 2000, 6000, new THREE.MeshBasicMaterial());
  const a = mesh.addGeometry(new THREE.BoxGeometry(2, 6, 2));
  const b = mesh.addGeometry(new THREE.SphereGeometry(3, 6, 4));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const ids = [];
  for (let i = 0; i < n; i++) {
    const id = mesh.addInstance(rnd() < 0.5 ? a : b);
    m.compose(p.set((rnd() - 0.5) * 1200, rnd() * 4, (rnd() - 0.5) * 1200), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), sc.setScalar(0.5 + rnd()));
    mesh.setMatrixAt(id, m);
    if (rnd() < 0.1) mesh.setVisibleAt(id, false);
    ids.push(id);
  }
  return { mesh, ids, a, b, rnd };
}
const drawn = (mesh) => [...mesh._indirectTexture.image.data.slice(0, mesh._multiDrawCount)].sort((x, y) => x - y);
function camera(x, z, yaw, ortho = false) {
  const cam = ortho ? new THREE.OrthographicCamera(-250, 250, 250, -250, 1, 1200) : new THREE.PerspectiveCamera(60, 16 / 9, 1, 1500);
  cam.position.set(x, ortho ? 600 : 2, z);
  if (ortho) cam.lookAt(x + 50, 0, z + 30); else cam.rotation.set(0, yaw, 0);
  cam.updateMatrixWorld();
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  return cam;
}

describe('fastBatchedCull', () => {
  it('three r186 heeft de interne velden', () => {
    expect(supportsFastCull(build(5).mesh)).toBe(true);
  });
  it('tekent precies dezelfde instances als three (perspectief + schaduw-ortho, na LOD-wissel, toevoegen en weghalen)', () => {
    const ref = build();
    const fast = build();
    expect(fastBatchedCull(fast.mesh)).toBe(true);
    const cams = [camera(0, 0, 0), camera(100, -200, 2.1), camera(-400, 300, -1), camera(0, 0, 0, true), camera(300, 300, 0, true)];
    const check = () => {
      for (const cam of cams) {
        for (const x of [ref, fast]) x.mesh.onBeforeRender(null, null, cam, x.mesh.geometry, x.mesh.material);
        expect(drawn(fast.mesh)).toEqual(drawn(ref.mesh));
        expect(fast.mesh._multiDrawCount).toBeGreaterThan(0);
      }
    };
    check();
    for (const x of [ref, fast]) {
      for (let i = 0; i < 200; i += 3) x.mesh.setGeometryIdAt(x.ids[i], x.b); // LOD-wissel: groter model
      for (let i = 1; i < 100; i += 7) x.mesh.setVisibleAt(x.ids[i], i % 2 === 0);
    }
    check();
    for (const x of [ref, fast]) {
      x.mesh.deleteInstance(x.ids[5]);
      const id = x.mesh.addInstance(x.a);
      x.mesh.setMatrixAt(id, new THREE.Matrix4().makeTranslation(10, 0, -30));
    }
    check();
  });
  it('sorteert ondoorzichtig vóór-naar-achter per cel', () => {
    const { mesh } = build(300);
    fastBatchedCull(mesh, { cell: 50 });
    const cam = camera(0, 0, 0);
    mesh.onBeforeRender(null, null, cam, mesh.geometry, mesh.material);
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    const dz = [...mesh._indirectTexture.image.data.slice(0, mesh._multiDrawCount)].map((i) => { v.setFromMatrixPosition(mesh.getMatrixAt(i, m)); return -v.z; }); // camera kijkt naar -z
    // eerste en laatste kwart: gemiddeld dichtbij vs. ver weg
    const q = Math.floor(dz.length / 4);
    const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    expect(avg(dz.slice(0, q))).toBeLessThan(avg(dz.slice(-q)));
  });
});
