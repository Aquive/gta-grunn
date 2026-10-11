// Nederlandse politie: wagenpark per eenheid, atlas-indeling en UV-afbeelding van de striping (pure, geen three).
import { hashFrac } from './carModels.js';

/** Carrosserieën: stationwagon (Passat/Golf Variant/Focus Wagon/3-serie Touring), compacte MPV (Touran), bestelbus (Transporter/Vito). */
export const POLICE_KINDS = ['wagon', 'mpv', 'transporter'];
const KIND_SHARE = [['wagon', 0.5], ['mpv', 0.25], ['transporter', 0.25]];
/** Lichtbalk: 'full' = brede balk over het dak, 'slim' = compacte balk. */
export const LIGHT_BARS = ['full', 'slim'];
export const BAR_WIDTH = { full: 1.12, slim: 0.7 };

/** Eenheid → carrosserie en lichtbalk, deterministisch per id. */
export function policeVariant(id) {
  let acc = 0, kind = KIND_SHARE.at(-1)[0];
  const r = hashFrac(id, 11);
  for (const [k, p] of KIND_SHARE) { acc += p; if (r < acc) { kind = k; break; } }
  const bar = kind === 'transporter' ? 'full' : LIGHT_BARS[hashFrac(id, 12) < 0.5 ? 0 : 1];
  return { kind, bar };
}

/** Botsmaat (lengte, breedte in m) per carrosserie; gelijk aan car-mesh (MODEL_DIMS + bestelbus 5,0 x 1,96). */
export const POLICE_DIMS = { wagon: { length: 4.7, width: 1.83 }, mpv: { length: 4.45, width: 1.84 }, transporter: { length: 5.0, width: 1.96 } };

export const COLORS = { white: '#f2f3f1', blue: '#1b45a8', yellow: '#f2c200', red: '#c8181e', blueDark: '#12306f' };

// Atlas: per carrosserie een tegel van 1024 x 480 px, de tegels onder elkaar. Rechthoeken [x, y, b, h] in pixels binnen de tegel.
export const ATLAS = { w: 1024, tileH: 480, h: 480 * POLICE_KINDS.length };
export const RECTS = {
  sideR: [0, 0, 640, 160],     // rechterflank (+x): voorkant rechts in beeld
  sideL: [0, 160, 640, 160],   // linkerflank (-x): voorkant links in beeld
  rear: [640, 0, 256, 160],    // achterkant, kijkend vanaf achter
  hood: [640, 160, 256, 160],  // motorkap, kijkend vanaf voren (boven = richting voorruit)
  plain: [0, 320, 64, 64],     // effen wit (voor alles zonder striping; kleur komt uit de vertexkleur)
};
/** Hoogte (m) die een flank-/achtertegel bestrijkt; daarboven blijft de bovenste texelrij (wit). */
export const SPAN_Y = { wagon: 1.0, mpv: 1.0, transporter: 1.5 };
export const HOOD_SPAN = 1.4;

/** Rechthoek + fractie (0..1, v omhoog) -> [u, v] in de atlas, 1 px marge tegen doorlekken. */
export function atlasUV(kindIndex, rect, uf, vf) {
  const [rx, ry, rw, rh] = rect;
  const x = rx + 1 + Math.min(1, Math.max(0, uf)) * (rw - 2);
  const y = kindIndex * ATLAS.tileH + ry + 1 + (1 - Math.min(1, Math.max(0, vf))) * (rh - 2);
  return [x / ATLAS.w, 1 - y / ATLAS.h];
}

/**
 * Welk vlak een driehoek krijgt, uit zijn (geometrische) normaal en (voor de motorkap) de plek: 'side' | 'rear' | 'hood' | 'plain'.
 * @param {number[]} n normaal; @param {{y:number, z:number}} c middelpunt; @param {{belt:number, L:number}} p profiel
 */
export function faceClass(n, c, p) {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]);
  if (ax > 0.5 && ax >= ay && ax >= Math.abs(n[2])) return 'side';
  if (n[2] > 0.5) return 'rear';
  if (n[1] > 0.5 && c.y < p.belt + 0.14 && c.z < -p.L / 2 + HOOD_SPAN) return 'hood';
  return 'plain';
}

/** UV van een punt (x, y, z; lokale auto-coördinaten, -z = voor) voor een vlakklasse. */
export function livUV(kindIndex, cls, x, y, z, p, kind) {
  const span = SPAN_Y[kind] ?? 1;
  if (cls === 'side') {
    const t = (z + p.L / 2) / p.L; // 0 = voorkant
    return x > 0 ? atlasUV(kindIndex, RECTS.sideR, 1 - t, y / span) : atlasUV(kindIndex, RECTS.sideL, t, y / span);
  }
  if (cls === 'rear') return atlasUV(kindIndex, RECTS.rear, (x + p.W / 2) / p.W, y / span);
  if (cls === 'hood') return atlasUV(kindIndex, RECTS.hood, (p.W / 2 - x) / p.W, (z + p.L / 2) / HOOD_SPAN);
  return atlasUV(kindIndex, RECTS.plain, 0.5, 0.5);
}

/**
 * Lampen per zijde ('L' = linkerlamp wisselend met 'R'): dakbalk (helft per kant), grille-flitser en achterflitser.
 * Elke lamp is een eenheidsblok dat met pos/size in de autoruimte geplaatst wordt.
 */
export function lampLayout(p, bar) {
  const bw = BAR_WIDTH[bar], zr = p.L / 2, zf = -p.L / 2;
  const roofZ = zf + p.hood + p.aRun * 0.5 + 0.25;
  const out = [];
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R';
    out.push({ side, part: 'roof', pos: [s * bw / 4, p.H + 0.1, roofZ], size: [bw / 2 - 0.03, 0.1, 0.24] });
    out.push({ side, part: 'front', pos: [s * 0.36, p.nose - 0.17, zf + 0.025], size: [0.22, 0.05, 0.06] });
    out.push({ side, part: 'rear', pos: [s * (p.W / 2 - 0.34), p.belt + 0.14, zr - p.rearBase - 0.02], size: [0.24, 0.05, 0.05] });
  }
  return out;
}

/** Dubbele flits per 1000 ms: [links aan, rechts aan] op tijd nowMs. */
export function flashState(nowMs) {
  const slot = Math.floor((((nowMs % 1000) + 1000) % 1000) / 100);
  return [slot === 0 || slot === 2, slot === 5 || slot === 7];
}

/** Koplampen (wit) en achterlichten (rood) als eenheidsblokken in de autoruimte; 's nachts zelflichtend. */
export function glowLayout(p) {
  const zr = p.L / 2, zf = -p.L / 2, out = [];
  for (const s of [-1, 1]) {
    out.push({ tail: false, pos: [s * (p.W / 2 - 0.3), p.nose - 0.05, zf + 0.01], size: [0.3, 0.1, 0.05] });
    out.push({ tail: true, pos: [s * (p.W / 2 - 0.2), p.belt - 0.12, zr - p.rearBase + 0.005], size: [0.26, 0.1, 0.05] });
  }
  return out;
}
