// Centrale laagstapel (m) tegen z-fighting. Elke vlakke laag ligt minstens MIN_GAP boven de vorige en krijgt
// via layerMaterial() een polygonOffset die met de rang meeloopt; varianten binnen één laag (asfalt/klinkers,
// rood/grijs fietspad) liggen op dezelfde hoogte en worden alleen door de offset (sub) geordend.
// De renderer draait met een omgekeerde dieptebuffer (zie src/depth.js); deze stapel is de marge daaronder.
export const MIN_GAP = 0.02;
// three.js-laag (geen hoogte): objecten alléén op deze laag zien alleen de schaduwcamera's van de zon (main.js,
// shadowCache.js). Gebruikt voor de verborgen speler in fiets-FP: onzichtbaar, maar met eigen schaduw.
export const SHADOW_ONLY = 5;

/** Van onder naar boven; de volgorde is ook de tekenvoorrang bij overlap. */
export const STACK = Object.freeze([
  ['GROUND', 0],
  ['GREEN', 0.02],
  ['BALLAST', 0.04], // spoorballast
  ['STEEL', 0.06],   // spoorstaven
  ['PLAZA', 0.08],
  ['CYCLE', 0.10],
  ['PED', 0.12],
  ['ROAD', 0.14],
  ['MARKING', 0.16],
].map(([name, y]) => Object.freeze({ name, y })));

const Y = Object.fromEntries(STACK.map((l) => [l.name, l.y]));
export const GROUND = Y.GROUND;
export const GREEN = Y.GREEN;
export const BALLAST = Y.BALLAST;
export const STEEL = Y.STEEL;
export const PLAZA = Y.PLAZA;
export const CYCLE = Y.CYCLE;
export const PED = Y.PED;
export const ROAD = Y.ROAD;
export const MARKING = Y.MARKING;

// Massieve vlakken tussen twee lagen in (halve tussenruimte, nooit gelijk aan een laag):
export const DECK = ROAD - MIN_GAP / 2;         // bovenkant brugdek: onder de rijbaan, over fiets-/voetpad
export const BRIDGE_SLAB = CYCLE - MIN_GAP / 2; // bovenkant brugplaat: net onder fiets-/voet-/rijbaan

// Verhoogde stoep: trottoir/voetgangersgebied langs een rijbaan ligt een trottoirband hoger dan de rijbaan (Groningen,
// Oosterstraat: ~10–12 cm, blauwgrijze band als rand). Geen laag in STACK: het vlak ligt ruim boven de markering, dus
// zonder z-fighting; de BGT-grondmeshes houden hun GREEN-offset. Pleinen en winkelstraten (één niveau) blijven op PED.
export const KERB_RISE = 0.11;
export const SIDEWALK = ROAD + KERB_RISE;
/** Hoogte per laagnaam (STACK + SIDEWALK), voor grondvlakken met een `layer`-veld (lib/groundSurface.js). */
export const LAYER_Y = Object.freeze({ ...Y, SIDEWALK });

export const WATER = -2.0; // grachtwater 2,0 m onder straatniveau (grond heeft daar een gat, zie world.js)
// renderOrder voor alles in het grachtgat (water, kademuren, bootjes): vóór de grond-uitsparing in world.js
export const RO_SUNKEN = -5;

/** Rang (0 = GROUND) van een laagnaam; gooit bij een onbekende naam. */
export function layerRank(name) {
  const i = STACK.findIndex((l) => l.name === name);
  if (i < 0) throw new Error(`onbekende laag: ${name}`);
  return i;
}

/**
 * polygonOffset voor laag `name`, variant `sub` (0, 1, 2 …: hogere sub wint binnen dezelfde laag).
 * Negatief = naar de camera (WebGL-conventie; src/depth.js houdt dat ook bij een omgekeerde dieptebuffer zo).
 * GROUND wordt juist iets naar achter geduwd: de grachtuitsparing in world.js leunt daarop.
 * Hogere laag = strikt meer naar voren dan elke variant van een lagere laag (sub ≤ MAX_SUB).
 * factor (hellingafhankelijk) blijft klein (≤ 0,9): tussen lagen doen de 2 cm hoogte en units het werk, de factor
 * is vooral voor coplanaire varianten; zo zakken banden, stoepranden en paaltjes in de verte niet weg.
 * Per rang 4 units (sub 0..3) en per sub 0,25 van de rangfactor: sub 3 blijft strikt achter sub 0 van de rang erboven.
 */
export const MAX_SUB = 3;
/** Namen voor `sub` (variant binnen één laag): effen < getextureerd (klinkers) < accent (rood fietspad). */
export const SURFACE_PRIORITY = Object.freeze({ base: 0, textured: 1, accent: 2 });
/**
 * Varianten op de GREEN-hoogte, van achter naar voren. De BGT-grondlaag (src/ground.js, src/groundMaterials.js) en het
 * OSM-groen (world.js) liggen allemaal op GREEN en overlappen op grote schaal (OSM-parken over BGT-gras/paden), en BGT-
 * klassen van verschillende meshes overlappen soms een paar m² (kunstwerk over trottoir, triangulatie): elk materiaal
 * op deze hoogte krijgt daarom een eigen offset, nooit twee dezelfde (zie tests/layers.test.js).
 *   bgt      — BGT 'effen' (vertexkleur, gras per vertex)
 *   bgtPaved — BGT 'bestrat' (klinkertextuur)
 *   bgtOwn   — BGT-klasse met een eigen materiaal (GROUND_SLOTS[cls].material)
 *   osm      — OSM-groen: wint altijd van de BGT eronder
 */
export const GREEN_VARIANT = Object.freeze({ bgt: 0, bgtPaved: 1, bgtOwn: 2, osm: 3 });
export function layerOffset(name, sub = 0) {
  const rank = layerRank(name);
  if (!(Number.isInteger(sub) && sub >= 0 && sub <= MAX_SUB)) throw new Error(`variant buiten 0..${MAX_SUB}: ${sub}`);
  if (rank === 0) return { factor: 1, units: 1 };
  return { factor: -0.1 * (rank + 0.25 * sub), units: -(4 * rank + sub) };
}

/** Zet polygonOffset voor laag `name` (en variant `sub`) op een materiaal; geeft het materiaal terug. */
export function layerMaterial(mat, name, sub = 0) {
  const { factor, units } = layerOffset(name, sub);
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = factor;
  mat.polygonOffsetUnits = units;
  if (mat.userData && mat.userData.snow === undefined) mat.userData.snow = name; // sneeuwsoort (snow.js): grond/rijbaan
  return mat;
}
