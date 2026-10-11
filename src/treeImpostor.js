import * as THREE from 'three';
import { patchVegLight, SEASON_UNIFORMS, SEASON_HASH_GLSL, SEASON_LEAF_GLSL } from './materials.js';
import {
  IMPOSTOR_VIEWS, FADE_START, FADE_END, atlasLayout, modelBox,
} from './lib/treeImpostor.js';

/**
 * Boom-impostors: elk vertakt boommodel wordt bij het laden vanuit IMPOSTOR_VIEWS richtingen (8-hoek) onbelicht
 * (albedo + dekking) in één atlas-render-target gebakken. Ver weg tekent één Mesh met InstancedBufferGeometry per boom
 * een verticale billboard (draait om +y naar de camera), kiest de twee dichtstbijzijnde aanzichten en blendt ertussen.
 * Belichting volgt de zon/dagcyclus via MeshStandardMaterial met een bolnormaal van de kroon (ellipsoïde); de
 * overgang naar het vertakte model is een dither-fade op afstand (FADE_START..FADE_END, zelfde ruis als treeModels.js).
 * Werkt los van BatchedMesh/InstancedBatch (eigen mesh): 1 draw call + 1 in de schaduwpass, in beide paden.
 * Pure logica (indeling, aanzichtkeuze, afstanden): src/lib/treeImpostor.js.
 */

/** GLSL: interleaved-gradient-noise; zelfde als ditherNoise in lib/treeImpostor.js. */
export const TREE_DITHER_GLSL = 'float treeDither(vec2 p) { return fract(52.9829189 * fract(0.06711056 * p.x + 0.00583715 * p.y)); }\n';

const V = IMPOSTOR_VIEWS.toFixed(1);

const VERT_PARS = /* glsl */`
attribute vec4 iPos;   // x, y, z (voet), draaiing om +y
attribute vec4 iSize;  // breedte, hoogte, y-onderkant (m, geschaald), modelindex
attribute vec4 iCrown; // kroonmidden-y, halve kroonhoogte, kroonstraal (m, geschaald), -
attribute vec3 iTint;
uniform vec3 uTreeCam;
uniform vec2 uImpFade;
uniform vec4 uImpGrid; // kolommen, rijen, rand-u, rand-v (fractie van een tegel)
varying vec2 vImpUvA;
varying vec2 vImpUvB;
varying float vImpT;
varying float vImpFade;
varying vec3 vImpTint;
varying vec2 vImpXY;
varying vec2 vImpCrown;
varying vec3 vImpR;
varying vec3 vImpF;
varying float vImpH;
${SEASON_HASH_GLSL}
vec3 impWorld;
vec3 impFwd;
vec2 impTileUv(float k, vec2 q) {
  float row = floor((k + 0.5) / uImpGrid.x);
  float col = k - row * uImpGrid.x;
  vec2 g = uImpGrid.zw;
  return vec2((col + g.x + q.x * (1.0 - 2.0 * g.x)) / uImpGrid.x, (row + g.y + q.y * (1.0 - 2.0 * g.y)) / uImpGrid.y);
}
void impBillboard() {
  vec3 tp = iPos.xyz;
  vec3 camW = -(transpose(mat3(viewMatrix)) * viewMatrix[3].xyz); // camera van deze pass (hoofdbeeld of zon)
  vec2 d = camW.xz - tp.xz;
  float dl = length(d);
  d = dl > 1e-4 ? d / dl : vec2(0.0, 1.0);
  vec3 right = vec3(d.y, 0.0, -d.x);
  impFwd = vec3(d.x, 0.0, d.y);
  // overgangsafstand altijd vanaf de spelcamera (ook in de schaduwpass)
  float dist = length(vec3(tp.x - uTreeCam.x, tp.z - uTreeCam.z, uTreeCam.y * 0.5));
  vImpFade = clamp((dist - uImpFade.x) / (uImpFade.y - uImpFade.x), 0.0, 1.0);
  float lx = position.x * iSize.x;
  float ly = iSize.z + position.y * iSize.y;
  impWorld = vImpFade > 0.0 ? tp + right * lx + vec3(0.0, ly, 0.0) : tp; // dichtbij: ontaard (niets getekend)
  vImpXY = vec2(lx, ly - iCrown.x);
  vImpCrown = vec2(iCrown.z, iCrown.y);
  vImpTint = iTint;
  vImpH = seasonTreeHash(tp.xz);
  vImpR = normalize((viewMatrix * vec4(right, 0.0)).xyz);
  vImpF = normalize((viewMatrix * vec4(impFwd, 0.0)).xyz);
  float f = mod((atan(d.x, d.y) - iPos.w) / 6.28318531 * ${V}, ${V});
  float a = floor(f);
  vImpT = f - a;
  vec2 q = vec2(position.x + 0.5, position.y);
  vImpUvA = impTileUv(iSize.w * ${V} + a, q);
  vImpUvB = impTileUv(iSize.w * ${V} + mod(a + 1.0, ${V}), q);
}
`;

