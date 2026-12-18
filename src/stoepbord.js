// Stoepbord: dubbelzijdig A-bord (~0,6 × 1,0 m) op de stoep vóór winkels en horeca, Fase C van het reclamesysteem
// (docs/gta-grunn-reclame-en-uitingen-systeem.md). Constructie → `reclame-frames`, beide vlakken → `reclame-posters`
// (gedeelde atlasdienst, src/adAtlas.js): 0 extra draw calls. Plaatsing en keuze: lib/stoepbord.js. Alleen buiten als de
// zaak open is (`setOpen(openData)`, de tabel van shopHours.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getAdAtlas } from './adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { surfaceY } from './lib/surface.js';
import {
  STOEP_FORMAT, STOEP_W, STOEP_H, STOEP_SPREAD, STOEP_POSTER_W, STOEP_POSTER_H,
  stoepSurfaceId, stoepSurfaceDesc, stoepRegistry, assignStoepPosters, stoepTint, planStoepborden, stoepRing, stoepOpen,
} from './lib/stoepbord.js';
import { drawPlaceholder } from './abri.js';
import { shopOpenTexture } from './shopHours.js';
import { createInstanceFall } from './instanceFall.js';
import { MASS } from './lib/softHit.js';

const WOOD = '#3a2c20', BLACK = '#1b1c1e';
const TILT = Math.atan2(STOEP_SPREAD, STOEP_H); // paneel leunt 14° uit het lood

function coloured(geo, colour) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const c = new THREE.Color(colour), arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Paneel (lokaal, y = 0 op de grond): zijde +1 leunt met de bovenkant naar het midden (z = 0), zijde -1 spiegelt. */
const placePanel = (g, side) => g.rotateX(-side * TILT).translate(0, STOEP_H / 2 * Math.cos(TILT), side * (STOEP_SPREAD / 2));

/** Constructie van één bord: twee houten panelen met zwarte krijtvlakken en een scharnierstang. */
export function stoepFrameGeometry() {
  const parts = [];
  for (const side of [1, -1]) {
    parts.push(coloured(placePanel(new THREE.BoxGeometry(STOEP_W, STOEP_H, 0.03), side), WOOD));
    parts.push(coloured(placePanel(new THREE.BoxGeometry(STOEP_W - 0.08, STOEP_H - 0.1, 0.034), side), BLACK)); // vlak achter de poster (rand blijft hout)
  }
  parts.push(coloured(new THREE.BoxGeometry(STOEP_W + 0.04, 0.03, 0.05).translate(0, STOEP_H * Math.cos(TILT) + 0.01, 0), WOOD));
  return mergeGeometries(parts);
}

/** Twee posterquads in lokale coördinaten: `a` (+z) en `b` (-z), 2 cm vóór het paneel, schuin mee. */
export function stoepPosterQuads() {
  return [['a', 1], ['b', -1]].map(([side, s]) => {
    const geo = new THREE.PlaneGeometry(STOEP_POSTER_W, STOEP_POSTER_H);
    if (s < 0) geo.rotateY(Math.PI);
    geo.rotateX(-s * TILT);
    const n = new THREE.Vector3(0, Math.sin(TILT), s * Math.cos(TILT)); // uitwaartse normaal
    geo.translate(0, STOEP_H / 2 * Math.cos(TILT) - 0.02, s * (STOEP_SPREAD / 2)).translate(n.x * 0.02, n.y * 0.02, n.z * 0.02);
    return { side, geo };
  });
}

/**
 * Bouw alle stoepborden. `group` hangt aan `props.group` (cel-culling, liftStatic): de constructie (`stoepbord-frame`) en
 * tot `ads.build` de postervlakken; die gaan dan op in `reclame-frames` en `reclame-posters`.
 * @param {{city: object, plan?: object[], groundAt?: Function, ads?: object}} opts
 */
