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
/** Etalage: lichter interieur met wandschappen vol producten, een toonbank/tafel en lampen; horeca: cafégordijntje. */
vec3 fsShop(vec2 pane, vec2 halfM, vec2 sight, float id, float horeca, out float lit) {
  vec2 ray = -sight;
  float hw = max(halfM.x + 0.4, 2.2);
  float floorY = -halfM.y - 0.1, ceilY = halfM.y + 0.4;
  float back = 3.5 + 2.5 * id;
  float tx = abs(ray.x) > 1e-4 ? ((ray.x > 0.0 ? hw : -hw) - pane.x) / ray.x : 1e4;
  float ty = abs(ray.y) > 1e-4 ? ((ray.y > 0.0 ? ceilY : floorY) - pane.y) / ray.y : 1e4;
  float t = min(back, min(tx, ty));
  vec2 at = pane + ray * t;
  vec3 wallC = mix(vec3(0.36, 0.33, 0.29), vec3(0.28, 0.29, 0.30), step(0.5, fract(id * 3.3)));
  vec3 c = wallC;
  if (t == ty) {
    c = ray.y < 0.0 ? mix(vec3(0.24, 0.22, 0.20), vec3(0.16, 0.10, 0.06), step(0.55, fract(id * 9.1))) : vec3(0.42, 0.42, 0.40);
    if (ray.y > 0.0) c += vec3(0.6, 0.55, 0.45) * (1.0 - smoothstep(0.08, 0.14, length(fract(vec2(at.x, t) * 0.8) - 0.5))); // spotjes
  } else {
    // schappen op zij- en achterwand: planken om de 0,45 m met gekleurde producten
    float sy = at.y - floorY;
    float onShelf = step(0.3, sy) * step(sy, 2.2);
    float plank = 1.0 - smoothstep(0.015, 0.03, abs(fract(sy / 0.45) - 0.02) * 0.45);
    float along = t == tx ? t : at.x;
    float slot = floor(along / 0.18);
    vec3 prod = 0.12 + 0.36 * vec3(fsHash2(vec2(slot, floor(sy / 0.45) + id * 31.0)), fsHash2(vec2(slot + 5.0, floor(sy / 0.45))), fsHash2(vec2(slot + 9.0, id * 17.0)));
    float fill = step(0.25, fsHash2(vec2(slot * 1.3, floor(sy / 0.45) + 2.0))) * step(fract(sy / 0.45), 0.8);
    c = mix(c, prod, onShelf * fill * 0.85);
    c = mix(c, vec3(0.52, 0.50, 0.47), onShelf * plank);
    if (t == tx) c *= 0.85;
  }
  // toonbank/tafel middenin (silhouet op ~1,5 m diepte)
  float tt = (1.5 + id) ;
  vec2 ta = pane + ray * tt;
  float table = step(tt, t) * step(abs(ta.x - (id - 0.5) * hw * 0.8), 0.7) * step(ta.y, floorY + 0.95) * step(floorY + 0.75, ta.y + 0.2);
  c = mix(c, vec3(0.16, 0.12, 0.09), table * 0.9);
  c *= (0.75 + 0.25 * exp(-t * 0.25)) * 0.62; // overdag: binnen is het veel donkerder dan buiten
  lit = 0.6 + fsLum(c) * 5.0;
  if (horeca > 0.5) { // cafégordijn op de onderste helft
    float cg = 1.0 - smoothstep(-0.05, 0.0, pane.y + ray.y * 0.05 - (-halfM.y + halfM.y * 0.9));
    c = mix(c, vec3(0.70, 0.64, 0.52) * (0.85 + 0.15 * cos(pane.x * 70.0)), cg * 0.85);
    lit = mix(lit, 1.6, cg);
  }
  return c;
}
float fsNear(float px) { return 1.0 - smoothstep(${f(LOD.near0)}, ${f(LOD.near1)}, px); }
float fsFar(float px) { return smoothstep(${f(LOD.far0)}, ${f(LOD.far1)}, px); }
`;
