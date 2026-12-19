// Echte opschriften in huisstijl voor gebakken panden (besluit gebruiker 2026-12-19: echte namen, natuurgetrouw, logo's
// nagebouwd als eenvoudige vorm; niet-commercieel project). Kleuren en lettertype-familie komen uit
// src/lib/brandStyles.js, zodat een gebakken bord en een generatorbord van dezelfde keten gelijk ogen. Elke
// FONTS-familie daar heeft hier een OFL-font (FONT_MAP). Geen logo-afbeeldingen: logo's zijn platte geëxtrudeerde vormen.
import { matchBrand } from '../../src/lib/brandStyles.js';
import { loadBakeFont } from './ttf.mjs';

/** brandStyles-familie → bakfont (BAKE_FONTS in ttf.mjs). */
export const FONT_MAP = {
  sans: 'archivo', grotesk: 'archivoBlack', condensed: 'bebas', impact: 'anton', round: 'varela',
  serif: 'playfair', didone: 'playfair', slab: 'alfaslab', script: 'pacifico', mono: 'courier',
};
const EXTRA = ['lobster', 'abril'];

const fonts = {};
/** Alle huisstijlfonts laden (eenmalig per bakscript, vóór merkBord e.d.). */
export async function loadMerkFonts() {
  for (const n of new Set([...Object.values(FONT_MAP), ...EXTRA])) fonts[n] = await loadBakeFont(n);
  return fonts;
}
const fontOf = (name) => {
  const f = fonts[name];
  if (!f) throw new Error(`merk: font ${name} niet geladen (eerst await loadMerkFonts())`);
  return f;
};

const hex = (c) => (c ? c.replace('#', '').toLowerCase() : null);

/**
 * Huisstijl uit brandStyles (null-velden als de naam geen keten is). `extra` overschrijft (bv. de kleur van de foto als
 * die afwijkt). Resultaat: { brand, bg, fg, font (bakfontnaam), accent, shape }.
 */
export function merkStijl(name, extra = {}) {
  const b = matchBrand(name);
  const st = b?.style ?? {};
  return {
    brand: b?.name ?? null, bg: hex(st.bg), fg: hex(st.fg) ?? 'ffffff', font: FONT_MAP[st.font ?? 'sans'],
    accent: st.accent ?? null, shape: st.shape ?? 'rect', ...extra,
  };
}

/** Tekstmaat in em: voortgang en verticale omhullende van de glyphs. */
export function measure(font, text) {
  const u = font.unitsPerEm;
  let pen = 0, prev = null, yMin = Infinity, yMax = -Infinity;
  for (const ch of text) {
    const g = font.glyphIndex(ch);
    if (prev != null) pen += font.kerning(prev, g);
    for (const c of font.contours(g)) for (const p of c) { if (p.y < yMin) yMin = p.y; if (p.y > yMax) yMax = p.y; }
    pen += font.advance(g);
    prev = g;
  }
  if (!isFinite(yMin)) { yMin = 0; yMax = 0.7 * u; }
  return { adv: pen / u, yMin: yMin / u, yMax: yMax / u };
}

/**
 * Letters passend in een vak: midden (x, yc), hooguit w breed en h hoog, op diepte z. Geeft de werkelijke breedte terug.
 * Opties: font (bakfontnaam), colour, depth, align ('center' | 'left' | 'right'), slant.
 */
export function letters(k, text, x, yc, z, w, h, { font = 'archivo', colour = 'ffffff', depth = 0.03, align = 'center', slant = 0, curveSegments = 1 } = {}) {
  const f = fontOf(font);
  const m = measure(f, text);
  const s = Math.min(w / m.adv, h / Math.max(0.01, m.yMax - m.yMin));
  const base = yc - ((m.yMin + m.yMax) / 2) * s;
  k.sign(text, x, base, z, { font: f, size: s, fit: m.adv * s, depth, colour, align, slant, curveSegments });
  return m.adv * s;
}

