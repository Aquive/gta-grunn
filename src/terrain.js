import * as THREE from 'three';
import { getLiftField } from './lib/surface.js';
import { liftTriangles, slopeNormals } from './lib/liftGeometry.js';
import { createWaterIndex, rampGroundTriangles } from './lib/rampGround.js';
import { GROUND } from './layers.js';

/**
 * Brugopritten in de scène (lib/ramps.js levert het hoogteveld, lib/surface.js maakt het de enige grondhoogte).
 *
 * - buildRampGround: grondlap (1 draw call) over de opritten, alleen boven land (roosterpunten in het water schuiven
 *   naar de kade), met hetzelfde materiaal als het grondvlak.
 * - liftStatic: legt bestaande statische geometrie op het veld. Platte, laag-bij-de-grondse meshes (wegen, stoepen,
 *   markeringen, pleinen, groen, BGT-vlakken, de rijgrens …) worden waar nodig fijner verdeeld en per vertex
 *   opgetild; InstancedMesh-objecten (lantaarns, bomen, banken, paaltjes …) schuiven per instantie mee, ook als ze
 *   later opnieuw gezet worden (omvallende lantaarn). Gebouwen en wat al op surfaceY staat blijven ongemoeid.
 */

/** Grondlap boven de opritten; null zonder opritten. */
export function buildRampGround(city, material) {
  const field = getLiftField();
  if (!field.zones.length) return null;
  const pos = rampGroundTriangles(field.zones, field.lift, createWaterIndex(city.water ?? []), { cell: 2, y0: GROUND });
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.name = 'oprit-grond';
  m.receiveShadow = true;
  m.renderOrder = -1; // als het grondvlak: na de grond-uitsparing (world.js)
  m.userData.noLift = true;
  return m;
}

const tmp = new THREE.Matrix4();

/** Laat de instanties van `mesh` het veld volgen: nu en bij elke latere setMatrixAt. */
function liftInstances(mesh, lift) {
  if (mesh.userData.lifted) return 0;
  mesh.userData.lifted = true;
  const set = mesh.setMatrixAt.bind(mesh);
  mesh.setMatrixAt = (i, m) => {
    tmp.copy(m);
    const e = tmp.elements;
    e[13] += lift(e[12], e[14]);
    set(i, tmp);
  };
  let n = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, tmp);
    const e = tmp.elements, dy = lift(e[12], e[14]);
    if (!dy) continue;
    e[13] += dy;
    set(i, tmp);
    n++;
  }
  if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere?.(); mesh.computeBoundingBox?.(); }
  return n;
}

/** Til de vertices van een gewone mesh op (met onderverdeling binnen de zones). */
function liftMesh(mesh, field, maxEdge) {
  let geo = mesh.geometry;
  if (geo.userData?.lifted) return 0;
  if (geo.index) geo = geo.toNonIndexed();
  const pos = geo.attributes.position;
  if (!pos || pos.itemSize !== 3) return 0;
  const attrs = {};
  for (const [name, a] of Object.entries(geo.attributes)) {
    if (name === 'position' || a.isInterleavedBufferAttribute) continue;
    attrs[name] = { array: a.array, itemSize: a.itemSize, normalized: a.normalized, ctor: a.array.constructor };
  }
  const res = liftTriangles(pos.array, attrs, field.lift, field.touches, maxEdge);
  if (!res.changed) return 0;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(res.pos, 3));
  for (const [name, a] of Object.entries(res.attrs)) {
    const src = attrs[name];
    const arr = src.ctor === Float32Array ? a.array : src.ctor.from(a.array, (v) => (Number.isInteger(v) ? v : Math.round(v)));
    out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, src.normalized));
  }
  if (out.attributes.normal) slopeNormals(out.attributes.position.array, out.attributes.normal.array);
  out.userData = { ...geo.userData, lifted: true };
  out.computeBoundingSphere();
  out.computeBoundingBox();
  if (mesh.geometry !== geo) geo.dispose();
  mesh.geometry.dispose();
  mesh.geometry = out;
  return 1;
}

/**
 * Leg alle statische grondobjecten onder `root` op het oprit-veld.
 * opts.maxHeight: gewone meshes alleen als hun geometrie niet hoger reikt dan dit (m; gebouwen vallen af).
 */
export function liftStatic(root, { maxHeight = 1.5, minY = -0.5, maxEdge = 2 } = {}) {
  const field = getLiftField();
  const stats = { meshes: 0, instanced: 0, instances: 0 };
  if (!field.zones.length || !root) return stats;
  root.updateMatrixWorld?.(true);
  root.traverse((o) => {
    if (o.userData?.noLift) return;
    if (o.isInstancedMesh) {
      const n = liftInstances(o, field.lift);
      if (n) { stats.instanced++; stats.instances += n; }
      return;
    }
    if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh) return;
    // alleen meshes zonder eigen transformatie (wereldcoördinaten in de geometrie)
    if (!o.matrixWorld.equals(IDENTITY)) return;
    const geo = o.geometry;
    if (!geo?.attributes?.position || geo.groups?.length || Array.isArray(o.material)) return;
    if (Object.values(geo.attributes).some((a) => a.isInterleavedBufferAttribute)) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (bb.max.y > maxHeight || bb.min.y < minY) return;
    stats.meshes += liftMesh(o, field, maxEdge);
  });
  return stats;
}
const IDENTITY = new THREE.Matrix4();
