// Hulpje voor Oude Ebbingestraat plak 6 en 7 (oe67): als huisKit.huis, maar met horizontale kleurbanden
// (bv. rode baksteen tussen beige tegelwerk) en een vrije topgevel-polygoon.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { WALL, rect, cornice, roofBack } from './huisKit.mjs';

const yRange = (h) => { const ys = h.map((q) => q[1]); return [Math.min(...ys), Math.max(...ys)]; };

/**
 * o = { knoop, W, bands:[{y0,y1,col,mat}], rows:[{y0,y1,cols:[x vanaf links],w,arch,rows,sill,paneO}],
 *   gable:{ pts:[[x,y]...], col, mat } (x vanaf links), cornice:{y,col,big}, roof:{y0,y1,diep,col,uit}, winCol, glass, sillCol, extra(ctx) }
 * Ramen die over een bandgrens lopen zijn niet toegestaan (gooit een fout).
 */
export function huisBanden(k, o) {
  const { W } = o, L = -W / 2, R = W / 2, s = (v) => L + v;
  const glass = o.glass ?? '1f282c', winCol = o.winCol ?? 'e9e4d6';
  k.node(o.knoop);
  const holes = [];
  for (const r of o.rows) for (const c of r.cols) {
    const w = r.w ?? 1.1;
    if (r.arch) holes.push([[s(c) - w / 2, r.y0], [s(c) + w / 2, r.y0], ...k.roundTop(s(c), r.y1 - r.arch, w, { rise: r.arch, n: 6 }).reverse()]);
    else holes.push(rect(s(c) - w / 2, r.y0, s(c) + w / 2, r.y1));
  }
  for (const b of o.bands) {
    const mine = holes.filter((h) => { const [a, z] = yRange(h); return a >= b.y0 - 1e-6 && z <= b.y1 + 1e-6; });
    k.mat(b.mat ?? o.mat ?? 'baksteen').slab(rect(L, b.y0, R, b.y1), 0, WALL, b.col, { holes: mine });
  }
  for (const h of holes) {
    const [a, z] = yRange(h);
    if (!o.bands.some((b) => a >= b.y0 - 1e-6 && z <= b.y1 + 1e-6)) throw new Error(`${o.knoop}: raam y ${a.toFixed(2)}–${z.toFixed(2)} ligt niet in één band`);
  }
  const ctx = { k, L, R, W, s, WALL, glass, winCol };
  if (o.gable) {
    const g = o.gable;
    k.mat(g.mat ?? o.mat ?? 'baksteen').slab(g.pts.map(([x, y]) => [s(x), y]), 0, WALL, g.col);
  }
  for (const r of o.rows) for (const c of r.cols) {
    const w = r.w ?? 1.1;
    k.pane(s(c), r.y0, r.y1, w, { z: WALL - 0.06, frame: 0.07, colour: winCol, glass, cols: w > 0.8 ? 2 : 1, rows: r.rows ?? Math.max(2, Math.round((r.y1 - r.y0) / 0.6)), ...(r.paneO || {}) });
    if (r.sill !== false) k.mat('natuursteen').block(s(c) - w / 2 - 0.06, r.y0 - 0.09, 0, s(c) + w / 2 + 0.06, r.y0 - 0.012, WALL + 0.07, o.sillCol ?? winCol);
  }
  if (o.cornice) cornice(k, L, R, o.cornice.y, o.cornice.col, o.cornice.big ?? 1, o.cornice.mat);
  if (o.roof) roofBack(k, L + 0.05, R - 0.05, o.roof.y0, o.roof.y1, o.roof.diep ?? 6, o.roof.col, { uit: o.roof.uit ?? 0.25 });
  if (o.extra) o.extra(ctx);
  return ctx;
}

/** Erker: donkere houten kast met veel glas, uitkragend, met koperen (olijfgroene) onderrand en dakje; x0..x1 vanaf links, y0..y1. */
export function erker(k, c, x0, x1, y0, y1, uit, koper, frame, glass) {
  k.mat('schrijnwerk').block(c.s(x0), y0 + 0.45, c.WALL, c.s(x1), y1, c.WALL + uit, frame);
  const n = Math.max(2, Math.round((x1 - x0) / 0.62)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) k.pane(c.s(x0 + w * (i + 0.5)), y0 + 0.6, y1 - 0.25, w - 0.1, { z: c.WALL + uit + 0.005, colour: frame, glass, cols: 1, rows: 3, frame: 0.05, depth: 0.05 });
  k.mat('dak').block(c.s(x0) - 0.03, y0, c.WALL, c.s(x1) + 0.03, y0 + 0.45, c.WALL + uit + 0.05, koper); // koperen onderrand
  k.block(c.s(x0) - 0.06, y1, c.WALL, c.s(x1) + 0.06, y1 + 0.1, c.WALL + uit + 0.08, koper); // dakrand
}
