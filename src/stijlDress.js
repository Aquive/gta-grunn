// Dress van de gevelstijlen (?stijl=1, lib/gevelStijl.js + lib/stijlDress.js; naar Volta, MIT, Copyright (c) 2026
// jcllobet): dorpels, lateien, strekken, ankers, kroonlijsten, banden en puilijsten als dozen op exact de shaderindeling.
// Eén InstancedMesh (+1 draw call, geen schaduw-pass): alleen de dozen binnen DRESS_RADIUS van de camera staan in de
// buffer (opnieuw gekozen na DRESS_STEP m), en hun diepte vloeit tussen DRESS_FADE en DRESS_FAR weg tot een vlak dat de
// shader al net zo schildert: geen verspringing. Hoogtes volgen liftBuildings via setMatrixAt (terrain.js).
import * as THREE from 'three';
import { STIJL_BY_ID, H } from './lib/gevelStijl.js';
import {
  makeFront, boxesToWorld, bucketInstances, nearCells, INST, DRESS_FADE, DRESS_FAR, DRESS_MIN_DEPTH, DRESS_RADIUS, DRESS_STEP, DRESS_CELL,
} from './lib/stijlDress.js';
import { facadeHex, registerLitMaterial } from './materials.js';
import { frameHex } from './lib/facadeStyleData.js';

/** Bovengrens van de instancebuffer (dichtstbijzijnde cellen eerst). */
export const DRESS_CAP = 24000;

/** Eenheidsdoos x, y ∈ [−½, ½], z ∈ [0, 1] zonder achterkant (5 vlakken, 10 driehoeken). */
function unitBox() {
  const P = [], N = [], I = [];
  const quad = (a, b, c, d, n) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) N.push(...n); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  quad([-0.5, -0.5, 1], [0.5, -0.5, 1], [0.5, 0.5, 1], [-0.5, 0.5, 1], [0, 0, 1]); // voor
  quad([-0.5, 0.5, 1], [0.5, 0.5, 1], [0.5, 0.5, 0], [-0.5, 0.5, 0], [0, 1, 0]); // boven
  quad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, -0.5, 1], [-0.5, -0.5, 1], [0, -1, 0]); // onder
  quad([-0.5, -0.5, 0], [-0.5, -0.5, 1], [-0.5, 0.5, 1], [-0.5, 0.5, 0], [-1, 0, 0]); // links
  quad([0.5, -0.5, 1], [0.5, -0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 1], [1, 0, 0]); // rechts
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}

function dressMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.name = 'gevelstijl-dress';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{ // diepte vloeit weg met de afstand (lib/stijlDress.js dressDepth): ver weg tekent de shader hetzelfde vlak
  vec3 sdC = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float sdT = clamp((distance(sdC.xz, cameraPosition.xz) - ${DRESS_FADE.toFixed(1)}) / ${(DRESS_FAR - DRESS_FADE).toFixed(1)}, 0.0, 1.0);
  float sdZ = max(length(instanceMatrix[2].xyz), 1e-4);
  transformed.z *= clamp(max(1.0 - sdT * sdT * (3.0 - 2.0 * sdT), ${DRESS_MIN_DEPTH.toFixed(3)} / sdZ), 0.0, 1.0);
  // voorbij DRESS_FAR schildert de gevelshader hetzelfde vlak: doos weg (nul-oppervlak, geen fragmenten)
  if (sdT >= 1.0) transformed = vec3(0.0);
}`);
  };
  m.customProgramCacheKey = () => 'gevelstijl-dress-v2';
  registerLitMaterial(m);
  return m;
}

/**
 * Dress van alle stijlpanden (b.stF uit facadegen, b.sr.gs uit straatref.js). Gebakken panden en landmarks niet.
 * @returns {{mesh: THREE.InstancedMesh|null, stats: object}}
 */
export function buildStijlDress(city) {
  const t0 = performance.now();
  const stats = { fronts: 0, boxes: 0, cells: 0, inBuffer: 0, restreams: 0, ms: 0, perStijl: {} };
  const chunks = [];
  const DBG = typeof location !== 'undefined' && /[?&]stijldbg=1/.test(location.search) ? (globalThis.__stijlDbg = []) : null; // alleen onderzoek
  // ?stijldress=0: alleen de shaderlaag (Volta 'shader'-blik: de verre versie moet er alleen ook goed uitzien)
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('stijldress') === '0') return { mesh: null, stats };
  for (const b of city.buildings ?? []) for (const rec of b.stF ?? []) { // elke straatzijde (hoekpanden: ook de zijgevel)
    const gs = b.sr?.gs;
    if (!gs || b.pand3d || b.landmark) continue;
    const st = STIJL_BY_ID[gs];
    if (!st?.dress) continue;
    const id = String(b.id);
    const f = makeFront(rec, { wall: facadeHex(b), frame: frameHex(b.ps), seed: id, base: id, band: b.sr.gsBand ?? null });
    st.dress(f, H);
    if (b.sr.gsPlint) STIJL_BY_ID[b.sr.gsPlint]?.dress(f, H);
    if (!f.out.length) continue;
    const arr = boxesToWorld(rec.plane, f.out);
    chunks.push(arr);
    if (DBG) { let y1 = -1e9, y0 = 1e9; for (let q = 0; q < arr.length; q += INST) { y1 = Math.max(y1, arr[q + 10] + arr[q + 4] / 2); y0 = Math.min(y0, arr[q + 10] - arr[q + 4] / 2); } DBG.push({ id, gs, plint: b.sr.gsPlint ?? null, gType: rec.gType, style: rec.style, mid: rec.plane.mid, n: [rec.plane.nx, rec.plane.nz], len: rec.plane.len, eave: rec.plane.eave, top: rec.plane.top, h: b.height, L: rec.L, y0, y1, boxes: arr.length / INST }); }
    stats.fronts++; stats.boxes += arr.length / INST;
    stats.perStijl[gs] = (stats.perStijl[gs] ?? 0) + arr.length / INST;
  }
  if (!stats.boxes) { stats.ms = Math.round(performance.now() - t0); return { mesh: null, stats }; }
  const grid = bucketInstances(chunks);
  stats.cells = grid.size;
  const cap = Math.min(DRESS_CAP, stats.boxes);
  const mesh = new THREE.InstancedMesh(unitBox(), dressMaterial(), cap);
  mesh.name = 'gevelstijl-dress';
  mesh.count = 0;
  mesh.frustumCulled = false; // de buffer wisselt met de camera; de omhullende bol klopt dan niet (CLAUDE.md)
  mesh.castShadow = false; mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  const m4 = new THREE.Matrix4(), e = m4.elements, col = mesh.instanceColor.array;
  let cx = Infinity, cz = Infinity;
  const fill = (x, z) => {
    let n = 0;
    for (const k of nearCells(x, z, DRESS_RADIUS, DRESS_CELL)) {
      const arr = grid.get(k);
      if (!arr) continue;
      for (let q = 0; q < arr.length && n < cap; q += INST, n++) {
        e[0] = arr[q]; e[1] = arr[q + 1]; e[2] = arr[q + 2]; e[3] = 0;
        e[4] = arr[q + 3]; e[5] = arr[q + 4]; e[6] = arr[q + 5]; e[7] = 0;
        e[8] = arr[q + 6]; e[9] = arr[q + 7]; e[10] = arr[q + 8]; e[11] = 0;
        e[12] = arr[q + 9]; e[13] = arr[q + 10]; e[14] = arr[q + 11]; e[15] = 1;
        mesh.setMatrixAt(n, m4); // via de lift-filter van liftBuildings (terrain.js) als die er is
        col[n * 3] = arr[q + 12]; col[n * 3 + 1] = arr[q + 13]; col[n * 3 + 2] = arr[q + 14];
      }
      if (n >= cap) break;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    stats.inBuffer = n; stats.restreams++;
  };
  /** Camera (xz) → buffer bijwerken na DRESS_STEP m; ook aangeroepen vanuit onBeforeRender. */
  mesh.userData.update = (x, z) => {
    if (Math.hypot(x - cx, z - cz) < DRESS_STEP) return false;
    cx = x; cz = z; fill(x, z);
    return true;
  };
  mesh.onBeforeRender = (renderer, scene, camera) => {
    // ook de waterspiegel-camera komt hier langs: die staat op dezelfde x/z, dus zelfde keuze (geen heen-en-weer)
    const me = camera.matrixWorld.elements;
    mesh.userData.update(me[12], me[14]);
  };
  stats.ms = Math.round(performance.now() - t0);
  return { mesh, stats };
}
