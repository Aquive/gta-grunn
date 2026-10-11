import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';

// hasMultiDraw() onthoudt zijn antwoord per module: elke test laadt de modules vers met ?multidraw=1 (of 0).
async function load(multidraw = '1') {
  vi.resetModules();
  globalThis.location = { search: `?multidraw=${multidraw}` };
  return import('../src/cellCull.js');
}
afterEach(() => { delete globalThis.location; });

/** Twee losse kubussen ver uit elkaar, samengevoegd tot één mesh (dus 2 cellen). */
function mergedMesh(name, material) {
  const a = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0), b = new THREE.BoxGeometry(1, 1, 1).translate(1000, 0, 0);
  const pos = new Float32Array([...a.attributes.position.array, ...b.attributes.position.array]);
  const idx = [...a.index.array, ...[...b.index.array].map((i) => i + a.attributes.position.count)];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material);
  m.name = name;
  return m;
}

describe('matchesName / staticInstanced', () => {
  it('matcht exacte namen en voorvoegsels met *', async () => {
    const { matchesName, CELL_MERGED } = await load();
    expect(matchesName('trottoirbanden', CELL_MERGED)).toBe(true);
    expect(matchesName('bgt-wegen', CELL_MERGED)).toBe(true);
    expect(matchesName('osm-vul-3', CELL_MERGED)).toBe(true);
    expect(matchesName('trottoirbanden2', CELL_MERGED)).toBe(false);
    expect(matchesName('auto', CELL_MERGED)).toBe(false);
  });
  it('vindt alleen statische InstancedMeshes met meer dan 1 instance, niet in een InstancedBatch', async () => {
    const { staticInstanced } = await load();
    const root = new THREE.Group();
    const ok = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3); ok.frustumCulled = false;
    const culled = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3); // frustumCulled = true
    const single = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1); single.frustumCulled = false;
    const inBatch = new THREE.Group(); inBatch.isInstancedBatch = true;
    const inner = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3); inner.frustumCulled = false;
    inBatch.add(inner);
    root.add(ok, culled, single, inBatch);
    expect(staticInstanced([root, null])).toEqual([ok]);
  });
});

