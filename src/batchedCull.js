import * as THREE from 'three';

// Snellere per-instance culling voor (vrijwel) statische BatchedMeshes (bomen, geparkeerde auto's). three's eigen
// onBeforeRender rekent elke pass (hoofdbeeld én schaduw) voor álle instances de bol opnieuw uit (matrix lezen,
// transformeren) en sorteert daarna alle zichtbare instances: bij ~4000 bomen ×3 meshes ×2 passes ~1,5 ms per frame.
// Hier: wereldbollen één keer vooraf, gegroepeerd in cellen; een cel buiten het frustum valt in één toets weg, een
// cel er helemaal binnen gaat zonder per-instance toets door. Sorteren (vóór-naar-achter voor early-z) gebeurt per
// cel. Wat getekend wordt is hetzelfde als bij three (zelfde instances, alleen de volgorde binnen een cel verschilt;
// ondoorzichtig, dus geen beeldverschil). Instances die vaak bewegen (rijdend verkeer) horen hier níet bij.
// Gebruikt interne velden van BatchedMesh (three r186); ontbreken die, dan blijft three's eigen culling actief.

const _frustum = new THREE.Frustum(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
const _sphere = new THREE.Sphere(), _mat = new THREE.Matrix4(), _cam = new THREE.Vector3(), _fwd = new THREE.Vector3();

const INTERNALS = ['_instanceInfo', '_geometryInfo', '_multiDrawStarts', '_multiDrawCounts', '_indirectTexture', '_matricesTexture'];

/** true als deze three-versie de velden heeft waar fastBatchedCull op leunt. */
export function supportsFastCull(mesh) {
  return !!mesh?.isBatchedMesh && INTERNALS.every((k) => mesh[k] !== undefined);
}

/**
 * @param {THREE.BatchedMesh} mesh
 * @param {{ cell?: number }} [opts] celgrootte in meters (lokaal x/z)
 * @returns {boolean} of de snelle culling actief is
 */
export function fastBatchedCull(mesh, { cell = 48 } = {}) {
  if (!supportsFastCull(mesh) || mesh.userData.fastCull) return false;
  mesh.userData.fastCull = true;
  const proto = THREE.BatchedMesh.prototype;
  let dirty = true;
  let cap = 0;
  let sx, sy, sz, sr;              // wereldbol per instance (lokaal frame van de mesh)
  let cellOf;                      // celindex per instance
  let cells = [];                  // { x, y, z, r, items: number[] }
  let cellKeys = new Map();

  const sphereOf = (i) => {
    const info = mesh._instanceInfo[i];
    mesh.getBoundingSphereAt(info.geometryIndex, _sphere);
    _mat.fromArray(mesh._matricesTexture.image.data, i * 16);
    _sphere.applyMatrix4(_mat);
    sx[i] = _sphere.center.x; sy[i] = _sphere.center.y; sz[i] = _sphere.center.z; sr[i] = _sphere.radius;
  };
  const grow = (c, i) => {
    const d = Math.hypot(sx[i] - c.x, sy[i] - c.y, sz[i] - c.z) + sr[i];
    if (d > c.r) c.r = d;
  };
  function rebuild() {
    const info = mesh._instanceInfo;
    cap = info.length;
    sx = new Float32Array(cap); sy = new Float32Array(cap); sz = new Float32Array(cap); sr = new Float32Array(cap);
    cellOf = new Int32Array(cap).fill(-1);
    cells = []; cellKeys = new Map();
    for (let i = 0; i < cap; i++) {
      if (!info[i].active) continue;
      sphereOf(i);
      const key = `${Math.floor(sx[i] / cell)},${Math.floor(sz[i] / cell)}`;
      let c = cellKeys.get(key);
      if (c === undefined) {
        c = cells.length;
        cellKeys.set(key, c);
        const [cx, cz] = key.split(',').map(Number);
        cells.push({ x: (cx + 0.5) * cell, y: 0, z: (cz + 0.5) * cell, r: 0, items: [], ySum: 0 });
      }
      cellOf[i] = c;
      cells[c].items.push(i);
      cells[c].ySum += sy[i];
    }
    for (const c of cells) {
      c.y = c.ySum / Math.max(1, c.items.length);
      for (const i of c.items) grow(c, i);
    }
    dirty = false;
  }

  // Wijzigingen bijhouden: matrix/toevoegen/weghalen → alles opnieuw (zeldzaam); ander model (boom-LOD) → één bol.
  mesh.setMatrixAt = function (id, m) { dirty = true; return proto.setMatrixAt.call(this, id, m); };
  mesh.addInstance = function (g) { dirty = true; return proto.addInstance.call(this, g); };
  mesh.deleteInstance = function (id) { dirty = true; return proto.deleteInstance.call(this, id); };
  mesh.setGeometryIdAt = function (id, g) {
    const r = proto.setGeometryIdAt.call(this, id, g);
    if (!dirty && id < cap && cellOf[id] >= 0) { sphereOf(id); grow(cells[cellOf[id]], id); }
    return r;
  };
  for (const k of ['optimize', 'setInstanceCount', 'setGeometrySize', 'deleteGeometry', 'setGeometryAt']) {
    if (typeof proto[k] === 'function') mesh[k] = function (...a) { dirty = true; return proto[k].apply(this, a); };
  }

  const order = [], orderZ = [];
  mesh.onBeforeRender = function (renderer, scene, camera, geometry, material) {
    if (!this.perObjectFrustumCulled || camera.isArrayCamera) return proto.onBeforeRender.call(this, renderer, scene, camera, geometry, material);
    if (dirty || this._instanceInfo.length !== cap) rebuild();
    const index = geometry.getIndex();
    let bytesPerElement = index === null ? 1 : index.array.BYTES_PER_ELEMENT;
    let mult = 1;
    if (material.wireframe) { mult = 2; bytesPerElement = geometry.attributes.position.count > 65535 ? 4 : 2; }
    _m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.matrixWorld);
    _frustum.setFromProjectionMatrix(_m, camera.coordinateSystem, camera.reversedDepth);
    const planes = _frustum.planes;
    const info = this._instanceInfo, geos = this._geometryInfo;
    const starts = this._multiDrawStarts, counts = this._multiDrawCounts;
    const indirect = this._indirectTexture.image.data;

    // cellen in/uit/deels; volgorde vóór-naar-achter (of achter-naar-voor bij transparant) als sortObjects aan staat
    order.length = 0; orderZ.length = 0;
    const sort = this.sortObjects;
    if (sort) {
      _inv.copy(this.matrixWorld).invert();
      _cam.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_inv);
      _fwd.set(0, 0, -1).transformDirection(camera.matrixWorld).transformDirection(_inv);
    }
    for (let c = 0; c < cells.length; c++) {
      const C = cells[c];
      let state = 2; // 2 = geheel binnen, 1 = deels, 0 = buiten
      for (let p = 0; p < 6; p++) {
        const pl = planes[p];
        const d = pl.normal.x * C.x + pl.normal.y * C.y + pl.normal.z * C.z + pl.constant;
        if (d < -C.r) { state = 0; break; }
        if (d < C.r) state = 1;
      }
      if (!state) continue;
      order.push(state === 2 ? c : -c - 1);
      if (sort) orderZ.push((C.x - _cam.x) * _fwd.x + (C.y - _cam.y) * _fwd.y + (C.z - _cam.z) * _fwd.z);
    }
    if (sort && order.length > 1) {
      const idx = order.map((_, i) => i);
      const sgn = material.transparent ? -1 : 1;
      idx.sort((a, b) => sgn * (orderZ[a] - orderZ[b]));
      const o2 = idx.map((i) => order[i]);
      for (let i = 0; i < o2.length; i++) order[i] = o2[i];
    }

    let n = 0;
    for (let k = 0; k < order.length; k++) {
      const full = order[k] >= 0;
      const items = cells[full ? order[k] : -order[k] - 1].items;
      for (let j = 0; j < items.length; j++) {
        const i = items[j];
        const it = info[i];
        if (!it.active || !it.visible) continue;
        if (!full) {
          let out = false;
          for (let p = 0; p < 6; p++) {
            const pl = planes[p];
            if (pl.normal.x * sx[i] + pl.normal.y * sy[i] + pl.normal.z * sz[i] + pl.constant < -sr[i]) { out = true; break; }
          }
          if (out) continue;
        }
        const g = geos[it.geometryIndex];
        starts[n] = g.start * bytesPerElement * mult;
        counts[n] = g.count * mult;
        indirect[n] = i;
        n++;
      }
    }
    this._indirectTexture.needsUpdate = true;
    this._multiDrawCount = n;
    this._multiDrawBytesPerElement = bytesPerElement;
    this._visibilityChanged = false;
  };
  return true;
}
