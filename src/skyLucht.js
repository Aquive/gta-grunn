// Fysisch gebaseerde lucht (?lucht=1, standaard): atmosferische verstrooiing (lib/lucht.js SCATTER_GLSL) in een
// kubus, daarover per frame wolken, zon, maan (met fase) en sterren; periodiek een PMREM-omgevingsmap van dezelfde
// lucht (scene.environment) voor de hemel- en grondbelichting en de spiegelingen. Licht/kleuren: daycycle.js
// (scene.userData.lucht). Opzet naar leuven.site (bart6114/leuven.site, MIT): wolkendek, bewolking, stadslicht.
import * as THREE from 'three';
import { SCATTER_GLSL, envNeedsBake, ENV_RULES } from './lib/lucht.js';
import { GRONINGEN } from './lib/sun.js';
import { scrollWater } from './materials.js';
import { parseBeeld } from './lib/beeld.js';
import { createSkyFoto, FOTO_GLSL } from './skyFoto.js';

/** ?beeld=2: HDR-lucht van foto's (src/skyFoto.js) als koepel en omgevingsmap; tot de eerste foto er is de oude lucht. */
const BEELD = typeof location !== 'undefined' && parseBeeld(location.search);
const DEFS = BEELD ? { BEELD: '' } : {};

const SKY_R = 1400;
const RAW_SIZE = 256, ENV_SIZE = 128;
/** Versterking zonder tonemapping (lineair → scherm clipt): totdat de AgX-pass er is. Met tonemapping 1. */
export const LDR_GAIN = 0.55;

/** Tegelbare value-noise (R8, 256²) voor het wolkendek: 3 texture-lookups i.p.v. fbm in de shader. */
function noiseTexture() {
  const N = 256, data = new Uint8Array(N * N);
  const hash = (x, y, o) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(o + 1, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < 4; o++) {
      const P = 16 << o, f = P / N, fx = x * f, fy = y * f, ix = Math.floor(fx), iy = Math.floor(fy); // periode P cellen = tegelbaar
      const tx = sm(fx - ix), ty = sm(fy - iy), w = (i) => ((i % P) + P) % P;
      const a = hash(w(ix), w(iy), o), b = hash(w(ix + 1), w(iy), o), c = hash(w(ix), w(iy + 1), o), d = hash(w(ix + 1), w(iy + 1), o);
      v += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty); tot += amp; amp *= 0.5;
    }
    data[y * N + x] = Math.round((v / tot) * 255);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const COMMON = /* glsl */`
uniform vec3 uSunDir, uMoonDir, uSunCol, uCloudAmb, uCloudy, uGlow, uFog, uGround;
uniform float uCover, uThick, uNight, uTime;
uniform sampler2D uNoise;
uniform vec2 uWind;
// wolkendek: geprojecteerd op een vlak boven de stad, 3 octaven uit de ruistextuur; zelfschaduw door één stap naar
// de zon (naar leuven.site stormFront). Geeft (kleur, dekking).
float cloudMass(vec2 p) { return texture2D(uNoise, p).r * 0.6 + texture2D(uNoise, p * 2.7 + 0.31).r * 0.28 + texture2D(uNoise, p * 7.3 + 0.73).r * 0.12; }
vec4 cloudLayer(vec3 d) {
  if (d.y <= 0.0) return vec4(0.0);
  vec2 p = d.xz / (d.y + 0.1) * 0.09 + uWind * uTime;
  float m = cloudMass(p);
  float lo = 0.70 - 0.42 * uCover, hi = lo + 0.20 - 0.08 * uCover;
  float cov = smoothstep(lo, hi, m) * smoothstep(0.0, 0.10, d.y);
  cov = max(cov, uThick * smoothstep(-0.02, 0.06, d.y));
  float m2 = cloudMass(p + uSunDir.xz * 0.012);
  float bright = clamp(0.5 + 3.2 * (m - m2), 0.0, 1.0);
  float fwd = pow(max(dot(d, uSunDir), 0.0), 6.0);
  float dense = smoothstep(lo, 1.0, m);
  vec3 c = uCloudAmb * mix(1.05, 0.62, dense) + uSunCol * (0.10 + 0.45 * bright + 0.9 * fwd) * (1.0 - 0.7 * uThick);
  c = mix(c, uCloudy * mix(1.08, 0.78, dense), uThick);
  c += uGlow * 2.2 * (0.5 + 0.5 * dense); // stadsgloed onder de wolken 's nachts
  return vec4(c, cov);
}
`;

