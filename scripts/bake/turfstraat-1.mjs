// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfstraat, plak 1: nr. 1 (glas/baksteen 1998), 3 (crème, twee deuren), 5 (polychrome baksteen), 4 (baksteen) en 6 (crème koetshuisrij, rode deur).
// Niet gebakken (geen bruikbare foto): nr. 2 (0014100010920504, alleen een roze dakkapel op afstand).
// Bakken: node scripts/bake/turfstraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/turfstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const holes = (axes, [y0, y1], w) => axes.map((x) => rect(x - w / 2, y0, x + w / 2, y1));
/** Hellend dak: van de goot (CB) naar de nok op `top`, helling naar achteren. */
const dak = (L, R, CB, top, col) => k.mat('dak').add([[L, CB + 0.4, WALL + 0.3], [R, CB + 0.4, WALL + 0.3], [R, top, WALL - 1.5], [L, top, WALL - 1.5], [L, CB + 0.4, -4], [R, CB + 0.4, -4]],
  [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
function raam(x, y0, y1, w, { frame, glass = '2c353a', trim = null, cols = 2, tr = 0.45, sill = null }) {
  k.mat('schrijnwerk').pane(x, y0, y1, w, { colour: frame, glass, cols, transom: y1 - tr, frame: 0.07 });
  if (trim) { k.mat('pleister'); k.block(x - w / 2 - 0.12, y1, 0, x + w / 2 + 0.12, y1 + 0.16, WALL + 0.06, trim); }
  if (sill) { k.mat('natuursteen'); k.block(x - w / 2 - 0.1, y0 - 0.1, 0, x + w / 2 + 0.1, y0, WALL + 0.1, sill); }
}
const nodes = [];

// ── Turfstraat 1 (BAG 0014100010948878, 7,8 m, 1998, 11,5 m): wit paneel met deur en patrijspoort links (noordkant),
//    grijs gevatte glazen pui, uitkragende glazen erker op de 2e laag, donkerrode baksteen erboven.
//    Gezien: Mapillary 211131187282535 en 866316753922360 (2020-06-11), 482467543056191 (2018). Geschat: maten, bovenste lagen. ──
const g1 = gevel('0014100010948878', [200.5, -166.3], [204.6, -172.9]);
{
  k.node('t1-voor');
  const W = g1.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '6a2f24', white: 'e6e4dc', frame: '4a4f52', glass: '3a474c', door: 'ece9e1' };
  const CB = 11.2;
  k.mat('baksteen').slab(rect(L, 6.4, R, CB), 0, WALL, C.brick, { holes: [rect(s(1.0), 7.4, s(2.4), 9.6), rect(s(3.4), 7.4, s(W - 0.8), 9.8)] });
  k.mat('pleister').slab(rect(L, 0, s(1.9), 6.4), 0, WALL, C.white, { holes: [rect(s(0.5), 0, s(1.5), 2.3)] });
  k.mat('schrijnwerk').block(s(0.5), 0, WALL - 0.06, s(1.5), 2.3, WALL + 0.02, C.door);
  k.block(s(0.85) , 1.5, WALL + 0.02, s(1.15), 1.8, WALL + 0.05, '9aa3a6'); // patrijspoort
  // glazen pui begane grond en eerste verdieping
  k.mat('glas');
  k.mat('schrijnwerk');
  k.pane(s(1.9 + (W - 1.9) / 2), 0.3, 3.1, W - 1.9, { colour: C.frame, glass: C.glass, frame: 0.08, cols: 4, rows: 1, transom: 2.5 });
  k.pane(s(1.9 + (W - 1.9) / 2), 3.4, 6.2, W - 1.9, { colour: C.frame, glass: C.glass, frame: 0.08, cols: 3, rows: 1, transom: 5.4 });
  k.mat('pleister').slab(rect(s(1.9), 0, R, 0.3), 0, WALL, C.white);
  // erker: uitkragende glazen bak op de 2e laag (boven), grijze randen
  k.mat('schrijnwerk').block(s(3.2), 6.4, WALL, s(W - 0.6), 6.55, WALL + 1.0, C.frame);
  k.pane(s((3.2 + W - 0.6) / 2), 6.55, 9.9, W - 3.8, { z: WALL + 1.0, colour: C.frame, glass: C.glass, frame: 0.08, cols: 3, transom: 9.0 });
  k.block(s(3.2), 9.9, WALL, s(W - 0.6), 10.05, WALL + 1.0, C.frame);
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.08], [0.2, 0.16]]), C.white);
  nodes.push(['t1-voor', '0014100010948878', g1]);
}

