// Eenvoudige Nederlandse haltepaal (stalen paal, gele bord met zwarte rand en "H"-balk) voor GTFS-haltes zonder bushokje.
// Eén InstancedMesh met vertexkleuren: +1 draw call.
import * as THREE from 'three';
import { MASS } from './lib/softHit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundY as surfaceY } from './lib/surface.js';
import { signAtlas, SIGN_COLS } from './props.js';
import { createFallGroup, createVertexTilt } from './lib/breakable.js';

const box = (w, h, d, x, y, z, colour) => {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z), c = new THREE.Color(colour);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};

export function haltePaalGeometry() {
  // lokaal: bord in het xy-vlak, kijkt langs de weg (±z-normaal komt via yaw haaks op de rijrichting terecht)
  return mergeGeometries([
    box(0.08, 3.0, 0.08, 0, 1.5, 0, '#6b7075'),
    box(0.5, 0.62, 0.03, 0, 2.7, 0, '#111111'),          // zwarte rand
    box(0.44, 0.56, 0.036, 0, 2.7, 0, '#f2c500'),        // geel bord
    box(0.28, 0.06, 0.04, 0, 2.7, 0, '#111111'),         // "H"-dwarsbalk
    box(0.06, 0.3, 0.04, -0.11, 2.7, 0, '#111111'), box(0.06, 0.3, 0.04, 0.11, 2.7, 0, '#111111'),
  ]);
}

/**
 * Palen met naambord (haltenaam + lijnen uit GTFS, zelfde atlasopzet als de abri's): paal-mesh + bord-mesh (+2 draw calls).
 * @param {{x:number,z:number,yaw:number,name?:string,board?:object[]}[]} palen
 * @returns {THREE.Group|null}
 */
export function createHaltePalen(palen) {
  if (!palen.length) return null;
  const group = new THREE.Group(); group.name = 'haltepalen';
  const paal = paalMesh(palen);
  group.add(paal);
  const sign = bordMesh(palen);
  if (sign) group.add(sign);
  // omrijdbaar: paal en bord kantelen samen om de voet; botsing met een eigen polygoon per paal
  const polys = palen.map((p) => { const r = 0.2, ring = [[p.x - r, p.z - r], [p.x + r, p.z - r], [p.x + r, p.z + r], [p.x - r, p.z + r]]; ring.push(ring[0]); return ring; });
  const tilt = sign ? createVertexTilt(sign.geometry.attributes.position.array) : null;
  const per = sign ? sign.geometry.attributes.position.count / palen.length : 0;
  const base = palen.map((p) => [p.x, surfaceY(p.x, p.z), p.z]);
  palen.forEach((_, i) => tilt?.add(i, i * per, per, base[i]));
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const place = (i, angle = 0, dir = null) => {
    q.setFromAxisAngle(up, palen[i].yaw);
    if (angle) { q2.setFromAxisAngle(v.set(dir.z, 0, -dir.x), angle); q2.multiply(q); q.copy(q2); tilt?.apply(i, angle, dir); } else tilt?.restore(i);
    paal.setMatrixAt(i, m.compose(v.fromArray(base[i]), q, one));
  };
  const fall = createFallGroup(palen.length, { place, touch: () => { paal.instanceMatrix.needsUpdate = true; if (sign) sign.geometry.attributes.position.needsUpdate = true; }, polys, mass: MASS.paal });
  group.userData.fall = fall;
  group.userData.collisionPolygons = polys;
  return group;
}

function paalMesh(palen) {
  const mesh = new THREE.InstancedMesh(haltePaalGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.4 }), palen.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  palen.forEach((p, i) => {
    // bord haaks op de rijrichting (de weggebruiker kijkt langs de weg naar het bord): yaw = rijrichting → bordnormaal = rijrichting
    q.setFromAxisAngle(up, p.yaw);
    m.compose(new THREE.Vector3(p.x, surfaceY(p.x, p.z), p.z), q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
  });
  mesh.name = 'haltepaal-palen';
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** Bordquads (1,0 x 0,5 m, beide kanten) op de paal, uv naar de cel van de paal in de atlas. */
function bordMesh(palen) {
  const rows = Math.ceil(palen.length / SIGN_COLS), atlas = signAtlas(palen.map((p) => ({ name: p.name || 'Bushalte', board: p.board ?? [] })), rows);
  const geos = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  palen.forEach((p, i) => {
    const col = i % SIGN_COLS, row = Math.floor(i / SIGN_COLS);
    const u0 = col / SIGN_COLS, u1 = (col + 1) / SIGN_COLS, v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows;
    q.setFromAxisAngle(up, p.yaw);
    m.compose(new THREE.Vector3(p.x, surfaceY(p.x, p.z), p.z), q, new THREE.Vector3(1, 1, 1));
    for (const back of [false, true]) {
      const g = new THREE.PlaneGeometry(1.0, 0.5);
      if (back) g.rotateY(Math.PI);
      g.translate(0, 2.05, back ? -0.045 : 0.045);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) ? u1 : u0, uv.getY(k) ? v1 : v0);
      geos.push(g.applyMatrix4(m));
    }
  });
  const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: atlas ?? null, color: atlas ? '#ffffff' : '#f5c400', roughness: 0.6 }));
  mesh.name = 'haltepaal-borden';
  mesh.frustumCulled = false;
  return mesh;
}
