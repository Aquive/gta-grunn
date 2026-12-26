// Gedeelde hulpjes voor Oude Ebbingestraat plak 4 en 5 (oude-ebbingestraat-4/5.mjs): erker, etalage, dakkapel.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten (zie huisKit.mjs).
import { WALL, rect } from './huisKit.mjs';

export const WIT = 'e8e4da', GLAS = '1d2328';

/**
 * Driezijdige erker (uitkragend) in de gevel: x0..x1 = breedte aan de muur (m vanaf links), y0..y1 = ramen, `uit` = uitsteek.
 * Onder de erker een gepleisterde console, erop een dakje. Het voorvlak heeft kozijnen (cols × rows), de schuine zijden glas.
 */
export function erker(k, c, { x0, x1, y0, y1, uit = 0.8, hout, glas = GLAS, console: con = WIT, dak = '3a4350', cols = 3, rows = 3, zij = 0.8, kap = 0.35 }) {
  const a = c.s(x0), b = c.s(x1), z1 = WALL + uit, xa = a + zij, xb = b - zij;
  // console eronder (gepleisterd blok) en dakje erboven
  k.mat('pleister').block(a - 0.03, y0 - 0.4, 0, b + 0.03, y0, z1 + 0.05, con);
  k.mat('dak').block(a - 0.08, y1, 0, b + 0.08, y1 + kap, z1 + 0.12, dak);
  // houten stijlen op de hoeken en onder/boven de ramen
  k.mat('schrijnwerk');
  for (const [x, z] of [[xa, z1], [xb, z1]]) k.block(x - 0.05, y0, z - 0.05, x + 0.05, y1, z + 0.05, hout);
  k.block(xa, y0, z1 - 0.04, xb, y0 + 0.12, z1 + 0.04, hout); k.block(xa, y1 - 0.12, z1 - 0.04, xb, y1, z1 + 0.04, hout);
  k.pane((xa + xb) / 2, y0 + 0.12, y1 - 0.12, xb - xa, { z: z1 - 0.05, colour: hout, glass: glas, cols, rows, frame: 0.05, depth: 0.05, bar: 0.04 });
  // schuine zijvlakken: glas met houten rand
  for (const [xm, xr] of [[a, xa], [b, xb]]) {
    k.mat('glas').add([[xm, y0 + 0.1, WALL], [xr, y0 + 0.1, z1], [xr, y1 - 0.1, z1], [xm, y1 - 0.1, WALL]], [[0, 1, 2, 3], [3, 2, 1, 0]], glas);
    k.mat('schrijnwerk').add([[xm, y0, WALL], [xr, y0, z1], [xr, y0 + 0.1, z1], [xm, y0 + 0.1, WALL]], [[0, 1, 2, 3], [3, 2, 1, 0]], hout);
    k.add([[xm, y1 - 0.1, WALL], [xr, y1 - 0.1, z1], [xr, y1, z1], [xm, y1, WALL]], [[0, 1, 2, 3], [3, 2, 1, 0]], hout);
  }
}

/** Dakkapel op de dakrand: wangen en front in `col`, raam erin, plat dakje. x = hart (m vanaf links). */
export function kapel(k, c, x, y0, y1, w, col, frame, glass, dak) {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, 0, c.s(x) + w / 2 + 0.12, y1, WALL + 0.12, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.13, colour: frame, glass, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, 0, c.s(x) + w / 2 + 0.2, y1 + 0.16, WALL + 0.3, dak);
}

/** Etalage in een pui: kozijn + glas over x0..x1 (m vanaf links) tussen y0 en y1. */
export function etalage(k, c, x0, x1, y0, y1, { colour = '2a2a2c', glass = GLAS, cols = 2, rows = 1, frame = 0.08, depth = 0.1 } = {}) {
  k.pane(c.s((x0 + x1) / 2), y0, y1, x1 - x0, { z: WALL - 0.06, colour, glass, cols, rows, frame, depth });
}

/** Horizontale band over de volle breedte (fascia, plint, lijst) van y0 tot y1, `uit` m uit de gevel. */
export function band(k, c, y0, y1, col, uit = 0.08, mat = 'pleister') {
  k.mat(mat).block(c.L + 0.01, y0, 0, c.R - 0.01, y1, WALL + uit, col);
}

/** Dwarsbanden in baksteen (speklagen): elke `stap` m een band van `dik`, tussen y0 en y1. */
export function speklagen(k, c, y0, y1, stap, dik, col, x0 = 0, x1 = null) {
  k.mat('natuursteen');
  for (let y = y0; y + dik <= y1; y += stap) k.block(c.s(x0) + 0.01, y, 0, x1 == null ? c.R - 0.01 : c.s(x1) - 0.01, y + dik, WALL + 0.03, col);
}

export { rect, WALL };