// ── Turfstraat 3 (BAG 0014100010934615, 4,6 m, 6,8 m): crème pleistergevel met blauwgrijze plint, twee zwarte deuren met
//    smeedijzeren roosters en bovenlichten in oker kozijnen, twee grote ramen; boven twee ramen met oker lijst.
//    Gezien: Mapillary 457074388722556, 809008749735556, 482467543056191 (2018-09-04). Geschat: bovenverdieping, dak. ──
const g3 = gevel('0014100010934615', [204.6, -172.9], [206.7, -177]);
{
  k.node('t3-voor');
  const W = g3.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { cream: 'cfc9b2', ochre: 'b8974f', frame: '1f2a2b', black: '151719', glass: '2c353a', plint: '3b4654' };
  const CB = 6.3, D = [0.95, 2.0], WIN = [3.65];
  k.mat('pleister').slab(rect(L, 0.7, R, CB), 0, WALL, C.cream, { holes: [
    ...D.map((x) => rect(s(x) - 0.45, 0.7, s(x) + 0.45, 3.0)),
    ...WIN.map((x) => rect(s(x) - 0.65, 0.9, s(x) + 0.65, 3.1)),
    ...[1.45, 3.65].map((x) => rect(s(x) - 0.55, 4.0, s(x) + 0.55, 5.6)),
  ] });
  k.mat('pleister').block(L, 0, 0, R, 0.7, WALL + 0.04, C.plint);
  for (const x of D) { k.mat('schrijnwerk').pane(s(x), 0.7, 3.0, 0.9, { colour: C.black, glass: '0e1213', frame: 0.1, arched: 0, panel: 1.9, panelColour: C.black, transom: 2.5 }); k.mat('pleister'); k.block(s(x) - 0.55, 0.7, 0, s(x) - 0.45, 3.1, WALL + 0.07, C.ochre); k.block(s(x) + 0.45, 0.7, 0, s(x) + 0.55, 3.1, WALL + 0.07, C.ochre); k.block(s(x) - 0.55, 3.0, 0, s(x) + 0.55, 3.15, WALL + 0.07, C.ochre); }
  for (const x of WIN) { raam(s(x), 0.9, 3.1, 1.3, { frame: C.frame, trim: C.ochre, cols: 2, tr: 1.0, sill: C.plint }); }
  for (const x of [1.45, 3.65]) raam(s(x), 4.0, 5.6, 1.1, { frame: C.frame, trim: C.ochre, cols: 2, tr: 0.5, sill: C.plint });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.22]]), C.cream);
  dak(L, R, CB + 0.3, 7.8, '4a4543');
  nodes.push(['t3-voor', '0014100010934615', g3]);
}

// ── Turfstraat 5 (BAG 0014100010925048, 5,3 m, 1915, 8,2 m): polychrome baksteen (donkerrood met crème en okerbanden, kleurrijke
//    segmentbogen), drie lagen, witte kozijnen, zwarte deur rechts. Gezien: Mapillary 457074388722556, 809008749735556, 482467543056191. Geschat: details. ──
const g5 = gevel('0014100010925048', [206.7, -177], [209.5, -181.5]);
{
  k.node('t5-voor');
  const W = g5.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '6a2c24', band: 'c9b67f', arch: '8a3b2c', white: 'e8e4d6', black: '151719', glass: '2c353a', plint: '3b4654' };
  const CB = 7.9, AX = [1.4, 3.7];
  const rows = [[3.6, 5.2], [5.9, 7.4]];
  k.mat('baksteen').slab(rect(L, 0.5, R, CB), 0, WALL, C.brick, { holes: [
    rect(s(0.6), 0.9, s(2.4), 3.1), rect(s(3.3), 0.6, s(4.3), 3.2),
    ...rows.flatMap(([a, b]) => AX.map((x) => rect(s(x) - 0.5, a, s(x) + 0.5, b))),
  ] });
  raam(s(1.5), 0.9, 3.1, 1.8, { frame: C.white, glass: C.glass, cols: 2, tr: 0.6, sill: '6b7078' });
  k.mat('schrijnwerk').pane(s(3.8), 0.6, 3.2, 1.0, { colour: C.black, glass: '0e1213', frame: 0.1, panel: 2.0, panelColour: C.black, transom: 2.6 });
  for (const [a, b] of rows) for (const x of AX) {
    raam(s(x), a, b, 1.0, { frame: C.white, glass: C.glass, trim: C.arch, cols: 2, tr: 0.5, sill: C.band });
    k.mat('pleister'); k.block(s(x) - 0.7, b + 0.16, 0, s(x) + 0.7, b + 0.3, WALL + 0.05, C.band);
  }
  k.mat('pleister');
  for (const y of [3.35, 5.55, 7.6]) k.block(L, y, 0, R, y + 0.18, WALL + 0.05, C.band);
  k.mat('pleister').block(L, 0, 0, R, 0.5, WALL + 0.05, C.plint);
  k.ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.24], [0.5, 0.4]]), C.band);
  dak(L, R, CB + 0.4, 10.0, '4a4543');
  nodes.push(['t5-voor', '0014100010925048', g5]);
}

