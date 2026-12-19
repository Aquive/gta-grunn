// Geometrie van de warenmarkt (Vismarkt en Grote Markt): ijzeren kraamframe met tafel op schragen, dekzeilen,
// waren per soort (vis, groente en fruit, kaas, bloemen en planten, brood en koek, noten en snoep, textiel en stoffen,
// huishoudwaren), verkoopwagens voor vis en kaas, busjes en aanhangers, stapels kraamframes (buiten marktijd) en een
// opschriftenatlas voor de kraamborden en prijsbordjes. Lokaal: breedte langs x, voorkant +z, voetpunt (0,0,0).
// Alle delen hebben dezelfde attributen (position, normal, color) zodat ze in één BatchedMesh passen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash01, STALL_W, STALL_D, TRUCK_W, TRUCK_D, VAN_W, VAN_D, TRAILER_W, TRAILER_D } from './lib/marketLayout.js';

const _c = new THREE.Color();
function paint(g, color) {
  const geo = g.index ? g.toNonIndexed() : g;
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  _c.set(color);
  const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
const tf = (g, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 } = {}) => {
  if (rz) g.rotateZ(rz);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
/** Box w×h×d met middelpunt (x,y,z). */
export const box = (w, h, d, x, y, z, color, rot) => paint(tf(new THREE.BoxGeometry(w, h, d), { x, y, z, ...rot }), color);
/** Cilinder (as = y tenzij rot), middelpunt (x,y,z). */
export const cyl = (rt, rb, h, x, y, z, color, seg = 8, rot) => paint(tf(new THREE.CylinderGeometry(rt, rb, h, seg), { x, y, z, ...rot }), color);
/** Lage-poly bol. */
export const ball = (r, x, y, z, color, sy = 1) => paint(new THREE.IcosahedronGeometry(r, 0).scale(1, sy, 1).translate(x, y, z), color);
const merge = (parts) => mergeGeometries(parts);

const TUBE = '#73787d'; // verzinkt kraamijzer
const TABLE_Y = 0.9;    // tafelblad
const TZ = 0.4;         // midden van het tafelblad (diepte 1,0: z -0,1 .. 0,9); koopman staat erachter
const R = (i, s) => hash01(i * 97 + s);

/** IJzeren kraamframe met schragentafel en planken (statisch, vertexkleur). */
export function stallFrameGeometry() {
  const hx = STALL_W / 2 - 0.05, hz = STALL_D / 2 - 0.05, P = 0.05;
  const p = [];
  for (const sx of [-1, 1]) {
    p.push(box(P, 2.42, P, sx * hx, 1.21, hz, TUBE), box(P, 2.3, P, sx * hx, 1.15, -hz, TUBE));      // staanders (voor hoger)
    p.push(box(0.18, 0.02, 0.18, sx * hx, 0.01, hz, TUBE), box(0.18, 0.02, 0.18, sx * hx, 0.01, -hz, TUBE)); // voetplaten
    p.push(box(P, P, STALL_D, sx * hx, 2.36, 0, TUBE, { rx: -Math.atan2(0.12, STALL_D) }));           // zijligger
    p.push(box(P, P, STALL_D, sx * hx, 0.25, 0, TUBE));                                              // onderligger
  }
  p.push(box(STALL_W, P, P, 0, 2.42, hz, TUBE), box(STALL_W, P, P, 0, 2.3, -hz, TUBE));               // voor- en achterligger
  for (const x of [-hx / 3, hx / 3]) p.push(box(P * 0.8, P * 0.8, STALL_D, x, 2.38, 0, TUBE, { rx: -Math.atan2(0.12, STALL_D) })); // dakspanten
  // Schragen en planken
  for (const sx of [-1.4, 1.4]) {
    for (const sz of [-0.05, 0.85]) p.push(box(0.04, TABLE_Y, 0.04, sx, TABLE_Y / 2, sz, '#5d5f61'));
    p.push(box(0.04, 0.04, 1.0, sx, TABLE_Y - 0.06, TZ, '#5d5f61'));
  }
  const planks = ['#b89466', '#a8845a', '#bf9c6e'];
  for (let k = 0; k < 3; k++) p.push(box(STALL_W - 0.25, 0.035, 0.32, 0, TABLE_Y, TZ - 0.33 + k * 0.33, planks[k]));
  return merge(p);
}

/** Dekzeilen: dak, voorzoom (wappert), achterzeil, half zijzeil en het tafelkleed; getint per kraam (canopyMaterial). */
export function canopyGeometry() {
  const slope = Math.atan2(0.12, STALL_D + 0.2);
  const g = (geo, x, y, z, rx = 0) => { const q = tf(geo, { x, y, z, rx }); q.deleteAttribute('color'); return q.index ? q.toNonIndexed() : q; };
  return mergeGeometries([
    g(new THREE.BoxGeometry(STALL_W + 0.3, 0.03, STALL_D + 0.25), 0, 2.43, 0.1, -slope),
    g(new THREE.BoxGeometry(STALL_W + 0.3, 0.22, 0.03), 0, 2.33, STALL_D / 2 + 0.2),        // voorzoom
    g(new THREE.BoxGeometry(STALL_W - 0.05, 1.35, 0.025), 0, 1.62, -STALL_D / 2 + 0.03),     // achterzeil
    g(new THREE.BoxGeometry(0.025, 0.9, STALL_D - 0.1), -STALL_W / 2 + 0.03, 1.86, 0),       // zijzeil (wind)
    g(new THREE.BoxGeometry(STALL_W - 0.25, 0.5, 0.025), 0, 0.64, 0.92),                       // tafelkleed voor
  ]);
}

// ---------- waren per soort (op het tafelblad, voorkant +z) ----------
const TOP = TABLE_Y + 0.02;
function crate(x, z, w, d, tilt, color = '#7a5a36', h = 0.16) {
  return box(w, h, d, x, TOP + h / 2 + 0.06 + (0.4 - z) * tilt, z, color, { rx: tilt * 0.6 });
}
function heap(parts, seed, x, z, w, d, colors, r, n, yBase, tilt = 0) {
  for (let k = 0; k < n; k++) {
    const px = x + (R(seed + k, 1) - 0.5) * (w - r * 2), pz = z + (R(seed + k, 2) - 0.5) * (d - r * 2);
    parts.push(ball(r, px, yBase + r * 0.8 + (0.4 - pz) * tilt + R(seed + k, 3) * r * 0.6, pz, colors[k % colors.length]));
  }
}

function goodsGroente() {
  const p = [];
  const fills = [['#c62d1f', '#d8392a'], ['#f08c1a'], ['#9fc23a', '#86b02c'], ['#f2d33a'], ['#b08a55', '#a07a48'], ['#7aa84a'], ['#7b2d5e'], ['#c98a4a', '#d79a58'], ['#2f6b2a'], ['#e23a2a', '#f2c230', '#3d8a2e']];
  let s = 0;
  // twee rijen kistjes, achterste hoger (trapje), schuin naar voren
  for (let row = 0; row < 2; row++) {
    const z = row ? 0.05 : 0.6, lift = row ? 0.22 : 0;
    if (row) p.push(box(STALL_W - 0.4, 0.22, 0.5, 0, TOP + 0.11, z, '#6d5136')); // verhoging
    for (let i = 0; i < 6; i++) {
      const x = -1.6 + i * 0.64, f = fills[(i + row * 3) % fills.length];
      p.push(box(0.58, 0.14, 0.44, x, TOP + lift + 0.07, z, i % 2 ? '#3f6e3a' : '#7a5a36', { rx: 0.18 }));
      if (f.length === 1 && f[0] === '#f2d33a') { // bananen
        for (let k = 0; k < 4; k++) p.push(box(0.2, 0.05, 0.08, x - 0.15 + (k % 2) * 0.28, TOP + lift + 0.18, z - 0.1 + k * 0.07, '#f2d33a', { ry: 0.3 }));
      } else heap(p, s += 13, x, z, 0.5, 0.36, f, f[0] === '#7aa84a' ? 0.09 : 0.055, f[0] === '#7aa84a' ? 3 : 9, TOP + lift + 0.08, 0.15);
    }
  }
  // wortels en prei los op de voorrand, weegschaal
  for (let k = 0; k < 5; k++) p.push(box(0.04, 0.04, 0.24, 1.0 + k * 0.08, TOP + 0.03, 0.85, '#ee7d1c', { ry: 0.2 }));
  for (let k = 0; k < 3; k++) p.push(cyl(0.025, 0.025, 0.5, -1.2 + k * 0.07, TOP + 0.04, 0.86, k % 2 ? '#e8efd8' : '#5f9a3a', 6, { rz: Math.PI / 2 }));
  p.push(box(0.3, 0.12, 0.25, -0.4, TOP + 0.06, 0.82, '#e6e6e6'), box(0.28, 0.02, 0.22, -0.4, TOP + 0.13, 0.82, '#a9b0b5'));
  // lege kratten achter, op de grond
  for (let k = 0; k < 3; k++) p.push(box(0.6, 0.3, 0.4, 1.5, 0.15 + k * 0.3, -0.7, k % 2 ? '#2e6b3a' : '#2d4f8a'));
  return merge(p);
}

function goodsVis() {
  const p = [];
  // koelvitrine: wit onderstel, ijsbed schuin naar voren, glazen kap
  p.push(box(STALL_W - 0.3, 0.12, 1.0, 0, TOP + 0.06, TZ, '#f2f2f2'));
  p.push(box(STALL_W - 0.4, 0.06, 0.9, 0, TOP + 0.16, TZ, '#e6f0f5', { rx: 0.12 }));
  const fish = [['#b9c2c8', 0.34, 0.07], ['#f08a5d', 0.3, 0.11], ['#4f6475', 0.3, 0.06], ['#d9d2c0', 0.28, 0.1], ['#e7a0a0', 0.12, 0.12]];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 8; i++) {
      const [col, len, wid] = fish[(i + row * 2) % fish.length];
      const x = -1.55 + i * 0.44, z = 0.05 + row * 0.3;
      const y = TOP + 0.22 + (0.4 - z) * 0.12;
      if (len < 0.2) { for (let k = 0; k < 4; k++) p.push(ball(0.035, x - 0.06 + (k % 2) * 0.1, y + 0.03, z - 0.05 + (k >> 1) * 0.09, col)); continue; }
      for (let k = 0; k < 2; k++) p.push(box(len, 0.04, wid, x, y + k * 0.04, z + (k - 0.5) * 0.1, col, { ry: 0.25 * (k ? 1 : -1) }));
    }
  }
  for (let k = 0; k < 6; k++) p.push(ball(0.035, -1.7 + k * 0.68, TOP + 0.24, 0.85, '#f2d33a'));           // citroentjes
  p.push(box(0.32, 0.22, 0.28, 1.6, TOP + 0.11, -0.05, '#f4f4f4'), box(0.3, 0.02, 0.26, 1.6, TOP + 0.23, -0.05, '#a9b0b5')); // weegschaal
  return merge(p);
}

