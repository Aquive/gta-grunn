import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Rekwisieten van de voetgangers in één InstancedMesh (1 draw call): kinderwagen, rollator, hond (5 rassen via
// niet-uniforme schaal + vachtkleur, hang- of staoren) en hondenlijn. De geometrie bevat alle soorten; elke instance
// toont alleen zijn eigen soort (de rest ontaardt in de vertexshader). Hondenpoten lopen in draf (diagonale paren)
// op een fase die meegroeit met de afgelegde weg, de staart kwispelt op de tijd. Geen schaduw (budget).

export const PROP_KIND = { stroller: 1, rollator: 2, dog: 3, leash: 4 };
const LEG = { FL: 1, FR: 2, HL: 3, HR: 4, tail: 5, earDrop: 6, earUp: 7, wheel: 8 };

/** Afgelegde weg (m, wereld, met teken: negatief = achteruit) → nieuwe wielfase (m in modelruimte, gewikkeld); wielhoek = fase / straal. Sprongen (≥1 m) tellen niet. */
export function advanceWheelPhase(phase, moved, scale = 1) {
  if (!(Math.abs(moved) < 1) || !(scale > 0)) return phase;
  return (((phase + moved / scale) % 1000) + 1000) % 1000;
}
/** Verplaatsing (dx, dz) langs de kijkrichting van het model (heading h: vooruit = (sin h, −cos h)); negatief bij achteruit. */
export const signedAlong = (dx, dz, h) => dx * Math.sin(h) - dz * Math.cos(h);
export const wheelAngle = (phase, radius) => phase / radius;

const c3 = (hex) => new THREE.Color(hex);
/** Zet soort, kleur, tint (1 = vermenigvuldigen met de instancekleur), poot/oor en draaipunt (y, z) op een geometrie. */
function tag(geo, kind, hex, { tint = 0, leg = 0, pivot = [0, 0] } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const n = g.attributes.position.count, col = c3(hex);
  const fill = (k, vals) => { const a = new Float32Array(n * vals.length); for (let i = 0; i < n; i++) a.set(vals, i * vals.length); g.setAttribute(k, new THREE.BufferAttribute(a, vals.length)); };
  fill('color', [col.r, col.g, col.b]);
  fill('aKind', [kind]); fill('aTint', [tint]); fill('aLeg', [leg]); fill('aPivot', pivot);
  return g;
}
const Y = new THREE.Vector3(0, 1, 0);
function cyl(a, b, r, n = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r, r, len, n).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, B.clone().sub(A).normalize()));
  return g.translate(A.x, A.y, A.z);
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const ell = (rx, ry, rz, x, y, z, w = 8, h = 6) => new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z);
const wheel = (r, x, y, z, w = 0.04) => new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2).translate(x, y, z);
/** Wiel + spaken (twee kruisende latjes iets breder dan de band, zodat de draaiing zichtbaar is); alles draait om (y, z). */
function spinWheel(out, K, r, x, y, z, w = 0.04) {
  out.push(tag(wheel(r, x, y, z, w), K, '#1a1a1c', { leg: LEG.wheel, pivot: [y, z] }));
  const sw = w + 0.012;
  for (const a of [0, Math.PI / 2]) {
    const sp = new THREE.BoxGeometry(sw, r * 1.7, r * 0.22).rotateX(a).translate(x, y, z);
    out.push(tag(sp, K, '#b8bcc2', { leg: LEG.wheel, pivot: [y, z] }));
  }
}

