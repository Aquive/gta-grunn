// Martinitoren beklimmen (docs/panden/martinitoren.md, "Bezoekers"): hekwerk op de eerste trans, trapdeur, deur in
// het torenportaal en richtingbordjes; overgang (zwart scherm met tredenteller) en verrekijker (Z of rechtermuis
// ingedrukt houden, alleen op de omloop). Logica: lib/torenUitzicht.js (puur, getest). +2 draw calls (ijzer/hout +
// bordjes), alleen binnen 160 m van de toren; daarbuiten 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { galleryCamera, NEAR_GALLERY, CORE, RAIL, RAIL_H, FENCE_H, GALLERY_H, STAIR_DOOR, DOOR_W, DOOR_H, UW, SIGN_TARGETS, signPlacements, fmtDist } from './lib/torenUitzicht.js';
import { project } from './lib/coords.js';

const C = { iron: '#1f2224', door: '#4a3424', frame: '#2b2a28', portal: '#3b2a1e', sign: '#f3efe4' };

/** Doos in planframe (u, h, v) met kleur. */
function boxUV(list, [u0, h0, v0], [u1, h1, v1], hex) {
  const g = new THREE.BoxGeometry(u1 - u0, h1 - h0, v1 - v0).toNonIndexed();
  g.translate((u0 + u1) / 2, (h0 + h1) / 2, (v0 + v1) / 2);
  const c = new THREE.Color(hex), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  list.push(g);
}

/** Hekwerk boven de balustrade: staanders + regels + spijlen (geschat; Wikipedia: hekwerk op de eerste trans). */
function fence(list) {
  const h = GALLERY_H, y0 = h + RAIL_H, y1 = h + FENCE_H, ru = RAIL[0] - 0.12, rv = RAIL[1] - 0.12;
  const sides = [ // [vaste as, waarde, van, tot]
    ['u', -ru, -rv, rv], ['u', ru, -rv, rv], ['v', -rv, -ru, ru], ['v', rv, -ru, ru],
  ];
  for (const [ax, c, a, b] of sides) {
    const seg = (p, q, y, w, d, hex) => (ax === 'u' ? boxUV(list, [c - d, y, p], [c + d, y + w, q], hex) : boxUV(list, [p, y, c - d], [q, y + w, c + d], hex));
    for (const y of [y0 + 0.05, y1 - 0.05]) seg(a, b, y, 0.05, 0.03, C.iron); // regels
    const L = b - a, nP = Math.round(L / 1.5);
    for (let i = 0; i <= nP; i++) { const s = a + (L * i) / nP; seg(s - 0.04, s + 0.04, y0, y1 - y0, 0.04, C.iron); } // staanders
    const nB = Math.round(L / 0.16);
    for (let i = 1; i < nB; i++) { const s = a + (L * i) / nB; seg(s - 0.012, s + 0.012, y0, y1 - y0 - 0.05, 0.012, C.iron); } // spijlen
  }
}

/** Trapdeur in de kern van geleding 3 (westkant) en de deur in het torenportaal beneden. */
function doors(list) {
  const [du, dv] = STAIR_DOOR, h = GALLERY_H, hw = DOOR_W / 2;
  boxUV(list, [du - 0.14, h, dv - hw - 0.12], [du + 0.02, h + DOOR_H + 0.14, dv + hw + 0.12], C.frame); // kozijn (steen)
  boxUV(list, [du - 0.17, h, dv - hw], [du - 0.12, h + DOOR_H, dv + hw], C.door); // deur
  boxUV(list, [du - 0.22, h + 1.0, dv + hw - 0.18], [du - 0.17, h + 1.05, dv + hw - 0.06], C.iron); // klink
  // beneden: houten deur in de doorgang van het portaal (2,2 m breed), met een smal hek ervoor (draaihek)
  const pu = UW + 0.9;
  boxUV(list, [pu, 0, -1.1], [pu + 0.08, 3.4, 1.1], C.portal);
  boxUV(list, [pu - 0.02, 1.6, -0.05], [pu, 1.7, 0.05], C.iron);
  for (const v of [-1.0, -0.3, 0.3, 1.0]) boxUV(list, [UW - 0.15, 0, v - 0.03], [UW - 0.09, 1.1, v + 0.03], C.iron);
  boxUV(list, [UW - 0.16, 1.05, -1.05], [UW - 0.08, 1.1, 1.05], C.iron);
}

