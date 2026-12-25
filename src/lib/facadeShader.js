/**
 * Gevelmaterialen en shaderramen voor de gevelgenerator (src/facadegen.js), puur: geen three, getest in
 * tests/facadeShader.test.js. `?ramen=0` in de browser = het oude gedrag (vlakke atlasramen, effen pleister).
 *
 * Delen van de raamshader (kamer achter het glas met een straal door een doos, gordijnen met plooien, de schuine
 * glasreflectie en verre ramen als banden glas) zijn overgenomen en aangepast uit leuven.site,
 * https://github.com/bart6114/leuven.site (client/src/render/buildings.ts, `windowRoom`), onder de MIT-licentie:
 *
 *   Copyright (c) bart6114 (leuven.site)
 *   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 *   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 *   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 *   permit persons to whom the Software is furnished to do so, subject to the following conditions: The above
 *   copyright notice and this permission notice shall be included in all copies or substantial portions of the
 *   Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
 *   LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT
 *   SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 *   OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 *   DEALINGS IN THE SOFTWARE.
 */

/** Muurmateriaal per pand (3 bits in aOpen). Alles behalve baksteen gebruikt de pleister-tintbasis (PLASTER_COLOR). */
export const WALL_MAT = { brick: 0, plaster: 1, stone: 2, wood: 3, concrete: 4, painted: 5, glass: 6 };
const PS_MAT = { brick: 0, plaster: 1, stone: 2, wood: 3, concrete: 4, painted: 5, glass: 6 };
const OSM_MAT = {
  concrete: 4, stone: 2, sandstone: 2, limestone: 2, granite: 2, marble: 2, wood: 3, timber_framing: 3, glass: 6,
  plaster: 1, stucco: 1, render: 1, brick: 0,
};

/**
 * Materiaalcode van een pand. `choice` = facadeOf(bld) ({material, category, source}); de fotometing/spec (`ps.m`)
 * telt alleen als de kleurkeuze er ook uit komt (source 'photo'), anders de categorie of OSM building:material.
 * De code volgt altijd de tintbasis: baksteenbucket → baksteen, pleisterbucket → nooit de kale baksteenfoto
 * (een pleisterpand met 'brick' wordt geschilderde baksteen).
 */
export function wallMaterialCode(choice, ps = null, osmMaterial = null) {
  if (!choice) return WALL_MAT.brick;
  let code;
  if (choice.source === 'photo' && ps?.m != null && PS_MAT[ps.m] != null) code = PS_MAT[ps.m];
  else if (choice.category === 'concrete') code = WALL_MAT.concrete;
  else if (choice.category === 'stone') code = WALL_MAT.stone;
  else if (osmMaterial && OSM_MAT[osmMaterial] != null) code = OSM_MAT[osmMaterial];
  else code = choice.material === 'plaster' ? WALL_MAT.plaster : WALL_MAT.brick;
  // tintbasis moet kloppen: baksteenfoto alleen bij de baksteenbucket, de rest rekent met de pleisterbasis
  if (choice.material === 'plaster' && code === WALL_MAT.brick) code = WALL_MAT.painted;
  if (choice.material !== 'plaster' && code !== WALL_MAT.brick) code = WALL_MAT.brick;
  return code;
}

/**
 * Masker voor de 3D-gevels (agent gevel3d): `bld.noShaderWindows` = true | 'alles' → geen shaderramen, -deuren,
 * -puien en -lijsten op de straatgevel (alleen muurmateriaal); 'boven' → alleen boven de begane grond (pui blijft).
 * Waarde 0 = gewoon, 1 = boven, 2 = alles.
 */
export const WINDOW_MASK = { none: 0, upper: 1, all: 2 };
export function windowMaskOf(bld) {
  const v = bld?.noShaderWindows;
  if (v === 'boven') return WINDOW_MASK.upper;
  if (v === true || v === 'alles') return WINDOW_MASK.all;
  return WINDOW_MASK.none;
}

/** aOpen (Uint16): bits 0–9 openingstijden-index (< 1024), 10–12 muurmateriaal, 13–14 raammasker. */
export const OPEN_BITS = 1024;
export function encodeOpen(open, mat = 0, mask = 0) {
  const o = Math.max(0, Math.min(OPEN_BITS - 1, Math.floor(open) || 0));
  return o + OPEN_BITS * ((mat & 7) + 8 * (mask & 3));
}
export function decodeOpen(v) {
  const hi = Math.floor(v / OPEN_BITS);
  return { open: v % OPEN_BITS, mat: hi % 8, mask: Math.floor(hi / 8) };
}

/** Glasmarkering in de kleuratlas: glas heeft precies deze alfa (0–255); de shader vervangt die pixels. */
export const GLASS_ALPHA = 230;
/** Diepte (m) van het kozijn achter het muurvlak (negge). */
export const REVEAL_DEPTH = 0.12;

/**
 * Detailniveau uit de pixelmaat op de muur (m per pixel): `near` 1 = kamer, negge en normal maps volledig;
 * `far` 1 = alleen nog banden glas per verdieping (vanaf ~80 m bij 1080p). Zelfde constanten als de GLSL.
 */
export const LOD = { near0: 0.03, near1: 0.07, far0: 0.07, far1: 0.12 };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function lodWeights(px) {
  return { near: 1 - smooth(LOD.near0, LOD.near1, px), far: smooth(LOD.far0, LOD.far1, px) };
}

