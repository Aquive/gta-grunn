// Hulpjes voor Lage der A, plak 3 en 4 (lage-der-a-3.mjs, lage-der-a-4.mjs): gevel met vrije omtrek (puntgevel, vijfhoek) en dakvlakken voor puntgevels.
// Gebaseerd op huisKit.huis(); huisKit zelf is van andere agents en blijft ongemoeid.
import { rect, WALL, cornice, roofBack } from './huisKit.mjs';

/** Gevel met eigen omtrek: o.outline(L, R) → polygon in modelmaat (links→rechts, y omhoog, linksonder beginnen, tegen de klok in). Overig zoals huis(). */
export function huis2(k, o) {
  const { W } = o, L = -W / 2, R = W / 2, s = (v) => L + v;
  const glass = o.glass ?? '1f282c', winCol = o.winCol ?? 'e9e4d6';
  k.node(o.knoop);
  const holes = [];
  for (const r of o.rows) for (const c of r.cols) {
    const w = r.w ?? 1.1;
    if (r.arch) holes.push([[s(c) - w / 2, r.y0], [s(c) + w / 2, r.y0], ...k.roundTop(s(c), r.y1 - r.arch, w, { rise: r.arch, n: 6 }).reverse()]);
    else holes.push(rect(s(c) - w / 2, r.y0, s(c) + w / 2, r.y1));
  }
  const outline = o.outline ? o.outline(L, R) : rect(L, 0, R, o.eave);
  k.mat(o.mat).slab(outline, 0, WALL, o.col, { holes });
  const ctx = { k, L, R, W, s, WALL, glass, winCol };
  for (const r of o.rows) for (const c of r.cols) {
    const w = r.w ?? 1.1;
    k.pane(s(c), r.y0, r.y1, w, { z: WALL - 0.06, frame: 0.07, colour: r.colour ?? winCol, glass, cols: w > 0.8 ? 2 : 1, rows: r.rows ?? Math.max(2, Math.round((r.y1 - r.y0) / 0.6)), ...(r.paneO || {}) });
    if (r.sill !== false) k.mat('natuursteen').block(s(c) - w / 2 - 0.06, r.y0 - 0.09, 0, s(c) + w / 2 + 0.06, r.y0 - 0.012, WALL + 0.07, o.sillCol ?? winCol);
  }
  if (o.pui) o.pui(ctx);
  if (o.cornice) cornice(k, L, R, o.cornice.y, o.cornice.col, o.cornice.big ?? 1, o.cornice.mat);
  if (o.roof) roofBack(k, L + 0.05, R - 0.05, o.roof.y0 ?? o.eave + 0.1, o.roof.y1, o.roof.diep ?? 5, o.roof.col, { uit: o.roof.uit ?? 0.25 });
  if (o.extra) o.extra(ctx);
  return ctx;
}

/** Omtrek van een puntgevel: onderkant 0, muur tot `eave`, punt op `top` (x = midden + dx). */
export const puntOmtrek = (eave, top, dx = 0) => (L, R) => [[L, 0], [R, 0], [R, eave], [(L + R) / 2 + dx, top], [L, eave]];

/** Twee dakvlakken achter een puntgevel (nok loodrecht op de gevel). */
export function puntDak(k, L, R, eave, top, diep, col, { uit = 0.12, dx = 0 } = {}) {
  const xc = (L + R) / 2 + dx;
  k.mat('dak');
  k.add([[L - uit, eave, WALL + uit], [xc, top, WALL + uit], [xc, top, -diep], [L - uit, eave, -diep]], [[0, 1, 2, 3]], col);
  k.add([[R + uit, eave, WALL + uit], [R + uit, eave, -diep], [xc, top, -diep], [xc, top, WALL + uit]], [[0, 1, 2, 3]], col);
}

/** Omlijsting (4 blokken) rond een raam- of deuropening in `col`. */
export function omlijst(k, x, y0, y1, w, col, b = 0.13, z = WALL + 0.04) {
  k.mat('natuursteen');
  k.block(x - w / 2 - b, y0 - b, WALL, x - w / 2, y1 + b, z, col); k.block(x + w / 2, y0 - b, WALL, x + w / 2 + b, y1 + b, z, col);
  k.block(x - w / 2, y1, WALL, x + w / 2, y1 + b, z, col); k.block(x - w / 2, y0 - b, WALL, x + w / 2, y0, z, col);
}
