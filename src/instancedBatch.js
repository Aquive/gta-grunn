import * as THREE from 'three';

// Terugval voor THREE.BatchedMesh in browsers zonder WEBGL_multi_draw (Firefox): three tekent dan elke instance met een
// eigen draw call (4000 bomen = 4000 calls, ~5000 in de hele scène). InstancedBatch heeft dezelfde (deel van de) API
// als BatchedMesh, maar houdt per geometrie één InstancedMesh bij met alleen de zichtbare instances: draw calls =
// aantal gebruikte geometrieën (tientallen). Culling per instance is er niet (de GPU knipt af); daar staat tegenover
// dat de CPU niet meer per instance een draw call opbouwt.
// Gebruik: createBatchedMesh(...) i.p.v. new THREE.BatchedMesh(...). `?multidraw=0` forceert de terugval,  de BatchedMesh (A/B).

let _multiDraw;
/** true als de browser WEBGL_multi_draw heeft (dan is een echte BatchedMesh 1 draw call per materiaal). */
export function hasMultiDraw() {
  if (_multiDraw !== undefined) return _multiDraw;
  try {
    const force = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('multidraw') : null;
    if (force === '0') return (_multiDraw = false);
    if (force === '1') return (_multiDraw = true); // A/B: echte BatchedMesh ook zonder extensie
    const gl = document.createElement('canvas').getContext('webgl2');
    _multiDraw = !!gl?.getExtension('WEBGL_multi_draw');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { _multiDraw = true; } // onbekend (bv. geen DOM): standaardgedrag van three
  return _multiDraw;
}

/** BatchedMesh als multi_draw er is, anders een InstancedBatch met dezelfde methoden. */
export function createBatchedMesh(maxInstances, maxVertices, maxIndices, material) {
  return hasMultiDraw() ? new THREE.BatchedMesh(maxInstances, maxVertices, maxIndices, material) : new InstancedBatch(maxInstances, material);
}

const START_CAP = 16;
const _m = new THREE.Matrix4();

export class InstancedBatch extends THREE.Group {
  constructor(maxInstances, material) {
    super();
    this.isInstancedBatch = true;
    this.material = material;
    this._p = { castShadow: false, receiveShadow: false, customDepthMaterial: undefined };
    this._geos = [];
    this._cap = Math.max(1, maxInstances | 0);
    this._mats = new Float32Array(this._cap * 16);
    this._cols = new Float32Array(this._cap * 3).fill(1);
    this._geo = new Int32Array(this._cap);
    this._slot = new Int32Array(this._cap);
    this._flags = new Uint8Array(this._cap); // bit 1 = actief, bit 2 = zichtbaar
    this._next = 0;
    this._free = [];
    this._color = false;
  }

  get castShadow() { return this._p?.castShadow ?? false; }
  set castShadow(v) { this._setProp('castShadow', v); }
  get receiveShadow() { return this._p?.receiveShadow ?? false; }
  set receiveShadow(v) { this._setProp('receiveShadow', v); }
  get customDepthMaterial() { return this._p?.customDepthMaterial; }
  set customDepthMaterial(v) { this._setProp('customDepthMaterial', v); }
  _setProp(k, v) { if (!this._p) return; this._p[k] = v; for (const c of this.children) if (v !== undefined) c[k] = v; }

  /** Aantal draw calls dat deze batch nu kost (voor tests/diagnose). */
  get drawCalls() { return this._geos.reduce((n, g) => n + (g.count > 0 ? 1 : 0), 0); }

  addGeometry(geometry) {
    this._geos.push({ geometry, mesh: null, cap: 0, count: 0, owners: [] });
    return this._geos.length - 1;
  }

  addInstance(geometryId) {
    if (!this._geos[geometryId]) throw new Error('InstancedBatch: onbekende geometrie');
    let id;
    if (this._free.length) id = this._free.pop();
    else {
      id = this._next++;
      if (id >= this._cap) this._growStore(id + 1);
    }
    new THREE.Matrix4().toArray(this._mats, id * 16);
    this._cols.fill(1, id * 3, id * 3 + 3);
    this._geo[id] = geometryId;
    this._flags[id] = 3;
    this._attach(id);
    return id;
  }

  deleteInstance(id) {
    if (!(this._flags[id] & 1)) return this;
    this._detachIfDrawn(id);
    this._flags[id] = 0;
    this._free.push(id);
    return this;
  }

  setMatrixAt(id, matrix) {
    matrix.toArray(this._mats, id * 16);
    if (this._drawn(id)) {
      const G = this._geos[this._geo[id]];
      matrix.toArray(G.mesh.instanceMatrix.array, this._slot[id] * 16);
      G.mesh.instanceMatrix.needsUpdate = true;
    }
    return this;
  }

  getMatrixAt(id, target = _m) { return target.fromArray(this._mats, id * 16); }

  setColorAt(id, color) {
    color.toArray(this._cols, id * 3);
    if (!this._color) {
      this._color = true;
      for (const G of this._geos) if (G.mesh) this._ensureColor(G);
    }
    if (this._drawn(id)) {
      const G = this._geos[this._geo[id]];
      color.toArray(G.mesh.instanceColor.array, this._slot[id] * 3);
      G.mesh.instanceColor.needsUpdate = true;
    }
    return this;
  }

  setVisibleAt(id, visible) {
    if (!(this._flags[id] & 1) || !!(this._flags[id] & 2) === !!visible) return this;
    if (visible) { this._flags[id] |= 2; this._attach(id); } else { this._detachIfDrawn(id); this._flags[id] &= ~2; }
    return this;
  }

  setGeometryIdAt(id, geometryId) {
    if (this._geo[id] === geometryId) return this;
    const drawn = this._drawn(id);
    if (drawn) this._detachIfDrawn(id);
    this._geo[id] = geometryId;
    if (drawn) this._attach(id);
    return this;
  }

  _drawn(id) { return (this._flags[id] & 3) === 3; }

  _growStore(min) {
    const cap = Math.max(min, this._cap * 2);
    const grow = (A, n) => { const B = new A.constructor(cap * n); B.set(A); return B; };
    this._mats = grow(this._mats, 16); this._cols = grow(this._cols, 3);
    this._geo = grow(this._geo, 1); this._slot = grow(this._slot, 1); this._flags = grow(this._flags, 1);
    this._cap = cap;
  }

  _ensureColor(G) {
    if (G.mesh.instanceColor && G.mesh.instanceColor.count >= G.cap) return;
    const a = new Float32Array(G.cap * 3).fill(1);
    if (G.mesh.instanceColor) a.set(G.mesh.instanceColor.array.subarray(0, Math.min(a.length, G.mesh.instanceColor.array.length)));
    G.mesh.instanceColor = new THREE.InstancedBufferAttribute(a, 3);
    G.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  }

  _ensureCapacity(G, need) {
    if (G.mesh && need <= G.cap) return;
    const cap = Math.max(START_CAP, G.cap * 2, need);
    const arr = new Float32Array(cap * 16);
    if (!G.mesh) {
      const mesh = new THREE.InstancedMesh(G.geometry, this.material, 1);
      mesh.frustumCulled = false; mesh.count = 0;
      mesh.castShadow = this._p.castShadow; mesh.receiveShadow = this._p.receiveShadow;
      if (this._p.customDepthMaterial) mesh.customDepthMaterial = this._p.customDepthMaterial;
      mesh.name = this.name; mesh.userData.noLift = true; // zelfde gedrag als BatchedMesh: niet door liftStatic
      G.mesh = mesh;
      this.add(mesh);
    } else {
      arr.set(G.mesh.instanceMatrix.array);
      G.mesh.dispose(); // laat de renderer de oude buffers los; de nieuwe worden bij de volgende render aangemaakt
    }
    G.cap = cap;
    G.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(arr, 16);
    G.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (this._color) this._ensureColor(G);
  }

  _attach(id) {
    const G = this._geos[this._geo[id]];
    this._ensureCapacity(G, G.count + 1);
    const s = G.count++;
    G.owners[s] = id; this._slot[id] = s;
    G.mesh.instanceMatrix.array.set(this._mats.subarray(id * 16, id * 16 + 16), s * 16);
    G.mesh.instanceMatrix.needsUpdate = true;
    if (G.mesh.instanceColor) {
      G.mesh.instanceColor.array.set(this._cols.subarray(id * 3, id * 3 + 3), s * 3);
      G.mesh.instanceColor.needsUpdate = true;
    }
    G.mesh.count = G.count;
    G.mesh.visible = true;
  }

  _detachIfDrawn(id) {
    if (!this._drawn(id)) return;
    const G = this._geos[this._geo[id]], s = this._slot[id], last = G.count - 1;
    if (s !== last) {
      const mv = G.owners[last];
      const ma = G.mesh.instanceMatrix.array;
      ma.copyWithin(s * 16, last * 16, last * 16 + 16);
      if (G.mesh.instanceColor) G.mesh.instanceColor.array.copyWithin(s * 3, last * 3, last * 3 + 3);
      G.owners[s] = mv; this._slot[mv] = s;
    }
    G.owners.length = last;
    G.count = last;
    G.mesh.count = last;
    G.mesh.visible = last > 0;
    G.mesh.instanceMatrix.needsUpdate = true;
    if (G.mesh.instanceColor) G.mesh.instanceColor.needsUpdate = true;
  }
}
