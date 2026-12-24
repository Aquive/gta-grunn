// Kerstsfeer in de binnenstad (aan/uit/auto, los van sneeuw en van de kerstmarkt): lichtsnoeren met groene slinger dwars over elke
// straat binnen de Diepenring (winkelstraten uitbundig met strikken en ster), kerstboompjes in rode potten naast winkeldeuren, kransen met strik aan lantaarnpalen. Plaatsing: lib/kerstsfeer.js.
// Draw calls: `kerst-decor` (Standard, vertexkleur: draad, slinger, bomen) + `kerst-lampjes` (Basic: lampjes en sterren, gloeien 's nachts)
// + `kerst-puilichtjes` (Points langs winkelpuien) + 2 InstancedMeshes grote pleinbomen + `kerst-kransen` (InstancedMesh, verdwijnt mee met een omgereden lantaarn) + `kerst-licht` (additieve vlekken op grond/gevels + halo's, alleen 's avonds) = +7. Alles standaard three-materialen.
// Lazy: de geometrie wordt pas gebouwd bij de eerste keer aan. Aan/uit zonder herladen (groep zichtbaar, botsvlakken `broken`).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import {
  kerstMode, nextKerstMode, kerstActive, KERST_KEY, PLEIN_TREES, PLEIN_TREE_RADIUS, planSpans, planTrees, planWreaths, planPuiLights, planKerstLight, glowFade, spanPoints, spanBulbs, treeSquare, WREATH_Y, WREATH_R,
} from './lib/kerstsfeer.js';
import { hash01 } from './lib/abriPosters.js';
import { addToGrid } from './lib/collision.js';
import { planCells, fillIndex, sameSet, distToBox } from './lib/indexCull.js';
import { layerMaterial } from './layers.js';

const KERST_NIGHT_DIM = 0.45; // omgevingslicht 's nachts −45% met kerst aan
const CELL = 48; // m: cel voor frustum- en afstandsculling
const CULL_DECOR = 230, CULL_LAMPS = 330, CULL_PUI = 270; // m: verder dan dit niet tekenen (mist begint op 350 m; draad en slinger zijn daar < 1 px)
const NIGHT_DIM = 0.7, NIGHT_GLOW = 6; // gloeifactor lampjes overdag / 's nachts (HDR, bloom)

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
/** Lichtpuntje: tetraëder (4 driehoeken) voor kleine lampjes, octaëder voor ballen en sterren (r ≥ 0,2). */
const bulbGeo = (color, r, m) => colored(r < 0.2 ? new THREE.TetrahedronGeometry(r * 1.4, 0) : new THREE.OctahedronGeometry(r, 0), color, m);
/** Lint van breedte w langs a→b als twee kruisende vlakken (4 driehoeken; materiaal is DoubleSide): goedkope slinger. */
function ribbon(a, b, w, color) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w / 2);
  const h = w / 2, pos = [], nor = [];
  const quad = (o, n) => {
    const p0 = [a[0] - o[0], a[1] - o[1], a[2] - o[2]], p1 = [a[0] + o[0], a[1] + o[1], a[2] + o[2]], p2 = [b[0] + o[0], b[1] + o[1], b[2] + o[2]], p3 = [b[0] - o[0], b[1] - o[1], b[2] - o[2]];
    for (const q of [p0, p1, p2, p0, p2, p3]) { pos.push(...q); nor.push(...n); }
  };
  quad([0, h, 0], [side.x, 0, side.z]); quad([side.x, 0, side.z], [0, 1, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return colored(g, color);
}
/** Ronde lichtpunt-textuur voor de puilichtjes (geen document → undefined). */
function dotTexture() {
  if (typeof document === 'undefined') return undefined;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}

/** Zachte ronde gloed-textuur voor de lichtvlekken (geen document → undefined). */
function glowTexture() {
  if (typeof document === 'undefined') return undefined;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.4)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Eén mesh met alle lichtvlekken: grond- en gevelrechthoeken (wereldpunten) en halo's (hoeken in kijkruimte, vertexshader). */
function buildLightMesh(plan) {
  const pos = [], col = [], uv = [], corner = [], size = [], c = new THREE.Color();
  const QUV = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]], QS = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  const push = (x, y, z, a, u, v, cx = 0, cy = 0, sz = 0) => { pos.push(x, y, z); col.push(c.r * a, c.g * a, c.b * a); uv.push(u, v); corner.push(cx, cy); size.push(sz); };
  for (const g of plan.ground) {
    c.set(g.color); const co = Math.cos(g.rot), si = Math.sin(g.rot);
    for (let i = 0; i < 6; i++) { const [sx, sz] = QS[i]; push(g.x + sx * g.hx * co - sz * g.hz * si, g.y, g.z + sx * g.hx * si + sz * g.hz * co, g.a, QUV[i][0], QUV[i][1]); }
  }
  for (const f of plan.facade) {
    c.set(f.color); const tx = -f.nz, tz = f.nx;
    for (let i = 0; i < 6; i++) { const [sx, sy] = QS[i]; push(f.x + tx * sx * f.hw, f.y + sy * f.hh, f.z + tz * sx * f.hw, f.a, QUV[i][0], QUV[i][1]); }
  }
  for (const h of plan.halo) {
    c.set(h.color);
    for (let i = 0; i < 6; i++) push(h.x, h.y, h.z, h.a, QUV[i][0], QUV[i][1], QS[i][0], QS[i][1], h.r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
  const mat = layerMaterial(new THREE.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide }), 'MARKING', 3);
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCorner;\nattribute float aSize;')
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
mvPosition.xy += aCorner * aSize;
gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'kerst-licht';
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'kerst-licht'; mesh.renderOrder = 2; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.noLift = true; mesh.castShadow = false; mesh.receiveShadow = false;
  return mesh;
}

