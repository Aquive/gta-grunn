// Kinderkopjes met reliëf (pure logica; textuur-pixels RGBA, sRGB, alfa = hoogte) en de reliëfmaten van alle
// bestratingstexturen. Werkwijze naar leuven.site (MIT): per bestrating een kleurtextuur plus reliëf (hoogte → normaal,
// holte, glans), dichtbij sterk en in de verte weggefilterd. Hier procedureel in plaats van gescand: de hoogte zit in
// het alfakanaal van dezelfde textuur, zodat kleur en reliëf altijd samenvallen en er geen textuureenheid bij komt.
//
// Twee verbanden voor kinderkopjes (natuursteen, ~10–16 cm, bolle koppen, brede zandvoegen):
//  - KOPPEN: rijen in de lengte van de straat (u = langs de straatas), stenen per rij met wisselende lengte;
//  - WAAIER: boogverband (segmentbogen) voor pleinen: rijen langs evenwijdige cirkelbogen, bogen van 1,6 m breed die
//    tegen elkaar aan sluiten (de naad tussen twee bogen is zichtbaar, zoals op de Vismarkt en in Leuven).
import { hash01, hash3, hexToRgb, stoneColor } from './paving.js';

/**
 * Reliëfdiepte (m) per bestratingstype: verschil tussen alfa 0 en alfa 255 (diepste voeg en hoogste steen).
 * groundPaving.js gebruikt dit voor de normaal (helling = Δhoogte / Δafstand) en de parallax.
 */
export const PAVE_RELIEF = Object.freeze({
  cobble: 0.028, waaier: 0.026, winkel: 0.006, visgraat: 0.006, baksteen: 0.007, tegel: 0.004, keper: 0.008, korrel: 0.0025, asfalt: 0.0025,
});

const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

/** Periodieke waardenruis (0–1) op een rooster van `cell` px met periode `period` px (naadloos herhaalbaar). */
export function periodicNoise(x, y, cell, period, seed = 0) {
  const n = Math.max(1, Math.round(period / cell));
  const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const L = (i, j) => hash3(((i % n) + n) % n, ((j % n) + n) % n, 101 + seed);
  const a = L(ix, iy), b = L(ix + 1, iy), c = L(ix, iy + 1), d = L(ix + 1, iy + 1);
  const top = a + (b - a) * tx;
  return top + (c + (d - c) * tx - top) * ty;
}

/** Afstand (px, negatief = binnen) tot een afgeronde rechthoek met halve maten (hw, hh) en hoekstraal r rond (0, 0). */
export function roundRectSdf(px, py, hw, hh, r) {
  const qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * Rijindeling: per rij (periodiek) de steengrenzen langs de rij, lengtes in [min, max) px, geschaald zodat de rij precies
 * `period` px beslaat (naadloze herhaling). Geeft een array van Float64Array's met grenzen 0 … period.
 */
export function rowBreaks(rows, period, min, max, seed) {
  const out = [];
  for (let j = 0; j < rows; j++) {
    const ls = [];
    let sum = 0;
    for (let i = 0; sum < period - min / 2; i++) { const l = min + (max - min) * hash01(j, i, seed); ls.push(l); sum += l; }
    const k = period / sum, b = new Float64Array(ls.length + 1);
    for (let i = 0; i < ls.length; i++) b[i + 1] = b[i] + ls[i] * k;
    b[ls.length] = period;
    out.push(b);
  }
  return out;
}

/** Index van het interval [b[i], b[i+1]) waarin s ligt (b oplopend, s binnen [b[0], b[last])). */
function findBreak(b, s) {
  let lo = 0, hi = b.length - 2;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (b[m] <= s) lo = m; else hi = m - 1; }
  return lo;
}

/** Kinderkopjes in rijen: 4 mm/px, 512 px = 2,05 m; rijen van 12,8 cm (16 per periode), stenen 10–17 cm. */
export const KOPPEN = Object.freeze({
  px: 0.004,
  size: 512,
  row: 32,
  min: 25, max: 43,
  palette: [
    { hex: '#8e8a85', w: 0.34 }, // grijs graniet
    { hex: '#7f7e7f', w: 0.22 }, // blauwgrijs
    { hex: '#968c85', w: 0.2 },  // roze-grijs graniet
    { hex: '#6c6965', w: 0.14 }, // donker (basalt/oud)
    { hex: '#a9a49b', w: 0.1 },  // licht, afgesleten
  ],
  joint: '#4d4840',
});
export const KOPPEN_METERS = Object.freeze([KOPPEN.size * KOPPEN.px, KOPPEN.size * KOPPEN.px]);

