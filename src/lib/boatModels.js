// Geometrie van de boten (three, geen scène): rondvaartboot, bootje van de speler, roeiboot met roeiers en riemen.
// Alles met vertexkleuren, niet-geïndexeerd, zodat src/boten.js ze in één BatchedMesh zet (+1 draw call voor alle boten).
// Lokale assen: rondvaartboot en bootje: boeg naar +x, y = omhoog vanaf de waterlijn, z = dwars. Roeiboot (bronframe,
// leuven.site rowing.ts): langs de boot is z, de boeg ligt op −z, x = dwars, y = omhoog vanaf de waterlijn.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
const box = (w, h, d, x, y, z, color) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color); // y = midden
const merge = (parts) => mergeGeometries(parts, false);

/** Romp als uitgetrokken plattegrond (Shape in x, z') van y0 tot y0 + h. */
function slab(shape, y0, h, color, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); // Shape-y → −z, extrusie → +y
  g.translate(0, y0, 0);
  return paint(g, color);
}
/** Spits toelopende romp: lengte L (x van −L/2 tot +L/2), breedte B, met afgeronde spiegel. */
function hullShape(L, B, scale = 1, tip = 0.5) {
  const l = (L / 2) * scale, b = (B / 2) * scale, s = new THREE.Shape();
  s.moveTo(-l, -b * 0.92);
  s.lineTo(l * 0.18, -b);
  s.quadraticCurveTo(l * 0.72, -b * 0.96, l, 0);
  s.quadraticCurveTo(l * 0.72, b * 0.96, l * 0.18, b);
  s.lineTo(-l, b * 0.92);
  s.closePath();
  void tip;
  return s;
}

export const TOUR_STYLES = [
  { hull: '#1c3557', band: '#f3f1ea', glass: '#86abc0', roof: '#eceff0', trim: '#c8a24a' },
  { hull: '#264d46', band: '#efece2', glass: '#8fb6bd', roof: '#e6e9e4', trim: '#c8a24a' },
];

/** Rondvaartboot (glazen kap zoals de Groningse grachtenboten), 15 m × 3 m, hoogte 1,55 m boven de waterlijn. */
export function tourBoatGeometry(style = TOUR_STYLES[0]) {
  const parts = [];
  parts.push(slab(hullShape(15, 3.0), -0.4, 0.62, style.hull));
  parts.push(slab(hullShape(15, 3.0, 0.995), 0.22, 0.4, style.band));
  parts.push(slab(hullShape(14.2, 2.7, 0.95), 0.62, 0.05, '#7d6446')); // dek
  // kap: glaswanden tussen de stijlen, laag dak erboven (in de echte rondvaartboten past de kap onder de bruggen: 1,55 m)
  const x0 = -5.6, x1 = 4.6, w = 1.35;
  parts.push(box(x1 - x0, 0.78, 0.05, (x0 + x1) / 2, 1.06, w, style.glass), box(x1 - x0, 0.78, 0.05, (x0 + x1) / 2, 1.06, -w, style.glass));
  parts.push(box(0.05, 0.78, 2 * w, x1, 1.06, 0, style.glass), box(0.05, 0.78, 2 * w, x0, 1.06, 0, style.glass));
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 7) for (const z of [-w, w]) parts.push(box(0.09, 0.8, 0.09, x, 1.06, z, style.band));
  parts.push(box(x1 - x0 + 0.5, 0.08, 2 * w + 0.35, (x0 + x1) / 2 + 0.05, 1.49, 0, style.roof));
  parts.push(box(x1 - x0 + 0.55, 0.05, 0.1, (x0 + x1) / 2 + 0.05, 1.43, w + 0.12, style.trim)); // sierlijst
  parts.push(box(x1 - x0 + 0.55, 0.05, 0.1, (x0 + x1) / 2 + 0.05, 1.43, -w - 0.12, style.trim));
  // stuurstand voor de kap en zitbanken in de kap (donker)
  parts.push(box(0.5, 0.5, 0.9, 5.3, 0.92, 0, style.band), box(0.06, 0.3, 0.9, 5.05, 1.32, 0, style.glass));
  for (const x of [-4, -2, 0, 2]) for (const z of [-0.55, 0.55]) parts.push(box(1.1, 0.4, 0.45, x, 0.9, z, '#3a4a5c'));
  parts.push(box(0.5, 0.12, 0.5, -7.1, 0.8, 0, '#2a2a2c')); // kajuitdeur-schaduw/trapje bij de spiegel
  return merge(parts);
}

