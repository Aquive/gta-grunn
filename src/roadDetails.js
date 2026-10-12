import * as THREE from 'three';
import { MARKING, ROAD, PLAZA, GROUND, SIDEWALK, layerMaterial } from './layers.js';
import { edgeDashes, kerbPieces, zebraQuads, zebraSpan, teethTriangles, KERB, createSegIndex } from './lib/roadDetails.js';
import { groundKerbs, raisedEdges, KERB_PROFILE } from './lib/groundCover.js';
import { kerbCarriage, kerbSide, markable, isRaised, isPavedRamp } from './lib/groundSurface.js';
import { liftY } from './lib/surface.js';
import { rampTris } from './lib/inritten.js';
import { SURFACE_MATERIALS } from './lib/groundSurface.js';
import { buildParkingBays } from './parkingBays.js';
import { onewayArrows, arrowTris } from './lib/onewayArrows.js';
import { turnLaneArrows, turnArrowTris } from './lib/turnLaneArrows.js';
import { laneLines, bikeLanes, busLanes, blockQuads, bikeCrossingQuads, stopLineQuads } from './lib/laneMarkings.js';

// Wegmarkering (kantlijnen, haaientanden, zebra's: één merge) en trottoirbanden met goot (één merge). Puur visueel.
// Met de BGT-grondlaag (city.groundCover, lib/groundSurface.js) liggen de banden op de BGT-grens tussen rijbaan en
// stoep/berm (blauwgrijze band aan de stoepzijde, goot van donkere klinkers aan de rijbaanzijde) en blijft de markering
// alleen op de BGT-rijbaan; de OSM-banden alleen nog langs OSM-stukken zonder BGT.
// Verhoogde stoep (layers.js SIDEWALK, lib/groundSurface.js): langs de rijbaan een hoge band van de grond tot net boven
// de stoep (de zichtbare trede van ~11 cm), langs lagere buren (fietspad, berm, plein, kade) een smalle opsluitband.

const KERB_COLOR = '#c8c2b4';     // OSM-banden (zonder BGT): lichte betonband
const BGT_KERB = '#7d8187';       // blauwgrijze band (Street View Oosterstraat, als kleurreferentie); gedempt: niet te licht of blauw
const GUTTER = '#5c4b42';         // goot: donkere gebakken klinkers
const EDGE_COLOR = '#8f8c85';     // opsluitband: grijs beton
const KERB_TOP = ROAD + 0.05;     // lage band (stoep/fietspad op PED/CYCLE): ~5 cm boven de rijbaan
const RAISED_TOP = SIDEWALK + 0.01; // band van de verhoogde stoep: 1 cm boven de stoep (zichtbare rand), ~12 cm boven de rijbaan
const EDGE_W = 0.1;               // breedte opsluitband
const BIKE_RED = '#9b4130';       // rood asfalt van de fietsstrook (iets lichter dan het BGT-fietspad: dunne coating op de rijbaan)
const BIKE_Y = MARKING - 0.008;   // fietsstrook: onder de witte markering, boven de rijbaan
const GUTTER_Y = ROAD + 0.006;    // goot net boven de rijbaan, onder de markering (MARKING)

function flatGeometry(tris, y) {
  const v = new Float32Array(tris.length * 9);
  tris.forEach((t, i) => t.forEach(([x, z], k) => { v.set([x, y, z], i * 9 + k * 3); }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  const n = new Float32Array(tris.length * 9);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

// quad [p0..p3] → twee driehoeken met normaal omhoog (winding: tegen de klok in van boven gezien)
const quadTris = (q) => {
  const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]);
  const p = area > 0 ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]];
  return [p.slice(0, 3), p.slice(3)];
};
const triUp = (t) => ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 ? [t[0], t[2], t[1]] : t);

/** Band als dak + twee zijvlakken: rechthoek P (4 hoeken in x/z, rondom), van y0 tot y1; de onderkant is nooit zichtbaar. */
function boxTris(P, y0, y1, out) {
  const top = (i) => [P[i][0], y1, P[i][1]], bot = (i) => [P[i][0], y0, P[i][1]];
  // dak en twee lange zijvlakken; DoubleSide op het materiaal maakt de winding onbelangrijk
  out.push([top(0), top(2), top(1)], [top(0), top(3), top(2)]);
  out.push([bot(0), top(0), top(1)], [bot(0), top(1), bot(1)]);
  out.push([bot(3), top(2), top(3)], [bot(3), bot(2), top(2)]);
}

