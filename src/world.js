import { skylightQuads } from './lib/farms.js';
import { restoreBakedStijl } from './straatref.js';
import { PARK_POLY } from './lib/plantsoen.js';
import { centroid as polyCentroid, pointInPolygon as pip } from './lib/polygon.js';
import { patchTileGroup } from './lib/lodFade.js';
import { GROUND, WATER, GREEN, PLAZA, CYCLE, PED, ROAD, RO_SUNKEN, SURFACE_PRIORITY, GREEN_VARIANT, layerMaterial } from './layers.js';
import { pullTowardCamera, hideBackEdges } from './depth.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flatPolygon, extrudeRing, roofForRing } from './geometry.js';
import {
  getBuildingMaterials, buildingMaterialIndex, ROAD_COLORS, GROUND_COLOR, WATER_COLOR, GREEN_COLOR, cobbleTexture, pavingTextures, waterNormalTexture, WATER_UV_METERS,
  getRoofMaterials, getRoofTileMaterial, roofBucket, ROOF_BUCKET_COLORS, wallTint, roofTint, prepareFacades, prepareFarms, farmLookOf, tintRatio,
} from './materials.js';
import { getFacadeMaterials, addFacadeAttributes, styleIndexOf, createFootprintIndex } from './facadegen.js';
import { STYLES as FACADE_STYLES, decodeFc } from './lib/facadeClass.js';
import { createStreetIndex } from './lib/streetWall.js';
import { selectGroteMarktBuildings, styleFor, groteMarktPlaza, frontEdge } from './facades-grotemarkt.js';
import { STYLES, bandOffset, groteMarktMaterial, edgeBox, buildingSeed } from './skins/grotemarkt.js';
import { stadhuisBordesPolygon } from './landmarks-grotemarkt.js';
import { museumSolids } from './landmarks-south.js';
import { addPlinthColors } from './roofs.js';
import { roofReliefNormals } from './lib/roofRelief.js';
import { DAKEN, DAKHOEK } from './lib/metselwerk.js';
import { SLIJT } from './lib/slijt.js';
import { pointInPolygon, bboxOf, distToSegment, signedArea2, median } from './lib/polygon.js';
import { overlapsWater } from './lib/quays.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { waterMode } from './lib/waterReflection.js';
import { patchWaterMaterial, buildShoreTexture } from './waterMaterial.js';
import { liftTriangles } from './lib/liftGeometry.js';
import { applyBuildingFixes } from './lib/buildingOverlap.js';
import { BUILDING_FIXES } from './lib/buildingOverlapFixes.js';
import { createGroundMask, createGroundMaterial, createGrassMaterial, setGrassKind } from './grass.js';
import { PAVE_ID, cumulativeLengths, segmentUv, rotatedUv } from './lib/paving.js';
import { buildGround } from './ground.js';
import { getLiftField } from './lib/surface.js';
import { asphaltStripMaterial } from './groundPaving.js';
import { FastEdgesGeometry } from './lib/fastEdges.js';
import { fillStripItems, SURFACE_MATERIALS } from './lib/groundSurface.js';
const inParkGreen = (poly) => poly?.length > 2 && pip(polyCentroid(poly), PARK_POLY);

/** public/buildings.bin → Int16Array (v5: xyz per vertex in 4 cm-eenheden rond de gebouwoorsprong, 9 per driehoek); main.js decodeert naar meters. */
export async function loadBuildings(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new Int16Array(await res.arrayBuffer());
}

/**
 * Plak [start, count]-slices uit `positions` aaneen tot één non-indexed BufferGeometry in meters.
 * `positions` = gedecodeerde gebouwposities in meters (bag.decodeBuildings); `scale` alleen voor een andere bron.
 */
