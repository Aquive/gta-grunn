import * as THREE from 'three';
import { partitionTriangles, compactTriangles, sortByCell } from './lib/cellGrid.js';
import { hasMultiDraw } from './instancedBatch.js';
import { fastBatchedCull } from './batchedCull.js';

// Culling per cel voor stadsbrede statische meshes (props, borden, geveldetails, kades, ...). Die waren samengevoegd
// tot één mesh (of één InstancedMesh) voor de hele stad: één draw call, maar frustum culling doet dan niets en de GPU
// tekent alles, in het hoofdbeeld én in de schaduwpass. Twee vormen, allebei zonder extra draw calls:
// - samengevoegde Mesh → BatchedMesh met één geometrie + één instance per cel (`batchByCell`): met WEBGL_multi_draw
//   blijft het één draw call; three/fastBatchedCull laat per pass (hoofdbeeld, schaduw) de cellen buiten beeld weg.
//   Zonder multi_draw (Firefox) blijft de mesh zoals hij was.
// - InstancedMesh → instances gesorteerd per cel; vóór elke frame (scene.onBeforeRender) komen alleen de instances in
//   cellen die in het camerafrustum óf het schaduwfrustum liggen vooraan, `count` = hun aantal (`cullInstancesByCell`).
//   setMatrixAt/setColorAt/getMatrixAt/getColorAt blijven werken met de oorspronkelijke instancenummers.
// Alles na liftStatic/liftBuildings (main.js), die de geometrie nog wijzigen. `?propcull=0` = uit (A/B).

const _sphere = new THREE.Sphere(), _box = new THREE.Box3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _fm = new THREE.Matrix4();
const _col = new THREE.Color(), _cam = new THREE.Vector3();
const _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4();

/** Vaste materiaaleigenschappen die een kopie (bij gedeeld materiaal) elke frame van het origineel overneemt. */
const SYNC = ['emissiveIntensity', 'opacity', 'visible', 'envMapIntensity'];
const SYNC_COLOR = ['color', 'emissive'];

/**
 * Niet-geïndexeerd: driehoek t beslaat de waarden [t·3·s, (t+1)·3·s). `tris` is oplopend (partitionTriangles), dus
 * opeenvolgende driehoeken gaan als één blok mee (set/subarray). Zelfde inhoud als per hoekpunt kopiëren, veel sneller
 * (laadtijd: propcull kostte ~0,4 s).
 */
function copyTriangleRuns(src, tris, s) {
  const per = 3 * s, dst = new src.constructor(tris.length * per);
  let o = 0;
  for (let i = 0; i < tris.length;) {
    let j = i + 1;
    while (j < tris.length && tris[j] === tris[j - 1] + 1) j++;
    const a = tris[i] * per, b = (tris[j - 1] + 1) * per;
    dst.set(src.subarray(a, b), o);
    o += b - a;
    i = j;
  }
  return dst;
}

/** Geïndexeerd: waarden van de hoekpunten `verts` (in die volgorde) achter elkaar; vaste lussen per itemSize. */
function gatherVerts(src, verts, s) {
  const n = verts.length, dst = new src.constructor(n * s);
  if (s === 3) for (let i = 0; i < n; i++) { const v = verts[i] * 3; dst[i * 3] = src[v]; dst[i * 3 + 1] = src[v + 1]; dst[i * 3 + 2] = src[v + 2]; }
  else if (s === 2) for (let i = 0; i < n; i++) { const v = verts[i] * 2; dst[i * 2] = src[v]; dst[i * 2 + 1] = src[v + 1]; }
  else if (s === 1) for (let i = 0; i < n; i++) dst[i] = src[verts[i]];
  else for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) dst[i * s + k] = src[verts[i] * s + k];
  return dst;
}

/**
 * Vervangt een samengevoegde statische mesh door een BatchedMesh met één deel per cel. Geeft de nieuwe mesh terug (al
 * in de ouder van de oude geplaatst), of null als het niet kan/hoeft.
 * @param {THREE.Mesh} mesh
 * @param {{ cell?: number, group?: number, shared?: boolean }} [opts] cell = celmaat (m); group = celmaat voor
 *   fastBatchedCull; shared = het materiaal wordt ook door gewone meshes gebruikt (dan een kopie, zie SYNC)
 */
