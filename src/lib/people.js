// Mensfiguren (voetgangers + fietsers), pure delen: VAT-indeling, verre LOD, animatiefase, LOD-keuze en variaties.
// Geen three: src/people.js tekent, scripts/bake-people.mjs bakt.

/** Vaste cycluslengtes in meters per animatielus (loop = twee passen, fiets = één trapomwenteling). */
export const CYCLE = { walk: 1.45, push: 1.45, hold: 1.45, ride: 3.9, idle: 0 };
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

/** Welke gebakken lus een figuur speelt; walk = de looplus van het figuur ('walk', 'push' achter wagen/rollator, 'hold' met lijn/stok). */
export function figureClip(kind, speed, walk = 'walk') {
  if (kind === 'rider') return 'ride';
  return Math.abs(speed) > 0.1 ? walk : 'idle';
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

/**
 * Textuuratlas: 8 × 6 cellen van 256 px; elke cel = een Kenney-basisskin met eigen kleurset. Cellen 0..31 zijn
 * volwassenen, 32..39 ouderen (grijs/wit haar, gedekte kleding), 40..47 kinderen (felle kleuren). De basisskin
 * rouleert op c mod 3; c mod 3 = 2 is skaterFemaleA (vrouwen/meisjes).
 */
export const ATLAS = {
  cols: 8, rows: 7, cell: 256, gutter: 8, cells: 53, bases: ['criminalMaleA', 'skaterMaleA', 'skaterFemaleA'],
  groups: { adult: [0, 32], elder: [32, 40], child: [40, 48] },
};
export const FEMALE_BASE = 2;

const SKIN = ['#f6c7a7', '#eab48e', '#d49a6a', '#b07850', '#8a5636', '#6b4430', '#4a2e20', '#f0b896', '#c68a5e', '#f3d2b8', '#7a4a2e'];
const HAIR = ['#1b1512', '#2e1d14', '#4a2c1a', '#6b4425', '#a87a45', '#d8b25a', '#e8d49a', '#8c3a1e', '#9a9a9a', '#5a5550'];
const HAIR_GREY = ['#c8c8c4', '#e4e2dc', '#9c9a96', '#b4b0a8', '#f0eee8', '#7e7c78'];
const TOPS = ['#1f2a44', '#2d2d30', '#55585e', '#8a8f96', '#c9b48a', '#6b7a4a', '#7a2a2e', '#b3412f', '#d8a83a',
  '#2f5d8a', '#e6e2d8', '#3e6b5a', '#8a5a9a', '#c86a3a', '#40403a', '#a3c2d9'];
const TOPS_ELDER = ['#2a3550', '#6a5a48', '#8a8a84', '#5a2a30', '#4a5a3a', '#c8bca0', '#3a3a40', '#7a6a8a', '#9a5a3a', '#b8c0c8'];
const TOPS_CHILD = ['#e03a3a', '#f2c230', '#f07ab0', '#4aa8e8', '#4ac06a', '#f08a2a', '#8a5ad8', '#20c0b0', '#ffffff', '#2a5ad0'];
const PANTS = ['#2a3550', '#3a4a6a', '#1c1c1f', '#4a4a4f', '#7a6a50', '#c2b090', '#2e3a2a', '#5b3a2a'];
const PANTS_ELDER = ['#4a4a50', '#8a806a', '#2a3048', '#5a4a3a', '#a8a090', '#3a3a3a'];
const PANTS_CHILD = ['#3a5a9a', '#2a3550', '#d04a6a', '#5a8a3a', '#4a4a4f', '#c08a3a'];
const SHOES = ['#f2f2f0', '#1a1a1a', '#5a3a22', '#2a2a3a', '#b02a2a', '#8a8a8a'];
const SHOES_ELDER = ['#3a2a1a', '#1a1a1a', '#5a4a3a', '#7a6a5a'];
const SHOES_CHILD = ['#f2f2f0', '#e03a3a', '#f07ab0', '#2a6ad8', '#f2c230'];
const BAGS = ['#1c1c1f', '#2f4a7a', '#7a2a2e', '#3e5a3a', '#b8862f', '#5a4a3a', '#d0d0cc', '#c03030'];
const SKIRTS = ['#1c1c24', '#2a3a6a', '#7a2a3a', '#4a6a8a', '#c8a050', '#5a3a6a', '#2e4a3a', '#b84a5a', '#8a8a90', '#d8c8a8'];
const CAPS = ['#3a3a3e', '#5a4a38', '#2a3048', '#6a6a60', '#4a3a2a'];
const CHILD_SKIRTS = ['#f07ab0', '#e03a3a', '#8a5ad8', '#4aa8e8', '#f2c230'];

/** Integer-hash (lowbias32): deterministisch, goed gespreid, zonder Math.random. */
export function hash(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15; x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}
export const unit = (n) => hash(n) / 4294967296;
const pick = (list, n) => list[hash(n) % list.length];

/** Leeftijdsgroep van atlascel c. */
export function cellGroup(c) {
  for (const [k, [a, b]] of Object.entries(ATLAS.groups)) if (c >= a && c < b) return k;
  return 'adult';
}

/** Kleurset van atlascel c: basisskin rouleert, kleuren deterministisch op c (per leeftijdsgroep een eigen palet). */
export function cellPalette(c) {
  const g = cellGroup(c);
  if (CELL_OVERRIDES[c]) return { ...cellPaletteBase(c, g), ...CELL_OVERRIDES[c] };
  return cellPaletteBase(c, g);
}

/**
 * Vaste cellen 48/49 (buiten ATLAS.groups, dus nooit door pickLook gekozen) voor de twee jongens in de Kerkstraat
 * (src/lib/boys.js): licht huidtype, baardloze basisskin (zie cellPaletteBase) en haar dat in de textuur zelf is hertint. Goedkoopste robuuste route: de atlas
 * wordt toch bij het laden gehertint (recolorPixels), dus twee extra cellen kosten alleen 2 × 256² px en geen shadercode;
 * een per-instance haartint zou de korte haren in de textuur niet bereiken. Andere figuren blijven ongewijzigd.
 */
export const BOY_CELLS = { black: 48, darkBlond: 49 };
/** Cellen 50..52 (buiten ATLAS.groups): vrouwen achter de ramen van de Nieuwstad in bodywear-kleuren (rood/roze/zwart, src/redLight.js). */
export const WINDOW_CELLS = [50, 51, 52];
const CELL_OVERRIDES = {
  50: { base: 'skaterFemaleA', skin: '#f0b896', hair: '#1b1512', top: '#c01030', accent: '#111114', pants: '#16161a', shoes: '#c01030' },
  51: { base: 'skaterFemaleA', skin: '#c68a5e', hair: '#d8b25a', top: '#e0589a', accent: '#f4e8f0', pants: '#1a1a1f', shoes: '#e0589a' },
  52: { base: 'skaterFemaleA', skin: '#7a4a2e', hair: '#2e1d14', top: '#141416', accent: '#8a1030', pants: '#6a1030', shoes: '#141416' },
  48: { base: 'skaterMaleA', skin: '#f3d2b8', hair: '#0b0908', top: '#2a5ad0', accent: '#ffffff', pants: '#2a3550', shoes: '#f2f2f0' },
  49: { skin: '#f3d2b8', hair: '#a07a42', top: '#e03a3a', accent: '#ffffff', pants: '#3a5a9a', shoes: '#f2f2f0' },
};

function cellPaletteBase(c, g) {
  const tops = g === 'elder' ? TOPS_ELDER : g === 'child' ? TOPS_CHILD : TOPS;
  return {
    // criminalMaleA heeft een snor/stoppels in de textuur: kinderen krijgen de gladde skaterMaleA
    base: g === 'child' && c % ATLAS.bases.length === 0 ? 'skaterMaleA' : ATLAS.bases[c % ATLAS.bases.length],
    skin: SKIN[(c * 5 + (c >> 3)) % SKIN.length],
    hair: g === 'elder' ? pick(HAIR_GREY, c * 7 + 1) : pick(HAIR, c * 7 + 1),
    top: tops[(c * 7 + 3) % tops.length],
    accent: pick(tops, c * 7 + 2),
    pants: pick(g === 'elder' ? PANTS_ELDER : g === 'child' ? PANTS_CHILD : PANTS, c * 7 + 4),
    shoes: pick(g === 'elder' ? SHOES_ELDER : g === 'child' ? SHOES_CHILD : SHOES, c * 7 + 5),
  };
}

/**
 * Losse onderdelen in de VAT (aPart) en hun bit in het zichtbaarheidsmasker (bit = 1 << (part − 1)).
 * Kleur: tas = tas-kleur, rok/pet = kledingkleur, haar = haarkleur van de cel, stok = vast bruin (shader).
 */
export const PARTS = { backpack: 1, shoulderbag: 2, skirt: 3, longhair: 4, bun: 5, cane: 6, cap: 7 };
export const partBit = (name) => 1 << (PARTS[name] - 1);

/** sRGB-hex → lineaire RGB (0..1), zoals THREE.Color.set doet bij een sRGB-werkkleur. */
export function hexToLinear(hex) {
  return [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
  });
}

