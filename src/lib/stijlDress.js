/*
 * Dress (Volta: `dress(f, h)`, docs/FACADES.md) voor de gevelstijlen van ?stijl=1: echte dozen (dorpels, lateien,
 * strekken, muurankers, kroonlijsten, verdiepings- en speklagen, plint, puilijst) op exact de maten waarmee de
 * gevelshader (src/facadegen.js, atlas per stijl S01–S08) ze schildert. Zo heeft de verre versie (alleen de shader)
 * dezelfde kleur, omtrek en hetzelfde patroon als de nabije; dichtbij komt er alleen reliëf bij.
 *
 * MIT License, Copyright (c) 2026 jcllobet (https://github.com/jcllobet/volta): idee layout/dress op één indeling.
 *
 * Coördinaten per straatvlak: x langs de muur vanaf u0 (0..W), y = wereldhoogte (zoals de muurdriehoeken), z naar
 * buiten vanaf het muurvlak. Kleuren lineair (zoals de shader ze mengt). Puur: geen three, geen DOM.
 * three-kant: src/stijlDress.js (één InstancedMesh, gestreamd binnen ~70 m, diepte vloeit weg tussen 45 en 60 m).
 */
import { windowRects } from './facade3d.js';
import { bayTarget, floorHeight } from './facadeClass.js';
import { CORNICE_HEIGHT, GROUND_HEIGHT, insideOther } from './facadeLayout.js';

/** Afstand (m, xz camera ↔ doosmidden) waarboven de dress plat wordt (`DRESS_FADE` = begin, `DRESS_FAR` = plat). */
export const DRESS_FADE = 45, DRESS_FAR = 60;
/** Straal (m) waarbinnen dozen in de instancebuffer staan (DRESS_FAR + DRESS_STEP: verder is de dress plat en weg);
 * opnieuw kiezen na `DRESS_STEP` m lopen. */
export const DRESS_STEP = 8, DRESS_RADIUS = DRESS_FAR + DRESS_STEP, DRESS_CELL = 32;
/** Kleinste diepte (m) als de dress plat is: net vóór de muur, geen z-fighting. */
export const DRESS_MIN_DEPTH = 0.012;
/** Bandcodes voor de gevelshader (aStijl.a): 1 speklagen (S04), 2 borstweringpanelen (S07), 3 gemetselde banden. */
export const BAND = { none: 0, spek: 1, paneel: 2, lagen: 3 };

/** Speklagen op een S04-verdieping (celmeters, zelfde getallen als FG_STIJL in facadegen.js): [onder, boven] ×2. */
export function spekBands(tall = false) {
  const y = 0.65, h = 2.3 * (tall ? 1.08 : 1);
  return [[y - 0.26, y - 0.12], [y + h - 0.45 - 0.13, y + h - 0.45]];
}
/** Borstweringpaneel in een S07-cel (celmeters): x van STIJL_W tot W − STIJL_W, y 0,35 … 0,85. */
export const PANEEL = { x: 0.18, y0: 0.35, y1: 0.85 };

// --- kleur zoals de shader hem mengt ---------------------------------------------------------------------------------
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** '#rrggbb' (sRGB) → [r, g, b] lineair. */
export function lin(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [toLin(((n >> 16) & 255) / 255), toLin(((n >> 8) & 255) / 255), toLin((n & 255) / 255)];
}
/** Gemeten kozijnkleur in de shader (vFrame = pow(rgb, 2.2)). */
const frameLin = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => v ** 2.2); };

/**
 * Atlaskleur zoals de gevelshader hem toont: lichte, kleurloze atlaspixels krijgen de gemeten kozijnkleur met hun eigen
 * helderheid (FRAG_COLOR: `isFrame`), de rest blijft. `frame` = '#rrggbb' of null.
 */
export function atlasColor(hex, frame = null) {
  const c = lin(hex);
  if (!frame) return c;
  const mn = Math.min(...c), mx = Math.max(...c);
  if (mn >= 0.55 && mx - mn <= 0.3) { const f = frameLin(frame); return f.map((v) => v * (mx / 0.85)); }
  return c;
}
/** Halfdoorzichtige atlaslaag over de muur (shade: rgba(28,14,10,a)). */
export const shadeOver = (wall, a) => { const d = lin('#1c0e0a'); return wall.map((v, i) => v * (1 - a) + d[i] * a); };