function goodsKaas() {
  const p = [];
  const rinds = ['#f2c14e', '#e89a2c', '#2b2b2b', '#c0392b', '#e8d27a', '#6b8e3a'];
  p.push(box(STALL_W - 0.3, 0.04, 1.0, 0, TOP + 0.02, TZ, '#d8c8a8'));
  for (let i = 0; i < 6; i++) {
    const x = -1.55 + i * 0.62, rind = rinds[i % rinds.length], n = 2 + (i % 3);
    for (let k = 0; k < n; k++) p.push(cyl(0.2, 0.2, 0.1, x, TOP + 0.09 + k * 0.105, 0.05, k === n - 1 && rind === '#2b2b2b' ? '#3a3a3a' : rind, 12));
    // aangesneden wiel vooraan
    p.push(cyl(0.18, 0.18, 0.1, x, TOP + 0.09, 0.6, rind, 12));
    p.push(box(0.14, 0.1, 0.16, x + 0.05, TOP + 0.09, 0.78, '#f5d77a'));
  }
  p.push(box(0.4, 0.03, 0.25, 1.2, TOP + 0.2, 0.75, '#9a6b3c'));                       // proefplankje
  for (let k = 0; k < 6; k++) p.push(box(0.03, 0.03, 0.03, 1.08 + (k % 3) * 0.1, TOP + 0.23, 0.7 + (k >> 1) * 0.04, '#f5d77a'));
  return merge(p);
}

