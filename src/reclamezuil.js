// Reclamezuil: vrijstaande driekantige zuil met drie verlichte postervlakken (`poster_vertical`), Fase B van het
// reclamesysteem (docs/gta-grunn-reclame-en-uitingen-systeem.md). Constructie = één InstancedMesh (vertexkleuren),
// alle postervlakken = één samengevoegde mesh op een eigen atlas: samen +2 draw calls. Plaatsen: lib/reclamezuil.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getAdAtlas } from './adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { surfaceY } from './lib/surface.js';
import {
  ZUIL_SITES, ZUIL_FORMAT, ZUIL_FACES, ZUIL_POSTER_W, ZUIL_POSTER_H, ZUIL_R, ZUIL_POSTER_Y0, ZUIL_HEIGHT,
  zuilFaces, zuilRing, zuilSurfaceDesc, zuilSurfaceId, zuilRegistry, assignZuilPosters,
} from './lib/reclamezuil.js';
import { drawPlaceholder } from './abri.js';
import { createInstanceFall } from './instanceFall.js';
import { MASS } from './lib/softHit.js';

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

/**
 * Bouw alle reclamezuilen. `group` bevat de constructie (`reclamezuil-frame`) en voorlopig de postervlakken
 * (`reclamezuil-posters`); hang hem aan `props.group` (cel-culling, liftStatic). De postervlakken gaan bij
 * `ads.build` op in de gedeelde mesh `reclame-posters` (src/adAtlas.js); posters komen uit `campaigns.json`.
 * @param {{sites?: object[], groundAt?: (x:number,z:number)=>number, ads?: object}} [opts]
 */
export function buildReclamezuilen({ sites = ZUIL_SITES, groundAt = surfaceY, ads = getAdAtlas() } = {}) {
  const group = new THREE.Group();
  group.name = 'reclamezuilen';
  const surfaces = createSurfaceRegistry();
  const material = ads.materials.portrait;

  const frame = new THREE.InstancedMesh(zuilFrameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }), Math.max(sites.length, 1));
  frame.count = sites.length;
  frame.name = 'reclamezuil-frame';
  frame.castShadow = true;
  frame.frustumCulled = false; // stadsbreed; cellCull sorteert de instances per cel
  frame.userData.lifted = true; // staat al op surfaceY: liftStatic mag niet nogmaals optillen

  const geos = [], quads = [], collisionPolygons = [], matrices = [];
  const M = new THREE.Matrix4(), R = new THREE.Matrix4();
  let vtx = 0;
  sites.forEach((s, n) => {
    const y = groundAt(s.x, s.z);
    M.makeTranslation(s.x, y, s.z).multiply(R.makeRotationY(s.rot ?? 0));
    frame.setMatrixAt(n, M);
    matrices.push(M.clone());
    collisionPolygons.push(zuilRing(s));
    for (const q of zuilPosterQuads()) {
      q.geo.applyMatrix4(M);
      const p = q.geo.attributes.position, nn = q.geo.attributes.normal;
      const c = [0, 0, 0];
      for (let k = 0; k < 4; k++) { c[0] += p.getX(k) / 4; c[1] += p.getY(k) / 4; c[2] += p.getZ(k) / 4; }
      const normal = [nn.getX(0), nn.getY(0), nn.getZ(0)].map((v) => Math.round(v * 1000) / 1000);
      surfaces.register({ ...zuilSurfaceDesc(n, q.face, c.map((v) => Math.round(v * 100) / 100)), normal });
      quads.push({ n, face: q.face, start: vtx, surfaceId: zuilSurfaceId(n, q.face) });
      vtx += p.count;
      geos.push(q.geo);
    }
  });
  frame.instanceMatrix.needsUpdate = true;
  group.add(frame);
  const framesH = ads.addFrames({ name: 'zuil', geometry: frame.geometry, matrices, rough: 0.5, metal: 0.5 }); // → `reclame-frames`

  const posters = new THREE.Mesh(geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry(), material);
  posters.name = 'reclamezuil-posters';
  posters.frustumCulled = false;
  posters.geometry.userData.lifted = true; // per-vertexoffsets (quads.start): terrain.js mag niet onderverdelen of optillen
  let source = null;
  if (geos.length) {
    group.add(posters);
    source = ads.addSource({
      name: 'zuil', format: ZUIL_FORMAT, style: 'poster', geo: posters.geometry, surfaces,
      quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId })),
      draw: (g, r, a) => drawPlaceholder(g, r, a.placeholder),
      registry: (json) => zuilRegistry(json), // aangevuld met placeholders tot ≥ 4 ontwerpen
      scale: { image: 1, placeholder: 0.75 }, fit: surfaces.fitFor(ZUIL_FORMAT), lit: 1, rough: 0.32,
      pick(reg, { date, filter, areas }) { // verdeler over alle zuilen (lib/adMix.js), alleen uit assets in de atlas
        const picks = assignZuilPosters(reg, sites, { date, filter, areas });
        return quads.map((q) => picks[q.n]?.[q.face] ?? null);
      },
    });
  }

  // omrijden: de zuil zakt scheef (zwaar, 400 kg), de posters scheuren eraf; reset zet ze terug
  const fall = sites.length ? createInstanceFall({
    parts: sites.map((_, n) => [[framesH, n], [frame, n]]), polys: collisionPolygons, mass: MASS.zuil, maxAngle: 0.3,
    onFall: (n, down) => quads.forEach((q, i) => { if (q.n === n) source?.setQuadVisible(i, !down); }),
  }) : null;

  return { group, material, surfaces, collisionPolygons, sites, fall };
}