// --- atlasmaten (zelfde getallen als facadegen.js; houd ze gelijk) ----------------------------------------------------
const STONE = '#d8cfba', CREAM = '#efe7d2', WHITE = '#f4f1ea', PLINTH = '#7b7871', ANCHOR = '#121212', PUI = '#26382d';
/** Dorpelkleur per atlas (windowAt: `sill`), null = geen dorpel. */
export const SILL = { S01: null, S02: STONE, S03: '#8e8a82', S04: STONE, S05: STONE, S06: '#6b6660', S07: '#b9b4aa', S08: null };
const HISTORIC = new Set(['S01', 'S02', 'S03', 'S04', 'S05']);
const ANCHORS = new Set(['S01', 'S02', 'S03', 'S04']);

/** Ramen van de begane grond (G01, niet de deuras) in celmeters, per atlas (houseWin in facadegen.js). */
function groundWindow(style, W) {
  const historic = HISTORIC.has(style);
  const y = historic ? 0.75 : 0.85;
  if (style === 'S03') return { x: (W - 1.35) / 2 - 0.05, w: 1.45, y, h: 2.6 * 1.08, lw: 1.35 };
  if (style === 'S04') return { x: (W - 1.25) / 2, w: 1.25, y, h: 2.3 };
  if (style === 'S06') return { x: (W - 1.9) / 2, w: 1.9, y: 0.85, h: 1.7 };
  if (style === 'S07') return { x: 0.3, w: W - 0.6, y, h: 1.5 };
  if (style === 'S08') return { x: 0.2, w: W - 0.4, y, h: GROUND_HEIGHT.S08 - 0.55 };
  return null;
}

/**
 * Front voor één straatvlak (Volta `f`). `rec` = b.stF uit facadegen (vlak + indeling), `look` = {wall, frame, seed,
 * base, band}. `f.box(x0, x1, y0, y1, d, kleur, z0)` legt een doos; `f.out` = [x0,x1,y0,y1,z0,z1,r,g,b]*.
 */
export function makeFront(rec, look) {
  const { plane: pl, L, style, gType } = rec;
  const out = [];
  const W = pl.len, eave = pl.eave;
  const f = {
    W, eave, top: pl.top, style, gType, L, out,
    seed: look.seed, base: look.base ?? look.seed, wall: lin(look.wall ?? '#a8604a'), frame: look.frame ?? null, band: look.band ?? null,
    cornH: CORNICE_HEIGHT[style] ?? 0.5,
    rects: windowRects(style, L),
    paint: (hex) => atlasColor(hex, look.frame ?? null),
    box(x0, x1, y0, y1, d, c, z0 = 0) {
      const a = Math.max(-0.1, Math.min(x0, x1)), b = Math.min(W + 0.1, Math.max(x0, x1));
      const top = Math.min(y1, eave + 0.6);
      if (b - a < 0.02 || top - y0 < 0.01 || !(d > 0)) return;
      out.push(a, b, y0, top, z0, z0 + d, c[0], c[1], c[2]);
    },
  };
  return f;
}

/** Celmaten van de verdiepingen (zoals windowRects/de shader): basis-y per verdieping, schaal x/y. */
export function floorFrames(f) {
  const { L, style } = f;
  const Wn = bayTarget(style), Hn = floorHeight(style);
  const sx = L.bayW / Wn, cellH = Math.min(L.fH, Hn), off = Math.max(L.fH - Hn, 0) * 0.5, sy = cellH / Hn;
  const out = [];
  for (let fl = 1; fl <= L.floors; fl++) out.push({ fl, base: L.gH + (fl - 1) * L.fH + off, sx, sy, cellH });
  return out;
}
/** Grenzen tussen de raamassen (x langs de muur), zoals de shader (bu = x/bayW − shift). */
export const bayEdges = (L) => Array.from({ length: L.nBays + 1 }, (_, k) => (k + L.shift) * L.bayW);

/** Dorpels onder elk verdiepingsraam en (G01) onder de raampjes van de begane grond. */
export function sills(f, { d = 0.09, ground = true } = {}) {
  const hex = SILL[f.style];
  if (!hex) return;
  const c = f.paint(hex), Wn = bayTarget(f.style), sx = f.L.bayW / Wn;
  for (const fr of floorFrames(f)) for (const r of f.rects) if (r.fl === fr.fl) {
    f.box(r.cx - r.w / 2 - 0.06 * sx, r.cx + r.w / 2 + 0.06 * sx, r.y0 - 0.08 * fr.sy, r.y0 + 0.01 * fr.sy, d, c);
  }
  if (!ground || f.gType !== 0) return;
  for (const g of groundRects(f)) f.box(g.x0 - 0.06 * g.sx, g.x1 + 0.06 * g.sx, g.y0 - 0.08 * g.sy, g.y0 + 0.01 * g.sy, d, c);
}