function goodsBloemen() {
  const p = [];
  const heads = ['#d6233a', '#f2f2f2', '#f2c230', '#e86aa0', '#8a4fb8', '#f07a2a', '#c71e3a', '#ffffff'];
  // trapstelling met emmers
  for (let row = 0; row < 3; row++) {
    const z = 0.75 - row * 0.4, y = TOP + row * 0.28;
    p.push(box(STALL_W - 0.3, 0.04, 0.38, 0, y, z, '#4a4a4a'));
    if (row) p.push(box(STALL_W - 0.3, 0.28, 0.03, 0, y - 0.14, z + 0.19, '#3d3d3d'));
    for (let i = 0; i < 7; i++) {
      const x = -1.6 + i * 0.53, h = heads[(i + row * 3) % heads.length];
      p.push(cyl(0.12, 0.09, 0.26, x, y + 0.15, z, i % 2 ? '#1f5f3a' : '#2b2b2b', 8));
      p.push(cyl(0.11, 0.05, 0.25, x, y + 0.38, z, '#3e7a32', 6));
      heap(p, i * 11 + row * 71, x, z, 0.26, 0.26, [h, h, '#3e7a32'], 0.05, 7, y + 0.44);
    }
  }
  // emmers en potplanten op de grond voor de kraam, kerststerren
  for (let i = 0; i < 6; i++) {
    const x = -1.65 + i * 0.66, h = heads[(i * 3) % heads.length];
    p.push(cyl(0.14, 0.11, 0.32, x, 0.16, 1.25, '#2b2b2b', 8), cyl(0.12, 0.05, 0.3, x, 0.47, 1.25, '#3e7a32', 6));
    heap(p, 300 + i * 7, x, 1.25, 0.3, 0.3, [h, h, '#2f6b2a'], 0.055, 8, 0.56);
  }
  for (const x of [-1.95, 1.95]) for (let k = 0; k < 2; k++) {
    p.push(cyl(0.13, 0.1, 0.2, x, 0.1, 0.4 + k * 0.45, '#b5562e', 8));
    p.push(ball(0.2, x, 0.36, 0.4 + k * 0.45, k ? '#c71e3a' : '#2f6b2a', 0.8));
  }
  return merge(p);
}

