// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Nieuwstad, plak 1: Rabbinaatshuis (Nieuwstad 30; noordgevel aan de Folkingestraat-kant + westgevel aan de Nieuwstad),
// Nieuwstad 51/53 (grijs huis met zwarte pui + roze deel).
// Niet gebakken (geen bruikbare foto): Nieuwstad 25 (0014100010958785, enige straatgevel is 4 m aan de dwarsstraat), 27a/b (0014100010938861) en 3 (0014100010927656).
// Bakken: node scripts/bake/nieuwstad-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/nieuwstad-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const dak = (L, R, CB, top, col = '5b4a46') => k.mat('dak').add([[L, CB + 0.4, WALL + 0.3], [R, CB + 0.4, WALL + 0.3], [R, top, WALL - 1.0], [L, top, WALL - 1.0], [L, CB + 0.4, -3.5], [R, CB + 0.4, -3.5]],
  [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const holes = (axes, [y0, y1], w) => axes.map((x) => rect(x - w / 2, y0, x + w / 2, y1));
/** Gat met rondboogkop: dagmaat tot de aanzet y1, boog met pijl `rise`. */
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse()];
function ramen(s, axes, [y0, y1], w, { frame, glass, trim = null, mat = 'pleister', cols = 2, tr = 0.5, rows = 1 }) {
  for (const x of axes) {
    k.mat('schrijnwerk');
    k.pane(s(x), y0, y1, w, { colour: frame, glass, cols, rows, transom: y1 - tr, frame: 0.07 });
    if (trim) { k.mat(mat); k.block(s(x) - w / 2 - 0.12, y1, 0, s(x) + w / 2 + 0.12, y1 + 0.2, WALL + 0.06, trim); k.block(s(x) - w / 2 - 0.1, y0 - 0.1, 0, s(x) + w / 2 + 0.1, y0, WALL + 0.08, trim); }
  }
}

