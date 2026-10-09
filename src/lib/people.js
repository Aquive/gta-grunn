// Mensfiguren (voetgangers + fietsers), pure delen: VAT-indeling, verre LOD, animatiefase, LOD-keuze en variaties.
// Geen three: src/people.js tekent, scripts/bake-people.mjs bakt.

/** Vaste cycluslengtes in meters per animatielus (loop = twee passen, fiets = één trapomwenteling). */
export const CYCLE = { walk: 1.45, ride: 3.9, idle: 0 };
/** Seconden per idle-lus (ademhaling); tijd- in plaats van afstandsgedreven. */
export const IDLE_SECONDS = 2.2;
/** LOD-grenzen in meters tot de camera: < near volledig model, < far vereenvoudigd, daarbuiten niet tekenen. */
export const PEOPLE_LOD = { near: 60, far: 230 };

/**
 * Indeling van de vertex-animatietextuur: per frame `rowsPerFrame` rijen van `width` texels (één texel = één vertex).
 * @returns {{width:number, rowsPerFrame:number, height:number}}
 */
export function vatLayout(vertexCount, frameCount, maxWidth = 2048) {
  const width = Math.min(vertexCount, maxWidth);
  const rowsPerFrame = Math.ceil(vertexCount / width);
  return { width, rowsPerFrame, height: rowsPerFrame * frameCount };
}

/** Texel (x, y) van vertex v in frame f; dezelfde formule staat in de vertexshader (src/people.js). */
export function vatTexel(layout, v, f) {
  return [v % layout.width, f * layout.rowsPerFrame + Math.floor(v / layout.width)];
}

/** Gelijke sleutels (positie+uv+…) → één vertex. unique = eerste bron-index per sleutel, index = bron → nieuw. */
export function dedupeVertices(keys) {
  const seen = new Map(), unique = [], index = new Uint32Array(keys.length);
  keys.forEach((k, i) => {
    let n = seen.get(k);
    if (n === undefined) { n = unique.length; seen.set(k, n); unique.push(i); }
    index[i] = n;
  });
  return { unique, index };
}

/**
 * Verre LOD door vertex-clustering op een raster: elke vertex wordt vervangen door de laagste vertex-id in zijn cel
 * (binnen dezelfde groep), driehoeken die daardoor ontaarden of dubbel worden vervallen. Omdat alleen bestaande
 * vertex-id's overblijven, gebruikt de LOD dezelfde vertexbuffers en dezelfde VAT; alleen de indexbuffer is kleiner.
 */
export function clusterDecimate(positions, index, cell, groups = null) {
  const rep = new Map(), map = new Uint32Array(positions.length / 3);
  for (let v = 0; v < map.length; v++) {
    const key = `${groups ? groups[v] : 0}:${Math.floor(positions[v * 3] / cell)},${Math.floor(positions[v * 3 + 1] / cell)},${Math.floor(positions[v * 3 + 2] / cell)}`;
    if (!rep.has(key)) rep.set(key, v);
    map[v] = rep.get(key);
  }
  const out = [], seen = new Set();
  for (let i = 0; i < index.length; i += 3) {
    const a = map[index[i]], b = map[index[i + 1]], c = map[index[i + 2]];
    if (a === b || b === c || a === c) continue;
    const k = [a, b, c].sort((x, y) => x - y).join();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(a, b, c);
  }
  return Uint16Array.from(out);
}

/** Fase 0..1 schuift op met afgelegde afstand / cycluslengte, zodat voeten en pedalen niet glijden. */
export function advancePhase(phase, distance, cycleLength) {
  const p = phase + (cycleLength > 0 ? distance / cycleLength : 0);
  return ((p % 1) + 1) % 1;
}

/** Welke gebakken lus een figuur speelt. */
export function figureClip(kind, speed) {
  if (kind === 'rider') return 'ride';
  return Math.abs(speed) > 0.1 ? 'walk' : 'idle';
}

/** 0 = volledig model, 1 = vereenvoudigd, -1 = niet tekenen. */
export function selectLod(distance, lod = PEOPLE_LOD) {
  if (distance < lod.near) return 0;
  if (distance < lod.far) return 1;
  return -1;
}

/**
 * Dev-opstelling (?lineup=x,z): 16 voetgangers in twee rijen (elke vierde staat stil) en 4 fietsers ervoor, op de
 * loopband (fase op snelheid, positie vast). Gedeeld door src/people.js (figuren) en src/traffic.js (fietsen).
 */
export function lineupFigures(lx, lz) {
  const fig = (id, dx, dz, speed, heading) => ({ id, x: lx + dx, z: lz + dz, prevX: lx + dx, prevZ: lz + dz, heading, prevHeading: heading, speed });
  return {
    peds: Array.from({ length: 16 }, (_, i) => fig(i, (i % 8) * 1.1 - 4, Math.floor(i / 8) * 2.2, i % 4 === 3 ? 0 : 1.3, 0.6)),
    riders: Array.from({ length: 4 }, (_, i) => fig(i, i * 2.2 - 3.3, -3, 4.5, i % 2 ? Math.PI / 2 : 0.6)),
  };
}

// ---------------------------------------------------------------- variaties

/** Textuuratlas: 8 × 4 cellen van 256 px; elke cel = een Kenney-basisskin met eigen kleurset. */
export const ATLAS = { cols: 8, rows: 4, cell: 256, gutter: 8, cells: 32, bases: ['criminalMaleA', 'skaterMaleA', 'skaterFemaleA'] };