export function buildStoepborden({ city, plan = planStoepborden(city), groundAt = surfaceY, ads = getAdAtlas() } = {}) {
  const group = new THREE.Group();
  group.name = 'stoepborden';
  const surfaces = createSurfaceRegistry();
  const signs = plan;

  const frame = new THREE.InstancedMesh(stoepFrameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05 }), Math.max(signs.length, 1));
  frame.count = signs.length;
  frame.name = 'stoepbord-frame';
  frame.castShadow = true;
  frame.frustumCulled = false; // stadsbreed; cellCull sorteert de instances per cel
  frame.userData.lifted = true; // staat al op surfaceY: liftStatic mag niet nogmaals optillen

  const geos = [], quads = [], matrices = [];
  const M = new THREE.Matrix4(), R = new THREE.Matrix4();
  let vtx = 0;
  signs.forEach((s, n) => {
    const y = groundAt(s.x, s.z);
    M.makeTranslation(s.x, y, s.z).multiply(R.makeRotationY(s.rot));
    frame.setMatrixAt(n, M);
    matrices.push(M.clone());
    for (const q of stoepPosterQuads()) {
      q.geo.applyMatrix4(M);
      const p = q.geo.attributes.position, nn = q.geo.attributes.normal;
      const c = [0, 0, 0];
      for (let k = 0; k < 4; k++) { c[0] += p.getX(k) / 4; c[1] += p.getY(k) / 4; c[2] += p.getZ(k) / 4; }
      const normal = [nn.getX(0), nn.getY(0), nn.getZ(0)].map((v) => Math.round(v * 1000) / 1000);
      surfaces.register({ ...stoepSurfaceDesc(n, q.side, c.map((v) => Math.round(v * 100) / 100)), normal });
      quads.push({ n, side: q.side, start: vtx, surfaceId: stoepSurfaceId(n, q.side) });
      vtx += p.count;
      geos.push(q.geo);
    }
  });
  frame.instanceMatrix.needsUpdate = true;
  group.add(frame);
  const frames = ads.addFrames({ name: 'stoepbord', geometry: frame.geometry, matrices, rough: 0.8, metal: 0.05, fade: 120 }); // → `reclame-frames`

  const posters = new THREE.Mesh(geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry(), ads.materials.portrait);
  posters.name = 'stoepbord-posters';
  posters.frustumCulled = false;
  posters.geometry.userData.lifted = true; // per-vertexoffsets (quads.start): terrain.js mag niet onderverdelen of optillen
  let source = null;
  if (geos.length) {
    group.add(posters);
    source = ads.addSource({
      name: 'stoepbord', format: STOEP_FORMAT, style: 'winkel', // zelfde atlasraster als de raamposters (lib/shopAds.js): beter gepakt
      geo: posters.geometry, surfaces,
      quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId })),
      draw: (g, r, a) => drawPlaceholder(g, r, a.placeholder),
      registry: (json) => stoepRegistry(json),
      // klein vlak (0,46 m): halve slot (≈ 190 px), zo past de winkel-eigen set zonder dat de atlas groeit
      scale: { image: 0.5, placeholder: 0.5 }, fit: surfaces.fitFor(STOEP_FORMAT), lit: 0, rough: 0.6, fade: 120,
      pick(reg, { date, filter, areas }) { // één uiting per bord, beide zijden gelijk (verdeler + winkel-eigen, lib/shopAds.js)
        const picks = assignStoepPosters(reg, signs, { date, filter, areas });
        return quads.map((q) => picks[q.n] ?? null);
      },
      tint: (i, asset) => stoepTint(signs[quads[i].n], asset), // krijtkleur van de zaak
    });
  }

  const state = signs.map(() => true);
  /** Borden alleen buiten als de zaak open is. `openData` = tabel van shopHours.js (255 open, 0 dicht, index = `oh`); zonder multi_draw (Firefox) blijft het frame staan. */
  function setOpen(openData = shopOpenTexture.image.data) {
    signs.forEach((s, n) => {
      const on = stoepOpen(s.oh, openData);
      if (state[n] === on) return;
      state[n] = on;
      frames.setInstanceVisible(n, on);
      source?.setQuadVisible(2 * n, on && !fallen[n]); source?.setQuadVisible(2 * n + 1, on && !fallen[n]);
    });
  }

  // omrijden: het bord klapt plat (12 kg), de posters gaan mee weg; reset zet het terug
  const collisionPolygons = signs.map((s) => stoepRing(s)), fallen = signs.map(() => false);
  const fall = signs.length ? createInstanceFall({
    parts: signs.map((_, n) => [[frames, n], [frame, n]]), polys: collisionPolygons, mass: MASS.stoepbord,
    onFall: (n, down) => { if (fallen[n] === down) return; fallen[n] = down; const on = down ? false : state[n]; source?.setQuadVisible(2 * n, on); source?.setQuadVisible(2 * n + 1, on); },
  }) : null;

  return { group, surfaces, signs, collisionPolygons, fall, setOpen, get shown() { return state.filter(Boolean).length; } };
}
