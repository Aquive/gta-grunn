// Lantaarntype per plek (puur): welk model en welke lichtkleur een lantaarn krijgt uit de straatsoort (OSM `highway` van de
// dichtstbijzijnde rijweg) en of hij binnen de Diepenring staat. Zie docs/lantaarns.md voor wat gezien en wat geschat is.
//   classic  binnenstad (binnen de Diepenring, ook de kades): zwarte mast met glazen cilinder en schijfkap, warm 2500 K
//   modern   buiten de Diepenring aan gewone straten: slanke mast met arm en plat LED-armatuur, 3000 K
//   highway  hoofdwegen (primary/secondary/trunk en hun opritten): hoge mast met lange uitlegger, neutraalwit 4000 K
// Wand- en overspanningsverlichting (gevelLampen.js) zijn geen masten; die gloeien warm (2700 K).
import { MAJOR_KINDS, rotToward } from './gemeenteObjecten.js';
import { DIEPENRING, inDiepenring } from './diepenring.js';
import { distToSegment } from './polygon.js';

/** Marge (m) rond de (benaderde) Diepenring-polygoon: de overkant van de singels/havens hoort er ook bij (kades, Schuitendiep). */
export const RING_MARGIN = 60;

/** 'in' = binnen de Diepenring, 'edge' = erbuiten maar binnen `margin` m van de rand, anders false. */
export function inRingArea(x, z, margin = RING_MARGIN) {
  if (inDiepenring(x, z)) return 'in';
  for (let i = 1; i < DIEPENRING.length; i++) if (distToSegment([x, z], DIEPENRING[i - 1], DIEPENRING[i]) < margin) return 'edge';
  return false;
}

/** Hoofdwegen die ook binnen de Diepenring een wegmast houden (de rest van MAJOR_KINDS wordt daar klassiek). */
export const RING_MAJOR_KINDS = new Set(['motorway', 'trunk', 'primary', 'motorway_link', 'trunk_link', 'primary_link']);

/** Kleurtemperatuur (K) per type. */
export const LAMP_KELVIN = Object.freeze({ classic: 2500, modern: 3000, highway: 4000, gevel: 2700 });

/**
 * Type voor een lantaarn. `near` = dichtstbijzijnde rijweg ({ road: { kind } } of null, zie gemeenteObjecten.roadIndex),
 * `ring` = inRingArea: 'in' (binnen de Diepenring; ook true), 'edge' (overkant van het water: klassiek, behalve hoofdwegen
 * zoals de buitensingels) of false.
 */
export function lampTypeFor(near, ring) {
  const kind = near?.road?.kind;
  if (ring === true || ring === 'in') return kind && RING_MAJOR_KINDS.has(kind) ? 'highway' : 'classic';
  if (kind && MAJOR_KINDS.has(kind)) return 'highway';
  return ring === 'edge' ? 'classic' : 'modern';
}

/**
 * Lantaarns opnieuw typeren (runtime, props.js): zelfde volgorde en lengte (instance-indexen blijven gelijk), met `style` en
 * `rot` (arm naar de weg; klassiek heeft geen arm). `nearest(x, z)` = gemeenteObjecten.roadIndex(roads), `inRing(x, z)`.
 */
export function retypeLamps(lamps, nearest, inRing) {
  return lamps.map((l) => {
    const near = nearest(l.x, l.z);
    const style = lampTypeFor(near, inRing(l.x, l.z));
    if (style === l.style) return l;
    return { ...l, style, rot: style === 'classic' ? 0 : near ? rotToward(near.dx, near.dz) : (l.rot ?? 0) };
  });
}

/**
 * Kleur van een zwarte straler (Tanner Helland-benadering), sRGB 0..1, rood = 1 voor T ≤ 6600 K.
 * Gebruikt voor de gloeiende vertexkleur (r = 1 blijft de "gloeit"-markering van het lantaarnmateriaal).
 */
export function kelvinRgb(k) {
  const t = Math.max(1000, Math.min(6600, k)) / 100;
  const g = 99.4708025861 * Math.log(t) - 161.1195681661;
  const b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = (v) => Math.max(0, Math.min(255, v)) / 255;
  return [1, c(g), c(b)];
}

/** Hoeveel de gloeikleur naar wit schuift: de benadering is fel oranje, glas en lens zien er in het echt bleker uit. */
const GLOW_WHITE = 0.35;

/** Gloeiende vertexkleur (sRGB 0..1, r = 1) voor een type uit LAMP_KELVIN; onbekend = modern. */
export function lampGlowColour(type) {
  const [r, g, b] = kelvinRgb(LAMP_KELVIN[type] ?? LAMP_KELVIN.modern);
  const w = (v) => Math.round((v + (1 - v) * GLOW_WHITE) * 1000) / 1000;
  return [r, w(g), w(b)];
}