const FRAG_PARS = /* glsl */`
uniform sampler2D uImpAtlas;
uniform float uImpReady;
uniform vec2 uImpSize;
varying vec2 vImpUvA;
varying vec2 vImpUvB;
varying float vImpT;
varying float vImpFade;
varying vec3 vImpTint;
varying vec2 vImpXY;
varying vec2 vImpCrown;
varying vec3 vImpR;
varying vec3 vImpF;
varying float vImpH;
${TREE_DITHER_GLSL}
${SEASON_LEAF_GLSL}
/** Seizoen op een atlaskleur: blad (groen > rood) verkleurt; true = dit stukje blad is gevallen (cellen van 0,5 m). */
float impLeafness(vec3 c) { return smoothstep(0.0, 0.06, c.g - c.r); }
bool impSeasonDrop(vec3 c) {
  vec2 q = floor(vImpXY * 2.0) + floor(vImpH * 977.0);
  float seed = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
  return impLeafness(c) > 0.5 && seasonDrop(seed, vImpH);
}
vec4 impSample() {
  vec4 c = mix(texture2D(uImpAtlas, vImpUvA), texture2D(uImpAtlas, vImpUvB), vImpT);
  // dekking krimpt in de kleinere mipmaps (gemiddelde van blad en gat): naar verhouding ophogen
  vec2 px = vImpUvA * uImpSize;
  float lod = 0.5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))));
  c.rgb /= max(c.a, 0.004); // gebakken met zwart als achtergrond: terug naar ongemengde kleur
  c.a = min(1.0, c.a * (1.0 + 0.3 * clamp(lod, 0.0, 4.0)));
  return c;
}
`;

/** Materialen voor de impostor (hoofdbeeld + schaduw) met gedeelde uniforms `U`. */
function impostorMaterials(U) {
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, metalness: 0, alphaTest: 0.5, alphaToCoverage: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <beginnormal_vertex>', 'impBillboard();\nvec3 objectNormal = impFwd;')
      .replace('#include <begin_vertex>', 'vec3 transformed = impWorld;');
    patchVegLight(sh); // 's nachts gedimd, zoals het overige groen
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <map_fragment>', `{
  if (uImpReady < 0.5 || treeDither(gl_FragCoord.xy) >= vImpFade) discard;
  vec4 ic = impSample();
  if (impSeasonDrop(ic.rgb)) discard;
  ic.rgb = mix(ic.rgb, seasonLeaf(ic.rgb, vImpH), impLeafness(ic.rgb));
  diffuseColor.rgb *= ic.rgb * vImpTint;
  diffuseColor.a = ic.a;
}`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{
  // bolnormaal van de kroon (ellipsoïde); stam en rand onder/naast de kroon schuiven naar 'naar de camera'
  vec2 q = vImpXY / vImpCrown;
  float l = length(q);
  vec2 qc = l > 1.0 ? q / l : q;
  float qz = sqrt(max(0.0, 1.0 - dot(qc, qc)));
  vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 n = normalize(vImpR * (qc.x / vImpCrown.x) + up * (qc.y / vImpCrown.y) + vImpF * (qz / vImpCrown.x));
  normal = normalize(mix(n, vImpF, smoothstep(1.0, 1.6, l)));
  nonPerturbedNormal = normal;
}`);
  };
  mat.customProgramCacheKey = () => 'tree-impostor';

  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', 'impBillboard();\nvec3 transformed = impWorld;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ vec4 ic = impSample(); if (uImpReady < 0.5 || ic.a < 0.5 || impSeasonDrop(ic.rgb)) discard; }');
  };
  depth.customProgramCacheKey = () => 'tree-impostor-depth';
  return { mat, depth };
}

