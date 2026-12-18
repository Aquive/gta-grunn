import * as THREE from 'three';
import { MASS, markSoft } from './lib/softHit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROAD, GROUND, GREEN, WATER, RO_SUNKEN, DECK, BRIDGE_SLAB, PLAZA, CYCLE, PED, SIDEWALK } from './layers.js';
import { quayTexture, QUAY_COLOR, GREEN_COLOR } from './materials.js';
import { quayEdges, quayPieces } from './lib/bridges.js';
import { pointInPolygon, distToSegment, bboxOf } from './lib/polygon.js';
import { wallPieces, dedupeWallPieces, bankKinds, alongEdge, stairSpot, TALUD_W, hash01 } from './lib/quays.js';
import { createLiftField, deckDistance } from './lib/ramps.js';
import { railViaductsFor } from './lib/railViaducts.js';
import { parkTerrainFor, parkGrassBank } from './lib/plantsoen.js';
import { PW_STRAND } from './lib/paterswolde.js';
import { bridgeSupports } from './lib/abutments.js';
import { createWaterLevel } from './lib/waterLevel.js';
import { createSurfaceIndex } from './lib/surface.js';
import { createWaterIndex } from './lib/rampGround.js';
import { buildHouseboats } from './houseboats.js';
import { groupKind, movableBridgeParts, railingParts, splitAlong } from './lib/bridgeModels.js';
import { museumSolids } from './landmarks-south.js';

// Gracht ligt verdiept (waterpeil uit lib/waterLevel.js, standaard WATER ≈ −2,0 m; met AHN 1,5–3 m onder de kade):
// muur als binnenwand van onder het water tot straatniveau, daarop een natuurstenen deksloof (0,05–0,2 m, per
// strook) die 5 cm over het water steekt. Bij bruggen loopt de kade mee de oprit op (lib/ramps.js). Waar de data een
// grasoever aangeeft (AHN of groen aan de landzijde) een talud i.p.v. een muur. Verder: trappen naar het water,
// gietijzeren bolders en ringen, hier en daar een hek langs een promenade, woonboten op het water.
export const WALL_W = 0.4, WALL_Y0 = WATER - 0.8, WALL_Y1 = GROUND;
const WALL_FOOT = 0.8; // muur steekt zoveel onder het waterpeil
const COPING_W = 0.5, COPING_LIP = 0.05;
const RAIL_BASE_Y = ROAD; // leuningen staan op rijbaanhoogte; het dek zelf eindigt op DECK (net onder de rijbaan)
const SLAB_TOP = BRIDGE_SLAB, SLAB_Y0 = -0.5; // brugonderkant: net onder fiets-/voet-/rijbaan
const RAIL_GREEN = '#2f4a3a', WHITE = '#f2f2ee';
const BOAT_COLORS = ['#f2f2ee', '#1f3a66', '#2f6b45'];
const IRON = '#25272a', TALUD_GREEN = '#58804a';
const TALUD_SAND = '#cdb88e'; // Hoornseplas: zandstrand loopt het water in (lib/paterswolde.js PW_STRAND)
const nearStrand = (x, z) => pointInPolygon([x, z], PW_STRAND) || PW_STRAND.some((q, i) => distToSegment([x, z], q, PW_STRAND[(i + 1) % PW_STRAND.length]) < 6);

