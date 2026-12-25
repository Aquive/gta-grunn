import * as THREE from 'three';
import { decodeContext } from './lib/contextBin.js';
import { buildingTriangles, flatTriangles, quayTriangles, mutedColor } from './lib/contextGeom.js';
import { ROAD_COLORS, GROUND_COLOR, WATER_COLOR, GREEN_COLOR, QUAY_COLOR } from './materials.js';
import { WATER, DECK, BRIDGE_SLAB, layerMaterial } from './layers.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { BRIDGE_KINDS } from './lib/contextBin.js';
import { ringMask } from './lib/playArea.js';
import { tileOf, tileBit } from './lib/cityTiles.js';
import { patchContextGrass } from './grass.js';
import { ruralFromBuildings } from './lib/groundMask.js';
import { greenKindIndex } from './lib/countryside.js';
import { LOD_GLSL } from './lib/lodFade.js';
import { batchByCell, cellen2Enabled } from './cellCull.js';
import { hasMultiDraw } from './instancedBatch.js';

/**
 * Contextring buiten de speelwereld (public/context.bin): echte 3D BAG-panden als eenvoudige blokken met
 * plat/zadeldak in de kleuren van facadePalette.js (per pand-id, bij het bouwen bepaald); OSM-wegen/groen als
 * vlakken; OSM-water verdiept op grachtniveau met kademuren, zodat het bij de rand naadloos op de grachten van
 * de speelwereld aansluit. Geen botsing, geen schaduw.
 * Draw calls (4): vlakken, dieptesnede boven het water, brugdekken, panden + water + kades in één mesh.
 */
const FLAT_COLORS = {
  ground: GROUND_COLOR, green: GREEN_COLOR, water: WATER_COLOR, paved: '#77746f', plaza: '#a59d92', rail: '#6b625a',
  cycleway: ROAD_COLORS.cycleway, pedestrian: ROAD_COLORS.pedestrian, road: ROAD_COLORS.road,
};
const FLAT_Y = 0.03; // alle vlakken op één hoogte; volgorde in de buffer bepaalt wat bovenop ligt (depthWrite uit)
const CUT_Y = 0.06; // dieptesnede boven het ringwater: grond/vlakken (0,03) vallen daar weg, zoals in world.js
const WATER_Y = WATER - 0.03; // standaard (zonder peilveld): net onder het hoofdwater (−2,0)
const WATER_DIP = 0.03; // ringwater 3 cm onder het peilveld: waar beide liggen wint de hoofdwereld
const HAZE = 0.15; // gevel/dak 15 % naar mistgrijs: zelfde palet als de binnenstad, iets terug als achtergrond

/**
 * Masker van het speelgebied (city.playArea) als R8-textuur op 2 m: 0 buiten, 255 in de kern (altijd de echte
 * wereld), 1 + tileBit in uitbreidingstegel w<k>/s<k>/h<k>. Daar valt de context (LOD-blokken en OSM-vlakken) alleen weg zolang
 * die tegel in detail getekend wordt (uActiveBits, bit k; gezet door de tegel-culler via setActiveTiles).
 */
export function playMask(city, res = 2) {
  if (!city?.playArea || !city.core) return null;
  const b = city.bounds;
  const w = Math.ceil((b.maxX - b.minX) / res), h = Math.ceil((b.maxZ - b.minZ) / res);
  const data = ringMask(city.playArea, b, w, h, (x, z) => { const t = tileOf(x, city.core, z); return t ? 1 + tileBit(t) : 255; });
  const tex = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return { tex, box: new THREE.Vector4(b.minX, b.minZ, b.maxX, b.maxZ), bits: { value: 0 } };
}

