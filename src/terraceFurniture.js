// Terrasmeubilair met meer detail (cf. leuven.site): bistrostoel met spijlen, rieten stoel, aluminium draadstoel,
// ronde bistrotafel met voetkruis, vierkante tafel, vierkante en ronde parasol met baleinen, rand en voet,
// plantenbak met struiken en bloemen, windscherm met frame, terrasverwarmer.
// Alles is vertexkleur-geometrie; attribuut `tint` (0..1) = aandeel van de instantiekleur (merkkleur van de zaak) en
// `glow` = 1 voor de brandkop van de heaters. Puur geometrie: geen DOM, geen texturen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Parasoldoeken en stoelen per zaak: crème, bordeaux, antraciet, flessengroen, marine. */
export const PARASOL_COLORS = ['#efe4c6', '#8e2626', '#3a3a3c', '#2c6440', '#283c66'];
export const SET_STYLES = 3;
/** Stijl van een set uit de zaakkleur-index: bistro (zwart/spijlen), riet, aluminium; zelfde zaak = zelfde stijl. */
export const styleOf = (tint) => ((tint % SET_STYLES) + SET_STYLES) % SET_STYLES;

const IRON = '#26262a', ALU = '#c4c8cb', WOOD = '#8a6a3c', RIET = '#a4814c';

export function piece(geo, color, extra = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const col = new THREE.Color(color), n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const name of ['tint', 'glow']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n).fill(extra[name] ?? 0), 1));
  g.deleteAttribute('uv');
  return g;
}
export const pbox = (w, h, d, x, y, z, color, extra) => piece(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, extra);
export const pcyl = (rt, rb, h, x, y, z, color, seg = 8, extra) => piece(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z), color, extra);
const pball = (r, x, y, z, color, sy = 1) => piece(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), color);

/** Staaf van punt a naar b (dunne cilinder), voor baleinen en stoelframes. */
export function rod(a, b, r, color, extra, seg = 4) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va), len = dir.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const m = va.add(vb).multiplyScalar(0.5);
  return piece(g.translate(m.x, m.y, m.z), color, extra);
}

/** Zet onderdelen op afstand r van het midden (stoel met de rug naar buiten), kijkend naar richting a (rad, 0 = +z). */
function seatAt(parts, r, a) {
  for (const g of parts) { g.translate(0, 0, -r); g.rotateY(a); }
  return parts;
}

/** Bistrostoel: houten zitting, vier poten, rugleuning met bovenregel en spijlen. `t` = aandeel merkkleur. */
function bistroChair(t) {
  const f = { tint: t }, c = '#2a2a2c';
  const parts = [pbox(0.42, 0.04, 0.4, 0, 0.45, 0, '#9c7444'), pbox(0.43, 0.02, 0.02, 0, 0.42, 0.2, c, f)];
  for (const sx of [-1, 1]) {
    parts.push(rod([sx * 0.19, 0, 0.18], [sx * 0.2, 0.44, 0.19], 0.012, c, f)); // voorpoten
    parts.push(rod([sx * 0.19, 0, -0.26], [sx * 0.19, 0.46, -0.19], 0.012, c, f)); // achterpoten (schuin)
    parts.push(rod([sx * 0.19, 0.46, -0.19], [sx * 0.19, 0.95, -0.24], 0.012, c, f)); // stijlen
  }
  parts.push(pbox(0.4, 0.04, 0.02, 0, 0.95, -0.24, c, f), pbox(0.38, 0.02, 0.02, 0, 0.62, -0.215, c, f));
  for (let i = 0; i < 5; i++) parts.push(rod([-0.15 + i * 0.075, 0.63, -0.22], [-0.15 + i * 0.075, 0.94, -0.24], 0.007, c, f)); // spijlen
  return parts;
}

