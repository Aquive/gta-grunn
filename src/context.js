import * as THREE from 'three';
import { decodeContext } from './lib/contextBin.js';
import { buildingTriangles, flatTriangles, sideOf, mutedColor } from './lib/contextGeom.js';
import { ERA_COLORS, eraIndex, ROOF_COLORS, ROAD_COLORS, GROUND_COLOR, WATER_COLOR, GREEN_COLOR } from './materials.js';

/**
 * Contextring buiten de speelwereld (public/context.bin): echte 3D BAG-panden als eenvoudige blokken met
 * plat/zadeldak, gedempte bouwperiodekleur; OSM-wegen/water/groen als vlakken. Geen botsing, geen schaduw.
 * Draw calls: 1 voor alle vlakken + 1 per zichtbare helft (noord+west, zuid+oost) voor de gebouwen.
 */
const FLAT_COLORS = {
  ground: GROUND_COLOR, green: GREEN_COLOR, water: WATER_COLOR, paved: '#77746f', plaza: '#a59d92', rail: '#6b625a',
  cycleway: ROAD_COLORS.cycleway, pedestrian: ROAD_COLORS.pedestrian, road: ROAD_COLORS.road,
};
const FLAT_Y = 0.02; // alle vlakken op één hoogte; volgorde in de buffer bepaalt wat bovenop ligt (depthWrite uit)
const ROOF_SLANT = ROOF_COLORS[0], ROOF_FLAT = ROOF_COLORS[1];

/** Fragmenten binnen de speelwereld (daar ligt de echte wereld) of buiten de ring weggooien. */
function clipMaterial(mat, bounds, ring) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uInner = { value: new THREE.Vector4(bounds.minX, bounds.minZ, bounds.maxX, bounds.maxZ) };
    sh.uniforms.uOuter = { value: new THREE.Vector4(ring.minX, ring.minZ, ring.maxX, ring.maxZ) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCtxXZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCtxXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCtxXZ; uniform vec4 uInner; uniform vec4 uOuter;')
      .replace('void main() {', `void main() {
  if (all(greaterThan(vCtxXZ, uInner.xy)) && all(lessThan(vCtxXZ, uInner.zw))) discard;
  if (any(lessThan(vCtxXZ, uOuter.xy)) || any(greaterThan(vCtxXZ, uOuter.zw))) discard;`);
  };
  mat.customProgramCacheKey = () => 'context-clip';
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

/** Bouw de groep uit gedecodeerde data (synchroon). */
export function buildContext(data, bounds) {
  const group = new THREE.Group();
  group.name = 'context';
  // vlakken: grond + OSM, één mesh
  const fp = [], fc = [];
  const add = (tris, rgb) => { for (let i = 0; i < tris.length; i += 3) { fp.push(tris[i], tris[i + 1], tris[i + 2]); fc.push(...rgb); } };
  const r = data.ring;
  add(flatTriangles({ width: 0, points: [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]] }, FLAT_Y), lin(FLAT_COLORS.ground));
  const colorOf = Object.fromEntries(Object.entries(FLAT_COLORS).map(([k, v]) => [k, lin(v)]));
  for (const f of data.flats) add(flatTriangles(f, FLAT_Y), colorOf[f.kind]); // al gesorteerd op FLAT_KINDS
  const flatMat = clipMaterial(new THREE.MeshLambertMaterial({
    vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  }), bounds, r);
  const flats = meshFrom(fp, fc, flatMat);
  flats.renderOrder = -0.5; // na de hoofdgrond (−1), vóór de rest; schrijft geen diepte
  flats.name = 'context-vlakken';
  flats.frustumCulled = false;
  group.add(flats);

  // gebouwen per zijde
  // twee chunks (noord+west, zuid+oost): frustum culling per helft, max. 2 draw calls voor alle contextpanden
  const halves = { nw: [[], []], zo: [[], []] };
  const sides = { n: halves.nw, w: halves.nw, s: halves.zo, e: halves.zo };
  const roofSlant = {}, roofFlat = {}, wallCol = {};
  let triangles = 0;
  for (const b of data.buildings) {
    const c = b.footprint.reduce((s, p) => [s[0] + p[0] / b.footprint.length, s[1] + p[1] / b.footprint.length], [0, 0]);
    const [pos, col] = sides[sideOf(c, bounds)];
    const { walls, roof } = buildingTriangles(b);
    const key = `${eraIndex(b.bouwjaar ?? NaN)}:${b.tint}`;
    const wc = wallCol[key] ??= srgb(mutedColor(ERA_COLORS[eraIndex(b.bouwjaar ?? NaN)], b.tint));
    const rs = roofSlant[b.tint] ??= srgb(mutedColor(ROOF_SLANT, b.tint));
    const rf = roofFlat[b.tint] ??= srgb(mutedColor(ROOF_FLAT, b.tint, undefined, 0.3));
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
  const bMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const [k, [pos, col]] of Object.entries(halves)) {
    if (!pos.length) continue;
    const m = meshFrom(pos, col, bMat);
    m.name = `context-gebouwen-${k}`;
    group.add(m);
  }
  group.userData.stats = { buildings: data.buildings.length, flats: data.flats.length, triangles };
  return group;
}

/** Laad context.bin na de start (niet-blokkerend). Fout = alleen een waarschuwing; de game draait door. */
export function loadContext(scene, city, url = './context.bin') {
  return fetch(url)
    .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.arrayBuffer(); })
    .then((buf) => new Promise((ok) => setTimeout(() => ok(buf), 0)))
    .then((buf) => {
      const t0 = performance.now();
      const group = buildContext(decodeContext(buf), city.bounds);
      scene.add(group);
      group.userData.stats.ms = Math.round(performance.now() - t0);
      console.info('contextring', group.userData.stats);
      return group;
    })
    .catch((e) => { console.warn(`contextring niet geladen (${e.message}); draai: npm run build:context`); return null; });
}
