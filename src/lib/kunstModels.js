// Procedurele beeldvormen voor kunstwerken (lokaal: voorkant = +z, y omhoog, voet op y = 0). Vertexkleuren; geen uv.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ART_COLOURS = Object.freeze({
  brons: '#8a6a3b', steen: '#a9a49a', cortenstaal: '#7b4a2c', sokkel: '#9b978f', koper: '#4f8f7c',
});

/** Geometrie → niet-geïndexeerd, met vertexkleur, getransformeerd (pos, rotatie XYZ-euler, schaal). */
function part(geo, colour, [x, y, z] = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  const c = new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const box = (w, h, d, ...r) => part(new THREE.BoxGeometry(w, h, d), ...r);
const cyl = (r0, r1, h, seg, ...r) => part(new THREE.CylinderGeometry(r0, r1, h, Math.max(seg, 10)), ...r);
const ball = (r, ...r2) => part(new THREE.SphereGeometry(r, 14, 10), ...r2);
const merge = (parts) => mergeGeometries(parts);

/** Persoon (voeten op y0): benen, romp, hoofd; `cap` = pet. */
function person(c, [px, y0, pz], { h = 1.75, cap = false, rotY = 0, arm = 0 } = {}) {
  const k = h / 1.75, out = [];
  const at = (x, y, z) => [px + x * Math.cos(rotY) + z * Math.sin(rotY), y0 + y * k, pz - x * Math.sin(rotY) + z * Math.cos(rotY)];
  for (const s of [-1, 1]) out.push(cyl(0.085 * k, 0.07 * k, 0.85 * k, 7, c, at(s * 0.1, 0.43, 0)));
  out.push(cyl(0.2 * k, 0.17 * k, 0.65 * k, 8, c, at(0, 1.17, 0)));
  out.push(ball(0.115 * k, c, at(0, 1.62, 0)));
  for (const s of [-1, 1]) out.push(cyl(0.05 * k, 0.04 * k, 0.6 * k, 6, c, at(s * 0.26, 1.2, arm * s > 0 ? 0.15 : 0), [arm && s > 0 ? -0.9 : 0, 0, s * 0.08]));
  if (cap) out.push(cyl(0.125 * k, 0.12 * k, 0.07 * k, 8, c, at(0, 1.74, 0)), box(0.2 * k, 0.025 * k, 0.12 * k, c, at(0, 1.71, 0.12)));
  return out;
}

/** Standbeeld: sokkel + figuur (rok/jas, armen langs het lichaam, hoofd). */
export function statueGeometry(c) {
  return merge([
    box(0.95, 0.25, 0.95, c.sokkel, [0, 0.125, 0]), box(0.75, 0.85, 0.75, c.sokkel, [0, 0.675, 0]),
    ...person(c.beeld, [0, 1.1, 0], { h: 1.7 }),
  ]);
}

/** Buste: hoge sokkel, schouders en hoofd. */
export function bustGeometry(c) {
  return merge([
    box(0.7, 0.2, 0.7, c.sokkel, [0, 0.1, 0]), box(0.5, 1.0, 0.5, c.sokkel, [0, 0.7, 0]), box(0.6, 0.06, 0.6, c.sokkel, [0, 1.23, 0]),
    ball(0.28, c.beeld, [0, 1.46, 0], [0, 0, 0], [1.1, 0.8, 0.6]),
    cyl(0.07, 0.09, 0.14, 8, c.beeld, [0, 1.62, 0]),
    ball(0.12, c.beeld, [0, 1.76, 0], [0, 0, 0], [0.9, 1.15, 1]),
  ]);
}

/** Abstract beeld in drie varianten (seed 0..1). */
export function sculptureGeometry(c, seed = 0) {
  const v = Math.floor(seed * 3), m = c.beeld;
  if (v === 0) return merge([ // twee schuine platen op een lage voet
    box(1.1, 0.2, 1.1, c.sokkel, [0, 0.1, 0]),
    box(0.18, 2.3, 0.9, m, [-0.2, 1.3, 0], [0, 0, 0.12]), box(0.18, 1.8, 0.9, m, [0.25, 1.1, 0], [0, 0.3, -0.18]),
  ]);
  if (v === 1) return merge([ // bol op een zuil met ring
    cyl(0.14, 0.2, 1.3, 8, m, [0, 0.65, 0]), ball(0.5, m, [0, 1.75, 0]),
    part(new THREE.TorusGeometry(0.62, 0.05, 6, 20), m, [0, 1.75, 0], [Math.PI / 3, 0.4, 0]),
  ]);
  return merge([ // gestapelde, gedraaide blokken
    box(1.0, 0.2, 1.0, c.sokkel, [0, 0.1, 0]),
    box(0.8, 0.7, 0.8, m, [0, 0.55, 0]), box(0.65, 0.7, 0.65, m, [0, 1.25, 0], [0, 0.5, 0]), box(0.5, 0.7, 0.5, m, [0, 1.95, 0], [0, 1.0, 0]),
  ]);
}

/** Installatie: poort van twee staanders en een dwarsbalk met een bol eronder. */
export function installationGeometry(c) {
  const m = c.beeld;
  return merge([
    box(0.3, 3.0, 0.3, m, [-1.1, 1.5, 0]), box(0.3, 3.0, 0.3, m, [1.1, 1.5, 0]), box(2.5, 0.3, 0.35, m, [0, 3.0, 0]),
    ball(0.35, c.sokkel, [0, 1.3, 0]), box(0.2, 1.4, 0.2, m, [0, 2.2, 0]),
  ]);
}

/** Mozaïek/muurschildering: staande plaat 3 × 2 m op twee voeten, met een gekleurd vlak per helft. */
export function plateGeometry(c, seed = 0, wall = false) {
  const top = new THREE.Color().setHSL((seed * 0.9) % 1, 0.45, 0.5).getStyle();
  const bot = new THREE.Color().setHSL((seed * 0.9 + 0.35) % 1, 0.4, 0.4).getStyle();
  if (wall) { // aan de gevel: dun paneel op 1-3 m hoogte, achterkant op z = 0 (de gevel), geen voeten
    return merge([box(3.0, 1.0, 0.05, top, [0, 2.5, 0.025]), box(3.0, 1.0, 0.05, bot, [0, 1.5, 0.026])]);
  }
  return merge([
    box(0.2, 0.5, 0.3, c.sokkel, [-1.1, 0.25, 0]), box(0.2, 0.5, 0.3, c.sokkel, [1.1, 0.25, 0]),
    box(3.0, 1.0, 0.12, top, [0, 1.5, 0]), box(3.0, 1.0, 0.12, bot, [0, 0.9, 0.001]),
  ]);
}

/** Verplaats (en schaal) een rij onderdelen om de oorsprong; geeft dezelfde rij terug. */
function xf(parts, [x, y, z] = [0, 0, 0], k = 1) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(k, k, k));
  return parts.map((g) => g.applyMatrix4(m));
}