/** Raampjes van de begane grond (G01, niet op de deuras): [{x0, x1, y0, y1, sx, sy, cx, lw}] in vlakmaten. */
export function groundRects(f) {
  const { L, style } = f;
  if (f.gType !== 0 || !(L.nBays > 0)) return [];
  const Wn = bayTarget(style), gw = groundWindow(style, Wn);
  if (!gw) return [];
  const sx = L.bayW / Wn, sy = L.gH / (GROUND_HEIGHT[style] ?? 3.6), out = [];
  for (let bay = 0; bay < L.nBays; bay++) {
    if (bay === L.doorBay && L.nBays > 1) continue;
    const x0 = (bay + L.shift) * L.bayW + gw.x * sx;
    if (x0 < 0.2 || x0 + gw.w * sx > f.W - 0.2) continue;
    out.push({ x0, x1: x0 + gw.w * sx, y0: gw.y * sy, y1: (gw.y + gw.h) * sy, sx, sy, cx: x0 + gw.w * sx / 2, lw: (gw.lw ?? gw.w) * sx });
  }
  return out;
}

/** Strek (S03: platte boog van gesmoorde steen, 0,32 m) boven elk raam, ook op de begane grond. */
export function streks(f, { d = 0.025 } = {}) {
  const c = shadeOver(f.wall, 0.34), Wn = bayTarget('S03'), sx = f.L.bayW / Wn;
  for (const fr of floorFrames(f)) for (const r of f.rects) if (r.fl === fr.fl) {
    const hw = (1.35 / 2 + 0.1) * sx;
    f.box(r.cx - hw, r.cx + hw, r.y0 + r.h, r.y0 + r.h + 0.32 * fr.sy, d, c);
  }
  for (const g of groundRects(f)) { const hw = g.lw / 2 + 0.1 * g.sx; f.box(g.cx - hw, g.cx + hw, g.y1, g.y1 + 0.32 * g.sy, d, c); }
}

/** S04: gepleisterde boogaanzet links/rechts en sluitsteen boven elk verdiepingsraam. */
export function archStones(f, { d = 0.03 } = {}) {
  const band = f.paint('#e6dcc4'), key = f.paint('#d6c9ac'), sx = f.L.bayW / bayTarget('S04');
  for (const fr of floorFrames(f)) for (const r of f.rects) if (r.fl === fr.fl) {
    const top = r.y0 + r.h, x0 = r.cx - r.w / 2, x1 = r.cx + r.w / 2, s = 0.16 * sx;
    f.box(x0 - s, x0, top - 0.45 * fr.sy, top - 0.14 * fr.sy, d, band);
    f.box(x1, x1 + s, top - 0.45 * fr.sy, top - 0.14 * fr.sy, d, band);
    f.box(r.cx - 0.09 * sx, r.cx + 0.09 * sx, top - 0.05 * fr.sy, top + 0.25 * fr.sy, d * 1.8, key);
  }
}

/** Muurankers (S01–S04): op elke asgrens een zwarte staaf met dwarsstuk, 0,75 m onder de bovenkant van de cel. */
export function anchors(f, { d = 0.03 } = {}) {
  if (!ANCHORS.has(f.style)) return;
  const c = lin(ANCHOR), Hn = floorHeight(f.style);
  for (const fr of floorFrames(f)) for (const x of bayEdges(f.L)) {
    if (x < 0.1 || x > f.W - 0.1) continue;
    const y = fr.base + (Hn - 0.75) * fr.sy, len = 0.55 * fr.sy;
    f.box(x - 0.03 * fr.sx, x + 0.03 * fr.sx, y, y + len, d, c);
    f.box(x - 0.09 * fr.sx, x + 0.09 * fr.sx, y + len * 0.5 - 0.025 * fr.sy, y + len * 0.5 + 0.025 * fr.sy, d, c);
  }
}

