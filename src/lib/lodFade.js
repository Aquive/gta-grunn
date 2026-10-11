import * as THREE from 'three';
/**
 * Zachte LOD-overgang tussen de tegels (detail) en de contextring (LOD-blokken): in plaats van een harde wissel op
 * tegelniveau beslist per fragment een gedithered drempelafstand rond de camera wat getekend wordt. Beide kanten
 * gebruiken dezelfde drempel (complementair), dus geen gaten en geen dubbele vlakken.
 */
export const LOD_NEAR = 400; // binnen deze afstand altijd detail
export const LOD_FAR = 480; // buiten deze afstand altijd LOD-blok
export const TILE_MAX_X = -840; // alle uitbreidingstegels liggen ten westen hiervan (kern: minX ≈ −699)

/** Geïnterleefde gradiëntruis (0..1) uit de schermpositie; JS-spiegel van de GLSL hieronder (voor tests). */
export function ign(x, y) {
  const f = (v) => v - Math.floor(v);
  return f(52.9829189 * f(x * 0.06711056 + y * 0.00583715));
}

/** Drempelafstand voor ruiswaarde n (0..1). */
export function lodThreshold(n, near = LOD_NEAR, far = LOD_FAR) { return near + (far - near) * n; }

export const LOD_GLSL = `
float lodThreshold() {
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  return ${LOD_NEAR.toFixed(1)} + ${(LOD_FAR - LOD_NEAR).toFixed(1)} * n;
}`;

/**
 * Patch een materiaal (in-place) zodat fragmenten van tegelgeometrie (wereld-x < TILE_MAX_X) voorbij de dither-
 * drempel wegvallen. Ketent een bestaande onBeforeCompile en past de programmasleutel aan. Idempotent.
 */
export function patchTileFade(mat) {
  if (!mat || mat.userData?.lodFade || mat.isShaderMaterial) return mat;
  mat.userData = mat.userData ?? {};
  mat.userData.lodFade = true;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    if (!sh.vertexShader.includes('#include <project_vertex>') || !sh.fragmentShader.includes('void main() {')) return;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLodW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
  vLodW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
  vLodW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLodW;${LOD_GLSL}`)
      .replace('void main() {', `void main() {
  if (vLodW.x < ${TILE_MAX_X.toFixed(1)} && length(vLodW.xz - cameraPosition.xz) > lodThreshold()) discard;`);
  };
  mat.customProgramCacheKey = () => `${prevKey}|lodfade`;
  mat.needsUpdate = true;
  return mat;
}

/** Cameraplek (x, z) voor de schaduwvariant: de schaduwpass kent `cameraPosition` van de lichtcamera, dus main.js zet dit per frame. */
export const lodCamera = { value: null };
let depthMat = null;

/**
 * Dieptemateriaal voor de schaduwkaart met dezelfde dither als patchTileFade: tegelgeometrie die in beeld wegvalt
 * (LOD-blokken van de contextring werpen geen schaduw) werpt dan ook geen schaduw meer. Gedeeld; werkt ook voor
 * InstancedMesh/BatchedMesh (three bouwt de variant zelf).
 */
export function tileDepthMaterial() {
  if (depthMat) return depthMat;
  const cam = (lodCamera.value = new THREE.Vector3());
  depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depthMat.onBeforeCompile = (sh) => {
    sh.uniforms.uLodCam = { value: cam };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLodW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
  vLodW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
  vLodW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLodW; uniform vec3 uLodCam;${LOD_GLSL}`)
      .replace('void main() {', `void main() {
  if (vLodW.x < ${TILE_MAX_X.toFixed(1)} && length(vLodW.xz - uLodCam.xz) > lodThreshold()) discard;`);
  };
  depthMat.customProgramCacheKey = () => 'tile-lod-depth';
  return depthMat;
}

/** Alle materialen onder een groep patchen (meshes en instanced meshes). */
export function patchTileGroup(group) {
  group.traverse((o) => {
    if (!o.material) return;
    const m0 = Array.isArray(o.material) ? null : o.material;
    if (o.castShadow && m0 && !m0.transparent && !m0.alphaTest && !o.customDepthMaterial) o.customDepthMaterial = tileDepthMaterial();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) patchTileFade(m);
  });
}