/** Rieten stoel: mandvormige zitting met opstaande rand, hoge ronde rug, armleuningen, houten poten. */
function wickerChair() {
  const parts = [pbox(0.48, 0.08, 0.46, 0, 0.42, 0, RIET), pbox(0.5, 0.2, 0.04, 0, 0.34, 0.22, '#8f6f3c')];
  for (const sx of [-1, 1]) {
    parts.push(pbox(0.04, 0.04, 0.4, sx * 0.24, 0.62, 0.0, '#8f6f3c'));             // armleuning
    parts.push(pbox(0.04, 0.2, 0.04, sx * 0.24, 0.5, 0.17, '#6f5430'));
    parts.push(rod([sx * 0.2, 0, 0.18], [sx * 0.21, 0.4, 0.2], 0.018, '#6f5430'), rod([sx * 0.2, 0, -0.18], [sx * 0.21, 0.4, -0.2], 0.018, '#6f5430'));
  }
  const back = new THREE.CylinderGeometry(0.27, 0.27, 0.55, 10, 1, true, Math.PI * 0.9, Math.PI * 1.2).rotateY(Math.PI).translate(0, 0.72, -0.05);
  parts.push(piece(back, RIET));
  parts.push(pbox(0.5, 0.04, 0.04, 0, 0.99, -0.28, '#8f6f3c'));
  return parts;
}

/** Aluminium draadstoel: dunne buisframe, dun zitvlak en een rug van horizontale staafjes. */
function wireChair(t) {
  const f = { tint: t }, parts = [pbox(0.42, 0.025, 0.4, 0, 0.45, 0, ALU, f)];
  for (const sx of [-1, 1]) {
    parts.push(rod([sx * 0.2, 0, 0.19], [sx * 0.2, 0.45, 0.19], 0.01, ALU), rod([sx * 0.2, 0, -0.2], [sx * 0.2, 0.9, -0.22], 0.01, ALU));
    parts.push(rod([sx * 0.2, 0, 0.19], [sx * 0.2, 0, -0.2], 0.008, ALU));
  }
  for (let i = 0; i < 4; i++) parts.push(rod([-0.2, 0.58 + i * 0.1, -0.21 - i * 0.003], [0.2, 0.58 + i * 0.1, -0.21 - i * 0.003], 0.007, ALU, f));
  return parts;
}

function chairFor(style) {
  return style === 0 ? bistroChair(0.85) : style === 1 ? wickerChair() : wireChair(0.7);
}

/** Tafel (voet op 0): rond met voetkruis (stijl 0 en 2) of vierkant met vier poten (stijl 1). */
function tableFor(style) {
  if (style === 1) {
    const parts = [pbox(0.8, 0.04, 0.8, 0, 0.74, 0, '#c9b48a'), pbox(0.8, 0.05, 0.02, 0, 0.7, 0.39, WOOD), pbox(0.8, 0.05, 0.02, 0, 0.7, -0.39, WOOD)];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(pbox(0.05, 0.72, 0.05, sx * 0.34, 0.36, sz * 0.34, '#5a4630'));
    return parts;
  }
  const top = style === 0 ? '#e8e4dc' : '#d9dcdc';
  return [
    pcyl(0.38, 0.38, 0.035, 0, 0.74, 0, top, 14), pcyl(0.4, 0.4, 0.015, 0, 0.72, 0, '#2a2a2c', 14),
    pcyl(0.03, 0.03, 0.7, 0, 0.36, 0, '#2a2a2c', 6),
    pcyl(0.2, 0.22, 0.03, 0, 0.015, 0, '#2a2a2c', 10),
    rod([-0.24, 0.015, 0], [0.24, 0.015, 0], 0.02, '#2a2a2c'), rod([0, 0.015, -0.24], [0, 0.015, 0.24], 0.02, '#2a2a2c'),
  ];
}

/**
 * Parasol (voet 0): mast, voet, doek met rand (tint 1 = merkkleur) en baleinen. Vierkant (2,2 m, hoek-baleinen) of rond (R = 1,25 m, 8 baleinen).
 */
