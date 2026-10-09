import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { centroid, bboxOf, pointInPolygon, signedArea2 } from './lib/polygon.js';
import { extrudeRing, orientedBox } from './geometry.js';
import { project } from './lib/coords.js';
import { skinMaterial } from './materials.js';
import { stadhuisMaterial } from './skins/grotemarkt.js';
import { SOUTH_BUILDERS, SOUTH_FALLBACK } from './landmarks-south.js';
import { pullTowardCamera } from './depth.js';

const FALLBACK = {
  martinitoren: [53.2194, 6.5683], martinikerk: [53.2196, 6.5690], forum: [53.2176, 6.5688],
  academiegebouw: [53.2193, 6.5629], aakerk: [53.2172, 6.5620], stadhuis: [53.2188, 6.5660],
  korenbeurs: [53.2178, 6.5622], nieuwekerk: [53.2222, 6.5668],
  prinsenhof: [53.2209, 6.5690], harmonie: [53.2190, 6.5607], ub: [53.2189, 6.5629],
  ...SOUTH_FALLBACK,
};

const mat = (color) => new THREE.MeshLambertMaterial({ color });
const M = {
  sandBand: mat('#6b5a44'), roofGreen: mat('#3f7d5a'), slate: mat('#4a4f5a'),
  darkRoof: mat('#3a3f47'), stepGrey: mat('#bdbdb8'), lantern: mat('#2a3140'), korenWhite: mat('#efe8d8'), niche: mat('#c9c0aa'), statue: mat('#3b3d42'), darkSpire: mat('#2f3338'), plate: mat('#cfcfca'), white: mat('#f1ede4'),
};

/** uv van niet-extrude-geometrie naar meters, zodat skinTexture (repeat per meter) klopt. */
function scaleUv(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}
/** BoxGeometry met uv in meters per zijvlak (volgorde: +x, -x, +y, -y, +z, -z). */
function metricBox(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
    }
  }
  return geo;
}

/** `cap`: materiaal voor het dakvlak (ExtrudeGeometry groep 0 = deksel, 1 = zijkanten); zonder cap krijgt het dak de gevelskin. */
function extrude(ring, height, material, cap = M.darkRoof) {
  const m = new THREE.Mesh(extrudeRing(ring, height), [cap, material]);
  m.castShadow = true;
  return m;
}
function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(metricBox(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}
function spire(radius, h, material, x, y, z, segments = 4) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(radius, h, segments), material);
  m.position.set(x, y + h / 2, z);
  if (segments === 4) m.rotation.y = Math.PI / 4;
  return m;
}
function octagon(radius, h, material, x, y, z) {
  const geo = new THREE.CylinderGeometry(radius, radius, h, 8);
  scaleUv(geo, 8 * 2 * radius * Math.sin(Math.PI / 8), h);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}

/** Martinitoren: vier geledingen 20→16→12→8 m (laatste achthoekig), groene spits tot 97 m, kroonlijsten. */
function martinitoren(x, z) {
  const g = new THREE.Group();
  const skin = skinMaterial('martinitoren');
  const tiers = [[20, 0, 40], [16, 40, 62], [12, 62, 80]];
  for (const [w, y0, y1] of tiers) {
    g.add(box(w, y1 - y0, w, skin, x, y0, z));
    g.add(box(w + 0.4, 0.6, w + 0.4, M.sandBand, x, y1 - 0.6, z));
  }
  g.add(octagon(4, 8, skin, x, 80, z));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.6, 8), M.sandBand);
  band.position.set(x, 87.7, z);
  g.add(band);
  g.add(spire(4.5, 9, M.roofGreen, x, 88, z, 8));
  return g;
}
/** Extrudeert alle footprints; extras komen op (x, z) van de grootste footprint. */
function withFootprint(rings, x, z, height, material, extra = () => []) {
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, height, material, material));
  for (const m of extra(x, z, rings)) g.add(m);
  return g;
}