export function batchByCell(mesh, { cell = 160, group = 640, shared = false } = {}) {
  const geo = mesh.geometry;
  if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isBatchedMesh || mesh.isSkinnedMesh) return null;
  if (Array.isArray(mesh.material) || geo.groups.length || Object.keys(geo.morphAttributes).length) return null;
  const attrs = Object.entries(geo.attributes);
  if (!geo.attributes.position || attrs.some(([, a]) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute)) return null;
  const pos = geo.attributes.position.array, index = geo.index?.array ?? null;
  const parts = partitionTriangles(pos, index, cell);
  if (parts.size < 2) return null;

  const geos = [];
  let nVert = 0, nIndex = 0;
  const remap = index ? new Int32Array(geo.attributes.position.count).fill(-1) : null;
  for (const tris of parts.values()) {
    const g = new THREE.BufferGeometry();
    let nv;
    if (index) {
      const c = compactTriangles(index, tris, remap);
      nv = c.verts.length;
      g.setIndex(new THREE.BufferAttribute(c.index, 1));
      nIndex += c.index.length;
      for (const [name, a] of attrs) g.setAttribute(name, new THREE.BufferAttribute(gatherVerts(a.array, c.verts, a.itemSize), a.itemSize, a.normalized));
    } else {
      nv = tris.length * 3;
      for (const [name, a] of attrs) g.setAttribute(name, new THREE.BufferAttribute(copyTriangleRuns(a.array, tris, a.itemSize), a.itemSize, a.normalized));
    }
    nVert += nv;
    geos.push(g);
  }

  let material = mesh.material;
  if (shared) {
    const src = material;
    material = src.clone();
    material.onBeforeCompile = src.onBeforeCompile;
    material.customProgramCacheKey = src.customProgramCacheKey;
    material.userData.cellCullSource = src;
  }
  const bm = new THREE.BatchedMesh(geos.length, nVert, index ? nIndex : 0, material);
  for (const g of geos) bm.addInstance(bm.addGeometry(g));
  for (const g of geos) g.dispose();
  bm.name = mesh.name;
  bm.castShadow = mesh.castShadow; bm.receiveShadow = mesh.receiveShadow;
  bm.renderOrder = mesh.renderOrder; bm.layers.mask = mesh.layers.mask; bm.visible = mesh.visible;
  bm.position.copy(mesh.position); bm.quaternion.copy(mesh.quaternion); bm.scale.copy(mesh.scale);
  if (mesh.customDepthMaterial) bm.customDepthMaterial = mesh.customDepthMaterial;
  if (mesh.customDistanceMaterial) bm.customDistanceMaterial = mesh.customDistanceMaterial;
  bm.userData = { ...mesh.userData, noLift: true, cells: geos.length };
  bm.sortObjects = false; // ondoorzichtige statische delen: volgorde is om het even, sorteren kost alleen CPU
  fastBatchedCull(bm, { cell: group });
  if (shared) {
    const before = bm.onBeforeRender, src = material.userData.cellCullSource;
    bm.onBeforeRender = function (...a) {
      for (const k of SYNC) if (src[k] !== undefined && material[k] !== src[k]) material[k] = src[k];
      for (const k of SYNC_COLOR) if (src[k]?.isColor) material[k].copy(src[k]);
      return before.apply(this, a);
    };
  }
  const parent = mesh.parent;
  if (parent) {
    const i = parent.children.indexOf(mesh);
    parent.remove(mesh);
    parent.add(bm);
    // zelfde plek in de kinderlijst (volgorde kan meetellen bij gelijke renderOrder)
    parent.children.splice(parent.children.indexOf(bm), 1);
    parent.children.splice(i, 0, bm);
  }
  geo.dispose();
  return bm;
}

/**
 * Sorteert de instances van een statische InstancedMesh per cel en laat `update(frusta)` alleen de cellen in een van
 * de frusta tekenen. Geeft de besturing terug, of null als de mesh niet geschikt is.
 * @param {THREE.InstancedMesh} mesh
 * @param {{ cell?: number }} [opts]
 */