/** Cilinder tussen twee punten (taps: r0 bij a, r1 bij b). */
function between(a, bb, r0, r1, colour, seg = 10) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...bb), d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return cyl(r1, r0, len, seg, colour, A.clone().add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}

/** Gebogen paardenhals: kwadratische kromme van schoft naar nek, dikke voet, slanke kop, manen langs de bovenlijn. */
export function neckPoints(n = 6) {
  const P0 = [0, 1.45, 0.62], C = [0, 2.2, 0.72], P1 = [0, 2.1, 1.22], out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([0, u * u * P0[1] + 2 * u * t * C[1] + t * t * P1[1], u * u * P0[2] + 2 * u * t * C[2] + t * t * P1[2]]);
  }
  return out;
}
function neck(b) {
  const N = 8, pts = neckPoints(N), out = [];
  const rad = (i) => 0.27 - 0.13 * (i / N);
  for (let i = 0; i < N; i++) {
    out.push(between(pts[i], pts[i + 1], rad(i), rad(i + 1), b, 12));
    out.push(ball(rad(i + 1) * 0.97, b, pts[i + 1]));
    if (i > 0 && i < N - 1) out.push(between([0, pts[i][1] + rad(i) * 0.8, pts[i][2] - 0.05], [0, pts[i + 1][1] + rad(i + 1) * 0.8, pts[i + 1][2] - 0.05], 0.045, 0.045, b, 5)); // manen
  }
  return out;
}