function goodsBrood() {
  const p = [];
  for (let i = 0; i < 4; i++) {
    const x = -1.4 + i * 0.93;
    p.push(box(0.8, 0.1, 0.45, x, TOP + 0.05, 0.12, '#a77a45'));               // mand
    for (let k = 0; k < 4; k++) {
      const col = ['#b8763a', '#8a5a2b', '#d9b27a', '#a0662e'][(i + k) % 4];
      p.push(cyl(0.08, 0.08, 0.28, x - 0.27 + k * 0.18, TOP + 0.15, 0.12, col, 7, { rx: Math.PI / 2 }));
    }
  }
  // ontbijtkoek, stroopwafels en krentenbollen vooraan, glazen kap
  for (let k = 0; k < 6; k++) p.push(box(0.26, 0.09, 0.1, -1.55 + (k % 3) * 0.28, TOP + 0.045 + (k >> 1 & 1) * 0.0, 0.62 + Math.floor(k / 3) * 0.12, '#6b3b1c'));
  for (let k = 0; k < 4; k++) p.push(cyl(0.05, 0.05, 0.18, -0.4 + k * 0.14, TOP + 0.09, 0.66, '#c68a45', 10));
  heap(p, 501, 0.9, 0.65, 0.9, 0.3, ['#9a5c2a', '#b06c32'], 0.05, 10, TOP);
  p.push(box(1.2, 0.02, 0.45, 0.9, TOP + 0.28, 0.65, '#cfe9ef'), box(1.2, 0.26, 0.02, 0.9, TOP + 0.14, 0.88, '#cfe9ef'));
  return merge(p);
}

function goodsNoten() {
  const p = [];
  const fills = ['#8b5a2b', '#c49a6c', '#d8c39a', '#f29bc0', '#d62d3a', '#f5f1e6', '#6ab04c', '#222222', '#e8b04a', '#7b4a2a', '#f7d9e3', '#b03060'];
  // schuine bakkenwand: 3 rijen × 6 bakjes
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    const x = -1.55 + i * 0.62, z = 0.75 - row * 0.32, y = TOP + 0.05 + row * 0.16;
    p.push(box(0.56, 0.1, 0.28, x, y, z, '#d9d9d9', { rx: 0.25 }));
    p.push(box(0.5, 0.04, 0.22, x, y + 0.05, z, fills[(i + row * 5) % fills.length], { rx: 0.25 }));
  }
  // zakjes aan een stang achter
  p.push(box(STALL_W - 0.4, 0.03, 0.03, 0, 1.95, -0.6, TUBE));
  for (let k = 0; k < 10; k++) p.push(box(0.16, 0.26, 0.03, -1.6 + k * 0.36, 1.78, -0.6, fills[(k * 7) % fills.length]));
  return merge(p);
}