/** Box met lokale assen (x = dwars, z = langs) → wereld: draai rond y en verplaats naar [x, y, z]. */
// Sjabloon per maat (non-indexed BoxGeometry, met groepen): klonen + draaien + verplaatsen geeft per hoekpunt exact
// dezelfde waarden als een nieuwe BoxGeometry (prep() maakt die toch non-indexed), maar zonder de opbouwkosten.
const templates = new Map();
function template(key, make) {
  let t = templates.get(key);
  if (!t) { t = make().toNonIndexed(); templates.set(key, t); }
  return t.clone();
}
function box(w, h, d, x, y, z, rotY = 0) {
  const g = template(`box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

/** mergeGeometries eist gelijke attributen: non-indexed, zonder uv tenzij gevraagd, optioneel vertex-kleur. */
function prep(geo, { uv = false, color = null } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!uv) g.deleteAttribute('uv');
  if (color) {
    const c = new THREE.Color(color), n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return g;
}

/** Baksteen-uv in meters uit wereldpositie, per vlakrichting (boven: x/z, zijkant: horizontaal/y). */
function worldUv(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax > az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** Zet de bovenste vertices van een (gecentreerde) box op top(x, z) en de onderste op bottom(x, z). */
function shapeBox(geo, top, bottom) {
  const p = geo.attributes.position;
  let mid = 0;
  for (let i = 0; i < p.count; i++) mid += p.getY(i);
  mid /= p.count;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, p.getY(i) > mid ? top(x, z) : bottom(x, z));
  }
  return geo;
}

/** Verschuif alle vertices met dy(x, z). */
function liftGeo(geo, dy) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + dy(p.getX(i), p.getZ(i)));
  return geo;
}

/** Vierhoek (2 driehoeken, non-indexed) uit 4 punten [x, y, z], met normalen; volgorde rond. */
function quad(p0, p1, p2, p3) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...p0, ...p1, ...p2, ...p0, ...p2, ...p3]), 3));
  g.computeVertexNormals();
  return g;
}

/** Box zonder boven- en onderkant (spijlen: 8 i.p.v. 12 driehoeken), zelfde assen als box(). */
function openBox(w, h, d, x, y, z, rotY = 0) {
  const t = template(`box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  const keep = (a) => { const n = a.itemSize, src = a.array, out = new Float32Array(24 * n); out.set(src.subarray(0, 12 * n), 0); out.set(src.subarray(24 * n, 36 * n), 12 * n); return new THREE.BufferAttribute(out, n); };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', keep(t.attributes.position));
  g.setAttribute('normal', keep(t.attributes.normal));
  g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

/** Onderdelen uit lib/bridgeModels.js (box/cyl in wereldcoördinaten) → vertexkleur-geometrie. */
function partGeos(boxes = [], cyls = []) {
  const out = [];
  for (const b of boxes) out.push(prep((b.open ? openBox : box)(b.w, b.h, b.d, b.x, b.y, b.z, -b.rot), { color: b.color }));
  for (const c of cyls) {
    const g = template(`cyl ${c.r},${c.h},${c.seg}`, () => new THREE.CylinderGeometry(c.r, c.r, c.h, c.seg));
    g.translate(c.x, c.y, c.z);
    out.push(prep(g, { color: c.color }));
  }
  return out;
}

function mesh(geos, material) {
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos, false), material);
  m.receiveShadow = true;
  return m;
}

/** Rechthoek (4 hoeken) om een liggend segment: midden (cx, cz), lengte langs hoek rot, dikte t. */
function rectRing(cx, cz, rot, len, t) {
  const c = Math.cos(rot), s = Math.sin(rot), hl = len / 2, ht = t / 2;
  const pt = (a, b) => [cx + a * c - b * s, cz + a * s + b * c];
  const r = [pt(-hl, -ht), pt(hl, -ht), pt(hl, ht), pt(-hl, ht)];
  return [...r, r[0]];
}

/** Deterministische bootposities: [{x, z, heading}] in water, ≥ 4 m van de rand, ≥ 25 m van elkaar en van bruggen. */
export function boatSpots(city, bridges = [], count = 8) {
  const cands = [];
  const okBridge = (x, z) => bridges.every((b) => Math.hypot(b.x - x, b.z - z) > b.length / 2 + 6);
  for (const w of city.water) {
    if (!w.polygon) continue;
    const ring = w.polygon;
    const bb = bboxOf(ring);
    const step = Math.max(10, Math.min(60, Math.max(bb.maxX - bb.minX, bb.maxZ - bb.minZ) / 6));
    const found = [];
    for (let x = bb.minX + step / 2; x < bb.maxX; x += step) {
      for (let z = bb.minZ + step / 2; z < bb.maxZ; z += step) {
        if (!pointInPolygon([x, z], ring) || !okBridge(x, z)) continue;
        let d = Infinity, best = null;
        for (let i = 0; i < ring.length - 1; i++) {
          const e = distToSegment([x, z], ring[i], ring[i + 1]);
          if (e < d) { d = e; best = i; }
        }
        if (d < 4) continue;
        found.push({ x, z, heading: Math.atan2(ring[best + 1][1] - ring[best][1], ring[best + 1][0] - ring[best][0]) });
      }
    }
    cands.push(found);
  }
  // reeks per waterpolygoon om-en-om, zodat de boten over de grachten verdeeld worden
  const out = [];
  for (let round = 0; out.length < count && round < 50; round++) {
    let any = false;
    for (const found of cands) {
      if (out.length >= count) break;
      if (round >= found.length) continue;
      any = true;
      const c = found[(round * 7) % found.length];
      if (out.every((o) => Math.hypot(o.x - c.x, o.z - c.z) >= 25)) out.push(c);
    }
    if (!any) break;
  }
  return out;
}

