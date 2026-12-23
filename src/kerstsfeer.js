// Kerstsfeer in de binnenstad (aan/uit/auto, los van sneeuw en van de kerstmarkt): lichtsnoeren met groene slinger dwars over de
// winkelstraten, kerstboompjes in rode potten naast winkeldeuren, kransen met strik aan lantaarnpalen. Plaatsing: lib/kerstsfeer.js.
// Draw calls: `kerst-decor` (Standard, vertexkleur: draad, slinger, bomen) + `kerst-lampjes` (Basic: lampjes en sterren, gloeien 's nachts)
// + `kerst-kransen` (InstancedMesh, verdwijnt mee met een omgereden lantaarn) = +3. Alles standaard three-materialen.
// Lazy: de geometrie wordt pas gebouwd bij de eerste keer aan. Aan/uit zonder herladen (groep zichtbaar, botsvlakken `broken`).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import {
  kerstMode, nextKerstMode, kerstActive, KERST_KEY, planSpans, planTrees, planWreaths, spanPoints, spanBulbs, treeSquare, WREATH_Y, WREATH_R,
} from './lib/kerstsfeer.js';
import { hash01 } from './lib/abriPosters.js';

const NIGHT_DIM = 0.55, NIGHT_GLOW = 3.2; // gloeifactor lampjes overdag / 's nachts (HDR, bloom)

/** Geometrie met vertexkleur (sRGB-hex) en eventuele transformatie. */
function colored(geo, color, m = null) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (m) g.applyMatrix4(m);
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.deleteAttribute('uv');
  return g;
}
const mat4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
/** Balkje t × t langs a→b (wereldpunten). */
function bar(a, b, t, color) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()), new THREE.Vector3(t, t, len));
  return colored(UNIT_BOX.clone(), color, m);
}
const bulbGeo = (color, r, m) => colored(new THREE.OctahedronGeometry(r, 0), color, m);

/** Eén boompje op (0,0,0), hoogte ~1,5 m: pot (rood), stam, drie kegels; lampjes en piek gaan naar `glow`. */
function treeParts(seed) {
  const body = [], glow = [];
  body.push(colored(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 8), '#a8262b', mat4(0, 0.17, 0)));
  body.push(colored(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 8), '#7d1a1f', mat4(0, 0.34, 0)));
  body.push(colored(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 5), '#5a3b22', mat4(0, 0.5, 0)));
  const tiers = [[0.36, 0.55, 0.5, '#1f5a2c'], [0.29, 0.5, 0.82, '#25693a'], [0.2, 0.45, 1.12, '#2c7a42']];
  for (const [r, h, y, c] of tiers) body.push(colored(new THREE.ConeGeometry(r, h, 8), c, mat4(0, y + h / 2 - 0.1, 0)));
  const pal = ['#ff3b30', '#ffd24a', '#ffffff', '#3b9bff'];
  let k = 0;
  for (const [r, , y] of tiers) {
    for (let i = 0; i < 4; i++, k++) {
      const a = (i / 4) * Math.PI * 2 + hash01(`bl|${seed}|${k}`) * 1.5, rr = r * 0.62;
      glow.push(bulbGeo(pal[(k + i) % pal.length], 0.032, mat4(Math.cos(a) * rr, y + 0.08, Math.sin(a) * rr)));
    }
  }
  glow.push(bulbGeo('#ffe27a', 0.075, mat4(0, 1.5, 0, 0, 1, 1.5, 1))); // piek / ster
  return { body, glow };
}

/** Krans met rode strik (vlak in x/y, normaal +z), middelpunt in de oorsprong. */
function wreathGeometry() {
  const parts = [colored(new THREE.TorusGeometry(WREATH_R, 0.065, 6, 14), '#1f5a2c')];
  parts.push(colored(new THREE.TorusGeometry(WREATH_R, 0.04, 5, 12), '#2c7a42', mat4(0, 0, 0.03)));
  const red = '#c4202b';
  parts.push(colored(new THREE.ConeGeometry(0.1, 0.2, 4), red, new THREE.Matrix4().compose(new THREE.Vector3(-0.1, -WREATH_R, 0.08), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 + 0.3)), new THREE.Vector3(1, 1, 0.5))));
  parts.push(colored(new THREE.ConeGeometry(0.1, 0.2, 4), red, new THREE.Matrix4().compose(new THREE.Vector3(0.1, -WREATH_R, 0.08), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2 - 0.3)), new THREE.Vector3(1, 1, 0.5))));
  parts.push(colored(new THREE.BoxGeometry(0.07, 0.07, 0.07), '#8f141c', mat4(0, -WREATH_R, 0.1)));
  for (const [x, y] of [[0.17, -0.3], [-0.17, -0.3]]) parts.push(colored(new THREE.BoxGeometry(0.06, 0.2, 0.025), red, mat4(x, y - 0.06, 0.08)));
  const merged = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  parts.forEach((g) => g.dispose());
  return merged;
}

/**
 * @param {{scene: THREE.Object3D, city: object, lampSites?: object[], collisionPolygons?: object[], search?: string, getDate?: () => object, groundAt?: Function}} o
 */
