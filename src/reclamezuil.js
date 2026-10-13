// Reclamezuil: vrijstaande driekantige zuil met drie verlichte postervlakken (`poster_vertical`), Fase B van het
// reclamesysteem (docs/gta-grunn-reclame-en-uitingen-systeem.md). Constructie = één InstancedMesh (vertexkleuren),
// alle postervlakken = één samengevoegde mesh op een eigen atlas: samen +2 draw calls. Plaatsen: lib/reclamezuil.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { packAtlas, fitRect } from './lib/adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { surfaceY } from './lib/surface.js';
import {
  ZUIL_SITES, ZUIL_FORMAT, ZUIL_FACES, ZUIL_POSTER_W, ZUIL_POSTER_H, ZUIL_R, ZUIL_POSTER_Y0, ZUIL_HEIGHT,
  zuilFaces, zuilRing, zuilSurfaceDesc, zuilSurfaceId, zuilRegistry, pickZuilPosters,
} from './lib/reclamezuil.js';
import { drawPlaceholder } from './abri.js';

const DARK = '#25282c', MID = '#3b3f44', LIGHT = '#d9dcde';

function coloured(geo, colour) {
  const g = (geo.index ? geo.toNonIndexed() : geo);
  g.deleteAttribute('uv');
  g.computeVertexNormals(); // vlak per zijde (geen gladde ronding over de hoeken)
  const c = new THREE.Color(colour), arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
/** Driekantig prisma tussen y0 en y1 met straal r (hoek 0 wijst naar +z, gelijk aan zuilFaces). */
const prism = (r, y0, y1, colour) => coloured(new THREE.CylinderGeometry(r, r, y1 - y0, 3, 1).translate(0, (y0 + y1) / 2, 0), colour);
const cone = (r0, r1, y0, y1, colour) => coloured(new THREE.CylinderGeometry(r1, r0, y1 - y0, 3, 1).translate(0, (y0 + y1) / 2, 0), colour);

/** Constructie van één zuil (lokaal, y = 0 op de grond): voet, kern, lijst rond de posters, kap met dak. */
export function zuilFrameGeometry() {
  const top = ZUIL_POSTER_Y0 + ZUIL_POSTER_H;
  return mergeGeometries([
    prism(ZUIL_R * 1.14, 0, 0.12, DARK), prism(ZUIL_R * 1.06, 0.12, 0.5, DARK), // voet
    prism(ZUIL_R, 0.5, ZUIL_HEIGHT - 0.5, MID), // kern (de posters liggen er 3 mm voor)
    prism(ZUIL_R * 1.04, ZUIL_POSTER_Y0 - 0.06, ZUIL_POSTER_Y0, DARK), prism(ZUIL_R * 1.04, top, top + 0.06, DARK), // posterlijst
    prism(ZUIL_R * 1.12, ZUIL_HEIGHT - 0.5, ZUIL_HEIGHT - 0.36, DARK), // kap
    cone(ZUIL_R * 1.12, ZUIL_R * 0.18, ZUIL_HEIGHT - 0.36, ZUIL_HEIGHT, DARK),
    prism(ZUIL_R * 0.12, ZUIL_HEIGHT, ZUIL_HEIGHT + 0.02, LIGHT),
  ]);
}

/** Drie posterquads in lokale coördinaten, in de volgorde van de vlakken (`face` 0..2). */
export function zuilPosterQuads() {
  const cy = ZUIL_POSTER_Y0 + ZUIL_POSTER_H / 2;
  return zuilFaces().map((f) => {
    const off = 0.004;
    const geo = new THREE.PlaneGeometry(ZUIL_POSTER_W, ZUIL_POSTER_H).rotateY(f.angle).translate(f.mid[0] + f.normal[0] * off, cy, f.mid[1] + f.normal[1] * off);
    return { face: f.face, geo };
  });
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

/** Koppel de zuil-surfaces aan `window.__ads` (?debug=1), naast die van de abri (en andere reclameobjecten). */
function attachAdsDebug(surfaces) {
  if (typeof window === 'undefined' || new URLSearchParams(location.search).get('debug') !== '1') return;
  const ads = (window.__ads ??= { list: () => [], get: () => null, near: () => [] });
  const prev = { list: ads.list, get: ads.get, near: ads.near };
  const dist = (x, z) => (s) => (s.position ? Math.hypot(s.position[0] - x, s.position[2] - z) : Infinity);
  ads.zuilSurfaces = surfaces;
  ads.list = () => [...prev.list(), ...surfaces.debugList()];
  ads.get = (id) => prev.get(id) ?? surfaces.debugList().find((s) => s.id === id) ?? null;
  ads.near = (x, z, r = 30) => {
    const mine = surfaces.near(x, z, r).map((s) => surfaces.debugList().find((d) => d.id === s.id));
    return [...prev.near(x, z, r), ...mine].sort((a, b) => dist(x, z)(a) - dist(x, z)(b));
  };
}

/**
 * Bouw alle reclamezuilen. `group` bevat 2 meshes (`reclamezuil-frame`, `reclamezuil-posters`); hang hem aan `props.group`
 * zodat cel-culling en liftStatic hem meenemen. Posters/atlas komen asynchroon uit `campaigns.json` (tot dan donker).
 * @param {{sites?: object[], groundAt?: (x:number,z:number)=>number}} [opts]
 */
export function buildReclamezuilen({ sites = ZUIL_SITES, groundAt = surfaceY } = {}) {
  const hasDom = typeof document !== 'undefined';
  const group = new THREE.Group();
  group.name = 'reclamezuilen';
  const surfaces = createSurfaceRegistry();
  const material = new THREE.MeshStandardMaterial({ color: '#202326', roughness: 0.32, metalness: 0, emissive: '#000000', emissiveIntensity: 0 });

  const frame = new THREE.InstancedMesh(zuilFrameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }), Math.max(sites.length, 1));
  frame.count = sites.length;
  frame.name = 'reclamezuil-frame';
  frame.castShadow = true;
  frame.frustumCulled = false; // stadsbreed; cellCull sorteert de instances per cel
  frame.userData.lifted = true; // staat al op surfaceY: liftStatic mag niet nogmaals optillen

  const geos = [], quads = [], collisionPolygons = [];
  const M = new THREE.Matrix4(), R = new THREE.Matrix4();
  let vtx = 0;
  sites.forEach((s, n) => {
    const y = groundAt(s.x, s.z);
    M.makeTranslation(s.x, y, s.z).multiply(R.makeRotationY(s.rot ?? 0));
    frame.setMatrixAt(n, M);
    collisionPolygons.push(zuilRing(s));
    for (const q of zuilPosterQuads()) {
      q.geo.applyMatrix4(M);
      const p = q.geo.attributes.position;
      const c = [0, 0, 0];
      for (let k = 0; k < 4; k++) { c[0] += p.getX(k) / 4; c[1] += p.getY(k) / 4; c[2] += p.getZ(k) / 4; }
      surfaces.register(zuilSurfaceDesc(n, q.face, c.map((v) => Math.round(v * 100) / 100)));
      quads.push({ n, face: q.face, start: vtx, uv0: Array.from(q.geo.attributes.uv.array) });
      vtx += p.count;
      geos.push(q.geo);
    }
  });
  frame.instanceMatrix.needsUpdate = true;
  group.add(frame);

  const posters = new THREE.Mesh(geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry(), material);
  posters.name = 'reclamezuil-posters';
  posters.frustumCulled = false;
  posters.geometry.userData.lifted = true; // per-vertexoffsets (quads.start): terrain.js mag niet onderverdelen of optillen
  if (geos.length) group.add(posters);

  let layout = null;
  /** entries = [{asset, image|null}] in atlasvolgorde. */
  function paint(entries, registry) {
    const slotOf = new Map(entries.map((e, i) => [e.asset, i]));
    const images = entries.some((e) => e.image);
    layout = packAtlas([{ format: ZUIL_FORMAT, count: entries.length }], { scale: images ? 1 : 0.75, maxSize: 2048 });
    const c = document.createElement('canvas');
    c.width = layout.width; c.height = layout.height;
    const g = c.getContext('2d');
    g.fillStyle = '#202326'; g.fillRect(0, 0, c.width, c.height);
    entries.forEach((e, i) => {
      const r = layout.rect(ZUIL_FORMAT, i);
      if (e.image) {
        const k = fitRect(e.image.naturalWidth, e.image.naturalHeight, r.w, r.h, surfaces.fitFor(ZUIL_FORMAT));
        g.drawImage(e.image, k.sx, k.sy, k.sw, k.sh, r.x + k.dx, r.y + k.dy, k.dw, k.dh);
      } else drawPlaceholder(g, r, e.asset.placeholder);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const old = material.map;
    material.color.set('#ffffff'); material.emissive.set('#ffffff');
    material.map = tex; material.emissiveMap = tex; material.needsUpdate = true;
    old?.dispose();
    // uv's per vlak: deterministische keuze per zuil, alleen uit assets die in de atlas staan
    const uvAttr = posters.geometry.attributes.uv;
    const picks = new Map();
    for (const q of quads) {
      if (!picks.has(q.n)) picks.set(q.n, pickZuilPosters(registry, q.n, { filter: (a) => slotOf.has(a) }));
      const asset = picks.get(q.n)[q.face] ?? null;
      surfaces.assign(zuilSurfaceId(q.n, q.face), asset);
      const r = layout.uv(ZUIL_FORMAT, asset ? slotOf.get(asset) : 0);
      for (let k = 0; k < 4; k++) uvAttr.setXY(q.start + k, q.uv0[k * 2] ? r.u1 : r.u0, q.uv0[k * 2 + 1] ? r.v1 : r.v0);
    }
    uvAttr.needsUpdate = true;
  }

  if (hasDom && geos.length) {
    fetch('campaigns.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then(async (json) => {
        const reg = zuilRegistry(json);
        const list = reg.assets(ZUIL_FORMAT);
        const ims = await Promise.all(list.map((a) => (a.path ? loadImage(a.path) : null)));
        const entries = list.map((asset, i) => ({ asset, image: ims[i] })).filter((e) => e.image || e.asset.placeholder);
        if (entries.length) paint(entries, reg);
      });
    attachAdsDebug(surfaces);
  } else if (!hasDom) material.color.set('#7a5aa8');

  return { group, material, surfaces, collisionPolygons, sites };
}