/** Soorten raamrechthoeken in de atlas: 0 venster (met negge), 1 etalage, 2 los glas (deur, bovenlicht). */
export const WIN_KIND = { window: 0, shop: 1, pane: 2 };
export const MAX_WINDOWS = 64, MAX_PER_CELL = 8;

/**
 * Raamtabel voor de shader. `records` = [{cell, x, y, w, h, W, H, kind}] in celmeters (x, y linksonder); uit:
 * `cells` (vec2 per cel: start, aantal) en `wins` (vec4 per raam: midden x + 10·soort, midden y, halve breedte,
 * halve hoogte, genormaliseerd op de cel). Per cel het grootste raam eerst (= het raam van de verre glasband);
 * hooguit MAX_PER_CELL per cel en MAX_WINDOWS in totaal (de rest valt weg: tekent als vlak atlasglas).
 */
export function packWindowTable(records, nCells) {
  const cells = new Float32Array(nCells * 2), wins = new Float32Array(MAX_WINDOWS * 4);
  let n = 0;
  for (let c = 0; c < nCells; c++) {
    const list = records.filter((r) => r.cell === c && r.w > 0 && r.h > 0)
      .sort((a, b) => b.w * b.h - a.w * a.h).slice(0, MAX_PER_CELL);
    const start = n;
    for (const r of list) {
      if (n >= MAX_WINDOWS) break;
      const cx = (r.x + r.w / 2) / r.W, cy = (r.y + r.h / 2) / r.H;
      wins.set([cx + 10 * r.kind, cy, r.w / 2 / r.W, r.h / 2 / r.H], n * 4);
      n++;
    }
    cells[c * 2] = start; cells[c * 2 + 1] = n - start;
  }
  return { cells, wins, count: n };
}

const f = (v) => v.toFixed(4);

/** Interieurtype → soort (0 = mix: per pand 1–5), kleurtemperatuur en nachttint; ook zonder ?ramen (facadegen). */
export const SHOP_KIND_GLSL = /* glsl */`
float fsShopKind(float kind, float seed) { return kind > 0.5 ? kind : 1.0 + floor(fract(seed * 7.13) * 4.999); }
// kleurtemperatuur 0 = 2700 K … 1 = 5000 K
float fsShopKelvin(float k, float seed) {
  float s = fract(seed * 3.77);
  return k < 1.5 ? 0.45 + 0.35 * s : k < 2.5 ? 0.85 + 0.15 * s : k < 3.5 ? 0.12 * s : k < 4.5 ? 0.35 + 0.35 * s
    : k < 5.5 ? 0.9 + 0.1 * s : k < 6.5 ? 0.06 * s : k < 7.5 ? 0.45 + 0.4 * s : 0.75;
}
/** Nachtgloed t.o.v. de warme emissive (#ffd890): warm = 1, koel wit = blauwer. */
vec3 fsShopTint(float kind, float seed) {
  float k = fsShopKind(kind, seed);
  return mix(vec3(1.0), vec3(0.78, 1.04, 1.6), fsShopKelvin(k, seed));
}
`;

