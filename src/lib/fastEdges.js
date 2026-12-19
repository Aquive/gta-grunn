import * as THREE from 'three';

// Snellere THREE.EdgesGeometry met exact dezelfde uitvoer (zelfde randen, zelfde volgorde, zelfde getallen).
// three bouwt per driehoek zes string-sleutels en zoekt die op in een gewoon object; voor de gevelmeshes van de
// hele stad (honderdduizenden driehoeken) kost dat bij het laden honderden ms. Hier krijgt elk afgerond hoekpunt
// één keer een nummer en een rand (id0, id1) een volgnummer in een eigen hashtabel (getypte arrays, geen object per
// rand). Volgnummers lopen in invoegvolgorde, net als three's object, dus de restlus geeft dezelfde volgorde.

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();

/**
 * `faceNormals: true` voegt per hoekpunt de attributen `edgeFaceA` en `edgeFaceB` toe (Int8, genormaliseerd): de
 * normalen van de twee vlakken aan de rand (open rand: twee keer dezelfde). Daarmee kan de lijnshader (depth.js
 * `hideBackEdges`) een rand weglaten als beide vlakken van de camera af kijken: van binnen in een pand (vrije camera,
 * ansichtkaart, camera door een gevel) staan de muren met FrontSide niet in de dieptebuffer en prikten de hoeklijnen
 * als losse zwarte (stippel)lijnen door het beeld. Posities en volgorde blijven gelijk aan three's EdgesGeometry.
 */
export class FastEdgesGeometry extends THREE.EdgesGeometry {
  constructor(geometry = null, thresholdAngle = 1, { faceNormals = false } = {}) {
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
    // Randen: eigen hashtabel op het paar (id0, id1) i.p.v. een Map met een object + Vector3-kloon per rand. Een rand
    // krijgt bij de eerste keer een volgnummer (= invoegvolgorde van three's object); `live` 1 = open, 0 = al gekoppeld.
    let ecap = 1024;
    while (ecap < indexCount * 2) ecap *= 2;
    const eslot = new Int32Array(ecap).fill(-1);
    let n0 = new Int32Array(1024), n1 = new Int32Array(1024), i0 = new Int32Array(1024), i1 = new Int32Array(1024);
    let nrm = new Float64Array(3072), live = new Uint8Array(1024), nEdges = 0;
    const growEdges = () => {
      const g = (a) => { const b = new a.constructor(a.length * 2); b.set(a); return b; };
      n0 = g(n0); n1 = g(n1); i0 = g(i0); i1 = g(i1); nrm = g(nrm); live = g(live);
    };
    const findEdge = (a, b) => { // slot in eslot voor (a, b): bevat het volgnummer of -1
      let s = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & (ecap - 1);
      for (;;) {
        const e = eslot[s];
        if (e < 0 || (n0[e] === a && n1[e] === b)) return s;
        s = (s + 1) & (ecap - 1);
      }
    };
    const vertices = [], faces = faceNormals ? [[], []] : null;
    const q = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
    const pushFaces = (ax, ay, az, bx, by, bz) => { // beide hoekpunten van de rand
      const A = [q(ax), q(ay), q(az)], B = [q(bx), q(by), q(bz)];
      faces[0].push(...A, ...A); faces[1].push(...B, ...B);
    };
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
        const rs = findEdge(h[jNext], h[j]), re = eslot[rs];
        if (re >= 0 && live[re]) { // three: edgeData[reverseHash] bestaat en is niet null
          if (_n.x * nrm[re * 3] + _n.y * nrm[re * 3 + 1] + _n.z * nrm[re * 3 + 2] <= thresholdDot) {
            vertices.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z);
            if (faces) pushFaces(_n.x, _n.y, _n.z, nrm[re * 3], nrm[re * 3 + 1], nrm[re * 3 + 2]);
          }
          live[re] = 0;
        } else {
          const fs = findEdge(h[j], h[jNext]);
          if (eslot[fs] < 0) { // three: `!(hash in edgeData)`
            if (nEdges === live.length) growEdges();
            const e = nEdges++;
            eslot[fs] = e; n0[e] = h[j]; n1[e] = h[jNext]; i0[e] = idx[j]; i1[e] = idx[jNext];
            nrm[e * 3] = _n.x; nrm[e * 3 + 1] = _n.y; nrm[e * 3 + 2] = _n.z; live[e] = 1;
          }
        }
      }
    }
    for (let e = 0; e < nEdges; e++) {
      if (!live[e]) continue;
      _a.fromBufferAttribute(positionAttr, i0[e]);
      _b.fromBufferAttribute(positionAttr, i1[e]);
      vertices.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z);
      if (faces) pushFaces(nrm[e * 3], nrm[e * 3 + 1], nrm[e * 3 + 2], nrm[e * 3], nrm[e * 3 + 1], nrm[e * 3 + 2]);
    }
    this.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    if (faces) {
      this.setAttribute('edgeFaceA', new THREE.BufferAttribute(new Int8Array(faces[0]), 3, true));
      this.setAttribute('edgeFaceB', new THREE.BufferAttribute(new Int8Array(faces[1]), 3, true));
    }
  }
}
