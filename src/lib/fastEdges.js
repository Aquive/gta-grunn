import * as THREE from 'three';

// Snellere THREE.EdgesGeometry met exact dezelfde uitvoer (zelfde randen, zelfde volgorde, zelfde getallen).
// three bouwt per driehoek zes string-sleutels en zoekt die op in een gewoon object; voor de gevelmeshes van de
// hele stad (honderdduizenden driehoeken) kost dat bij het laden honderden ms. Hier krijgt elk afgerond hoekpunt
// één keer een nummer en is een rand een getal (id0 · 2^26 + id1) in een Map. Map en object behouden allebei de
// invoegvolgorde, dus de restlus geeft de randen in dezelfde volgorde als three.

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
const SHIFT = 67108864; // 2^26

export class FastEdgesGeometry extends THREE.EdgesGeometry {
  constructor(geometry = null, thresholdAngle = 1) {
    super(null, thresholdAngle);
    this.parameters.geometry = geometry;
    if (geometry === null) return;
    const precision = Math.pow(10, 4);
    const thresholdDot = Math.cos(THREE.MathUtils.DEG2RAD * thresholdAngle);
    const indexAttr = geometry.getIndex();
    const positionAttr = geometry.getAttribute('position');
    const indexCount = indexAttr ? indexAttr.count : positionAttr.count;
    // afgeronde positie → nummer (eerste keer gezien = volgend nummer), via een open-adressering-hashtabel op de
    // drie afgeronde getallen; posities met NaN (string-gelijkheid "NaN" in three) via een kleine string-Map.
    let cap = 1024;
    while (cap < indexCount * 2) cap *= 2;
    const keys = new Float64Array(cap * 3), slotId = new Int32Array(cap).fill(-1);
    const nanIds = new Map();
    let nextId = 0;
    const idOf = (v) => {
      const x = Math.round(v.x * precision), y = Math.round(v.y * precision), z = Math.round(v.z * precision);
      if (x !== x || y !== y || z !== z) {
        const key = `${x},${y},${z}`;
        let id = nanIds.get(key);
        if (id === undefined) { id = nextId++; nanIds.set(key, id); }
        return id;
      }
      let h = (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(z | 0, 83492791)) & (cap - 1);
      for (;;) {
        const id = slotId[h];
        if (id < 0) { slotId[h] = nextId; keys[h * 3] = x; keys[h * 3 + 1] = y; keys[h * 3 + 2] = z; return nextId++; }
        if (keys[h * 3] === x && keys[h * 3 + 1] === y && keys[h * 3 + 2] === z) return id;
        h = (h + 1) & (cap - 1);
      }
    };
    const edgeData = new Map();
    const vertices = [];
    const idx = [0, 0, 0], h = [0, 0, 0], tri = [_a, _b, _c];
    for (let i = 0; i < indexCount; i += 3) {
      if (indexAttr) { idx[0] = indexAttr.getX(i); idx[1] = indexAttr.getX(i + 1); idx[2] = indexAttr.getX(i + 2); }
      else { idx[0] = i; idx[1] = i + 1; idx[2] = i + 2; }
      _a.fromBufferAttribute(positionAttr, idx[0]);
      _b.fromBufferAttribute(positionAttr, idx[1]);
      _c.fromBufferAttribute(positionAttr, idx[2]);
      THREE.Triangle.getNormal(_a, _b, _c, _n);
      h[0] = idOf(_a); h[1] = idOf(_b); h[2] = idOf(_c);
      if (h[0] === h[1] || h[1] === h[2] || h[2] === h[0]) continue; // ontaarde driehoek
      for (let j = 0; j < 3; j++) {
        const jNext = (j + 1) % 3;
        const v0 = tri[j], v1 = tri[jNext];
        const hash = h[j] * SHIFT + h[jNext], reverseHash = h[jNext] * SHIFT + h[j];
        const rev = edgeData.get(reverseHash);
        if (rev) {
          if (_n.dot(rev.normal) <= thresholdDot) vertices.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z);
          edgeData.set(reverseHash, null);
        } else if (!edgeData.has(hash)) {
          edgeData.set(hash, { index0: idx[j], index1: idx[jNext], normal: _n.clone() });
        }
      }
    }
    for (const e of edgeData.values()) {
      if (!e) continue;
      _a.fromBufferAttribute(positionAttr, e.index0);
      _b.fromBufferAttribute(positionAttr, e.index1);
      vertices.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z);
    }
    this.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  }
}