function goodsTextiel() {
  const p = [];
  const cloth = ['#2d4f8a', '#c0392b', '#f2f2f2', '#2b2b2b', '#8a6d3b', '#6a8f3a', '#d98cb3', '#e6c84a', '#5a5a7a', '#9a3b5a'];
  // kledingrek aan de voorligger, kledingstukken plat naar voren
  p.push(box(STALL_W - 0.2, 0.03, 0.03, 0, 2.18, 1.05, TUBE));
  for (let k = 0; k < 7; k++) {
    const x = -1.65 + k * 0.55;
    p.push(box(0.03, 0.12, 0.03, x, 2.12, 1.05, '#222'));
    p.push(box(0.46, 0.72, 0.03, x, 1.68, 1.05, cloth[(k * 3) % cloth.length]));
  }
  // stofrollen (liggend) en gevouwen stapels op tafel
  for (let k = 0; k < 6; k++) p.push(cyl(0.07, 0.07, 0.95, -1.6 + k * 0.17, TOP + 0.07, TZ, cloth[k % cloth.length], 8, { rx: Math.PI / 2 }));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) p.push(box(0.36, 0.06, 0.32, 0.1 + i * 0.45, TOP + 0.03 + k * 0.065, 0.2 + (i % 2) * 0.45, cloth[(i * 4 + k) % cloth.length]));
  // zijrek met jassen
  p.push(box(0.03, 0.03, 1.4, 1.95, 2.1, 0.2, TUBE));
  for (let k = 0; k < 5; k++) p.push(box(0.03, 0.9, 0.4, 1.95, 1.6, -0.35 + k * 0.28, cloth[(k * 7 + 2) % cloth.length]));
  return merge(p);
}

function goodsHuishoud() {
  const p = [];
  const plastic = ['#2e86de', '#e84393', '#10ac84', '#feca57', '#ee5253', '#c8d6e5'];
  for (let i = 0; i < 5; i++) {
    const x = -1.5 + i * 0.75;
    for (let k = 0; k < 3; k++) p.push(cyl(0.2 - k * 0.01, 0.16, 0.14, x, TOP + 0.07 + k * 0.05, 0.6, plastic[(i + k) % plastic.length], 10));
    p.push(box(0.5, 0.3, 0.35, x, TOP + 0.15, 0.08, ['#f4f4f4', '#d9e4f0', '#f0e2c8'][i % 3]));
  }
  for (let k = 0; k < 6; k++) p.push(cyl(0.06, 0.06, 0.24, 1.3 + (k % 3) * 0.13, TOP + 0.12 + Math.floor(k / 3) * 0.24, -0.05, '#fafafa', 8));
  // bezems tegen de zijkant, emmers op de grond
  for (let k = 0; k < 3; k++) {
    p.push(cyl(0.015, 0.015, 1.3, -1.95, 0.75, 0.2 + k * 0.25, '#b08a55', 5, { rx: 0.08 }));
    p.push(box(0.3, 0.12, 0.06, -1.95, 0.1, 0.25 + k * 0.25, plastic[k], { ry: Math.PI / 2 }));
  }
  for (let k = 0; k < 3; k++) p.push(cyl(0.16, 0.13, 0.28, -0.8 + k * 0.6, 0.14, 1.25, plastic[(k + 2) % plastic.length], 10));
  return merge(p);
}