function sliceGeometry(positions, ranges, scale = 1) {
  let total = 0;
  for (const [, count] of ranges) total += count;
  if (!total) return null;
  const arr = new Float32Array(total);
  let off = 0;
  for (const [start, count] of ranges) {
    for (let i = 0; i < count; i++) arr[off + i] = positions[start + i] * scale;
    off += count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  geo.computeVertexNormals(); // non-indexed: vlakke normaal per driehoek
  return geo;
}

/** Mansardedak (taak 45): dakvlakken steiler dan 55° krijgen leikleur. */
const MANSARD_SLATE = '#4a4f57', MANSARD_COS = Math.cos((55 * Math.PI) / 180);

/**
 * Dakdriehoeken van `entries` ({range, bld}) in 3 buckets (roofBucket: pannen-foto / schuin effen / plat), met
 * per driehoek de vertex-kleur van het pand (roofTint) en voor de pannen-bucket een metrische uv in het dakvlak
 * (u langs de goot, v de helling op; de textuur herhaalt per 2 m).
 */
function roofGeometries(positions, entries) {
  const all = sliceGeometry(positions, entries.map((e) => e.range));
  if (!all) return [];
  const pos = all.attributes.position.array, nrm = all.attributes.normal.array;
  const buckets = ROOF_BUCKET_COLORS.map(() => ({ arr: new Float32Array(pos.length), col: new Float32Array(pos.length), uv: [], eave: SLIJT ? new Float32Array(pos.length / 3) : null, n: 0 }));
  let t = 0;
  const slate = tintRatio(MANSARD_SLATE, ROOF_BUCKET_COLORS[1]);
  for (const { range: [, count], bld } of entries) {
    const tints = ROOF_BUCKET_COLORS.map((_, i) => roofTint(bld, i));
    const farm = farmLookOf(bld);
    const mansard = !farm && decodeFc(bld.fc)?.roof_type === 'mansardedak'; // dakmodule: steile mansardevlakken in leien
    let y0 = Infinity; // ?slijt=1: laagste dakpunt van het pand ≈ goot (mos/vuil aan de onderrand)
    if (SLIJT) for (let k = t + 1; k < t + count; k += 3) if (pos[k] < y0) y0 = pos[k];
    for (const end = t + count; t < end; t += 9) {
      const steep = mansard && nrm[t + 1] < MANSARD_COS;
      const i = steep ? 1 : farm?.thatch ? (roofBucket(nrm[t + 1]) === 2 ? 2 : 1) : roofBucket(nrm[t + 1], farm?.roofMaterial ?? bld.roofMaterial); // riet: effen, geen pannenfoto
      const b = buckets[i];
      b.arr.set(pos.subarray(t, t + 9), b.n);
      for (let k = 0; k < 9; k += 3) b.col.set(steep ? slate : tints[i], b.n + k);
      if (b.eave) for (let k = 0; k < 3; k++) b.eave[b.n / 3 + k] = pos[t + k * 3 + 1] - y0;
      if (i === 0) {
        const nx = nrm[t], ny = nrm[t + 1], nz = nrm[t + 2];
        let ex = -nz, ez = nx; // horizontaal in het vlak
        const el = Math.hypot(ex, ez) || 1; ex /= el; ez /= el;
        let dx = -nx * ny, dy = 1 - ny * ny, dz = -nz * ny; // helling op: up − n(n·up)
        const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
        for (let k = 0; k < 9; k += 3) {
          const x = pos[t + k], y = pos[t + k + 1], z = pos[t + k + 2];
          b.uv.push(x * ex + z * ez, x * dx + y * dy + z * dz);
        }
      }
      b.n += 9;
    }
  }
  return buckets.map((b, i) => {
    const geo = sliceGeometry(b.arr, [[0, b.n]], 1);
    if (!geo) return null;
    geo.setAttribute('color', new THREE.BufferAttribute(b.col.slice(0, b.n), 3));
    // dakreliëf-normalen (lib/roofRelief.js → roofNormals van leuven.site): bijna-gelijke facetten glad, nok scherp
    if (DAKEN) geo.setAttribute('normal', new THREE.BufferAttribute(roofReliefNormals(geo.attributes.position.array, { crease: DAKHOEK }), 3));
    if (i === 0) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
    if (b.eave && i < 2) geo.setAttribute('aEave', new THREE.BufferAttribute(b.eave.slice(0, b.n / 3), 1)); // pannen en schuin effen
    return geo;
  });
}

/** Per pand (entries in volgorde van de slices) de vertex-kleur van de muren (wallTint, gevelkleur uit facadePalette). */
function addTint(geo, entries) {
  const col = new Float32Array(geo.attributes.position.count * 3);
  let v = 0;
  for (const { range: [, count], bld } of entries) {
    const c = wallTint(bld);
    for (const end = v + count / 3; v < end; v++) col.set(c, v * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/**
 * Metrische muur-uv: u = afstand langs de horizontale richting van het vlak (vanaf de wereldoorsprong,
 * dus doorlopend over alle driehoeken van één gevel), v = hoogte. facadeTexture herhaalt per 6 × 3,2 m.
 */
function addWallUv(geo) {
  const pos = geo.attributes.position.array, nrm = geo.attributes.normal.array;
  const uv = new Float32Array((pos.length / 3) * 2);
  for (let t = 0; t < pos.length; t += 9) {
    let dx = nrm[t + 2], dz = -nrm[t]; // horizontaal, loodrecht op de normaal
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) { dx = 1; dz = 0; } else { dx /= len; dz /= len; }
    for (let k = 0; k < 9; k += 3) {
      const i = ((t + k) / 3) * 2;
      uv[i] = pos[t + k] * dx + pos[t + k + 2] * dz;
      uv[i + 1] = pos[t + k + 1];
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** mergeGeometries eist gelijke indexering en attributen: alles non-indexed; uv alleen behouden als de hele set uv heeft. */
function uniform(geo, keepUv = false) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!keepUv) g.deleteAttribute('uv');
  return g;
}

/** Strook met breedte langs polyline, als losse quads per segment. */
function stripGeometry(points, width, y) {
  const cap = (cx, cz) => {
    const c = new THREE.CircleGeometry(width / 2, 8);
    c.rotateX(-Math.PI / 2);
    c.translate(cx, y, cz);
    return uniform(c);
  };
  const geos = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const nx = (-dz / len) * width / 2, nz = (dx / len) * width / 2;
    const geo = new THREE.BufferGeometry();
    const v = new Float32Array([
      ax + nx, y, az + nz,  bx + nx, y, bz + nz,  bx - nx, y, bz - nz,
      ax + nx, y, az + nz,  bx - nx, y, bz - nz,  ax - nx, y, az - nz,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    geo.computeVertexNormals();
    geo.userData.seg = i; // segment-index: straat-uv per segmentframe (pavedGeometry)
    const c = cap(bx, bz); // rond knooppunt dicht
    c.userData.seg = i;
    geos.push(uniform(geo), c);
  }
  if (points.length > 1) {
    const c = cap(points[0][0], points[0][1]);
    c.userData.seg = 0;
    geos.push(c);
  }
  return geos;
}

/**
 * uv + aPave voor een bestratingsmerge (layers blijven per merge gescheiden; één materiaal kiest per vertex de textuur):
 *  - kinderkopjes (aPave 0): wereld-uv in meters (cobbleTexture herhaalt per 4 m);
 *  - winkelklinker (1): u langs de straatas (doorlopend over de polyline), v dwars vanaf de as;
 *  - visgraat (2): wereld-uv gedraaid naar de pleinas (pavingAngle), zodat plein en Grote Markt-stroken aansluiten.
 */
function pavedGeometry(geo, kind, { points = null, angle = 0 } = {}) {
  const pos = geo.attributes.position, n = pos.count, uv = new Float32Array(n * 2);
  const s0 = points && cumulativeLengths(points);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let u = x, v = z;
    if (kind === 'winkel' && points) {
      const k = Math.min(geo.userData.seg ?? 0, points.length - 2);
      [u, v] = segmentUv(x, z, points[k], points[k + 1], s0[k]);
    } else if (kind === 'visgraat') [u, v] = rotatedUv(x, z, angle);
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aPave', new THREE.BufferAttribute(new Float32Array(n).fill(PAVE_ID[kind] ?? 0), 1));
  return geo;
}

/**
 * Bestratingsmateriaal: Lambert met de kinderkopjes als `map`, plus de winkel- en visgraattextuur als extra samplers.
 * Per vertex kiest aPave welke; alle drie worden altijd gesampled (uniforme besturing: mipmaps/derivaten blijven
 * kloppen), zodat klinkers, visgraat en keitjes in dezelfde merge (dezelfde draw call) kunnen.
 */
function pavingMaterial(cobbleTex) {
  const { winkel, visgraat } = pavingTextures();
  const mat = new THREE.MeshLambertMaterial({ map: cobbleTex });
  const uniforms = {
    uPaveWinkel: { value: winkel }, uPaveVisgraat: { value: visgraat },
    uPaveWinkelSize: { value: new THREE.Vector2(...winkel.userData.meters) },
    uPaveVisSize: { value: new THREE.Vector2(...visgraat.userData.meters) },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPave;\nvarying float vPave;\nvarying vec2 vPaveUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPave = aPave; vPaveUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uPaveWinkel; uniform sampler2D uPaveVisgraat; uniform vec2 uPaveWinkelSize; uniform vec2 uPaveVisSize;
varying float vPave; varying vec2 vPaveUv;`)
      .replace('#include <map_fragment>', `
  vec4 paveCobble = texture2D( map, vMapUv );
  // winkel: v = 0 (straatas) op het midden van de textuur, waar de banden symmetrisch omheen liggen
  vec4 paveWinkel = texture2D( uPaveWinkel, vec2( vPaveUv.x / uPaveWinkelSize.x, 0.5 + vPaveUv.y / uPaveWinkelSize.y ) );
  vec4 paveVis = texture2D( uPaveVisgraat, vPaveUv / uPaveVisSize );
  diffuseColor *= vPave < 0.5 ? paveCobble : ( vPave < 1.5 ? paveWinkel : paveVis );`);
  };
  mat.customProgramCacheKey = () => 'bestrating-v1';
  return mat;
}

function merged(geos, material, name = '') {
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos, false), material);
  m.name = name;
  m.receiveShadow = true;
  return m;
}

// Laaghoogtes staan in layers.js; het water ligt verdiept (WATER < GROUND), de grond krijgt daar een gat.
const WATER_Y = WATER;
const COBBLE_SURFACES = new Set(['sett', 'cobblestone', 'paving_stones']);

/**
 * Gat in het grondvlak via de dieptebuffer (de renderer heeft geen stencil). Volgorde (renderOrder):
 *  -5  water en alles van canals.js (ligt in het gat onder GROUND),
 *  -4  grondkleurige vlakjes onder gebouwen die het water raken (daar géén gat),
 *  -3  het water op GROUND-hoogte als onzichtbare dieptevuller (alleen depth, geen kleur),
 *  -1  de grond (met polygonOffset iets naar achter) faalt waar de vuller diepte schreef.
 * Grond en vuller liggen in hetzelfde vlak, dus het gat is pixel-exact, ook bij overlappende
 * polygonen en waterlijnen. Alles wat je door het gat ziet ligt onder GROUND en is al getekend.
 */

const RO_PATCH = -4, RO_CUT = -3, RO_GROUND = -1;
function depthCutter(geos) {
  const m = merged(geos, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true }));
  if (m) { m.receiveShadow = false; m.renderOrder = RO_CUT; m.name = 'grond-uitsparing'; m.userData.noLift = true; }
  return m;
}

/** Alleen de positie (voor randlijnen uit geometrieën met verschillende attributen). */
const positionOnly = (g) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); return o; };

/**
 * Bron voor randlijnen: `geo` als geen enkel pand een gebakken model heeft (de gewone situatie), anders alleen de
 * wandbereiken van panden zónder model (`entries` = { range, bld }). null = niets over.
 */
function edgeSourceGeometry(positions, entries, geo) {
  if (!entries.some((e) => e.bld?.pand3d)) return geo;
  return sliceGeometry(positions, entries.filter((e) => !e.bld?.pand3d).map((e) => e.range));
}

// randlijnmateriaal per kleur/dekking gedeeld; hoeklijnen van binnenuit verborgen (depth.js hideBackEdges)
const edgeMats = new Map();
function edgeMaterial(color, opacity) {
  const k = `${color}|${opacity}`;
  if (!edgeMats.has(k)) edgeMats.set(k, hideBackEdges(pullTowardCamera(new THREE.LineBasicMaterial({ color, transparent: true, opacity }))));
  return edgeMats.get(k);
}

function edgeLines(geometry, color = '#2b1d16', opacity = 0.55) {
  const l = new THREE.LineSegments(
    new FastEdgesGeometry(geometry, 40, { faceNormals: true }),
    edgeMaterial(color, opacity),
  );
  l.name = 'gevel-randen';
  return l;
}

/** Muurvertices [x, y, z] (meters) van één BAG-pand. */
function wallVertices(positions, bld, scale = 1) {
  const out = [];
  for (let i = bld.wallStart; i < bld.wallStart + bld.wallCount; i += 3) {
    out.push([positions[i] * scale, positions[i + 1] * scale, positions[i + 2] * scale]);
  }
  return out;
}
/** Hoogste muurvertex binnen `r` m (horizontaal) van punt p; -Infinity als er geen is. */
function cornerTop(verts, [px, pz], r = 0.5) {
  let top = -Infinity;
  for (const [x, y, z] of verts) if (Math.hypot(x - px, z - pz) < r && y > top) top = y;
  return top;
}

/**
 * Extra geometrie rond de Grote Markt, in dezelfde atlas-merge als de muren:
 * - noordwand: betonnen daklijst 0,4 m op de muurtop (mediaan van de hoek-tops), alleen langs buitenzijden;
 * - goudkantoor: trapgevel van 5 treden op de voorgevel (zijde naar het plein), van goot tot nok.
 */
function groteMarktExtras(styled, positions, plaza, buildings) {
  const geos = [];
  const others = buildings.map((b) => ({ b, box: bboxOf(b.footprint) }));
  const insideOther = (self, [x, z]) => others.some(({ b, box }) => b !== self
    && x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ && pointInPolygon([x, z], b.footprint));
  for (const { bld, style } of styled) {
    if (bld.pand3d) continue; // gebakken model (docs/panden.md) heeft eigen topgevels/daklijsten
    const verts = wallVertices(positions, bld);
    if (!verts.length) continue;
    const fp = bld.footprint;
    if (style === 'noordwand') {
      const tops = fp.slice(0, -1).map((p) => cornerTop(verts, p)).filter(Number.isFinite);
      if (!tops.length) continue;
      const y = median(tops);
      const sgn = signedArea2(fp) >= 0 ? 1 : -1;
      for (let i = 0; i < fp.length - 1; i++) {
        const a = fp[i], b = fp[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 1) continue;
        const n = [((b[1] - a[1]) / len) * sgn, (-(b[0] - a[0]) / len) * sgn];
        const probe = [(a[0] + b[0]) / 2 + n[0], (a[1] + b[1]) / 2 + n[1]];
        if (insideOther(bld, probe)) continue; // gemene muur met een buurpand
        geos.push(edgeBox(a, b, n, { y0: y - 0.4, y1: y + 0.03, depth: 0.35, out: 0.1, extend: 0.15, style })); // 3 cm boven het platte dak: niet coplanair
      }
    } else if (style === 'goudkantoor') {
      const f = frontEdge(fp, plaza.polygons);
      if (!f) continue;
      let eave = Math.min(cornerTop(verts, f.a), cornerTop(verts, f.b));
      let ridge = -Infinity;
      for (const v of verts) if (distToSegment([v[0], v[2]], f.a, f.b) < 0.4 && v[1] > ridge) ridge = v[1];
      if (!Number.isFinite(eave) || !Number.isFinite(ridge)) continue;
      if (ridge - eave < 2) { eave = ridge; ridge += 4; } // geen puntgevel in BAG: treden bovenop de muur
      const ux = (f.b[0] - f.a[0]) / f.length, uz = (f.b[1] - f.a[1]) / f.length;
      const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2, h = (ridge - eave) / 5;
      for (let i = 0; i < 5; i++) {
        const half = (f.length * (1 - i / 5)) / 2;
        geos.push(edgeBox([mx - ux * half, mz - uz * half], [mx + ux * half, mz + uz * half], f.normal,
          { y0: eave + i * h, y1: eave + (i + 1) * h, depth: 0.6, out: 0.15, style }));
      }
    }
  }
  return geos;
}

/** Per vertex de seed van zijn pand: `ranges` [start, count] in floats (3 per vertex), `seeds` per range. */
export function seedArray(ranges, seeds) {
  let n = 0;
  for (const [, count] of ranges) n += count / 3;
  const out = new Float32Array(n);
  let o = 0;
  ranges.forEach(([, count], i) => { out.fill(seeds[i], o, o + count / 3); o += count / 3; });
  return out;
}

/** Laat terrain.js liftStatic deze mesh op een raster knippen i.p.v. 4-delen (lib/liftGeometry.js, optie grid). */
function gridOnLift(mesh) {
  if (mesh) mesh.userData.liftGrid = true;
  return mesh;
}

function addIf(group, mesh) {
  if (mesh) group.add(mesh);
}

const TILED = ['roads', 'buildings', 'water', 'green', 'plazas', 'ground'];
/**
 * Wereld = kern (binnenstad, items zonder `tile`, exact als voorheen) + per uitbreidingstegel (Hoendiep-corridor,
 * Hoogkerk; cityTiles.js) een eigen groep met dezelfde opbouw. Tegelgroepen staan standaard uit; de tegel-culler
 * (hoogkerk.js) zet ze aan als de camera in de buurt komt — daarbuiten tekent de contextring LOD-blokken.
 * userData.tiles: Map(tegel-id → THREE.Group).
 */
export function buildWorld(city, positions = new Float32Array(0)) {
  const pick = (pred) => Object.fromEntries(TILED.map((k) => [k, (city[k] ?? []).filter(pred)]));
  prepareFarms(city.buildings); // boerderijen/schuren in de tegels (lib/farms.js); vóór alle delen, buren tellen over de rand mee
  restoreBakedStijl(city.buildings); // ?stijl=1: gebakken panden houden hun eigen gevel (straatref.js)
  const groundMask = createGroundMask(city); // gras/verhard/padranden in wereldruimte (grass.js, lib/groundMask.js)
  // Coplanaire gebouwvlakken (z-fighting): dubbel BAG-pand niet tekenen, overlappende driehoeken 2 cm schuiven (lib/buildingOverlap.js); één keer, de schuif is niet idempotent
  const dupBuildings = applyBuildingFixes(city.buildings, positions, BUILDING_FIXES);
  const core = buildWorldPart({ ...city, ...pick((it) => !it.tile) }, positions, { ground: true, groundMask, dupBuildings });
  core.group.userData.groundMask = groundMask;
  const tiles = new Map();
  for (const t of city.tiles ?? []) {
    const part = buildWorldPart({ ...city, ...pick((it) => it.tile === t.id) }, positions, { ground: false, groundMask, dupBuildings });
    part.group.name = `tegel-${t.id}`;
    part.group.visible = false;
    core.group.add(part.group);
    core.collisionPolygons.push(...part.collisionPolygons);
    (core.group.userData.roadMaterials ??= []).push(...(part.group.userData.roadMaterials ?? []));
    patchTileGroup(part.group); // zachte LOD-overgang naar de contextring (lib/lodFade.js)
    tiles.set(t.id, part.group);
  }
  core.group.userData.tiles = tiles;
  return core;
}

function buildWorldPart(city, positions, { ground: withGround = true, groundMask = null, dupBuildings = new Set() } = {}) {
  const group = new THREE.Group();
  const b = city.bounds;

  if (withGround) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(b.maxX - b.minX + 400, b.maxZ - b.minZ + 400),
    layerMaterial(createGroundMaterial(GROUND_COLOR, groundMask), 'GROUND'), // iets naar achter: zie depthCutter; buiten de binnenstad gras
  );
  ground.renderOrder = RO_GROUND; // na de uitsparing
  ground.name = 'grondvlak';
  ground.userData.noLift = true; // opritten krijgen een eigen grondlap (terrain.js)
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((b.minX + b.maxX) / 2, GROUND, (b.minZ + b.maxZ) / 2);
  ground.receiveShadow = true;
  group.add(ground);
  }

  // BGT-grondlaag (src/ground.js): één bron per oppervlak. Waar de BGT ligt bepaalt zij vorm en materiaal van rijbaan,
  // stoep, fietspad, berm en plein (lib/groundSurface.js, applyGroundProfiles in main.js); de OSM-stroken en -pleinen
  // worden daar niet getekend (r.drawRuns, p.hidden). Overgebleven strookstukken (bruggen, doorgangen, opritten) krijgen
  // het materiaal van de aansluitende BGT (fillStripItems) en mogen mee de oprit op. Zonder ground.bin (?bgt=0) blijft
  // alles zoals voorheen (alle OSM-stroken met hun bestrating, paving.js). Polygonoffset per BGT-mesh: eigen
  // GREEN_VARIANT (layers.js), het OSM-groen op dezelfde hoogte wint.
  if (city.ground?.length) {
    const { meshes, materials } = buildGround(city.ground, { ramps: city.inrit?.ramps });
    for (const m of meshes) group.add(m);
    (group.userData.roadMaterials ??= []).push(...materials);
  }
  const fills = fillStripItems(city.roads, { replaced: city.groundCover?.replaced });
  if (fills.length) {
    const { meshes, materials } = buildGround(fills, { lift: true, name: 'osm-vul' });
    for (const m of meshes) group.add(m);
    for (const mat of materials) if (!(group.userData.roadMaterials ??= []).includes(mat)) group.userData.roadMaterials.push(mat);
  }
  // OSM-strook (of de stukken ervan) die nog getekend wordt: zonder BGT de hele weg, anders alleen de stukken zonder BGT-buur
  const legacyRuns = (r) => (r.drawRuns ? r.drawRuns.filter((_, k) => !r.runFill?.[k]) : [r.points]);

  // groen: procedureel gras per soort (aGrassKind: gazon, weiland, bos, sportveld, akker, struweel; grass.js)
  // gridOnLift: op opritten raster-knippen (terrain.js liftStatic); 4-deling maakt van de lange earcut-reepjes van grote
  // weides honderdduizenden stukjes
  // Noorderplantsoen met glooiend maaiveld: daar ligt het OSM-groen 6 cm onder de BGT (alleen zichtbaar in gaten van de
  // BGT); op dezelfde hoogte zou het op de helling z-fighten (andere onderverdeling bij het optillen, lib/plantsoen.js)
  const sunk = !!(city.parkTerrain && city.ground?.length);
  addIf(group, gridOnLift(merged(city.green.map((g) => setGrassKind(uniform(flatPolygon(g.polygon, sunk && inParkGreen(g.polygon) ? GREEN - 0.06 : GREEN)), g.kind)), layerMaterial(createGrassMaterial({ perVertex: true, mask: groundMask }), 'GREEN', GREEN_VARIANT.osm), 'osm-groen')));

  const waterMat = new THREE.MeshStandardMaterial({ color: WATER_COLOR, roughness: 0.15, metalness: 0.3, normalMap: waterNormalTexture(), normalScale: new THREE.Vector2(0.15, 0.15) });
  const waterGeos = [];
  for (const w of city.water) {
    if (w.polygon) waterGeos.push(uniform(flatPolygon(w.polygon, WATER_Y)));
    else waterGeos.push(...stripGeometry(w.line, w.width, WATER_Y));
  }
  // Groninger Museum: BGT-water laat een gat onder de footprint; het model staat in het water, dus daar ook water (onder land onzichtbaar)
  for (const bl of city.buildings) if (bl.landmark === 'museum') waterGeos.push(uniform(flatPolygon(bl.footprint, WATER_Y)));
  const waterMesh = merged(waterGeos, waterMat, 'water');
  const level = createWaterLevel(city.quayDrop); // waterpeil uit AHN (lib/waterLevel.js), anders overal WATER
  if (waterMesh && !level.constant) { // fijn verdelen (≤ 20 m) en elke vertex op het peil van zijn plek
    const res = liftTriangles(waterMesh.geometry.attributes.position.array, {}, (x, z) => level(x, z) - WATER_Y, () => true, 20, null, { grid: 20 }); // raster 20 m: het peil (25 m-rooster, glad) volgt het ruim
    waterMesh.geometry = new THREE.BufferGeometry();
    waterMesh.geometry.setAttribute('position', new THREE.BufferAttribute(res.pos, 3));
  }
  if (waterMesh) { // wereld-uv voor de normal-map, normalen recht omhoog
    const pos = waterMesh.geometry.attributes.position, n = pos.count;
    const uv = new Float32Array(n * 2), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { uv[i * 2] = pos.getX(i) / WATER_UV_METERS; uv[i * 2 + 1] = pos.getZ(i) / WATER_UV_METERS; nor[i * 3 + 1] = 1; }
    waterMesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    waterMesh.geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  }
  if (waterMesh) waterMesh.renderOrder = RO_SUNKEN;
  addIf(group, waterMesh);
  // nieuw grachtwater (src/waterMaterial.js: golven, oeverkaart, spiegelreflectie; ?water=0 = oud)
  if (waterMesh && waterMode(globalThis.location?.search ?? '') !== 'off') {
    patchWaterMaterial(waterMat);
    buildShoreTexture(city.water, city.buildings.filter((bl) => bl.landmark === 'museum').map((bl) => bl.footprint));
    group.userData.water = { material: waterMat, positions: waterMesh.geometry.attributes.position.array };
  }

  const cutGeos = [];
  for (const w of city.water) {
    if (w.polygon) cutGeos.push(uniform(flatPolygon(w.polygon, GROUND)));
    else cutGeos.push(...stripGeometry(w.line, w.width, GROUND));
  }
  addIf(group, depthCutter(cutGeos));
  const keep = city.buildings.filter((bl) => bl.landmark !== 'museum' && overlapsWater(bl.footprint, city.water)).map((bl) => uniform(flatPolygon(bl.footprint, GROUND)));
  const patch = merged(keep, new THREE.MeshLambertMaterial({ color: GROUND_COLOR }), 'grond-patch');
  if (patch) { patch.renderOrder = RO_PATCH; patch.userData.noLift = true; group.add(patch); }

  // Natte-weg-registratie (weather.registerWetMaterial) + polygonOffset per laag/variant (layers.js).
  const wetRoad = (mat, layerName, sub = SURFACE_PRIORITY.base) => {
    layerMaterial(mat, layerName, sub);
    (group.userData.roadMaterials ??= []).push(mat);
    return mat;
  };
  // Bestrating (src/lib/paving.js, applyPaving in main.js): kinderkopjes, winkelklinker en visgraat delen per laag
  // één merge en één materiaal (pavingMaterial kiest per vertex), dus geen extra draw calls.
  const cobbleTex = cobbleTexture();
  addIf(group, gridOnLift(merged(city.plazas.filter((p) => !p.hidden).map((p) => pavedGeometry(uniform(flatPolygon(p.polygon, PLAZA), true), p.paving ?? 'cobble', { angle: p.pavingAngle })),
    wetRoad(pavingMaterial(cobbleTex), 'PLAZA'), 'osm-pleinen')));

  // Kinderkopjes: wegen/voetpaden met surface sett/cobblestone/paving_stones; winkelklinker/visgraat volgens r.paving.
  const textured = (r) => (r.group === 'road' || r.group === 'pedestrian') && (r.paving || COBBLE_SURFACES.has(r.surface));
  // Klinkers winnen deterministisch (variant 'textured') van een overlappende effen strook in dezelfde laag.
  // Twee merges (rijbaan en voetpad), zodat de offset-rang altijd de hoogte volgt.
  // Onderdoorgangen (lib/ramps.js findUnderpasses): eigen merge met userData.liftLow, zodat terrain.js liftStatic ze
  // ook onder het dek op maaiveld legt (de rest volgt het dek). Alleen waar zo'n weg bestaat (+1 draw call per soort).
  const underIds = getLiftField().underpasses?.roads ?? new Set();
  const stripRoads = underIds.size ? city.roads.filter((r) => !underIds.has(r.id)) : city.roads;
  for (const [grp, layerName, y] of [['road', 'ROAD', ROAD], ['pedestrian', 'PED', PED]]) {
    const geos = stripRoads.filter((r) => r.group === grp && textured(r))
      .flatMap((r) => legacyRuns(r).flatMap((line) => stripGeometry(line, r.paveWidth ?? r.width, y).map((g) => pavedGeometry(g, r.paving ?? 'cobble', { points: line, angle: r.pavingAngle }))));
    if (geos.length) addIf(group, merged(geos, wetRoad(pavingMaterial(cobbleTex), layerName, SURFACE_PRIORITY.textured), `osm-bestrating-${grp}`));
  }

  for (const kind of ['road', 'pedestrian', 'cycleway']) {
    const plain = stripRoads.filter((r) => r.group === kind && !textured(r));
    const layer = kind === 'road' ? ROAD : kind === 'pedestrian' ? PED : CYCLE;
    if (kind === 'cycleway') { // rood alleen voor echte fietspaden, de rest grijs
      // rood en grijs liggen in hetzelfde vlak: rood (accent) wint waar ze overlappen
      addIf(group, merged(plain.filter((r) => r.red).flatMap((r) => legacyRuns(r).flatMap((line) => stripGeometry(line, r.width, layer))), wetRoad(new THREE.MeshLambertMaterial({ color: ROAD_COLORS.cycleway }), 'CYCLE', SURFACE_PRIORITY.accent), 'osm-fietspad-rood'));
      addIf(group, merged(plain.filter((r) => !r.red).flatMap((r) => legacyRuns(r).flatMap((line) => stripGeometry(line, r.width, layer))), wetRoad(new THREE.MeshLambertMaterial({ color: ROAD_COLORS.cyclewayGrey }), 'CYCLE'), 'osm-fietspad-grijs'));
      continue;
    }
    addIf(group, merged(plain.flatMap((r) => legacyRuns(r).flatMap((line) => stripGeometry(line, r.width, layer))), wetRoad(kind === 'road' ? asphaltStripMaterial(SURFACE_MATERIALS.asfalt.color) : new THREE.MeshLambertMaterial({ color: ROAD_COLORS[kind] }), kind === 'road' ? 'ROAD' : 'PED'), `osm-${kind}`));
  }

  for (const kind of ['road', 'pedestrian', 'cycleway']) {
    const under = city.roads.filter((r) => r.group === kind && underIds.has(r.id));
    if (!under.length) continue;
    const layer = kind === 'road' ? ROAD : kind === 'pedestrian' ? PED : CYCLE;
    const color = kind === 'cycleway' ? (under.some((r) => r.red) ? ROAD_COLORS.cycleway : ROAD_COLORS.cyclewayGrey) : kind === 'road' ? SURFACE_MATERIALS.asfalt.color : ROAD_COLORS[kind];
    const m = merged(under.flatMap((r) => legacyRuns(r).flatMap((line) => stripGeometry(line, r.paveWidth ?? r.width, layer))),
      wetRoad(new THREE.MeshLambertMaterial({ color }), kind === 'road' ? 'ROAD' : kind === 'pedestrian' ? 'PED' : 'CYCLE'));
    if (m) { m.userData.liftLow = true; m.name = `onderdoorgang-${kind}`; group.add(m); }
  }

  const buildingMats = getBuildingMaterials();
  const byMat = buildingMats.map(() => []);
  const collisionPolygons = [];
  const pitched = [], caps = [];
  // Gevelgenerator (taak 45): één mesh per stijl S01–S08 (facadegen.js); binnenmuren (v3) blind in dezelfde mesh.
  const facadeRanges = FACADE_STYLES.map(() => []), facadeInner = FACADE_STYLES.map(() => []), roofRanges = [];
  // Grote Markt: muren van de pleinwand-panden gaan naar een eigen stijl-merge i.p.v. de bouwperiode-merge.
  const gmSel = selectGroteMarktBuildings(city);
  prepareFacades(city.buildings); // gevelkleur per pand, met buurcontrole (src/lib/facadePalette.js)
  const styleRanges = Object.fromEntries(STYLES.map((s) => [s, []]));
  const styleSeeds = Object.fromEntries(STYLES.map((s) => [s, []])); // per range de pand-seed (nachtramen)
  const styled = [];
  const stadhuisRings = city.buildings.filter((bl) => bl.landmark === 'stadhuis').map((bl) => bl.footprint);
  // bordes + trap van het handgemaakte model steken buiten de footprint uit. Is het gebakken model geladen
  // (scripts/bake/stadhuis.mjs, b.pand3d), dan komt het botsvlak uit placements.json (deel.botsing → city.pandBotsing)
  const stadhuisBaked = city.buildings.some((bl) => bl.landmark === 'stadhuis' && bl.pand3d);
  if (stadhuisRings.length && !stadhuisBaked) collisionPolygons.push(stadhuisBordesPolygon(stadhuisRings));
  if (withGround) collisionPolygons.push(...(city.pandBotsing ?? [])); // gebakken panden: bordes/trappen buiten de footprint (lib/panden.js botsingPolygons)
  let museumDone = false;
  for (const bld of city.buildings) {
    if (bld.landmark === 'museum') { if (!museumDone) { museumDone = true; collisionPolygons.push(...museumSolids(city)); } } // blokken van het model: passage vrij, niets mist
    else if (!(withGround && bld.pand3d && city.pandBotsingVervangt?.has(bld.pand3d))) collisionPolygons.push(bld.footprint); // Forum: botsvlak uit placements
    if (bld.landmark) continue; // landmarks.js plaatst deze
    if (dupBuildings.has(bld.id)) continue; // exact dubbel pand
    if (bld.source === 'bag') {
      const style = styleFor(gmSel.get(bld.id), bld);
      if (style && styleRanges[style]) {
        styleRanges[style].push([bld.wallStart, bld.wallCount]);
        styleSeeds[style].push(buildingSeed(bld.id));
        styled.push({ bld, style });
      }
      const si = styleIndexOf(bld);
      if (!style || !styleRanges[style]) facadeRanges[si].push({ range: [bld.wallStart, bld.wallCount], bld });
      if (bld.innerWallCount) facadeInner[si].push({ range: [bld.innerWallStart, bld.innerWallCount], bld });
      roofRanges.push({ range: [bld.roofStart, bld.roofCount], bld });
      continue;
    }
    // OSM-gebouw zonder BAG (na taak 15 in de praktijk geen): extrusie + procedureel dak
    byMat[buildingMaterialIndex(bld.id)].push(uniform(extrudeRing(bld.footprint, bld.height), true));
    const roof = roofForRing(bld.footprint, bld.height);
    if (roof?.geo) pitched.push(uniform(roof.geo, true));
    else if (roof?.flat) caps.push(uniform(flatPolygon(bld.footprint, bld.height + 0.05), true));
  }
  byMat.forEach((geos, i) => {
    const m = merged(geos, buildingMats[i]);
    if (m) { m.castShadow = true; m.name = `muren-${i}`; group.add(m); group.add(edgeLines(m.geometry)); }
  });
  // Daken apart gemerged: prisma's (ExtrudeGeometry) en platte kappen (ShapeGeometry) hebben beide uv, maar nooit in één merge.
  const roofMesh = merged(pitched, new THREE.MeshLambertMaterial({ color: '#8c3f2c' }));
  if (roofMesh) { roofMesh.castShadow = true; roofMesh.name = 'dak-prisma'; group.add(roofMesh); group.add(edgeLines(roofMesh.geometry)); }
  addIf(group, merged(caps, new THREE.MeshLambertMaterial({ color: '#6e5a4e' }), 'dak-plat'));

  // 3D BAG: één mesh per gevelstijl (buiten- en binnenmuren, met randlijnen); kleur per pand als vertexkleur,
  // indeling (raamassen, verdiepingen, begane grond) als vertex-attributen voor de stijlatlas.
  const streets = createStreetIndex(city.roads);
  const footprints = createFootprintIndex(city.buildings.filter((bl) => !bl.landmark));
  getFacadeMaterials().forEach((mat, i) => {
    const outer = sliceGeometry(positions, facadeRanges[i].map((e) => e.range));
    const inner = sliceGeometry(positions, facadeInner[i].map((e) => e.range));
    const parts = [
      outer && addPlinthColors(addFacadeAttributes(addTint(outer, facadeRanges[i]), facadeRanges[i], { streets, footprints })),
      inner && addPlinthColors(addFacadeAttributes(addTint(inner, facadeInner[i]), facadeInner[i], { inner: true })),
    ].filter(Boolean);
    if (!parts.length) return;
    const geo = parts.length > 1 ? mergeGeometries(parts, false) : parts[0];
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    m.name = `gevels-${FACADE_STYLES[i]}`;
    group.add(m);
    // randlijnen alleen van panden zonder gebakken model: de BAG-schil van een gebakken pand ligt vlak achter het
    // model en zijn hoeklijnen prikten daar als dunne zwarte stippellijnen doorheen (pullTowardCamera)
    const edgeSrc = edgeSourceGeometry(positions, [...facadeRanges[i], ...facadeInner[i]], geo);
    if (edgeSrc) group.add(edgeLines(edgeSrc));
  });
  // Grote Markt: alle stijlen samen in één mesh op de atlas-textuur (v-band per stijl), plus daklijsten/trapgevel.
  const gmGeos = [], gmEdge = [];
  for (const { bld, style } of styled) if (!bld.pand3d && styleRanges[style]) gmEdge.push([bld.wallStart, bld.wallCount]);
  for (const style of STYLES) {
    const geo = sliceGeometry(positions, styleRanges[style]);
    if (!geo) continue;
    addWallUv(geo);
    const uv = geo.attributes.uv.array, off = bandOffset(style);
    for (let i = 1; i < uv.length; i += 2) uv[i] += off;
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seedArray(styleRanges[style], styleSeeds[style]), 1));
    gmGeos.push(geo);
  }
  const nStyleGeos = gmGeos.length;
  const plaza = groteMarktPlaza(city);
  if (plaza && gmGeos.length) {
    for (const g of groteMarktExtras(styled, positions, plaza, city.buildings)) {
      g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); // daklijsten: geen ramen
      gmGeos.push(g);
    }
  }
  if (gmGeos.length) {
    const m = new THREE.Mesh(mergeGeometries(gmGeos, false), groteMarktMaterial());
    m.castShadow = m.receiveShadow = true;
    m.name = 'grotemarkt-gevels';
    group.add(m);
    // randlijnen: pleinwanden zonder gebakken model + de daklijsten/trapgevels (die horen bij het pand, niet bij een model)
    const extras = gmGeos.slice(nStyleGeos);
    const edgeGeos = [sliceGeometry(positions, gmEdge), ...extras].filter(Boolean);
    if (edgeGeos.length) group.add(edgeLines(edgeGeos.length > 1 ? mergeGeometries(edgeGeos.map(positionOnly), false) : edgeGeos[0]));
  }
  const roofMats = [getRoofTileMaterial(), ...getRoofMaterials()]; // volgorde = roofBucket
  roofGeometries(positions, roofRanges).forEach((geo, i) => {
    if (!geo) return;
    const m = new THREE.Mesh(geo, roofMats[i]);
    m.castShadow = m.receiveShadow = true;
    m.name = `dak-${i}`;
    group.add(m);
  });
  // Lichtstraten van boerderijschuren/loodsen (lib/farms.js skylightQuads): één merge per tegel, +1 draw call
  const skyGeos = [];
  for (const { range: [start, count], bld } of roofRanges) {
    if (!farmLookOf(bld)?.skylight) continue;
    for (const q of skylightQuads(bld.id, positions.subarray(start, start + count), bld.footprint)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]]), 3));
      g.computeVertexNormals();
      skyGeos.push(g);
    }
  }
  if (skyGeos.length) {
    const m = merged(skyGeos, new THREE.MeshLambertMaterial({ color: '#9db4b6', emissive: '#1d2a2b', side: THREE.DoubleSide }), 'lichtstraten');
    m.name = 'lichtstraten'; m.receiveShadow = false;
    group.add(m);
  }
  // water botst via de kademuren van canals.js (bruggen blijven zo berijdbaar)

  return { group, collisionPolygons };
}