/** Boogverband: 3,125 mm/px, 512 px = 1,6 m (één boog breed), rijen 10 cm (16 per periode), boogstraal 1,2 m. */
export const WAAIER = Object.freeze({
  px: 1.6 / 512,
  size: 512,
  row: 32,
  radius: 384,
  min: 30, max: 44,
  palette: KOPPEN.palette,
  joint: '#4a463f',
});
export const WAAIER_METERS = Object.freeze([WAAIER.size * WAAIER.px, WAAIER.size * WAAIER.px]);

/**
 * Steen van pixelpositie (x, y) (fractioneel mag) in het rijenverband: { row, i, lx, ly, hw, hh } met lokale coördinaten
 * (px) t.o.v. het steenmidden en de halve steenmaten (zonder voeg). x = langs de straat, y = dwars.
 */
export function koppenCell(x, y, K = KOPPEN, breaks = null) {
  const S = K.size, rows = S / K.row;
  const b = breaks ?? rowBreaks(rows, S, K.min, K.max, 103);
  const yy = ((y % S) + S) % S, row = Math.floor(yy / K.row);
  const off = hash01(row, 7, 107) * S; // rij verspringt: geen doorlopende voegen dwars
  const s = (((x + off) % S) + S) % S, br = b[row], i = findBreak(br, s);
  const len = br[i + 1] - br[i];
  return { row, i, lx: s - (br[i] + br[i + 1]) / 2, ly: yy - (row + 0.5) * K.row, hw: len / 2, hh: K.row / 2 };
}

/**
 * Steen van (x, y) in het boogverband. Elke rij volgt een cirkelboog (straal R) die per boogbreedte (= textuurbreedte)
 * herhaalt: y' = y + R − √(R² − dx²), met dx vanaf het boogmidden. Langs de boog telt de booglengte. Geeft dezelfde
 * velden als koppenCell; `cos` = verkorting van de rijbreedte naar de boogeinden (rijen worden daar smaller).
 */
export function waaierCell(x, y, W = WAAIER, breaks = null) {
  const S = W.size, rows = S / W.row, R = W.radius;
  const xs = ((x % S) + S) % S, dx = xs - S / 2;
  const sq = Math.sqrt(R * R - dx * dx), cos = sq / R;
  const yp = (((y + R - sq) % S) + S) % S, row = Math.floor(yp / W.row);
  const half = R * Math.asin((S / 2) / R), arc = R * Math.asin(dx / R) + half; // booglengte 0 … 2·half
  const b = breaks ?? rowBreaks(rows, 2 * half, W.min, W.max, 109);
  const br = b[row], i = findBreak(br, Math.min(arc, 2 * half - 1e-6));
  const len = br[i + 1] - br[i];
  return { row, i, lx: arc - (br[i] + br[i + 1]) / 2, ly: (yp - (row + 0.5) * W.row) * cos, hw: len / 2, hh: (W.row / 2) * cos, cos };
}

/**
 * Hoogte (0–1) en randafstand van een kinderkopje: bolle kop (afgerond over ~60 % van de halve maat), voeg van 0,8–2 cm
 * (per steenzijde anders), hobbelige rand (ruis). Geeft { h, d } met d (px) > 0 binnen de steen.
 */
export function cobbleShape(c, x, y, seed, period) {
  const g0 = 1.1 + 1.4 * hash01(c.row, c.i, seed), g1 = 1.1 + 1.4 * hash01(c.row, c.i, seed + 1); // halve voeg (px)
  const hw = Math.max(4, c.hw - g0), hh = Math.max(4, c.hh - g1);
  const r = 0.35 * Math.min(hw, hh);
  const wob = 1.6 * (periodicNoise(x, y, 7, period, seed) - 0.5) + 0.9 * (periodicNoise(x, y, 3, period, seed + 3) - 0.5);
  const d = -roundRectSdf(c.lx, c.ly, hw, hh, r) + wob;
  if (d <= 0) return { h: 0.1 + 0.08 * periodicNoise(x, y, 4, period, seed + 5), d };
  const top = 0.78 + 0.22 * hash01(c.row, c.i, seed + 2);
  const t = Math.min(1, d / (0.85 * Math.min(hw, hh)));
  const dome = Math.sqrt(t * (2 - t)); // kwartcirkel: steile rand, ronde kop
  // scheve kop: hoogste punt niet precies in het midden
  const tilt = 0.08 * ((hash01(c.row, c.i, seed + 4) - 0.5) * c.lx / hw + (hash01(c.row, c.i, seed + 6) - 0.5) * c.ly / hh);
  return { h: 0.18 + (top - 0.18) * dome + tilt * dome, d };
}