/** Kroonlijst in de lijstzone van de shader (goot − lijsthoogte … goot), per atlas. */
export function cornice(f, { scale = 1 } = {}) {
  const { style, L } = f, H = f.cornH, bot = f.eave - H;
  if (!(L.nBays > 0) || bot < L.gH + 0.5) return;
  const sx = L.bayW / bayTarget(style), edges = bayEdges(L);
  if (style === 'S03') {
    const cream = f.paint(CREAM), cons = f.paint('#e4dac0');
    f.box(0, f.W, bot, f.eave, 0.06 * scale, cream);
    f.box(-0.05, f.W + 0.05, f.eave - 0.22, f.eave, 0.3 * scale, cream);
    for (let k = 0; k < L.nBays; k++) for (const t of [0, 0.5]) {
      const x = edges[k] + t * L.bayW;
      if (x < 0.15 || x > f.W - 0.15) continue;
      f.box(x - 0.11 * sx, x + 0.11 * sx, bot + 0.12, f.eave - 0.24, 0.2 * scale, cons);
    }
  } else if (style === 'S04') {
    // zelfde vlakken als de atlascel (CORNICE.S04 in facadegen.js): fries 0…0,55 H met klossen, bakgoot 0,55 H…goot.
    // Ondiep (goot 12 cm, klossen 4 cm): dichtbij reliëf, maar het beeld blijft dat van de verre atlas (geen verspringing)
    const low = f.paint('#e9e2d0'), goot = f.paint(WHITE), kl = lin('#9c6b4e');
    f.box(0, f.W, bot, bot + 0.55 * H, 0.015, low);
    f.box(-0.02, f.W + 0.02, bot + 0.55 * H, f.eave, 0.12 * scale, goot);
    for (let k = 0; k < L.nBays; k++) for (let c = 0.15; c < bayTarget(style); c += 0.5) {
      const x = edges[k] + c * sx;
      if (x < 0.05 || x + 0.22 * sx > f.W - 0.05) continue;
      f.box(x, x + 0.22 * sx, bot + 0.18 * H, bot + 0.36 * H, 0.04 * scale, kl, 0.015);
    }
  } else if (style === 'S06') {
    f.box(-0.05, f.W + 0.05, bot + 0.6 * H, f.eave, 0.35 * scale, lin('#5c4b3e'));
  } else if (style === 'S07') {
    f.box(-0.03, f.W + 0.03, bot, f.eave, 0.1 * scale, f.paint('#cfcac0'));
  } else if (style === 'S08') {
    f.box(-0.03, f.W + 0.03, bot, f.eave, 0.06 * scale, f.paint('#9aa0a5'));
  }
}

/** Banden per verdieping zoals de atlas ze schildert: S06 rollagen boven/onder de ramen, S07 vloerband + stijlen, S08 vloerrand. */
export function floorBands(f) {
  const { style, L } = f;
  if (!(L.nBays > 0)) return;
  const edges = bayEdges(L);
  for (const fr of floorFrames(f)) {
    if (style === 'S06') {
      const rol = shadeOver(f.wall, 0.28), low = shadeOver(f.wall, 0.22);
      const yb = fr.base + (0.85 + 1.7) * fr.sy, yl = fr.base + (0.85 - 0.18) * fr.sy;
      // de erkercel (variant 2: deuras, verdieping 1–2, > 2 assen) heeft geen rollagen
      const erker = fr.fl <= 2 && L.nBays > 2 ? [edges[L.doorBay], edges[L.doorBay + 1]] : null;
      const seg = (y0, y1, d, c) => {
        if (!erker) { f.box(0, f.W, y0, y1, d, c); return; }
        f.box(0, erker[0], y0, y1, d, c); f.box(erker[1], f.W, y0, y1, d, c);
      };
      seg(yb, yb + 0.22 * fr.sy, 0.03, rol);
      seg(yl, yl + 0.12 * fr.sy, 0.02, low);
    } else if (style === 'S07') {
      const c = f.paint('#cfcac0');
      f.box(0, f.W, fr.base, fr.base + 0.32 * fr.sy, 0.05, c);
      for (const x of edges) f.box(x - 0.18 * fr.sx, x + 0.18 * fr.sx, fr.base, fr.base + fr.cellH, 0.04, c);
    } else if (style === 'S08') {
      f.box(0, f.W, fr.base, fr.base + 0.28 * fr.sy, 0.05, lin('#5a5d61'));
    }
  }
}

