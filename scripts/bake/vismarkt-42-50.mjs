// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Vismarkt 42/44/44a, 46, 48 en 50 (westwand, zuidkant). Bakken: node scripts/bake/vismarkt-42-50.mjs.
// Bronnen en maten: docs/panden/vismarkt-42-50.md. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const C = {
  white: 'e9e4d6', whiteTrim: 'f4f1e8', frame: '2a2e30', grey: '7d7a75', greyDark: '5f5c58', greyLight: 'b9b6ae',
  brown: '7a5a46', cream: 'd8cdb0', turq: '4fa7a0', turqDark: '2f6f6b', black: '262a2b', redNeon: 'e8283a', gold: 'c9a43a',
  light50: 'b8b4ab', brick: '8a4a36', iron: '25282a',
};

function windows() {
  const holes = [], panes = [];
  return {
    holes,
    add(x, y0, y1, w, o = {}) { holes.push(rect(x - w / 2, y0, x + w / 2, y1)); panes.push([x, y0, y1, w, o]); },
    draw() { for (const [x, y0, y1, w, o] of panes) k.pane(x, y0, y1, w, { z: 0.04, ...o }); },
  };
}
function surround(x, y0, y1, w, colour, { side = 0.1, lintel = 0.14, sill = 0.08, d = 0.08, mat = 'natuursteen' } = {}) {
  k.mat(mat);
  k.block(x - w / 2 - side, y0 - sill, 0, x - w / 2, y1 + lintel, WALL + d, colour);
  k.block(x + w / 2, y0 - sill, 0, x + w / 2 + side, y1 + lintel, WALL + d, colour);
  k.block(x - w / 2 - side, y1, 0, x + w / 2 + side, y1 + lintel, WALL + d + 0.03, colour);
  k.block(x - w / 2 - side - 0.03, y0 - sill, 0, x + w / 2 + side + 0.03, y0, WALL + d + 0.06, colour);
}
/** Generieke gevel: lagen met raamrijen. spec: {W,H,wall,trim,frame,mat,trimMat,floors:[{y0,y1,ww}],axes:[u],pui:{...}} */
function gevelBouw(spec) {
  const { W, H, wall, trim, mat = 'natuursteen', trimMat = 'natuursteen', floors, axes, ground, cornice = C.cream } = spec;
  const w = windows();
  const X = (u) => u - W / 2;
  for (const f of floors) for (const u of axes) w.add(X(u), f.y0, f.y1, f.w ?? 1.0, { colour: spec.frame ?? C.frame, frame: 0.06, cols: 2, rows: f.rows ?? 4, transom: f.tr, top: f.tr ? { cols: 2, rows: 1 } : undefined });
  if (ground) ground(w, X);
  k.mat(mat).slab(rect(-W / 2, 0, W / 2, H), 0, WALL, wall, { holes: w.holes });
  w.draw();
  for (const f of floors) for (const u of axes) surround(X(u), f.y0, f.y1, f.w ?? 1.0, trim, { mat: trimMat });
  k.mat('natuursteen');
  k.block(-W / 2, 0, 0, W / 2, 0.4, WALL + 0.05, C.greyDark);
  k.mat(trimMat);
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, H, steppedProfile([[0.2, 0.12], [0.34, 0.12], [0.42, 0.18]]), cornice);
  for (const y of spec.bands ?? []) k.ledge(-W / 2, W / 2, y, steppedProfile([[0.06, 0.05], [0.12, 0.1]]), cornice);
  return { w, X };
}