/** Verkoopwagen (vis of kaas) met opengeklapte luifel, toonbank en vitrine; voorkant +z, lengte langs x. */
function truckGeometry(kind) {
  const p = [];
  const body = '#f4f4f2', band = kind === 'vis' ? '#1f4f8f' : '#e8a92c';
  const L = TRUCK_W - 1.3, D = TRUCK_D - 0.1, y0 = 0.55, H = 2.45;
  const bx = -0.65; // laadbak links, cabine rechts
  // holle laadbak: de verkoper staat binnen en is door de open zijkant (y0+0,95 .. y0+2,15) te zien
  const T = 0.05, top = 2.15;
  p.push(box(L, 0.1, D, bx, y0 + 0.05, 0, '#8a8f94'));                                   // vloer
  p.push(box(L, H, T, bx, y0 + H / 2, -D / 2 + T / 2, body));                             // achterwand
  p.push(box(L - 0.1, H - 0.2, 0.02, bx, y0 + H / 2, -D / 2 + T + 0.01, '#4a5056'));      // binnenkant achter (schaduw)
  for (const sx of [-1, 1]) p.push(box(T, H, D, bx + sx * (L / 2 - T / 2), y0 + H / 2, 0, body)); // kopse kanten
  p.push(box(L, 0.08, D, bx, y0 + H - 0.04, 0, body));                                   // dak
  p.push(box(L, 0.95, T, bx, y0 + 0.475, D / 2 - T / 2, body));                           // onder de toonbank
  p.push(box(L, H - top, T, bx, y0 + top + (H - top) / 2, D / 2 - T / 2, body));          // boven de opening
  p.push(box(L + 0.02, 0.3, D + 0.02, bx, y0 + 0.2, 0, band));
  for (let k = 0; k < 2; k++) p.push(box(L - 0.4, 0.03, 0.35, bx, y0 + 1.5 + k * 0.4, -D / 2 + 0.25, '#9aa0a6')); // schappen achterin
  p.push(box(L - 0.2, 0.05, 1.3, bx, y0 + H + 0.3, D / 2 + 0.6, body, { rx: -0.45 }));    // opgeklapte luifel
  p.push(box(L - 0.2, 0.16, 0.04, bx, y0 + H + 0.5, D / 2 + 1.19, band));                // luifelrand
  p.push(box(L - 0.4, 0.06, 0.45, bx, y0 + 0.98, D / 2 + 0.2, '#c8ccd0'));               // toonbank (rvs)
  p.push(box(L - 0.4, 0.35, 0.04, bx, y0 + 0.8, D / 2 + 0.4, '#bfe3ea', { rx: -0.3 }));   // vitrineglas
  const goods = kind === 'vis' ? ['#b9c2c8', '#f08a5d', '#4f6475', '#e6f0f5'] : ['#f2c14e', '#e89a2c', '#c0392b', '#2b2b2b'];
  for (let k = 0; k < 9; k++) {
    const x = bx - L / 2 + 0.5 + k * ((L - 1) / 8);
    if (kind === 'vis') p.push(box(0.36, 0.05, 0.22, x, y0 + 1.04, D / 2 + 0.2, goods[k % 4], { ry: 0.3 }));
    else p.push(cyl(0.15, 0.15, 0.1, x, y0 + 1.06, D / 2 + 0.2, goods[k % 4], 10));
  }
  // cabine
  const cx = bx + L / 2 + 0.65;
  p.push(box(1.3, 1.6, D - 0.1, cx, y0 + 0.8, 0, body));
  p.push(box(0.04, 0.7, D - 0.3, cx + 0.66, y0 + 1.15, 0, '#2c3a44'));
  p.push(box(1.31, 0.3, D - 0.08, cx, y0 + 0.2, 0, band));
  for (const sz of [-1, 1]) p.push(box(0.6, 0.5, 0.04, cx + 0.1, y0 + 1.2, sz * (D / 2 - 0.04), '#2c3a44'));
  // wielen
  for (const wx of [bx - L / 2 + 0.9, bx + L / 2 - 0.7, cx]) for (const sz of [-1, 1]) p.push(cyl(0.38, 0.38, 0.25, wx, 0.38, sz * (D / 2 - 0.15), '#1c1c1c', 10, { rx: Math.PI / 2 }));
  return merge(p);
}

/** Bestelbus (lengte langs x, neus naar +x); witte vertexkleur op de carrosserie zodat de instantiekleur hem verft. */
function vanGeometry() {
  const p = [];
  const L = VAN_W, D = VAN_D, white = '#ffffff', glass = '#2a333b', dark = '#202020';
  p.push(box(L - 1.0, 2.0, D, -0.5, 0.35 + 1.0, 0, white));                // laadruimte
  p.push(box(1.0, 1.15, D - 0.04, L / 2 - 0.5, 0.35 + 0.58, 0, white));    // motorkap/neus
  p.push(box(0.9, 0.75, D - 0.08, L / 2 - 0.85, 0.35 + 1.5, 0, white, { rz: 0.35 }));
  p.push(box(0.05, 0.55, D - 0.25, L / 2 - 0.62, 0.35 + 1.5, 0, glass, { rz: 0.5 }));
  for (const sz of [-1, 1]) p.push(box(0.6, 0.45, 0.03, L / 2 - 1.3, 1.65, sz * (D / 2 + 0.005), glass));
  p.push(box(L + 0.04, 0.22, D + 0.04, 0, 0.42, 0, '#3a3d40'));            // bumperlijn
  for (const wx of [-L / 2 + 0.85, L / 2 - 1.0]) for (const sz of [-1, 1]) p.push(cyl(0.34, 0.34, 0.22, wx, 0.34, sz * (D / 2 - 0.12), dark, 10, { rx: Math.PI / 2 }));
  return merge(p);
}