/** Speklagen (bandcode 1, S04): de banden die FG_STIJL schildert, als vlakke stroken (1,5 cm), om de ramen heen. */
export function speklagen(f, hex, { d = 0.015 } = {}) {
  const c = lin(hex);
  for (const fr of floorFrames(f)) {
    const [low, imp] = spekBands(fr.fl === 1);
    f.box(0, f.W, fr.base + low[0] * fr.sy, fr.base + low[1] * fr.sy, d, c);
    // aanzetband: onderbroken door de ramen (de atlas schildert het raam eroverheen)
    const gaps = f.rects.filter((r) => r.fl === fr.fl).map((r) => [r.cx - r.w / 2 - 0.01, r.cx + r.w / 2 + 0.01]).sort((a, b) => a[0] - b[0]);
    let x = 0;
    for (const [g0, g1] of gaps) { f.box(x, g0, fr.base + imp[0] * fr.sy, fr.base + imp[1] * fr.sy, d, c); x = Math.max(x, g1); }
    f.box(x, f.W, fr.base + imp[0] * fr.sy, fr.base + imp[1] * fr.sy, d, c);
  }
}

/** Borstweringpanelen (bandcode 2, S07): vlakke panelen tussen de betonstijlen, onder elk raam. */
export function panelen(f, hex, { d = 0.015 } = {}) {
  const c = lin(hex), edges = bayEdges(f.L);
  for (const fr of floorFrames(f)) for (let k = 0; k < f.L.nBays; k++) {
    f.box(edges[k] + PANEEL.x * fr.sx, edges[k + 1] - PANEEL.x * fr.sx, fr.base + PANEEL.y0 * fr.sy, fr.base + PANEEL.y1 * fr.sy, d, c);
  }
}

/** Hardstenen plint (historische atlas, woonbegane grond): 0,45 m in de atlasschaal. */
export function plinth(f, { d = 0.04 } = {}) {
  if (!HISTORIC.has(f.style) || f.gType !== 0) return;
  const sy = f.L.gH / (GROUND_HEIGHT[f.style] ?? 3.6);
  f.box(-0.02, f.W + 0.02, 0, 0.45 * sy, d, lin(PLINTH));
}

/** Winkelpui (G02 historisch/G03 modern): puilijst, naambord en stijlen zoals de atlascel; G03: lichtbak. */
export function pui(f) {
  const { L, style, gType } = f;
  if (gType !== 1 && gType !== 2) return;
  const H = Math.max(GROUND_HEIGHT[style] ?? 3.6, 3.8), sy = L.gH / H, sx = L.bayW / bayTarget(style), edges = bayEdges(L);
  if (gType === 1) {
    f.box(-0.03, f.W + 0.03, (H - 0.22) * sy, (H - 0.14) * sy, 0.14, f.paint('#e9e2cf'));
    f.box(0, f.W, (H - 0.72) * sy, (H - 0.24) * sy, 0.05, lin('#1d2b22'));
    const pc = lin(PUI);
    for (const x of edges) {
      if (x < -0.1 || x > f.W + 0.1) continue;
      f.box(x - 0.22 * sx, x + 0.22 * sx, 0, (H - 0.78) * sy, 0.06, pc);
    }
  } else {
    f.box(-0.02, f.W + 0.02, (H - 0.65) * sy, H * sy, 0.08, lin('#2b2e32'));
  }
}

// --- naar de wereld --------------------------------------------------------------------------------------------------
/** Floats per instance: matrix kolommen u·sx, y·sy, n·sz (elk 3), translatie (3), kleur (3). */
export const INST = 15;

/**
 * Dozen van één vlak → instances in wereldcoördinaten. Eenheidsdoos: x, y ∈ [−½, ½], z ∈ [0, 1] (geen achterkant).
 * @returns {Float32Array} INST floats per doos
 */
export function boxesToWorld(pl, boxes) {
  const n = boxes.length / 9, out = new Float32Array(n * INST);
  for (let i = 0; i < n; i++) {
    const o = i * 9, x0 = boxes[o], x1 = boxes[o + 1], y0 = boxes[o + 2], y1 = boxes[o + 3], z0 = boxes[o + 4], z1 = boxes[o + 5];
    const a = (x0 + x1) / 2 + pl.u0, w = pl.d + z0;
    const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, q = i * INST;
    out[q] = pl.dx * sx; out[q + 1] = 0; out[q + 2] = pl.dz * sx;
    out[q + 3] = 0; out[q + 4] = sy; out[q + 5] = 0;
    out[q + 6] = pl.nx * sz; out[q + 7] = 0; out[q + 8] = pl.nz * sz;
    out[q + 9] = pl.dx * a + pl.nx * w; out[q + 10] = (y0 + y1) / 2; out[q + 11] = pl.dz * a + pl.nz * w;
    out[q + 12] = boxes[o + 6]; out[q + 13] = boxes[o + 7]; out[q + 14] = boxes[o + 8];
  }
  return out;
}