function parasol(round) {
  const parts = [
    pcyl(0.03, 0.03, 2.5, 0, 1.25, 0, '#d8d8d4', 6),
    pcyl(0.07, 0.07, 0.14, 0, 2.82, 0, '#d8d8d4', 6),                   // topknop
    pcyl(0.3, 0.34, 0.07, 0, 0.035, 0, '#4a4a4c', 10),                  // voet
    pbox(0.7, 0.05, 0.12, 0, 0.09, 0, '#5a5a5c'), pbox(0.12, 0.05, 0.7, 0, 0.09, 0, '#5a5a5c'), // kruisvoet
  ];
  const baseY = 2.18, topY = 2.78, tint = { tint: 1 };
  if (round) {
    const R = 1.25;
    parts.push(piece(new THREE.ConeGeometry(R, topY - baseY, 12, 1, true).translate(0, (topY + baseY) / 2, 0), '#ffffff', tint));
    parts.push(piece(new THREE.CylinderGeometry(R, R, 0.16, 12, 1, true).translate(0, baseY - 0.08, 0), '#f1f1f1', tint)); // rand
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      parts.push(rod([0, topY, 0], [Math.sin(a) * R, baseY, Math.cos(a) * R], 0.012, '#6a6a6c'));
    }
  } else {
    const H = 1.1, rc = H * Math.SQRT2;
    parts.push(piece(new THREE.ConeGeometry(rc, topY - baseY, 4, 1, true).rotateY(Math.PI / 4).translate(0, (topY + baseY) / 2, 0), '#ffffff', tint));
    parts.push(piece(new THREE.CylinderGeometry(rc, rc, 0.16, 4, 1, true).rotateY(Math.PI / 4).translate(0, baseY - 0.08, 0), '#f1f1f1', tint)); // rand
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push(rod([0, topY, 0], [sx * H, baseY, sz * H], 0.014, '#6a6a6c'));
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) parts.push(rod([0, topY, 0], [sx * H, baseY, sz * H], 0.01, '#6a6a6c'));
  }
  return parts;
}

/**
 * Terrasset (lokaal, voetpunt 0) in een van SET_STYLES stijlen: parasol (doek getint), tafel en vier stoelen.
 * Stijl 0: ronde tafel + bistrostoelen + vierkante parasol; 1: vierkante tafel + rieten stoelen + ronde parasol;
 * 2: ronde tafel + aluminium draadstoelen + vierkante parasol.
 */
export function terraceSetGeometry(style = 0, setSize = 2.0) {
  const parts = [...parasol(style === 1), ...tableFor(style)];
  for (let k = 0; k < 4; k++) parts.push(...seatAt(chairFor(style), setSize / 2 - 0.32, k * Math.PI / 2));
  return mergeGeometries(parts);
}

function place(parts, x, y, z, rot, out) {
  (out.items ??= []).push([out.length, parts.length, x, y, z]); // per terrasdeel: welke geometrieën (omrijden, market.js)
  for (const g of parts) { g.rotateY(rot); g.translate(x, y, z); out.push(g); }
}

/** Samengevoegd + per deel (in plaatsingsvolgorde) het hoekpuntbereik en voetpunt: geometry.userData.itemRanges = [[start, count, [x,y,z]]]. */
export function mergeWithRanges(out) {
  if (!out.length) return null;
  const geo = mergeGeometries(out);
  const starts = []; let v = 0;
  for (const g of out) { starts.push(v); v += g.attributes.position.count; }
  geo.userData.itemRanges = (out.items ?? []).map(([k, n, x, y, z]) => [starts[k], (k + n < out.length ? starts[k + n] : v) - starts[k], [x, y, z]]);
  return geo;
}

