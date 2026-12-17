import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { modeAt, MODES } from './daycycle.js';
import { scrollWater } from './materials.js';
import { skyDirs } from './lib/dayclock.js';
import { fpsOpt } from './lib/fpsOpt.js';
import { luchtOn } from './lib/lucht.js';
import { createLucht, luchtEnvironment } from './skyLucht.js';

const SKY_R = 1400, CLOUD_COUNT = 40, CLOUD_Y = 300, CLOUD_SPAN = 1600;

/** Kubus-envmap van 6 canvas-gradients (zenit -> horizon -> grond), gevoerd aan PMREM zodat water en lak de lucht spiegelen. */
export function skyEnvironment(renderer) {
  if (luchtOn()) return luchtEnvironment(renderer); // fysische lucht (skyLucht.js): PMREM van de verstrooiingslucht
  const face = (stops) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 64);
    stops.forEach(([o, col]) => grad.addColorStop(o, col));
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return c;
  };
  const side = face([[0, MODES.day.skyTop], [0.5, MODES.day.skyHorizon], [0.55, '#9a9488'], [1, '#6e6a62']]);
  const top = face([[0, MODES.day.skyTop], [1, MODES.day.skyTop]]);
  const bottom = face([[0, '#6e6a62'], [1, '#6e6a62']]);
  const cube = new THREE.CubeTexture([side, side, top, bottom, side, side]);
  cube.colorSpace = THREE.SRGBColorSpace;
  cube.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromCubemap(cube).texture;
  pmrem.dispose();
  return env;
}

function cloudTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9; i++) {
    const x = 34 + rnd() * 60, y = 40 + rnd() * 48, r = 20 + rnd() * 20;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Hemelkoepel: verloop zenit -> horizon, plus (zonder extra draw calls) sterren en maan 's nachts (uStars) en de
 * zonneschijf met een warme gloed als hij laag staat. Sterren: één op de ~40 cellen van een 3D-rooster rond de
 * kijkrichting, licht fonkelend, uitdovend naar de horizon (nevel). uClear = 0 bij regen.
 */
export const SKY_FRAGMENT = /* glsl */`
uniform vec3 top; uniform vec3 horizon; uniform float uStars; uniform float uTime; uniform float uClear;
uniform vec3 uSunDir; uniform vec3 uMoonDir;
varying vec3 vDir;
float skyHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(horizon, top, pow(h, 0.6));
  float night = uStars * uClear;
  if (night > 0.001 && d.y > 0.0) {
    vec3 p = d * 140.0, c = floor(p), f = fract(p) - 0.5;
    float r = skyHash(c);
    if (r > 0.975) {
      vec3 o = (vec3(skyHash(c + 1.3), skyHash(c + 2.7), skyHash(c + 5.1)) - 0.5) * 0.4;
      float s = smoothstep(0.32, 0.02, length(f - o));
      float tw = 0.7 + 0.3 * sin(uTime * (1.3 + 4.0 * fract(r * 71.0)) + r * 400.0);
      float mag = 0.35 + 0.65 * pow((r - 0.975) / 0.025, 2.0);
      col += vec3(0.85, 0.9, 1.0) * s * mag * tw * night * smoothstep(0.04, 0.3, d.y);
    }
  }
  // maan: schijf (1,1°) met lichte vlekken en een zachte halo
  float md = dot(d, uMoonDir), mv = night * smoothstep(-0.03, 0.02, uMoonDir.y);
  if (mv > 0.001) {
    float disc = smoothstep(0.99979, 0.99983, md);
    float spots = 0.85 + 0.15 * skyHash(floor(d * 2600.0));
    col = mix(col, vec3(0.86, 0.89, 0.95) * spots, disc * mv);
    col += vec3(0.25, 0.3, 0.4) * pow(max(md, 0.0), 900.0) * 0.5 * mv;
  }
  // zon: schijf (1,4°) en een warme gloed rond de lage zon
  float sd = dot(d, uSunDir), sv = uClear * smoothstep(-0.04, 0.0, uSunDir.y);
  if (sv > 0.001) {
    vec3 sunCol = mix(vec3(1.0, 0.5, 0.2), vec3(1.0, 0.97, 0.9), smoothstep(0.0, 0.35, uSunDir.y));
    float low = 1.0 - smoothstep(0.05, 0.4, uSunDir.y);
    col += sunCol * pow(max(sd, 0.0), 80.0) * 0.45 * low * sv;
    col = mix(col, sunCol * 1.3, smoothstep(0.99966, 0.99971, sd) * sv);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/** `env`: al gemaakte omgevingsmap (main.js zet die vroeg, zodat shaders tijdens het laden al goed voorgecompileerd worden). */
export function createSky(scene, renderer, env = skyEnvironment(renderer)) {
  if (env?.userData?.luchtRig) return createLucht(scene, renderer, env.userData.luchtRig); // ?lucht=0 = hieronder (oud)
  const group = new THREE.Group();
  scene.environment = env;

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(MODES.day.skyTop) }, horizon: { value: new THREE.Color(MODES.day.skyHorizon) },
      uStars: { value: 0 }, uTime: { value: 0 }, uClear: { value: 1 },
      uSunDir: { value: new THREE.Vector3(0, -1, 0) }, uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: SKY_FRAGMENT,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 24, 12), skyMat);
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  group.add(dome);

  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTexture(), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  // Alle wolken in één mesh (was 40 losse vlakken = 40 draw calls). Zelfde kleur/opacity voor alle wolken, dus de
  // volgorde van over elkaar mengen maakt niet uit; de hoekpunten volgen de camera elk frame (40×4 punten).
  const clouds = [];
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const count = typeof location !== 'undefined' && new URLSearchParams(location.search).get('clouds') === '0' ? 0 : CLOUD_COUNT;
  const parts = [];
  const rot = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const size = 160 + rnd() * 220;
    const g = new THREE.PlaneGeometry(size, size);
    rot.rotation.set(-Math.PI / 2, 0, rnd() * Math.PI);
    rot.updateMatrix();
    g.applyMatrix4(rot.matrix);
    parts.push(g);
    clouds.push({ bx: (rnd() - 0.5) * CLOUD_SPAN, bz: (rnd() - 0.5) * CLOUD_SPAN });
  }
  let cloudPos = null, cloudBase = null;
  const loose = fpsOpt() ? null : parts.map((g) => { const m = new THREE.Mesh(g, cloudMat); m.renderOrder = -900; m.frustumCulled = false; group.add(m); return m; }); // ?fpsopt=0: 40 losse vlakken (A/B)
  if (count && !loose) {
    const geo = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    cloudPos = geo.attributes.position;
    cloudPos.setUsage(THREE.DynamicDrawUsage);
    cloudBase = Float32Array.from(cloudPos.array);
    for (let i = 0; i < clouds.length; i++) for (let v = i * 12, e = v + 12; v < e; v += 3) { cloudPos.array[v] += clouds[i].bx; cloudPos.array[v + 1] += CLOUD_Y; cloudPos.array[v + 2] += clouds[i].bz; }
    const m = new THREE.Mesh(geo, cloudMat);
    m.name = 'wolken';
    m.renderOrder = -900;
    m.frustumCulled = false;
    group.add(m);
  }
  scene.add(group);

  let drift = 0;
  const wrap = (v) => ((v % CLOUD_SPAN) + CLOUD_SPAN * 1.5) % CLOUD_SPAN - CLOUD_SPAN / 2;
  // Koepel en wolken volgen de camera (onBeforeRender kent de camera), wolken drijven en wrappen rond de camera.
  dome.onBeforeRender = (r, sc, cam) => {
    dome.position.copy(cam.position);
    dome.updateMatrixWorld();
    if (loose) {
      for (let i = 0; i < clouds.length; i++) loose[i].position.set(cam.position.x + wrap(clouds[i].bx + drift - cam.position.x), CLOUD_Y, cam.position.z + wrap(clouds[i].bz - cam.position.z)), loose[i].updateMatrixWorld();
      return;
    }
    if (!cloudPos) return;
    const a = cloudPos.array;
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const cx = cam.position.x + wrap(c.bx + drift - cam.position.x), cz = cam.position.z + wrap(c.bz - cam.position.z);
      for (let v = i * 12, e = v + 12; v < e; v += 3) { a[v] = cloudBase[v] + cx; a[v + 1] = cloudBase[v + 1] + CLOUD_Y; a[v + 2] = cloudBase[v + 2] + cz; }
    }
    cloudPos.needsUpdate = true;
  };

  let dirsAt = NaN;
  function applyMode(m, hours, dirs = null) {
    const u = skyMat.uniforms;
    u.top.value.set(m.skyTop);
    u.horizon.value.set(m.skyHorizon);
    u.uStars.value = m.stars ?? 0;
    u.uClear.value = m.clear ?? 1;
    if (Number.isFinite(hours) && hours !== dirsAt) {
      dirsAt = hours;
      const { sun, moon } = dirs ?? skyDirs(hours); // daycycle: echte zonnestand op de speldatum
      u.uSunDir.value.set(...sun);
      u.uMoonDir.value.set(...moon);
    }
    cloudMat.color.set(m.cloud);
    cloudMat.opacity = m.cloudOpacity;
  }
  applyMode(MODES.day);

  return {
    group,
    /** t01: 0 = dag, 0,5 = avond, 1 = nacht (handmatig; de daycycle zet anders scene.userData.dayMode). */
    setTime(t01) { applyMode(modeAt(t01)); },
    update(dt) {
      drift += dt * 3;
      skyMat.uniforms.uTime.value += dt;
      if (scene.userData.dayMode) applyMode(scene.userData.dayMode, scene.userData.dayHours, scene.userData.skyDirs);
      scrollWater(dt);
    },
  };
}
