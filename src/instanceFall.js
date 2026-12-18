import * as THREE from 'three';
import { createFallGroup } from './lib/breakable.js';

// Omrijden voor objecten die al als instance in een InstancedMesh/BatchedMesh staan (banken, containers, fietsen,
// kramen, abri's, zuilen, ...): kantelt de bestaande instance-matrices om een voetpunt, zonder extra draw calls.
// Originele matrices worden pas bij de eerste klap gelezen (na liftStatic/cellCull) en bij reset teruggezet.
// liftStatic (terrain.js) en cellCull hangen een matrixfilter aan setMatrixAt (tilt e[13] op met het oprit-veld); dat
// wordt hier eerst van de gelezen matrix afgehaald, zodat het niet dubbel telt.

const _m = new THREE.Matrix4(), _f = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _ti = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _ax = new THREE.Vector3();

/** Matrix zonder de lift-filters van `mesh` (terrain.js liftInstances / cellCull). */
export function unfilter(mesh, m) {
  const fl = mesh.userData?.matrixFilters;
  if (!fl?.length) return m;
  _f.copy(m);
  for (const f of fl) f(_f);
  m.elements[13] -= _f.elements[13] - m.elements[13];
  return m;
}

/**
 * @param {object} o
 * @param {Array<Array<[object, number]>>} o.parts per object de instances [mesh, index] die meekantelen
 * @param {number[][]} [o.polys] botsingspolygonen (index = object)
 * @param {number} [o.mass] kg (lib/softHit.js)
 * @param {number[]} [o.drop] per object: hoogte (m) van de voet onder de oorsprong van de eerste instance (bv. fietsframe 0,55)
 * @param {number} [o.maxAngle] eindhoek als fractie van de standaard (1 = plat), bv. 0.35 voor een zwaar object dat scheef zakt
 * @param {(i:number, fallen:boolean) => void} [o.onFall] extra (poster weg, glas weg, ...)
 */
export function createInstanceFall({ parts, polys = null, mass = 0, drop = null, maxAngle = 1, onFall = null }) {
  const orig = new Array(parts.length).fill(null); // per object: [Matrix4 per part]
  const pivot = new Array(parts.length).fill(null);
  const dirty = new Set();
  const place = (i, angle = 0, dir = null) => {
    const list = parts[i];
    if (!orig[i]) {
      if (!angle) return; // nog nooit omgevallen: niets terug te zetten
      orig[i] = list.map(([mesh, k]) => unfilter(mesh, mesh.getMatrixAt(k, new THREE.Matrix4())));
      const e = orig[i][0].elements;
      pivot[i] = [e[12], e[13] - (drop?.[i] ?? 0), e[14]];
    }
    const [px, py, pz] = pivot[i];
    if (angle) {
      _q.setFromAxisAngle(_ax.set(dir.z, 0, -dir.x), angle * maxAngle);
      _r.makeRotationFromQuaternion(_q);
      _t.makeTranslation(px, py, pz); _ti.makeTranslation(-px, -py, -pz);
      _r.premultiply(_t).multiply(_ti);
    }
    list.forEach(([mesh, k], j) => {
      if (angle) _m.multiplyMatrices(_r, orig[i][j]); else _m.copy(orig[i][j]);
      mesh.setMatrixAt(k, _m);
      dirty.add(mesh);
    });
    onFall?.(i, !!angle);
  };
  const touch = () => {
    for (const m of dirty) if (m.isInstancedMesh) m.instanceMatrix.needsUpdate = true;
    dirty.clear();
  };
  return createFallGroup(parts.length, { place, touch, polys, mass });
}

/**
 * Grote bomen: blijven staan, maar schudden na een klap (gedempte zwaai om de voet, ~1,5 s). Zelfde instances als
 * createInstanceFall. kick(i, dx, dz) start de zwaai van de auto af; step(dt) per frame; reset() zet alles recht.
 */
export function createInstanceWobble({ parts, amp = 0.14 }) {
  const orig = new Array(parts.length).fill(null), pivot = new Array(parts.length).fill(null);
  const active = new Map(); // i → {t, dx, dz}
  const dirty = new Set();
  const set = (i, angle, dx, dz) => {
    const list = parts[i];
    if (!orig[i]) {
      orig[i] = list.map(([mesh, k]) => unfilter(mesh, mesh.getMatrixAt(k, new THREE.Matrix4())));
      const e = orig[i][0].elements; pivot[i] = [e[12], e[13], e[14]];
    }
    const [px, py, pz] = pivot[i];
    if (angle) {
      _q.setFromAxisAngle(_ax.set(dz, 0, -dx), angle);
      _r.makeRotationFromQuaternion(_q);
      _t.makeTranslation(px, py, pz); _ti.makeTranslation(-px, -py, -pz);
      _r.premultiply(_t).multiply(_ti);
    }
    list.forEach(([mesh, k], j) => { if (angle) _m.multiplyMatrices(_r, orig[i][j]); else _m.copy(orig[i][j]); mesh.setMatrixAt(k, _m); dirty.add(mesh); });
  };
  const flush = () => { for (const m of dirty) if (m.isInstancedMesh) m.instanceMatrix.needsUpdate = true; dirty.clear(); };
  return {
    kick(i, dx, dz) { if (i >= 0 && i < parts.length && (dx || dz)) active.set(i, { t: 0, dx, dz }); },
    step(dt) {
      if (!active.size) return;
      for (const [i, w] of active) {
        w.t += dt;
        const done = w.t > 1.6;
        set(i, done ? 0 : amp * Math.exp(-w.t * 2.6) * Math.cos(w.t * 9), w.dx, w.dz);
        if (done) active.delete(i);
      }
      flush();
    },
    reset() { for (const i of active.keys()) set(i, 0, 0, 0); active.clear(); flush(); },
  };
}
