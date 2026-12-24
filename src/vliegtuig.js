// Reclamevliegtuigje met sleepbanner. Pure logica (route, planning, tekstkeuze): src/lib/vliegtuig.js; geluid: src/lib/propSound.js.
// 4 draw calls (3 + blob-schaduw op de grond): romp (één samengevoegd mesh, vertexkleuren), propeller (spint) en banner (voor- en achterkant + kabel in één mesh,
// golving in de vertexshader, tekst op een canvas-texture die per vlucht opnieuw getekend wordt). Geen botsing; schaduw = zachte blob (geen schaduwpass).
// `?vliegtuig=1` = meteen vliegen, `?vliegtuig=0` = uit. Aanroep per frame: `update({dt, camera, hours, ...})`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { LANDMARKS } from './lib/verkenLandmarks.js';
import { t, getLang } from './strings.js';
import { createPropSound } from './lib/propSound.js';
import {
  SPEED, vliegtuigMode, nextDelay, canFly, planRoute, routeAt, bankFor, dopplerRate, routeTargets, pickBanner,
  bannerLength, bannerGeometryData, BANNER_H, BANNER_MAX, ROPE,
} from './lib/vliegtuig.js';

const FOUND_KEY = 'gta-grun.verken.ontdekt';
const SCHEMES = [ // banner, letters, rand
  ['#fff7da', '#c8102e', '#7a0a1c'], ['#ffd400', '#1b1b1b', '#6b5a00'], ['#ffffff', '#0b4ea2', '#08336b'], ['#e8f4e0', '#1d6b2a', '#124a1c'],
];

function colored(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}
const box = (w, h, d, x, y, z, hex, rot = {}) => {
  const g = new THREE.BoxGeometry(w, h, d); if (rot.x) g.rotateX(rot.x); if (rot.z) g.rotateZ(rot.z); g.translate(x, y, z); return colored(g, hex);
};
const cyl = (r0, r1, len, x, y, z, hex, seg = 10) => { // as langs +z; r0 = voorkant (+z), r1 = achterkant
  const g = new THREE.CylinderGeometry(r0, r1, len, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return colored(g, hex);
};
const wheel = (x, y, z) => { const g = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return colored(g, '#202020'); };

/** Eenmotorige hoogdekker (±8 m lang, 11 m spanwijdte) als één geometrie; z = voorwaarts, y = omhoog. */
export function planeGeometry() {
  const W = '#f3f1e8', R = '#c8102e', D = '#26303a', G = '#8d9298';
  return mergeGeometries([
    cyl(0.62, 0.2, 6.6, 0, 0.1, -0.6, W, 10), cyl(0.58, 0.6, 1.1, 0, 0.05, 3.15, R, 10), cyl(0.3, 0.58, 0.5, 0, 0.05, 3.9, R, 10),
    box(1.3, 0.42, 1.5, 0, 0.45, 1.1, D), box(0.05, 0.4, 0.9, 0.0, 0.5, 2.15, D), // ruiten (zijkanten) en voorruit
    box(11, 0.1, 1.7, 0, 1.12, 1.0, W), box(1.1, 0.12, 1.72, 5.05, 1.12, 1.0, R), box(1.1, 0.12, 1.72, -5.05, 1.12, 1.0, R), // vleugel + tippen
    box(0.07, 1.5, 0.2, 2.4, 0.4, 0.8, G, { z: -0.62 }), box(0.07, 1.5, 0.2, -2.4, 0.4, 0.8, G, { z: 0.62 }), // vleugelstijlen
    box(3.8, 0.07, 1.0, 0, 0.3, -3.2, W), box(0.08, 1.5, 1.1, 0, 0.95, -3.35, R), // staartvlak en fin
    box(0.07, 0.6, 0.1, 0.8, -0.55, 0.5, G, { z: 0.35 }), box(0.07, 0.6, 0.1, -0.8, -0.55, 0.5, G, { z: -0.35 }),
    box(0.07, 0.6, 0.1, 0, -0.5, 2.5, G),
    wheel(0.95, -0.82, 0.5), wheel(-0.95, -0.82, 0.5), wheel(0, -0.8, 2.5),
    box(0.06, 0.15, 0.3, 0, 0.0, -3.6, G), // haak voor de kabel
  ], false);
}

function propGeometry() {
  const blade = (rot) => { const g = new THREE.BoxGeometry(0.14, 2.1, 0.04); g.rotateZ(rot); return colored(g, '#1c1c1c'); };
  const tip = (rot) => { const g = new THREE.BoxGeometry(0.15, 0.3, 0.05); g.translate(0, 0.9, 0); g.rotateZ(rot); return colored(g, '#f2c400'); };
  const hub = new THREE.CylinderGeometry(0.16, 0.2, 0.3, 8); hub.rotateX(Math.PI / 2); hub.translate(0, 0, 0.1);
  return mergeGeometries([blade(0), tip(0), tip(Math.PI), colored(hub, '#c8102e')], false);
}

/** Canvas met de tekst; geeft {canvas, length} (lengte in m, past zich aan de tekst aan). */
export function drawBanner(text, scheme, doc = document) {
  const fontPx = 130, pxPerM = fontPx / (BANNER_H * 0.7), family = '"Arial Narrow", "Helvetica Neue", Impact, Arial, sans-serif';
  const probe = doc.createElement('canvas').getContext('2d');
  probe.font = `900 ${fontPx}px ${family}`;
  let w = probe.measureText(text).width, size = fontPx;
  let L = bannerLength(w, fontPx);
  if (L >= BANNER_MAX) { size = fontPx * (BANNER_MAX - 6) / ((w / fontPx) * BANNER_H * 0.7); L = BANNER_MAX; w = probe.measureText(text).width * size / fontPx; }
  const cw = Math.min(4096, Math.ceil(L * pxPerM)), ch = Math.ceil(BANNER_H * pxPerM);
  const c = doc.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  g.fillStyle = scheme[0]; g.fillRect(0, 0, cw, ch);
  g.fillStyle = scheme[2]; g.fillRect(0, 0, cw, 6); g.fillRect(0, ch - 6, cw, 6); g.fillRect(0, 0, 4, ch); g.fillRect(cw - 4, 0, 4, ch); // rand; linker pixelrij = kabelkleur
  g.font = `900 ${size}px ${family}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = scheme[1];
  g.fillText(text, cw / 2, ch / 2 + size * 0.04);
  return { canvas: c, length: L };
}

function bannerMaterial(tex) {
  const m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
  const U = { uTime: { value: 0 }, uAmp: { value: 1.1 }, uLen: { value: 60 } };
  m.userData.U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aS; uniform float uTime; uniform float uAmp; uniform float uLen;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float wv = smoothstep(0.02, 0.22, aS);
        float ph = uTime * 4.6 - aS * uLen * 0.16;
        transformed.x += sin(ph) * uAmp * wv * (0.35 + aS * 1.2);
        transformed.y += sin(ph * 0.8 + 1.7) * uAmp * 0.3 * wv - aS * aS * 2.4;
        transformed.y += transformed.y * sin(ph * 1.3 + position.z * 0.2) * 0.03 * wv;`);
  };
  return m;
}

