import * as THREE from 'three';
import { createBatchedMesh } from './instancedBatch.js';
import { patchVegLight, SEASON_UNIFORMS, SEASON_HASH_GLSL, SEASON_LEAF_GLSL } from './materials.js';
import { groundLowY as surfaceY, underDeck, inSleuf } from './lib/surface.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TREE_TYPES, TREE_TYPE_NAMES, posHash } from './lib/treeTypes.js';
import { generateTree, treeSeed, treeModelVariant, TREE_VARIANTS, mulberry32, parseBomenParam, heartMesh } from './lib/treeGen.js';
import { WIND } from './wind.js';
import { STREET_GUST } from './lib/wind.js';

/** ?bomen=2: vollere kronen (extra kaarten, klonten binnenin, donker bladhart) en wiegen met de stadswind (src/wind.js). */
export const TREES_FULL = typeof location !== 'undefined' && parseBomenParam(new URLSearchParams(location.search).get('bomen')) === 2;
import { nearLod, failLod, treeDist, FADE_START, FADE_END } from './lib/treeImpostor.js';
import { createTreeImpostors, TREE_DITHER_GLSL } from './treeImpostor.js';

/**
 * Vertakte bomen: per soort TREE_VARIANTS voorgebakken modellen (schors-buizen + bladcards) in twee BatchedMeshes
 * (schors, blad) plus één impostor-mesh voor ver weg (src/treeImpostor.js) = 3 draw calls (+3 in de schaduwpas).
 * LOD per boom: dichtbij het vertakte model, tussen FADE_START en FADE_END (lib/treeImpostor.js) een dither-fade naar
 * de impostor (8 gebakken aanzichten per model), daarbuiten alleen de impostor.
 */

const RADIAL = [7, 5, 4, 3];
const BARK_COLS = 3; // atlas-kolommen: 0 gegroefd, 1 plataan (gevlekt), 2 berk
const BARK_COL = { plataan: 1, berk: 2 };
/** Schorskleur per soort (vermenigvuldigd met de schorstextuur); plataan en berk licht, de rest uit TREE_TYPES. */
const BARK_TINT = { plataan: '#d8d2bb', berk: '#f2f0ea' };

/** Buis langs een polylijn (parallel transport), taps volgens radii; uv in de schorsatlas-kolom. */
function tube(b, col, rnd, colorOf) {
  const n = RADIAL[b.depth], pts = b.points, rings = pts.length;
  const pos = [], nor = [], uv = [], colr = [], idx = [];
  let N = null, s = 0;
  const vScale = 1 / Math.max(0.25, 2 * Math.PI * b.radii[0]);
  for (let i = 0; i < rings; i++) {
    const p = pts[i];
    const q = pts[Math.min(rings - 1, i + 1)], o = pts[Math.max(0, i - 1)];
    const T = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
    if (!N) N = Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(T).normalize() : new THREE.Vector3(1, 0, 0).cross(T).normalize();
    else N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
    const B = new THREE.Vector3().crossVectors(T, N);
    if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
    const r = b.radii[i];
    const c = colorOf(p[1], b.depth, rnd);
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa;
      pos.push(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r);
      nor.push(nx, ny, nz);
      uv.push((col + 0.02 + 0.96 * j / n) / BARK_COLS, s * vScale);
      colr.push(c, c, c);
    }
  }
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * (n + 1) + j, b2 = a + n + 1;
    idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); // CCW van buiten gezien (normaal = N, assen T x N)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  return g;
}

/** Deel van de bolnormaal (kroon-ellipsoïde) in de bladnormaal; de rest is de eigen cardnormaal. */
export const LEAF_SPHERE_NORMAL = 0.65;

/**
 * Bladcards (quads) uit het skelet; uv in het 2×2-bladatlasvak, kleur = schaduw × lichte tintvariatie.
 * Normaal per hoekpunt: grotendeels de normaal van de kroon-ellipsoïde (`crown` {cy, ry, r}) op dat punt, zodat de
 * kroon als geheel rond belicht wordt en een card niet als één vlak oplicht (zelfde bolnormaal als de impostor).
 */