/** Pass 1 (kubus 256²): alleen de atmosfeer, zon- en nachtlucht, zonder wolken/schijven. */
const ATMO_FRAG = /* glsl */`
uniform vec3 uSunDir, uNightZen, uNightHor, uGlow, uMoonSky;
uniform float uAdapt;
varying vec3 vDir;
${SCATTER_GLSL}
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 c = skyScatter(d, uSunDir) * uAdapt;
  float hz = exp(-h * 7.0);
  c += mix(uNightZen, uNightHor, hz) + uGlow * hz + uMoonSky * (0.4 + 0.6 * hz);
  gl_FragColor = vec4(c, 1.0);
}
`;

/** Pass 2 (kubus 128² → PMREM): lucht + wolken + grond eronder, zonder zonneschijf. */
const ENV_FRAG = /* glsl */`
uniform samplerCube uSky;
varying vec3 vDir;
${COMMON}
#ifdef BEELD
${FOTO_GLSL}
#endif
void main() {
  vec3 d = normalize(vDir);
  vec3 sky = vec3(0.0);
  #ifdef BEELD
  if (uFoto < 0.999) { sky = textureCube(uSky, vec3(d.x, max(d.y, 0.0), d.z)).rgb; vec4 cl = cloudLayer(d); sky = mix(sky, cl.rgb, cl.a); }
  if (uFoto > 0.001) sky = mix(sky, bPhoto(d), uFoto);
  #else
  sky = textureCube(uSky, vec3(d.x, max(d.y, 0.0), d.z)).rgb;
  vec4 cl = cloudLayer(d);
  sky = mix(sky, cl.rgb, cl.a);
  #endif
  sky = mix(uFog, sky, smoothstep(0.0, 0.06, d.y));
  vec3 c = d.y >= 0.0 ? sky : mix(uFog, uGround, smoothstep(0.0, -0.12, d.y));
  gl_FragColor = vec4(c, 1.0);
}
`;

