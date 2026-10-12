// Procedurele beeldvormen voor kunstwerken (lokaal: voorkant = +z, y omhoog, voet op y = 0). Vertexkleuren; geen uv.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ART_COLOURS = Object.freeze({
  brons: '#5b4a2e', steen: '#a9a49a', cortenstaal: '#7b4a2c', sokkel: '#9b978f', koper: '#4f8f7c',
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
const cyl = (r0, r1, h, seg, ...r) => part(new THREE.CylinderGeometry(r0, r1, h, seg), ...r);
const ball = (r, ...r2) => part(new THREE.SphereGeometry(r, 10, 8), ...r2);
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
export function plateGeometry(c, seed = 0) {
  const top = new THREE.Color().setHSL((seed * 0.9) % 1, 0.45, 0.5).getStyle();
  const bot = new THREE.Color().setHSL((seed * 0.9 + 0.35) % 1, 0.4, 0.4).getStyle();
  return merge([
    box(0.2, 0.5, 0.3, c.sokkel, [-1.1, 0.25, 0]), box(0.2, 0.5, 0.3, c.sokkel, [1.1, 0.25, 0]),
    box(3.0, 1.0, 0.12, top, [0, 1.5, 0]), box(3.0, 1.0, 0.12, bot, [0, 0.9, 0.001]),
  ]);
}

/**
 * Het Peerd van Ome Loeks (Jan de Baat, 1959): een bronzen paard op een lage plint, met Ome Loeks (pet, jas) erlangs.
 * Paard kijkt naar +z (lengte langs z); de man staat aan de rechterzijde (+x) naast de kop.
 */
export function peerdGeometry(c) {
  const b = c.beeld, out = [box(2.0, 0.22, 4.0, c.sokkel, [0.35, 0.11, 0.3])];
  const y0 = 0.22;
  // romp, borst en kruis
  out.push(ball(0.5, b, [0, y0 + 1.25, 0], [0, 0, 0], [0.62, 0.62, 1.35]));
  out.push(ball(0.4, b, [0, y0 + 1.3, 0.65], [0, 0, 0], [0.7, 0.85, 0.8]));
  out.push(ball(0.38, b, [0, y0 + 1.3, -0.65], [0, 0, 0], [0.8, 0.85, 0.85]));
  // benen
  for (const [x, z] of [[-0.2, 0.62], [0.2, 0.62], [-0.2, -0.65], [0.2, -0.65]]) {
    out.push(cyl(0.085, 0.06, 0.95, 7, b, [x, y0 + 0.55, z]), cyl(0.065, 0.075, 0.1, 7, c.sokkel, [x, y0 + 0.05, z]));
  }
  // hals, kop, manen, oren
  out.push(cyl(0.14, 0.25, 0.85, 8, b, [0, y0 + 1.75, 1.05], [0.75, 0, 0]));
  out.push(box(0.2, 0.22, 0.5, b, [0, y0 + 2.05, 1.5], [0.9, 0, 0]));
  out.push(box(0.05, 0.12, 0.05, b, [-0.07, y0 + 2.28, 1.3]), box(0.05, 0.12, 0.05, b, [0.07, y0 + 2.28, 1.3]));
  out.push(box(0.04, 0.12, 0.7, b, [0, y0 + 1.9, 0.88], [0.7, 0, 0]));
  // staart
  out.push(cyl(0.05, 0.02, 0.8, 6, b, [0, y0 + 1.0, -1.15], [-0.35, 0, 0]));
  // Ome Loeks: staat rechts naast het paard, kijkt naar +z, hand aan het halster
  out.push(...person(b, [0.95, y0, 1.15], { h: 1.72, cap: true, arm: 1 }));
  return merge(out);
}

/** Kies de geometrie bij een vormfamilie ('peerd' | 'statue' | 'bust' | 'sculpture' | 'installation' | 'plate'). */
export function artGeometry(shape, colours, seed = 0) {
  const c = { sokkel: colours.sokkel, beeld: colours.beeld };
  switch (shape) {
    case 'peerd': return peerdGeometry(c);
    case 'statue': return statueGeometry(c);
    case 'bust': return bustGeometry(c);
    case 'installation': return installationGeometry(c);
    case 'plate': return plateGeometry(c, seed);
    default: return sculptureGeometry(c, seed);
  }
}