function leafCards(leaves, rnd, crown) {
  const n = leaves.length;
  const pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), col = new Float32Array(n * 12);
  const seed = new Float32Array(n * 4); // per card 0..1: volgorde van bladval (seizoen, materials.SEASON_LEAF_GLSL)
  const idx = [];
  leaves.forEach((l, k) => {
    const u0 = (l.cell % 2) * 0.5, v0 = (1 - Math.floor(l.cell / 2)) * 0.5; // canvas flipY: vak 0/1 bovenaan
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const warm = (rnd() - 0.5) * 0.12, lift = 0.92 + rnd() * 0.12;
    seed.fill(cardSeed(k), k * 4, k * 4 + 4);
    corners.forEach(([sa, sb], q) => {
      const o = (k * 4 + q) * 3;
      for (let e = 0; e < 3; e++) pos[o + e] = l.c[e] + l.a[e] * sa + l.b[e] * sb;
      // ellipsoïdegradiënt (x/r², (y−cy)/ry², z/r²), genormaliseerd, gemengd met de cardnormaal
      let ex = pos[o] / (crown.r * crown.r), ey = (pos[o + 1] - crown.cy) / (crown.ry * crown.ry), ez = pos[o + 2] / (crown.r * crown.r);
      const el = Math.hypot(ex, ey, ez) || 1;
      ex /= el; ey /= el; ez /= el;
      const w = LEAF_SPHERE_NORMAL;
      let nx = ex * w + l.n[0] * (1 - w), ny = ey * w + l.n[1] * (1 - w), nz = ez * w + l.n[2] * (1 - w);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nor[o] = nx / nl; nor[o + 1] = ny / nl; nor[o + 2] = nz / nl;
      uv[(k * 4 + q) * 2] = u0 + 0.5 * (sa + 1) / 2;
      uv[(k * 4 + q) * 2 + 1] = v0 + 0.5 * (sb + 1) / 2;
      const sh = l.shade * lift * (sb < 0 ? 0.9 : 1);
      col[o] = sh * (1 + warm); col[o + 1] = sh; col[o + 2] = sh * (1 - warm);
    });
    const b = k * 4;
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('leafSeed', new THREE.BufferAttribute(seed, 1));
  g.setIndex(idx);
  return g;
}

/** Donker, ondoorzichtig bladhart (?bomen=2) in het midden van een bladcluster-vak; valt mee met de eerste derde blad. */
function heartGeometry(crown, cell) {
  if (cell === 2) cell = 0; // hangende twijgen hebben geen dicht midden
  const u0 = (cell % 2) * 0.5, v0 = (1 - Math.floor(cell / 2)) * 0.5;
  const h = heartMesh(crown, undefined, [u0 + 0.17, v0 + 0.17, u0 + 0.33, v0 + 0.33]);
  const n = h.pos.length / 3;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(h.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(h.nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(h.uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
  g.setAttribute('leafSeed', new THREE.BufferAttribute(new Float32Array(n).fill(0.35), 1));
  g.setIndex(Array.from(h.index));
  return g;
}

/** Bladvalvolgorde per card (los van de rnd-stroom, zodat de modellen zelf niet veranderen). */
function cardSeed(k) {
  let h = Math.imul(k + 1, 2654435761) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Schorshelderheid per hoogte/niveau (AO onderaan, berk: donkere voet en roodbruine twijgen). */
function barkShade(type) {
  return (y, depth, rnd) => {
    let c = 0.88 + 0.12 * Math.min(1, y / 1.5) + (rnd() - 0.5) * 0.06;
    if (type === 'berk') {
      if (y < 0.9) c *= 0.55 + 0.45 * (y / 0.9);
      if (depth >= 2) c *= 0.45;
    }
    return c;
  };
}

/** Eén variant: geometrieën (schors, blad), kroonmaat voor de impostor-belichting + kerngetallen. */
export function buildTreeModel(type, variant, full = TREES_FULL) {
  const sk = generateTree(type, treeSeed(type, variant), { full });
  const rnd = mulberry32(treeSeed(type, variant) ^ 0x9e3779b9);
  const col = BARK_COL[type] ?? 0;
  const shade = barkShade(type);
  const bark = mergeGeometries(sk.branches.map((b) => tube(b, col, rnd, shade)));
  let leaves = leafCards(sk.leaves, rnd, sk.crown);
  if (full) leaves = mergeGeometries([heartGeometry(sk.crown, sk.leaves[0]?.cell ?? 0), leaves]); // hart eerst: dekt wat erachter ligt af
  return { type, variant, height: sk.height, bark, leaves, crown: sk.crown, branches: sk.branches.length, cards: sk.leaves.length };
}

// ---------------------------------------------------------------------------------------------------------------
// Procedurele texturen (canvas); null zonder DOM (tests).

function leafAtlas() {
  if (typeof document === 'undefined') return null;
  const S = 512, C = S / 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const rnd = mulberry32(4242);
  const leafPath = (kind, l, w) => {
    g.beginPath();
    if (kind === 'heart') { // linde/esdoorn: breed, hartvormig met punt
      g.moveTo(0, 0);
      g.bezierCurveTo(w * 1.1, -l * 0.05, w * 0.9, l * 0.75, 0, l);
      g.bezierCurveTo(-w * 0.9, l * 0.75, -w * 1.1, -l * 0.05, 0, 0);
    } else if (kind === 'palm') { // kastanje/plataan: handvormig, vijf blaadjes
      for (let f = -2; f <= 2; f++) {
        const a = f * 0.42, fl = l * (1 - Math.abs(f) * 0.16);
        g.save(); g.rotate(a);
        g.moveTo(0, 0); g.quadraticCurveTo(w * 0.5, fl * 0.5, 0, fl); g.quadraticCurveTo(-w * 0.5, fl * 0.5, 0, 0);
        g.restore();
      }
    } else { // klein, ovaal-spits (iep/berk)
      g.moveTo(0, 0); g.quadraticCurveTo(w, l * 0.45, 0, l); g.quadraticCurveTo(-w, l * 0.45, 0, 0);
    }
    g.fill();
  };
  const tone = () => {
    const v = 165 + rnd() * 80, y = (rnd() - 0.4) * 16;
    return `rgb(${Math.min(255, v + y) | 0},${Math.min(255, v + 6) | 0},${Math.max(0, v - y - 14) | 0})`;
  };
  /** Cluster: takjes vanuit het midden-onder met bladeren erlangs, binnen een cirkel (hoeken blijven leeg). */
  const clusterCell = (ox, oy, kind, nTwigs, perTwig, l, w) => {
    g.save(); g.translate(ox + C / 2, oy + C / 2);
    for (let k = 0; k < nTwigs * 2; k++) { // donkere binnenlaag: vult het hart van het cluster
      const a = rnd() * Math.PI * 2, d = rnd() * C * 0.22;
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(rnd() * Math.PI * 2);
      const v = 110 + rnd() * 40; g.fillStyle = `rgb(${v | 0},${(v + 8) | 0},${(v - 10) | 0})`;
      leafPath(kind, l * 0.9, w * 0.9); g.restore();
    }
    for (let t = 0; t < nTwigs; t++) {
      const ang = (t / nTwigs) * Math.PI * 2 + rnd() * 0.5;
      const reach = C * (0.25 + rnd() * 0.17);
      g.strokeStyle = 'rgb(95,82,62)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ang) * reach, Math.sin(ang) * reach); g.stroke();
      for (let k = 0; k < perTwig; k++) {
        const f = 0.25 + 0.75 * (k / perTwig) + rnd() * 0.1;
        g.save();
        g.translate(Math.cos(ang) * reach * f, Math.sin(ang) * reach * f);
        g.rotate(ang - Math.PI / 2 + (k % 2 ? 0.7 : -0.7) + (rnd() - 0.5) * 0.6);
        g.fillStyle = tone();
        leafPath(kind, l * (0.75 + rnd() * 0.4), w * (0.75 + rnd() * 0.4));
        g.restore();
      }
    }
    g.restore();
  };
  clusterCell(0, 0, 'heart', 11, 7, 32, 18); // vak 0: linde/esdoorn
  clusterCell(C, 0, 'small', 14, 9, 30, 13); // vak 1: iep/berk
  // vak 2: hangende berkentwijgen
  for (let s = 0; s < 9; s++) {
    const x0 = C * (0.12 + 0.76 * s / 8) + (rnd() - 0.5) * 10;
    let x = x0, y = C + 4;
    g.strokeStyle = 'rgb(60,45,40)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y);
    const len = C * (0.55 + rnd() * 0.4);
    for (let k = 0; k < 14; k++) {
      const ny = y + len / 14, nx = x + (rnd() - 0.5) * 4;
      g.lineTo(nx, ny); x = nx; y = ny;
    }
    g.stroke();
    x = x0; y = C + 4;
    for (let k = 0; k < 14; k++) {
      y += len / 14; x += (rnd() - 0.5) * 4;
      g.save(); g.translate(x, y); g.rotate((k % 2 ? 0.9 : -0.9) + (rnd() - 0.5) * 0.4);
      g.fillStyle = tone(); leafPath('small', 13 + rnd() * 5, 6 + rnd() * 2); g.restore();
    }
  }
  clusterCell(C, C, 'palm', 8, 3, 46, 19); // vak 3: kastanje/plataan
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function barkAtlas() {
  if (typeof document === 'undefined') return null;
  const W = 128, Hh = 256;
  const cv = document.createElement('canvas');
  cv.width = W * BARK_COLS; cv.height = Hh;
  const g = cv.getContext('2d');
  const rnd = mulberry32(777);
  // 0: gegroefde schors (lichtgrijs-bruin met donkere verticale groeven)
  g.fillStyle = 'rgb(205,200,192)'; g.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, w = 2 + rnd() * 4;
    g.fillStyle = `rgba(60,48,40,${0.35 + rnd() * 0.4})`;
    g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= Hh; y += 16) g.lineTo(x + Math.sin(y * 0.05 + i) * 3, y);
    for (let y = Hh; y >= 0; y -= 16) g.lineTo(x + w + Math.sin(y * 0.05 + i) * 3, y);
    g.fill();
  }
  // 1: plataan: licht crème met grijsgroene en olijf vlekken
  g.fillStyle = 'rgb(236,230,205)'; g.fillRect(W, 0, W, Hh);
  for (let i = 0; i < 40; i++) {
    const c = [[150, 150, 120], [120, 125, 95], [200, 190, 150], [170, 160, 140]][i % 4];
    g.fillStyle = `rgb(${c.join(',')})`;
    g.beginPath();
    const cx = W + rnd() * W, cy2 = rnd() * Hh, r = 8 + rnd() * 22;
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, rr = r * (0.6 + rnd() * 0.5); g.lineTo(cx + Math.cos(a) * rr, cy2 + Math.sin(a) * rr * 1.4); }
    g.fill();
  }
  // 2: berk: wit met donkere horizontale lenticellen en een paar zwarte vlekken
  g.fillStyle = 'rgb(246,245,240)'; g.fillRect(2 * W, 0, W, Hh);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(40,38,36,${0.5 + rnd() * 0.5})`;
    g.fillRect(2 * W + rnd() * W, rnd() * Hh, 6 + rnd() * 22, 1.5 + rnd() * 2.5);
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgba(35,32,30,0.85)';
    g.beginPath(); g.ellipse(2 * W + rnd() * W, rnd() * Hh, 6 + rnd() * 10, 3 + rnd() * 5, 0, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// ---------------------------------------------------------------------------------------------------------------
// Wind in de vertex-shader: hele boom wiegt (kwadratisch met de hoogte), blad fladdert licht. Zie lib/treeGen.windOffset.

const WIND_GLSL = /* glsl */`
#include <begin_vertex>
{
#ifdef USE_BATCHING
  vec3 twPos = batchingMatrix[3].xyz;
  vec3 twDir = transpose(mat3(batchingMatrix)) * vec3(1.0, 0.0, 0.5);
#elif defined(USE_INSTANCING)
  vec3 twPos = instanceMatrix[3].xyz;
  vec3 twDir = transpose(mat3(instanceMatrix)) * vec3(1.0, 0.0, 0.5);
#else
  vec3 twPos = vec3(0.0);
  vec3 twDir = vec3(1.0, 0.0, 0.5);
#endif
  float twPh = twPos.x * 0.07 + twPos.z * 0.05;
  float twH = max(0.0, transformed.y - 1.2);
  float twK = 0.0035 * twH * twH * uTreeWind;
  float twA = sin(uTreeTime * 1.1 + twPh) * 0.6 + sin(uTreeTime * 2.3 + twPh * 1.7) * 0.25;
#ifdef TREE_STREETWIND
  // ?bomen=2: stoten van de stadswind (src/wind.js) trekken als golven door de straat, sterkte volgt het weer
  twDir = vec3(uStreetWind.x, 0.0, uStreetWind.y);
  twA = streetGust(twPos.xz, uStreetWind.xy, uStreetWind.z) * 0.7 + twA * 0.35;
  twK *= 0.5 + 1.5 * uStreetWind.w;
#endif
  transformed.xz += normalize(twDir.xz) * twK * twA;
  transformed.y -= twK * twA * 0.08;
#ifdef TREE_LEAF
  transformed.y += sin(uTreeTime * 5.0 + dot(position, vec3(2.1, 1.3, 1.7)) + twPh) * 0.035 * min(1.0, twH);
#endif
}
`;

/**
 * GLSL (vertex, na WIND_GLSL): fade-waarde van deze boom voor de dither-overgang naar de impostor, op afstand van de
 * spelcamera (uTreeCam; zelfde formule als lib/treeImpostor.js treeDist/lodFade).
 */
const FADE_VERT_GLSL = /* glsl */`
{
#ifdef USE_BATCHING
  vec3 tfPos = (modelMatrix * vec4(batchingMatrix[3].xyz, 1.0)).xyz;
#elif defined(USE_INSTANCING)
  vec3 tfPos = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
#else
  vec3 tfPos = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#endif
  float tfDist = length(vec3(tfPos.x - uTreeCam.x, tfPos.z - uTreeCam.z, uTreeCam.y * 0.5));
  vTreeFade = uTreeFadeOn * clamp((tfDist - ${FADE_START.toFixed(1)}) / ${(FADE_END - FADE_START).toFixed(1)}, 0.0, 1.0);
}
`;

/** GLSL (vertex, blad): bladvalvolgorde en boomhash (wereldpositie van de voet) voor het seizoen. */
const SEASON_VERT_GLSL = /* glsl */`
{
#ifdef USE_BATCHING
  vec3 tsPos = (modelMatrix * vec4(batchingMatrix[3].xyz, 1.0)).xyz;
#elif defined(USE_INSTANCING)
  vec3 tsPos = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
#else
  vec3 tsPos = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#endif
  vLeafSeed = leafSeed;
  vTreeH = seasonTreeHash(tsPos.xz);
}
`;

function addWind(material, uniforms, leaf) {
  const depth = !!material.isMeshDepthMaterial;
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTreeTime = uniforms.time;
    sh.uniforms.uTreeWind = uniforms.wind;
    sh.uniforms.uTreeCam = uniforms.cam;
    sh.uniforms.uTreeFadeOn = uniforms.fadeOn;
    if (TREES_FULL) sh.uniforms.uStreetWind = WIND;
    sh.vertexShader = (leaf ? '#define TREE_LEAF\n' : '') + (TREES_FULL ? `#define TREE_STREETWIND\nuniform vec4 uStreetWind;\n${STREET_GUST}\n` : '') + 'uniform float uTreeTime;\nuniform float uTreeWind;\nuniform vec3 uTreeCam;\nuniform float uTreeFadeOn;\n'
      + (depth ? '' : 'varying float vTreeFade;\n')
      + (leaf ? `attribute float leafSeed;\nvarying float vLeafSeed;\nvarying float vTreeH;\n${SEASON_HASH_GLSL}` : '')
      + sh.vertexShader.replace('#include <begin_vertex>', WIND_GLSL + (depth ? '' : FADE_VERT_GLSL) + (leaf ? SEASON_VERT_GLSL : ''));
    if (leaf) {
      // seizoen: bladkleur (alleen hoofdbeeld) en bladval (ook in de schaduw)
      sh.uniforms.uSeason = SEASON_UNIFORMS.uSeason;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying float vLeafSeed;\nvarying float vTreeH;\n${SEASON_LEAF_GLSL}`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (seasonDrop(vLeafSeed, vTreeH)) discard;');
      if (!depth) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = seasonLeaf(diffuseColor.rgb, vTreeH);');
    }
    if (!depth) {
      patchVegLight(sh); // 's nachts gedimd (daycycle)
      // dither-fade naar de impostor: houd de pixels waar de ruis ≥ fade (de impostor neemt precies de rest)
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying float vTreeFade;\n${TREE_DITHER_GLSL}`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (treeDither(gl_FragCoord.xy) < vTreeFade) discard;');
    }
    if (leaf && sh.fragmentShader.includes('#include <normal_fragment_begin>')) {
      // dubbelzijdig blad: geen normaal-omklap aan de achterkant (de schaduwnormaal wijst al naar buiten)
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif');
    }
  };
  material.customProgramCacheKey = () => (leaf ? 'tree-leaf' : 'tree-bark') + (depth ? '-depth' : '') + (TREES_FULL ? '-vol' : '');
  return material;
}

/** Tint waarmee een model in de impostor-atlas gebakken wordt (de per-boom-tint is daarna een verhouding hierop). */
function bakeTints(type) {
  const ty = TREE_TYPES[type];
  return {
    bark: new THREE.Color(BARK_TINT[type] ?? ty.bark).multiplyScalar(type in BARK_TINT ? 0.96 : 1.9),
    leaf: new THREE.Color(ty.leaf[1]).multiplyScalar(1.12),
  };
}

/**
 * Bomen als twee BatchedMeshes (zonder WEBGL_multi_draw: InstancedBatch, zie instancedBatch.js) + één impostor-mesh.
 * `items`: [{x, z, rot, type, height, crownScale, tone}] (al gefilterd en gekozen).
 * @returns {{meshes: THREE.Object3D[], update: (camPos: THREE.Vector3, time: number) => void, bake: (renderer) => void, stats: object}}
 */
export function buildTreeBatches(items) {
  items = items.filter((t) => !underDeck(t.x, t.z) && !inSleuf(t.x, t.z)); // geen boomstammen door het dek van een onderdoorgang
  const leafTex = leafAtlas(), barkTex = barkAtlas();
  const uniforms = { time: { value: 0 }, wind: { value: 1 }, cam: { value: new THREE.Vector3(0, 1e5, 0) }, fadeOn: { value: 1 } };
  const barkMat = addWind(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, vertexColors: true, map: barkTex }), uniforms, false);
  const leafMat = addWind(new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.82, vertexColors: true, map: leafTex, alphaTest: 0.42, side: THREE.DoubleSide, alphaToCoverage: !!leafTex,
  }), uniforms, true);
  const leafDepth = addWind(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.42, side: THREE.DoubleSide }), uniforms, true);
  const barkDepth = addWind(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uniforms, false);

  // Alleen soorten die voorkomen; per soort alle varianten.
  const used = TREE_TYPE_NAMES.filter((n) => items.some((t) => t.type === n));
  const models = new Map();
  for (const n of used) for (let v = 0; v < TREE_VARIANTS; v++) models.set(`${n}#${v}`, buildTreeModel(n, v));
  const modelIndex = new Map([...models.keys()].map((k, i) => [k, i]));
  const sum = (key, attr) => [...models.values()].reduce((a, m) => a + (attr === 'index' ? (m[key].index?.count ?? 0) : m[key].attributes.position.count), 0);
  const count = Math.max(1, items.length);
  const bark = createBatchedMesh(count, Math.max(3, sum('bark')), Math.max(3, sum('bark', 'index')), barkMat);
  const leaves = createBatchedMesh(count, Math.max(4, sum('leaves')), Math.max(6, sum('leaves', 'index')), leafMat);
  bark.name = 'boom-schors'; leaves.name = 'boom-blad';
  leaves.customDepthMaterial = leafDepth;
  bark.customDepthMaterial = barkDepth;
  const ids = new Map();
  for (const [k, m] of models) ids.set(k, { bark: bark.addGeometry(m.bark), leaves: leaves.addGeometry(m.leaves) });
  for (const m of [bark, leaves]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();
  const impTrees = [];
  const state = items.map((t) => {
    const key = `${t.type}#${treeModelVariant(t)}`, m = models.get(key), id = ids.get(key), ty = TREE_TYPES[t.type];
    const sy = t.height / m.height, sxz = Math.max(0.6, t.crownScale) * (0.9 + 0.2 * posHash(t.x, t.z, 6));
    const y = surfaceY(t.x, t.z);
    M.compose(P.set(t.x, y, t.z), Q.setFromAxisAngle(Y, t.rot), S.set(sxz, sy, sxz));
    const b = bark.addInstance(id.bark), l = leaves.addInstance(id.leaves);
    bark.setMatrixAt(b, M); leaves.setMatrixAt(l, M);
    bark.setColorAt(b, col.set(BARK_TINT[t.type] ?? ty.bark).multiplyScalar(t.type in BARK_TINT ? 0.92 + 0.08 * posHash(t.x, t.z, 7) : 1.75 + 0.3 * posHash(t.x, t.z, 7)));
    const leafCol = col.set(ty.leaf[t.tone]).multiplyScalar((0.92 + 0.16 * posHash(t.x, t.z, 8)) * 1.12);
    leaves.setColorAt(l, leafCol);
    // impostor-tint = verhouding tot de baktint (bladtoon en helderheid per boom)
    const base = bakeTints(t.type).leaf;
    impTrees.push({ model: modelIndex.get(key), x: t.x, y, z: t.z, rot: t.rot, sxz, sy, tint: new THREE.Color(leafCol.r / base.r, leafCol.g / base.g, leafCol.b / base.b) });
    bark.setVisibleAt(b, false);
    leaves.setVisibleAt(l, false);
    return { x: t.x, z: t.z, lod: 1, b, l };
  });
  const byPos = new Map(state.map((s) => [`${Math.round(s.x * 10)},${Math.round(s.z * 10)}`, s]));
  const crowns = new Map([...models].map(([k, m]) => [k, m.crown]));
  const impostor = createTreeImpostors(models, impTrees, crowns, uniforms);

  let lastX = Infinity, lastZ = Infinity, lastY = Infinity, renderer = null;
  // de renderer onthouden voor het geval niemand bake() aanroept: dan bakt de volgende update()
  impostor.mesh.onBeforeRender = (r) => { renderer ??= r; };
  const stats = { models: models.size, perType: {}, impostor: impostor.stats };
  for (const m of models.values()) {
    stats.perType[`${m.type}#${m.variant}`] = { bark: m.bark.attributes.position.count, leaves: m.leaves.attributes.position.count, cards: m.cards, branches: m.branches };
  }
  const bake = (r) => {
    if (!r) return null;
    return impostor.bake(r, {
      barkTex, leafTex, barkTint: (k) => bakeTints(models.get(k).type).bark, leafTint: (k) => bakeTints(models.get(k).type).leaf,
      // De BatchedMesh heeft een eigen kopie; de bakgeometrie hoeft niet op de GPU te blijven (InstancedBatch tekent ze wel).
      done: () => { if (bark.isBatchedMesh && leaves.isBatchedMesh) for (const m of models.values()) { m.bark.dispose(); m.leaves.dispose(); } },
    });
  };
  const control = {
    meshes: [bark, leaves, impostor.mesh],
    stats,
    models,
    impostor,
    /** Atlas bakken (asynchroon, tijdens het laden; zonder aanroep start het bij de eerste update na de eerste render). */
    bake,
    /** LOD-wissel (alleen als de camera > 2 m verplaatst is) + windtijd + camera voor de fade. */
    update(camPos, time) {
      uniforms.time.value = time;
      uniforms.cam.value.set(camPos.x, camPos.y, camPos.z);
      if (renderer && !impostor.ready()) bake(renderer); // eenmalig (bake onthoudt de lopende belofte)
      if (impostor.failed() && uniforms.fadeOn.value) { // bak mislukt: geen impostor om naar te faden, de echte bomen blijven staan
        uniforms.fadeOn.value = 0;
        lastX = lastZ = lastY = Infinity; // forceer meteen een LOD-ronde met de noodstraal
      }
      const failed = uniforms.fadeOn.value === 0;
      if (Math.hypot(camPos.x - lastX, camPos.z - lastZ, camPos.y - lastY) < 2) return;
      lastX = camPos.x; lastZ = camPos.z; lastY = camPos.y;
      for (const s of state) {
        const d = treeDist(s.x, s.z, camPos.x, camPos.y, camPos.z);
        const lod = failed ? failLod(d, s.lod) : nearLod(d, s.lod); // noodval: vertakt tot ~250 m, daarbuiten verborgen
        if (lod === s.lod) continue;
        s.lod = lod;
        bark.setVisibleAt(s.b, !lod);
        leaves.setVisibleAt(s.l, !lod);
      }
    },
    /** Instances van boom i (zelfde volgorde als `items`, na het onderdek-filter): [[schors, id], [blad, id]] (omrijden, props.js). */
    instancesAt: (x, z) => { const s = byPos.get(`${Math.round(x * 10)},${Math.round(z * 10)}`); return s ? [[bark, s.b], [leaves, s.l]] : null; },
    /** Hoeveel bomen nu in het vertakte model staan. */
    nearCount: () => state.reduce((a, s) => a + (s.lod === 0), 0),
  };
  if (typeof window !== 'undefined') { window.__treeImpostor = impostor.stats; window.__trees = control; } // diagnose (A/B in de console)
  return control;
}