/** Zadeldakprisma in lokale ruimte: nok langs x, `len` lang, `span` breed, basis op y0, nokhoogte `rise`. */
function gablePrism(len, span, rise, material, x, y0, z, rotY = 0) {
  const tri = new THREE.Shape();
  tri.moveTo(-span / 2, 0); tri.lineTo(span / 2, 0); tri.lineTo(0, rise);
  const geo = new THREE.ExtrudeGeometry(tri, { depth: len, bevelEnabled: false });
  geo.translate(0, 0, -len / 2);
  geo.rotateY(Math.PI / 2); // nok langs x
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y0, z);
  m.rotation.y = rotY;
  m.castShadow = true;
  return m;
}

/** Der Aa-kerk: alles langs de lengteas van de footprint, toren op het westelijke uiteinde (kleinste x). */
function aakerk(rings, x, z) {
  const main = rings.reduce((a, r) => (bboxArea(r) > bboxArea(a) ? r : a));
  const ob = orientedBox(main, { longest: true });
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 22, skinMaterial('aakerk')));
  if (!ob) return g;
  const { theta, cx, cz, length: L, width: B } = ob;
  const local = new THREE.Group(); // lokale x = lengteas
  local.position.set(cx, 0, cz);
  local.rotation.y = -theta;
  const s = Math.cos(theta) >= 0 ? -1 : 1; // teken van het westelijke uiteinde op de lokale x-as
  const tw = Math.min(12, 0.9 * B);
  const towerX = s * (L / 2 - tw / 2 - 0.3); // 0,3 m van de kopgevel: geen z-fighting
  local.add(gablePrism(L, B, B / 2, M.darkRoof, 0, 22, 0));
  local.add(gablePrism(B * 1.1, B * 0.7, B * 0.35, M.darkRoof, -s * (0.6 * L - L / 2), 22, 0, Math.PI / 2));
  local.add(box(tw, 54, tw, skinMaterial('aakerk'), towerX, 0, 0));
  const onion = new THREE.Mesh(new THREE.SphereGeometry(5.5, 12, 8), M.darkSpire);
  onion.scale.set(1, 0.8, 1);
  onion.position.set(towerX, 57, 0);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5, 8), M.darkSpire);
  lantern.position.set(towerX, 63, 0);
  local.add(onion, lantern, spire(2.2, 10, M.darkSpire, towerX, 65.5, 0, 8));
  g.add(local);
  return g;
}

const largestRing = (rings) => rings.reduce((a, r) => (bboxArea(r) > bboxArea(a) ? r : a));

function distToRoads(px, pz, roads) {
  let best = Infinity;
  for (const r of roads) {
    const pts = r.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
      best = Math.min(best, Math.hypot(px - ax - t * dx, pz - az - t * dz));
    }
  }
  return best;
}

/**
 * Lokale groep op de georiënteerde bbox: x langs de lengteas, +z = voorzijde.
 * front 'road': voorzijde = lange zijde het dichtst bij een weg; 'east': +x wijst naar het oosten.
 */
function orientedGroup(ring, front, city, streetName) {
  const ob = orientedBox(ring, { longest: true });
  let { theta } = ob, L = ob.length, W = ob.width;
  if (front === 'east') {
    if (Math.cos(theta) < 0) theta += Math.PI;
  } else if (city) {
    // vier kandidaat-zijden (±lengteas, ±dwarsas): voorzijde = die het dichtst bij de straat ligt
    const named = streetName ? city.roads.filter((r) => r.name === streetName) : [];
    const roads = named.length ? named : city.roads;
    let best = Infinity, bestK = 0;
    for (let k = 0; k < 4; k++) {
      const th = theta + (k * Math.PI) / 2, half = (k % 2 ? L : W) / 2 + 8;
      const d = distToRoads(ob.cx - Math.sin(th) * half, ob.cz + Math.cos(th) * half, roads);
      if (d < best) { best = d; bestK = k; }
    }
    theta += (bestK * Math.PI) / 2;
    if (bestK % 2) [L, W] = [W, L];
  }
  const g = new THREE.Group();
  g.position.set(ob.cx, 0, ob.cz);
  g.rotation.y = -theta;
  return { g, L, W, theta, cx: ob.cx, cz: ob.cz };
}