const SKIN = ['#f6c7a7', '#eab48e', '#d49a6a', '#b07850', '#8a5636', '#6b4430', '#4a2e20', '#f0b896'];
const HAIR = ['#1b1512', '#2e1d14', '#4a2c1a', '#6b4425', '#a87a45', '#d8b25a', '#e8d49a', '#8c3a1e', '#9a9a9a', '#5a5550'];
const TOPS = ['#1f2a44', '#2d2d30', '#55585e', '#8a8f96', '#c9b48a', '#6b7a4a', '#7a2a2e', '#b3412f', '#d8a83a',
  '#2f5d8a', '#e6e2d8', '#3e6b5a', '#8a5a9a', '#c86a3a', '#40403a', '#a3c2d9'];
const PANTS = ['#2a3550', '#3a4a6a', '#1c1c1f', '#4a4a4f', '#7a6a50', '#c2b090', '#2e3a2a', '#5b3a2a'];
const SHOES = ['#f2f2f0', '#1a1a1a', '#5a3a22', '#2a2a3a', '#b02a2a', '#8a8a8a'];
const BAGS = ['#1c1c1f', '#2f4a7a', '#7a2a2e', '#3e5a3a', '#b8862f', '#5a4a3a', '#d0d0cc', '#c03030'];

/** Integer-hash (lowbias32): deterministisch, goed gespreid, zonder Math.random. */
function hash(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15; x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}
const unit = (n) => hash(n) / 4294967296;
const pick = (list, n) => list[hash(n) % list.length];

/** Kleurset van atlascel c: basisskin rouleert, kleuren deterministisch op c. */
export function cellPalette(c) {
  return {
    base: ATLAS.bases[c % ATLAS.bases.length],
    skin: SKIN[(c * 5 + (c >> 3)) % SKIN.length],
    hair: pick(HAIR, c * 7 + 1),
    top: TOPS[(c * 7 + 3) % TOPS.length],
    accent: pick(TOPS, c * 7 + 2),
    pants: pick(PANTS, c * 7 + 4),
    shoes: pick(SHOES, c * 7 + 5),
  };
}

/**
 * Variatie per figuur-id: atlascel, lengte (±8 %), accessoire (0 geen, 1 rugzak, 2 schoudertas) en tas-kleur.
 */
export function pickVariant(id) {
  const r = unit(id * 4 + 3);
  return {
    cell: hash(id * 4) % ATLAS.cells,
    scale: 0.92 + 0.16 * unit(id * 4 + 1),
    accessory: r < 0.28 ? 1 : r < 0.43 ? 2 : 0,
    accessoryColor: pick(BAGS, id * 4 + 2),
  };
}

/**
 * Gebied van de Kenney-skin (alle drie de basisskins delen dezelfde UV-indeling) op genormaliseerde
 * beeldcoördinaten (x naar rechts, y naar beneden).
 */
export function skinRegion(x, y) {
  if (x < 0.624) {
    if (y >= 0.478) return 'torso';
    // gezicht: wenkbrauwen/snor/ogen lijken op de haarkleur; ze krijgen een donkere haartint (zie recolorPixels)
    return x > 0.225 && x < 0.405 && y > 0.14 && y < 0.3 ? 'face' : 'head';
  }
  if (y >= 0.746 && x >= 0.597) return 'pants';
  if (y < 0.131 || (x < 0.805 && y < 0.512)) return 'shoes';
  return 'other';
}

/** Referentiepunten (genormaliseerd) waar src/people.js de bronkleuren van elke basisskin bemonstert. */
export const SKIN_SAMPLES = {
  skin: [0.3, 0.42], hair: [0.05, 0.05], top: [0.32, 0.6], accent: [0.02, 0.7], pants: [0.8, 0.88], shoes: [0.8, 0.06],
};
/** Kleurafstand (0..1 per kanaal, euclidisch) waarbinnen een pixel als 'dezelfde stof' geldt. */
const TOL = { skin: 0.1, hair: 0.14, brow: 0.14, top: 0.18, accent: 0.12, pants: 0.2, shoes: 0.12 };
const REGION_KEYS = { head: ['skin', 'hair'], face: ['skin', 'brow'], torso: ['skin', 'top', 'accent'], pants: ['skin', 'pants'], shoes: ['skin', 'shoes'], other: ['skin'] };

const hexRgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b + 1;

/**
 * Hertint RGBA-pixels in place: per gebied worden pixels die dicht bij een referentiekleur liggen vervangen door de
 * doelkleur, met behoud van de relatieve helderheid (zodat plooien, verlopen en randjes blijven).
 * @param {(x:number, y:number) => string} regionAt  gebied per pixel (standaard skinRegion op w×h)
 */
export function recolorPixels(px, w, h, refs, target, regionAt = (x, y) => skinRegion((x + 0.5) / w, (y + 0.5) / h)) {
  const tgt = Object.fromEntries(Object.entries(target).map(([k, v]) => [k, hexRgb(v)]));
  // wenkbrauwen/lok in het gezicht: haarkleur, maar donker (ogen blijven ogen, ook bij blond haar)
  refs = { ...refs, brow: refs.brow ?? refs.hair };
  if (tgt.hair && !tgt.brow) tgt.brow = tgt.hair.map((c) => c * 0.4);
  const refLum = Object.fromEntries(Object.entries(refs).map(([k, c]) => [k, lum(...c)]));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      let best = null, bestD = Infinity;
      for (const k of REGION_KEYS[regionAt(x, y)]) {
        const c = refs[k];
        const d = Math.hypot(r - c[0], g - c[1], b - c[2]) / 255;
        if (d < TOL[k] && d < bestD) { best = k; bestD = d; }
      }
      if (!best) continue;
      const ratio = Math.min(1.6, Math.max(0.5, lum(r, g, b) / refLum[best]));
      const t = tgt[best];
      px[i] = t[0] * ratio; px[i + 1] = t[1] * ratio; px[i + 2] = t[2] * ratio;
    }
  }
  return px;
}