/** Gesloten aanhanger met dissel. */
function trailerGeometry() {
  const p = [];
  const L = TRAILER_W - 0.8, D = TRAILER_D;
  p.push(box(L, 1.7, D, -0.4, 0.45 + 0.85, 0, '#c9ccd0'));
  for (let k = 0; k < 4; k++) p.push(box(0.03, 1.6, D + 0.01, -0.4 - L / 2 + 0.3 + k * (L - 0.6) / 3, 1.3, 0, '#9da2a8'));
  p.push(box(0.9, 0.08, 0.08, L / 2 + 0.05, 0.45, 0, '#3a3a3a'));
  p.push(cyl(0.05, 0.05, 0.4, L / 2 + 0.45, 0.25, 0, '#3a3a3a', 6));
  for (const sz of [-1, 1]) p.push(cyl(0.3, 0.3, 0.2, -0.4, 0.3, sz * (D / 2 + 0.12), '#1c1c1c', 10, { rx: Math.PI / 2 }));
  return merge(p);
}

/** Stapel kraamframes (buiten marktijd): buizen, planken en opgerolde zeilen op een karretje. */
function stackGeometry() {
  const p = [];
  p.push(box(3.9, 0.12, 1.1, 0, 0.22, 0, '#5d5f61'));
  for (const sx of [-1.6, 1.6]) for (const sz of [-0.45, 0.45]) p.push(cyl(0.1, 0.1, 0.08, sx, 0.1, sz, '#1c1c1c', 8, { rx: Math.PI / 2 }));
  for (let l = 0; l < 9; l++) for (let k = 0; k < 7; k++) p.push(box(3.8, 0.05, 0.05, 0.04 * (l % 2), 0.31 + l * 0.06, -0.45 + k * 0.15 + (l % 2) * 0.05, TUBE));
  for (let k = 0; k < 12; k++) p.push(box(3.7, 0.035, 0.32, 0.05 * (k % 2), 0.88 + k * 0.04, -0.33 + (k % 3) * 0.33, ['#b89466', '#a8845a'][k % 2]));
  for (let k = 0; k < 4; k++) p.push(cyl(0.14, 0.14, 1.0, -1.35 + k * 0.9, 1.5, 0, ['#e9e4d6', '#d23a2f', '#2f5fb8', '#2f9a4a'][k], 8, { rx: Math.PI / 2 }));
  for (const sx of [-1.9, 1.9]) for (const sz of [-0.5, 0.5]) p.push(box(0.04, 1.5, 0.04, sx, 0.95, sz, TUBE)); // spijlen van de kar
  return merge(p);
}

export const GOODS = Object.freeze({
  groente: goodsGroente, vis: goodsVis, kaas: goodsKaas, bloemen: goodsBloemen,
  brood: goodsBrood, noten: goodsNoten, textiel: goodsTextiel, huishoud: goodsHuishoud,
});
/** Alle geometrieën voor de markt-BatchedMesh, per sleutel ('goods:vis', 'truck:vis', 'van', 'trailer', 'stack'). */
export function batchGeometries() {
  const out = {};
  for (const [k, fn] of Object.entries(GOODS)) out[`goods:${k}`] = fn();
  out['truck:vis'] = truckGeometry('vis');
  out['truck:kaas'] = truckGeometry('kaas');
  out.van = vanGeometry();
  out.trailer = trailerGeometry();
  out.stack = stackGeometry();
  return out;
}
/** Kleuren voor busjes (instantiekleur op witte carrosserie). */
export const VAN_TINTS = Object.freeze(['#f4f4f4', '#f4f4f4', '#c8ccd0', '#2d4f8a', '#b8c9d8', '#8a1f24']);