/** Driehoekig fronton (breedte w, hoogte h, diepte d) met voorvlak naar +z, basis op y0. */
function pediment(w, h, d, material, x, y0, z) {
  const tri = new THREE.Shape();
  tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, h);
  const geo = new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y0, z);
  m.castShadow = true;
  return m;
}
function column(r, h, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}

/** Academiegebouw: baksteen met speklagen, portaal met trap en fronton, 2 hoektorens, middentoren met lantaarn. */
function academiegebouw(rings, city) {
  const skin = skinMaterial('academiegebouw');
  const main = largestRing(rings);
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 20, skin, M.slate));
  const f = orientedGroup(main, 'road', city, 'Broerstraat');
  const { g: l, L, W } = f;
  const fz = W / 2;
  const pw = Math.min(10, 0.4 * W);
  // portaal in het midden van de voorgevel
  l.add(box(pw, 1.2, 4, M.stepGrey, 0, 0, fz + 2));
  l.add(box(pw, 0.8, 2.6, M.white, 0, 9.2, fz + 1.3));
  l.add(column(0.7, 8, M.white, -pw * 0.3, 1.2, fz + 1.2), column(0.7, 8, M.white, pw * 0.3, 1.2, fz + 1.2));
  l.add(pediment(pw, 2.4, 2.6, M.white, 0, 10, fz + 1.3));
  // hoektorens 6x6 tot 32 m met groene spitsen, aan de voorzijde; middentoren 8x8 tot 36 m met lantaarn
  for (const sx of [-1, 1]) {
    const tx = sx * (L / 2 - 4), tz = fz - 4;
    l.add(box(6, 12, 6, skin, tx, 20, tz), spire(4.4, 8, M.roofGreen, tx, 32, tz));
  }
  if (W > 20) {
    l.add(box(8, 16, 8, skin, 0, 20, fz - 10));
    l.add(box(5, 3.5, 5, M.lantern, 0, 36, fz - 10), spire(3.8, 7, M.roofGreen, 0, 39.5, fz - 10));
  }
  g.add(l);
  return g;
}

/** Korenbeurs: cremewit pleister, 16 m, zuilenportiek van 6 zuilen met fronton en 3 nissen met beelden. */
function korenbeurs(rings, city) {
  const skin = skinMaterial('korenbeurs');
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 16, skin, M.korenWhite));
  const { g: l, L, W } = orientedGroup(largestRing(rings), 'road', city, 'Vismarkt');
  const fz = W / 2, pz = fz + 1.4, pw = Math.min(18, 0.9 * L);
  for (let i = 0; i < 6; i++) l.add(column(0.4, 9, M.korenWhite, -pw / 2 + 0.4 + (i * (pw - 0.8)) / 5, 0, pz));
  l.add(box(pw, 0.9, 2.8, M.korenWhite, 0, 9, fz + 1.4));
  l.add(pediment(pw, 3, 2.8, M.korenWhite, 0, 9.9, fz + 1.4));
  for (const x of [-pw / 3, 0, pw / 3]) {
    l.add(box(1.6, 3.2, 0.3, M.niche, x, 2.9, fz + 0.15));
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.5, 8), M.statue);
    st.position.set(x, 3.2 + 1.25, fz + 0.6);
    l.add(st);
  }
  g.add(l);
  return g;
}

