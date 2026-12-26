// Hulpjes voor gedempte-zuiderdiep-10/11 (winkelpui, doekluifel, erker). Assen per knoop: x rechts, y omhoog, z naar buiten.
import { WALL } from './huisKit.mjs';

/** Winkelpui: donkere achterwand in het gat, plint, etalageruiten en deuren. ctx = huis()-context, o.h = puihoogte (gelijk aan puiH). */
export function winkelPui(k, c, o) {
  const { h, frame = '3a2620', glass = '1d2328', back = '221a16', plint, plintCol = '4a3b30', wins = [], doors = [] } = o;
  k.mat('pleister').block(c.L + 0.01, 0, 0, c.R - 0.01, h, 0.05, back); // achterwand: anders schemert de BAG-schil door
  if (plint) k.mat('natuursteen').block(c.L + 0.01, 0, 0.05, c.R - 0.01, plint, WALL + 0.05, plintCol);
  for (const w of wins) k.pane(c.s(w.x), w.y0 ?? (plint ?? 0.5) + 0.05, w.y1 ?? h - 0.15, w.w, { z: WALL - 0.04, colour: w.colour ?? frame, glass: w.glass ?? glass, cols: w.cols ?? 2, rows: w.rows ?? 1, frame: 0.09, depth: 0.1 });
  for (const d of doors) k.pane(c.s(d.x), 0.05, d.y1 ?? h - 0.2, d.w ?? 0.95, { z: WALL - 0.04, colour: d.col ?? frame, glass: d.glass ?? glass, cols: 1, rows: 1, panel: d.panel ?? 0.95, panelColour: d.panelCol ?? d.col ?? frame, frame: 0.09, depth: 0.1 });
}

/** Gestreepte doekluifel (schuin) van x0 tot x1: strepen om en om in cols, rechte voorrand (valance) in `rand` met hoogte `val`. */
export function luifel(k, x0, x1, y0, y1, uit, cols, { strook = 0.4, rand = cols[0], val = 0.22 } = {}) {
  k.mat('schrijnwerk');
  const n = Math.max(1, Math.round((x1 - x0) / strook)), dx = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * dx, b = a + dx, col = cols[i % cols.length];
    k.add([[a, y0, WALL + 0.02], [b, y0, WALL + 0.02], [b, y1, WALL + uit], [a, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  }
  k.block(x0, y1 - val, WALL + uit - 0.04, x1, y1, WALL + uit, rand);
}

/** Rechthoekige erker: blokvorm met raam voor, en kozijn rondom. */
export function erker(k, c, x, w, y0, y1, uit, wall, frame, glass, { cols = 2, rows = 3, mat = 'pleister', top = null } = {}) {
  k.mat(mat).block(c.s(x) - w / 2, y0, 0, c.s(x) + w / 2, y1, WALL + uit, wall);
  k.pane(c.s(x), y0 + 0.5, y1 - 0.15, w - 0.35, { z: WALL + uit - 0.03, colour: frame, glass, cols, rows, frame: 0.07, depth: 0.07 });
  if (top) k.mat('dak').block(c.s(x) - w / 2 - 0.08, y1, 0, c.s(x) + w / 2 + 0.08, y1 + 0.14, WALL + uit + 0.1, top);
}