// ── Turfstraat 4 (BAG 0014100010948875, 8,5 m, 6,1 m, even zijde): lage baksteen woning met witte kozijnen en klimop, wit-houten
//    kroonlijst; alleen schuin gezien (Mapillary 866316753922360, 211131187282535, 2020-06-11): grotendeels geschat. ──
const g4 = gevel('0014100010948875', [197.2, -175.1], [193.1, -167.6]);
{
  k.node('t4-voor');
  const W = g4.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '7a3d2e', white: 'e8e4d6', glass: '2c353a', door: '1c2422' };
  const CB = 4.3;
  k.mat('baksteen').slab(rect(L, 0.4, R, CB), 0, WALL, C.brick, { holes: [rect(s(1.0), 0.5, s(2.0), 2.8), rect(s(3.2), 1.0, s(4.6), 2.8), rect(s(5.7), 1.0, s(7.1), 2.8), rect(s(1.0), 3.2, s(2.1), 4.0)] });
  k.mat('schrijnwerk').pane(s(1.5), 0.5, 2.8, 1.0, { colour: C.white, glass: C.door, frame: 0.08, panel: 1.8, panelColour: C.door, transom: 2.4 });
  raam(s(3.9), 1.0, 2.8, 1.4, { frame: C.white, glass: C.glass, cols: 2, tr: 0.5 });
  raam(s(6.4), 1.0, 2.8, 1.4, { frame: C.white, glass: C.glass, cols: 2, tr: 0.5 });
  raam(s(1.55), 3.2, 4.0, 1.1, { frame: C.white, glass: C.glass, cols: 2, tr: 0.4 });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.22]]), C.white);
  dak(L, R, CB + 0.3, 6.2, '7a4a3c');
  nodes.push(['t4-voor', '0014100010948875', g4]);
}

// ── Turfstraat 6 (BAG 0014100010955921, 8,1 m, 6,0 m): crème gepleisterde koetshuisrij met rode deur, lage ramen en rood pannendak.
//    Gezien: Mapillary 866316753922360, 211131187282535 (2020-06), 457074388722556 (links in beeld). Geschat: raamindeling. ──
const g6 = gevel('0014100010955921', [201, -182.2], [197.2, -175.1]);
{
  k.node('t6-voor');
  const W = g6.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { cream: 'd2cdb4', white: 'e8e4d6', red: '9c1f2c', glass: '2c353a', plint: 'b5ab90' };
  const CB = 3.4;
  k.mat('pleister').slab(rect(L, 0, R, CB), 0, WALL, C.cream, { holes: [rect(s(2.2), 0, s(3.2), 2.3), ...[0.8, 4.6, 6.4].map((x) => rect(s(x) - 0.55, 0.9, s(x) + 0.55, 2.5))] });
  k.mat('schrijnwerk').pane(s(2.7), 0, 2.3, 1.0, { colour: C.red, glass: '3a2b2c', frame: 0.1, panel: 1.6, panelColour: C.red, transom: 1.9 });
  for (const x of [0.8, 4.6, 6.4]) raam(s(x), 0.9, 2.5, 1.1, { frame: C.white, glass: C.glass, cols: 2, tr: 0.5 });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.08], [0.25, 0.2]]), C.white);
  dak(L, R, CB + 0.25, 6.0, '9a5a45');
  nodes.push(['t6-voor', '0014100010955921', g6]);
}

save('turfstraat-1', k, nodes.map(([knoop, bag, gv]) => ({ knoop, bag, gevel: gv })), { bron: 'docs/panden/turfstraat-1.md', append: true });
for (const [n, , g] of nodes) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