/** Nieuwe Kerk: kruisvorm 18 m baksteen, kruisdak, centrale toren 10x10 tot 45 m, open lantaarn, groene spits. */
function nieuwekerk(rings) {
  const skin = skinMaterial('nieuwekerk');
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 18, skin));
  const { g: l, L, W } = orientedGroup(largestRing(rings), 'east');
  const arm = Math.min(L, W) * 0.4;
  l.add(gablePrism(L * 0.96, arm, arm * 0.8, M.darkRoof, 0, 18, 0));
  l.add(gablePrism(W * 0.96, arm, arm * 0.8, M.darkRoof, 0, 18, 0, Math.PI / 2));
  const tw = Math.min(10, 0.6 * Math.min(L, W)), k = tw / 10;
  l.add(box(tw, 27, tw, skin, 0, 18, 0), box(tw * 1.08, 0.6, tw * 1.08, M.sandBand, 0, 44.4, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.add(box(1, 6, 1, M.white, sx * 0.4 * tw, 45, sz * 0.4 * tw));
  l.add(box(tw, 0.6, tw, M.slate, 0, 51, 0), spire(5.2 * k, 13, M.roofGreen, 0, 51.6, 0));
  g.add(l);
  return g;
}

/** Martinikerk: 25 m baksteen, steunberen om de 6 m langs de lange zijden, leien dak, koor in het oosten 4 m hoger. */
function martinikerk(rings) {
  const skin = skinMaterial('martinikerk2');
  const main = largestRing(rings);
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 25, skin));
  const { g: l, L, W, theta } = orientedGroup(main, 'east');
  const span = W * 0.6, rise = Math.min(span * 0.35, 8);
  l.add(gablePrism(L * 0.75, span, rise, M.darkRoof, -L * 0.125, 25, 0));
  l.add(box(L * 0.25, 4, span, skin, L * 0.375, 25, 0));
  l.add(gablePrism(L * 0.25, span, rise, M.darkRoof, L * 0.375, 29, 0));
  g.add(l);
  // steunberen langs de footprint-zijden die (bijna) evenwijdig aan de lengteas lopen
  const sgn = signedArea2(main) >= 0 ? 1 : -1;
  for (let i = 0; i < main.length - 1; i++) {
    const [ax, az] = main[i], [bx, bz] = main[i + 1];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 6) continue;
    const dAng = Math.abs(((Math.atan2(dz, dx) - theta) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2);
    if (dAng > 0.26) continue;
    const nx = (dz / len) * sgn, nz = (-dx / len) * sgn;
    const n = Math.floor(len / 6);
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) / n) * len;
      const b = box(1, 20, 2, skin, ax + (dx / len) * t + nx, 0, az + (dz / len) * t + nz);
      b.rotation.y = -Math.atan2(dz, dx);
      g.add(b);
    }
  }
  return g;
}

/**
 * Stadhuis: wit pleister (rustica, pilasters, hoge ramen; zie skins/grotemarkt.js), 18 m. Op het midden van de
 * oostgevel (naar de Grote Markt) een fronton (12 x 3 x 1 m) op de kroonlijst en de zuilenportiek met balkon.
 */
function stadhuis(rings) {
  const skin = stadhuisMaterial();
  const H = 18;
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, H, skin, M.slate));
  const ob = orientedBox(largestRing(rings));
  if (!ob) return g;
  // zijde van de georiënteerde bbox waarvan de buitennormaal (-sin θ, cos θ) het meest naar +x (oost) wijst
  let k = 0;
  for (let i = 1; i < 4; i++) if (-Math.sin(ob.theta + (i * Math.PI) / 2) > -Math.sin(ob.theta + (k * Math.PI) / 2)) k = i;
  const theta = ob.theta + (k * Math.PI) / 2;
  const fz = (k % 2 ? ob.length : ob.width) / 2;
  const l = new THREE.Group();
  l.position.set(ob.cx, 0, ob.cz);
  l.rotation.y = -theta;
  l.add(pediment(12, 3, 1, M.white, 0, H, fz - 0.2));
  l.add(box(12.6, 0.6, 1.2, M.white, 0, H - 0.6, fz)); // kroonlijst onder het fronton
  for (let i = -3; i <= 3; i++) l.add(column(0.6, 10, M.white, i * 2, 0, fz + 2.2));
  l.add(box(14, 0.7, 3.4, M.white, 0, 10, fz + 1.6)); // balkon op de zuilen
  g.add(l);
  return g;
}

/** Prinsenhof: rode baksteen met witte speklagen, leien zadeldak; Prinsentuin met muur, hagen en zonnewijzerpoort aan de Turfsingel. */
function prinsenhof(rings, city) {
  const skin = skinMaterial('prinsenhof');
  const main = largestRing(rings);
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 10, skin, M.slate));
  const { g: l, L, W } = orientedGroup(main, 'east');
  l.add(gablePrism(L * 0.96, Math.min(W * 0.96, 14), Math.min(W * 0.35, 5), M.slate, 0, 10, 0));
  g.add(l);
  const garden = city?.green?.find((p) => p.landmark === 'prinsentuin');
  if (garden) g.add(prinsentuin(garden.polygon, city));
  return g;
}