/** Bordjes: één canvas-atlas, per bordje een vlak op de borstwering, naar binnen gekeerd. */
function signs(tu) {
  const targets = SIGN_TARGETS.map(([naam, lat, lon]) => ({ naam, ...project(lat, lon) }));
  const list = signPlacements(targets, tu.toUV, tu.CEN);
  const W = 512, H = 96, cv = document.createElement('canvas');
  cv.width = W; cv.height = H * list.length;
  const ctx = cv.getContext('2d');
  list.forEach((s, i) => {
    const y = i * H;
    ctx.fillStyle = '#1d3b5c'; ctx.fillRect(0, y, W, H);
    ctx.fillStyle = C.sign; ctx.fillRect(6, y + 6, W - 12, H - 12);
    ctx.fillStyle = '#1d3b5c'; ctx.font = 'bold 54px sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText('↑', 22, y + H / 2 + 2);
    ctx.font = 'bold 36px sans-serif'; ctx.fillText(s.naam, 74, y + H / 2 - 12);
    ctx.font = '26px sans-serif'; ctx.fillStyle = '#4b5a68'; ctx.fillText(fmtDist(s.dist), 74, y + H / 2 + 24);
  });
  const pos = [], uv = [], nor = [], idx = [];
  const w = 1.15, hgt = 0.22;
  list.forEach((s, i) => {
    // naar binnen gekeerd: normaal = −buitenwaarts; rechts (voor wie naar buiten kijkt) = buitenwaarts × omhoog
    const out = s.side === 'w' ? [-1, 0] : s.side === 'o' ? [1, 0] : s.side === 'n' ? [0, -1] : [0, 1];
    const right = [-out[1], out[0]]; // (u, v): buiten × omhoog
    const y = GALLERY_H + RAIL_H + 0.08 + s.row * (hgt + 0.06);
    const cu = s.u - out[0] * 0.02, cvv = s.v - out[1] * 0.02, base = pos.length / 3;
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      pos.push(cu + right[0] * a * w / 2, y + b * hgt, cvv + right[1] * a * w / 2);
      nor.push(-out[0], 0, -out[1]);
      uv.push((a + 1) / 2, 1 - (i + 1 - b) / list.length);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0, side: THREE.DoubleSide }));
  m.name = 'toren-bordjes';
  return { mesh: m, list };
}