export function cullInstancesByCell(mesh, { cell = 160 } = {}) {
  if (!mesh.isInstancedMesh || mesh.userData.cellCull) return null;
  const geo = mesh.geometry;
  if (Object.values(geo.attributes).some((a) => a.isInstancedBufferAttribute) || mesh.morphTexture) return null;
  const n = mesh.count;
  if (n < 2) return null;
  const mats = mesh.instanceMatrix.array, xz = new Float64Array(n * 2);
  for (let i = 0; i < n; i++) { xz[i * 2] = mats[i * 16 + 12]; xz[i * 2 + 1] = mats[i * 16 + 14]; }
  const { order, pos, cells } = sortByCell(xz, cell);
  if (cells.length < 2) return null;
  mesh.userData.cellCull = true;

  // master: alle instances in celvolgorde
  const M = new Float32Array(n * 16);
  for (let k = 0; k < n; k++) M.set(mats.subarray(order[k] * 16, order[k] * 16 + 16), k * 16);
  let C = null;
  const takeColors = () => {
    const cols = mesh.instanceColor.array;
    C = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) C.set(cols.subarray(order[k] * 3, order[k] * 3 + 3), k * 3);
  };
  if (mesh.instanceColor) takeColors();

  // bol per cel uit de instancebollen
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const spheres = cells.map((c) => {
    _box.makeEmpty();
    for (let k = c.start; k < c.end; k++) {
      _sphere.copy(geo.boundingSphere).applyMatrix4(_m.fromArray(M, k * 16));
      _box.expandByPoint(_v.copy(_sphere.center).addScalar(_sphere.radius));
      _box.expandByPoint(_v.copy(_sphere.center).addScalar(-_sphere.radius));
    }
    return _box.getBoundingSphere(new THREE.Sphere());
  });

  const proto = THREE.InstancedMesh.prototype;
  let dirtyM = true, dirtyC = true;
  // lift-filters (terrain.js liftStatic) gelden ook voor de nieuwe setMatrixAt, ongeacht de volgorde van de wrappers
  const filters = mesh.userData.matrixFilters?.slice();
  mesh.setMatrixAt = function (i, m) {
    if (filters?.length) { _fm.copy(m); for (const f of filters) f(_fm); m = _fm; }
    m.toArray(M, pos[i] * 16); dirtyM = true; mesh.userData.contentVersion = (mesh.userData.contentVersion ?? 0) + 1; return this; // contentVersion: schaduwcache (inhoud, niet de celvolgorde)
  };
  mesh.getMatrixAt = function (i, m) { return m.fromArray(M, pos[i] * 16); };
  mesh.setColorAt = function (i, c) {
    if (!C) { proto.setColorAt.call(this, i, c); takeColors(); }
    c.toArray(C, pos[i] * 3); dirtyC = true; return this;
  };
  mesh.getColorAt = function (i, c) { return C ? c.fromArray(C, pos[i] * 3) : proto.getColorAt.call(this, i, c); };

  const vis = new Uint8Array(cells.length), prev = new Uint8Array(cells.length).fill(9);
  // LOD-paar: `mesh.userData.lodFar = { mesh: verre variant (zelfde capaciteit, count 0), dist }`. Instances dichterbij dan dist (xz,
  // vanaf de camera) blijven in `mesh`, de rest gaat naar de verre mesh. Cellen die de grens snijden worden per instance verdeeld.
  const lod = mesh.userData.lodFar;
  if (lod) {
    if (lod.mesh.instanceColor == null && C) lod.mesh.setColorAt(0, _col.setRGB(1, 1, 1));
    lod.mesh.userData.cellCull = true;
  }
  let lodCam = null, lodCamPrev = null, lodMixed = false;
  // hysterese: een nabije lamp wordt pas ver voorbij `dist`, een verre pas weer nabij binnen `distNear` (standaard 0,9 × dist)
  const D2 = lod ? lod.dist * lod.dist : 0;
  const dNear = lod ? (lod.distNear ?? lod.dist * 0.9) : 0, N2 = dNear * dNear;
  const isFar = lod ? new Uint8Array(n) : null; // per master-instance: 1 = laatst verre variant (eenmalig, geen allocaties per frame)
  const lodUpdate = (frusta, camPos) => {
    lodCam = camPos;
    let changed = false;
    mesh.updateWorldMatrix(true, false);
    const world = !mesh.matrixWorld.equals(IDENT);
    lodMixed = false;
    for (let c = 0; c < cells.length; c++) {
      const s = world ? _sphere.copy(spheres[c]).applyMatrix4(mesh.matrixWorld) : spheres[c];
      let v = 0;
      for (let f = 0; f < frusta.length && !v; f++) if (frusta[f].intersectsSphere(s)) v = 1;
      if (v) {
        const d = Math.hypot(s.center.x - camPos.x, s.center.z - camPos.z);
        v = d + s.radius < dNear ? 1 : d - s.radius >= lod.dist ? 2 : 3;
        if (v === 3) lodMixed = true;
      }
      vis[c] = v;
      if (v !== prev[c]) changed = true;
    }
    const moved = lodMixed && (!lodCamPrev || Math.abs(camPos.x - lodCamPrev.x) + Math.abs(camPos.z - lodCamPrev.z) > 1);
    if (!changed && !dirtyM && !dirtyC && !moved) return;
    const far = lod.mesh, dstN = mesh.instanceMatrix.array, dstF = far.instanceMatrix.array;
    const dstNC = mesh.instanceColor?.array, dstFC = far.instanceColor?.array;
    let kn = 0, kf = 0;
    const put = (a, b, kN, kF) => { // instances a..b van master naar de nabije (kN) of verre (kF) kant
      isFar.fill(kF ? 1 : 0, a, b);
      if (kN) { dstN.set(M.subarray(a * 16, b * 16), kn * 16); if (C && dstNC) dstNC.set(C.subarray(a * 3, b * 3), kn * 3); kn += b - a; }
      if (kF) { dstF.set(M.subarray(a * 16, b * 16), kf * 16); if (C && dstFC) dstFC.set(C.subarray(a * 3, b * 3), kf * 3); kf += b - a; }
    };
    for (let c = 0; c < cells.length; c++) {
      const v = vis[c];
      if (!v) continue;
      const { start, end } = cells[c];
      if (v === 1) put(start, end, true, false);
      else if (v === 2) put(start, end, false, true);
      else {
        for (let k = start; k < end; k++) {
          const dx = M[k * 16 + 12] - camPos.x, dz = M[k * 16 + 14] - camPos.z;
          const d2 = dx * dx + dz * dz, far = isFar[k] ? d2 >= N2 : d2 >= D2;
          put(k, k + 1, !far, far);
        }
      }
    }
    mesh.count = kn; far.count = kf;
    for (const [m, k] of [[mesh, kn], [far, kf]]) {
      m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, k * 16); m.instanceMatrix.needsUpdate = true;
      if (C && m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, k * 3); m.instanceColor.needsUpdate = true; }
    }
    prev.set(vis);
    dirtyM = dirtyC = false;
    lodCamPrev = lodCamPrev ? lodCamPrev.copy(camPos) : camPos.clone();
  };
  const ctl = {
    mesh, cells: cells.length,
    /** @param {THREE.Frustum[]} frusta  wereldfrusta; een cel wordt getekend als hij in minstens één ervan ligt
     *  @param {THREE.Vector3} [camPos]  camerapositie (alleen nodig voor een LOD-paar) */
    update(frusta, camPos) {
      if (lod && camPos) return lodUpdate(frusta, camPos);
      let changed = false;
      mesh.updateWorldMatrix(true, false);
      const world = !mesh.matrixWorld.equals(IDENT);
      for (let c = 0; c < cells.length; c++) {
        const s = world ? _sphere.copy(spheres[c]).applyMatrix4(mesh.matrixWorld) : spheres[c];
        let v = 0;
        for (let f = 0; f < frusta.length && !v; f++) if (frusta[f].intersectsSphere(s)) v = 1;
        vis[c] = v;
        if (v !== prev[c]) changed = true;
      }
      if (!changed && !dirtyM && !dirtyC) return;
      const dst = mesh.instanceMatrix.array, dstC = mesh.instanceColor?.array;
      let k = 0;
      for (let c = 0; c < cells.length; c++) {
        if (!vis[c]) continue;
        const { start, end } = cells[c];
        if (changed || dirtyM) dst.set(M.subarray(start * 16, end * 16), k * 16);
        if (C && dstC && (changed || dirtyC)) dstC.set(C.subarray(start * 3, end * 3), k * 3);
        k += end - start;
      }
      mesh.count = k;
      if (changed || dirtyM) { mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, k * 16); mesh.instanceMatrix.needsUpdate = true; }
      if (C && dstC && (changed || dirtyC)) { mesh.instanceColor.clearUpdateRanges(); mesh.instanceColor.addUpdateRange(0, k * 3); mesh.instanceColor.needsUpdate = true; }
      prev.set(vis);
      dirtyM = dirtyC = false;
    },
  };
  return ctl;
}
const IDENT = new THREE.Matrix4();