describe('installCellCull', () => {
  it('maakt van een samengevoegde mesh een BatchedMesh op dezelfde plek', async () => {
    const { installCellCull } = await load();
    const scene = new THREE.Scene();
    const before = new THREE.Object3D(), mesh = mergedMesh('trottoirbanden', new THREE.MeshBasicMaterial()), after = new THREE.Object3D();
    scene.add(before, mesh, after);
    const stats = installCellCull(scene, { cell: 100 });
    expect(stats.batched).toBe(1);
    expect(stats.cells).toBeGreaterThanOrEqual(2);
    expect(scene.children[1].isBatchedMesh).toBe(true);
    expect(scene.children[1].name).toBe('trottoirbanden');
    expect(scene.children).toHaveLength(3);
  });

  it('laat meshes met een andere naam met rust', async () => {
    const { installCellCull } = await load();
    const scene = new THREE.Scene();
    const mesh = mergedMesh('iets-anders', new THREE.MeshBasicMaterial());
    scene.add(mesh);
    expect(installCellCull(scene, { cell: 100 }).batched).toBe(0);
    expect(scene.children[0]).toBe(mesh);
  });

  it('slaat een materiaal over dat ook een gewone mesh gebruikt, tenzij het in `shared` staat', async () => {
    const { installCellCull } = await load();
    const mat = new THREE.MeshBasicMaterial();
    const scene = new THREE.Scene();
    scene.add(mergedMesh('trottoirbanden', mat), new THREE.Mesh(new THREE.BoxGeometry(), mat));
    const stats = installCellCull(scene, { cell: 100 });
    expect(stats.batched).toBe(0);
    expect(stats.skipped).toEqual(['trottoirbanden']);
  });

  it('kopieert bij `shared` het materiaal en volgt de bron elke frame (kleur, emissive, intensiteit)', async () => {
    const { installCellCull } = await load();
    const src = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#000000', emissiveIntensity: 0 });
    const scene = new THREE.Scene();
    scene.add(mergedMesh('gevelverlichting', src), new THREE.Mesh(new THREE.BoxGeometry(), src));
    const stats = installCellCull(scene, { cell: 100, shared: new Set([src]) });
    expect(stats.batched).toBe(1);
    const bm = scene.children.find((o) => o.isBatchedMesh);
    expect(bm.material).not.toBe(src);
    expect(bm.material.userData.cellCullSource).toBe(src);
    src.emissive.set('#ffcc66'); src.emissiveIntensity = 2.5; src.color.set('#336699'); src.opacity = 0.5;
    bm.onBeforeRender(null, scene, new THREE.PerspectiveCamera(), bm.geometry, bm.material, null);
    expect(bm.material.emissiveIntensity).toBe(2.5);
    expect(bm.material.opacity).toBe(0.5);
    expect(bm.material.emissive.getHexString()).toBe('ffcc66');
    expect(bm.material.color.getHexString()).toBe('336699');
  });

  it('batcht niet zonder multi_draw (Firefox), maar cult de InstancedMeshes wel per cel', async () => {
    const { installCellCull } = await load('0');
    const scene = new THREE.Scene();
    const mesh = mergedMesh('trottoirbanden', new THREE.MeshBasicMaterial());
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
    inst.frustumCulled = false;
    [0, 5, 2000].forEach((x, i) => inst.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)));
    const roots = new THREE.Group(); roots.add(inst);
    scene.add(mesh, roots);
    const stats = installCellCull(scene, { cell: 100, roots: [roots] });
    expect(stats.batched).toBe(0);
    expect(scene.children[0]).toBe(mesh);
    expect(stats.instanced).toBe(1);
    expect(typeof scene.onBeforeRender).toBe('function');
  });

  it('haakt scene.onBeforeRender in: alleen instances binnen het camerafrustum blijven', async () => {
    const { installCellCull } = await load();
    const scene = new THREE.Scene();
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
    inst.frustumCulled = false;
    [0, 5, 2000].forEach((x, i) => inst.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)));
    const roots = new THREE.Group(); roots.add(inst); scene.add(roots);
    const prior = vi.fn();
    scene.onBeforeRender = prior;
    const stats = installCellCull(scene, { cell: 100, roots: [roots] });
    expect(stats.instanced).toBe(1);

    const cam = new THREE.OrthographicCamera(-50, 50, 50, -50, 0.1, 500);
    cam.position.set(0, 200, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const renderer = { shadowMap: { enabled: false } };
    scene.onBeforeRender(renderer, scene, cam, null);
    expect(prior).toHaveBeenCalledTimes(1);
    expect(inst.count).toBe(2);

    cam.position.set(2000, 200, 0); cam.lookAt(2000, 0, 0); cam.updateMatrixWorld();
    scene.onBeforeRender(renderer, scene, cam, null);
    expect(inst.count).toBe(1);
  });

  it('cult ook op het schaduwfrustum van een lamp die schaduw werpt', async () => {
    const { installCellCull } = await load();
    const scene = new THREE.Scene();
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2);
    inst.frustumCulled = false;
    [0, 2000].forEach((x, i) => inst.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 0)));
    const roots = new THREE.Group(); roots.add(inst); scene.add(roots);
    const sun = new THREE.DirectionalLight(); sun.castShadow = true;
    sun.shadow.camera = new THREE.OrthographicCamera(-50, 50, 50, -50, 0.1, 500);
    sun.position.set(2000, 100, 0); sun.target.position.set(2000, 0, 0);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    scene.add(sun, sun.target);
    installCellCull(scene, { cell: 100, roots: [roots] });
    const cam = new THREE.OrthographicCamera(-50, 50, 50, -50, 0.1, 500);
    cam.position.set(0, 200, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    scene.onBeforeRender({ shadowMap: { enabled: true } }, scene, cam, null);
    expect(inst.count).toBe(2); // camera ziet cel 0, de zon cel 2000
    scene.onBeforeRender({ shadowMap: { enabled: false } }, scene, cam, null);
    expect(inst.count).toBe(1);
  });
});
