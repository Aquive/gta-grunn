// Eenvoudige Nederlandse haltepaal (stalen paal, gele bord met zwarte rand en "H"-balk) voor GTFS-haltes zonder bushokje.
// Eén InstancedMesh met vertexkleuren: +1 draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';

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

/** @param {{x:number,z:number,yaw:number}[]} palen */
export function createHaltePalen(palen) {
  if (!palen.length) return null;
  const mesh = new THREE.InstancedMesh(haltePaalGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.4 }), palen.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  palen.forEach((p, i) => {
    // bord haaks op de rijrichting (de weggebruiker kijkt langs de weg naar het bord): yaw = rijrichting → bordnormaal = rijrichting
    q.setFromAxisAngle(up, p.yaw);
    m.compose(new THREE.Vector3(p.x, surfaceY(p.x, p.z), p.z), q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
  });
  mesh.name = 'haltepalen';
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