/**
 * Gevelbord in huisstijl. (x, y) = midden-onderkant van het bord, z = muurvlak. w × h = bordmaat.
 * - `bord`: achterplaat in de huiskleur (standaard: als de stijl een bg heeft); `bordMat` (schrijnwerk) en `bordDiepte`.
 * - `tekst`: zoals op de foto (hoofd-/kleine letters zelf kiezen); standaard de naam.
 * - `frac`: letterhoogte als deel van h (standaard 0,62 met bord, 0,95 zonder).
 * - `fg`, `bg`, `font`: overschrijven de huisstijl. `mat`: materiaal van de letters (neon).
 * Geeft { z: voorkant van de letters, w: letterbreedte, st: stijl }.
 */
export function merkBord(k, naam, { x, y, z, w, h, tekst = naam, bord, frac, fg, bg, font, depth = 0.03, bordDiepte = 0.08, mat = 'neon', bordMat = 'schrijnwerk', pad = 0.12, align = 'center', slant = 0 } = {}) {
  const st = merkStijl(naam);
  const BG = bg ?? st.bg, FG = fg ?? st.fg, FONT = font ?? st.font;
  const metBord = bord ?? !!BG;
  let zf = z;
  if (metBord) {
    k.mat(bordMat).block(x - w / 2, y, z, x + w / 2, y + h, z + bordDiepte, BG ?? '1e1e1e');
    zf = z + bordDiepte;
  }
  const fr = frac ?? (metBord ? 0.62 : 0.95);
  const innerW = metBord ? w - 2 * Math.min(pad + h * 0.15, w * 0.12) : w;
  const lx = align === 'left' ? x - w / 2 + (w - innerW) / 2 : align === 'right' ? x + w / 2 - (w - innerW) / 2 : x;
  k.mat(mat);
  const lw = letters(k, tekst, lx, y + h / 2, zf, innerW, h * fr, { font: FONT, colour: FG, depth, align, slant });
  return { z: zf + depth, w: lw, st };
}

/**
 * Uithangbord loodrecht op de gevel (beide kanten letters; `tekst` mag regels met \\n hebben). (x, y) = hart van de beugel aan de muur, onderkant bord;
 * het bord steekt van z + uit tot z + uit + w naar buiten, h hoog, d dik. Beugel in ijzer.
 */
export function merkUithang(k, naam, { x, y, z, w = 0.8, h = 0.6, d = 0.08, uit = 0.12, tekst = naam, fg, bg, font, frac = 0.5, bordMat = 'schrijnwerk', mat = 'neon' } = {}) {
  const st = merkStijl(naam);
  const BG = bg ?? st.bg ?? '1e1e1e', FG = fg ?? st.fg, FONT = font ?? st.font;
  k.mat('ijzer').block(x - 0.02, y + h + 0.02, z, x + 0.02, y + h + 0.06, z + uit + w, '2a2a2a');
  k.mat(bordMat).block(x - d / 2, y, z + uit, x + d / 2, y + h, z + uit + w, BG);
  for (const side of [1, -1]) {
    k.at({ x: x + (side * d) / 2, y: 0, z: z + uit + w / 2, yaw: (side * Math.PI) / 2 }, () => {
      k.mat(mat);
      const regels = tekst.split('\n'), cel = h / regels.length;
      regels.forEach((r, i) => letters(k, r, 0, y + h - cel * (i + 0.5), 0, w * 0.82, cel * frac, { font: FONT, colour: FG, depth: 0.012 }));
    });
  }
  return { st };
}

