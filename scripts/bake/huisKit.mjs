// Gedeelde hulpjes voor de compacte bakscripts (ossenmarkt-2, oosterstraat-2): één gevelknoop per pand uit een beschrijving.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { steppedProfile, gableOutline } from './kit.mjs';

export const WALL = 0.14;
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Zuinige ramen (alleen zichtbare vlakken); grote ruiten, bogen en deuren gaan naar de standaard k.pane. */
export function zuinigePane(k) {
  { const b0 = k.block; // achter- en onderkant van opgelegde blokken zijn nooit zichtbaar (voorkomt coplanair met de muurplaat)
    k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
  const pane0 = k.pane;
  k.pane = (x, y0, y1, w, o = {}) => {
    if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
    const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
    const prev = k.material;
    k.mat('schrijnwerk');
    const xm = x - w / 2, xp = x + w / 2;
    k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
    k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
    for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
    for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
    k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
    k.mat(prev);
    return k;
  };
}

/** Dak achter de gevel: van de dakrand (y0, voor) naar de nok (y1) op `diep` achter de gevel. */
export const roofBack = (k, x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

export const cornice = (k, L, R, y, col, big = 1, mat = 'pleister') =>
  k.mat(mat).ledge(L - 0.08, R + 0.08, y, steppedProfile([[0.08 * big, 0.06], [0.2 * big, 0.14], [0.34 * big, 0.26]], WALL), col, { ends: true });

/**
 * Eén gevel. o = { knoop, W, mat ('baksteen'|'pleister'), col, eave, rows:[{y0,y1,cols:[x van links],w,sill,arch,paneO}],
 *   puiH, pui(ctx), top:{kind,top,neck,waist,cap,steps,col}, cornice:{y,col,big}, roof:{y1,diep,col,uit}, winCol, glass, extra(ctx) }
 */
export function huis(k, o) {
  const { W } = o, L = -W / 2, R = W / 2, s = (v) => L + v;
  const glass = o.glass ?? '1f282c', winCol = o.winCol ?? 'e9e4d6';
  k.node(o.knoop);
  const holes = [];
  // zones (optioneel): [{ x0, x1, col }] in modelmaten vanaf links (0..W): de muurplaat wordt per zone in eigen kleur gemaakt (bv. twee gevelkleuren in één gevel)
  const zones = o.zones ?? null;
  if (o.puiH && !zones) holes.push(rect(L + 0.01, 0, R - 0.01, o.puiH));
  for (const r of o.rows) for (const c of r.cols) {
    const w = r.w ?? 1.1;
    if (r.arch) holes.push([[s(c) - w / 2, r.y0], [s(c) + w / 2, r.y0], ...k.roundTop(s(c), r.y1 - r.arch, w, { rise: r.arch, n: 6 }).reverse()]);
    else holes.push(rect(s(c) - w / 2, r.y0, s(c) + w / 2, r.y1));
  }
  if (zones) {
    for (const zn of zones) {
      const zx0 = L + zn.x0, zx1 = L + zn.x1, zh = holes.filter((h) => { const xs = h.map((q) => q[0]); return Math.min(...xs) >= zx0 - 1e-6 && Math.max(...xs) <= zx1 + 1e-6; });
      if (o.puiH) zh.push(rect(Math.max(L + 0.01, zx0 + 0.01), 0, Math.min(R - 0.01, zx1 - 0.01), o.puiH));
      k.mat(o.mat).slab(rect(zx0, 0, zx1, zn.eave ?? o.eave), 0, WALL, zn.col, { holes: zh });
    }
  } else k.mat(o.mat).slab(rect(L, 0, R, o.eave), 0, WALL, o.col, { holes });
  const ctx = { k, L, R, W, s, WALL, glass, winCol };
  if (o.top) {
    const t = o.top;
    k.mat(o.mat).slab(gableOutline(t.kind, { x0: s(t.x0 ?? 0), x1: s(t.x1 ?? W), y0: o.eave, top: t.top, neck: t.neck, waist: t.waist, cap: t.cap, steps: t.steps }), 0, WALL, t.col ?? o.col);
  }
  for (const r of o.rows) for (const c of r.cols) {
    const w = r.w ?? 1.1;
    k.pane(s(c), r.y0, r.y1 - (r.arch ? 0 : 0), w, { z: WALL - 0.06, frame: 0.07, colour: winCol, glass, cols: w > 0.8 ? 2 : 1, rows: r.rows ?? Math.max(2, Math.round((r.y1 - r.y0) / 0.6)), ...(r.paneO || {}) });
    if (r.sill !== false) k.mat('natuursteen').block(s(c) - w / 2 - 0.06, r.y0 - 0.09, 0, s(c) + w / 2 + 0.06, r.y0 - 0.012, WALL + 0.07, o.sillCol ?? winCol);
  }
  if (o.pui) o.pui(ctx);
  if (o.cornice) cornice(k, L, R, o.cornice.y, o.cornice.col, o.cornice.big ?? 1, o.cornice.mat);
  if (o.roof) roofBack(k, L + 0.05, R - 0.05, o.roof.y0 ?? o.eave + 0.1, o.roof.y1, o.roof.diep ?? 5, o.roof.col, { uit: o.roof.uit ?? 0.25 });
  if (o.extra) o.extra(ctx);
  return ctx;
}