/** Zacht gemodelleerd paard (voeten op y = 0, kijkt naar +z, ca. 2,4 m hoog): ellipsoïde romp, taps toelopende poten met knieën, boogvormige hals. */
function horseParts(b) {
  const out = [];
  out.push(ball(0.5, b, [0, 1.28, 0], [0, 0, 0], [0.62, 0.64, 1.4]));
  out.push(ball(0.42, b, [0, 1.33, 0.62], [0, 0, 0], [0.72, 0.9, 0.85]));   // borst
  out.push(ball(0.4, b, [0, 1.33, -0.62], [0, 0, 0], [0.8, 0.88, 0.9]));   // kruis
  for (const [x, z, f] of [[-0.2, 0.62, 1], [0.2, 0.62, 1], [-0.2, -0.65, -1], [0.2, -0.65, -1]]) {
    out.push(ball(0.15, b, [x, 1.0, z + f * 0.02], [0, 0, 0], [0.9, 1.4, 1.1]));   // schouder/dij
    out.push(cyl(0.09, 0.055, 0.6, 10, b, [x, 0.62, z]));                          // onderbeen
    out.push(ball(0.075, b, [x, 0.32, z]));                                         // koot
    out.push(cyl(0.06, 0.07, 0.3, 10, b, [x, 0.16, z]));
    out.push(cyl(0.085, 0.09, 0.07, 10, b, [x, 0.035, z]));                        // hoef
  }
  out.push(...neck(b));                                                            // gebogen hals
  out.push(ball(0.13, b, [0, 1.97, 1.44], [2.2, 0, 0], [0.85, 2.1, 1.0]));          // kop (langwerpig, neus omlaag)
  out.push(ball(0.085, b, [0, 1.77, 1.62], [2.2, 0, 0], [0.9, 1.2, 0.9]));          // neus
  out.push(cyl(0.008, 0.04, 0.15, 6, b, [-0.07, 2.27, 1.27], [0, 0, -0.12]), cyl(0.008, 0.04, 0.15, 6, b, [0.07, 2.27, 1.27], [0, 0, 0.12]));
  out.push(cyl(0.06, 0.025, 0.85, 8, b, [0, 0.98, -1.08], [-0.22, 0, 0]));          // staart
  return out;
}

/**
 * Het Peerd van Ome Loeks (Jan de Baat, 1959): een bronzen paard op een lage plint, met Ome Loeks (pet, jas) erlangs.
 * Paard kijkt naar +z (lengte langs z); de man staat aan de rechterzijde (+x) naast de kop.
 */
export function peerdGeometry(c) {
  const b = c.beeld, y0 = 0.22;
  return merge([box(2.0, y0, 4.0, c.sokkel, [0.35, y0 / 2, 0.3]), ...xf(horseParts(b), [0, y0, 0]), ...person(b, [0.95, y0, 1.15], { h: 1.72, cap: true, arm: 1 })]);
}

/** Veulen (Wladimir de Vries): klein paardje op een lage plint, kop wat omlaag. */
export function veulenGeometry(c) {
  return merge([box(1.1, 0.2, 1.8, c.sokkel, [0, 0.1, 0]), ...xf(horseParts(c.beeld), [0, 0.2, 0], 0.6)]);
}

/** Aletta Jacobs: borstbeeld van een vrouw met opgestoken haar (knot), hoge kraag en brede schouders op een hoge zuil. */
export function alettaGeometry(c) {
  const m = c.beeld;
  return merge([
    box(0.75, 0.2, 0.75, c.sokkel, [0, 0.1, 0]), box(0.5, 1.05, 0.5, c.sokkel, [0, 0.725, 0]), box(0.65, 0.07, 0.65, c.sokkel, [0, 1.285, 0]),
    ball(0.34, m, [0, 1.5, 0], [0, 0, 0], [1.15, 0.7, 0.62]),                 // schouders en borst
    cyl(0.08, 0.11, 0.2, 10, m, [0, 1.72, 0]),                                // hals
    part(new THREE.TorusGeometry(0.11, 0.035, 6, 14), m, [0, 1.68, 0.01], [Math.PI / 2, 0, 0]), // kraagrand
    ball(0.14, m, [0, 1.92, 0.01], [0, 0, 0], [0.88, 1.15, 0.95]),            // hoofd
    ball(0.15, m, [0, 1.98, -0.03], [0, 0, 0], [0.95, 0.85, 1.0]),            // haar
    ball(0.085, m, [0, 2.0, -0.17]),                                          // knot
  ]);
}