// ---------- opschriften ----------
/** Kraamborden per soort (natuurgetrouw: zo heten ze op de Groninger markt in de volksmond; geen echte handelsnamen). */
export const BANNERS = Object.freeze({
  vis: ['VERSE VIS', 'VIS & KIBBELING', 'HOLLANDSE VIS', 'GEROOKTE PALING'],
  groente: ['GROENTE & FRUIT', 'AARDAPPELEN GROENTE FRUIT', 'VERS VAN HET LAND', 'EXOTISCH FRUIT'],
  kaas: ['BOERENKAAS', 'KAASHANDEL', 'OUDE GRONINGER KAAS'],
  bloemen: ['BLOEMEN & PLANTEN', 'BLOEMEN', 'KERSTSTERREN 3 VOOR 10'],
  brood: ['BROOD & BANKET', 'GRONINGER KOEK', 'VERSE STROOPWAFELS'],
  noten: ['NOTEN & ZUIDVRUCHTEN', 'SNOEP & DROP', 'NOTENBAR'],
  textiel: ['STOFFEN', 'MODE', 'SOKKEN 5 PAAR 10,-', 'FOURNITUREN'],
  huishoud: ['HUISHOUDELIJK', 'ALLES VOOR HET HUIS', 'BORSTELS & BEZEMS'],
});
export const BANNER_BG = Object.freeze({ vis: '#1f4f8f', groente: '#2f7d32', kaas: '#e2a52a', bloemen: '#b0306a', brood: '#8a4b1f', noten: '#6d4c41', textiel: '#5e2a84', huishoud: '#37474f' });
export const PRICES = Object.freeze({
  vis: ['KIBBELING 6,50', 'ZALM 100 GR 3,25', 'MAKREEL 2,95', 'GARNALEN 4,95'],
  groente: ['1 KILO 1,99', 'APPELS 2 KG 3,-', 'MANDARIJNEN 2,49', 'PREI 3 VOOR 2,-'],
  kaas: ['OUDE KAAS 1 KG 15,95', 'JONG BELEGEN 9,95', 'KOMIJN 12,50', '3 STUKS 10,-'],
  bloemen: ['BOS 5,-', '2 BOS 9,-', 'AMARYLLIS 3,95', 'HULST 2,50'],
  brood: ['KOEK 2,49', 'KRENTENBOLLEN 6 ST 3,-', 'STROOPWAFEL 1,50', 'MEERGRANEN 2,95'],
  noten: ['250 GR 3,95', 'DROP 500 GR 4,50', 'CASHEW 4,95', 'MIX 2,99'],
  textiel: ['METER 4,95', '3 VOOR 10,-', 'TRUI 15,-', 'SJAAL 7,50'],
  huishoud: ['ALLES 2,-', '3 VOOR 5,-', 'EMMER 2,50', 'BEZEM 6,95'],
});
export const ATLAS_COLS = 4, ATLAS_ROWS = 32;

/** Celindex per opschrift: { banner: {kind: [cell..]}, price: {kind: [cell..]}, list: [{text, bg, fg, kind}] }. */
export function signCells() {
  const list = [], banner = {}, price = {};
  for (const k of Object.keys(BANNERS)) {
    banner[k] = BANNERS[k].map((text) => (list.push({ text, bg: BANNER_BG[k], fg: '#ffffff', type: 'banner' }), list.length - 1));
    price[k] = PRICES[k].map((text) => (list.push({ text, bg: '#fbfbf5', fg: '#c0392b', type: 'price' }), list.length - 1));
  }
  return { banner, price, list };
}

/** Atlas (canvas) met alle opschriften: cellen van 256×64 px. */
export function signAtlas(list) {
  const cw = 256, ch = 64;
  const c = document.createElement('canvas');
  c.width = cw * ATLAS_COLS; c.height = ch * ATLAS_ROWS;
  const g = c.getContext('2d');
  list.forEach((s, i) => {
    const x = (i % ATLAS_COLS) * cw, y = Math.floor(i / ATLAS_COLS) * ch;
    g.fillStyle = s.bg; g.fillRect(x, y, cw, ch);
    if (s.type === 'price') { g.strokeStyle = '#2b2b2b'; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, cw - 4, ch - 4); }
    else { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x, y + ch - 7, cw, 3); g.fillRect(x, y + 4, cw, 3); }
    g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 40;
    do { g.font = `bold ${size}px "Arial Narrow", Arial, sans-serif`; size -= 2; } while (g.measureText(s.text).width > cw - 16 && size > 12);
    g.fillText(s.text, x + cw / 2, y + ch / 2 + 2);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Materiaal voor de opschriften: één InstancedMesh, per instantie een atlascel (attribuut aCell). */
export function signMaterial(map) {
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCell;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = vec2((mod(aCell, ${ATLAS_COLS}.0) + uv.x) / ${ATLAS_COLS}.0, 1.0 - (floor(aCell / ${ATLAS_COLS}.0) + 1.0 - uv.y) / ${ATLAS_ROWS}.0);`);
  };
  mat.customProgramCacheKey = () => 'markt-opschrift';
  return mat;
}

/** Lokale plekken (x, y, z, breedte, hoogte, kantelhoek om x) van het kraambord en de prijsbordjes. */
export const BANNER_AT = { stall: [0, 2.0, STALL_D / 2 + 0.16, 2.0, 0.42, 0], truck: [-0.65, 3.12, TRUCK_D / 2 + 1.1, 2.6, 0.5, 0] };
export const PRICE_AT = { stall: [[-1.1, TABLE_Y + 0.24, 0.93, 0.44, 0.11, -0.5], [0.9, TABLE_Y + 0.24, 0.93, 0.44, 0.11, -0.5]], truck: [[-2.2, 1.75, TRUCK_D / 2 + 0.44, 0.5, 0.125, -0.3]] };