function boatGeos(spot, i, level = () => WATER) {
  const shape = new THREE.Shape();
  shape.moveTo(-1, -2.5); shape.lineTo(1, -2.5); shape.lineTo(1, 0.8);
  shape.quadraticCurveTo(0.9, 1.9, 0, 2.6); shape.quadraticCurveTo(-0.9, 1.9, -1, 0.8); shape.lineTo(-1, -2.5);
  const hull = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false, curveSegments: 6 });
  hull.rotateX(-Math.PI / 2); // vorm-y (boeg) → −z, diepte → +y
  hull.translate(0, -0.1, 0);
  const cabin = new THREE.BoxGeometry(1.6, 0.9, 2);
  cabin.translate(0, 0.85, 0.5);
  const hullColor = BOAT_COLORS[i % BOAT_COLORS.length];
  const cabinColor = hullColor === WHITE ? '#d9d4c4' : WHITE;
  const out = [prep(hull, { color: hullColor }), prep(cabin, { color: cabinColor })];
  const phi = Math.atan2(-Math.cos(spot.heading), -Math.sin(spot.heading)); // −z-as (boeg) → vaarrichting
  const y = level(spot.x, spot.z);
  for (const g of out) { g.rotateY(phi); g.translate(spot.x, y, spot.z); }
  return out;
}

/** Snelle puntindex op polygonen (groen, panden): in(x, z). */
function polygonIndex(polys, cell = 32) {
  const cells = new Map(), key = (i, j) => i * 100003 + j;
  for (const poly of polys) {
    if (!poly || poly.length < 3) continue;
    const b = bboxOf(poly), it = { poly, ...b };
    for (let i = Math.floor(b.minX / cell); i <= Math.floor(b.maxX / cell); i++) {
      for (let j = Math.floor(b.minZ / cell); j <= Math.floor(b.maxZ / cell); j++) {
        const k = key(i, j);
        (cells.get(k) ?? cells.set(k, []).get(k)).push(it);
      }
    }
  }
  return (x, z) => {
    for (const it of cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? []) {
      if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ && pointInPolygon([x, z], it.poly)) return true;
    }
    return false;
  };
}

/** Hoogste oprit-lift (m) aan de landkant van een grastalud; hoger (tegen een oprit) wordt kademuur. */
const TALUD_MAX_LIFT = 1.2;
const TALL_WALL = 1.5; // kademuur hoger dan dit boven het water: valhek bovenop (rails-mesh, geen extra draw call)

/**
 * opts.movable (standaard true): val/draaideel, slagboomarmen en knipperlampen van de beweegbare bruggen niet in de
 * statische mesh maar als `movable` teruggeven (src/bridgeOpen.js laat ze bewegen); false = alles statisch (`?brugopen=0`).
 */