// ── Rabbinaatshuis, noordgevel (BAG 0014100010906569, 24,3 m; rijksmonument, badhuis 1890, A. Schram de Jong).
//    Gezien (Mapillary 3427261430709416, 431134014586700, 177807400801583, 311014703731634): crème gestucte hoek met twee
//    rondboogramen en pilasters met spiegels, poort links ervan, boven een groot driedelig venster + blindnis, geveltop met
//    rondvenster; baksteen (donkerbruin) tussen het stucwerk. Geschat: het oostelijke deel (verborgen achter huizen). ──
const g30n = gevel('0014100010906569', [-62.2, 483.5], [-85.7, 489.8]);
{
  k.node('n30-noord');
  const W = g30n.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '6a3a26', cream: 'd5cba2', creamD: 'b9ae86', frame: '1d2b25', glass: '2c353a', white: 'e4dfcc' };
  const CB = 9.7, G0 = 0.5, G1 = 3.4, RISE = 0.85; // ramen op de begane grond: sill 0,9, aanzet 3,4 + boog 0,85 = 4,25 m (foto)
  const X = { poort: W - 8.2, w1: W - 5.8, w2: W - 3.1, corner: W - 0.5 };
  const F = [5.6, 8.3];
  const WX = [2.0, 5.4, 8.8, 12.2]; // oostelijke traveeën (geschat)
  k.mat('baksteen').slab(rect(L, 4.65, R, CB), 0, WALL, C.brick, { holes: [
    ...WX.map((x) => rect(s(x) - 0.6, F[0], s(x) + 0.6, F[1])),
    rect(s(W - 9.2), F[0], s(W - 4.4), F[1]),
  ] });
  k.mat('pleister').slab(rect(L, 0.5, R, 4.7), 0, WALL, C.cream, { holes: [
    ...WX.map((x) => rect(s(x) - 0.6, G0 + 0.4, s(x) + 0.6, G1 + 0.4)),
    archHole(s(X.poort), 0.5, G1, 1.7, 0.85),
    archHole(s(X.w1), G0 + 0.4, G1, 1.7, RISE), archHole(s(X.w2), G0 + 0.4, G1, 1.7, RISE),
  ] });
  ramen(s, WX, [G0 + 0.4, G1 + 0.4], 1.2, { frame: C.frame, glass: C.glass, trim: C.cream, cols: 2, tr: 0.6 });
  ramen(s, WX, F, 1.2, { frame: C.frame, glass: C.glass, trim: C.cream, cols: 2, tr: 0.6 });
  k.mat('schrijnwerk');
  for (const x of [X.w1, X.w2]) k.pane(s(x), G0 + 0.4, G1, 1.7, { colour: C.frame, glass: C.glass, frame: 0.08, cols: 2, arched: RISE, transom: G1 - 0.9 });
  k.pane(s(X.poort), 0.5, G1, 1.7, { colour: C.frame, glass: '151a1c', frame: 0.1, arched: 0.85, panel: 2.6, panelColour: '1b2420' });
  k.pane(s(W - 6.8), F[0], F[1], 4.8, { colour: C.frame, glass: C.glass, frame: 0.1, cols: 3, rows: 1, transom: F[1] - 0.8 });
  // crème stucwerk: pilasters met spiegels, kroonlijst, borstwering, plint, blindnis met fronton
  k.mat('pleister');
  const pil = (x0, x1) => k.block(s(x0), 0.5, 0, s(x1), CB, WALL + 0.07, C.cream);
  pil(X.corner - 0.55, W); pil(X.w2 + 1.1, X.w2 + 1.35 + 0.4); pil(X.w1 - 1.15, X.w1 - 0.9); pil(X.poort - 1.25, X.poort - 0.95); pil(X.poort + 1.05, X.poort + 1.35);
  for (const x of [X.corner + 0.05]) { k.block(s(x) - 0.2, 1.4, WALL + 0.06, s(x) + 0.2, 2.6, WALL + 0.1, C.creamD); }
  k.block(s(W - 9.4), F[1], 0, s(W - 4.2), F[1] + 0.25, WALL + 0.1, C.cream);        // lijst boven het driedelige venster
  k.block(s(W - 9.4), F[0] - 0.2, 0, s(W - 4.2), F[0], WALL + 0.1, C.cream);          // borstwering
  k.block(s(W - 2.9), F[0] + 0.3, 0, s(W - 0.9), F[1] - 0.6, WALL + 0.05, C.cream);   // blindnis (stucspiegel)
  k.block(s(W - 4.4), 4.45, 0, s(W - 0.5), 4.7, WALL + 0.1, C.cream);                // kordon boven de begane grond
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.06, '8d8a82');
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.22], [0.5, 0.34]]), C.cream);
  // geveltop boven de hoekpartij (rechthoekige muurdam met driehoekige invullingen en rondvenster)
  const gx0 = W - 10.6, gx1 = W - 0.2, mid = (gx0 + gx1) / 2, TOP = 13.2;
  k.mat('pleister').slab([[s(gx0), CB + 0.34], [s(gx1), CB + 0.34], [s(gx1), TOP - 1.4], [s(mid), TOP], [s(gx0), TOP - 1.4]], 0, WALL, C.cream, { holes: [Array.from({ length: 16 }, (_, i) => [s(mid) + 0.65 * Math.cos((i / 16) * 2 * Math.PI), CB + 1.2 + 0.65 * Math.sin((i / 16) * 2 * Math.PI)])] });
  k.mat('schrijnwerk').block(s(mid) - 0.6, CB + 0.55, WALL - 0.04, s(mid) + 0.6, CB + 1.85, WALL + 0.02, C.glass);
  k.mat('pleister').ledgeAlong(s(gx0), TOP - 1.4, s(mid), TOP, prof([[0.1, 0.08], [0.22, 0.18]]), C.white);
  k.ledgeAlong(s(mid), TOP, s(gx1), TOP - 1.4, prof([[0.1, 0.08], [0.22, 0.18]]), C.white);
  dak(L, R, CB + 0.4, 13.0, '4a4543');
}

