import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROAD, GROUND, WATER, RO_SUNKEN, DECK, BRIDGE_SLAB } from './layers.js';
import { quayTexture, QUAY_COLOR } from './materials.js';
import { quayEdges, quayPieces } from './lib/bridges.js';
import { pointInPolygon, distToSegment, bboxOf } from './lib/polygon.js';
import { wallPieces } from './lib/quays.js';

// Gracht ligt verdiept (water op WATER, ≈ −2,0 m): muur als binnenwand van de bodem tot straatniveau,
// daarop een lage deksteen (0,05–0,2 m, per strook) die 5 cm over het water steekt.
export const WALL_W = 0.4, WALL_Y0 = -2.8, WALL_Y1 = GROUND;
const COPING_W = 0.5, COPING_LIP = 0.05;
const RAIL_BASE_Y = ROAD; // leuningen staan op rijbaanhoogte; het dek zelf eindigt op DECK (net onder de rijbaan)
const SLAB_TOP = BRIDGE_SLAB, SLAB_Y0 = -0.5; // brugonderkant: net onder fiets-/voet-/rijbaan
const RAIL_GREEN = '#2f4a3a', WHITE = '#f2f2ee';
const BOAT_COLORS = ['#f2f2ee', '#1f3a66', '#2f6b45'];

/** Box met lokale assen (x = dwars, z = langs) → wereld: draai rond y en verplaats naar [x, y, z]. */
function box(w, h, d, x, y, z, rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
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

function boatGeos(spot, i) {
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
  for (const g of out) { g.rotateY(phi); g.translate(spot.x, WATER, spot.z); }
  return out;
}

export function buildCanals(city) {
  const group = new THREE.Group();
  const bridges = city.bridges ?? [];
  const collisionPolygons = [];
  const wall = [], coping = [], rails = [], misc = [];

  // --- kademuren ---
  // Muren: overal langs de waterrand (ook onder bruggen), behalve waar de landzijde zelf water is.
  for (const w of city.water) {
    for (const p of wallPieces(w, city.water, bridges)) {
      const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
      const rot = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]);
      const mx = (p.a[0] + p.b[0]) / 2, mz = (p.a[1] + p.b[1]) / 2;
      const wx = mx + p.nx * WALL_W / 2, wz = mz + p.nz * WALL_W / 2;
      // box: breedte = langs (x), diepte = dwars (z); draai zodat x langs de rand loopt
      wall.push(worldUv(prep(box(len + 0.05, WALL_Y1 - WALL_Y0, WALL_W, wx, (WALL_Y0 + WALL_Y1) / 2, wz, -rot), { uv: true })));
      if (p.bridge) continue; // brugdek ligt erop
      const off = COPING_W / 2 - COPING_LIP, cx = mx + p.nx * off, cz = mz + p.nz * off;
      coping.push(prep(box(len + 0.05, p.h, COPING_W, cx, GROUND + p.h / 2, cz, -rot)));
    }
    // Botsing ongewijzigd: deksteenstrook langs elke rand, open bij bruggen.
    for (const edge of quayEdges(w)) {
      for (const p of quayPieces(edge, bridges)) {
        const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
        const rot = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]);
        const mx = (p.a[0] + p.b[0]) / 2, mz = (p.a[1] + p.b[1]) / 2;
        collisionPolygons.push(rectRing(mx + p.nx * COPING_W / 2, mz + p.nz * COPING_W / 2, rot, len, COPING_W));
      }
    }
  }

  // --- bruggen ---
  const seen = new Set();
  for (const br of bridges) {
    const along = [Math.cos(br.rot), Math.sin(br.rot)], side = [-Math.sin(br.rot), Math.cos(br.rot)];
    const at = (a, s) => [br.x + along[0] * a + side[0] * s, br.z + along[1] * a + side[1] * s];
    const L = br.length, off = br.width / 2 + 0.1;
    if (br.deck) {
      const [dx, dz] = at(0, 0);
      misc.push(prep(box(L, 0.2, br.width, dx, DECK - 0.1, dz, -br.rot), { color: '#3a3a3c' })); // bovenkant DECK: niet in het rijbaanvlak
    }
    for (const s of [1, -1]) {
      for (let a = -L / 2; a <= L / 2 + 0.01; a += 1.5) {
        const [x, z] = at(a, s * off);
        rails.push(prep(box(0.08, 1.0, 0.08, x, RAIL_BASE_Y + 0.5, z)));
      }
      const [rx, rz] = at(0, s * off);
      rails.push(prep(box(L, 0.06, 0.08, rx, RAIL_BASE_Y + 1.03, rz, -br.rot)));
      collisionPolygons.push(rectRing(rx, rz, br.rot, L, 0.15));
    }
    // onderkant: bakstenen plaat onder het dek (bovenkant onder de rijbaan), zodat het dek niet zweeft
    {
      const [x, z] = at(0, 0);
      wall.push(worldUv(prep(box(L, SLAB_TOP - SLAB_Y0, br.width + 0.4, x, (SLAB_TOP + SLAB_Y0) / 2, z, -br.rot), { uv: true })));
    }
    // landhoofden aan de waterranden en (bij lange bruggen) een pijler: van de grachtbodem tot onder het dek
    const supports = [L / 2 - 2, -(L / 2 - 2)];
    if (L > 16) supports.push(0);
    for (const a of supports) {
      const [x, z] = at(a, 0);
      const h = SLAB_Y0 + 0.01 - WALL_Y0;
      wall.push(worldUv(prep(box(br.width + 2, h, a === 0 ? 0.8 : 1.2, x, WALL_Y0 + h / 2, z, -br.rot - Math.PI / 2), { uv: true })));
    }
    // ophaalbruggen: hameipalen en balans (één stel per naam)
    if (/Herebrug|Visserbrug/.test(br.name ?? '') && !seen.has(br.name)) {
      seen.add(br.name);
      for (const s of [1, -1]) {
        const [x, z] = at(-L / 2 + 1, s * (br.width / 2 + 0.9));
        misc.push(prep(box(0.6, 9, 0.6, x, 4.5, z), { color: WHITE }));
      }
      const [bx, bz] = at(-L / 2 + 1, 0);
      const bal = new THREE.BoxGeometry(0.4, 0.4, 8);
      bal.rotateX(-0.45); // schuin omhoog langs de brug
      bal.rotateY(-br.rot + Math.PI / 2);
      bal.translate(bx + along[0] * 3, 6.5, bz + along[1] * 3);
      misc.push(prep(bal, { color: WHITE }));
    }
  }

  // --- bootjes ---
  boatSpots(city, bridges, 8).forEach((s, i) => misc.push(...boatGeos(s, i)));

  const brick = new THREE.MeshStandardMaterial({ color: QUAY_COLOR, map: quayTexture(), roughness: 0.95 });
  const stone = new THREE.MeshStandardMaterial({ color: '#bdb5a6', roughness: 0.9 });
  const green = new THREE.MeshStandardMaterial({ color: RAIL_GREEN, roughness: 0.7 });
  const vertex = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6 });
  // alles hier staat (deels) in het gat in de grond: tekenen vóór de grond-uitsparing (zie world.js)
  for (const m of [mesh(wall, brick), mesh(coping, stone), mesh(rails, green), mesh(misc, vertex)]) {
    if (m) { m.renderOrder = RO_SUNKEN; group.add(m); }
  }
  return { group, collisionPolygons };
}
