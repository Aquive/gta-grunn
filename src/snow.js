// Sneeuw: een witte laag op alles wat naar boven kijkt, vallende vlokken rond de camera en een koelere, lichtere sfeer.
// Aan/uit/auto in het menu (localStorage 'gta-grun.sneeuw'), `?sneeuw=1|0` gaat voor; auto = 15 dec – 15 jan.
//
// Centrale patch: dit bestand moet de EERSTE import van main.js zijn. installSnowPatch() maakt van
// Material.prototype.onBeforeCompile/customProgramCacheKey een accessor, zodat ELK belicht materiaal (Lambert, Phong,
// Standard, Physical, Toon; ook met eigen onBeforeCompile) na de eigen patch de sneeuwlaag krijgt (lib/snow.js
// injectSnow). Eén gedeeld uniform SNOW.uSnowAmt (0..1): aan/uit en de overgang zonder hercompileren. Soort per
// materiaal via material.userData.snow (vóór de eerste render zetten):
//   undefined → vol (daken, auto's, banken, kades, boomkruinen) · 'grond' · 'weg' · false = nooit sneeuw (water, binnen).
// layers.js zet de laagnaam ('GREEN', 'ROAD', …) als soort; water (userData.waterPatched) krijgt nooit sneeuw.
// ShaderMaterial/MeshBasic/diepte hebben de ankers niet en blijven ongemoeid.
import * as THREE from 'three';
import { setFogMod } from './lib/fogMods.js';
import { injectSnow, snowKindOf, snowStep, snowWanted, parseSnowParam, nextSnowMode, validSnowMode, SNOW_KEY } from './lib/snow.js';
import { WIND } from './wind.js';
import { RAIN_UNIFORMS as RU } from './rainUniforms.js';

/** Gedeelde uniforms: uSnowAmt 0..1 (laag), uSnowColor (lineair, licht blauwig wit). */
export const SNOW = {
  uSnowAmt: { value: 0 },
  uSnowColor: { value: new THREE.Color(0.8, 0.83, 0.88) },
};

let installed = false;
const OBC = new WeakMap(), KEY = new WeakMap();
const P = THREE.Material.prototype;
const NOOP = P.onBeforeCompile;

/**
 * Heeft de shader al een regen-dekkingsveld (`uCoverTex`, lib/rainCover.js), dan is `uSnowCoverTex` dezelfde textuur:
 * als alias, zodat er geen tweede textuureenheid verbruikt wordt (bgt-bestrating zat met BatchedMesh op 17 van 16).
 */
export function shareCoverSampler(shader) {
  const OWN = 'uniform highp sampler2D uCoverTex;', SNOW = 'uniform highp sampler2D uSnowCoverTex;';
  const fs = shader.fragmentShader;
  const own = fs.indexOf(OWN), snow = fs.indexOf(SNOW);
  if (own < 0 || snow < 0) return false;
  // de sneeuwcode staat vaak vóór de regencode: de (enige) declaratie verhuist dan naar de plek van de sneeuwdeclaratie
  shader.fragmentShader = own < snow
    ? fs.replace(SNOW, '#define uSnowCoverTex uCoverTex')
    : fs.replace(OWN, '').replace(SNOW, `${OWN}\n#define uSnowCoverTex uCoverTex`);
  delete shader.uniforms.uSnowCoverTex;
  return true;
}

function applySnow(material, shader) {
  const ud = material.userData;
  if (!ud || ud.waterPatched) return;
  const kind = snowKindOf(ud.snow);
  const out = injectSnow(shader.vertexShader, shader.fragmentShader, kind);
  if (!out) return;
  shader.vertexShader = out.vertexShader;
  shader.fragmentShader = out.fragmentShader;
  shader.uniforms.uSnowAmt = SNOW.uSnowAmt;
  shader.uniforms.uSnowColor = SNOW.uSnowColor;
  shader.uniforms.uSnowCoverTex = RU.uCoverTex; // gedeeld met de regen (rainExtras vult hem, ook bij sneeuw)
  shareCoverSampler(shader);
  shader.uniforms.uSnowCoverOrigin = RU.uCoverOrigin;
}