export function createKerstsfeer({ scene, city, lampSites = [], collisionPolygons = [], search = typeof location === 'undefined' ? '' : location.search, groundAt = surfaceY } = {}) {
  const param = new URLSearchParams(search).get('kerst');
  let stored = null;
  try { stored = localStorage.getItem(KERST_KEY); } catch { /* geen opslag */ }
  let mode = kerstMode(param, stored);
  const root = new THREE.Group(); root.name = 'kerstsfeer'; root.visible = false;
  scene.add(root);
  let built = null, active = false, night = 0, lastDate = null;
  const polys = [];
  const broken = new Set();
  const listeners = [];

  function build() {
    const body = [], glow = [];
    const spans = planSpans(city, { groundAt });
    for (const s of spans) {
      const pts = spanPoints(s, Math.max(6, Math.round(s.len / 0.9)));
      for (let i = 0; i < pts.length - 1; i++) {
        body.push(bar(pts[i], pts[i + 1], 0.025, '#23262a')); // draad
        const lo = (p, k) => [p[0], p[1] - 0.06 - 0.035 * Math.sin((i + k) * 2.1), p[2]];
        body.push(bar(lo(pts[i], 0), lo(pts[i + 1], 1), 0.12, i % 2 ? '#1f5a2c' : '#2a6b38')); // groene slinger
      }
      for (const b of spanBulbs(s)) glow.push(bulbGeo(b.color, 0.06, mat4(b.x, b.y, b.z)));
      for (const p of [pts[0], pts[pts.length - 1]]) body.push(bar([p[0], p[1] - 0.08, p[2]], [p[0], p[1] + 0.08, p[2]], 0.1, '#5a5f66')); // oog in de gevel
    }
    const trees = planTrees(city);
    const tree = treeParts('t');
    for (const t of trees) {
      const y = groundAt(t.x, t.z), m = mat4(t.x, y, t.z, t.rot, 1, t.height / 1.5, 1);
      for (const g of tree.body) body.push(g.clone().applyMatrix4(m));
      for (const g of tree.glow) glow.push(g.clone().applyMatrix4(m));
      const poly = treeSquare(t.x, t.z); poly.broken = true; polys.push(poly); collisionPolygons.push(poly);
    }
    const mk = (list, material, name) => {
      const mesh = new THREE.Mesh(list.length ? mergeGeometries(list, false) : new THREE.BufferGeometry(), material);
      mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
      mesh.geometry.userData.lifted = true; // staat al op surfaceY
      root.add(mesh); return mesh;
    };
    const decor = mk(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.1 }), 'kerst-decor');
    const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    lampMat.color.setScalar(NIGHT_DIM);
    const lampjes = mk(glow, lampMat, 'kerst-lampjes');

    const wreaths = planWreaths(lampSites, city);
    const wmesh = new THREE.InstancedMesh(wreathGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), Math.max(1, wreaths.length));
    wmesh.name = 'kerst-kransen'; wmesh.frustumCulled = false; wmesh.count = wreaths.length;
    const siteOf = new Map(), M = new THREE.Matrix4();
    const place = (k) => { const w = wreaths[k]; wmesh.setMatrixAt(k, mat4(w.x, groundAt(w.x, w.z) + WREATH_Y, w.z, Math.atan2(w.dx, w.dz))); };
    wreaths.forEach((w, k) => { siteOf.set(w.lamp, k); place(k); });
    wmesh.instanceMatrix.needsUpdate = true;
    root.add(wmesh);
    built = { spans, trees, wreaths, wmesh, lampMat, decor, lampjes, siteOf, place, M, draws: 3 };
    for (const k of broken) hideWreath(k);
  }
  function hideWreath(lamp) {
    const k = built?.siteOf.get(lamp);
    if (k === undefined) return;
    built.wmesh.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0)); built.wmesh.instanceMatrix.needsUpdate = true;
  }

  function apply(on) {
    if (on === active) return;
    active = on;
    if (on && !built) build();
    root.visible = on;
    for (const p of polys) p.broken = !on;
    listeners.forEach((f) => f(on));
  }

  const api = {
    root,
    get mode() { return mode; },
    get active() { return active; },
    get built() { return built; },
    /** Per frame: stand volgen (auto = periode op de speldatum) en lampjes laten gloeien met de nacht (0..1). */
    update({ date = lastDate, night: n = 0 } = {}) {
      lastDate = date ?? lastDate;
      apply(kerstActive(mode, lastDate));
      if (built && active) {
        const v = NIGHT_DIM + (NIGHT_GLOW - NIGHT_DIM) * n * n;
        if (Math.abs(v - night) > 0.01) { night = v; built.lampMat.color.setScalar(v); }
      }
    },
    setMode(m) {
      mode = m;
      try { localStorage.setItem(KERST_KEY, m); } catch { /* geen opslag */ }
      apply(kerstActive(mode, lastDate));
    },
    cycle() { api.setMode(nextKerstMode(mode)); return mode; },
    onChange(f) { listeners.push(f); },
    /** Lantaarn `lamp` omgereden: de krans verdwijnt mee (aan te roepen uit props.lamps.onBreak). */
    breakLamp(lamp) { broken.add(lamp); hideWreath(lamp); },
    reset() {
      if (!broken.size) return;
      const b = built; broken.clear();
      if (b) { b.wreaths.forEach((_, k) => b.place(k)); b.wmesh.instanceMatrix.needsUpdate = true; }
    },
  };
  return api;
}