/**
 * Bouwt de impostor-mesh (atlas volgt later met `bake`).
 * @param {Map<string, {bark: THREE.BufferGeometry, leaves: THREE.BufferGeometry}>} models  volgorde = modelindex
 * @param {{model:number, x:number, y:number, z:number, rot:number, sxz:number, sy:number, tint:THREE.Color}[]} trees
 * @param {Map<string, {cy:number, ry:number, r:number}>} crowns  kroonmaten per model (ongeschaald)
 * @param {{time:{value:number}, cam:{value:THREE.Vector3}}} shared  gedeelde uniforms met de bomenmaterialen
 */
export function createTreeImpostors(models, trees, crowns, shared) {
  const keys = [...models.keys()];
  const layout = atlasLayout(keys.length);
  const boxes = keys.map((k) => modelBox([models.get(k).bark.attributes.position.array, models.get(k).leaves.attributes.position.array]));

  const U = {
    uTreeCam: shared.cam,
    uImpFade: { value: new THREE.Vector2(FADE_START, FADE_END) },
    uImpGrid: { value: new THREE.Vector4(layout.cols, layout.rows, layout.gutter / layout.tileW, layout.gutter / layout.tileH) },
    uImpSize: { value: new THREE.Vector2(layout.width, layout.height) },
    uImpAtlas: { value: null },
    uImpReady: { value: 0 },
    uSeason: SEASON_UNIFORMS.uSeason,
  };
  const { mat, depth } = impostorMaterials(U);

  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const n = trees.length;
  const pos = new Float32Array(n * 4), size = new Float32Array(n * 4), crown = new Float32Array(n * 4), tint = new Float32Array(n * 3);
  trees.forEach((t, i) => {
    const b = boxes[t.model], c = crowns.get(keys[t.model]);
    pos.set([t.x, t.y, t.z, t.rot], i * 4);
    size.set([2 * b.r * t.sxz, (b.y1 - b.y0) * t.sy, b.y0 * t.sy, t.model], i * 4);
    crown.set([c.cy * t.sy, Math.max(0.5, c.ry * t.sy), Math.max(0.5, c.r * t.sxz), 0], i * 4);
    tint.set([t.tint.r, t.tint.g, t.tint.b], i * 3);
  });
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 4));
  geo.setAttribute('iSize', new THREE.InstancedBufferAttribute(size, 4));
  geo.setAttribute('iCrown', new THREE.InstancedBufferAttribute(crown, 4));
  geo.setAttribute('iTint', new THREE.InstancedBufferAttribute(tint, 3));
  geo.instanceCount = n;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'boom-impostor';
  mesh.frustumCulled = false; // posities zitten in de instance-attributen; de GPU knipt af
  mesh.castShadow = true;
  mesh.receiveShadow = false; // de camera-billboard zou de eigen zon-billboard als schaduw krijgen
  mesh.customDepthMaterial = depth;
  mesh.userData.noLift = true;

  let target = null, baking = null, failed = false;
  /**
   * Bakt de atlas (eenmalig; daarna tekent de impostor). De twee bakshaders worden eerst parallel gecompileerd
   * (compileAsync), zodat het laden er niet op wacht; het renderen zelf duurt een paar ms. Herstelt de renderer-toestand.
   * @returns {Promise<THREE.WebGLRenderTarget>}
   */
  function bake(renderer, opts) {
    baking ??= bakeNow(renderer, opts).catch((e) => { failed = true; console.warn('boom-impostors bakken mislukt; de echte bomen blijven op afstand zichtbaar', e); return null; });
    return baking;
  }
  async function bakeNow(renderer, opts) {
    const { barkTex, leafTex, barkTint, leafTint } = opts;
    const t0 = performance.now();
    target = new THREE.WebGLRenderTarget(layout.width, layout.height, {
      samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      colorSpace: THREE.SRGBColorSpace, depthBuffer: true,
    });
    target.texture.anisotropy = 4;
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(0, layout.cols, layout.rows, 0, 0.1, 100);
    cam.position.z = 50;
    const barkMat = new THREE.MeshBasicMaterial({ vertexColors: true, map: barkTex });
    const leafMat = new THREE.MeshBasicMaterial({ vertexColors: true, map: leafTex, alphaTest: 0.3, side: THREE.DoubleSide });
    const gu = U.uImpGrid.value.z, gv = U.uImpGrid.value.w;
    const M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Matrix4(), R = new THREE.Matrix4();
    const meshes = [];
    keys.forEach((k, mi) => {
      const m = models.get(k), b = boxes[mi];
      const bark = new THREE.InstancedMesh(m.bark, barkMat, IMPOSTOR_VIEWS);
      const leaves = new THREE.InstancedMesh(m.leaves, leafMat, IMPOSTOR_VIEWS);
      const sx = (1 - 2 * gu) / (2 * b.r), sy = (1 - 2 * gv) / (b.y1 - b.y0);
      for (let v = 0; v < IMPOSTOR_VIEWS; v++) {
        const tile = mi * IMPOSTOR_VIEWS + v, col = tile % layout.cols, row = Math.floor(tile / layout.cols);
        // aanzicht v = model gezien vanuit lokale richting θv: model −θv draaien en vanaf +z bekijken
        R.makeRotationY(-(v / IMPOSTOR_VIEWS) * Math.PI * 2);
        S.makeScale(sx, sy, sx);
        T.makeTranslation(col + 0.5, row + gv - b.y0 * sy, 0);
        M.multiplyMatrices(T, S).multiply(R);
        bark.setMatrixAt(v, M); leaves.setMatrixAt(v, M);
        bark.setColorAt(v, barkTint(k)); leaves.setColorAt(v, leafTint(k));
      }
      bark.frustumCulled = leaves.frustumCulled = false;
      meshes.push(bark, leaves);
      scene.add(bark, leaves);
    });
    stats.bakeSetupMs = Math.round(performance.now() - t0);
    if (renderer.compileAsync) { try { await renderer.compileAsync(scene, cam); } catch { /* dan compileert render() het */ } }
    const t1 = performance.now();
    const prevTarget = renderer.getRenderTarget(), prevColor = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    try {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(scene, cam);
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.setClearColor(prevColor, prevAlpha);
      renderer.shadowMap.autoUpdate = prevShadow;
    }
    for (const m of meshes) m.dispose();
    barkMat.dispose(); leafMat.dispose();
    U.uImpAtlas.value = target.texture;
    U.uImpReady.value = 1;
    stats.bakeRenderMs = Math.round(performance.now() - t1);
    stats.bakeMs = Math.round(performance.now() - t0);
    opts.done?.();
    return target;
  }

  const stats = { trees: n, models: keys.length, atlas: `${layout.width}×${layout.height}`, atlasMB: +(layout.bytes / 1048576).toFixed(2), bakeMs: null };
  return { mesh, bake, stats, layout, uniforms: U, ready: () => U.uImpReady.value > 0.5, failed: () => failed };
}