function wrapCompile(fn) {
  const w = function (shader, renderer) {
    fn.call(this, shader, renderer);
    if (this?.isMaterial) applySnow(this, shader); // genest aangeroepen zonder `this` (depth.js): de buitenste doet het
  };
  w.snowUser = fn;
  return w;
}
function wrapKey(fn) {
  const w = function () { return `${fn.call(this)}|snow${this?.isMaterial ? snowKindOf(this.userData?.snow) : ''}`; };
  w.snowKey = true;
  return w;
}
const DEFAULT_COMPILE = wrapCompile(NOOP);
const DEFAULT_KEY = wrapKey(function () { return String(OBC.get(this)?.snowUser ?? NOOP); });

/** Eenmalig, vóór er materialen gemaakt worden (eerste import van main.js). */
export function installSnowPatch() {
  if (installed) return;
  installed = true;
  Object.defineProperty(P, 'onBeforeCompile', {
    configurable: true,
    get() { return OBC.get(this) ?? DEFAULT_COMPILE; },
    set(fn) { OBC.set(this, typeof fn === 'function' ? (fn.snowUser ? fn : wrapCompile(fn)) : DEFAULT_COMPILE); },
  });
  Object.defineProperty(P, 'customProgramCacheKey', {
    configurable: true,
    get() { return KEY.get(this) ?? DEFAULT_KEY; },
    set(fn) { KEY.set(this, typeof fn === 'function' ? (fn.snowKey ? fn : wrapKey(fn)) : DEFAULT_KEY); },
  });
}

// `?sneeuw=0` = A/B zonder shaderpatch (zoals vóór de sneeuw); dan kan het menu sneeuw pas na herladen aanzetten.
const PARAM = typeof location === 'undefined' ? null : parseSnowParam(location.search);
if (PARAM !== false && typeof window !== 'undefined') installSnowPatch();

export function loadSnowMode(storage = globalThis.localStorage) {
  try { return validSnowMode(storage?.getItem(SNOW_KEY)); } catch { return 'auto'; }
}

// --- vallende sneeuw ---------------------------------------------------------------------------------------------------
export const SNOW_FLAKES = 9000;
const BOX = 24; // m: herhalend volume rond de camera

function createFlakes(scene, count) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  let s = 0x9e3779b9; // vaste reeks: elke keer dezelfde vlokken
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, rnd), 4));
  geometry.instanceCount = 0;
  const uniforms = { clock: { value: 0 }, light: { value: 1 }, calm: { value: 0 }, wind: WIND };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
    uniform float clock, light, calm;
    uniform vec4 wind;
    attribute vec4 seed;
    varying vec2 v;
    varying float a;
    void main(){
      float fall = mix(0.7 + 0.7 * seed.w, 0.35 + 0.25 * seed.w, calm);
      float t = clock;
      vec3 drift = vec3(wind.x, 0.0, wind.y) * (0.4 + 2.6 * wind.w) * (1.0 - 0.6 * calm);
      vec3 sway = (1.0 - calm) * vec3(sin(t * (0.9 + seed.x) + seed.y * 40.0), 0.0, cos(t * (0.7 + seed.z) + seed.x * 40.0)) * 0.35;
      vec3 vel = vec3(0.0, -fall, 0.0) + drift;
      vec3 delta = mod(seed.xyz * ${BOX}.0 + vel * t + sway - cameraPosition, ${BOX}.0) - ${BOX / 2}.0;
      vec3 world = delta + cameraPosition;
      float d = length(delta);
      vec4 view = viewMatrix * vec4(world, 1.0);
      float r = (0.007 + 0.009 * seed.w) + d * 0.0011; // nooit kleiner dan ~1 px
      view.xy += position.xy * r;
      gl_Position = projectionMatrix * view;
      v = position.xy;
      a = smoothstep(0.25, 1.2, d) * (1.0 - smoothstep(${BOX / 2 - 4}.0, ${BOX / 2}.0, d)) * (0.55 + 0.45 * seed.z);
    }`,
    fragmentShader: /* glsl */ `
    uniform float light;
    varying vec2 v;
    varying float a;
    void main(){
      float r = dot(v, v);
      if (r > 1.0) discard;
      gl_FragColor = vec4(vec3(0.93, 0.95, 1.0) * light, a * (1.0 - r));
    }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'sneeuwvlokken';
  mesh.frustumCulled = false;
  mesh.renderOrder = 70;
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, geometry, uniforms };
}

/**
 * Sneeuw aan/uit en elk frame bijwerken. `date()` = speldatum (auto), `hemi` = HemisphereLight (grondkaatsing).
 * update(dt) ná weather.update (die mist en dayMode zet): mist/achtergrond koeler en lichter, zicht iets
 * korter, het grondlicht van de hemi witter. Elk frame vanaf de laatste basis van daycycle/weer (geen opstapeling).
 */
