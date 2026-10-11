import * as THREE from 'three';
import { MARKING, ROAD, PLAZA, GROUND, SIDEWALK, layerMaterial } from './layers.js';
import { edgeDashes, kerbPieces, zebraQuads, teethTriangles, KERB, createSegIndex } from './lib/roadDetails.js';
import { groundKerbs, raisedEdges, KERB_PROFILE } from './lib/groundCover.js';
import { kerbCarriage, kerbSide, markable, isRaised } from './lib/groundSurface.js';
import { liftY } from './lib/surface.js';
import { buildParkingBays } from './parkingBays.js';
import { onewayArrows, arrowTris } from './lib/onewayArrows.js';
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

function toGeometry(tris, colors) {
  const v = new Float32Array(tris.length * 9), c = new Float32Array(tris.length * 9);
  for (let i = 0; i < tris.length; i++) { // = v.set(p, …) per hoekpunt, zonder de kleine set-aanroepen
    const t = tris[i], col = colors[i];
    for (let k = 0; k < t.length; k++) {
      const p = t[k], o = i * 9 + k * 3;
      v[o] = p[0]; v[o + 1] = p[1]; v[o + 2] = p[2];
      c[o] = col[0]; c[o + 1] = col[1]; c[o + 2] = col[2];
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/** OSM-banden (zonder BGT): middenlijn {a, b}, gecentreerd, van PLAZA tot ROAD + KERB.height. */
function osmKerbTris(pieces, tris, cols) {
  const col = lin(KERB_COLOR);
  for (const { a, b } of pieces) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.05) continue;
    const nx = (-dz / l) * KERB.width / 2, nz = (dx / l) * KERB.width / 2;
    boxTris([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], PLAZA, ROAD + KERB.height, tris);
    while (cols.length < tris.length) cols.push(col);
  }
}

/** BGT-banden: band aan de stoepzijde (n wijst van rijbaan naar stoep), goot aan de rijbaanzijde. */
function bgtKerbTris(pieces, tris, cols) {
  const kc = lin(BGT_KERB), gc = lin(GUTTER), { kerb, gutter } = KERB_PROFILE;
  for (const { a, b, nx, nz } of pieces) {
    boxTris([a, b, [b[0] + nx * kerb, b[1] + nz * kerb], [a[0] + nx * kerb, a[1] + nz * kerb]], PLAZA, KERB_TOP, tris);
    while (cols.length < tris.length) cols.push(kc);
    const q = [a, b, [b[0] - nx * gutter, b[1] - nz * gutter], [a[0] - nx * gutter, a[1] - nz * gutter]];
    for (const t of quadTris(q)) { tris.push(t.map(([x, z]) => [x, GUTTER_Y, z])); cols.push(gc); }
  }
}

/** Randen van de verhoogde stoep: hoge band + goot naast de rijbaan, opsluitband elders (n wijst van de buur naar de stoep). */
export function raisedKerbTris(pieces, tris, cols) {
  const kc = lin(BGT_KERB), ec = lin(EDGE_COLOR), gc = lin(GUTTER), { kerb, gutter } = KERB_PROFILE;
  for (const { a, b, nx, nz, kind } of pieces) {
    const w = kind === 'kerb' ? kerb : EDGE_W;
    boxTris([a, b, [b[0] + nx * w, b[1] + nz * w], [a[0] + nx * w, a[1] + nz * w]], GROUND, RAISED_TOP, tris);
    while (cols.length < tris.length) cols.push(kind === 'kerb' ? kc : ec);
    if (kind !== 'kerb') continue;
    const q = [a, b, [b[0] - nx * gutter, b[1] - nz * gutter], [a[0] - nx * gutter, a[1] - nz * gutter]];
    for (const t of quadTris(q)) { tris.push(t.map(([x, z]) => [x, GUTTER_Y, z])); cols.push(gc); }
  }
}

/** Eenrichtingspijlen (lib/onewayArrows.js) in de markeringsmesh: alleen op vlakke BGT-rijbaan, niet op bruggen/opritten. */
function addOnewayArrows(roads, ok, tris) {
  for (const a of onewayArrows(roads)) {
    if (liftY(a.x, a.z) > 0.005) continue;
    for (const t of arrowTris(a)) if (ok(t)) tris.push(triUp(t));
  }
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
    if (m.k === 'z') { for (const q of zebraQuads(m)) if (ok(q)) tris.push(...quadTris(q)); }
    else if (m.k === 'g') { for (const t of teethTriangles(m)) if (ok(t)) tris.push(triUp(t)); }
  }
  addOnewayArrows(roads, ok, tris);
  // Datagedreven belijning uit OSM (lib/laneMarkings.js): midden-/rijstrookstrepen, fietsstrook-lijnen, busstrook + BUS-tekst,
  // blokmarkering bij verkeerslichten, fietsoversteken, stopstrepen. Alles alleen op de BGT-rijbaan (ok).
  const lanes = bikeLanes(roads, index), bus = busLanes(roads, index);
  const white = [...laneLines(roads, index), ...lanes.lines, ...bus.lines, ...bus.text];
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
  const kTris = [], kCols = [];
  if (cover) {
    const skip = (x, z) => !cover.replaced(x, z);
    bgtKerbTris(groundKerbs(city.ground, cover, { isCarriage: kerbCarriage, isSide: kerbSide, skip }), kTris, kCols);
    // een grenspunt ligt altijd op de BGT: alleen de opritten overslaan (goedkoper dan cover.replaced)
    raisedKerbTris(raisedEdges(city.ground, cover, { isRaised, isCarriage: kerbCarriage, skip: (x, z) => liftY(x, z) > 0.005 }), kTris, kCols);
    const legacy = roads.flatMap((r) => (r.group === 'road' && r.drawRuns
      ? r.drawRuns.filter((_, k) => !r.runFill?.[k]).map((points) => ({ ...r, points })) : []));
    osmKerbTris(kerbPieces(legacy, index).filter(({ a, b }) => !cover.replaced((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)), kTris, kCols);
  } else {
    osmKerbTris(kerbPieces(roads, index), kTris, kCols);
  }
  if (kTris.length) {
    const mesh = new THREE.Mesh(toGeometry(kTris, kCols), layerMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'ROAD', 2));
    mesh.name = 'trottoirbanden';
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { group };
}