/** Carl von Rabenhaupt: hoge plint, staande 17e-eeuwse veldheer met breedgerande hoed, pluim, mantel en kommandostaf. */
export function rabenhauptGeometry(c) {
  const m = c.beeld, y0 = 2.0;
  return merge([
    box(1.3, 0.25, 1.3, c.sokkel, [0, 0.125, 0]), box(1.0, 1.6, 1.0, c.sokkel, [0, 1.05, 0]), box(1.2, 0.15, 1.2, c.sokkel, [0, 1.925, 0]),
    cyl(0.12, 0.14, 0.7, 8, m, [-0.1, y0 + 0.35, 0]), cyl(0.12, 0.14, 0.7, 8, m, [0.1, y0 + 0.35, 0.05]),  // laarzen
    cyl(0.2, 0.42, 0.95, 12, m, [0, y0 + 0.95, -0.03]),                      // mantel (klokvorm)
    cyl(0.2, 0.22, 0.5, 10, m, [0, y0 + 1.4, 0]),                           // bovenlijf
    ball(0.26, m, [0, y0 + 1.6, 0], [0, 0, 0], [1.1, 0.4, 0.7]),            // schouders/kraag
    ball(0.12, m, [0, y0 + 1.85, 0]),                                        // hoofd
    cyl(0.33, 0.33, 0.03, 14, m, [0, y0 + 1.93, 0]), cyl(0.14, 0.15, 0.17, 10, m, [0, y0 + 2.01, 0]), // hoed: rand en kroon
    box(0.03, 0.03, 0.4, m, [-0.14, y0 + 2.1, -0.15], [0.5, 0, 0.3]),       // pluim
    cyl(0.045, 0.04, 0.6, 7, m, [0.3, y0 + 1.3, 0.2], [-0.9, 0, -0.1]),     // arm met staf
    cyl(0.015, 0.015, 0.9, 5, m, [0.3, y0 + 1.55, 0.5], [-1.3, 0, 0]),      // staf
    cyl(0.045, 0.04, 0.5, 7, m, [-0.3, y0 + 1.2, 0.05], [0.5, 0, 0.9]),     // andere hand op de heup
  ]);
}

/** De Meeuw (Willem Valk): zeemeeuw met opgeheven kop op een lage zuil, vleugels dicht. */
export function meeuwGeometry(c) {
  const m = c.beeld;
  return merge([
    box(0.7, 0.2, 0.7, c.sokkel, [0, 0.1, 0]), cyl(0.2, 0.26, 0.9, 10, c.sokkel, [0, 0.65, 0]),
    ball(0.3, m, [0, 1.35, 0], [0, 0, 0], [0.7, 0.65, 1.35]),                // romp
    ball(0.12, m, [0, 1.72, 0.3], [0, 0, 0], [0.85, 1.0, 1.0]),              // kop
    cyl(0.008, 0.045, 0.22, 7, m, [0, 1.7, 0.5], [Math.PI / 2 + 0.2, 0, 0]),  // snavel
    ball(0.2, m, [-0.2, 1.38, -0.12], [0.08, 0.1, 0.15], [0.22, 0.6, 1.6]), ball(0.2, m, [0.2, 1.38, -0.12], [0.08, -0.1, -0.15], [0.22, 0.6, 1.6]), // vleugels langs de romp
    ball(0.15, m, [0, 1.34, -0.52], [0.15, 0, 0], [0.7, 0.2, 1.9]),         // staart
    between([0, 1.48, 0.12], [0, 1.68, 0.28], 0.12, 0.075, m, 8),          // hals
  ]);
}