/** Verticaal bord met gestapelde letters (BLOKKER, ROLEX): (x, y) = midden-onder, w × h, z = muur. */
export function merkVerticaal(k, naam, { x, y, z, w, h, tekst = naam.toUpperCase(), fg, bg, font, d = 0.1, bordMat = 'schrijnwerk', mat = 'neon', frac = 0.72 } = {}) {
  const st = merkStijl(naam);
  const BG = bg ?? st.bg ?? '1e1e1e', FG = fg ?? st.fg, FONT = font ?? st.font;
  k.mat(bordMat).block(x - w / 2, y, z, x + w / 2, y + h, z + d, BG);
  const chars = [...tekst].filter((c) => c !== ' ');
  const cell = h / chars.length;
  k.mat(mat);
  chars.forEach((c, i) => letters(k, c, x, y + h - cell * (i + 0.5), z + d, w * 0.7, cell * frac, { font: FONT, colour: FG, depth: 0.02 }));
  return { st };
}

// ───────────────────────── logo's als eenvoudige vormen (platte plaat, dikte t) ─────────────────────────
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((2 * Math.PI * i) / n, i));

/** Vijfpuntige ster (bierster, Wagamama-, Macy-achtig). */
export function ster(k, x, y, z, r, col, t = 0.02) {
  k.slab(ring(10, (a, i) => { const rr = i % 2 ? r * 0.42 : r; const b = Math.PI / 2 + a; return [x + rr * Math.cos(b), y + rr * Math.sin(b)]; }), z, z + t, col);
}
/** Schijf. */
export function schijf(k, x, y, z, r, col, t = 0.02, n = 24) {
  k.slab(ring(n, (a) => [x + r * Math.cos(a), y + r * Math.sin(a)]), z, z + t, col);
}
/** Ovaal (Specsavers, Guess). */
export function ovaal(k, x, y, z, rx, ry, col, t = 0.02, n = 28) {
  k.slab(ring(n, (a) => [x + rx * Math.cos(a), y + ry * Math.sin(a)]), z, z + t, col);
}
/** Levi's-'batwing': rechte bovenrand, zijkanten omlaag, onderrand met twee bogen en een inkeping in het midden. */
export function batwing(k, x, y, z, w, h, col, t = 0.03) {
  // onderrand: per helft een boog die in het midden omhoog loopt naar de inkeping
  const bottom = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, a = -w / 2 + u * w, v = Math.abs(2 * u - 1); // v = 1 aan de rand, 0 in het midden
    bottom.push([a, -h / 2 + h * 0.18 * Math.sin(v * Math.PI) * (v > 0.1 ? 1 : 0) + (v <= 0.1 ? h * 0.22 : 0) - h * 0.12 * (1 - v)]);
  }
  const pts = [[-w / 2, h / 2], [-w / 2, -h * 0.15], ...bottom.slice(1, -1), [w / 2, -h * 0.15], [w / 2, h / 2]];
  k.slab(pts.map(([a, b]) => [x + a, y + b]), z, z + t, col);
}
/** Halvemaan-'swoosh' onder een woordmerk (Etos): dunne gebogen strook van breedte w. */
export function swoosh(k, x, y, z, w, col, { dik = 0.12, boog = 0.18, t = 0.02 } = {}) {
  const n = 14, top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, px = x - w / 2 + u * w, c = Math.sin(u * Math.PI);
    top.push([px, y + boog * w * 0.25 * c + dik * w * 0.12 * c]);
    bot.push([px, y + boog * w * 0.25 * c - dik * w * 0.05 * c]);
  }
  k.slab([...bot, ...top.reverse()], z, z + t, col);
}
/** Bloem van vijf schijven rond een hart (KPN-kroon, vereenvoudigd). */
export function bloem(k, x, y, z, r, col, t = 0.02) {
  schijf(k, x, y, z, r * 0.45, col, t, 12);
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (2 * Math.PI * i) / 5; schijf(k, x + r * 0.55 * Math.cos(a), y + r * 0.55 * Math.sin(a), z, r * 0.4, col, t, 10); }
}
/** Zwaan (Swarovski), vereenvoudigd silhouet: hoogte h, (x, y) = midden. */
export function zwaan(k, x, y, z, h, col, t = 0.02) {
  const P = [[-0.5, -0.25], [0.45, -0.25], [0.5, -0.05], [0.2, 0.0], [0.05, 0.05], [0.05, 0.4], [0.12, 0.5], [0.28, 0.46], [0.12, 0.58], [-0.02, 0.55], [-0.06, 0.4], [-0.06, 0.1], [-0.3, 0.05]];
  k.slab(P.map(([a, b]) => [x + a * h, y + b * h]), z, z + t, col);
}
/**
 * Schild (ABN AMRO, Hooghoudt): rechte bovenrand, rechte zijkanten tot ~45 %, dan in een boog naar een punt onderaan.
 * (x, y) = midden, w × h. Geeft de omtrek terug (voor een tweede vlak erin).
 */