// Alle modellen: vooruit = −z, rechts = +x, grond op y = 0.
function strollerGeo() {
  const K = PROP_KIND.stroller, out = [];
  const fab = (g) => out.push(tag(g, K, '#ffffff', { tint: 1 }));
  const blk = (g) => out.push(tag(g, K, '#1a1a1c'));
  const steel = (g) => out.push(tag(g, K, '#9a9ea4'));
  fab(box(0.38, 0.24, 0.64, 0, 0.6, -0.05)); // bak
  fab(box(0.4, 0.035, 0.66, 0, 0.73, -0.05).scale(1, 1, 1)); // rand
  // kap boven het hoofdeinde (naar de duwer toe): halve cilinder
  const hood = new THREE.CylinderGeometry(0.2, 0.2, 0.38, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0).translate(0, 0.73, 0.12);
  fab(hood.scale(1, 1, 1));
  out.push(tag(box(0.3, 0.02, 0.36, 0, 0.735, -0.2), K, '#e8e4dc')); // dekentje
  for (const sx of [-1, 1]) {
    steel(cyl([sx * 0.17, 0.12, -0.3], [sx * 0.17, 0.5, -0.12], 0.012));
    steel(cyl([sx * 0.17, 0.12, 0.24], [sx * 0.17, 0.5, 0.05], 0.012));
    steel(cyl([sx * 0.18, 0.62, 0.2], [sx * 0.19, 0.9, 0.53], 0.013)); // beugelstang
    spinWheel(out, K, 0.13, sx * 0.21, 0.13, -0.3);
    spinWheel(out, K, 0.13, sx * 0.21, 0.13, 0.24);
  }
  blk(cyl([-0.21, 0.9, 0.53], [0.21, 0.9, 0.53], 0.018)); // duwbeugel
  return out;
}
function rollatorGeo() {
  const K = PROP_KIND.rollator, out = [];
  const frame = (g) => out.push(tag(g, K, '#ffffff', { tint: 1 }));
  const blk = (g) => out.push(tag(g, K, '#1a1a1c'));
  for (const sx of [-1, 1]) {
    frame(cyl([sx * 0.24, 0.09, 0.16], [sx * 0.22, 0.86, 0.2], 0.014)); // achterpoot tot handvat
    frame(cyl([sx * 0.24, 0.09, -0.32], [sx * 0.22, 0.8, 0.12], 0.014)); // voorpoot schuin
    blk(cyl([sx * 0.19, 0.9, 0.24], [sx * 0.19, 0.88, 0.1], 0.02)); // handvat
    frame(cyl([sx * 0.22, 0.86, 0.2], [sx * 0.19, 0.9, 0.22], 0.014));
    spinWheel(out, K, 0.09, sx * 0.26, 0.09, -0.32, 0.035);
    spinWheel(out, K, 0.09, sx * 0.26, 0.09, 0.16, 0.035);
  }
  frame(cyl([-0.23, 0.5, 0.05], [0.23, 0.5, 0.05], 0.012)); // dwarsstang
  blk(box(0.42, 0.03, 0.26, 0, 0.55, -0.03)); // zitje
  out.push(tag(box(0.34, 0.16, 0.2, 0, 0.38, -0.05), K, '#3a3a40')); // mandje
  return out;
}
function dogGeo() {
  const K = PROP_KIND.dog, out = [];
  const coat = (g, o = {}) => out.push(tag(g, K, o.shade ?? '#ffffff', { tint: 1, ...o }));
  coat(ell(0.12, 0.115, 0.25, 0, 0.36, 0.02)); // romp
  coat(ell(0.11, 0.12, 0.12, 0, 0.4, -0.16)); // borst
  coat(cyl([0, 0.42, -0.2], [0, 0.5, -0.29], 0.06)); // nek
  coat(ell(0.085, 0.08, 0.1, 0, 0.53, -0.32)); // kop
  coat(box(0.08, 0.065, 0.11, 0, 0.5, -0.43), { shade: '#d8d0c4' }); // snuit
  out.push(tag(box(0.035, 0.03, 0.03, 0, 0.52, -0.49), K, '#141210')); // neus
  for (const sx of [-1, 1]) out.push(tag(box(0.02, 0.02, 0.01, sx * 0.04, 0.56, -0.41), K, '#141210')); // ogen
  out.push(tag(cyl([0, 0.425, -0.21], [0, 0.45, -0.24], 0.067, 8), K, '#c03030')); // halsband
  // oren: hangend of staand (instance kiest)
  for (const sx of [-1, 1]) {
    coat(box(0.03, 0.09, 0.06, sx * 0.085, 0.52, -0.31), { shade: '#b8b0a4', leg: LEG.earDrop });
    coat(new THREE.ConeGeometry(0.035, 0.09, 4).translate(sx * 0.05, 0.63, -0.3), { leg: LEG.earUp });
  }
  // poten met draaipunt bovenaan
  const legs = [[LEG.FL, -1, -0.16], [LEG.FR, 1, -0.16], [LEG.HL, -1, 0.17], [LEG.HR, 1, 0.17]];
  for (const [id, sx, z] of legs) {
    coat(cyl([sx * 0.065, 0.32, z], [sx * 0.065, 0.02, z], 0.032), { leg: id, pivot: [0.32, z] });
    coat(box(0.06, 0.035, 0.08, sx * 0.065, 0.017, z - 0.015), { shade: '#d8d0c4', leg: id, pivot: [0.32, z] });
  }
  coat(cyl([0, 0.42, 0.24], [0, 0.55, 0.38], 0.022), { leg: LEG.tail, pivot: [0.42, 0.24] });
  return out;
}
function leashGeo() {
  // eenheidsstaaf langs +y (0..1); de instancematrix rekt hem van hand naar halsband
  return [tag(box(1, 1, 1, 0, 0.5, 0), PROP_KIND.leash, '#ffffff', { tint: 1 })];
}

function createMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, flatShading: true });
  const uTime = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime;
attribute float aKind, aTint, aLeg;
attribute vec2 aPivot;
attribute vec4 aProp;   // soort, loopfase 0..1, loopamplitude 0..1, oortype (0 hang, 1 sta)
attribute vec3 aCol;    // instancekleur (lineair)
vec2 rotYZ(vec2 p, vec2 c, float a) { vec2 d = p - c; return c + vec2(d.x * cos(a) + d.y * sin(a), -d.x * sin(a) + d.y * cos(a)); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
if (abs(aKind - aProp.x) > 0.5) transformed = vec3(0.0);
else if (aLeg > 0.5 && aLeg < 4.5) { // draf: FL+HR tegen FR+HL
  float sgn = (aLeg < 1.5 || aLeg > 3.5) ? 1.0 : -1.0;
  float a = sin(aProp.y * 6.2832) * 0.5 * aProp.z * sgn;
  transformed.yz = rotYZ(transformed.yz, aPivot, a);
} else if (aLeg > 4.5 && aLeg < 5.5) { // kwispelen om de staartwortel
  float a = sin(uTime * 11.0 + float(gl_InstanceID) * 1.7) * 0.5;
  vec2 d = vec2(transformed.x, transformed.z - aPivot.y);
  transformed.x = d.x * cos(a) - d.y * sin(a);
  transformed.z = aPivot.y + d.x * sin(a) + d.y * cos(a);
} else if (aLeg > 7.5) { // wiel: draait om zijn as, hoek = afgelegde weg / straal (aPivot.x = hoogte middelpunt = straal)
  transformed.yz = rotYZ(transformed.yz, aPivot, aProp.y / aPivot.x);
} else if (aLeg > 5.5 && abs((aLeg - 6.0) - aProp.w) > 0.5) transformed = vec3(0.0);`)
      .replace('#include <color_vertex>', `#include <color_vertex>
vColor.rgb *= mix(vec3(1.0), aCol, aTint);`);
  };
  mat.customProgramCacheKey = () => 'crowd-props';
  return { mat, uTime };
}

/** InstancedMesh met capaciteit max; set(i, kind, matrix, color, phase, amp, ear) en commit(n). */
export function createCrowdPropsMesh(max = 96) {
  const parts = [...strollerGeo(), ...rollatorGeo(), ...dogGeo(), ...leashGeo()];
  const geo = mergeGeometries(parts);
  const ig = new THREE.InstancedBufferGeometry();
  for (const k of Object.keys(geo.attributes)) ig.setAttribute(k, geo.attributes[k]);
  const prop = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  ig.setAttribute('aProp', prop); ig.setAttribute('aCol', col);
  const { mat, uTime } = createMaterial();
  const mesh = new THREE.InstancedMesh(ig, mat, max);
  mesh.name = 'crowd-props';
  mesh.frustumCulled = false;
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  return {
    mesh, max, vertexCount: geo.attributes.position.count,
    set(i, kind, matrix, color, phase = 0, amp = 0, ear = 0) {
      mesh.setMatrixAt(i, matrix);
      prop.setXYZW(i, kind, phase, amp, ear);
      col.setXYZ(i, color.r, color.g, color.b);
    },
    commit(n, time) {
      mesh.count = n; mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true; prop.needsUpdate = true; col.needsUpdate = true;
      uTime.value = time;
    },
  };
}