function paintStones(spec, cellAt, seedBase) {
  const S = spec.size, data = new Uint8Array(S * S * 4), joint = hexToRgb(spec.joint);
  const cache = new Map();
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // 2 × 2 supersampling: bolle randen en voegen zonder trapjes
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = 0; k < 4; k++) {
        const sx = x + 0.25 + 0.5 * (k & 1), sy = y + 0.25 + 0.5 * (k >> 1);
        const c = cellAt(sx, sy);
        const { h, d } = cobbleShape(c, sx, sy, seedBase, S);
        const id = c.row * 4096 + c.i;
        let col = cache.get(id);
        if (!col) { col = stoneColor(spec.palette, hash01(c.row, c.i, seedBase + 9), 0.07); cache.set(id, col); }
        let cr, cg, cb;
        const edge = Math.min(1, Math.max(0, d / 1.2));
        if (edge <= 0) {
          const n = 0.85 + 0.3 * periodicNoise(sx, sy, 5, S, seedBase + 11);
          cr = joint[0] * n; cg = joint[1] * n; cb = joint[2] * n;
        } else {
          // korrel + spikkels in de steen, afgesleten (lichtere) kop, donkere rand
          const grain = 1 + 0.12 * (hash3(x, y, seedBase + 13) - 0.5) + 0.1 * (periodicNoise(sx, sy, 6, S, seedBase + 17) - 0.5);
          const wear = 0.88 + 0.16 * h;
          const f = grain * wear;
          cr = joint[0] + (col[0] * f - joint[0]) * edge; cg = joint[1] + (col[1] * f - joint[1]) * edge; cb = joint[2] + (col[2] * f - joint[2]) * edge;
        }
        r += cr; g += cg; b += cb; a += h;
      }
      const o = (y * S + x) * 4;
      data[o] = clamp255(r / 4); data[o + 1] = clamp255(g / 4); data[o + 2] = clamp255(b / 4); data[o + 3] = clamp255((a / 4) * 255);
    }
  }
  return data;
}

/** RGBA-pixels (sRGB, alfa = hoogte) van kinderkopjes in rijen. */
export function paintKoppen(K = KOPPEN) {
  const breaks = rowBreaks(K.size / K.row, K.size, K.min, K.max, 103);
  const data = paintStones(K, (x, y) => koppenCell(x, y, K, breaks), 131);
  return { data, width: K.size, height: K.size, meters: KOPPEN_METERS };
}

/** RGBA-pixels (sRGB, alfa = hoogte) van kinderkopjes in boogverband. */
export function paintWaaier(W = WAAIER) {
  const half = W.radius * Math.asin((W.size / 2) / W.radius);
  const breaks = rowBreaks(W.size / W.row, 2 * half, W.min, W.max, 109);
  const data = paintStones(W, (x, y) => waaierCell(x, y, W, breaks), 151);
  return { data, width: W.size, height: W.size, meters: WAAIER_METERS };
}

/**
 * Waarde van het aPave-attribuut: bestratingstype (PAVE_KIND) plus 0,25 voor een rustig vlak (stoep, plein, fietspad:
 * geen rijbaan). De oude shader (bestrating=0) vergelijkt met x,5-drempels en merkt de 0,25 niet; de nieuwe leest het
 * type met floor en de rust met de fractie (gras tussen de stenen, minder vuil in de voegen).
 */
export const encodePave = (kind, quiet = false) => kind + (quiet ? 0.25 : 0);
/** Omgekeerde van encodePave: { kind, quiet }. */
export function decodePave(v) {
  const kind = Math.floor(v + 0.01);
  return { kind, quiet: v + 0.01 - kind > 0.1 };
}

/**
 * Natheid (0–1) uit de materiaalkleur: weather.js vermenigvuldigt de kleur van het (witte) bestratingsmateriaal met
 * wetFactor(w) (groen-factor RAIN.wetMul[1] bij w = 1). Zo leest de shader de regen zonder koppeling met weather.js.
 */
export function wetFromColor(g, wetMulG = 0.72) {
  const w = (1 - g) / (1 - wetMulG);
  return w < 0 ? 0 : w > 1 ? 1 : w;
}

/**
 * Uitdoving van het reliëf (normaal, parallax, holtes) met de afstand (m) en de pixelmaat (m per schermpixel): vol tot
 * 14 m en tot 1,2 cm per pixel, weg vanaf 40 m of 6 cm per pixel (dan filteren de mipmaps de voegen al uit: geen
 * moiré of glinsteren). Zelfde formule als de shader (groundPaving.js).
 */
export function reliefFade(dist, px) {
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return (1 - ss(14, 40, dist)) * (1 - ss(0.012, 0.06, px));
}