// ── Vismarkt 42/44/44a (wit gepleisterd, 4 lagen, siergevel; BAG 5,1 m, goot ~10,6 m) ──
const g42 = gevel('0014100010941699', [-115.3, 275.8], [-110.8, 273.4]);
{
  k.node('vm42-voor');
  const { X } = gevelBouw({ W: g42.breedte, H: 10.4, wall: '8c4a3a', trim: 'e6dcc4', mat: 'baksteen', cornice: 'e6dcc4', frame: 'e9e4d6',
    floors: [{ y0: 3.9, y1: 6.5, w: 1.25, rows: 5, tr: 5.8 }, { y0: 7.2, y1: 9.6, w: 1.1, rows: 4, tr: 9.0 }], axes: [1.35, 3.75], bands: [3.6, 6.9],
    ground: (w, X) => { w.add(X(1.3), 0.5, 3.4, 1.4, { colour: C.frame, frame: 0.06, cols: 1, rows: 3 }); w.add(X(3.8), 0.3, 3.3, 1.2, { colour: '4a3a2e', frame: 0.07, cols: 1, rows: 1, panel: 1.6, panelColour: '4a3a2e' }); } });
}
// ── Vismarkt 46 (bruin/grijs, rechte kroonlijst, bordes; BAG 4,2 m, goot ~8,8 m) ──
const g46 = gevel('0014100010903933', [-119.3, 277.8], [-115.6, 275.9]);
{
  k.node('vm46-voor');
  const { X } = gevelBouw({ W: g46.breedte, H: 10.6, wall: C.white, trim: C.whiteTrim, mat: 'pleister', trimMat: 'pleister', cornice: C.whiteTrim, bands: [4.2, 7.4],
    floors: [{ y0: 4.5, y1: 7.1, w: 1.3, rows: 5, tr: 6.4 }, { y0: 7.8, y1: 10.0, w: 1.15, rows: 4, tr: 9.5 }], axes: [1.2, 3.0],
    ground: (w, X) => { w.add(X(1.2), 0.9, 2.9, 1.2, { colour: C.frame, frame: 0.06, cols: 1, rows: 3 }); w.add(X(3.0), 0.8, 2.7, 0.95, { colour: '4a3a2e', frame: 0.07, cols: 1, rows: 1, panel: 1.6, panelColour: '4a3a2e' }); } });
  // siervelden boven de vensters (geschat: fronton-blokjes, foto toont stucwerk)
  k.mat('pleister');
  for (const u of [1.2, 3.0]) for (const [y, hh] of [[7.25, 0.4], [10.15, 0.3]]) k.block(X(u) - 0.5, y, 0, X(u) + 0.5, y + hh, WALL + 0.07, C.whiteTrim);
}
// ── Vismarkt 48 (grijze natuursteen, balkon op de eerste laag, pilasters; BAG 4,65 m, goot ~10 m) ──
const g48 = gevel('0014100010934675', [-123.7, 279.9], [-119.5, 277.9]);
{
  k.node('vm48-voor');
  const W = g48.breedte;
  const { X } = gevelBouw({ W, wall: '66635f', trim: '8a8780', H: 10.7, floors: [{ y0: 4.7, y1: 7.3, w: 1.1, rows: 5, tr: 6.6 }, { y0: 7.9, y1: 10.1, w: 1.0, rows: 4 }], axes: [1.3, 3.35], bands: [4.4, 7.6],
    ground: (w, X) => { w.add(X(1.3), 0.5, 3.8, 1.3, { colour: C.frame, frame: 0.07, cols: 2, rows: 2 }); w.add(X(3.35), 0.2, 3.6, 1.0, { colour: '4a3a2e', frame: 0.07, cols: 1, rows: 1, panel: 1.6, panelColour: '4a3a2e' }); } });
  // balkon met gietijzeren hek op de eerste laag
  k.mat('natuursteen').block(-W / 2 + 0.1, 4.2, 0, W / 2 - 0.1, 4.4, 0.7, C.greyDark);
  k.mat('ijzer');
  k.rod([-W / 2 + 0.1, 5.25, 0.68], [W / 2 - 0.1, 5.25, 0.68], 0.02, C.iron, { n: 4, caps: false });
  for (let x = -W / 2 + 0.15; x <= W / 2 - 0.1; x += 0.22) k.rod([x, 4.4, 0.68], [x, 5.25, 0.68], 0.01, C.iron, { n: 4, caps: false });
}
// ── Vismarkt 50 (1967: turquoise pui met neon, lichtgrijze bovenbouw met raamstroken; BAG 6,0 m, goot ~13 m) ──
const g50 = gevel('0014100010927682', [-129.1, 282.5], [-123.7, 279.9]);
{
  k.node('vm50-voor');
  const W = g50.breedte;
  const w = windows();
  const X = (u) => u - W / 2;
  for (const y0 of [4.2, 7.1, 10.0]) w.add(0, y0, y0 + 1.9, W - 1.2, { colour: 'e9e6dd', frame: 0.05, cols: 4, rows: 3 });
  w.add(0, 0.5, 3.7, W - 1.4, { colour: C.turqDark, frame: 0.08, cols: 3, rows: 2, glass: '1a2a2c' });
  k.mat('natuursteen').slab(rect(-W / 2, 0, W / 2, 12.8), 0, WALL, C.light50, { holes: w.holes });
  w.draw();
  k.block(-W / 2, 0, 0, W / 2, 0.3, WALL + 0.05, C.turqDark);
  k.block(-W / 2, 3.7, 0, W / 2, 4.4, WALL + 0.12, C.turq); // turquoise fries boven de pui
  k.block(-W / 2, 0.3, 0, -W / 2 + 0.35, 3.7, WALL + 0.08, C.turq); k.block(W / 2 - 0.35, 0.3, 0, W / 2, 3.7, WALL + 0.08, C.turq);
  for (const y of [6.6, 9.5, 12.4]) k.block(-W / 2, y, 0, W / 2, y + 0.2, WALL + 0.14, 'd8d5cc');
  k.mat('neon'); letters(k, 'Cantina Mexicana', 0, 4.05, WALL + 0.16, W - 1.6, 0.5, { font: 'pacifico', colour: C.redNeon, depth: 0.04 }); // Mapillary 2020: rode neon-schrijfletters op de turquoise fries
}

save('vismarkt-42-50', k, [
  { knoop: 'vm42-voor', bag: '0014100010941699', gevel: g42 },
  { knoop: 'vm46-voor', bag: '0014100010903933', gevel: g46 },
  { knoop: 'vm48-voor', bag: '0014100010934675', gevel: g48 },
  { knoop: 'vm50-voor', bag: '0014100010927682', gevel: g50 },
], { bron: 'docs/panden/vismarkt-42-50.md', append: true });
