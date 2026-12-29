// PBR-grondscans achter `?grond=2` (src/groundPbr.js): welke CC0-scan per bestratingstype (aPave, groundPaving.js
// PAVE_KIND), op welke maat en draaiing, en de gemiddelde kleur waarmee de bestaande vertextint (tint = doelkleur /
// gemiddelde van de procedurele textuur) dezelfde herkenbare kleuren blijft geven. Puur (geen three), getest in
// tests/groundPbr.test.js. Scans: scripts/fetch-ground-pbr.mjs → public/textures/grond/<naam>/{colour,normal,orm}.webp
// (orm: R occlusie, G ruwheid, B hoogte). Opzet naar Volta (MIT): CC0-fotoscans met normal- en ORM-maps.

/**
 * Scan per laag (volgorde = laag in de textuurarray). `kinds`: aPave-types die deze scan krijgen; `meters`: [u, v]-maat
 * van één textuurtegel in de straat; `rot`: draaiing van de uv (graden; keper: het 90°-visgraatverband van de scan
 * 45° gedraaid = stenen schuin op de straat, zoals KEPER); `mean`: lineaire gemiddelde kleur van colour.webp
 * (fetch-ground-pbr.mjs drukt hem af).
 */
export const PBR_SCANS = Object.freeze({
  keper: { id: 'herringbone_brick_03', name: 'Herringbone Brick 03', author: 'Charlotte Baglioni', kinds: [7], meters: [1.7, 1.7], rot: 45, mean: [0.2011, 0.1035, 0.068] },
  baksteen: { id: 'pavement_03', name: 'Pavement 03', author: 'Charlotte Baglioni, Dario Barresi', kinds: [3], meters: [2.1, 1.5], rot: 0, mean: [0.2214, 0.1635, 0.12] },
  tegel: { id: 'concrete_tiles', name: 'Concrete Tiles', author: 'Dimitrios Savva', kinds: [4], meters: [2.4, 2.4], rot: 0, mean: [0.1442, 0.1023, 0.0641] },
  asfalt: { id: 'clean_asphalt', name: 'Clean Asphalt', author: 'Dimitrios Savva', kinds: [6], meters: [2.1, 2.1], rot: 0, mean: [0.0595, 0.0618, 0.0621] },
  cobble: { id: 'cobblestone_floor_08', name: 'Cobblestone Floor 08', author: 'Rob Tuytel', kinds: [0], meters: [2, 2], rot: 0, mean: [0.3013, 0.2747, 0.2306] },
});
export const PBR_LAYERS = Object.freeze(Object.keys(PBR_SCANS));

/** Laag (0…) in de scanarray voor een aPave-type, −1 = procedureel blijven (winkel, visgraat, korrel/grind, waaier). */
export function pbrLayerOf(kind) {
  return PBR_LAYERS.findIndex((n) => PBR_SCANS[n].kinds.includes(kind));
}

/** Webp-paden per laag (relatief t.o.v. de basis-URL). */
export function pbrFiles(name) {
  return ['colour', 'normal', 'orm'].map((m) => `textures/grond/${name}/${m}.webp`);
}

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** '#rrggbb' → lineair [r, g, b]. */
export function hexLinear(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => srgbToLinear(v / 255));
}

/** Lineaire gemiddelde kleur [r, g, b] van RGBA-pixels in sRGB (de procedurele texturen, lib/paving.js). */
export function meanLinearRgba(data, step = 1) {
  const lut = new Float64Array(256).map((_, i) => srgbToLinear(i / 255));
  const s = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < data.length; i += 4 * step) { s[0] += lut[data[i]]; s[1] += lut[data[i + 1]]; s[2] += lut[data[i + 2]]; n++; }
  return s.map((v) => v / Math.max(1, n));
}

/**
 * Kleurfactor per laag: procedureel gemiddelde / scangemiddelde (beide lineair). De shader vermenigvuldigt de scan
 * hiermee, dan de vertextint (doelkleur / hoofdkleur van de procedurele textuur, ground.js PAVE_MEAN): netto zo licht
 * en zo gekleurd als het procedurele beeld. `procMean`: lineair [r, g, b] (meanLinearRgba van de echte textuur, met
 * voegen en donkere stenen) of '#hex'. Begrensd tegen een (bijna) zwart kanaal in de scan.
 */
export function pbrRatio(scanMean, procMean) {
  const p = typeof procMean === 'string' ? hexLinear(procMean) : procMean;
  return p.map((v, i) => Math.min(8, v / Math.max(scanMean[i], 1e-3)));
}

/**
 * Bijdrage van de PBR-grond aan het budget (docs: ≤ ~1 ms, ≤ 5 % fps, +≤ 4 draw calls). `before`/`after`: { fps, ms,
 * calls } (?stats=1). Geeft { dMs, dFpsPct, dCalls, ok }.
 */
export function budgetCheck(before, after, { ms = 1, fpsPct = 5, calls = 4 } = {}) {
  const dMs = after.ms - before.ms;
  const dFpsPct = before.fps > 0 ? (100 * (before.fps - after.fps)) / before.fps : 0;
  const dCalls = after.calls - before.calls;
  return { dMs, dFpsPct, dCalls, ok: dMs <= ms && dFpsPct <= fpsPct && dCalls <= calls };
}
