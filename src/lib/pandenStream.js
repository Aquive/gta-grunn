// Gebakken panden streamen per afstand (perf-ronde; src/panden.js tekent): welke GLB's moeten nu geladen zijn, in
// welke volgorde, en welke mogen weg. Puur, zonder three, getest in tests/pandenStream.test.js.
//
// LOD: binnen lodRadius het gebakken model, daarbuiten de BAG-schil met de generatorgevel (die staat er altijd, het
// model staat er een paar cm vóór; lib/panden.js fitShells drukt de schil al bij het laden onder álle modellen, ook
// de nog niet geladen). Hoge panden (Martinitoren, Aa-kerk, Stadhuis) zie je van ver: hun straal groeit met de hoogte.
// Uitladen pas voorbij lodRadius × HYSTERESE, zodat heen-en-weer lopen op de grens niet steeds laadt en weggooit.
import { partMatrix, applyMatrix } from './panden.js';

/** m: model binnen deze afstand (camera ↔ rand van het pand, xz). */
export const LOD_BASE = 300;
/** m extra straal per m bouwhoogte boven LOD_TALL: een toren van 97 m blijft tot ~1,4 km zichtbaar. */
export const LOD_PER_M = 14;
export const LOD_TALL = 18;
export const LOD_MAX = 1600;
export const HYSTERESE = 1.3;
/** m: bij het laden (vóór "Klaar") wachten op alles binnen deze afstand van de spawn; de rest stroomt daarna. */
export const PRELOAD_R = 200;

/**
 * Omhullende van een pand in de wereld (xz-cirkel + hoogste punt) uit de knoopmaten (index: node.box, of de echte
 * prims). Zonder maten: anker ± halve gevelbreedte, 20 m hoog.
 * @returns {{ x: number, z: number, r: number, top: number }}
 */
export function pandBounds(placement, glb) {
  const pts = [];
  let top = 0;
  for (const deel of placement.delen) {
    const node = glb?.nodes?.find((n) => n.name === deel.knoop);
    const box = node?.box ?? (node?.prims?.length ? boxOf(node) : null);
    const m = partMatrix(deel, 0);
    if (box) {
      for (const x of [box[0], box[3]]) for (const z of [box[2], box[5]]) { const p = applyMatrix(m, [x, 0, z]); pts.push([p[0], p[2]]); }
      top = Math.max(top, box[4]);
    } else {
      const h = deel.breedte / 2;
      for (const x of [-h, h]) { const p = applyMatrix(m, [x, 0, 0]); pts.push([p[0], p[2]]); }
      top = Math.max(top, 20);
    }
  }
  if (!pts.length) return { x: 0, z: 0, r: 0, top };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  let r = 0;
  for (const [px, pz] of pts) r = Math.max(r, Math.hypot(px - x, pz - z));
  return { x, z, r, top };
}

function boxOf(node) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const { positions: P } of node.prims) for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i + k]); hi[k] = Math.max(hi[k], P[i + k]); }
  return [...lo, ...hi];
}

/** LOD-straal (m) van een pand met hoogste punt `top` (m boven de voet). */
export function lodRadius(top, { base = LOD_BASE, perM = LOD_PER_M, tall = LOD_TALL, max = LOD_MAX } = {}) {
  return Math.min(max, base + Math.max(0, top - tall) * perM);
}

/** Afstand (m, xz) van (x, z) tot de rand van het pand (0 erbinnen). */
export function pandDistance(item, x, z) {
  return Math.max(0, Math.hypot(item.x - x, item.z - z) - item.r);
}

/**
 * Plan voor deze stand: `load` = panden die geladen moeten worden en het nog niet zijn (dichtstbij eerst, gemeten als
 * fractie van de eigen straal zodat een toren op 600 m vóór een gevel op 290 m kan komen), `drop` = geladen panden
 * voorbij hun straal × HYSTERESE.
 * @param {{id: any, x: number, z: number, r: number, lodR: number}[]} items
 * @param {{x: number, z: number}} cam
 * @param {(id) => 'none'|'loading'|'loaded'} stateOf
 */
export function streamPlan(items, cam, stateOf, { hysterese = HYSTERESE } = {}) {
  const load = [], drop = [];
  for (const it of items) {
    const d = pandDistance(it, cam.x, cam.z), st = stateOf(it.id);
    if (st === 'none' && d <= it.lodR) load.push([d / it.lodR, it.id]);
    else if (st === 'loaded' && d > it.lodR * hysterese) drop.push(it.id);
  }
  load.sort((a, b) => a[0] - b[0]);
  return { load: load.map((e) => e[1]), drop };
}

/** Panden die vóór "Klaar" geladen moeten zijn: binnen min(PRELOAD_R, eigen straal) van de spawn. */
export function preloadSet(items, x, z, r = PRELOAD_R) {
  return items.filter((it) => pandDistance(it, x, z) <= Math.min(r, it.lodR)).map((it) => it.id);
}

/**
 * Toevoegen aan de BatchedMeshes bundelen (elke toevoeging = de statische zonneschaduw opnieuw tekenen): direct als
 * iets in de wachtrij dichterbij dan `near` m ligt, anders als het oudste item `wait` s wacht.
 */
export function shouldFlush(queue, cam, now, { near = 150, wait = 1.5 } = {}) {
  if (!queue.length) return false;
  if (queue.some((q) => pandDistance(q.item, cam.x, cam.z) < near)) return true;
  return now - Math.min(...queue.map((q) => q.at)) >= wait;
}
