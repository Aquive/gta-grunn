// Leuven-figuren (voetgangers + fietsers uit leuven.site, MIT): pure delen zonder three. Gedeeld door
// scripts/bake-leuven-people.mjs (bakken) en src/peopleLeuven.js (tekenen).
//
// Anders dan de Kenney-VAT (één positie per vertex per frame) staan hier per frame alleen de botmatrices in een
// textuur ("bone animation texture"): de vertexshader skint zelf met 4 invloeden en mengt twee frames. Zo blijft
// de textuur klein (enkele honderden kB) terwijl de figuren ~20× zoveel driehoeken hebben als het Kenney-model.
import { cellPalette, hash, hexToLinear, unit } from './people.js';

/** Welk mensmodel: 'leuven' (standaard) of 'kenney' (`?mensen=0`, het oude VAT-model en de oude speler). */
export function peopleModel(search = typeof location !== 'undefined' ? location.search : '') {
  return new URLSearchParams(search).get('mensen') === '0' ? 'kenney' : 'leuven';
}
export const PEOPLE_MODEL = peopleModel();

/** Bottextuur: per frame één rij; per bot drie RGBA-texels = de bovenste drie rijen van de 4×4-matrix. */
export function boneLayout(boneCount, frameCount) {
  return { width: boneCount * 3, height: frameCount };
}
/** Plaats van matrixrij r (0..2) van bot b in frame f (texel-coördinaten); de shader rekent hetzelfde. */
export function boneTexel(b, f, r) {
  return [b * 3 + r, f];
}
/** Schrijf een kolom-major 4×4 (three Matrix4.elements) als drie rijen in de textuurdata (Float32, RGBA). */
export function writeBone(data, layout, b, f, e) {
  for (let r = 0; r < 3; r++) {
    const [x, y] = boneTexel(b, f, r), o = (y * layout.width + x) * 4;
    data[o] = e[r]; data[o + 1] = e[4 + r]; data[o + 2] = e[8 + r]; data[o + 3] = e[12 + r];
  }
}

/** Frame-index (0..frames−1) en mengfactor voor fase 0..1 in een lus van `frames` frames. */
export function framePair(phase, frames) {
  const fr = (((phase % 1) + 1) % 1) * frames, f0 = Math.floor(fr) % frames;
  return [f0, (f0 + 1) % frames, fr - Math.floor(fr)];
}

/** RGB (lineair 0..1) → één float met 3×8 bits (exact: < 2^24); de shader pakt hem weer uit. */
export function packRGB([r, g, b]) {
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return q(r) * 65536 + q(g) * 256 + q(b);
}
export function unpackRGB(p) {
  return [Math.floor(p / 65536) / 255, (Math.floor(p / 256) % 256) / 255, (p % 256) / 255];
}

/** Onderdelen van de voetganger (aPart). 1..7 = de losse accessoires van het Kenney-model (zelfde maskerbits). */
export const PED_PARTS = {
  backpack: 1, shoulderbag: 2, skirt: 3, longhair: 4, bun: 5, cane: 6, cap: 7,
  head0: 8, head1: 9, head2: 10, head3: 11, hair3: 12, coat: 13, pants: 14, shoes: 15, hands: 16, eyes: 17,
};
/** Onderdelen van fietser + fiets (aPart). Fiets per stijl apart (0..2), berijder per stijl (0..3). */
export const RIDER_PARTS = {
  rider0: 1, rider1: 2, rider2: 3, rider3: 4, // Commuter0..3 uit Cyclists.glb (lichaam)
  coat0: 5, coat1: 6, coat2: 7, coat3: 8, // hun jas (outerwear): verfbaar per figuur
  bike0: 9, bike1: 10, bike2: 11, // frame + vaste delen per fietsstijl (0 heren, 1 omafiets met krat, 2 met kinderzitje)
  paint0: 12, paint1: 13, paint2: 14, // gelakte framebuizen per stijl: framekleur per figuur
  rearWheel: 15, frontWheel: 16, // draaien in de shader om hun as
  pannier: 17, // fietstassen op de drager (Groningen)
  drive: 18, // trapas, cranks, pedalen
};

/** Wielmaat van de Leuven-fiets (livingCycles: straal 0,343 m). Twee wielomwentelingen per trapomwenteling. */
export const BIKE = { wheelR: 0.343, wheelTurns: 2, rearZ: 0.55, frontZ: -0.56 };
/** Meters per trapomwenteling: precies twee wielomwentelingen, zodat de wielen in de lus naadloos draaien. */
export const RIDE_CYCLE = 2 * Math.PI * BIKE.wheelR * BIKE.wheelTurns;

