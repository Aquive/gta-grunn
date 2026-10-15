// Lantaarnpaalposters: twee posterpanelen (`poster_small`, voor- en achterzijde) met beugel op ~2 m hoogte aan een deel van de
// lantaarns (Fase B reclamesysteem, §13.4). Paneel+beugel = één InstancedMesh (`lantaarnposter-frame`, met leeg verre LOD-paar
// dat meeloopt met de lantaarn-LOD); de posters gaan op in de gedeelde mesh `reclame-posters` (src/adAtlas.js): +1 draw call.
// Posters vallen voorbij 70 m weg (per vlak in de vertex-shader van de gedeelde mesh, `fade`) en verdwijnen als de lantaarn
// wordt omgereden (`props.lamps.onBreak` → vlak uit). Plaatsing/keuze: lib/lantaarnposter.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getAdAtlas } from './adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { surfaceY, getLiftField } from './lib/surface.js';
import {
  LP_FORMAT, LP_POSTER_W, LP_POSTER_H, LP_Y0, LP_OFFSET, LP_LOD_DIST,
  lpSurfaceDesc, lpSurfaceId, lanternPosterSites, lpRegistry, assignLanternPosters,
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

/** Palen op bruggen/opritten (lift > 0,25 m) krijgen geen poster. */
const onLift = (x, z) => { try { return getLiftField().lift(x, z) > 0.25; } catch { return false; } };

/**
 * @param {{x:number,z:number,style?:string,rot?:number}[]} lamps  dezelfde lijst als de lantaarns in props.js (index = lampIndex)
 * @param {{groundAt?: Function, skip?: Function, ads?: object, areas?: object}} [opts]  areas = gebiedsindex (lib/adAreas.js; standaard die van de atlas)
 */
export function buildLantaarnposters(lamps, { groundAt = surfaceY, skip = onLift, ads = getAdAtlas(), areas = ads.areas } = {}) {
  const group = new THREE.Group();
  group.name = 'lantaarnposters';
  const surfaces = createSurfaceRegistry();
  const sites = lanternPosterSites(lamps, { skip, areasAt: areas?.areasAt });
  const n = sites.length;
  const siteOfLamp = new Map(sites.map((s, k) => [s.lamp, k]));

  const frame = new THREE.InstancedMesh(lanternPosterFrameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }), Math.max(n, 1));
  frame.count = n;
  frame.name = 'lantaarnposter-frame';
  frame.frustumCulled = false; // stadsbreed; cellCull sorteert per cel
  frame.userData.lifted = true; // staat al op surfaceY
  // LOD-paar voor cellCull: voorbij 70 m blijft het paneel in de (onzichtbare) verre variant; de posters vallen in de shader weg
  if (n > 1) {
    const far = new THREE.InstancedMesh(frame.geometry, frame.material, n);
    far.name = 'lantaarnposter-frame-ver'; far.count = 0; far.visible = false; far.frustumCulled = false;
    far.userData.noLift = far.userData.lifted = true;
    frame.userData.lodFar = { mesh: far, dist: LP_LOD_DIST };
    group.add(far);
  }

  const geos = [], quads = []; // quads[q]: q = 2k + side
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const ys = new Float32Array(n), matrices = [];
  sites.forEach((s, k) => {
    const y = groundAt(s.x, s.z);
    ys[k] = y;
    M.makeTranslation(s.x, y, s.z).multiply(R.makeRotationY(s.yaw));
    frame.setMatrixAt(k, M);
    matrices.push(M.clone());
    for (let side = 0; side < 2; side++) {
      const g = posterQuad(side).applyMatrix4(M);
      const p = g.attributes.position, nn = g.attributes.normal;
      const c = [0, 0, 0];
      for (let v = 0; v < 4; v++) { c[0] += p.getX(v) / 4; c[1] += p.getY(v) / 4; c[2] += p.getZ(v) / 4; }
      const id = lpSurfaceId(s.lamp, side ? 'back' : 'front');
      const normal = [nn.getX(0), nn.getY(0), nn.getZ(0)].map((v) => Math.round(v * 1000) / 1000);
      surfaces.register({ ...lpSurfaceDesc(s.lamp, side ? 'back' : 'front', c.map((v) => Math.round(v * 100) / 100)), normal });
      quads.push({ k, side, start: (2 * k + side) * 4, surfaceId: id });
      geos.push(g);
    }
  });
  frame.instanceMatrix.needsUpdate = true;
  if (n) group.add(frame);
  // → `reclame-frames` (gedeelde BatchedMesh): voorbij 70 m weg, zoals de verre LOD van de lantaarn
  const frames = ads.addFrames({ name: 'lantaarn', geometry: frame.geometry, matrices, rough: 0.5, metal: 0.4, fade: LP_LOD_DIST });

  const posters = new THREE.Mesh(geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry(), ads.materials.portrait);
  posters.name = 'lantaarnposter-posters';
  posters.frustumCulled = false;
  posters.geometry.userData.lifted = true;
  let source = null;
  if (n) {
    group.add(posters);
    source = ads.addSource({
      name: 'lantaarn', format: LP_FORMAT, style: 'poster', geo: posters.geometry, surfaces,
      quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId })),
      draw: (g, r, a) => drawPlaceholder(g, r, a.placeholder),
      registry: (json) => lpRegistry(json),
      scale: { image: 1, placeholder: 0.75 }, fit: surfaces.fitFor(LP_FORMAT), lit: 0, rough: 0.45,
      fade: LP_LOD_DIST, // voorbij 70 m (xz, vanaf het paneelmidden) weg, net als het frame
      pick(reg, { date, filter, areas }) { // zelfde campagne op beide zijden; verdeler over alle palen
        const picks = assignLanternPosters(reg, sites, { date, filter, areas });
        return quads.map((q) => picks[q.k] ?? null);
      },
    });
  }

  const broken = new Uint8Array(n);
  /** Lantaarn `lampIndex` is omgereden: paneel en poster verdwijnen. */
  function breakLamp(lampIndex) {
    const k = siteOfLamp.get(lampIndex);
    if (k === undefined || broken[k]) return;
    broken[k] = 1;
    frame.setMatrixAt(k, ZERO); frame.instanceMatrix.needsUpdate = true;
    frames.setInstanceVisible(k, false);
    source?.setQuadVisible(2 * k, false); source?.setQuadVisible(2 * k + 1, false);
  }
  /** Alle palen weer rechtop. */
  function reset() {
    if (!broken.some(Boolean)) return;
    broken.fill(0);
    sites.forEach((s, k) => { frame.setMatrixAt(k, M.makeTranslation(s.x, ys[k], s.z).multiply(R.makeRotationY(s.yaw))); });
    frame.instanceMatrix.needsUpdate = true;
    frames.setVisible(true);
    source?.setVisible(true);
  }

  return { group, material: ads.materials.portrait, surfaces, sites, source, breakLamp, reset };
}
