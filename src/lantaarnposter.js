// Lantaarnpaalposters: twee posterpanelen (`poster_small`, voor- en achterzijde) met beugel op ~2 m hoogte aan een deel van de
// lantaarns (Fase B reclamesysteem, §13.4). Paneel+beugel = één InstancedMesh (`lantaarnposter-frame`, met leeg verre LOD-paar
// dat meeloopt met de lantaarn-LOD), alle posters = één samengevoegde mesh op eigen atlas (`lantaarnposter-posters`): +2 draw calls.
// Posters vallen voorbij 70 m weg (dynamische index, `update(camPos)`) en verdwijnen als de lantaarn wordt omgereden
// (`props.lamps.onBreak`). Plaatsing/keuze: lib/lantaarnposter.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { packAtlas, fitRect } from './lib/adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { surfaceY, getLiftField } from './lib/surface.js';
import {
  LP_FORMAT, LP_POSTER_W, LP_POSTER_H, LP_Y0, LP_OFFSET, LP_LOD_DIST,
  lpSurfaceDesc, lpSurfaceId, lanternPosterSites, lpRegistry, pickLanternPoster,
} from './lib/lantaarnposter.js';
import { drawPlaceholder } from './abri.js';

const FRAME_T = 0.03, FRAME_M = 0.025; // dikte en rand rond de poster
const STEEL = '#3d4247';

function box(w, h, d, x, y, z, colour) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
  g.deleteAttribute('uv');
  const c = new THREE.Color(colour), arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Paneel + twee beugels (lokaal: paalas op x = 0, y = 0 op de voet, paneelmidden op x = LP_OFFSET, voorzijde naar +z). */
export function lanternPosterFrameGeometry() {
  const cy = LP_Y0 + LP_POSTER_H / 2, w = LP_POSTER_W + 2 * FRAME_M, h = LP_POSTER_H + 2 * FRAME_M;
  const barLen = LP_OFFSET - LP_POSTER_W / 2 + 0.06;
  return mergeGeometries([
    box(w, h, FRAME_T, LP_OFFSET, cy, 0, '#d8dadc'),
    box(barLen, 0.025, 0.04, barLen / 2 - 0.03, LP_Y0 + 0.12, 0, STEEL),
    box(barLen, 0.025, 0.04, barLen / 2 - 0.03, LP_Y0 + LP_POSTER_H - 0.12, 0, STEEL),
  ]);
}

/** Voor- en achterquad voor één paneel in lokale coördinaten: side 0 = voor (+z), 1 = achter (−z). */
function posterQuad(side) {
  const off = FRAME_T / 2 + 0.003, g = new THREE.PlaneGeometry(LP_POSTER_W, LP_POSTER_H);
  if (side) g.rotateY(Math.PI);
  return g.translate(LP_OFFSET, LP_Y0 + LP_POSTER_H / 2, side ? -off : off);
}

const imageCache = new Map();
function loadImage(path) {
  if (!imageCache.has(path)) {
    imageCache.set(path, new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => { console.warn(`reclame: ${path} niet geladen`); ok(null); };
      im.src = path.split('/').map(encodeURIComponent).join('/');
    }));
  }
  return imageCache.get(path);
}

/** Koppel de lantaarn-surfaces aan `window.__ads` (?debug=1), naast die van abri en zuil. */
function attachAdsDebug(surfaces) {
  if (typeof window === 'undefined' || new URLSearchParams(location.search).get('debug') !== '1') return;
  const ads = (window.__ads ??= { list: () => [], get: () => null, near: () => [] });
  const prev = { list: ads.list, get: ads.get, near: ads.near };
  const dist = (x, z) => (s) => (s.position ? Math.hypot(s.position[0] - x, s.position[2] - z) : Infinity);
  ads.lantaarnSurfaces = surfaces;
  ads.list = () => [...prev.list(), ...surfaces.debugList()];
  ads.get = (id) => prev.get(id) ?? surfaces.debugList().find((s) => s.id === id) ?? null;
  ads.near = (x, z, r = 30) => {
    const mine = surfaces.near(x, z, r).map((s) => surfaces.debugList().find((d) => d.id === s.id));
    return [...prev.near(x, z, r), ...mine].sort((a, b) => dist(x, z)(a) - dist(x, z)(b));
  };
}

