// 3D-gevels voor straatref-panden (lib/facade3d.js + kit lib/facade3dKit.js): reliëf (lijsten, kozijnen, roedes,
// pilasters, topgevels, sierwerk) en glas als twee vertexkleur-meshes in de groep `building-details`, die cellCull per
// 160 m-cel tot één BatchedMesh maakt (+2 draw calls). Voorbij GEVEL3D_FAR (m) valt het reliëf per pand weg in de
// vertex-shader; dan tekent de shadergevel weer zijn eigen ramen (aMod.z GEVEL3D_FLAG geldt alleen dichtbij).
// ?gevel3d=0 = uit (A/B).
import * as THREE from 'three';
import { buildFacade3d, wants3d, GEVEL3D_FAR } from './lib/facade3d.js';
import { triCount } from './lib/facade3dKit.js';
import { posFraction, cornerOf } from './lib/streetRef.js';
import { facadeHex, registerLitMaterial, WINDOW_UNIFORMS, WINDOW_GATE_GLSL, WINDOW_TINT_GLSL } from './materials.js';

export function gevel3dEnabled() {
  try { return new URLSearchParams(location.search).get('gevel3d') !== '0'; } catch { return true; }
}

/** Facadegen-aanhaakpunt: mag dit pand op dit vlak 3D-ramen krijgen (en de shader de zijne wegmaskeren)? */
/** Gevelstijl-panden (?stijl=1, `sr.gs`) krijgen geen zware 3D-gevel maar de lichte dress van src/stijlDress.js. */
export function gevel3dFor(b) { return gevel3dEnabled() && wants3d(b) && !b.sr?.gs; }

const LOD_GLSL = `
attribute vec2 aC;
`;
const LOD_CUT = `
if (distance(aC, cameraPosition.xz) > ${GEVEL3D_FAR.toFixed(1)}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
`;