/** Instances per cel (DRESS_CELL m) → Map 'i,j' → Float32Array. */
export function bucketInstances(chunks, cell = DRESS_CELL) {
  const lists = new Map();
  for (const arr of chunks) for (let q = 0; q < arr.length; q += INST) {
    const k = `${Math.floor(arr[q + 9] / cell)},${Math.floor(arr[q + 11] / cell)}`;
    let l = lists.get(k);
    if (!l) { l = []; lists.set(k, l); }
    for (let j = 0; j < INST; j++) l.push(arr[q + j]);
  }
  const out = new Map();
  for (const [k, l] of lists) out.set(k, Float32Array.from(l));
  return out;
}

/** Cellen binnen `R` m (xz) van (x, z): sleutels, dichtstbijzijnde eerst. */
export function nearCells(x, z, R = DRESS_RADIUS, cell = DRESS_CELL) {
  const out = [], i0 = Math.floor((x - R) / cell), i1 = Math.floor((x + R) / cell), j0 = Math.floor((z - R) / cell), j1 = Math.floor((z + R) / cell);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const cx = Math.max(i * cell, Math.min(x, (i + 1) * cell)), cz = Math.max(j * cell, Math.min(z, (j + 1) * cell));
    const d = Math.hypot(cx - x, cz - z);
    if (d <= R) out.push([d, `${i},${j}`]);
  }
  return out.sort((a, b) => a[0] - b[0]).map((e) => e[1]);
}

/** Dieptefactor van een doos op afstand `d` (m): 1 dichtbij, vloeit naar 0 tussen DRESS_FADE en DRESS_FAR (JS-tweeling van de vertex-shader). */
export function dressDepth(d) {
  const t = Math.min(1, Math.max(0, (d - DRESS_FADE) / (DRESS_FAR - DRESS_FADE)));
  return 1 - t * t * (3 - 2 * t);
}

/** Een straatgevel met een buurpand binnen `ACHTERGANG` m ervoor ligt aan een achtergang/steeg: geen dress. */
export const ACHTERGANG = 4;
/** Kortste straatvlak (m) dat dress krijgt (kortere stukjes: afgeschuinde hoeken, knikjes). */
export const DRESS_MIN_LEN = 2;

/** Ligt het vlak (midden `mid`, buitennormaal `n`) aan een achtergang: een ander pand binnen `max` m ervoor? */
export function achtergang(fpIndex, self, mid, n, max = ACHTERGANG) {
  if (!fpIndex) return false;
  for (const d of [1.5, 2.5, max - 0.5]) if (insideOther(fpIndex, self, [mid[0] + n[0] * d, mid[1] + n[1] * d])) return true;
  return false;
}

/**
 * facadegen-aanhaakpunt: een straatvlak van een stijlpand vastleggen (b.stF = lijst), zoals recordFront voor gevel3d.
 * Hoekpanden krijgen zo dress op elke straatzijde; hetzelfde vlak twee keer telt één keer.
 */
export function recordStijlFront(b, pl, L, style, gType) {
  if (!(pl.len >= DRESS_MIN_LEN)) return null;
  const list = Array.isArray(b.stF) ? b.stF : (b.stF = []);
  const same = list.find((r) => Math.abs(r.plane.u0 - pl.u0) < 1e-3 && Math.abs(r.plane.d - pl.d) < 1e-3 && r.plane.nx * pl.nx + r.plane.nz * pl.nz > 0.999);
  if (same) return same;
  const rec = {
    plane: { dx: pl.dx, dz: pl.dz, nx: pl.nx, nz: pl.nz, d: pl.d, u0: pl.u0, len: pl.len, eave: pl.eave, top: pl.top, mid: [...pl.mid] },
    L: { nBays: L.nBays, bayW: L.bayW, gH: L.gH, fH: L.fH, floors: L.floors, cornH: L.cornH, doorBay: L.doorBay, shift: L.shift },
    style, gType,
  };
  list.push(rec);
  return rec;
}