/** Eén boompje op (0,0,0), hoogte ~1,5 m: pot (rood), stam, drie kegels; lampjes en piek gaan naar `glow`. */
function treeParts(seed) {
  const body = [], glow = [];
  body.push(colored(new THREE.CylinderGeometry(0.21, 0.15, 0.36, 6), '#a8262b', mat4(0, 0.17, 0)));
  body.push(colored(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 4, 1, true), '#5a3b22', mat4(0, 0.5, 0)));
  const tiers = [[0.36, 0.55, 0.5, '#1f5a2c'], [0.29, 0.5, 0.82, '#25693a'], [0.2, 0.45, 1.12, '#2c7a42']];
  for (const [r, h, y, c] of tiers) body.push(colored(new THREE.ConeGeometry(r, h, 6, 1, true), c, mat4(0, y + h / 2 - 0.1, 0)));
  const pal = ['#ff3b30', '#ffd24a', '#ffffff', '#3b9bff'];
  let k = 0;
  for (const [r, , y] of tiers) {
    for (let i = 0; i < 3; i++, k++) {
      const a = (i / 3) * Math.PI * 2 + hash01(`bl|${seed}|${k}`) * 1.5, rr = r * 0.62;
      glow.push(bulbGeo(pal[(k + i) % pal.length], 0.06, mat4(Math.cos(a) * rr, y + 0.08, Math.sin(a) * rr)));
    }
  }
  glow.push(bulbGeo('#ffe27a', 0.17, mat4(0, 1.6, 0, 0, 1, 1.5, 0.35))); // piek / ster
  glow.push(bulbGeo('#fff4c2', 0.12, mat4(0, 1.6, 0, Math.PI / 4, 1.5, 0.6, 0.35)));
  return { body, glow };
}