function lodPatch(m, key, extra = null) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uHour = WINDOW_UNIFORMS.uHour;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${LOD_GLSL}${extra ? 'attribute float aSeed;\nvarying float vSeed;\nvarying vec2 vC;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>${LOD_CUT}${extra ? 'vSeed = aSeed; vC = aC;' : ''}`);
    if (extra) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uHour;\nvarying float vSeed;\nvarying vec2 vC;\n${WINDOW_GATE_GLSL}${WINDOW_TINT_GLSL}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float hp = wgHash(vec3(floor(vC), 7.0));
  float w = vSeed * 997.0;
  float on = step(fract(w * 0.731), 0.3);
  totalEmissiveRadiance *= on * windowGate(uHour, hp, fract(w * 0.173), fract(w * 0.391), fract(w * 0.557)) * windowTint(fract(w * 0.911));
}`);
    }
  };
  m.customProgramCacheKey = () => key;
}

let mats = null;
function materials() {
  if (mats) return mats;
  const relief = new THREE.MeshLambertMaterial({ vertexColors: true });
  relief.name = 'gevel3d';
  lodPatch(relief, 'gevel3d-v1');
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.35, emissive: '#ffd890', emissiveIntensity: 0 });
  glass.name = 'gevel3d-glas';
  lodPatch(glass, 'gevel3d-glas-v1', true);
  registerLitMaterial(glass);
  mats = { relief, glass };
  return mats;
}

/** Erker/toren uit de spec → x-bereiken op het vlak waar geen 3D-raam mag (ze staan ervoor). */
function blockedSpans(b, toX) {
  const e = b.srEdge, sr = b.sr, out = [];
  if (!e) return out;
  const L = e.length;
  for (const er of [sr.erker ?? []].flat().slice(0, 3)) {
    const w = Math.min(er.breedte ?? Math.min(3, L * 0.45), L - 0.8);
    const c = Math.min(Math.max(posFraction(er.pos, e, 0.5) * L, w / 2 + 0.3), L - w / 2 - 0.3);
    const [x0, x1] = [toX(c - w / 2 - 0.2), toX(c + w / 2 + 0.2)].sort((p, q) => p - q);
    out.push({ x0, x1, fl: er.laag ?? 1 });
  }
  if (sr.toren) {
    const t = sr.toren, r = Math.min(t.straal ?? 1.4, L * 0.45);
    let tc;
    if ((t.pos ?? 'hoek') === 'hoek') { const end = cornerOf(e, b.srSide) ?? (posFraction('rechts', e) > 0.5 ? L : 0); tc = end === 0 ? r * 0.35 : L - r * 0.35; }
    else tc = Math.min(Math.max(posFraction(t.pos, e) * L, r + 0.2), L - r - 0.2);
    const [x0, x1] = [toX(tc - r - 0.3), toX(tc + r + 0.3)].sort((p, q) => p - q);
    out.push({ x0, x1, fl: Math.max(1, t.van ?? 1) });
  }
  return out;
}

/** Mesh3 (lokaal vlak) → wereld-arrays erbij in `acc`. */
function emit(acc, M, pl, cx, cz) {
  const { dx, dz, nx, nz, d, u0 } = pl, c = new THREE.Color();
  const nv = M.p.length / 3;
  for (let i = 0; i < nv; i++) {
    const x = M.p[i * 3] + u0, y = M.p[i * 3 + 1], z = M.p[i * 3 + 2] + d;
    acc.pos.push(dx * x + nx * z, y, dz * x + nz * z);
    const a = M.n[i * 3], bb = M.n[i * 3 + 1], cc = M.n[i * 3 + 2];
    acc.nrm.push(Math.round((dx * a + nx * cc) * 127), Math.round(bb * 127), Math.round((dz * a + nz * cc) * 127));
    const k = M.c[i];
    let lin = acc.cache.get(k);
    if (!lin) { c.setHex(k); lin = [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)]; acc.cache.set(k, lin); }
    acc.col.push(lin[0], lin[1], lin[2]);
    acc.ctr.push(cx, cz);
    acc.seed?.push(M.s[i]);
  }
}

function geometryOf(acc) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(acc.nrm), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(acc.col), 3, true));
  g.setAttribute('aC', new THREE.Float32BufferAttribute(acc.ctr, 2));
  if (acc.seed) g.setAttribute('aSeed', new THREE.Float32BufferAttribute(acc.seed, 1));
  g.computeBoundingSphere();
  return g;
}

/**
 * Alle 3D-gevels van de stad. Leest per spec-pand `b.g3d` (vlak + indeling, gezet door facadegen addFacadeAttributes).
 * @returns {{meshes: THREE.Mesh[], stats: {panden, ramen, tris, glasTris, toppen, ms}}}
 */
export function buildFacade3dMeshes(city) {
  const t0 = performance.now();
  const stats = { panden: 0, ramen: 0, tris: 0, glasTris: 0, toppen: 0, ms: 0, perStraat: {} };
  if (!gevel3dEnabled()) return { meshes: [], stats };
  const R = { pos: [], nrm: [], col: [], ctr: [], cache: new Map() };
  const G = { pos: [], nrm: [], col: [], ctr: [], seed: [], cache: R.cache };
  for (const b of city.buildings ?? []) {
    const g3 = b.g3d;
    if (!g3 || !wants3d(b) || b.sr?.gs) continue;
    const pl = g3.plane;
    const toX = (t) => { const e = b.srEdge; return (e.a[0] + e.u[0] * t) * pl.dx + (e.a[1] + e.u[1] * t) * pl.dz - pl.u0; };
    const r = buildFacade3d({
      sr: b.sr, id: String(b.id), style: g3.style, len: pl.len, eave: pl.eave, top: pl.top, L: g3.L, load: g3.load,
      wallHex: facadeHex(b), blocked: blockedSpans(b, toX),
    });
    const cx = pl.mid[0], cz = pl.mid[1];
    emit(R, r.relief, pl, cx, cz);
    emit(G, r.glass, pl, cx, cz);
    stats.panden++; stats.ramen += r.windows; stats.tris += triCount(r.relief); stats.glasTris += triCount(r.glass);
    if (r.gable) stats.toppen++;
    const ps = (stats.perStraat[b.sr.straat] ??= { panden: 0, tris: 0 });
    ps.panden++; ps.tris += triCount(r.relief) + triCount(r.glass);
  }
  const { relief, glass } = materials();
  const meshes = [];
  if (R.pos.length) {
    const m = new THREE.Mesh(geometryOf(R), relief);
    m.name = 'gevel3d'; m.castShadow = true; m.receiveShadow = true;
    meshes.push(m);
  }
  if (G.pos.length) {
    const m = new THREE.Mesh(geometryOf(G), glass);
    m.name = 'gevel3d-glas'; m.receiveShadow = true;
    meshes.push(m);
  }
  stats.ms = Math.round(performance.now() - t0);
  return { meshes, stats };
}