/** Fragmenten binnen de speelwereld (daar ligt de echte wereld) of buiten de ring weggooien. */
function clipMaterial(mat, bounds, ring, key, mask = null) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uInner = { value: new THREE.Vector4(bounds.minX, bounds.minZ, bounds.maxX, bounds.maxZ) };
    if (mask) { sh.uniforms.uMask = { value: mask.tex }; sh.uniforms.uMaskBox = { value: mask.box }; sh.uniforms.uActiveBits = mask.bits; }
    sh.uniforms.uOuter = { value: new THREE.Vector4(ring.minX, ring.minZ, ring.maxX, ring.maxZ) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCtxXZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCtxXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vCtxXZ; uniform vec4 uInner;${mask ? LOD_GLSL : ''} uniform vec4 uOuter;${mask ? '\nuniform sampler2D uMask; uniform vec4 uMaskBox; uniform float uActiveBits;' : ''}`)
      .replace('void main() {', `void main() {
  ${mask ? `vec2 mUV = (vCtxXZ - uMaskBox.xy) / (uMaskBox.zw - uMaskBox.xy);
  if (all(greaterThanEqual(mUV, vec2(0.0))) && all(lessThan(mUV, vec2(1.0)))) {
    float mv = floor(texture2D(uMask, mUV).r * 255.0 + 0.5);
    if (mv > 254.5) discard;
    if (mv > 0.5 && mod(floor(uActiveBits / exp2(mv - 1.0)), 2.0) > 0.5 && length(vCtxXZ - cameraPosition.xz) < lodThreshold()) discard;
  }` : 'if (all(greaterThan(vCtxXZ, uInner.xy)) && all(lessThan(vCtxXZ, uInner.zw))) discard;'}
  if (any(lessThan(vCtxXZ, uOuter.xy)) || any(greaterThan(vCtxXZ, uOuter.zw))) discard;`);
  };
  mat.customProgramCacheKey = () => `context-clip-${key}${mask ? '-mask' : ''}`;
  return mat;
}


/**
 * Eenvoudige oppervlaktetextuur voor de contextring (geen extra draw calls, geen textuur): wereld-xz-ruis, wegfadend met
 * fwidth. `flats`: vlakken zonder gras (weg, pad, plein: vGrassKind < 0) krijgen asfalt-/klinkerkorrel en zachte vlekken;
 * `deck`: bovenkant van het brugdek idem, de zijkant (|normaal.y| < 0.5) wordt betonpanelen met naden en vlekken.
 * Draait vóór de gras-override van patchContextGrass (die raakt alleen groen/grond aan).
 */
function contextDetail(mat, mode) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, renderer) => {
    prev.call(mat, sh, renderer);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCtxN;\nvarying float vCtxY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCtxN = normalize( mat3( modelMatrix ) * objectNormal ); vCtxY = ( modelMatrix * vec4( transformed, 1.0 ) ).y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vCtxN; varying float vCtxY;
float ctxH( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float ctxV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( ctxH( i ), ctxH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( ctxH( i + vec2( 0.0, 1.0 ) ), ctxH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float ctxTop( vec2 w ) { // vlekken op 2 schalen + korrel (10 cm), korrel vervaagt op afstand
  float m = ( ctxV( w / 2.7 ) - 0.5 ) * 0.22 + ( ctxV( w / 9.3 + 4.0 ) - 0.5 ) * 0.20;
  float fw = length( fwidth( w ) );
  float g = ( ctxH( floor( w / 0.1 ) ) - 0.5 ) * 0.16 * clamp( 1.0 - fw * 6.0, 0.0, 1.0 );
  return 1.0 + m + g;
}
float ctxSide( vec2 w, float y, vec3 n ) { // betonpanelen 2,4 × 0,6 m: naad, paneeltint, verticale waterstrepen
  float a = dot( w, vec2( -n.z, n.x ) );
  vec2 q = vec2( a / 2.4, y / 0.6 ), c = floor( q ), f = fract( q );
  float fw = max( fwidth( q.x ), fwidth( q.y ) );
  float seam = 1.0 - smoothstep( 0.0, 0.03 + fw, min( min( f.x, 1.0 - f.x ) * 4.0, min( f.y, 1.0 - f.y ) ) );
  float streak = ctxV( vec2( a * 3.0, y * 0.15 ) );
  return 1.0 + ( ctxH( c ) - 0.5 ) * 0.18 + ( streak - 0.5 ) * 0.22 - 0.30 * seam * clamp( 1.0 - fw * 0.5, 0.0, 1.0 );
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  ${mode === 'flats' ? 'if ( vGrassKind < -0.5 ) diffuseColor.rgb *= ctxTop( vCtxXZ );'
        : 'diffuseColor.rgb *= abs( vCtxN.y ) > 0.5 ? ctxTop( vCtxXZ ) : ctxSide( vCtxXZ, vCtxY, vCtxN );'}`);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}-detail-${mode}`;
  return mat;
}

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }; // three werkt lineair; Color(hex) converteert
const srgb = (rgb) => { const c = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };

function meshFrom(pos, col, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); // niet-geïndexeerd: vlaknormalen
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = false; m.receiveShadow = false;
  return m;
}

const CONTEXT_CELLED = ['context-gebouwen', 'context-vlakken']; // meshes die loadContext per cel opdeelt

const yieldTask = () => new Promise((ok) => setTimeout(ok, 0));

/**
 * Bouw de groep uit gedecodeerde data. Async in taken van `batch` panden (≈ 20–40 ms per taak) zodat de
 * hoofdthread niet ~150 ms blokkeert; zonder `yieldTask` (tests) gewoon achter elkaar.
 */
export async function buildContext(data, bounds, { batch = 1500, pause = yieldTask, mask = null, level = null } = {}) {
  const group = new THREE.Group();
  group.name = 'context';
  const r = data.ring;
  // vlakken: grond + OSM behalve water, één mesh
  const fp = [], fc = [], fk = [];
  const add = (pos, col, tris, rgb) => { for (let i = 0; i < tris.length; i += 3) { pos.push(tris[i], tris[i + 1], tris[i + 2]); col.push(...rgb); } };
  // grassoort per vertex voor de grasshader (grass.js): 9 = grond (gras buiten de bebouwing), 0..5 groen, −1 rest
  const addK = (tris, rgb, k) => { add(fp, fc, tris, rgb); for (let i = 0; i < tris.length; i += 3) fk.push(k); };
  addK(flatTriangles({ width: 0, points: [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]] }, FLAT_Y), lin(FLAT_COLORS.ground), 9);
  const colorOf = Object.fromEntries(Object.entries(FLAT_COLORS).map(([k, v]) => [k, lin(v)]));
  const water = data.flats.filter((f) => f.kind === 'water');
  const bridges = data.flats.filter((f) => BRIDGE_KINDS.includes(f.kind));
  for (const f of data.flats) if (f.kind !== 'water' && !BRIDGE_KINDS.includes(f.kind)) addK(flatTriangles(f, FLAT_Y), colorOf[f.kind], f.kind === 'green' ? greenKindIndex(f.sub) : -1); // al gesorteerd op FLAT_KINDS
  const rural = ruralFromBuildings(data.buildings.map((b) => b.footprint), r);
  const flats = meshFrom(fp, fc, contextDetail(patchContextGrass(clipMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false }), bounds, r, 'vlak', mask), rural), 'flats'));
  flats.geometry.setAttribute('aGrassKind', new THREE.Float32BufferAttribute(fk, 1));
  flats.renderOrder = -0.5; // na de hoofdgrond (−1) en de snedes (−3), vóór de rest; schrijft geen diepte
  flats.name = 'context-vlakken';
  flats.frustumCulled = false;
  group.add(flats);

  // dieptesnede boven het ringwater (renderOrder −3 zoals world.js): grond en vlakken vallen daar weg
  const cp = [];
  for (const f of water) cp.push(...flatTriangles(f, CUT_Y));
  if (cp.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    const cut = new THREE.Mesh(g, clipMaterial(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true }), bounds, r, 'snede', mask));
    cut.renderOrder = -3; cut.name = 'context-water-snede';
    group.add(cut);
  }

  // brugdekken (OSM bridge=* of layer ≥ 1): op DECK (rijbaan/spoor) of BRIDGE_SLAB (paden), met 0,6 m dikke zijkant;
  // na de snede getekend en dichter bij de camera dan de snede, dus niet weggesneden
  if (bridges.length) {
    const bp = [], bc = [];
    const slab = srgb(mutedColor('#8f8a82', 128, undefined, HAZE));
    for (const f of bridges) {
      const top = f.kind === 'bridge-path' ? BRIDGE_SLAB : DECK;
      const rgb = colorOf[{ 'bridge-road': 'road', 'bridge-path': 'pedestrian', 'bridge-rail': 'rail' }[f.kind]];
      add(bp, bc, flatTriangles(f, top), rgb);
      add(bp, bc, quayTriangles(f, top, top - 0.6), slab); // omgekeerde hoogtes: zijkanten naar buiten gewonden
    }
    const deck = meshFrom(bp, bc, contextDetail(clipMaterial(layerMaterial(new THREE.MeshLambertMaterial({ vertexColors: true }), 'PED'), bounds, r, 'brug', mask), 'deck'));
    deck.renderOrder = -0.4; deck.name = 'context-bruggen';
    group.add(deck);
  }

  // panden + verdiept water + kades: één mesh, getekend vóór de snede (renderOrder −5 zoals RO_SUNKEN)
  const pos = [], col = [];
  const waterRgb = lin(WATER_COLOR), quayRgb = srgb(mutedColor(QUAY_COLOR, 128, undefined, HAZE));
  // waterpeil: hetzelfde veld als de speelwereld (lib/waterLevel.js uit city.quayDrop), anders vast WATER_Y;
  // per hoekpunt, zodat het ringwater aan de rand op dezelfde hoogte ligt als de grachten erbinnen
  const sink = (tris) => {
    if (level) for (let i = 0; i < tris.length; i += 3) if (tris[i + 1] === WATER_Y) tris[i + 1] = level(tris[i], tris[i + 2]) - WATER_DIP;
    return tris;
  };
  for (const f of water) {
    add(pos, col, sink(flatTriangles(f, WATER_Y)), waterRgb);
    add(pos, col, sink(quayTriangles(f, WATER_Y, 0)), quayRgb);
  }
  const colors = new Map();
  const colour = (hex) => { let c = colors.get(hex); if (!c) colors.set(hex, c = srgb(mutedColor(hex, 128, undefined, HAZE))); return c; };
  let triangles = 0;
  for (let i0 = 0; i0 < data.buildings.length; i0 += batch) {
    if (i0) await pause();
    for (const b of data.buildings.slice(i0, i0 + batch)) {
      const { walls, roof } = buildingTriangles(b);
      const wc = colour(b.wall), rs = colour(b.roofPitched), rf = colour(b.roofFlat);
      for (let i = 0; i < walls.length; i += 3) {
        pos.push(walls[i], walls[i + 1], walls[i + 2]);
        const k = walls[i + 1] < 0.01 ? 0.82 : 1; // voet iets donkerder
        col.push(wc[0] * k, wc[1] * k, wc[2] * k);
      }
      for (let i = 0; i < roof.length; i += 9) {
        const sloped = roof[i + 1] !== roof[i + 4] || roof[i + 1] !== roof[i + 7];
        const rc = sloped ? rs : rf;
        for (let j = 0; j < 9; j += 3) { pos.push(roof[i + j], roof[i + j + 1], roof[i + j + 2]); col.push(...rc); }
      }
      triangles += (walls.length + roof.length) / 9;
    }
  }
  await pause();
  const m = meshFrom(pos, col, clipMaterial(new THREE.MeshLambertMaterial({ vertexColors: true }), bounds, r, 'pand', mask));
  m.renderOrder = -5;
  m.name = 'context-gebouwen';
  group.add(m);
  /** Tegels die de hoofdwereld in detail tekent: daar vallen de LOD-blokken weg. */
  group.userData.setActiveTiles = (ids) => { if (mask) mask.bits.value = [...ids].reduce((a, id) => a + 2 ** tileBit(id), 0); };
  group.userData.stats = { buildings: data.buildings.length, flats: data.flats.length, water: water.length, bridges: bridges.length, triangles };
  return group;
}

/**
 * Laad context.bin na de start (niet-blokkerend, in batches). Fout = alleen een waarschuwing; de game draait door.
 * `after` (optioneel, promise): pas daarna bouwen. main.js geeft "laadscherm klaar" mee: het ophalen loopt parallel,
 * het bouwen (~0,2 s in batches) valt dan niet meer in de laadtijd maar achter het (bijna dekkende) titelscherm.
 */
export function loadContext(scene, city, url = './context.bin', { after = null } = {}) {
  let t0 = 0;
  return fetch(url)
    .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.arrayBuffer(); })
    .then(async (buf) => {
      if (after) await after;
      await yieldTask();
      t0 = performance.now();
      return buildContext(decodeContext(buf), city.core ?? city.bounds, { mask: playMask(city), level: createWaterLevel(city.quayDrop) });
    })
    .then((group) => {
      scene.add(group);
      // stadsbrede mesh(es) per cel (cellCull.js): buiten beeld valt weg, zelfde draw call (multi_draw)
      if (cellen2Enabled() && hasMultiDraw()) group.userData.stats.cells = CONTEXT_CELLED.map((n) => (batchByCell(group.getObjectByName(n) ?? {}))?.userData.cells ?? 0);
      group.userData.stats.ms = Math.round(performance.now() - t0);
      console.info('contextring', group.userData.stats);
      return group;
    })
    .catch((e) => { console.warn(`contextring niet geladen (${e.message}); draai: npm run build:context`); return null; });
}