/**
 * Uiterlijk per figuur-id, deterministisch. opts: age 'adult' | 'elder' | 'child', female (anders op id), rider
 * (fietser: geen rok/stok/kromming), prop 'stroller' | 'rollator' | 'dog' (bepaalt de armhouding).
 * Velden: cell, scale, accessory (0/1/2, compat), accessoryColor, mask (PARTS-bits), clip ('walk' | 'push' | 'hold'),
 * stoop (rad, voorover vanaf de heup), headScale, pace (loopsnelheid ×), bagRGB/garmentRGB/hairRGB (lineair).
 */
export function pickLook(id, { age = 'adult', female, rider = false, prop = null } = {}) {
  const fem = female ?? unit(id * 4 + 5) < 0.5;
  const [c0, c1] = ATLAS.groups[age] ?? ATLAS.groups.adult;
  // cellen van het juiste geslacht binnen de groep (vrouw: basisskin skaterFemaleA, man: de andere twee)
  const cands = [];
  for (let c = c0; c < c1; c++) if ((c % ATLAS.bases.length === FEMALE_BASE) === fem) cands.push(c);
  const cell = cands[hash(id * 4) % cands.length];
  const u = (k) => unit(id * 13 + k);
  let scale;
  if (age === 'child') scale = 0.55 + 0.15 * u(1);
  else if (age === 'elder') scale = 0.9 + 0.1 * u(1);
  else scale = (fem ? 0.92 : 0.95) + (fem ? 0.12 : 0.13) * unit(id * 4 + 1);
  const r = unit(id * 4 + 3);
  let accessory = r < 0.28 ? 1 : r < 0.43 ? 2 : 0;
  if (age === 'elder') accessory = r < 0.08 ? 1 : r < 0.33 ? 2 : 0;
  if (age === 'child') accessory = r < 0.45 ? 1 : 0;
  if (prop === 'stroller' || prop === 'rollator') accessory = accessory === 1 ? 1 : 0; // geen schoudertas op de duwbeugel
  let mask = accessory ? 1 << (accessory - 1) : 0;
  let clip = 'walk', stoop = 0, pace = 1, headScale = 1;
  const hairStyle = u(2);
  if (fem) {
    if (hairStyle < (age === 'elder' ? 0.15 : 0.5)) mask |= partBit('longhair');
    else if (hairStyle < (age === 'elder' ? 0.65 : 0.75)) mask |= partBit('bun');
    if (!rider && u(3) < (age === 'elder' ? 0.55 : age === 'child' ? 0.4 : 0.38)) mask |= partBit('skirt');
  } else if (age === 'elder' && u(3) < 0.4) mask |= partBit('cap');
  if (age === 'elder' && !rider) {
    stoop = 0.12 + 0.18 * u(4);
    pace = 0.7 + 0.12 * u(5);
    if (!prop && u(6) < 0.35) { mask |= partBit('cane'); clip = 'hold'; }
  }
  if (age === 'child') headScale = 1.28;
  if (prop === 'stroller' || prop === 'rollator') clip = 'push';
  if (prop === 'dog') clip = 'hold';
  const accessoryColor = pick(BAGS, id * 4 + 2);
  const garment = mask & partBit('cap') ? pick(CAPS, id * 3 + 7) : pick(age === 'child' ? CHILD_SKIRTS : SKIRTS, id * 3 + 7);
  return {
    cell, scale, accessory, accessoryColor, mask, clip, stoop, headScale, pace, age, female: fem,
    bagRGB: hexToLinear(accessoryColor), garmentRGB: hexToLinear(garment), hairRGB: hexToLinear(cellPalette(cell).hair),
  };
}