/**
 * Goot langs de band: 3 rijen klinkers (3 × 10 cm) in de lengte, in dezelfde mesh als de banden. `gut[i]` = [dx, dz, t0, t1, t2]
 * voor driehoek i: looprichting van de band en per hoekpunt de dwarsfractie 0 (bandzijde) … 1 (rijbaanzijde); de shader
 * (gutterMaterial) tekent daar de rijen, stenen en voegen. Zonder `gut` (tests) blijft het een effen strook.
 */
function pushGutter(a, b, nx, nz, tris, cols, gut, gc) {
  const q = [a, b, [b[0] - nx * KERB_PROFILE.gutter, b[1] - nz * KERB_PROFILE.gutter], [a[0] - nx * KERB_PROFILE.gutter, a[1] - nz * KERB_PROFILE.gutter]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  for (const t of quadTris(q)) {
    gut[tris.length] = [dx, dz, ...t.map(([x, z]) => Math.min(1, Math.max(0, -((x - a[0]) * nx + (z - a[1]) * nz) / KERB_PROFILE.gutter)))];
    tris.push(t.map(([x, z]) => [x, GUTTER_Y, z]));
    cols.push(gc);
  }
}

function toGeometry(tris, colors, gut = []) {
  const v = new Float32Array(tris.length * 9), c = new Float32Array(tris.length * 9), gu = new Float32Array(tris.length * 9).fill(-1);
  for (let i = 0; i < tris.length; i++) { // = v.set(p, …) per hoekpunt, zonder de kleine set-aanroepen
    const t = tris[i], col = colors[i], g = gut[i];
    for (let k = 0; k < t.length; k++) {
      const p = t[k], o = i * 9 + k * 3;
      v[o] = p[0]; v[o + 1] = p[1]; v[o + 2] = p[2];
      c[o] = col[0]; c[o + 1] = col[1]; c[o + 2] = col[2];
      if (g) { gu[o] = g[2 + k]; gu[o + 1] = g[0]; gu[o + 2] = g[1]; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aGut', new THREE.BufferAttribute(gu, 3));
  g.computeVertexNormals();
  return g;
}
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/** OSM-banden (zonder BGT): middenlijn {a, b}, gecentreerd, van PLAZA tot ROAD + KERB.height. */
function osmKerbTris(pieces, tris, cols, gut = []) {
  const col = lin(KERB_COLOR), gc = lin(GUTTER);
  for (const { a, b, nx: ox, nz: oz } of pieces) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.05) continue;
    const nx = (-dz / l) * KERB.width / 2, nz = (dx / l) * KERB.width / 2;
    boxTris([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], PLAZA, ROAD + KERB.height, tris);
    while (cols.length < tris.length) cols.push(col);
    // goot (3 rijen klinkers) langs de rijbaanzijde van de band: OSM-banden hadden er geen
    if (ox !== undefined) {
      const h = KERB.width / 2;
      pushGutter([a[0] - ox * h, a[1] - oz * h], [b[0] - ox * h, b[1] - oz * h], ox, oz, tris, cols, gut, gc);
    }
  }
}

/** BGT-banden: band aan de stoepzijde (n wijst van rijbaan naar stoep), goot aan de rijbaanzijde. */
function bgtKerbTris(pieces, tris, cols, gut = []) {
  const kc = lin(BGT_KERB), gc = lin(GUTTER), { kerb } = KERB_PROFILE;
  for (const { a, b, nx, nz } of pieces) {
    boxTris([a, b, [b[0] + nx * kerb, b[1] + nz * kerb], [a[0] + nx * kerb, a[1] + nz * kerb]], PLAZA, KERB_TOP, tris);
    while (cols.length < tris.length) cols.push(kc);
    pushGutter(a, b, nx, nz, tris, cols, gut, gc);
  }
}

const RAMP_KERB = '#a39e92';   // helling bij een oversteek: stoeptegels
// ongetinte materialen (kleur '#ffffff': textuur levert de kleur): gemiddelde kleur van de steen
const RAMP_UNTINTED = { winkel: '#b59a6b', visgraat: '#8a5a4c', kinderkopjes: '#7f766c', rijklinker: '#7a4a3c', rijklinker90: '#7a4a3c' };
const RAMP_BAR = '#f2f2ee';    // zebrabalk op de helling

/** Hellingen (lib/inritten.js) in dezelfde mesh als de banden: vlakke kleur van het stoepmateriaal (zebra: witte balken). */
export function rampMeshTris(ramps, tris, cols) {
  const bar = lin(RAMP_BAR), kerb = lin(RAMP_KERB), cache = new Map();
  const colorOf = (r) => {
    if (r.kind !== 'edge') return kerb;
    if (!cache.has(r.mat)) {
      const c = SURFACE_MATERIALS[r.mat]?.color;
      cache.set(r.mat, c ? lin(c === '#ffffff' ? RAMP_UNTINTED[r.mat] ?? RAMP_KERB : c) : kerb);
    }
    return cache.get(r.mat);
  };
  for (const r of ramps) {
    if (isPavedRamp(r)) continue; // bestrate hellingen zitten in de bestratingsmesh (ground.js)
    const c = colorOf(r);
    for (const t of rampTris(r)) { tris.push(t.p.map(([x, y, z]) => [x, y, z])); cols.push(t.bar ? bar : c); }
  }
}

/** Randen van de verhoogde stoep: hoge band + goot naast de rijbaan, opsluitband elders (n wijst van de buur naar de stoep). */
export function raisedKerbTris(pieces, tris, cols, gut = []) {
  const kc = lin(BGT_KERB), ec = lin(EDGE_COLOR), gc = lin(GUTTER), { kerb } = KERB_PROFILE;
  for (const { a, b, nx, nz, kind } of pieces) {
    const w = kind === 'kerb' ? kerb : EDGE_W;
    boxTris([a, b, [b[0] + nx * w, b[1] + nz * w], [a[0] + nx * w, a[1] + nz * w]], GROUND, RAISED_TOP, tris);
    while (cols.length < tris.length) cols.push(kind === 'kerb' ? kc : ec);
    if (kind !== 'kerb') continue;
    pushGutter(a, b, nx, nz, tris, cols, gut, gc);
  }
}

/** Eenrichtingspijlen (lib/onewayArrows.js) in de markeringsmesh: alleen op vlakke BGT-rijbaan, niet op bruggen/opritten. */
function addOnewayArrows(roads, ok, tris, cover) {
  for (const a of onewayArrows(roads)) {
    if (liftY(a.x, a.z) > 0.005) continue;
    // alleen op asfalt: ligt hier een BGT-vlak, dan moet het asfalt zijn (OSM zegt asfalt, BGT klinkers → geen pijl)
    if (cover?.replaced(a.x, a.z) && cover.at(a.x, a.z)?.mat !== 'asfalt') continue;
    for (const t of arrowTris(a)) if (ok(t)) tris.push(triUp(t));
  }
  // voorsorteerpijlen uit turn:lanes (lib/turnLaneArrows.js)
  for (const a of turnLaneArrows(roads)) {
    if (liftY(a.x, a.z) > 0.005) continue;
    if (cover?.replaced(a.x, a.z) && cover.at(a.x, a.z)?.mat !== 'asfalt') continue;
    for (const t of turnArrowTris(a)) if (ok(t)) tris.push(triUp(t));
  }
}

/**
 * Lambert + gootshader: voor driehoeken met aGut.x ≥ 0 (dwarsfractie 0…1 over 0,3 m) drie rijen klinkers van 10 cm
 * breed en 20 cm lang in halfsteensverband, met per steen een eigen tint en donkere voegen; op afstand (fwidth) valt het
 * terug op de gemiddelde kleur. Overige driehoeken (banden) ongemoeid. Geen extra draw call, geen textuur.
 */
export function gutterMaterial(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aGut;\nvarying vec3 vGut;\nvarying vec2 vGutW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGut = aGut; vGutW = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGut;\nvarying vec2 vGutW;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  if ( vGut.x >= 0.0 ) {
    float gAcross = clamp( vGut.x, 0.0, 0.999 ) * 3.0;
    float gRow = floor( gAcross );
    float gAlong = dot( vGutW, vGut.yz ) / 0.2 + gRow * 0.37;
    vec2 gCell = vec2( floor( gAlong ), gRow );
    float gH = fract( sin( dot( gCell, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
    vec2 gF = vec2( fract( gAlong ), fract( gAcross ) );
    float gW = max( fwidth( gAlong ), fwidth( gAcross ) );
    float gJoint = max( 1.0 - smoothstep( 0.0, 0.04 + gW, min( gF.x, 1.0 - gF.x ) ), 1.0 - smoothstep( 0.0, 0.08 + gW, min( gF.y, 1.0 - gF.y ) ) );
    float gFade = clamp( 1.0 - gW * 0.9, 0.0, 1.0 );
    diffuseColor.rgb *= 1.0 + gFade * ( 0.9 * ( gH - 0.5 ) - 0.45 * gJoint );
  }`);
  };
  mat.customProgramCacheKey = () => 'banden-goot-v1';
  return mat;
}

export function buildRoadDetails(city) {
  const group = new THREE.Group();
  const roads = city.roads;
  const index = createSegIndex(roads);
  const cover = city.ground?.length ? city.groundCover ?? null : null;
  const ok = cover ? (pts) => { for (let i = 0; i < pts.length; i++) if (!markable(cover, pts[i][0], pts[i][1])) return false; return true; } : () => true;

  const tris = [];
  for (const q of edgeDashes(roads, index)) if (ok(q)) tris.push(...quadTris(q));
  for (const m of city.markings ?? []) {
    if (m.k === 'z') { for (const q of zebraQuads(m, cover ? zebraSpan(m, (x, z) => markable(cover, x, z)) : null)) if (ok(q)) tris.push(...quadTris(q)); }
    else if (m.k === 'g') { for (const t of teethTriangles(m)) if (ok(t)) tris.push(triUp(t)); }
  }
  addOnewayArrows(roads, ok, tris, cover);
  // Datagedreven belijning uit OSM (lib/laneMarkings.js): midden-/rijstrookstrepen, fietsstrook-lijnen, busstrook + BUS-tekst,
  // blokmarkering bij verkeerslichten, fietsoversteken, stopstrepen. Alles alleen op de BGT-rijbaan (ok).
  const lanes = bikeLanes(roads, index), bus = busLanes(roads, index);
  const white = [...laneLines(roads, index), ...lanes.lines, ...lanes.symbols, ...bus.lines, ...bus.text];
  for (const m of city.markings ?? []) {
    if (m.k === 'b') white.push(...blockQuads(m));
    else if (m.k === 'f') white.push(...bikeCrossingQuads(m));
    else if (m.k === 's') white.push(...stopLineQuads(m));
  }
  for (const q of white) if (ok(q)) tris.push(...quadTris(q));
  const redTris = [];
  for (const q of lanes.red) if (ok(q)) redTris.push(...quadTris(q));
  if (redTris.length) {
    const mesh = new THREE.Mesh(flatGeometry(redTris, BIKE_Y), layerMaterial(new THREE.MeshLambertMaterial({ color: BIKE_RED, side: THREE.DoubleSide }), 'MARKING'));
    mesh.name = 'fietsstroken';
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (tris.length) {
    const mesh = new THREE.Mesh(flatGeometry(tris, MARKING), layerMaterial(new THREE.MeshLambertMaterial({ color: '#f2f2ee', side: THREE.DoubleSide }), 'MARKING'));
    mesh.name = 'wegmarkering';
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const bays = buildParkingBays(city); // gemeente-parkeervakken (city.parkingBays): 1 mesh, ook door liftStatic opgetild
  if (bays) group.add(bays);

  // Banden: op de BGT-grens waar de BGT ligt; OSM-banden alleen langs de stukken die nog als OSM-strook getekend worden
  const kTris = [], kCols = [], kGut = [];
  if (cover) {
    const skip = (x, z) => !cover.replaced(x, z);
    bgtKerbTris(groundKerbs(city.ground, cover, { isCarriage: kerbCarriage, isSide: kerbSide, skip }), kTris, kCols, kGut);
    // een grenspunt ligt altijd op de BGT: alleen de opritten overslaan (goedkoper dan cover.replaced)
    // met de afgeschuinde inritten (city.inrit, main.js): geen band over de verlaagde stukken, helling in plaats daarvan
    const edges = city.inrit?.edges ?? raisedEdges(city.ground, cover, { isRaised, isCarriage: kerbCarriage, skip: (x, z) => liftY(x, z) > 0.005 });
    raisedKerbTris(edges, kTris, kCols, kGut);
    rampMeshTris(city.inrit?.ramps ?? [], kTris, kCols);
    const legacy = roads.flatMap((r) => (r.group === 'road' && r.drawRuns
      ? r.drawRuns.filter((_, k) => !r.runFill?.[k]).map((points) => ({ ...r, points })) : []));
    osmKerbTris(kerbPieces(legacy, index).filter(({ a, b }) => !cover.replaced((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)), kTris, kCols, kGut);
  } else {
    osmKerbTris(kerbPieces(roads, index), kTris, kCols, kGut);
  }
  if (kTris.length) {
    const mesh = new THREE.Mesh(toGeometry(kTris, kCols, kGut), layerMaterial(gutterMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), 'ROAD', 2));
    mesh.name = 'trottoirbanden';
    mesh.receiveShadow = true;
    // op opritten op een raster knippen i.p.v. 4-delen (terrain.js liftStatic, lib/liftGeometry.js grid): lange smalle
    // banden en hun zijvlakken werden met 4-deling ~(L/4)² stukjes (stadsbreed +336k driehoeken, nu +49k)
    mesh.userData.liftGrid = true;
    group.add(mesh);
  }
  return { group };
}