/** Palen op bruggen/opritten (lift > 0,25 m) krijgen geen poster. */
const onLift = (x, z) => { try { return getLiftField().lift(x, z) > 0.25; } catch { return false; } };

/**
 * @param {{x:number,z:number,style?:string,rot?:number}[]} lamps  dezelfde lijst als de lantaarns in props.js (index = lampIndex)
 * @param {{groundAt?: Function, skip?: Function}} [opts]
 */
export function buildLantaarnposters(lamps, { groundAt = surfaceY, skip = onLift } = {}) {
  const hasDom = typeof document !== 'undefined';
  const group = new THREE.Group();
  group.name = 'lantaarnposters';
  const surfaces = createSurfaceRegistry();
  const sites = lanternPosterSites(lamps, { skip });
  const n = sites.length;
  const material = new THREE.MeshStandardMaterial({ color: '#202326', roughness: 0.45, metalness: 0 });
  const siteOfLamp = new Map(sites.map((s, k) => [s.lamp, k]));

  const frame = new THREE.InstancedMesh(lanternPosterFrameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }), Math.max(n, 1));
  frame.count = n;
  frame.name = 'lantaarnposter-frame';
  frame.frustumCulled = false; // stadsbreed; cellCull sorteert per cel
  frame.userData.lifted = true; // staat al op surfaceY
  // LOD-paar voor cellCull: voorbij 70 m blijft het paneel in de (onzichtbare) verre variant; de posters volgen via update()
  if (n > 1) {
    const far = new THREE.InstancedMesh(frame.geometry, frame.material, n);
    far.name = 'lantaarnposter-frame-ver'; far.count = 0; far.visible = false; far.frustumCulled = false;
    far.userData.noLift = far.userData.lifted = true;
    frame.userData.lodFar = { mesh: far, dist: LP_LOD_DIST };
    group.add(far);
  }

  const geos = [], quads = []; // quads[q]: q = 2k + side
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const pos = new Float32Array(n * 3); // wereldpositie per site (voor afstand)
  sites.forEach((s, k) => {
    const y = groundAt(s.x, s.z);
    pos[k * 3] = s.x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = s.z;
    M.makeTranslation(s.x, y, s.z).multiply(R.makeRotationY(s.yaw));
    frame.setMatrixAt(k, M);
    for (let side = 0; side < 2; side++) {
      const g = posterQuad(side).applyMatrix4(M);
      const p = g.attributes.position;
      const c = [0, 0, 0];
      for (let v = 0; v < 4; v++) { c[0] += p.getX(v) / 4; c[1] += p.getY(v) / 4; c[2] += p.getZ(v) / 4; }
      surfaces.register(lpSurfaceDesc(s.lamp, side ? 'back' : 'front', c.map((v) => Math.round(v * 100) / 100)));
      quads.push({ k, side, start: (2 * k + side) * 4, uv0: Array.from(g.attributes.uv.array) });
      geos.push(g);
    }
  });
  frame.instanceMatrix.needsUpdate = true;
  if (n) group.add(frame);

  const posters = new THREE.Mesh(geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry(), material);
  posters.name = 'lantaarnposter-posters';
  posters.frustumCulled = false;
  posters.visible = false; // tot de atlas er is
  posters.geometry.userData.lifted = true;
  if (n) group.add(posters);

  // dynamische index: alleen posters binnen LP_LOD_DIST van de camera en van niet-omgereden lantaarns
  const broken = new Uint8Array(n);
  let idx0 = null, indexArr = null, lastCam = null, dirty = true;
  if (n) {
    idx0 = posters.geometry.index.array;
    indexArr = new Uint32Array(idx0.length);
    posters.geometry.setIndex(new THREE.BufferAttribute(indexArr, 1).setUsage(THREE.DynamicDrawUsage));
    posters.geometry.setDrawRange(0, 0);
  }
  function update(camPos) {
    if (!n) return;
    if (!dirty && lastCam && Math.abs(camPos.x - lastCam.x) + Math.abs(camPos.z - lastCam.z) < 3) return;
    (lastCam ??= new THREE.Vector3()).copy(camPos); dirty = false;
    const r2 = LP_LOD_DIST * LP_LOD_DIST;
    let w = 0;
    for (let k = 0; k < n; k++) {
      if (broken[k]) continue;
      const dx = pos[k * 3] - camPos.x, dz = pos[k * 3 + 2] - camPos.z;
      if (dx * dx + dz * dz > r2) continue;
      for (let q = 2 * k; q < 2 * k + 2; q++) for (let j = 0; j < 6; j++) indexArr[w++] = idx0[q * 6 + j];
    }
    posters.geometry.setDrawRange(0, w);
    posters.geometry.index.needsUpdate = true;
  }
  /** Lantaarn `lampIndex` is omgereden: paneel en poster verdwijnen. */
  function breakLamp(lampIndex) {
    const k = siteOfLamp.get(lampIndex);
    if (k === undefined || broken[k]) return;
    broken[k] = 1; dirty = true;
    frame.setMatrixAt(k, ZERO); frame.instanceMatrix.needsUpdate = true;
  }
  /** Alle palen weer rechtop. */
  function reset() {
    if (!broken.some(Boolean)) return;
    broken.fill(0); dirty = true;
    sites.forEach((s, k) => { frame.setMatrixAt(k, M.makeTranslation(s.x, pos[k * 3 + 1], s.z).multiply(R.makeRotationY(s.yaw))); });
    frame.instanceMatrix.needsUpdate = true;
  }

  function paint(entries, registry) {
    const slotOf = new Map(entries.map((e, i) => [e.asset, i]));
    const images = entries.some((e) => e.image);
    const layout = packAtlas([{ format: LP_FORMAT, count: entries.length }], { scale: images ? 1 : 0.75, maxSize: 2048 });
    const c = document.createElement('canvas');
    c.width = layout.width; c.height = layout.height;
    const g = c.getContext('2d');
    g.fillStyle = '#202326'; g.fillRect(0, 0, c.width, c.height);
    entries.forEach((e, i) => {
      const r = layout.rect(LP_FORMAT, i);
      if (e.image) {
        const kk = fitRect(e.image.naturalWidth, e.image.naturalHeight, r.w, r.h, surfaces.fitFor(LP_FORMAT));
        g.drawImage(e.image, kk.sx, kk.sy, kk.sw, kk.sh, r.x + kk.dx, r.y + kk.dy, kk.dw, kk.dh);
      } else drawPlaceholder(g, r, e.asset.placeholder);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const old = material.map;
    material.color.set('#ffffff'); material.map = tex; material.needsUpdate = true;
    old?.dispose();
    const uvAttr = posters.geometry.attributes.uv;
    const picks = new Map();
    for (const q of quads) {
      const lamp = sites[q.k].lamp;
      if (!picks.has(lamp)) picks.set(lamp, pickLanternPoster(registry, lamp, { filter: (a) => slotOf.has(a) }));
      const asset = picks.get(lamp);
      surfaces.assign(lpSurfaceId(lamp, q.side ? 'back' : 'front'), asset);
      const r = layout.uv(LP_FORMAT, asset ? slotOf.get(asset) : 0);
      for (let v = 0; v < 4; v++) uvAttr.setXY(q.start + v, q.uv0[v * 2] ? r.u1 : r.u0, q.uv0[v * 2 + 1] ? r.v1 : r.v0);
    }
    uvAttr.needsUpdate = true;
    posters.visible = true;
  }

  if (hasDom && n) {
    fetch('campaigns.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then(async (json) => {
        const reg = lpRegistry(json);
        const list = reg.assets(LP_FORMAT);
        const ims = await Promise.all(list.map((a) => (a.path ? loadImage(a.path) : null)));
        const entries = list.map((asset, i) => ({ asset, image: ims[i] })).filter((e) => e.image || e.asset.placeholder);
        if (entries.length) paint(entries, reg);
      });
    attachAdsDebug(surfaces);
  } else if (!hasDom) { material.color.set('#7a5aa8'); posters.visible = true; }

  return { group, material, surfaces, sites, update, breakLamp, reset };
}