/** Gedeelde GLSL: ruis, muurmaterialen, kamer achter het glas, etalage. */
export const FACADE_SHADER_GLSL = /* glsl */`
float fsHash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fsNoise(vec2 p) {
  vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(fsHash2(i), fsHash2(i + vec2(1.0, 0.0)), u.x), mix(fsHash2(i + vec2(0.0, 1.0)), fsHash2(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fsLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// tintbasis (lineair) van de baksteen- en pleisterfoto: BRICK_BASE #a0a0a0 en PLASTER_COLOR #d4d4d4
const float FS_BRICK_G = 0.3515;
const float FS_PLASTER_G = 0.6584;
/**
 * Muurmateriaal: neutrale albedo (de pandkleur komt erna als vertexkleur) en een normaal in het muurvlak
 * (x langs de muur, y omhoog, z naar buiten). fine = 1 dichtbij, 0 ver (geen korrel/reliëf meer: geen glinstering).
 */
vec3 fsWall(float mat, vec2 wm, float seed, float fine, vec3 brick, vec3 brickN, vec3 plaster, vec3 plasterN, out vec3 nT) {
  vec2 so = vec2(seed * 7.13, seed * 3.71);
  float mott = fsNoise(wm * 0.45 + so) - 0.5;               // vlekken en verwering (~2 m)
  float grain = (fsNoise(wm * 21.0 + so) - 0.5) * fine;     // korrel (~5 cm)
  vec3 alb; vec2 n = vec2(0.0);
  if (mat < 0.5) {            // baksteen: foto met meer verschil per steen, normal map voor de voegen
    alb = max(vec3(0.0), FS_BRICK_G + (brick - FS_BRICK_G) * 1.25) * (1.0 + 0.07 * mott);
    n = brickN.xy * 1.1;
  } else if (mat < 1.5 || mat > 5.5) { // pleister/stuc: foto + korrel + vlekken, reliëf uit de pleister-normal map
    float rain = fsNoise(vec2(wm.x * 2.7, wm.y * 0.22) + so) - 0.5; // regenstrepen (verticaal uitgerekt)
    alb = plaster * (1.0 + 0.16 * mott + 0.08 * grain + 0.07 * rain);
    float fineN = fsNoise(wm * 48.0 + so) - 0.5;
    n = plasterN.xy * 0.9 + vec2(grain, fineN * fine) * 0.35;
  } else if (mat < 2.5) {     // natuursteen: lagen van 0,3–0,5 m, blokken 0,7–1,2 m in verband, smalle voegen
    float row = floor(wm.y / 0.42);
    float bl = 0.75 + 0.45 * fsHash2(vec2(row, seed + 3.0));
    float bx = (wm.x + fsHash2(vec2(row, seed + 7.0)) * bl) / bl;
    vec2 q = vec2(fract(bx) * bl, fract(wm.y / 0.42) * 0.42);
    float jd = min(min(q.x, bl - q.x), min(q.y, 0.42 - q.y));
    float joint = 1.0 - smoothstep(0.004, 0.011, jd);
    float tone = fsHash2(vec2(floor(bx), row) + so) - 0.5;
    alb = plaster * (1.0 + 0.10 * tone + 0.07 * mott + 0.06 * grain) * (1.0 - 0.30 * joint * fine);
    // afgeschuinde blokranden: vlak kantelt naar de dichtstbijzijnde voeg
    float dxj = min(q.x, bl - q.x), dyj = min(q.y, 0.42 - q.y);
    n = vec2((q.x < bl * 0.5 ? -1.0 : 1.0) * (1.0 - smoothstep(0.006, 0.03, dxj)), (q.y < 0.21 ? -1.0 : 1.0) * (1.0 - smoothstep(0.006, 0.03, dyj))) * 0.5;
    n += plasterN.xy * 0.5 + grain * 0.3;
  } else if (mat < 3.5) {     // hout: liggende planken (rabat) met schaduwlijn en nerf
    float fy = fract(wm.y / 0.15), r = floor(wm.y / 0.15);
    float tone = fsHash2(vec2(r, seed)) - 0.5;
    float nerf = (fsNoise(vec2(wm.x * 0.9, wm.y * 45.0) + so) - 0.5) * fine;
    alb = vec3(FS_PLASTER_G) * (1.0 + 0.10 * tone + 0.16 * nerf + 0.05 * mott) * (0.80 + 0.20 * smoothstep(0.0, 0.22, fy));
    n = vec2(nerf * 0.15, -0.18 - 0.6 * (1.0 - smoothstep(0.0, 0.12, fy))) * fine;
  } else if (mat < 4.5) {     // beton: bekistingspanelen met naden, ankergaten en vlekken
    vec2 pnl = vec2(2.4, 1.2);
    vec2 pf = fract(wm / pnl) * pnl, pc = floor(wm / pnl);
    float jd = min(min(pf.x, pnl.x - pf.x), min(pf.y, pnl.y - pf.y));
    float joint = 1.0 - smoothstep(0.004, 0.012, jd);
    vec2 hp = mod(pf + 0.3, vec2(0.6)) - 0.3;
    float hole = 1.0 - smoothstep(0.012, 0.02, length(hp));
    float tone = fsHash2(pc + so) - 0.5;
    alb = plaster * (0.96 + 0.07 * tone + 0.10 * mott + 0.07 * grain) * (1.0 - 0.22 * joint * fine) * (1.0 - 0.35 * hole * fine);
    n = plasterN.xy * 0.6 + grain * 0.4;
  } else {                    // geschilderde baksteen: verflaag in de pandkleur, steen en voeg blijven zichtbaar in het reliëf
    float ratio = fsLum(brick) / FS_BRICK_G;
    alb = vec3(FS_PLASTER_G) * (1.0 + 0.12 * (ratio - 1.0)) * (1.0 + 0.06 * mott + 0.03 * grain);
    n = brickN.xy * 0.8;
  }
  nT = normalize(vec3(n * fine, 1.0));
  return alb;
}
/**
 * Kamer achter het glas (naar leuven.site windowRoom, MIT): straal vanaf het glas door een doos (zijwanden, vloer,
 * plafond, achterwand op 2,5–4 m), met een kast/schilderij, licht dat naar achteren afneemt en gordijnen of vitrage
 * per raam. pane: m vanaf het raammidden op het glas; halfM: halve glasmaat; sight: laterale verschuiving per m diepte.
 * Uit: kleur (lineair) en via 'lit' het patroon voor de nachtverlichting.
 */
vec3 fsRoom(vec2 pane, vec2 halfM, vec2 sight, float id, out float lit) {
  vec2 ray = -sight;
  float hw = max(halfM.x + 0.7, 1.3);
  float floorY = -halfM.y - 0.85, ceilY = halfM.y + 0.35;
  float back = 2.5 + 1.6 * id;
  float tx = abs(ray.x) > 1e-4 ? ((ray.x > 0.0 ? hw : -hw) - pane.x) / ray.x : 1e4;
  float ty = abs(ray.y) > 1e-4 ? ((ray.y > 0.0 ? ceilY : floorY) - pane.y) / ray.y : 1e4;
  float t = min(back, min(tx, ty));
  vec2 at = pane + ray * t;
  vec3 wallC = mix(vec3(0.11, 0.105, 0.095), vec3(0.16, 0.13, 0.10), fract(id * 3.7));
  vec3 room = wallC;
  if (t == ty) {
    room = ray.y < 0.0 ? vec3(0.13, 0.09, 0.06) * (0.85 + 0.25 * fsNoise(vec2(at.x * 7.0, t * 2.0) + id * 9.0)) : vec3(0.19, 0.185, 0.17);
  } else if (t == tx) {
    room *= 0.82 + 0.2 * exp(-t * 0.7);
  } else {
    vec2 pr = abs(at - vec2((id - 0.45) * hw, 0.25 + 0.5 * fract(id * 5.3)));
    float framed = (1.0 - smoothstep(0.22, 0.25, pr.x)) * (1.0 - smoothstep(0.28, 0.31, pr.y));
    room = mix(room, mix(vec3(0.06, 0.05, 0.04), vec3(0.28, 0.22, 0.12), step(0.6, fract(id * 11.0))), framed * 0.85);
    float kast = step(abs(at.x + (id - 0.5) * hw * 0.9), 0.45) * step(at.y, floorY + 1.9) * step(0.35, fract(id * 17.0));
    room = mix(room, vec3(0.07, 0.05, 0.035), kast * 0.9);
  }
  room *= 0.55 + 0.45 * exp(-t * 0.6);
  lit = fsLum(room) / 0.12;
  // gordijnen aan de zijkant en/of vitrage, net achter het glas
  float g = fract(id * 7.31 + 0.17);
  float fx = pane.x + ray.x * 0.08;
  float fold = 0.70 + 0.30 * cos(fx * 52.0 + cos(fx * 17.0) * 0.4);
  float side = step(0.52, g) * smoothstep(halfM.x * (0.55 + 0.25 * fract(id * 3.1)), halfM.x * (0.62 + 0.25 * fract(id * 3.1)), abs(fx));
  vec3 cloth = mix(mix(vec3(0.42, 0.36, 0.27), vec3(0.20, 0.26, 0.22), step(0.5, fract(id * 13.0))), vec3(0.32, 0.10, 0.08), step(0.85, fract(id * 5.7)));
  room = mix(room, cloth * fold, side * 0.95);
  float vitrage = step(g, 0.34) * step(0.12, g) * (1.0 - smoothstep(halfM.y * (0.1 + 0.8 * fract(id * 2.3)), halfM.y * (0.15 + 0.8 * fract(id * 2.3)), pane.y + ray.y * 0.05));
  float vfold = 0.85 + 0.15 * cos(fx * 90.0);
  room = mix(room, vec3(0.36, 0.35, 0.33) * vfold, vitrage * 0.45);
  lit = mix(lit, 1.8 * fold, side) * (1.0 + vitrage * 0.6);
  return room;
}
/**
 * Etalage per soort zaak (lib/shopInterior.js INTERIOR): kind 1 kleding, 2 supermarkt/drogist, 3 boeken/cadeau,
 * 4 schoenen/sieraden/optiek, 5 elektronica, 6 horeca, 7 bank/kantoor/kapper, 8 leeg/te huur; 0 = onbekend → per pand
 * (seed) een van 1–5. seed (0–1, per pand) varieert wandkleur, vloer (hout/tegel/beton), lichtkleur (2700–5000 K),
 * diepte en dichtheid. Straal vanaf het glas door een doos (vloer, plafond met spots of TL, zij- en achterwand met de
 * wandinrichting); losse objecten (paspop, gondel, tafel, vitrine, balie) zijn silhouetten op een vaste diepte.
 */
${SHOP_KIND_GLSL}
// silhouet: rechthoek x ∈ [x0, x1], h ∈ [h0, h1]
float fsBox(vec2 p, float x0, float x1, float h0, float h1) { return step(x0, p.x) * step(p.x, x1) * step(h0, p.y) * step(p.y, h1); }
vec3 fsShop(vec2 pane, vec2 halfM, vec2 sight, float id, float kind, float seed, out float lit) {
  float k = fsShopKind(kind, seed);
  float s1 = fract(seed * 5.31), s2 = fract(seed * 11.7), s3 = fract(seed * 17.9);
  vec2 ray = -sight;
  float hw = max(halfM.x + 0.4, 2.2 + 1.4 * s1);
  float floorY = -halfM.y - 0.1, ceilY = halfM.y + 0.4 + 0.5 * s2;
  float back = (k > 1.5 && k < 2.5 ? 6.0 : k > 7.5 ? 3.0 : 3.5) + 2.5 * fract(id * 0.37 + s3);
  float tx = abs(ray.x) > 1e-4 ? ((ray.x > 0.0 ? hw : -hw) - pane.x) / ray.x : 1e4;
  float ty = abs(ray.y) > 1e-4 ? ((ray.y > 0.0 ? ceilY : floorY) - pane.y) / ray.y : 1e4;
  float t = min(back, min(tx, ty));
  vec2 at = pane + ray * t;
  float hgt = at.y - floorY; // hoogte boven de vloer
  float kel = fsShopKelvin(k, seed);
  vec3 light = mix(vec3(1.0, 0.80, 0.58), vec3(0.92, 0.97, 1.05), kel); // lichtkleur in de zaak
  float dense = 0.55 + 0.4 * s3; // dichtheid van de inrichting
  // wandkleur per soort (met variatie)
  vec3 wallC = k < 1.5 ? mix(vec3(0.62, 0.61, 0.58), vec3(0.42, 0.40, 0.37), step(0.7, s2))
    : k < 2.5 ? vec3(0.58, 0.58, 0.56)
    : k < 3.5 ? mix(vec3(0.20, 0.13, 0.08), vec3(0.30, 0.22, 0.14), s2)
    : k < 4.5 ? mix(vec3(0.55, 0.52, 0.48), vec3(0.30, 0.33, 0.36), step(0.6, s2))
    : k < 5.5 ? vec3(0.62, 0.63, 0.64)
    : k < 6.5 ? mix(vec3(0.26, 0.16, 0.10), vec3(0.40, 0.30, 0.20), s2)
    : k < 7.5 ? mix(vec3(0.50, 0.48, 0.44), vec3(0.36, 0.38, 0.40), s2)
    : vec3(0.60, 0.59, 0.56);
  vec3 c = wallC;
  float lamp = 0.0; // lichtpunten (overdag lichter, 's nachts het nachtpatroon)
  if (t == ty && ray.y < 0.0) {
    // vloer: 0 hout, 1 tegel, 2 beton (per soort met variatie)
    float fl = k < 1.5 ? (s1 < 0.5 ? 0.0 : 2.0) : k < 2.5 ? 1.0 : k < 3.5 ? 0.0 : k < 4.5 ? (s1 < 0.6 ? 1.0 : 0.0)
      : k < 5.5 ? 2.0 : k < 6.5 ? 0.0 : k < 7.5 ? 1.0 : 2.0;
    if (fl < 0.5) {
      float pl = floor(at.x / 0.14);
      c = mix(vec3(0.30, 0.20, 0.12), vec3(0.42, 0.31, 0.20), s2) * (0.85 + 0.3 * fsHash2(vec2(pl, floor(t / 1.1 + pl * 0.37))));
    } else if (fl < 1.5) {
      vec2 g = fract(vec2(at.x, t) / 0.6);
      float joint = step(min(min(g.x, 1.0 - g.x), min(g.y, 1.0 - g.y)), 0.03);
      c = mix(mix(vec3(0.52, 0.51, 0.48), vec3(0.30, 0.30, 0.30), step(0.65, s2)), vec3(0.22), joint * 0.6);
    } else {
      c = vec3(0.38, 0.37, 0.35) * (0.85 + 0.25 * fsNoise(vec2(at.x * 1.5, t * 1.5) + seed * 40.0));
    }
  } else if (t == ty) {
    c = vec3(0.55, 0.55, 0.53);
    vec2 cp = vec2(at.x, t);
    if (k > 1.5 && k < 2.5 || k > 4.5 && k < 5.5 || k > 7.5) {
      // TL-balken in de lengterichting (leeg: uit, losse kabels)
      float bar = 1.0 - smoothstep(0.05, 0.08, abs(fract(at.x / 1.3) - 0.5) * 1.3);
      lamp = k > 7.5 ? 0.0 : bar;
      if (k > 7.5) c = mix(c, vec3(0.08), (1.0 - smoothstep(0.008, 0.02, abs(fract(at.x / 0.9 + 0.3) - 0.5) * 0.9)) * 0.8);
    } else {
      float sp = 1.0 / (0.9 + 0.5 * s1);
      lamp = 1.0 - smoothstep(0.06, 0.12, length(fract(cp * sp) - 0.5) / sp);
    }
    c = mix(c, vec3(1.5, 1.45, 1.35), lamp);
  } else {
    float along = t == tx ? t : at.x;
    if (k < 1.5) {
      // kleding: roede op 1,5 m met hangende kledingstukken, erboven een plank met stapels
      // kledingstukken ~0,42 m breed (geen 9 cm-strepen = geen barcode van dichtbij); per hanger 8% tintvariatie, een smalle naad tussen stukken
      float slot = floor(along / 0.42);
      float hanger = floor(along / 0.07);
      vec3 cloth = mix(vec3(0.08), vec3(0.55, 0.50, 0.46), fsHash2(vec2(slot, id + 3.0))) * mix(vec3(1.0), vec3(fsHash2(vec2(slot, 1.0)), fsHash2(vec2(slot, 2.0)), fsHash2(vec2(slot, 4.0))) * 1.4, 0.45 * s2);
      cloth *= 0.92 + 0.16 * fsHash2(vec2(hanger, id + 11.0));
      float hang = step(0.5 + 0.35 * fsHash2(vec2(slot, 7.0)), hgt) * step(hgt, 1.5) * step(fsHash2(vec2(floor(along / 1.6), 5.0)), dense + 0.2);
      c = mix(c, cloth, hang * step(0.06, fract(along / 0.42)) * (1.0 - 0.25 * smoothstep(0.7, 1.0, fract(along / 0.42))));
      c = mix(c, vec3(0.75), step(abs(hgt - 1.52), 0.015));
      float stack = step(1.95, hgt) * step(hgt, 1.95 + 0.25 * fsHash2(vec2(floor(along / 0.35), 9.0))) * step(0.35, fract(along / 0.35));
      c = mix(c, cloth * 1.1, stack * step(0.4, dense));
      c = mix(c, vec3(0.7), step(abs(hgt - 1.94), 0.012));
    } else if (k < 2.5) {
      // supermarkt/drogist: volle hoge schappen, planken om de 0,4 m
      float lvl = floor(hgt / 0.4);
      float slot = floor(along / 0.11);
      vec3 prod = 0.10 + 0.5 * vec3(fsHash2(vec2(slot, lvl + id * 31.0)), fsHash2(vec2(slot + 5.0, lvl)), fsHash2(vec2(slot + 9.0, lvl + 3.0)));
      float onShelf = step(0.15, hgt) * step(hgt, 2.0);
      float fill = step(0.08, fsHash2(vec2(slot * 1.3, lvl + 2.0))) * step(fract(hgt / 0.4), 0.82);
      c = mix(c, prod, onShelf * fill);
      c = mix(c, vec3(0.70, 0.70, 0.68), onShelf * (1.0 - step(0.05, fract(hgt / 0.4))));
    } else if (k < 3.5) {
      // boeken/cadeau: houten kasten, ruggen van boeken
      float lvl = floor(hgt / 0.34);
      float slot = floor(along / 0.035);
      float bh = 0.20 + 0.10 * fsHash2(vec2(slot, lvl));
      vec3 spine = mix(vec3(0.10, 0.08, 0.06), vec3(0.45, 0.38, 0.28), fsHash2(vec2(slot, lvl + 4.0))) * mix(vec3(1.0), vec3(1.3, 0.7, 0.5), step(0.8, fsHash2(vec2(slot + 2.0, lvl))));
      float onCase = step(0.1, hgt) * step(hgt, 2.3);
      float book = step(fract(hgt / 0.34) * 0.34, bh) * step(0.25 - 0.2 * dense, fsHash2(vec2(floor(along / 0.5), lvl + 8.0)));
      c = mix(c, spine, onCase * book);
      c = mix(c, wallC * 1.6, onCase * (1.0 - step(0.06, fract(hgt / 0.34))));
    } else if (k < 4.5) {
      // schoenen/sieraden/optiek: twee wandplanken met losse objecten, veel lege wand, spotjes op de wand
      float slot = floor(along / 0.32);
      float lvl = hgt < 1.35 ? 0.0 : 1.0;
      float py = hgt - (lvl < 0.5 ? 1.05 : 1.55);
      float obj = step(0.0, py) * step(py, 0.12 + 0.06 * fsHash2(vec2(slot, lvl))) * step(abs(fract(along / 0.32) - 0.5), 0.2)
        * step(fsHash2(vec2(slot, lvl + 6.0)), 0.35 + 0.4 * dense) * step(0.9, hgt) * step(hgt, 1.85);
      c *= 1.0 + 0.45 * exp(-pow((fract(along / 1.2) - 0.5) * 3.0, 2.0) - pow((hgt - 1.9) * 1.6, 2.0)); // lichtvlek per spot
      c = mix(c, vec3(0.85, 0.85, 0.83), step(abs(py + 0.01), 0.012) * step(0.9, hgt) * step(hgt, 1.85));
      c = mix(c, mix(vec3(0.05), vec3(0.7, 0.55, 0.3), fsHash2(vec2(slot, lvl + 2.0))), obj);
    } else if (k < 5.5) {
      // elektronica: grote schermen en wandpanelen met telefoons
      float slot = floor(along / 1.4), u = fract(along / 1.4);
      float scr = step(0.08, u) * step(u, 0.72) * step(1.15, hgt) * step(hgt, 1.75);
      vec3 img = mix(vec3(0.05, 0.12, 0.25), vec3(0.6, 0.75, 0.9), smoothstep(1.15, 1.75, hgt)) * (0.7 + 0.6 * fsHash2(vec2(slot, 3.0)));
      c = mix(c, vec3(0.03), step(0.06, u) * step(u, 0.74) * step(1.13, hgt) * step(hgt, 1.77));
      c = mix(c, img, scr);
      lamp = scr * 0.8;
      float ph = step(0.8, u) * step(1.0, hgt) * step(hgt, 1.6) * step(0.35, fract(along / 0.12)) * step(0.3, fract(hgt / 0.2));
      c = mix(c, vec3(0.04), ph);
    } else if (k < 6.5) {
      // horeca: lambrisering, lijsten, achter de bar flessen
      c = mix(c, c * 0.55, step(hgt, 1.0));
      float fr = fsBox(vec2(fract(along / 1.7), hgt), 0.3, 0.7, 1.35, 1.85);
      c = mix(c, mix(vec3(0.05, 0.04, 0.03), vec3(0.35, 0.28, 0.16), s1), fr * step(0.5, fsHash2(vec2(floor(along / 1.7), 2.0))));
      if (t >= back) {
        float bl = floor(hgt / 0.35), bs = floor(at.x / 0.09);
        float bottle = step(1.2, hgt) * step(hgt, 2.15) * step(fract(hgt / 0.35) * 0.35, 0.26 * fsHash2(vec2(bs, bl)) + 0.06) * step(0.3, fract(at.x / 0.09));
        c = mix(c, mix(vec3(0.15, 0.32, 0.12), vec3(0.6, 0.38, 0.12), fsHash2(vec2(bs, bl + 2.0))) * 1.4, bottle);
        lamp = bottle * 0.5;
      }
    } else if (k < 7.5) {
      // bank/kantoor/kapper: spiegels (licht, koel) en posters
      float u = fract(along / 1.3);
      float mir = step(0.2, u) * step(u, 0.75) * step(0.9, hgt) * step(hgt, 1.85);
      c = mix(c, vec3(0.55, 0.62, 0.68) * (0.8 + 0.4 * smoothstep(0.9, 1.85, hgt)), mir * step(t, tx + 0.001));
      c = mix(c, mix(vec3(0.6, 0.2, 0.15), vec3(0.15, 0.3, 0.55), s1), fsBox(vec2(at.x, hgt), -0.4, 0.4, 1.3, 1.9) * step(back, t));
    } else {
      // leeg: kale wand met vlekken waar de inrichting heeft gestaan
      c *= 0.88 + 0.12 * fsNoise(vec2(along * 2.0, hgt * 2.0) + id * 7.0);
      c = mix(c, c * 1.12, fsBox(vec2(fract(along / 2.2), hgt), 0.1, 0.8, 0.3, 2.0));
    }
    if (t == tx) c *= 0.85;
  }
  // losse objecten in de ruimte (ver → dichtbij), silhouet op een vaste diepte d
  if (k < 1.5) {
    float d = 2.2 + s1;
    vec2 p = pane + ray * d; float h = p.y - floorY;
    float slot = floor(p.x / 0.08);
    float rack = step(d, t) * step(abs(p.x - (s2 - 0.5) * hw * 0.6), 0.7) * step(0.45 + 0.3 * fsHash2(vec2(slot, 3.0)), h) * step(h, 1.38) * step(0.1, fract(p.x / 0.08));
    c = mix(c, mix(vec3(0.06), vec3(0.6, 0.55, 0.5), fsHash2(vec2(slot, 8.0))) * light, rack);
    // paspop vlak achter het glas
    float d2 = 0.7 + 0.2 * s3;
    vec2 q = pane + ray * d2; float qh = q.y - floorY;
    float mx = (fract(id * 3.3 + s1) - 0.5) * halfM.x * 1.2;
    float dx = abs(q.x - mx);
    float body = step(d2, t) * step(0.05, qh) * step(qh, 1.5) * step(dx, mix(0.07, 0.19, smoothstep(0.85, 1.05, qh)) * (1.0 - 0.25 * smoothstep(1.3, 1.5, qh)));
    float head = step(d2, t) * step(length(vec2(dx, qh - 1.62)), 0.11);
    vec3 outfit = mix(vec3(0.08), vec3(0.7, 0.62, 0.55), fsHash2(vec2(id, 4.0))) * mix(vec3(1.0), vec3(0.6, 0.75, 1.2), step(0.6, s2));
    c = mix(c, mix(vec3(0.75, 0.73, 0.70), outfit, step(0.75, qh) * step(qh, 1.48)), max(body, head));
  } else if (k < 2.5) {
    // gondels: halfhoge schappen vol producten met een looppad ertussen
    float d = 1.6 + 0.6 * s1;
    vec2 p = pane + ray * d; float h = p.y - floorY;
    float aisle = step(0.75, abs(fract(p.x / 3.0 + s2) - 0.5) * 3.0);
    float slot = floor(p.x / 0.11), lvl = floor(h / 0.38);
    vec3 prod = 0.12 + 0.5 * vec3(fsHash2(vec2(slot, lvl + 1.0)), fsHash2(vec2(slot + 3.0, lvl)), fsHash2(vec2(slot + 7.0, lvl + 5.0)));
    float g = step(d, t) * aisle * step(0.1, h) * step(h, 1.55);
    c = mix(c, mix(prod, vec3(0.72), 1.0 - step(0.06, fract(h / 0.38))), g);
  } else if (k < 3.5) {
    // tafel met stapels boeken
    float d = 1.3 + 0.5 * s1;
    vec2 p = pane + ray * d; float h = p.y - floorY;
    float cx = (s2 - 0.5) * hw * 0.6;
    float table = step(d, t) * step(abs(p.x - cx), 0.75) * step(0.70, h) * step(h, 0.78);
    float legs = step(d, t) * step(abs(abs(p.x - cx) - 0.68), 0.04) * step(h, 0.72);
    float st = floor((p.x - cx) / 0.28);
    float stack = step(d, t) * step(abs(p.x - cx), 0.7) * step(0.78, h) * step(h, 0.80 + 0.22 * fsHash2(vec2(st, 3.0))) * step(0.15, fract((p.x - cx) / 0.28));
    c = mix(c, vec3(0.22, 0.15, 0.09), max(table, legs));
    c = mix(c, mix(vec3(0.15, 0.12, 0.10), vec3(0.65, 0.55, 0.40), fsHash2(vec2(st, floor(h / 0.03)))) * mix(vec3(1.0), vec3(1.3, 0.6, 0.45), step(0.75, fsHash2(vec2(st, 9.0)))), stack);
  } else if (k < 4.5) {
    // lage vitrines: kast met glazen bovenkant en losse objecten
    float d = 1.2 + 0.5 * s1;
    vec2 p = pane + ray * d; float h = p.y - floorY;
    float cx = (s2 - 0.5) * hw * 0.5;
    float inX = step(abs(p.x - cx), 0.6) * step(d, t);
    c = mix(c, mix(vec3(0.75, 0.74, 0.71), vec3(0.12), step(0.6, s3)), inX * step(h, 0.75));
    c = mix(c, c * 0.8 + vec3(0.12, 0.13, 0.14), inX * step(0.75, h) * step(h, 1.0));
    c = mix(c, vec3(0.9, 0.82, 0.55), inX * step(0.78, h) * step(h, 0.84) * step(0.6, fract((p.x - cx) / 0.2)));
    lamp = max(lamp, inX * step(0.75, h) * step(h, 1.0) * 0.4);
  } else if (k < 5.5) {
    // lichte tafels met schermpjes
    float d = 1.4 + 0.4 * s1;
    vec2 p = pane + ray * d; float h = p.y - floorY;
    float cx = (s2 - 0.5) * hw * 0.5;
    float inX = step(abs(p.x - cx), 0.8) * step(d, t);
    c = mix(c, vec3(0.85, 0.85, 0.84), inX * step(h, 0.9));
    float dev = inX * step(0.9, h) * step(h, 1.04) * step(0.45, fract((p.x - cx) / 0.3));
    c = mix(c, vec3(0.03), dev);
    c = mix(c, vec3(0.3, 0.5, 0.75), dev * step(0.92, h) * step(h, 1.02) * step(0.5, fract((p.x - cx) / 0.3)));
    lamp = max(lamp, dev * 0.6);
  } else if (k < 6.5) {
    // bar achterin, tafeltjes met stoelen voorin
    float db = max(back - 0.9, 1.5);
    vec2 b = pane + ray * db; float bh = b.y - floorY;
    c = mix(c, vec3(0.16, 0.10, 0.06), step(db, t) * step(abs(b.x), hw * 0.7) * step(bh, 1.1));
    for (int i = 0; i < 2; i++) {
      float d = i == 0 ? 2.3 + 0.4 * s1 : 1.0 + 0.3 * s2;
      vec2 p = pane + ray * d; float h = p.y - floorY;
      float cx = (fract(id * 2.1 + float(i) * 0.43 + s3) - 0.5) * hw;
      float dx = p.x - cx;
      float tab = step(abs(dx), 0.38) * step(0.72, h) * step(h, 0.77) + step(abs(dx), 0.04) * step(h, 0.74);
      float chair = step(abs(abs(dx) - 0.55), 0.18) * step(0.42, h) * step(h, 0.47) + step(abs(abs(dx) - 0.70), 0.025) * step(h, 0.95);
      c = mix(c, vec3(0.09, 0.06, 0.04), step(d, t) * clamp(tab + chair, 0.0, 1.0));
    }
  } else if (k < 7.5) {
    // balie dwars door de ruimte, stoel(en) ervoor
    float d = 2.2 + 0.6 * s1;
    vec2 p = pane + ray * d; float h = p.y - floorY;
    float cx = (s2 - 0.5) * hw * 0.4;
    c = mix(c, mix(vec3(0.72, 0.70, 0.66), vec3(0.18, 0.16, 0.15), step(0.5, s3)), step(d, t) * step(abs(p.x - cx), 1.0) * step(h, 1.05));
    vec2 q = pane + ray * 1.1; float qh = q.y - floorY;
    float dx = abs(q.x - cx - 0.6);
    float ch = step(1.1, t) * (step(dx, 0.25) * step(0.42, qh) * step(qh, 0.55) + step(abs(dx - 0.22), 0.04) * step(qh, 1.05) + step(dx, 0.05) * step(qh, 0.45));
    c = mix(c, vec3(0.06), clamp(ch, 0.0, 1.0));
  }
  float bright = k > 1.5 && k < 2.5 || k > 4.5 && k < 5.5 ? 0.78 : k > 2.5 && k < 3.5 || k > 5.5 && k < 6.5 ? 0.5 : k > 7.5 ? 0.5 : 0.66;
  c *= (0.75 + 0.25 * exp(-t * 0.25)) * bright * mix(vec3(1.0), light, 0.35);
  lit = (0.6 + fsLum(c) * 5.0 + lamp * 1.5) * (k > 7.5 ? 0.15 : 1.0);
  if (k > 7.5) {
    // "te huur": papier op het glas (alleen op sommige ruiten), met rode letters
    vec2 pp = pane - vec2((fract(id * 5.1) - 0.5) * halfM.x * 0.8, halfM.y * 0.15);
    float paper = step(abs(pp.x), 0.21) * step(abs(pp.y), 0.15) * step(0.35, fract(id * 9.7 + s1));
    float letters = step(abs(pp.y - 0.04), 0.035) * step(abs(pp.x), 0.17) * step(0.3, fract(pp.x / 0.045))
      + step(abs(pp.y + 0.06), 0.015) * step(abs(pp.x), 0.15);
    c = mix(c, mix(vec3(0.85, 0.84, 0.80), vec3(0.55, 0.05, 0.04), clamp(letters, 0.0, 1.0)), paper);
    lit = mix(lit, 0.3, paper);
  }
  if (k > 5.5 && k < 6.5) { // cafégordijn op de onderste helft
    float cg = (1.0 - smoothstep(-0.05, 0.0, pane.y + ray.y * 0.05 - (-halfM.y + halfM.y * 0.9))) * step(0.3, s1);
    c = mix(c, vec3(0.70, 0.64, 0.52) * (0.85 + 0.15 * cos(pane.x * 70.0)), cg * 0.85);
    lit = mix(lit, 1.6, cg);
  }
  return c;
}
float fsNear(float px) { return 1.0 - smoothstep(${f(LOD.near0)}, ${f(LOD.near1)}, px); }
float fsFar(float px) { return smoothstep(${f(LOD.far0)}, ${f(LOD.far1)}, px); }
`;