export function schildOmtrek(x, y, w, h, n = 8) {
  const pts = [[x - w / 2, y + h / 2], [x - w / 2, y - h * 0.05]];
  for (let i = 1; i < n; i++) { const a = (i / n) * (Math.PI / 2); pts.push([x - (w / 2) * Math.cos(a), y - h * 0.05 - h * 0.45 * Math.sin(a)]); }
  pts.push([x, y - h / 2]);
  for (let i = n - 1; i >= 1; i--) { const a = (i / n) * (Math.PI / 2); pts.push([x + (w / 2) * Math.cos(a), y - h * 0.05 - h * 0.45 * Math.sin(a)]); }
  pts.push([x + w / 2, y - h * 0.05], [x + w / 2, y + h / 2]);
  return pts;
}
export function schild(k, x, y, z, w, h, col, t = 0.02) {
  k.slab(schildOmtrek(x, y, w, h), z, z + t, col);
}
/** ABN AMRO-schild: groen schild met een geel vlak linksboven (diagonaal gedeeld). */
export function abnSchild(k, x, y, z, h, { groen = '00857a', geel = 'ffd200', t = 0.02 } = {}) {
  const w = h * 0.8;
  schild(k, x, y, z, w, h, groen, t);
  k.slab([[x - w * 0.42, y + h * 0.44], [x + w * 0.3, y + h * 0.44], [x - w * 0.42, y - h * 0.22]], z + t, z + t + 0.005, geel);
}
/**
 * Rond uithangbord haaks op de gevel (Heineken-schijf): (x, y) = hart van de schijf, z = muur. Beide kanten: binnenvlak
 * in `bg`, ster en tekst. Standaard de Heineken-schijf (groen, witte rand, rode ster, witte letters).
 */
export function schijfUithang(k, { x, y, z, r = 0.35, uit = 0.1, d = 0.06, bg = '1f7a3c', rand = 'f4f4f0', tekst = 'Heineken', fg = 'f4f4f0', font = 'archivoBlack', sterKleur = 'd8212a', mat = 'neon', bordMat = 'schrijnwerk' } = {}) {
  const zc = z + uit + r;
  k.mat('ijzer').block(x - 0.02, y + r * 0.55, z, x + 0.02, y + r * 0.55 + 0.04, zc, '2a2a2a');
  k.mat(bordMat);
  k.at({ x: x - d / 2, y: 0, z: zc, yaw: Math.PI / 2 }, () => schijf(k, 0, y, 0, r, rand, d, 28));
  for (const side of [1, -1]) {
    k.at({ x: x + (side * d) / 2, y: 0, z: zc, yaw: (side * Math.PI) / 2 }, () => {
      k.mat(bordMat);
      schijf(k, 0, y, 0, r * 0.88, bg, 0.006, 28);
      k.mat(mat);
      if (sterKleur) ster(k, 0, y + r * 0.36, 0.006, r * 0.3, sterKleur, 0.008);
      if (tekst) letters(k, tekst, 0, y - r * 0.18, 0.006, r * 1.45, r * 0.32, { font, colour: fg, depth: 0.008 });
    });
  }
}