/** Koepel (per frame): kubus + drijvende wolken + zon, maan met fase, sterren; × uGain, tonemapping. */
const DOME_FRAG = /* glsl */`
uniform samplerCube uSky;
uniform vec3 uSunTrue, uMoonCol;
uniform float uDomeK, uGain, uStars, uMoonIllum, uSunVis, uMoonVis;
uniform mat3 uStarRot;
varying vec3 vDir;
${COMMON}
#ifdef BEELD
${FOTO_GLSL}
#endif
float skyHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float lum3(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
void main() {
  vec3 d = normalize(vDir);
  vec3 col = vec3(0.0);
  float starK = 1.0;
  #ifdef BEELD
  if (uFoto < 0.999) col = textureCube(uSky, vec3(d.x, max(d.y, 0.0), d.z)).rgb;
  if (uFoto > 0.001) { vec3 ph = bPhoto(d); col = mix(col, ph, uFoto); starK = 1.0 - uFoto * smoothstep(0.4, 1.2, lum3(ph) / max(uFlatL, 1e-6)); } // sterren niet door wolken
  #else
  col = textureCube(uSky, vec3(d.x, max(d.y, 0.0), d.z)).rgb;
  #endif
  float up = smoothstep(0.0, 0.25, d.y);
  // sterren (draaien met de sterrentijd om de pool), uitdovend naar de horizon
  if (uStars > 0.001 && d.y > 0.0) {
    vec3 sd = uStarRot * d;
    vec3 p = sd * 160.0, c = floor(p), f = fract(p) - 0.5;
    float r = skyHash(c);
    if (r > 0.972) {
      vec3 o = (vec3(skyHash(c + 1.3), skyHash(c + 2.7), skyHash(c + 5.1)) - 0.5) * 0.4;
      float s = smoothstep(0.30, 0.0, length(f - o));
      float tw = 0.75 + 0.25 * sin(uTime * (1.3 + 4.0 * fract(r * 71.0)) + r * 400.0);
      float mag = 0.15 + 0.85 * pow((r - 0.972) / 0.028, 3.0);
      vec3 tint = mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.85, 1.0), fract(r * 37.0));
      col += tint * s * mag * tw * uStars * 0.35 * up * starK;
    }
  }
  // maan: schijf (0,7°) met fase (belicht vanuit de echte zonrichting), mare-vlekken, aardschijn en halo
  float md = dot(d, uMoonDir);
  if (uMoonVis > 0.001) {
    float R = 0.0122; // rad
    vec3 t1 = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0) + vec3(1e-4))), t2 = cross(t1, uMoonDir);
    vec2 q = vec2(dot(d, t1), dot(d, t2)) / R;
    float r2 = dot(q, q);
    if (r2 < 1.2) {
      float disc = smoothstep(1.0, 0.9, r2);
      vec3 n = normalize(q.x * t1 + q.y * t2 - uMoonDir * sqrt(max(0.0, 1.0 - r2)));
      float lit = smoothstep(-0.05, 0.1, dot(n, uSunTrue));
      float mare = 0.78 + 0.22 * smoothstep(0.35, 0.65, texture2D(uNoise, q * 0.18 + 0.5).r);
      col = mix(col, uMoonCol * (lit * mare + 0.015), disc * uMoonVis);
    }
    col += uMoonCol * 0.06 * pow(max(md, 0.0), 2000.0) * uMoonIllum * uMoonVis + uMoonCol * 0.012 * pow(max(md, 0.0), 60.0) * uMoonIllum * uMoonVis;
  }
  // zon: schijf (0,27°) in HDR, begrensd zodat bloom niet ontploft
  float sd = dot(d, uSunTrue);
  col += uSunCol * smoothstep(0.999985, 0.999991, sd) * 40.0 * uSunVis;
  // wolken drijven over alles heen (met ?beeld=2 zitten ze in de foto)
  #ifdef BEELD
  if (uFoto < 0.999) { vec4 cl = cloudLayer(d); col = mix(col, cl.rgb, cl.a * (1.0 - uFoto)); }
  #else
  vec4 cl = cloudLayer(d);
  col = mix(col, cl.rgb, cl.a);
  #endif
  // aansluiting op de mist aan de horizon en eronder
  col = mix(uFog, col, smoothstep(-0.005, 0.07, d.y));
  gl_FragColor = vec4(col * uGain * uDomeK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const VERT = 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';

const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });

/** Gedeelde uniforms van de wolkenlaag (env-pass en koepel). */
function commonUniforms(noise) {
  return {
    uSunDir: v3(0, 1, 0), uMoonDir: v3(0, -1, 0), uSunCol: v3(), uCloudAmb: v3(0.4, 0.45, 0.5), uCloudy: v3(0.5, 0.5, 0.5),
    uGlow: v3(), uFog: v3(0.6, 0.65, 0.7), uGround: v3(0.2, 0.18, 0.16),
    uCover: { value: 0.3 }, uThick: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 },
    uNoise: { value: noise }, uWind: { value: new THREE.Vector2(0.0012, 0.0005) },
  };
}

/**
 * Rig: atmosfeerkubus (256²), env-kubus (128²) en een vaste PMREM-target (zelfde texture-object bij elke bake, zodat
 * geen enkel materiaal opnieuw compileert). `bake(L)` vult alles opnieuw vanuit de luchtstand L (daycycle).
 */
function createRig(renderer) {
  const noise = noiseTexture();
  const foto = BEELD ? createSkyFoto() : null;
  const rawRT = new THREE.WebGLCubeRenderTarget(RAW_SIZE, { type: THREE.HalfFloatType, generateMipmaps: false });
  const envRT = new THREE.WebGLCubeRenderTarget(ENV_SIZE, { type: THREE.HalfFloatType, generateMipmaps: false });
  const geo = new THREE.SphereGeometry(1, 32, 16);
  const atmoMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false,
    uniforms: { uSunDir: v3(0, 1, 0), uNightZen: v3(), uNightHor: v3(), uGlow: v3(), uMoonSky: v3(), uAdapt: { value: 1 } },
    vertexShader: VERT, fragmentShader: ATMO_FRAG,
  });
  const common = commonUniforms(noise);
  const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false,
    uniforms: { ...THREE.UniformsUtils.clone(common), uNoise: { value: noise }, uSky: { value: rawRT.texture }, ...(foto?.uniforms ?? {}) },
    vertexShader: VERT, fragmentShader: ENV_FRAG, defines: DEFS,
  });
  const atmoScene = new THREE.Scene(), envScene = new THREE.Scene();
  atmoScene.add(new THREE.Mesh(geo, atmoMat));
  envScene.add(new THREE.Mesh(geo, envMat));
  const atmoCam = new THREE.CubeCamera(0.1, 10, rawRT), envCam = new THREE.CubeCamera(0.1, 10, envRT);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let target = null;
  const stats = { bakes: 0, lastMs: 0, maxMs: 0, at: 0, reasons: {} };

  function setFrom(u, L, au) {
    const s = L.sky;
    u.uSunDir.value.set(...L.sunDir);
    u.uMoonDir.value.set(...L.moonDir);
    u.uSunCol.value.set(...s.sun).multiplyScalar(1 / Math.PI);
    u.uCloudAmb.value.set(...s.zenith.map((v, j) => 0.55 * v + 0.45 * s.horizon[j]));
    u.uCloudy.value.set(...s.cloudy);
    u.uGlow.value.set(...s.glow);
    u.uFog.value.set(...s.fog);
    u.uGround.value.set(...s.ground);
    u.uCover.value = L.cover; u.uThick.value = s.thick; u.uNight.value = s.night;
    if (au) {
      au.uSunDir.value.set(...L.sunDir);
      au.uNightZen.value.set(...s.nightZen); au.uNightHor.value.set(...s.nightHor);
      au.uGlow.value.set(...s.glow); au.uMoonSky.value.set(...s.moonSky); au.uAdapt.value = s.adapt ?? 1;
    }
  }

  function bake(L, time = 0, reason = 'zon') {
    const t0 = performance.now();
    setFrom(envMat.uniforms, L, atmoMat.uniforms);
    envMat.uniforms.uTime.value = time;
    if (!(foto && foto.uniforms.uFoto.value >= 0.999)) atmoCam.update(renderer, atmoScene); // foto staat er helemaal: atmosfeerkubus niet nodig
    envCam.update(renderer, envScene);
    target = pmrem.fromCubemap(envRT.texture, target);
    const ms = performance.now() - t0;
    stats.bakes++; stats.lastMs = ms; stats.maxMs = Math.max(stats.maxMs, ms);
    stats.reasons[reason] = (stats.reasons[reason] ?? 0) + 1;
    return target.texture;
  }
  return { bake, rawRT, noise, setFrom, stats, foto, get texture() { return target?.texture; }, commonUniforms: common };
}

/** Standaard luchtstand (middag, half bewolkt) voor de eerste bake vóór de daycycle er is. */
function defaultState() {
  const e = 45 * Math.PI / 180;
  return {
    sunDir: [-Math.cos(e) * 0.3, Math.sin(e), Math.cos(e) * 0.95], moonDir: [0, -1, 0], cover: 0.3,
    sky: {
      sun: [9, 8.3, 6.8], zenith: [0.12, 0.24, 0.48], horizon: [0.8, 0.9, 0.85], ground: [0.45, 0.42, 0.35],
      fog: [0.75, 0.85, 0.82], cloudy: [0.6, 0.62, 0.65], glow: [0, 0, 0], nightZen: [0, 0, 0], nightHor: [0, 0, 0],
      moonSky: [0, 0, 0], thick: 0, night: 0, lamps: 0,
    },
  };
}

/** Vroege omgevingsmap (main.js zet hem vóór het voorcompileren): de rig hangt eraan voor createLucht. */
export function luchtEnvironment(renderer) {
  const rig = createRig(renderer);
  const tex = rig.bake(defaultState(), 0, 'start');
  tex.userData.luchtRig = rig;
  return tex;
}

/** Sterrenrotatie: hemelpool op de breedte van Groningen (noord = −z), sterrentijd draait de hemel. */
function starRotation(m, lstRad) {
  const lat = GRONINGEN.lat * Math.PI / 180;
  const ry = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0, Math.sin(lat), -Math.cos(lat)).normalize(), lstRad);
  return m.setFromMatrix4(ry);
}

export function createLucht(scene, renderer, rig) {
  const group = new THREE.Group();
  const isHdr = () => renderer.toneMapping !== THREE.NoToneMapping || scene.userData.hdr === true;
  const gainNow = () => (isHdr() ? 1 : LDR_GAIN);
  scene.userData.luchtGain = gainNow();
  scene.environment = rig.texture;

  const u = {
    ...rig.commonUniforms, uNoise: { value: rig.noise }, uSky: { value: rig.rawRT.texture },
    uSunTrue: v3(0, 1, 0), uMoonCol: v3(1.4, 1.42, 1.5), uDomeK: { value: 1 }, uGain: { value: scene.userData.luchtGain },
    uStars: { value: 0 }, uMoonIllum: { value: 0 }, uSunVis: { value: 1 }, uMoonVis: { value: 0 },
    uStarRot: { value: new THREE.Matrix3() },
    ...(rig.foto?.uniforms ?? {}),
  };
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: VERT, fragmentShader: DOME_FRAG, defines: DEFS });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 48, 24), skyMat);
  dome.name = 'lucht';
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  dome.onBeforeRender = (r, sc, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
  group.add(dome);
  scene.add(group);

  let time = 0, last = null, lastKey = null;
  const stats = rig.stats;
  globalThis.__lucht = stats;
  if (rig.foto) stats.foto = rig.foto.stats; // ?beeld=2: welke foto (a, b), overvloeien, geladen

  function uniformsFrom(L) {
    rig.setFrom(u, L, null);
    const s = L.sky;
    u.uSunTrue.value.set(...L.sunDir);
    u.uSunVis.value = (1 - s.thick) * Math.min(1, Math.max(0, (L.sunDir[1] + 0.02) / 0.03));
    u.uStars.value = s.night * (1 - s.thick) * (1 - 0.5 * L.cover);
    const moonUp = Math.min(1, Math.max(0, (L.moonDir[1] + 0.01) / 0.03));
    u.uMoonVis.value = moonUp * (1 - 0.95 * s.thick) * (0.35 + 0.65 * (1 - L.day));
    u.uMoonIllum.value = L.moonIllum;
    u.uDomeK.value = Math.pow(s.adapt ?? 1, -0.4); // koepel ~adapt^0,6: avondlucht blijft donkerder dan de belichte stad
    starRotation(u.uStarRot.value, L.lst ?? 0);
  }

  return {
    group,
    stats,
    /** Compat met de oude lucht (handmatige stand): niets, de daycycle stuurt. */
    setTime() {},
    update(dt) {
      time += dt;
      u.uTime.value = time;
      const g = gainNow();
      if (g !== scene.userData.luchtGain) scene.userData.luchtGain = g; // daycycle past het licht erop aan
      u.uGain.value = g;
      const L = scene.userData.lucht;
      if (L) {
        if (L !== lastKey) { lastKey = L; uniformsFrom(L); }
        const now = performance.now() / 1000;
        const next = { sunDir: L.sunDir, moonDir: L.moonDir, cover: L.cover + L.sky.thick, lamps: L.sky.lamps, at: now };
        const fotoBake = rig.foto ? rig.foto.update(L, scene.userData.rain ?? 0, dt) : false; // ?beeld=2: foto erbij / overvloeien
        if (fotoBake || envNeedsBake(last, next, now)) {
          const reason = fotoBake ? 'foto' : !last ? 'start' : Math.abs(last.cover - next.cover) > ENV_RULES.minCover ? 'wolken' : 'zon';
          scene.environment = rig.bake(L, time, reason);
          last = next;
          stats.at = now;
        }
      }
      scrollWater(dt);
    },
  };
}