/** Wereldfrustum van een camera (hergebruikt `target`). */
function frustumOf(camera, target) {
  _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  return target.setFromProjectionMatrix(_pm, camera.coordinateSystem, camera.reversedDepth);
}

/** Of de culling per cel aan staat (`?propcull=0` = uit, voor A/B-metingen). */
export function propCullEnabled() {
  try { return new URLSearchParams(location.search).get('propcull') !== '0'; } catch { return true; }
}

/** Of de uitbreiding (contextring + gebouwmeshes per cel) aan staat (`?cellen2=0` = uit, voor A/B-metingen). */
export function cellen2Enabled() {
  try { return propCullEnabled() && new URLSearchParams(location.search).get('cellen2') !== '0'; } catch { return true; }
}

/** Namen van samengevoegde stadsbrede meshes die per cel een BatchedMesh worden (plus alle meshes in de groepen
 *  `building-details`). Niet: meshes met per-vertexoffsets die later nog wijzigen (abri-posters). */
export const CELL_MERGED = ['trottoirbanden', 'wegmarkering', 'fietsstroken', 'parkeervakken-markering', 'kademuren', 'deksloof',
  'leuningen', 'kade-divers', 'gevel-details', 'gevelverlichting', 'bgt-*', 'osm-vul-*', 'oprit-grond'];