/** Tuinmuur 2,2 x 0,4 m langs de rand, 4 hagen langs de langste as, zonnewijzerpoort op de rand dichtst bij de Turfsingel. */
function prinsentuin(ring, city) {
  const g = new THREE.Group();
  const wallMat = mat('#7a4a3a'), hedgeMat = mat('#3f6b35'), gateMat = mat('#efe9dc');
  const dialMat = mat('#1f3f7a'), goldMat = mat('#c9a227');
  const turf = city.roads.filter((r) => r.name === 'Turfsingel');
  // poortzijde: de randzijde (>= 6 m) waarvan het midden het dichtst bij de Turfsingel ligt
  let gate = -1, gd = Infinity;
  if (turf.length) {
    for (let i = 0; i < ring.length - 1; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
      if (Math.hypot(bx - ax, bz - az) < 6) continue;
      const d = distToRoads((ax + bx) / 2, (az + bz) / 2, turf);
      if (d < gd) { gd = d; gate = i; }
    }
  }
  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.5) continue;
    const ang = -Math.atan2(bz - az, bx - ax);
    const seg = (t0, t1) => {
      if (t1 - t0 < 0.2) return;
      const tm = (t0 + t1) / 2;
      const w = box(t1 - t0, 2.2, 0.4, wallMat, ax + ((bx - ax) * tm) / len, 0, az + ((bz - az) * tm) / len);
      w.rotation.y = ang;
      g.add(w);
    };
    if (i !== gate) { seg(0, len); continue; }
    seg(0, len / 2 - 2); seg(len / 2 + 2, len);
    // poortblok 4 x 5 x 1 m met ronde doorgang (hole) en wijzerplaat aan beide zijden
    const shape = new THREE.Shape();
    shape.moveTo(-2, 0); shape.lineTo(2, 0); shape.lineTo(2, 5); shape.lineTo(-2, 5); shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-0.9, 0); hole.lineTo(0.9, 0); hole.lineTo(0.9, 2); hole.absarc(0, 2, 0.9, 0, Math.PI, false); hole.lineTo(-0.9, 0);
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
    geo.translate(0, 0, -0.5);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const pl = new THREE.Group();
    pl.position.set(mx, 0, mz);
    pl.rotation.y = ang;
    const block = new THREE.Mesh(geo, gateMat);
    block.castShadow = true;
    pl.add(block);
    for (const s of [-1, 1]) {
      const dial = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), dialMat);
      dial.position.set(0, 3.9, s * 0.51);
      dial.rotation.y = s > 0 ? 0 : Math.PI;
      const ringG = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.2, 24), goldMat);
      ringG.position.set(0, 3.9, s * 0.52);
      ringG.rotation.y = dial.rotation.y;
      pl.add(dial, ringG);
    }
    g.add(pl);
  }
  // vier rechte hagen 1,1 x 0,6 m evenwijdig aan de langste as, alleen als ze binnen de tuin vallen
  const ob = orientedBox(ring, { longest: true });
  if (ob) {
    const c = Math.cos(ob.theta), s = Math.sin(ob.theta);
    const hl = ob.length * 0.6;
    for (const f of [-0.33, -0.11, 0.11, 0.33]) {
      const v = f * ob.width;
      const px = ob.cx - s * v, pz = ob.cz + c * v;
      const ends = [-1, 0, 1].map((k) => [px + c * k * hl / 2, pz + s * k * hl / 2]);
      if (!ends.every((p) => pointInPolygon(p, ring))) continue;
      const hedge = box(hl, 1.1, 0.6, hedgeMat, px, 0, pz);
      hedge.rotation.y = -ob.theta;
      g.add(hedge);
    }
  }
  return g;
}

/** Harmoniegebouw / UB: baksteen met witte betonbanden per 3,4 m en doorlopende raamstroken (skin 'ub'). */
function uniBlock(rings, height) {
  const skin = skinMaterial('ub');
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, height, skin, M.darkRoof));
  return g;
}