export function createSnow({ scene, hemi = null, date = () => null, flash = () => {}, storage = globalThis.localStorage, count = SNOW_FLAKES } = {}) {
  let mode = loadSnowMode(storage);
  const flakes = createFlakes(scene, count);
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  flakes.uniforms.calm.value = reduced ? 1 : 0;
  const wanted = () => snowWanted({ param: PARAM, mode, date: date() });
  SNOW.uSnowAmt.value = installed && wanted() ? 1 : 0; // bij het laden meteen goed, geen opbouw

  const base = { fog: new THREE.Color(), bg: new THREE.Color(), near: 0, far: 0, ground: new THREE.Color() };
  const mine = { fog: new THREE.Color(), bg: new THREE.Color(), near: -1, far: -1, ground: new THREE.Color() };
  const cool = new THREE.Color();
  let applied = 0;

  function applyLook(k) {
    const fog = scene.fog, bg = scene.background?.isColor ? scene.background : null;
    if (fog) {
      if (!fog.color.equals(mine.fog)) base.fog.copy(fog.color);
      const lum = base.fog.r * 0.2126 + base.fog.g * 0.7152 + base.fog.b * 0.0722;
      cool.setRGB(lum * 0.96, lum * 1.0, lum * 1.08).multiplyScalar(1.12);
      mine.fog.copy(base.fog).lerp(cool, 0.45 * k);
      fog.color.copy(mine.fog);
      setFogMod(scene, 'sneeuw', 1 - 0.3 * k, 1 - 0.28 * k); // near/far via lib/fogMods.js (samen met de torenmodus)
    }
    if (bg) {
      if (!bg.equals(mine.bg)) base.bg.copy(bg);
      const lum = base.bg.r * 0.2126 + base.bg.g * 0.7152 + base.bg.b * 0.0722;
      mine.bg.copy(base.bg).lerp(cool.setRGB(lum * 0.96, lum, lum * 1.08).multiplyScalar(1.12), 0.45 * k);
      bg.copy(mine.bg);
    }
    if (hemi) {
      if (!hemi.groundColor.equals(mine.ground)) base.ground.copy(hemi.groundColor);
      mine.ground.copy(base.ground).lerp(cool.set('#d8dee8'), 0.6 * k);
      hemi.groundColor.copy(mine.ground);
    }
  }

  const api = {
    mesh: flakes.mesh,
    get mode() { return mode; },
    get on() { return wanted(); },
    get amount() { return SNOW.uSnowAmt.value; },
    /** Menuknop: auto → aan → uit; onthouden. Geeft de nieuwe stand terug. */
    cycle() {
      mode = nextSnowMode(mode);
      try { storage?.setItem(SNOW_KEY, mode); } catch { /* geen opslag */ }
      if (!installed && wanted()) flash('Sneeuw: herlaad zonder ?sneeuw=0');
      return mode;
    },
    /** Directe schakelaar (hoofd-UI): staat hij nu aan → 'uit', anders 'aan'; onthouden. */
    toggle() {
      mode = wanted() ? 'uit' : 'aan';
      try { storage?.setItem(SNOW_KEY, mode); } catch { /* geen opslag */ }
      if (!installed && wanted()) flash('Sneeuw: herlaad zonder ?sneeuw=0');
      return mode;
    },
    label() {
      const name = { auto: 'auto', aan: 'aan', uit: 'uit' }[mode];
      return `Sneeuw: ${name}${mode === 'auto' ? ` (${wanted() ? 'aan' : 'uit'})` : ''}${PARAM != null ? ' · URL' : ''}`;
    },
    update(dt) {
      dt = Math.max(0, dt);
      const target = installed && wanted() ? 1 : 0;
      const k = snowStep(SNOW.uSnowAmt.value, target, dt);
      SNOW.uSnowAmt.value = k;
      if (k > 0 || applied > 0) applyLook(k);
      applied = k;
      // vlokken: niet als het regent (dan dooit het), 's nachts gedimd
      const fall = k * (1 - Math.min(1, RU.uShower.value * 3));
      flakes.geometry.instanceCount = Math.floor(count * fall);
      flakes.mesh.visible = flakes.geometry.instanceCount > 0;
      if (flakes.mesh.visible) {
        flakes.uniforms.clock.value = (flakes.uniforms.clock.value + dt) % 3600;
        flakes.uniforms.light.value = 1 - 0.72 * RU.uNight.value;
      }
    },
  };
  return api;
}