/** Wuivend Riet: bundel dunne, licht gebogen halmen met pluimen van wisselende hoogte op een platte voet. */
export function rietGeometry(c) {
  const m = c.beeld, out = [box(1.4, 0.1, 1.4, c.sokkel, [0, 0.05, 0])];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.15 + (i % 3) * 0.17, h = 2.2 + ((i * 5) % 7) * 0.2, tilt = 0.06 + (i % 4) * 0.04;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    out.push(cyl(0.012, 0.022, h, 6, m, [x, 0.1 + h / 2, z], [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt]));
    out.push(ball(0.05, m, [x + Math.cos(a) * tilt * h * 0.5, 0.1 + h, z + Math.sin(a) * tilt * h * 0.5], [0, 0, 0], [0.7, 2.6, 0.7]));
  }
  return merge(out);
}

/**
 * Sint-Joris en de draak (Oswald Wenckebach, 1959, Martinikerkhof): oorlogsmonument, geen ruiter. Een lage, lange
 * natuurstenen blok (met reliëf van de draak in de voorkant, de 1940-1945-jaartallen) met een hoge, gebogen bronzen
 * Joris (patina) in een lange mantel, het hoofd gebogen, een zwaard met de punt naar beneden. Voorkant = +z.
 */
export function jorisGeometry(c) {
  const m = c.beeld, h0 = 1.25, k = 2.5 / 1.75, fx = 1.5;
  const relief = '#86827a';
  const out = [box(4.7, h0, 1.3, c.sokkel, [0, h0 / 2, 0]), box(4.8, 0.08, 1.4, c.sokkel, [0, h0 + 0.04, 0])];
  out.push(box(4.0, 0.42, 0.07, relief, [-0.2, 0.62, 0.66]), box(1.1, 0.22, 0.07, relief, [-1.9, 0.62, 0.66]));  // draak: lijf en staart
  out.push(ball(0.2, relief, [1.5, 0.68, 0.68], [0, 0, 0], [1.6, 1, 0.3]));                                    // kop van de draak
  for (const x of [-1.2, -0.5, 0.2, 0.9]) out.push(box(0.12, 0.3, 0.08, relief, [x, 0.9, 0.665], [0, 0, 0.35]));  // rugpennen
  const y0 = h0 + 0.08;
  out.push(...person(m, [fx, y0, 0], { h: 2.5 }));
  out.push(cyl(0.25, 0.37, 1.75, 10, m, [fx, y0 + 1.25, -0.04]));                                              // lange mantel
  out.push(ball(0.3, m, [fx, y0 + 2.0, -0.02], [0, 0, 0], [1.05, 0.5, 0.75]));                                  // schouders, capuchon
  out.push(ball(0.14 * k, m, [fx, y0 + 2.2, 0.1], [0, 0, 0], [0.8, 0.95, 0.9]));                               // gebogen hoofd
  out.push(between([fx + 0.2, y0 + 1.15, 0.12], [fx - 0.8, y0 + 0.02, 0.5], 0.025, 0.012, m, 6));              // zwaard, punt omlaag
  return merge(out);
}

/** Kies de geometrie bij een vormfamilie ('peerd' | 'statue' | 'bust' | 'sculpture' | 'installation' | 'plate'). */
export function artGeometry(shape, colours, seed = 0) {
  const c = { sokkel: colours.sokkel, beeld: colours.beeld };
  switch (shape) {
    case 'peerd': return peerdGeometry(c);
    case 'aletta': return alettaGeometry(c);
    case 'rabenhaupt': return rabenhauptGeometry(c);
    case 'meeuw': return meeuwGeometry(c);
    case 'veulen': return veulenGeometry(c);
    case 'joris': return jorisGeometry(c);
    case 'riet': return rietGeometry(c);
    case 'wallplate': return plateGeometry(c, seed, true);
    case 'statue': return statueGeometry(c);
    case 'bust': return bustGeometry(c);
    case 'installation': return installationGeometry(c);
    case 'plate': return plateGeometry(c, seed);
    default: return sculptureGeometry(c, seed);
  }
}