const BUILDERS = {
  prinsenhof: (rings, x, z, city) => prinsenhof(rings, city),
  harmonie: (rings) => uniBlock(rings, 20),
  ub: (rings) => uniBlock(rings, 22),
  martinitoren: (rings, x, z) => martinitoren(x, z),
  martinikerk: (rings) => martinikerk(rings),
  forum: (rings, x, z) => withFootprint(rings, x, z, 45, skinMaterial('forum'), (cx, cz) => {
    // twee gekantelde platen: de kenmerkende schuine vlakken
    const a = box(26, 14, 26, M.plate, cx - 7, 45, cz - 5);
    a.rotation.z = 0.14; a.rotation.x = -0.1;
    const b = box(26, 14, 26, M.plate, cx + 7, 50, cz + 5);
    b.rotation.z = -0.14; b.rotation.x = -0.1;
    return [a, b];
  }),
  academiegebouw: (rings, x, z, city) => academiegebouw(rings, city),
  korenbeurs: (rings, x, z, city) => korenbeurs(rings, city),
  nieuwekerk: (rings) => nieuwekerk(rings),
  aakerk: (rings, x, z) => aakerk(rings, x, z),
  stadhuis: (rings) => stadhuis(rings),
  ...SOUTH_BUILDERS,
};

const EDGE_COLORS = { forum: '#55555a' };
const edgeMats = new Map();
function edgeMaterial(color) {
  if (!edgeMats.has(color)) edgeMats.set(color, pullTowardCamera(new THREE.LineBasicMaterial({ color })));
  return edgeMats.get(color);
}
/** Voegt alle enkelvoudige-materiaal meshes van een landmark samen tot één mesh per materiaal (minder draw calls). */
function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const byMat = new Map(), used = [];
  group.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) geo.deleteAttribute(name);
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(geo);
    used.push(o);
  });
  for (const o of used) o.removeFromParent();
  for (const [material, geos] of byMat) {
    const m = new THREE.Mesh(mergeGeometries(geos, false), material);
    m.castShadow = true;
    group.add(m);
  }
}
/** Eén LineSegments per landmark: randen van alle meshes samengevoegd in wereldruimte. */
function addEdges(group, color) {
  group.updateMatrixWorld(true);
  const geos = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    const e = new THREE.EdgesGeometry(o.geometry, 40);
    e.applyMatrix4(o.matrixWorld);
    geos.push(e);
  });
  if (geos.length) group.add(new THREE.LineSegments(mergeGeometries(geos, false), edgeMaterial(color)));
}

function bboxArea(ring) {
  const b = bboxOf(ring);
  return (b.maxX - b.minX) * (b.maxZ - b.minZ);
}

/** Centroid (x, z) van de grootste footprint per landmark-id; fallback-coördinaat als de footprint ontbreekt. */
export function landmarkCentre(city, id) {
  let best = null;
  for (const b of city.buildings) {
    if (b.landmark === id && (!best || bboxArea(b.footprint) > bboxArea(best))) best = b.footprint;
  }
  if (best) { const [x, z] = centroid(best); return { x, z }; }
  return FALLBACK[id] ? project(...FALLBACK[id]) : null;
}

export function buildLandmarks(city) {
  const group = new THREE.Group();
  const byId = new Map();
  for (const b of city.buildings) {
    if (!b.landmark) continue;
    if (!byId.has(b.landmark)) byId.set(b.landmark, []);
    byId.get(b.landmark).push(b.footprint);
  }
  for (const id of Object.keys(BUILDERS)) {
    let rings = byId.get(id);
    let x, z;
    if (rings) {
      const largest = rings.reduce((a, r) => (bboxArea(r) > bboxArea(a) ? r : a));
      [x, z] = centroid(largest);
    } else {
      console.warn(`landmark ${id} niet in city.json; fallback-positie gebruikt`);
      ({ x, z } = project(...FALLBACK[id]));
      const s = 10;
      rings = [[[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s], [x - s, z - s]]];
    }
    const lm = BUILDERS[id](rings, x, z, city);
    mergeByMaterial(lm);
    addEdges(lm, EDGE_COLORS[id] ?? '#3a2a20');
    group.add(lm);
  }
  return group;
}