/** Zwart scherm met tredenteller. */
function climbOverlay() {
  const el = document.createElement('div');
  Object.assign(el.style, { position: 'fixed', inset: '0', background: '#000', opacity: '0', pointerEvents: 'none', zIndex: '40', transition: 'opacity 0.45s', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--gg-text, #e8e2d4)', font: '600 22px var(--gg-display, system-ui), sans-serif', letterSpacing: '0.02em', background: 'radial-gradient(circle at 50% 45%, #18293d, #05090e 70%)' });
  const t1 = document.createElement('div'), t2 = document.createElement('div');
  t2.style.cssText = 'font-size:72px;font-weight:700;margin-top:10px;font-variant-numeric:tabular-nums;color:var(--gg-gold,#f2c230)';
  el.append(t1, t2);
  document.body.appendChild(el);
  return { el, t1, t2 };
}

/**
 * In de scène zetten. `tu` = createTorenUitzicht(deel, y0). update({x, z, y, heading}, camera, dt) per frame ná de
 * volgcamera en interact.applyCamera (verrekijker zet fov en camerastand).
 */
export function createTorenUitzicht3D(scene, tu, { dom = document.body, viewMode = true } = {}) {
  const parts = []; fence(parts); doors(parts);
  const geo = mergeGeometries(parts); for (const p of parts) p.dispose();
  const group = new THREE.Group();
  group.name = 'toren-uitzicht';
  group.matrixAutoUpdate = false;
  group.matrix.set(tu.U[0], 0, tu.V[0], tu.CEN[0], 0, 1, 0, tu.y0, tu.U[1], 0, tu.V[1], tu.CEN[1], 0, 0, 0, 1);
  const iron = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.2 }));
  iron.name = 'toren-hekwerk'; iron.castShadow = true;
  const sg = signs(tu);
  for (const m of [iron, sg.mesh]) { m.matrixAutoUpdate = false; group.add(m); }
  group.visible = false;
  scene.add(group);
  group.updateMatrixWorld(true);

  const ov = climbOverlay();
  let busy = false;
  const climb = (act, place, flash) => {
    if (busy) return; busy = true;
    ov.t1.textContent = act.up ? 'Je beklimt de Martinitoren' : 'Je daalt de wenteltrap af';
    ov.t2.textContent = '0'; ov.el.style.opacity = '1';
    const steps = act.climb ?? 260, t0 = performance.now(), dur = 2200;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / dur);
      ov.t2.textContent = `${Math.round((act.up ? k : 1 - k) * steps)} treden`;
      if (k < 1) { requestAnimationFrame(tick); return; }
      place(act.to);
      ov.el.style.opacity = '0';
      setTimeout(() => { busy = false; flash?.(act.flash); }, 450);
    };
    setTimeout(() => requestAnimationFrame(tick), 450);
  };

  // verrekijker: Z of rechtermuis ingedrukt houden (alleen op de omloop)
  let wantZoom = false, zoomK = 0, onTop = false;
  const keyDown = (e) => { if (e.code === 'KeyZ' && onTop && !e.repeat) wantZoom = true; };
  const keyUp = (e) => { if (e.code === 'KeyZ') wantZoom = false; };
  const mDown = (e) => { if (e.button === 2 && onTop) wantZoom = true; };
  const mUp = (e) => { if (e.button === 2) wantZoom = false; };
  const ctxMenu = (e) => { if (onTop) e.preventDefault(); };
  const mMove = (e) => { if (zoomK > 0.5 && (wantZoom || e.buttons & 2)) pitch = Math.max(-0.6, Math.min(0.2, pitch - (e.movementY || 0) * 0.002)); }; // kijkhoek met de muis
  addEventListener('keydown', keyDown); addEventListener('keyup', keyUp);
  dom.addEventListener('pointerdown', mDown); addEventListener('pointerup', mUp); dom.addEventListener('contextmenu', ctxMenu); addEventListener('pointermove', mMove);
  addEventListener('blur', () => { wantZoom = false; });
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.PerspectiveCamera(); // camera-lookAt (−z naar het doel)
  let pitch = -0.12, camSnap = true;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tv = new THREE.Vector3();

  // torenmodus: op de omloop wijkt de mist (×1,7/×1,8) en gaat camera.far naar 2200 m, zodat station en horizon
  // er staan. Daycycle/weer zetten fog.near/far opnieuw: dan schalen we hun nieuwe waarde (set ≠ wat wij zetten).
  const fogK = [1.7, 1.8], FAR = 2200;
  let mode = false, setNear = null, setFar = null, farBefore = null;
  const towerMode = (on, camera) => {
    const f = scene.fog;
    if (on) {
      if (f && (f.near !== setNear || f.far !== setFar)) { f.near *= fogK[0]; f.far *= fogK[1]; setNear = f.near; setFar = f.far; }
      if (!mode) { farBefore = camera.far; camera.far = Math.max(camera.far, FAR); camera.updateProjectionMatrix(); }
    } else if (mode) {
      if (f && f.near === setNear && f.far === setFar) { f.near /= fogK[0]; f.far /= fogK[1]; }
      setNear = setFar = null;
      if (farBefore !== null) { camera.far = farBefore; camera.updateProjectionMatrix(); }
    }
    mode = on;
  };

  // Op de omloop staat de camera < 1 m van de pinakels op de balustrade: met het globale near = 1 m werd zo'n spits
  // schuin afgesneden en zweefde als een los grijs 'L'-stuk in beeld. Daarom daar een korte near (zie NEAR_GALLERY).
  let nearBefore = null;
  const nearPlane = (on, camera) => {
    if (on && nearBefore === null) { nearBefore = camera.near; camera.near = Math.min(camera.near, NEAR_GALLERY); camera.updateProjectionMatrix(); }
    else if (!on && nearBefore !== null) { camera.near = nearBefore; nearBefore = null; camera.updateProjectionMatrix(); }
  };

  return {
    group, signs: sg.list,
    get towerMode() { return mode; },
    get busy() { return busy; },
    get zoom() { return zoomK; },
    climb,
    update(p, camera, dt) {
      const vis = Math.hypot(camera.position.x - tu.CEN[0], camera.position.z - tu.CEN[1]) < 160;
      if (vis !== group.visible) group.visible = vis;
      onTop = tu.onGallery(p.x, p.z, p.y);
      if (viewMode) towerMode(onTop, camera);
      nearPlane(onTop, camera);
      if (!onTop) wantZoom = false;
      const target = wantZoom ? 1 : 0;
      zoomK += (target - zoomK) * Math.min(1, dt * 7);
      if (Math.abs(zoomK - target) < 0.002) zoomK = target;
      if (onTop && !p.viewing) { // over-de-schoudercamera: de volgcamera zou in de kern staan en steil omlaag kijken
        const gc = galleryCamera(tu, p.x, p.z, p.y, p.heading);
        const k = camSnap ? 1 : Math.min(1, dt * 8);
        camPos.lerp(tv.set(...gc.pos), k); camLook.lerp(tv.set(...gc.look), k); // eigen gladde stand (de volgcamera zet elke frame opnieuw)
        camera.position.copy(camPos);
        camera.lookAt(camLook);
        camSnap = false;
      } else camSnap = true;
      if (zoomK <= 0) return;
      // ooghoogte, iets vóór het hoofd, kijkend in de looprichting; fov 60 → 14
      const fx = Math.sin(p.heading), fz = -Math.cos(p.heading);
      eye.set(p.x + fx * 0.35, p.y + 1.62, p.z + fz * 0.35);
      look.set(eye.x + fx * 100, eye.y + Math.tan(pitch) * 100, eye.z + fz * 100);
      camera.position.lerp(eye, zoomK);
      tmp.position.copy(camera.position); tmp.lookAt(look);
      camera.quaternion.slerp(tmp.quaternion, zoomK);
      camera.fov = camera.fov + (14 - camera.fov) * zoomK;
      camera.updateProjectionMatrix();
    },
    /** Kijkhoek van de verrekijker (rad, negatief = omlaag). */
    setPitch(v) { pitch = Math.max(-0.6, Math.min(0.2, v)); },
    dispose() { removeEventListener('keydown', keyDown); removeEventListener('keyup', keyUp); removeEventListener('pointerup', mUp); dom.removeEventListener('pointerdown', mDown); dom.removeEventListener('contextmenu', ctxMenu); removeEventListener('pointermove', mMove); },
  };
}