const hashN = (i) => { let h = Math.imul(i + 1, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/** Plantenbak (lokaal, 1,6 x 0,5 m): houten/stenen bak met rand, struiken van bolletjes en bloemen. */
function planterParts(seed) {
  const parts = [pbox(1.6, 0.46, 0.5, 0, 0.23, 0, '#5b5650'), pbox(1.66, 0.05, 0.56, 0, 0.48, 0, '#6a655e'), pbox(1.5, 0.04, 0.4, 0, 0.5, 0, '#3a2f26')];
  const greens = ['#3f7a35', '#4f8f3c', '#2f6a30'];
  for (let i = 0; i < 6; i++) {
    const x = -0.6 + i * 0.24, r = 0.17 + 0.07 * hashN(seed * 7 + i);
    parts.push(pball(r, x, 0.52 + r * 0.8, (hashN(seed * 3 + i) - 0.5) * 0.12, greens[i % 3], 1.15));
  }
  const bloom = ['#e8c93a', '#d9577a', '#f2eee6'];
  for (let i = 0; i < 7; i++) parts.push(pball(0.045, -0.65 + i * 0.21 + (hashN(seed + i) - 0.5) * 0.08, 0.84 + hashN(seed * 5 + i) * 0.1, (hashN(seed * 11 + i) - 0.5) * 0.25, bloom[(i + seed) % 3]));
  return parts;
}

/** Alle losse terrasdelen in wereldcoördinaten samengevoegd: bistrotafels, windschermen, plantenbakken, heaters. */
export function terraceDecorGeometry({ bistros = [], screens = [], planters = [], heaters = [] }, yAt) {
  if (typeof yAt !== 'function') throw new Error('terraceDecorGeometry: yAt (grondhoogte, surfaceY) is verplicht');
  const out = [];
  bistros.forEach((b, i) => {
    const style = styleOf(Math.floor(hashN(Math.round(b.x) * 31 + Math.round(b.z)) * 3));
    const chair = () => (style === 1 ? wickerChair() : style === 0 ? bistroChair(0) : wireChair(0));
    const tint = style === 0 ? '#e8e4dc' : '#d9dcdc';
    place([
      pcyl(0.3, 0.3, 0.03, 0, 0.74, 0, tint, 12), pcyl(0.31, 0.31, 0.012, 0, 0.72, 0, '#2a2a2a', 12), pcyl(0.03, 0.03, 0.72, 0, 0.36, 0, '#2a2a2a', 6),
      pcyl(0.17, 0.2, 0.025, 0, 0.0125, 0, '#2a2a2a', 8),
      ...seatAt(chair(), 0.55, -Math.PI / 2), ...seatAt(chair(), 0.55, Math.PI / 2),
    ], b.x, yAt(b.x, b.z), b.z, b.rot, out);
  });
  for (const s of screens) {
    const n = Math.max(1, Math.round(s.len / 1.4)), glass = '#9db6bf';
    const parts = [
      pbox(s.len, 0.45, 0.32, 0, 0.225, 0, '#5b5650'), pbox(s.len + 0.04, 0.04, 0.36, 0, 0.47, 0, '#6a655e'), // bak met rand
      pbox(s.len - 0.1, 0.22, 0.26, 0, 0.58, 0, '#3f7a35'),                                                     // groen
      pbox(s.len - 0.06, 0.64, 0.015, 0, 0.99, -0.12, glass),                                                   // glas
      pbox(s.len, 0.035, 0.04, 0, 1.33, -0.12, '#2e2e2e'), pbox(s.len, 0.03, 0.04, 0, 0.66, -0.12, '#2e2e2e'), // bovenregel, onderregel
    ];
    for (let k = 0; k <= n; k++) parts.push(pbox(0.04, 0.7, 0.05, -s.len / 2 + 0.03 + (k * (s.len - 0.06)) / n, 0.99, -0.12, '#2e2e2e')); // stijlen
    place(parts, s.x, yAt(s.x, s.z), s.z, s.rot, out);
  }
  planters.forEach((p, i) => place(planterParts(i), p.x, yAt(p.x, p.z), p.z, p.rot, out));
  for (const h of heaters) {
    place([
      pcyl(0.22, 0.25, 0.08, 0, 0.04, 0, '#3a3a3a', 10),
      pcyl(0.04, 0.04, 2.0, 0, 1.0, 0, '#9a9a9a', 8),
      pcyl(0.1, 0.12, 0.35, 0, 2.0, 0, '#ff9a4a', 8, { glow: 1 }),   // brandkop
      pcyl(0.42, 0.08, 0.12, 0, 2.25, 0, '#9a9a9a', 12),             // reflectorkap
      pcyl(0.1, 0.1, 0.5, 0.0, 0.33, 0, '#2e2e2e', 8),               // gasfleshuls onderaan
    ], h.x, yAt(h.x, h.z), h.z, 0, out);
  }
  return mergeWithRanges(out);
}