/** Elektrisch bootje van de speler: open sloep met windscherm, 6,2 m × 2,2 m. */
export function launchGeometry() {
  const parts = [];
  parts.push(slab(hullShape(6.2, 2.2), -0.3, 0.55, '#f2f2ee'));
  parts.push(slab(hullShape(6.2, 2.2, 0.99), 0.1, 0.12, '#1f7c8a')); // sierstrook
  parts.push(slab(hullShape(5.6, 1.8, 0.96), 0.25, 0.06, '#a4784a')); // houten dek
  parts.push(box(0.8, 0.5, 1.2, 0.6, 0.52, 0, '#f2f2ee'), box(0.06, 0.45, 1.25, 0.15, 0.98, 0, '#9fc2cf')); // console + windscherm
  for (const z of [-0.7, 0.7]) parts.push(box(0.9, 0.3, 0.4, -1.4, 0.45, z, '#e6dcc6'), box(0.9, 0.3, 0.4, -2.3, 0.45, z, '#e6dcc6')); // banken
  parts.push(box(0.25, 0.3, 0.3, -3.0, 0.5, 0, '#2a2a2c')); // buitenboordmotor
  return merge(parts);
}

// --- roeiboot (bronframe) ---
/** Dubbel twee: smalle romp met dek, riggers en een stuurspits; ±4,1 m op de z-as, boeg −z. */
export function sculHullGeometry() {
  const s = new THREE.Shape(); // X = dwars, Y = langs (Y → −z: boeg bij Y > 0)
  s.moveTo(0, 4.1);
  s.quadraticCurveTo(0.26, 2.6, 0.27, 0);
  s.quadraticCurveTo(0.24, -3.0, 0.1, -4.1);
  s.quadraticCurveTo(0, -4.2, -0.1, -4.1);
  s.quadraticCurveTo(-0.24, -3.0, -0.27, 0);
  s.quadraticCurveTo(-0.26, 2.6, 0, 4.1);
  const parts = [slab(s, -0.07, 0.2, '#f1efe6')];
  const deck = new THREE.Shape();
  deck.moveTo(0, 3.7); deck.quadraticCurveTo(0.14, 2.4, 0.15, 0); deck.quadraticCurveTo(0.13, -2.8, 0.05, -3.7);
  deck.quadraticCurveTo(-0.13, -2.8, -0.15, 0); deck.quadraticCurveTo(-0.14, 2.4, 0, 3.7);
  parts.push(slab(deck, 0.12, 0.03, '#2d5fa8'));
  for (const z of [-0.87, 0.87]) { // rigger: dwarsbalk en schuine steun naar de dol
    parts.push(box(1.62, 0.025, 0.05, 0, 0.42, z + 0.105, '#8d939b'));
    for (const side of [-1, 1]) parts.push(box(0.04, 0.3, 0.04, 0.744 * side, 0.32, z + 0.105, '#8d939b'));
  }
  parts.push(box(0.05, 0.05, 0.4, 0, 0.18, -3.9, '#d6382c')); // boegbal
  return merge(parts);
}
export const seatGeometry = () => merge([box(0.3, 0.04, 0.26, 0, 0, 0, '#2d2d30')]);
/** Roeier (rechtop vanaf het zitvlak, kijkt naar +z / de achtersteven): romp + hoofd, draait om de heup. */
export function rowerGeometry(shirt = '#c8281e') {
  const parts = [];
  parts.push(box(0.34, 0.5, 0.2, 0, 0.31, 0, shirt), box(0.36, 0.14, 0.22, 0, 0.1, 0, '#1a1c20')); // romp + korte broek
  parts.push(paint(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 0.66, 0), '#e0b090'));
  parts.push(paint(new THREE.SphereGeometry(0.115, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.69, 0), '#3a2c20'));
  for (const side of [-1, 1]) parts.push(box(0.16, 0.12, 0.5, side * 0.12, -0.04, -0.28, '#1a1c20')); // dijen naar voren
  return merge(parts);
}
/** Eenheidsstaaf langs +x (lengte 1, doorsnede 0,07): armen van de roeiers; verschaald door de aanroeper. */
export const limbGeometry = () => merge([box(1, 0.07, 0.07, 0.5, 0, 0, '#d9a07d')]);
/** Riem: schacht van x = −0,608 (greep) tot 1,896 (blad), blad een vlakke plaat. */
export function oarGeometry(blade = '#c8281e') {
  return merge([
    box(2.5, 0.045, 0.045, 0.644, 0, 0, '#ecebe4'),
    box(0.46, 0.2, 0.014, 1.66, 0, 0, blade),
    box(0.3, 0.07, 0.07, -0.45, 0, 0, '#1a1c20'),
  ]);
}

/** Matrix voor een staaf (limbGeometry, lengte langs +x) van punt a naar punt b. */
export function limbMatrix(a, b, thickness, out = new THREE.Matrix4()) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz) || 1e-6;
  const x = new THREE.Vector3(dx / len, dy / len, dz / len);
  const up = Math.abs(x.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const z = new THREE.Vector3().crossVectors(x, up).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  out.makeBasis(x.multiplyScalar(len), y.multiplyScalar(thickness), z.multiplyScalar(thickness));
  out.setPosition(a);
  return out;
}