// ── Rabbinaatshuis, westgevel aan de Nieuwstad (13 m): donkerbruine baksteen met crème pilasters en lijstwerk, drie
//    kruisvensters op de begane grond, drie ramen boven. Mapillary 3427261430709416, 942165229955155 (rechts in beeld). ──
const g30w = gevel('0014100010906569', [-85.7, 489.8], [-82.6, 502.4]);
{
  k.node('n30-west');
  const W = g30w.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '66371f', cream: 'd5cba2', frame: '1d2b25', glass: '2c353a' };
  const CB = 8.8, G = [0.9, 3.3], F = [5.0, 7.7], AX = [2.3, W / 2, W - 2.3];
  k.mat('baksteen').slab(rect(L, 0.5, R, CB), 0, WALL, C.brick, { holes: [...holes(AX.map(s), G, 1.3), ...holes(AX.map(s), F, 1.2)] });
  ramen(s, AX, G, 1.3, { frame: C.cream, glass: C.glass, trim: C.cream, cols: 2, rows: 2, tr: 0.7 });
  ramen(s, AX, F, 1.2, { frame: C.cream, glass: C.glass, trim: C.cream, cols: 2, tr: 0.6 });
  k.mat('pleister');
  for (const x of [0.2, (AX[0] + AX[1]) / 2, (AX[1] + AX[2]) / 2, W - 0.2]) k.block(s(x) - 0.22, 0.5, 0, s(x) + 0.22, CB, WALL + 0.07, C.cream);
  k.block(L, 3.6, 0, R, 3.85, WALL + 0.08, C.cream);
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.06, '8d8a82');
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.22], [0.5, 0.34]]), C.cream);
  dak(L, R, CB + 0.34, 11.6, '4a4543');
}

// ── Nieuwstad 51 + 53 (BAG 0014100010925012, 10,9 m): links het grijze huis met bolkroonlijst, drie witte ramen
//    en zwarte houten pui met drie glasvlakken en middendeur (Mapillary 321717529309856, 312119386989579); rechts het
//    lagere roze pand met roze kozijn en rode deur. Geschat: hoogtes en de roze dakrand. ──
const g51 = gevel('0014100010925012', [-169.9, 505.9], [-159, 506.4]);
{
  k.node('n51-voor');
  const W = g51.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const W1 = W; // het grijze huis beslaat de hele BAG-gevel; het roze pand rechts ernaast valt buiten dit BAG-pand
  const C = { grey: 'b0b1ac', white: 'ebe8de', pui: '15201c', glass: '2c353a', pink: 'd9b8bb', pinkF: 'c9868f', red: '9c1f2c', plint: '2f3a37' };
  const CB = 7.6, PUI = 3.4;
  k.mat('pleister').slab(rect(L, PUI, s(W1), CB), 0, WALL, C.grey, { holes: holes([s(1.9), s(W1 / 2), s(W1 - 1.9)], [4.4, 6.8], 1.45) });
  for (const x of [1.9, W1 / 2, W1 - 1.9]) { k.mat('schrijnwerk').pane(s(x), 4.4, 6.8, 1.45, { colour: C.white, glass: '363f44', frame: 0.07, cols: 2, transom: 6.1 }); k.mat('pleister').block(s(x) - 0.7, 5.8, 0, s(x) + 0.7, 5.98, WALL + 0.07, C.white); k.block(s(x) - 0.8, 4.3, 0, s(x) + 0.8, 4.4, WALL + 0.07, C.white); }
  k.mat('pleister').ledge(L - 0.04, s(W1) + 0.04, CB, prof([[0.12, 0.1], [0.3, 0.2], [0.42, 0.36]]), C.white);
  // zwarte pui
  k.mat('schrijnwerk');
  k.block(L, 0, 0, s(W1), 0.7, WALL + 0.1, C.plint);
  k.block(L, 0.7, 0, s(W1), PUI, WALL, C.pui);
  k.block(L, PUI - 0.35, 0, s(W1), PUI, WALL + 0.12, C.pui);
  for (const x of [0, 2.6, 5.2, 8.0, W1 - 0.14]) k.block(s(x), 0.7, 0, s(x) + 0.14, PUI, WALL + 0.12, C.pui);
  for (const [a, b] of [[0.14, 2.6], [8.14, W1 - 0.14]]) k.pane(s((a + b) / 2), 0.9, 3.0, b - a - 0.1, { z: WALL, colour: C.pui, glass: '404a4d', frame: 0.06, cols: 1, transom: 2.5 });
  k.pane(s(3.9), 0.7, 3.0, 2.4, { z: WALL, colour: C.pui, glass: '202a28', frame: 0.08, panel: 2.0, panelColour: C.pui, transom: 2.15 });
  dak(L, R, CB + 0.42, 10.4, '8a4a38');
}

save('nieuwstad-1', k, [
  { knoop: 'n30-noord', bag: '0014100010906569', gevel: g30n },
  { knoop: 'n30-west', bag: '0014100010906569', gevel: g30w },
  { knoop: 'n51-voor', bag: '0014100010925012', gevel: g51 },
], { bron: 'docs/panden/nieuwstad-1.md', append: true });
for (const [n, g] of Object.entries({ g30n, g30w, g51 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