/** Welke clip een fietser speelt: stilstaan = voet aan de grond (Leuven: support). */
export function riderClip(speed) {
  return Math.abs(speed) < 0.05 ? 'stop' : 'ride';
}

// ---------------------------------------------------------------- kleding

/** Jaskleuren uit leuven.site (runnerWear.ts, sleeve) — de werkjas wordt hiermee geverfd. */
export const LEUVEN_COATS = ['#356696', '#d77a32', '#ad9d80', '#198b8b', '#9d3341', '#e9c762', '#595985', '#344354',
  '#c06372', '#8caa86', '#ede0c4', '#392c39', '#5889a8'];
/** Groningen: regenjassen (geel, marine, olijf, zwart, rood, petrol) — glanzender. */
export const RAINCOATS = ['#e8b83a', '#1f2f4a', '#5a6a3a', '#1c1c1e', '#a8323a', '#2f6f78', '#27466e'];
/** Studentenjassen: donkere/neutrale hoodies en jacks. */
const STUDENT_COATS = ['#2d2d30', '#3e4a5a', '#6b7a4a', '#7a2a2e', '#1f2a44', '#55585e', '#c9b48a'];
/** Fietsframes in Groningen: veel zwart, dan donkerblauw/grijs, plus de vier Leuven-kleuren. */
export const FRAMES = ['#1a1a1c', '#1a1a1c', '#1a1a1c', '#22324a', '#4a4d52', '#6a1e24', '#427a86', '#a35036', '#b39245', '#586061'];
/** Fietstassen: zwart, rood en geel (Ortlieb-achtig), grijs, marine. */
export const PANNIERS = ['#151517', '#151517', '#b0262a', '#e0b030', '#4a4d52', '#22324a'];

/** Portret 0..3 (Survivor.glb): 0 licht/middelbaar, 1 donker/jong, 2 licht/ouder, 3 Aziatisch met los haar. */
export function pickPortrait(look, id) {
  if (look.age === 'elder') return 2;
  const pal = cellPalette(look.cell);
  const skin = hexToLinear(pal.skin), lum = 0.3 * skin[0] + 0.59 * skin[1] + 0.11 * skin[2];
  if (lum < 0.22) return 1; // donkere huid
  return hash(id * 31 + 7) % 3 === 0 ? 3 : 0;
}

/**
 * Leuven-uiterlijk bovenop het bestaande variant (lib/people.js pickLook): portret, jas- en broekkleur, regenjas.
 * Accessoires, schaal, clip, kromming en hoofdschaal blijven die van het variant.
 */
export function leuvenLook(look, id) {
  const pal = cellPalette(look.cell);
  const u = (k) => unit(id * 17 + k);
  const portrait = pickPortrait(look, id);
  // Groningen: veel regenjassen; jongeren met rugzak lezen als student (eigen jaspalet)
  const rain = u(1) < (look.age === 'child' ? 0.2 : 0.3);
  const student = look.age === 'adult' && (look.mask & 1) && look.scale < 1.04;
  let coat;
  if (rain) coat = RAINCOATS[hash(id * 5 + 1) % RAINCOATS.length];
  else if (student) coat = STUDENT_COATS[hash(id * 5 + 2) % STUDENT_COATS.length];
  else if (look.age === 'adult' && u(2) < 0.5) coat = LEUVEN_COATS[hash(id * 5 + 3) % LEUVEN_COATS.length];
  else coat = pal.top;
  return {
    portrait, rain,
    coatRGB: hexToLinear(coat), pantsRGB: hexToLinear(pal.pants),
    hairRGB: portrait === 2 ? hexToLinear('#b8b4ac') : look.hairRGB,
  };
}

/** Fietser: berijder 0..3, fietsstijl 0..2, framekleur, fietstassen, eventueel regenjas over de eigen jas. */
export function riderLook(id) {
  const u = (k) => unit(id * 23 + k);
  const style = hash(id * 3 + 1) % 4;
  const bike = u(2) < 0.5 ? 0 : u(2) < 0.8 ? 1 : 2;
  const pannier = u(3) < 0.45;
  const rain = u(4) < 0.35;
  return {
    style, bike, pannier, rain,
    frameRGB: hexToLinear(FRAMES[hash(id * 7 + 3) % FRAMES.length]),
    bagRGB: hexToLinear(PANNIERS[hash(id * 7 + 4) % PANNIERS.length]),
    coatRGB: rain ? hexToLinear(RAINCOATS[hash(id * 7 + 5) % RAINCOATS.length]) : [0, 0, 0],
  };
}

/** Bitveld van de fiets voor de shader: bit 0..1 fietsstijl, bit 2 fietstassen, bit 3 regenjas. */
export function riderBits(r) {
  return r.bike + (r.pannier ? 4 : 0) + (r.rain ? 8 : 0);
}