/** Grote kerstboom van 12 m op (0,0,0): stam, 5 kegels, ballen (body) en lichtjes + gouden ster (glow). */
function bigTreeParts() {
  const body = [], glow = [];
  body.push(colored(new THREE.CylinderGeometry(0.45, 0.6, 1.6, 8), '#5a3b22', mat4(0, 0.8, 0)));
  const tiers = [[3.4, 3.4, 1.2, '#1f5a2c'], [2.8, 3.1, 3.4, '#25693a'], [2.2, 2.9, 5.5, '#2c7a42'], [1.6, 2.6, 7.4, '#25693a'], [1.0, 2.4, 9.0, '#2c7a42']];
  const pal = ['#ff3b30', '#ffd24a', '#c4202b', '#3b9bff', '#ffffff'];
  let k = 0;
  for (const [r, h, y, c] of tiers) {
    body.push(colored(new THREE.ConeGeometry(r, h, 10, 1, true), c, mat4(0, y + h / 2, 0)));
    for (let i = 0; i < 7; i++, k++) {
      const a = (i / 7) * Math.PI * 2 + hash01(`bg|${k}`), rr = r * 0.78, yy = y + 0.45;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (i % 2) body.push(colored(new THREE.IcosahedronGeometry(0.28, 0), pal[k % pal.length], mat4(x, yy, z)));
      else glow.push(bulbGeo(pal[(k + 2) % pal.length], 0.22, mat4(x, yy + 0.3, z)));
    }
  }
  glow.push(bulbGeo('#ffe27a', 0.9, mat4(0, 11.5, 0, 0, 1, 1.3, 0.3)));
  glow.push(bulbGeo('#fff4c2', 0.65, mat4(0, 11.5, 0, Math.PI / 4, 1.3, 0.5, 0.3)));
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
 * Samengevoegde mesh/Points per cel gesorteerd, met een dynamische indexbuffer: `cull()` zet alleen de cellen in beeld
 * (frustum + afstand). Eén draw call, maar alleen de driehoeken/punten van zichtbare cellen (lib/indexCull.js).
 */
function createCulled(items, make, maxDist) {
  const { order, cells } = planCells(items.map((it) => ({ x: it.x, z: it.z, count: it.count })), CELL);
  const obj = make(order.map((i) => items[i]));
  const geo = obj.geometry;
  if (!geo.attributes.position) return { obj, cells: [], drawn: 0, triangles: 0, totalTriangles: 0, cull: () => false };
  const pos = geo.attributes.position.array;
  for (const c of cells) {
    const b = new THREE.Box3();
    for (let i = c.start * 3, e = (c.start + c.count) * 3; i < e; i += 3) b.expandByPoint(tmpV.set(pos[i], pos[i + 1], pos[i + 2]));
    c.box = b.expandByScalar(2); c.rect = { minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z };
  }
  const total = pos.length / 3, indexArr = new Uint32Array(total), attr = new THREE.BufferAttribute(indexArr, 1);
  attr.setUsage(THREE.DynamicDrawUsage); geo.setIndex(attr);
  let last = null, drawn = 0;
  const step = obj.isPoints ? 1 : 3;
  const api = {
    obj, cells,
    get drawn() { return drawn; },
    /** `frustum` (THREE.Frustum) en positie (x, z); zonder frustum alles tonen. */
    cull(frustum, x, z) {
      const vis = [];
      cells.forEach((c, i) => { if (!frustum || (distToBox(c.rect, x, z) < maxDist && frustum.intersectsBox(c.box))) vis.push(i); });
      if (last && sameSet(vis, last)) return false;
      last = vis;
      drawn = fillIndex(indexArr, cells, vis);
      attr.needsUpdate = true; geo.setDrawRange(0, drawn);
      obj.visible = drawn > 0;
      return true;
    },
    get triangles() { return drawn / step; },
    get totalTriangles() { return total / step; },
  };
  api.cull(null, 0, 0);
  return api;
}
const tmpV = new THREE.Vector3(), proj = new THREE.Matrix4(), frustum = new THREE.Frustum();

/**
 * @param {{scene: THREE.Object3D, city: object, lampSites?: object[], collisionPolygons?: object[], search?: string, getDate?: () => object, groundAt?: Function}} o
 */
export function createKerstsfeer({ scene, city, lampSites = [], collisionPolygons = [], search = typeof location === 'undefined' ? '' : location.search, groundAt = surfaceY } = {}) {
  const sp = new URLSearchParams(search), param = sp.get('kerst'), cullOn = sp.get('kerstcull') !== '0'; // ?kerstcull=0: culling uit (A/B)
  let stored = null;
  try { stored = localStorage.getItem(KERST_KEY); } catch { /* geen opslag */ }
  let mode = kerstMode(param, stored);
  const root = new THREE.Group(); root.name = 'kerstsfeer'; root.visible = false;
  scene.add(root);
  const culled = [];
  let grid = null; // botsingsgrid (main.js, attachGrid): de polygonen ontstaan pas bij de eerste keer aan, na het bouwen van het grid
  let built = null, active = false, night = 0, lastDate = null;
  const polys = [];
  const broken = new Set();
  const listeners = [];

  function build() {
    const body = [], glow = []; // {g, x, z, count}
    const addTo = (list, g, x, z) => list.push({ g, x, z, count: g.attributes.position.count });
    const spans = planSpans(city, { groundAt });
    for (const s of spans) {
      const sx = (s.a[0] + s.b[0]) / 2, sz = (s.a[1] + s.b[1]) / 2;
      const pts = spanPoints(s, Math.max(6, Math.round(s.len / (s.rich ? 0.9 : 1.6))));
      for (let i = 0; i < pts.length - 1; i++) {
        const lo = (p, k) => [p[0], p[1] - 0.06 - 0.035 * Math.sin((i + k) * 2.1), p[2]];
        addTo(body, ribbon(lo(pts[i], 0), lo(pts[i + 1], 1), 0.14, i % 2 ? '#1f5a2c' : '#2a6b38'), sx, sz); // groene slinger (draad zit erin)
      }
      const bulbs = spanBulbs(s);
      bulbs.forEach((b, k) => { if (s.rich || k % 2 === 0) addTo(glow, bulbGeo(b.color, 0.11, mat4(b.x, b.y, b.z)), sx, sz); });
      if (s.rich) { // rode strikken op 1/4 en 3/4, ster (~1 m) in het midden
        const ang = Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1]) + Math.PI / 2;
        for (const t of [0.25, 0.75]) {
          const q = pts[Math.round(t * (pts.length - 1))];
          addTo(body, colored(new THREE.OctahedronGeometry(0.34, 0), '#c4202b', mat4(q[0], q[1] - 0.08, q[2], ang, 1.5, 0.9, 0.7)), sx, sz);
        }
        const m = pts[Math.round((pts.length - 1) / 2)];
        addTo(body, bar([m[0], m[1] - 0.05, m[2]], [m[0], m[1] - 0.45, m[2]], 0.03, '#23262a'), sx, sz);
        addTo(glow, bulbGeo('#ffe27a', 0.5, mat4(m[0], m[1] - 1.05, m[2], ang, 0.9, 1.15, 0.2)), sx, sz);
        addTo(glow, bulbGeo('#fff4c2', 0.34, mat4(m[0], m[1] - 1.05, m[2], ang + Math.PI / 4, 1.2, 0.5, 0.2)), sx, sz);
      }
      for (const p of [pts[0], pts[pts.length - 1]]) addTo(body, colored(new THREE.TetrahedronGeometry(0.09, 0), '#5a5f66', mat4(p[0], p[1], p[2])), sx, sz); // oog in de gevel
    }
    const trees = planTrees(city);
    const tree = treeParts('t');
    for (const t of trees) {
      const y = groundAt(t.x, t.z); const sc = t.height / 1.5, m = mat4(t.x, y, t.z, t.rot, sc, sc, sc);
      for (const g of tree.body) addTo(body, g.clone().applyMatrix4(m), t.x, t.z);
      for (const g of tree.glow) addTo(glow, g.clone().applyMatrix4(m), t.x, t.z);
      const poly = treeSquare(t.x, t.z); poly.broken = true; polys.push(poly); collisionPolygons.push(poly); if (grid) addToGrid(grid, poly);
    }
    const mk = (list, material, name, maxDist) => {
      const c = createCulled(list, (its) => {
        const mesh = new THREE.Mesh(its.length ? mergeGeometries(its.map((it) => it.g), false) : new THREE.BufferGeometry(), material);
        mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
        mesh.geometry.userData.lifted = true; // staat al op surfaceY
        return mesh;
      }, maxDist);
      root.add(c.obj); culled.push(c); return c;
    };
    const decorC = mk(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.1, side: THREE.DoubleSide }), 'kerst-decor', CULL_DECOR);
    const decor = decorC.obj;
    const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    lampMat.color.setScalar(NIGHT_DIM);
    const lampjes = mk(glow, lampMat, 'kerst-lampjes', CULL_LAMPS).obj;

    const pui = planPuiLights(city);
    const cc = new THREE.Color();
    const puiMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.3, sizeAttenuation: true, map: dotTexture(), alphaTest: 0.4 });
    puiMat.color.setScalar(NIGHT_DIM);
    const puiC = createCulled(pui.map((p) => ({ x: p.x, z: p.z, count: 1, p })), (its) => {
      const pos = new Float32Array(its.length * 3), col = new Float32Array(its.length * 3);
      its.forEach(({ p }, k) => { pos.set([p.x, groundAt(p.x, p.z) + p.y, p.z], k * 3); cc.set(p.color); col.set([cc.r, cc.g, cc.b], k * 3); });
      const pgeo = new THREE.BufferGeometry();
      pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pts = new THREE.Points(pgeo, puiMat);
      pts.name = 'kerst-puilichtjes'; pts.frustumCulled = false;
      return pts;
    }, CULL_PUI);
    const puiPoints = puiC.obj;
    root.add(puiPoints); culled.push(puiC);

    // grote pleinbomen: 2 InstancedMeshes (lichaam + gloed), +2 draw calls
    const big = bigTreeParts();
    const bigBody = new THREE.InstancedMesh(mergeGeometries(big.body, false), decor.material, PLEIN_TREES.length), bigGlow = new THREE.InstancedMesh(mergeGeometries(big.glow, false), lampMat, PLEIN_TREES.length);
    PLEIN_TREES.forEach((t, k) => {
      const sc = t.height / 12, m = mat4(t.x, groundAt(t.x, t.z), t.z, k, sc, sc, sc);
      bigBody.setMatrixAt(k, m); bigGlow.setMatrixAt(k, m);
      const poly = treeSquare(t.x, t.z, PLEIN_TREE_RADIUS); poly.broken = true; polys.push(poly); collisionPolygons.push(poly); if (grid) addToGrid(grid, poly);
    });
    for (const [nm, mesh] of [['kerst-pleinbomen', bigBody], ['kerst-pleinbomen-lampjes', bigGlow]]) { mesh.name = nm; mesh.frustumCulled = false; mesh.castShadow = false; mesh.instanceMatrix.needsUpdate = true; root.add(mesh); }

    const wreaths = planWreaths(lampSites, city);
    const wmesh = new THREE.InstancedMesh(wreathGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), Math.max(1, wreaths.length));
    wmesh.name = 'kerst-kransen'; wmesh.frustumCulled = false; wmesh.count = wreaths.length;
    const siteOf = new Map(), M = new THREE.Matrix4();
    const place = (k) => { const w = wreaths[k]; wmesh.setMatrixAt(k, mat4(w.x, groundAt(w.x, w.z) + WREATH_Y, w.z, Math.atan2(w.dx, w.dz))); };
    wreaths.forEach((w, k) => { siteOf.set(w.lamp, k); place(k); });
    wmesh.instanceMatrix.needsUpdate = true;
    root.add(wmesh);
    const lightPlan = planKerstLight({ spans, trees, pui, groundAt });
    const lichtMesh = buildLightMesh(lightPlan);
    root.add(lichtMesh);
    built = { lightPlan, lichtMesh, spans, trees, wreaths, pui, culled, wmesh, lampMat, puiMat, decor, lampjes, puiPoints, bigBody, bigGlow, siteOf, place, M, draws: 7 };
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
    scene.userData.nightDim = on ? KERST_NIGHT_DIM : 0; // daycycle: minder omgevingslicht 's nachts (alleen met kerst aan)
    for (const p of polys) p.broken = !on;
    listeners.forEach((f) => f(on));
  }

  const api = {
    root,
    get mode() { return mode; },
    get active() { return active; },
    get built() { return built; },
    /** Per frame: stand volgen (auto = periode op de speldatum) en lampjes laten gloeien met de nacht (0..1). */
    update({ date = lastDate, night: n = 0, camera = null } = {}) {
      lastDate = date ?? lastDate;
      apply(kerstActive(mode, lastDate));
      if (built && active) {
        const v = NIGHT_DIM + (NIGHT_GLOW - NIGHT_DIM) * n * n;
        if (Math.abs(v - night) > 0.01) { night = v; built.lampMat.color.setScalar(v); built.puiMat.color.setScalar(v); }
        if (camera && cullOn) { // afstands- en frustumculling per cel (lib/indexCull.js)
          proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(proj);
          for (const c of culled) c.cull(frustum, camera.position.x, camera.position.z);
        }
        const f = glowFade(n);
        built.lichtMesh.material.opacity = f; built.lichtMesh.visible = f > 0.01;
      }
    },
    setMode(m) {
      mode = m;
      try { localStorage.setItem(KERST_KEY, m); } catch { /* geen opslag */ }
      apply(kerstActive(mode, lastDate));
    },
    /** Driehoeken/punten getekend vs. totaal (dev/meting: globalThis.__gtaKerstsfeer.stats()). */
    stats() { return built ? Object.fromEntries(built.culled.map((c) => [c.obj.name, { drawn: Math.round(c.triangles), total: Math.round(c.totalTriangles) }])) : null; },
    cycle() { api.setMode(nextKerstMode(mode)); return mode; },
    onChange(f) { listeners.push(f); },
    /** Verbind het botsingsgrid: boompolygonen die pas later ontstaan komen er alsnog in. */
    attachGrid(g) { grid = g; for (const p of polys) addToGrid(g, p); },
    /** Lantaarn `lamp` omgereden: de krans verdwijnt mee (aan te roepen uit props.lamps.onBreak). */
    breakLamp(lamp) { broken.add(lamp); hideWreath(lamp); },
    reset() {
      if (!broken.size) return;
      const b = built; broken.clear();
      if (b) { b.wreaths.forEach((_, k) => b.place(k)); b.wmesh.instanceMatrix.needsUpdate = true; }
    },
  };
  globalThis.__gtaKerstsfeer = api; // dev/meting: stats()
  return api;
}