/**
 * @param {{scene: THREE.Scene, audio: {context: () => any}, ctx: () => object, search?: string, level?: () => number}} o
 *   ctx() -> {mode, kmh, score, weather, rain, wind, player: {x, z}}; update() krijgt hours en dt.
 */
export function createVliegtuig({ scene, audio, ctx: getCtx, search = '', level = () => 1, rng = Math.random }) {
  const mode = vliegtuigMode(search);
  if (mode === 'uit') return { group: null, update() {}, get flying() { return false; } };

  const root = new THREE.Group(); root.visible = false; root.name = 'vliegtuig';
  const planeG = new THREE.Group(); planeG.scale.setScalar(1.5);
  const body = new THREE.Mesh(planeGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const prop = new THREE.Mesh(propGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  prop.position.set(0, 0.05, 4.12);
  const bannerG = new THREE.Group(); bannerG.position.set(0, 0, -5.4);
  const bannerMesh = new THREE.Mesh(new THREE.BufferGeometry(), null);
  for (const m of [body, prop, bannerMesh]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; }
  planeG.add(body, prop); bannerG.add(bannerMesh); root.add(planeG, bannerG);
  scene.add(root);
  // goedkope blob-schaduw: één plat vlak met radiaal verloop, onder het vliegtuig op de grond (vliegtuig zelf werpt niets in de schaduwcache)
  const sc = document.createElement('canvas'); sc.width = sc.height = 64;
  { const g = sc.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat);
  blob.frustumCulled = false; blob.visible = false; blob.renderOrder = 2; blob.name = 'vliegtuig-schaduw'; scene.add(blob);

  const sound = createPropSound(audio);
  let state = 'wacht', timer = mode === 'nu' ? 0.5 : nextDelay(rng, true), playTime = 0, route = null, s = 0, tex = null, mat = null;
  let recent = [], lastPos = null, vel = { x: 0, y: 0, z: 0 }, yawLag = 0, bank = 0, pitch = 0, clock = 0, bannerLen = 40;
  const pos = new THREE.Vector3();

  const explored = () => { try { const a = JSON.parse(localStorage.getItem(FOUND_KEY) || '[]'); return Array.isArray(a) ? a.length : 0; } catch { return 0; } };

  function launch(c, hours) {
    const targets = routeTargets(LANDMARKS);
    route = planRoute({ targets, player: c.player ?? { x: 0, z: 0 }, rng });
    const context = { ...c, hours, minutes: playTime / 60, explored: explored(), total: LANDMARKS.length, plaats: route.focus.name };
    const pick = pickBanner(context, { rng, recent, tr: (k, v) => t(k, v, getLang()) });
    recent = [pick.key, ...recent].slice(0, 12);
    const scheme = SCHEMES[Math.floor(rng() * SCHEMES.length)];
    const { canvas, length } = drawBanner(pick.text, scheme);
    tex?.dispose(); mat?.dispose(); bannerMesh.geometry.dispose();
    tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    mat = bannerMaterial(tex); mat.userData.U.uLen.value = length;
    const d = bannerGeometryData(length);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2));
    geo.setAttribute('aS', new THREE.Float32BufferAttribute(d.aS, 1));
    geo.setIndex(d.index);
    bannerMesh.geometry = geo; bannerMesh.material = mat; bannerLen = length + ROPE;
    s = 0; lastPos = null; yawLag = 0; bank = 0; state = 'vlucht'; root.visible = true;
    if (import.meta.env?.DEV) globalThis.__vliegtuig = { text: pick.text, route, length, root }; // dev: controleshots
  }

  function end() {
    state = 'wacht'; root.visible = false; blob.visible = false; sound.stop(); route = null;
    timer = nextDelay(rng);
  }

  const h2warm = (h) => (h >= 6 && h < 8 ? 1 - Math.abs(h - 7) : h >= 18 && h < 21 ? 1 - Math.abs(h - 19.5) / 1.5 : 0);
  const dayK = (h) => (h >= 7.5 && h <= 19 ? 1 : h >= 6 && h <= 21 ? 0.65 : 0.35);

  return {
    group: root,
    get flying() { return state === 'vlucht'; },
    /** Voor tests/verify: start nu een vlucht. */
    forceLaunch(hours = 12) { launch(getCtx(), hours); },
    update({ dt, camera, hours }) {
      if (dt > 0) { playTime += dt; clock += dt; }
      if (state === 'wacht') {
        timer -= dt;
        if (timer <= 0) {
          const c = getCtx();
          if (canFly({ hours, rain: c.rain, weather: c.weather, wind: c.wind, forced: mode === 'nu' })) launch(c, hours); else timer = 20;
        }
        return;
      }
      if (dt > 0) s += SPEED * dt;
      const p = routeAt(route, s);
      if (p.done) { end(); return; }
      pos.set(p.x, p.y, p.z);
      if (lastPos && dt > 0) vel = { x: (p.x - lastPos.x) / dt, y: (p.y - lastPos.y) / dt, z: (p.z - lastPos.z) / dt };
      lastPos = p;
      const k = Math.min(1, dt * 1.5);
      const wantBank = -bankFor(p.curvature), ahead = routeAt(route, s + 40);
      bank += (wantBank - bank) * k;
      pitch += (-Math.atan2(ahead.y - p.y, 40) - pitch) * k;
      yawLag += (-p.curvature * bannerLen * 0.5 - yawLag) * k;
      root.position.copy(pos); root.rotation.set(pitch, p.heading, bank, 'YXZ');
      bannerG.rotation.set(0, yawLag, -bank * 0.85);
      prop.rotation.z += dt * 55;
      const U = mat?.userData.U;
      if (U) { U.uTime.value = clock; U.uAmp.value = 1.0 + 0.5 * Math.min(1, Math.abs(p.curvature) * 400); }
      const dk = dayK(hours);
      // banner is onbelicht (Basic): kleur volgt het daglicht — wit overdag, warm bij zonsopkomst/-ondergang, blauwgrijs 's nachts
      const warm = h2warm(hours);
      mat?.color.setRGB(dk * (1 + 0.1 * warm), dk * (1 - 0.1 * warm), dk * (1 - 0.3 * warm) + (1 - dk) * 0.12);
      body.material.color.setScalar(Math.max(0.6, dk));
      const gy = surfaceY(p.x, p.z), h = Math.max(1, p.y - gy), sz = 14 + h * 0.05;
      blob.position.set(p.x, gy + 0.08, p.z); blob.rotation.y = p.heading; blob.scale.set(sz * 1.3, 1, sz);
      blobMat.opacity = Math.min(0.8, 0.9 * dk) * Math.max(0.35, 1 - h / 400); blob.visible = dk > 0.4;
      const lis = camera.position, dist = Math.hypot(lis.x - p.x, lis.y - p.y, lis.z - p.z);
      sound.update({ active: true, distance: dist, rate: dopplerRate(p, vel, lis), level: level() });
    },
    dispose() { sound.stop(); scene.remove(root); scene.remove(blob); blob.geometry.dispose(); blobMat.map.dispose(); blobMat.dispose(); tex?.dispose(); },
  };
}
