import * as THREE from 'three';
import { modeAt, MODES } from './daycycle.js';
import { scrollWater } from './materials.js';

const SKY_R = 1400, CLOUD_COUNT = 40, CLOUD_Y = 300, CLOUD_SPAN = 1600;

/** Kubus-envmap van 6 canvas-gradients (zenit -> horizon -> grond), gevoerd aan PMREM zodat water en lak de lucht spiegelen. */
function skyEnvironment(renderer) {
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

export function createSky(scene, renderer) {
  const group = new THREE.Group();
  scene.environment = skyEnvironment(renderer);

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(MODES.day.skyTop) }, horizon: { value: new THREE.Color(MODES.day.skyHorizon) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; varying vec3 vDir; void main(){ float h = clamp(vDir.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.6)), 1.0);\n#include <colorspace_fragment>\n}',
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 24, 12), skyMat);
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  group.add(dome);

  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTexture(), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const clouds = [];
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const count = typeof location !== 'undefined' && new URLSearchParams(location.search).get('clouds') === '0' ? 0 : CLOUD_COUNT;
  for (let i = 0; i < count; i++) {
    const size = 160 + rnd() * 220;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), cloudMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rnd() * Math.PI;
    m.renderOrder = -900;
    m.frustumCulled = false;
    group.add(m);
    clouds.push({ m, bx: (rnd() - 0.5) * CLOUD_SPAN, bz: (rnd() - 0.5) * CLOUD_SPAN });
  }
  scene.add(group);

  let drift = 0;
  const wrap = (v) => ((v % CLOUD_SPAN) + CLOUD_SPAN * 1.5) % CLOUD_SPAN - CLOUD_SPAN / 2;
  // Koepel en wolken volgen de camera (onBeforeRender kent de camera), wolken drijven en wrappen rond de camera.
  dome.onBeforeRender = (r, sc, cam) => {
    dome.position.copy(cam.position);
    dome.updateMatrixWorld();
    for (const c of clouds) {
      c.m.position.set(cam.position.x + wrap(c.bx + drift - cam.position.x), CLOUD_Y, cam.position.z + wrap(c.bz - cam.position.z));
      c.m.updateMatrixWorld();
    }
  };

  function applyMode(m) {
    skyMat.uniforms.top.value.set(m.skyTop);
    skyMat.uniforms.horizon.value.set(m.skyHorizon);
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
      if (scene.userData.dayMode) applyMode(scene.userData.dayMode);
      scrollWater(dt);
    },
  };
}