/** Gebouwmeshes per tegel/kern (world.js: `gevels-*`, `grotemarkt-gevels`, `dak-*`, `muren-*`); alleen met `?cellen2`. */
export const CELL_BUILDINGS = ['gevels-*', 'grotemarkt-gevels', 'dak-*', 'muren-*'];
/** Grote vlakke grondmeshes uit world.js (OSM-groen, water, OSM-strookwegen/-bestrating/-pleinen); alleen met `?cellen2`. Alleen frustum-cull, geen afstandscull. */
export const CELL_GROUND = ['osm-groen', 'water', 'osm-pleinen', 'osm-bestrating-*', 'osm-road', 'osm-pedestrian', 'osm-cycleway', 'osm-fietspad-*'];

/** Naam past op een patroon uit CELL_MERGED (`x-*` = voorvoegsel). */
export function matchesName(name, patterns) {
  return patterns.some((p) => (p.endsWith('*') ? name.startsWith(p.slice(0, -1)) : name === p));
}
const MERGED_GROUPS = ['building-details'];

/** Statische InstancedMeshes over de hele stad onder `roots` (niet de interne meshes van een InstancedBatch). */
export function staticInstanced(roots) {
  const out = [];
  for (const r of roots) r?.traverse((o) => { if (o.isInstancedMesh && !o.frustumCulled && !o.parent?.isInstancedBatch && o.count > 1) out.push(o); });
  return out;
}

/**
 * Zet culling per cel op en haakt de instance-selectie in scene.onBeforeRender.
 * @param {THREE.Scene} scene
 * @param {{ merged?: string[], roots?: THREE.Object3D[], shared?: Set<THREE.Material>, cell?: number }} what
 *   merged = meshnamen (zie CELL_MERGED); roots = groepen met statische InstancedMeshes; shared = materialen die
 *   ook door andere (niet-gebatchte) meshes gebruikt worden
 * @returns {{ batched: number, instanced: number, cells: number }}
 */
export function installCellCull(scene, { merged = cellen2Enabled() ? [...CELL_MERGED, ...CELL_BUILDINGS, ...CELL_GROUND] : CELL_MERGED, roots = [], shared = new Set(), cell = 160 } = {}) {
  const meshes = [], others = new Set();
  scene.traverse((o) => {
    if (!o.material) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && (matchesName(o.name, merged) || MERGED_GROUPS.includes(o.parent?.name))) meshes.push(o);
    else for (const m of [o.material].flat()) others.add(m);
  });
  const instanced = staticInstanced(roots);
  const stats = { batched: 0, instanced: 0, cells: 0, skipped: [] };
  if (hasMultiDraw()) {
    for (const m of meshes) {
      // materiaal ook op een gewone mesh: alleen met een kopie die de dag/nacht-waarden volgt (shared), anders overslaan
      // (three wisselt anders per draw call tussen het programma met en zonder batching)
      if (others.has(m.material) && !shared.has(m.material)) { stats.skipped.push(m.name); continue; }
      const bm = batchByCell(m, { cell, shared: others.has(m.material) });
      if (bm) { stats.batched++; stats.cells += bm.userData.cells; }
    }
  }
  const ctls = instanced.map((m) => cullInstancesByCell(m, { cell })).filter(Boolean);
  stats.instanced = ctls.length;
  if (!ctls.length) return stats;
  const lights = [];
  scene.traverse((o) => { if (o.isDirectionalLight || o.isSpotLight) lights.push(o); });
  const fr = [new THREE.Frustum()], shadowFr = lights.map(() => new THREE.Frustum());
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, sc, camera, target) {
    before?.call(this, renderer, sc, camera, target);
    const frusta = [frustumOf(camera, fr[0])];
    if (renderer.shadowMap.enabled) {
      lights.forEach((l, i) => {
        if (!l.castShadow || !l.visible) return;
        l.shadow.updateMatrices(l); // zoals de schaduwpass zo meteen zelf doet
        frusta.push(shadowFr[i].copy(l.shadow.getFrustum()));
      });
    }
    camera.getWorldPosition(_cam);
    for (const c of ctls) c.update(frusta, _cam);
  };
  return stats;
}