export function buildCanals(city, { movable = true } = {}) {
  const group = new THREE.Group();
  const bridges = city.bridges ?? [];
  const waters = city.water ?? [];
  const collisionPolygons = [];
  const wall = [], coping = [], rails = [], misc = [], cut = [];
  // zelfde velden als lib/surface.js (initSurface), hier uit de city zelf: buildCanals is ook los testbaar
  // met de wegen: onderdoorgangen uitgesneden; liftLow = de oever onder een dek ligt op maaiveld, zoals het pad ernaast
  const field = createLiftField(bridges, { roads: city.roads, viaducts: railViaductsFor(city), terrain: parkTerrainFor(city) }), lift = field.liftLow;
  const level = createWaterLevel(city.quayDrop);
  const top = (x, z) => GROUND + lift(x, z);
  const foot = (x, z) => level(x, z) - WALL_FOOT;
  const flat = createSurfaceIndex(city, () => 0); // laaghoogte zonder oprit: welk oppervlak ligt waar
  const inGreen = polygonIndex((city.green ?? []).map((g) => g.polygon));
  const inBuilding = polygonIndex((city.buildings ?? []).map((b) => b.footprint));
  // Groninger Museum: de gevels staan in het water; een kademuur/plint ervoor (0,4 m ervóór) laat ze op een sokkel boven het water lijken
  const inMuseum = (city.buildings ?? []).some((b) => b.landmark === 'museum') ? polygonIndex(museumSolids(city)) : () => false;
  // kadestukken tegen/onder een museumblok (ook de ronde trommel: 16-hoek, de muur ligt er net buiten) weglaten
  const museumNear = (x, z, nx, nz) => inMuseum(x + nx * 0.7, z + nz * 0.7) || inMuseum(x + nx * 1.5, z + nz * 1.5) || inMuseum(x + nx * 2.2, z + nz * 2.2);
  // bolders, ringen en trappen van overlappende waterpolygonen niet dubbel plaatsen
  const placed = new Map();
  const firstAt = (kind, x, z, r) => {
    const cx = Math.floor(x / 8), cz = Math.floor(z / 8);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const q of placed.get(kind + (cx + i) + ',' + (cz + j)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < r) return false;
    }
    const k = kind + cx + ',' + cz;
    if (!placed.has(k)) placed.set(k, []);
    placed.get(k).push([x, z]);
    return true;
  };
  const paved = (x, z) => flat(x, z) > GREEN + 0.001;
  const nearPaved = (x, z, r) => paved(x, z) || paved(x + r, z) || paved(x - r, z) || paved(x, z + r) || paved(x, z - r);
  const nearBridge = (x, z, d = 10) => bridges.some((br) => deckDistance(x, z, br) < d);
  const wetIndex = createWaterIndex(waters);
  const stats = { talud: 0, wall: 0, stairs: 0, bollards: 0, rings: 0, railing: 0, houseboats: 0 };

  // --- kademuren, taluds en kadedetails ---
  // eerst alle stukken van alle wateren, dan ontdubbelen: overlappende waterpolygonen geven anders dubbele muren (z-fighting)
  const kindsOf = new Map(waters.map((w) => [w, bankKinds(w, quayEdges(w), { inGreen, nearPaved, inBuilding, grassBank: (x) => x.park && parkGrassBank(x.polygon) })]));
  const pieces = dedupeWallPieces(waters.flatMap((w) => wallPieces(w, waters, bridges, 2, kindsOf.get(w), ([x, z]) => wetIndex.inWater(x, z))));
  const piecesOf = new Map(waters.map((w) => [w, []])); // per water, in de oorspronkelijke volgorde
  for (const q of pieces) piecesOf.get(q.w)?.push(q);
  for (const w of waters) {
    const edges = quayEdges(w);
    const kinds = kindsOf.get(w);
    for (const p of piecesOf.get(w)) {
      const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
      const rot = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]);
      const mx = (p.a[0] + p.b[0]) / 2, mz = (p.a[1] + p.b[1]) / 2;
      if (museumNear(mx, mz, p.nx, p.nz)) continue;
      // een talud dat tegen een oprit/dek op komt (lift groot over TALUD_W) zou een bijna verticaal groen paneel worden
      // ('vinnen'): daar een kademuur, zoals de rest van de kade langs de oprit
      const steep = p.bank === 'talud' && !p.bridge && [p.a, [mx, mz], p.b].some((q) => lift(q[0] + p.nx * TALUD_W, q[1] + p.nz * TALUD_W) > TALUD_MAX_LIFT);
      if (p.bank === 'talud' && !p.bridge && !steep) {
        // grasoever: van net onder het waterpeil (0,4 m het water in) schuin omhoog naar het maaiveld, TALUD_W landinwaarts
        stats.talud++;
        const lo = (q) => [q[0] - p.nx * 0.4, level(q[0], q[1]) - 0.3, q[1] - p.nz * 0.4];
        const hi = (q) => { const x = q[0] + p.nx * TALUD_W, z = q[1] + p.nz * TALUD_W; return [x, top(x, z) + 0.005, z]; };
        // rond, zo dat de normaal omhoog wijst (n ligt links of rechts van a→b, afhankelijk van de windingrichting)
        const tx = p.b[0] - p.a[0], tz = p.b[1] - p.a[1], up = p.nz * tx - p.nx * tz > 0;
        const ring = (f, g) => (up ? quad(f(p.a), g(p.a), g(p.b), f(p.b)) : quad(f(p.a), f(p.b), g(p.b), g(p.a)));
        misc.push(prep(ring(lo, hi), { color: w.plas && nearStrand(mx + p.nx * 3, mz + p.nz * 3) ? TALUD_SAND : TALUD_GREEN }));
        // dieptesnede net boven het maaiveld: grondvlak en groenlaag vallen daar weg, het talud eronder blijft zichtbaar
        const cx = (q) => [q[0], top(q[0], q[1]) + 0.03, q[1]];
        const ci = (q) => { const x = q[0] + p.nx * TALUD_W, z = q[1] + p.nz * TALUD_W; return [x, top(x, z) + 0.03, z]; };
        cut.push(ring(cx, ci));
        continue;
      }
      stats.wall++;
      const wx = mx + p.nx * WALL_W / 2, wz = mz + p.nz * WALL_W / 2;
      // box: breedte = langs (x), diepte = dwars (z); draai zodat x langs de rand loopt; boven = kade (oprit), onder = voet
      wall.push(worldUv(prep(shapeBox(box(len + 0.05, 1, WALL_W, wx, 0, wz, -rot), top, foot), { uv: true })));
      if (p.bridge) continue; // brugdek ligt erop
      const off = COPING_W / 2 - COPING_LIP, cx = mx + p.nx * off, cz = mz + p.nz * off;
      const l1 = flat(mx + p.nx * 0.8, mz + p.nz * 0.8), l2 = flat(mx + p.nx * 1.6, mz + p.nz * 1.6);
      // verhoogde stoep (layers.js SIDEWALK) tot aan de kade: deksloof net boven de stoep, anders zakt hij eronder
      const ch = l1 === SIDEWALK ? Math.max(p.h, SIDEWALK + 0.02) : p.h;
      coping.push(prep(shapeBox(box(len + 0.05, 1, COPING_W, cx, 0, cz, -rot), (x, z) => top(x, z) + ch, top)));
      // hek langs een promenade: voet- of fietspad direct aan de kade (anders, zoals meestal in Groningen, geen hek)
      // hoge muur (langs een oprit tot ~8 m): altijd een valhek, ook zonder promenade
      const tallWall = top(mx + p.nx * 0.18, mz + p.nz * 0.18) + ch - level(mx, mz) > TALL_WALL;
      if (!w.park && (tallWall || ((l1 === PED || l1 === SIDEWALK || l1 === CYCLE || l1 === PLAZA) && l2 !== ROAD))) { // parkwater (Noorderplantsoen): lage rand, geen hek
        stats.railing++;
        const rx = mx + p.nx * 0.18, rz = mz + p.nz * 0.18, y0 = top(rx, rz) + ch;
        const [px, pz] = [p.a[0] + p.nx * 0.18, p.a[1] + p.nz * 0.18];
        rails.push(prep(box(0.06, 1.0, 0.06, px, top(px, pz) + ch + 0.5, pz)));
        rails.push(prep(box(len, 0.05, 0.05, rx, y0 + 1.0, rz, -rot)), prep(box(len, 0.03, 0.03, rx, y0 + 0.5, rz, -rot)));
      }
    }
    // bolders op de deksloof en ringen in de muur, trappen naar het water (alleen muurstroken, niet bij bruggen)
    edges.forEach((e, i) => {
      if (kinds[i] !== 'wall' || w.park) return; // parkvijver: geen bolders, ringen of trappen
      const n = [e.nx, e.nz], rot = Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]);
      const probeWet = (x, z) => wetIndex.inWater(x, z);
      for (const q of alongEdge(e, 16, 3)) {
        if (nearBridge(q.x, q.z, 3) || probeWet(q.x + n[0] * 0.3, q.z + n[1] * 0.3) || museumNear(q.x, q.z, n[0], n[1]) || !firstAt('b', q.x, q.z, 4)) continue;
        const bx = q.x + n[0] * 0.22, bz = q.z + n[1] * 0.22, y = top(bx, bz) + 0.12;
        const post = template('post', () => new THREE.CylinderGeometry(0.11, 0.13, 0.5, 6, 1, true)); post.translate(bx, y + 0.25, bz);
        const cap = template('cap', () => new THREE.CylinderGeometry(0.16, 0.12, 0.08, 6)); cap.translate(bx, y + 0.54, bz);
        misc.push(prep(post, { color: IRON }), prep(cap, { color: IRON }));
        stats.bollards++;
      }
      for (const q of alongEdge(e, 16, 11)) {
        if (nearBridge(q.x, q.z, 3) || probeWet(q.x + n[0] * 0.3, q.z + n[1] * 0.3) || museumNear(q.x, q.z, n[0], n[1]) || !firstAt('r', q.x, q.z, 4)) continue;
        const ring = template('ring', () => new THREE.TorusGeometry(0.1, 0.02, 3, 6));
        ring.rotateY(-rot); // ringvlak staat dwars op de muur
        ring.translate(q.x - n[0] * 0.03, top(q.x, q.z) - 0.55, q.z - n[1] * 0.03);
        misc.push(prep(ring, { color: IRON }));
        stats.rings++;
      }
      const st = stairSpot(e, (x, z) => nearBridge(x, z) || probeWet(x + n[0] * 0.3, z + n[1] * 0.3));
      if (st && firstAt('s', st.x, st.z, 6)) {
        // trap langs de muur aan de waterkant: van de deksloof omlaag tot net onder het peil, treden van 0,3 m
        stats.stairs++;
        const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), ux = (e.b[0] - e.a[0]) / len, uz = (e.b[1] - e.a[1]) / len;
        const y0 = top(st.x, st.z) - 0.05, y1 = level(st.x, st.z) - 0.15, steps = Math.max(4, Math.round((y0 - y1) / 0.19));
        const run = steps * 0.3;
        for (let k = 0; k < steps; k++) {
          const s0 = -run / 2 + (k + 0.5) * 0.3, yTop = y0 - (k + 1) * ((y0 - y1) / steps);
          const sx = st.x + ux * s0 - n[0] * 0.6, sz = st.z + uz * s0 - n[1] * 0.6;
          const hgt = yTop - (y1 - 0.6);
          wall.push(worldUv(prep(box(0.3, hgt, 1.1, sx, y1 - 0.6 + hgt / 2, sz, -rot), { uv: true })));
        }
      }
    });
    // Botsing: deksloofstrook langs elke rand (bij een talud bovenaan de oever), open bij bruggen.
    edges.forEach((edge, i) => {
      const shift = kinds[i] === 'talud' ? TALUD_W : 0;
      for (const p of quayPieces(edge, bridges)) {
        const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
        const rot = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]);
        const mx = (p.a[0] + p.b[0]) / 2, mz = (p.a[1] + p.b[1]) / 2;
        collisionPolygons.push(markSoft(rectRing(mx + p.nx * (shift + COPING_W / 2), mz + p.nz * (shift + COPING_W / 2), rot, len, COPING_W), MASS.kade, { kind: 'kade' })); // omrijden: je mag het water in (lib/softHit.js)
      }
    });
  }

  // --- bruggen: dek, plaat, leuningen en landhoofden op brughoogte H (lib/ramps.js) ---
  // plaat en landhoofden per brug (alle OSM-stukken samen) op de echte oevers (lib/abutments.js); alleen groepen met
  // niet-evenwijdige stukken of zonder gevonden oever houden het oude model per stuk
  const supports = bridgeSupports(bridges, wetIndex.inWater);
  const perPiece = new Set(supports.filter((g) => g.fallback).flatMap((g) => g.members));
  const seen = new Set();
  // beweegbare bruggen met een soort uit de gemeentelaag (basculebrug/draaibrug): eigen model per groep (lib/bridgeModels.js)
  const modelOf = new Map(); // stukindex → model van zijn groep
  const movables = []; // beweegbare delen per brug (opts.movable)
  for (const g of supports) {
    const kind = g.fallback ? null : groupKind(g, bridges);
    if (!kind) continue;
    const Hg = field.ramps[g.members[0]]?.H ?? 0, slabTop = SLAB_TOP + Hg;
    const surf = (x, z) => flat(x, z) + field.lift(x, z);
    const name = g.members.map((i) => bridges[i]).find((b) => b.gn)?.gn ?? bridges[g.members[0]].name ?? '';
    const model = movableBridgeParts(g, kind, {
      H: Hg, level, name,
      deckTop: (x, z) => Math.max(surf(x, z), slabTop),
      groundAt: surf,
      inWater: wetIndex.inWater,
      blocked: (x, z) => inBuilding(x, z) || flat(x, z) === ROAD,
    });
    if (!model) continue;
    stats.movableModels = (stats.movableModels ?? 0) + 1;
    stats.bridgeHouses = (stats.bridgeHouses ?? 0) + model.collision.length;
    misc.push(...partGeos(model.boxes, model.cyls));
    if (movable) {
      // botsing die pas meedoet als de brug opengaat (broken = uit, lib/collision.js): slagbomen en de randen van het gat
      const off = (r) => { r.broken = true; collisionPolygons.push(r); return r; };
      model.dyn = { name, kind, model, leafParts: [...model.leaf], barrierPolys: model.barrierRects.map(off), gapPolys: model.moving.gapRects.map(off) };
      movables.push(model.dyn);
    } else misc.push(...partGeos([...model.leaf, ...model.armBoxes]));
    collisionPolygons.push(...model.collision);
    for (const i of g.members) modelOf.set(i, model);
    model.group = g;
  }
  bridges.forEach((br, bi) => {
    const H = field.ramps[bi]?.H ?? 0;
    const along = [Math.cos(br.rot), Math.sin(br.rot)], side = [-Math.sin(br.rot), Math.cos(br.rot)];
    const at = (a, s) => [br.x + along[0] * a + side[0] * s, br.z + along[1] * a + side[1] * s];
    const L = br.length, off = br.width / 2 + 0.1;
    const model = modelOf.get(bi), dyn = model?.dyn;
    if (br.deck) {
      const [dx, dz] = at(0, 0);
      const deck = { w: L, h: 0.2, d: br.width, x: dx, y: DECK - 0.1 + H, z: dz, rot: br.rot, color: '#3a3a3c' }; // bovenkant DECK: niet in het rijbaanvlak
      // beweegbaar deel: de stalen dekplaat van het model vervangt het dek daar
      misc.push(...partGeos(dyn ? splitAlong([deck], model.group, dyn.model.moving.range).fixed : [deck]));
    }
    // beweegbare brug met model: stalen hekwerk met spijlen in de brugkleur op dezelfde lijnen (zelfde botsing)
    if (model) {
      const parts = railingParts(br, () => RAIL_BASE_Y + H, model.pal);
      if (dyn) { const sp = splitAlong(parts, model.group, dyn.model.moving.range); misc.push(...partGeos(sp.fixed)); dyn.leafParts.push(...sp.moving); }
      else misc.push(...partGeos(parts));
    }
    for (const s of [1, -1]) {
      const [rx, rz] = at(0, s * off);
      collisionPolygons.push(markSoft(rectRing(rx, rz, br.rot, L, 0.15), MASS.leuning, { kind: 'brugleuning' })); // omrijden: door de leuning het water in (geen eigen breekanimatie)
      if (model) continue;
      for (let a = -L / 2; a <= L / 2 + 0.01; a += 1.5) {
        const [x, z] = at(a, s * off);
        rails.push(prep(box(0.08, 1.0, 0.08, x, RAIL_BASE_Y + H + 0.5, z)));
      }
      rails.push(prep(box(L, 0.06, 0.08, rx, RAIL_BASE_Y + H + 1.03, rz, -br.rot)));
    }
    // ophaalbruggen: hameipalen en balans (één stel per naam)
    // soort uit de gemeentelaag (br.bt, lib/gemeenteBruggen.js): hameipalen alleen bij een ophaalbrug, bascule en draaibrug krijgen
    // machinekasten (bascule aan het kopeinde bij het draaipunt, draaibrug midden op de pijler); zonder gegevens het oude gedrag
    if (model) {
      // model (lib/bridgeModels.js) vervangt kasten en hameipalen
    } else if (br.bt === 'b' || br.bt === 'd') {
      if (br.p) for (const s of [1, -1]) {
        const [x, z] = at(br.bt === 'b' ? -L / 2 + 1.2 : 0, s * (br.width / 2 + 0.9));
        misc.push(prep(box(1.8, 1.5, 0.9, x, 0.75 + H, z, -br.rot), { color: '#686b6e' }));
      }
    } else if (br.bt ? br.bt === 'o' && br.p : /Herebrug|Visserbrug/.test(br.name ?? '') && !seen.has(br.name)) {
      seen.add(br.name);
      for (const s of [1, -1]) {
        const [x, z] = at(-L / 2 + 1, s * (br.width / 2 + 0.9));
        misc.push(prep(box(0.6, 9, 0.6, x, 4.5 + H, z), { color: WHITE }));
      }
      const [bx, bz] = at(-L / 2 + 1, 0);
      const bal = new THREE.BoxGeometry(0.4, 0.4, 8);
      bal.rotateX(-0.45); // schuin omhoog langs de brug
      bal.rotateY(-br.rot + Math.PI / 2);
      bal.translate(bx + along[0] * 3, 6.5 + H, bz + along[1] * 3);
      misc.push(prep(bal, { color: WHITE }));
    }
    if (!perPiece.has(bi)) return; // plaat en landhoofden per brug (groep), zie hieronder
    // onderkant: bakstenen plaat onder het dek (bovenkant onder de rijbaan), zodat het dek niet zweeft
    {
      const [x, z] = at(0, 0);
      wall.push(worldUv(prep(box(L, SLAB_TOP - SLAB_Y0, br.width + 0.4, x, (SLAB_TOP + SLAB_Y0) / 2 + H, z, -br.rot), { uv: true })));
    }
    // landhoofden aan de waterranden en (bij lange bruggen) een pijler: van onder het water tot onder het dek
    const spots = [L / 2 - 2, -(L / 2 - 2)];
    if (L > 16) spots.push(0);
    for (const a of spots) {
      const [x, z] = at(a, 0);
      const g = box(br.width + 0.4, 1, a === 0 ? 0.8 : 1.2, x, 0, z, -br.rot - Math.PI / 2); // net zo breed als de brugplaat: geen blokken naast het opgetilde dek
      wall.push(worldUv(prep(shapeBox(g, () => SLAB_Y0 + 0.01 + H, foot), { uv: true })));
    }
  });

  // landhoofden: metselwerk van onder het water tot onder de plaat, met een natuurstenen afdekband en
  // pilasters aan de zijkanten (zichtbaar vanaf de kade en het water); pijler midden in lange overspanningen
  for (const g of supports) {
    if (g.fallback) continue;
    const H = field.ramps[g.members[0]]?.H ?? 0, rot = g.rot, sm = (g.s0 + g.s1) / 2;
    const slabTop = SLAB_Y0 + H; // onderkant van de plaat
    const slab = { w: g.slab.len, h: SLAB_TOP - SLAB_Y0, d: g.width + 0.4, x: g.slab.x, y: (SLAB_TOP + SLAB_Y0) / 2 + H, z: g.slab.z, rot };
    const dyn = modelOf.get(g.members[0])?.dyn; // beweegbaar deel: geen baksteen, de stalen dekplaat draait mee
    for (const b of dyn ? splitAlong([slab], g, dyn.model.moving.range).fixed : [slab]) wall.push(worldUv(prep(box(b.w, b.h, b.d, b.x, b.y, b.z, -b.rot), { uv: true })));
    for (const sh of g.shores) {
      // van de kademuur (land) 0,8 m het water in; box: x = langs de brug, z = dwars
      const ac = sh.a - sh.dir * 0.2, [cx, cz] = g.at(ac);
      wall.push(worldUv(prep(shapeBox(box(1.2, 1, g.width + 0.6, cx, 0, cz, -rot), () => slabTop + 0.01, foot), { uv: true })));
      // afdekband net onder de plaat (steekt 10 cm uit)
      const [bx, bz] = g.at(ac - sh.dir * 0.05);
      coping.push(prep(box(1.4, 0.25, g.width + 0.8, bx, slabTop - 0.12, bz, -rot)));
      // pilasters op de hoeken: 0,7 m breed, 1,6 m diep, tot onder het dek
      for (const sd of [g.s0 - 0.35, g.s1 + 0.35]) {
        const [px, pz] = g.at(sh.a - sh.dir * 0.4, sd);
        wall.push(worldUv(prep(shapeBox(box(1.6, 1, 0.7, px, 0, pz, -rot), () => slabTop + 0.3, foot), { uv: true })));
        const [kx, kz] = g.at(sh.a - sh.dir * 0.4, sd);
        coping.push(prep(box(1.75, 0.12, 0.85, kx, slabTop + 0.36, kz, -rot)));
      }
    }
    for (const p of modelOf.get(g.members[0])?.skipPiers ? [] : g.piers) { // beweegbaar model: eigen pijler/kelder
      const [cx, cz] = g.at(p.a, sm);
      wall.push(worldUv(prep(shapeBox(box(0.9, 1, g.width + 0.4, cx, 0, cz, -rot), () => slabTop + 0.01, foot), { uv: true })));
      coping.push(prep(box(1.1, 0.2, g.width + 0.6, cx, slabTop - 0.1, cz, -rot)));
    }
  }

  // --- bootjes en woonboten ---
  boatSpots(city, bridges, 8).forEach((s, i) => misc.push(...boatGeos(s, i, level)));
  // woonboten (src/houseboats.js): 3 meshes voor alle boten, verlicht glas voor de dagcyclus
  const hbs = buildHouseboats(city.houseboats ?? [], { level, inWater: wetIndex.inWater, nearBridge: (x, z) => nearBridge(x, z, 1.5), quayTop: top });
  stats.houseboats = hbs.count; stats.houseboatsSkipped = hbs.skipped; stats.houseboatTypes = hbs.types;
  for (const l of hbs.lods) { l.traverse((o) => { o.renderOrder = RO_SUNKEN; }); group.add(l); }

  const brick = new THREE.MeshStandardMaterial({ color: QUAY_COLOR, map: quayTexture(), roughness: 0.95 });
  const stone = new THREE.MeshStandardMaterial({ color: '#bdb5a6', roughness: 0.9 });
  const green = new THREE.MeshStandardMaterial({ color: RAIL_GREEN, roughness: 0.7 });
  const vertex = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0 });
  // gloeiende delen (vertexkleur r = 1: brugseinen, huisjeslamp): alleen daar emissive, in de eigen vertexkleur (zoals props.js)
  vertex.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb * step(0.99, vColor.r);');
  };
  // alles hier staat (deels) in het gat in de grond: tekenen vóór de grond-uitsparing (zie world.js)
  for (const [geos, mat, name] of [[wall, brick, 'kademuren'], [coping, stone, 'deksloof'], [rails, green, 'leuningen'], [misc, vertex, 'kade-divers']]) {
    const m = mesh(geos, mat);
    if (m) { m.renderOrder = RO_SUNKEN; m.name = name; group.add(m); }
  }
  // taluds: dieptesnede boven de oever (zoals de grond-uitsparing in world.js, renderOrder −3)
  if (cut.length) {
    const m = new THREE.Mesh(mergeGeometries(cut.map((g) => { g.deleteAttribute('normal'); return g; }), false), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true }));
    m.renderOrder = -3; m.name = 'talud-uitsparing';
    group.add(m);
  }
  group.userData.stats = stats;
  // beweegbare delen: één geometrie per brug (wereldcoördinaten, vertexkleur), src/bridgeOpen.js zet ze in een BatchedMesh
  for (const d of movables) d.leafGeo = mergeGeometries(partGeos(d.leafParts), false);
  stats.movable = movables.length;
  templates.clear(); // sjablonen alleen tijdens het bouwen
  return { group, collisionPolygons, stats, houseboatGlow: hbs.glow, bridgeGlow: vertex, movable: movables };
}