/** Variatie per figuur-id (volwassene, geslacht op id): zie pickLook. */
export function pickVariant(id, opts) {
  return pickLook(id, opts);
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
/** Extra referentiepunten per basisskin (alleen waar dat onderdeel bestaat). */
export const BASE_SAMPLES = { skaterFemaleA: { lock: [0.328, 0.197] } };
/** Kleurafstand (0..1 per kanaal, euclidisch) waarbinnen een pixel als 'dezelfde stof' geldt. */
const TOL = { skin: 0.1, hair: 0.14, brow: 0.14, lock: 0.16, top: 0.18, accent: 0.12, pants: 0.2, shoes: 0.12 };
const REGION_KEYS = { head: ['skin', 'hair'], face: ['skin', 'brow', 'lock'], torso: ['skin', 'top', 'accent'], pants: ['skin', 'pants'], shoes: ['skin', 'shoes'], other: ['skin'] };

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
  // gekleurde pony-lok (alleen skaterFemaleA, refs.lock): haarkleur, anders leest hij als een groene oogklep
  if (tgt.hair && !tgt.lock) tgt.lock = tgt.hair;
  const refLum = Object.fromEntries(Object.entries(refs).map(([k, c]) => [k, lum(...c)]));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      let best = null, bestD = Infinity;
      for (const k of REGION_KEYS[regionAt(x, y)]) {
        const c = refs[k];
        if (!c) continue;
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

/** Hertint één atlascel (cell×cell px, rand `gutter`) in place; gedeeld door de hoofdthread en peopleAtlasWorker. */
export function recolorCell(px, refs, pal, { cell, gutter } = ATLAS) {
  const inner = cell - 2 * gutter, clamp01 = (v) => Math.min(0.999, Math.max(0, v));
  return recolorPixels(px, cell, cell, refs, pal,
    (x, y) => skinRegion(clamp01((x + 0.5 - gutter) / inner), clamp01((y + 0.5 - gutter) / inner)));
}

/** Straal van het bovenbeen (m) als rokmaat: dij ~0,125, naar de knie/voet 30% smaller; basis van de rok-push in scripts/bake-people.mjs. */
export const THIGH_R = 0.125;
export const SKIRT_MARGIN = 0.04; // rok blijft zo ver van de dijstraal (ook voor de driehoeken tussen de vertices)
/**
 * Asruimte van één been op hoogte p.y: leg = [heup, knie, voet] ({x,y,z}); geeft {x, z, r, t} (t 0 = heup .. 1 = voet) van het
 * been in het horizontale vlak, met de rokstraal r (dij + SKIRT_MARGIN).
 */
export function legAxisAt(p, leg) {
  const [a, b, c] = leg, seg = p.y > b.y ? [a, b] : [b, c];
  const span = seg[0].y - seg[1].y, t = span > 1e-4 ? Math.min(1, Math.max(0, (seg[0].y - p.y) / span)) : 0;
  return { x: seg[0].x + (seg[1].x - seg[0].x) * t, z: seg[0].z + (seg[1].z - seg[0].z) * t, r: THIGH_R * (1 - 0.3 * t) + SKIRT_MARGIN, t };
}
/** Horizontale speling van punt p tot de benen min de rokstraal (negatief = punt zit in een been). */
export function legClearance(p, legs, thighR = THIGH_R) {
  let m = Infinity;
  for (const leg of legs) {
    const ax = legAxisAt(p, leg);
    m = Math.min(m, Math.hypot(p.x - ax.x, p.z - ax.z) - (ax.r - SKIRT_MARGIN) * (thighR / THIGH_R));
  }
  return m;
}
/** Kleinste speling over de steekpunten van driehoeken (hoeken, randmiddens, zwaartepunt, tweede-orde raster); tri = [{x,y,z}×3]. */
export function triangleClearance(tri, legs) {
  let m = Infinity;
  const N = 4;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) {
    const u = i / N, v = j / N, w = 1 - u - v;
    const p = { x: tri[0].x * u + tri[1].x * v + tri[2].x * w, y: tri[0].y * u + tri[1].y * v + tri[2].y * w, z: tri[0].z * u + tri[1].z * v + tri[2].z * w };
    m = Math.min(m, legClearance(p, legs));
  }
  return m;
}
