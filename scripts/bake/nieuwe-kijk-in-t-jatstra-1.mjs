// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Nieuwe Kijk in 't Jatstraat, plak 1: nrs. 50, 48, 44, 42 (westzijde) en Borgmanschool 33, nr. 31 (oostzijde).
// Bronnen: vier Mapillary-opnamen (2018-09-04, GoPro, zeer schuin) zie docs/panden/nieuwe-kijk-in-t-jatstra-1.md.
// Assen per gevel: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = straat), z naar de straat. Maten geschat (± 0,3 m).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

// westzijde (straat ligt oostelijk): linkerhoek = zuid; oostzijde: linkerhoek = noord
const g50 = gevel('0014100010949483', [-471, -327.7], [-474.6, -334.7]);
const g48 = gevel('0014100010956561', [-468.7, -323.4], [-471, -327.7]);
const g44 = gevel('0014100010949484', [-464.3, -314.4], [-466.5, -318.6]);
const g42 = gevel('0014100010935198', [-461.6, -309.3], [-464.3, -314.4]);
const g33 = gevel('0014100010935166', [-468.7, -347.2], [-453.8, -318.2]);
const g31 = gevel('0014100010907094', [-453.8, -318.1], [-451.3, -313.2]);

const C = {
  tan: '6a5f4c', tanHi: '786c57', plint: '2e3238', dark: '46484f', darkBr: '3a3b42', cream: 'cfc6ad', white: 'dcdad2',
  navy: '23262e', glass: '2a3034', glassBlue: '39464f', red: '5e3228', redDk: '45241f', orange: '8a4a1c', plaster: 'd9d4c4',
  slate: '4c4f55', tile: '5a4a44', yel: 'c9a21c', curtain: 'c8c4b8', green: '2f3a33',
};

/** hip-/schilddak: voorvlak vanaf de goot (y0, z = zb) naar de nok (y1, z = zt), dak ≥ 2 m diep zodat de BAG-schil de helling volgt. */
function hip(L, R, y0, y1, zb, zt, top, col, back = 4) {
  k.mat('dak');
  k.add([[L - 0.05, y0, zb], [R + 0.05, y0, zb], [top, y1, zt], [-top, y1, zt], [L, y0, -back], [R, y0, -back]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
}
const win = (x, y0, y1, w, o = {}) => k.pane(x, y0, y1, w, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.03, z: WALL - 0.08, ...o });
/** omlijsting van lichte natuur-/stucsteen om een raam */
function sur(x, y0, y1, w, col, d = 0.05, t = 0.1) {
  k.mat('pleister');
  k.block(x - w / 2 - t, y0 - 0.04, 0, x - w / 2, y1 + 0.06, WALL + d, col);
  k.block(x + w / 2, y0 - 0.04, 0, x + w / 2 + t, y1 + 0.06, WALL + d, col);
  k.block(x - w / 2 - t, y1, 0, x + w / 2 + t, y1 + t, WALL + d, col);
  k.block(x - w / 2 - t - 0.03, y0 - 0.07, 0, x + w / 2 + t + 0.03, y0, WALL + d + 0.04, col);
}

// ---- Nr. 50: gestucte/houten winkelpui in olijfbeige, reuzenruit; donker bakstenen verdiepingen (Mapillary 325342649083745, 132406612267119) ----
{
  k.node('n50-voor');
  const W = g50.breedte, L = -W / 2, R = W / 2, H = 11.47, GF = 3.9, COR = 10.1;
  // pui: ruit van 4,6 m breed, deur (donker, twee stijlen) rechts (noordkant)
  const gx0 = L + 1.0, gx1 = R - 1.7;
  k.mat('schrijnwerk').slab(rect(L, 0, R, GF), 0, WALL - 0.02, C.tan, { holes: [rect(gx0, 0.85, gx1, 3.3), rect(R - 1.45, 0.25, R - 0.4, 3.1)] });
  k.mat('natuursteen').block(L, 0, 0, R, 0.85, WALL + 0.03, C.plint); // plint
  k.mat('glas');
  k.block(gx0 + 0.02, 0.9, WALL - 0.1, gx1 - 0.02, 3.25, WALL - 0.09, C.glassBlue);
  k.mat('schrijnwerk');
  k.block(gx0 - 0.08, 0.8, 0, gx0, 3.35, WALL + 0.08, C.tanHi); k.block(gx1, 0.8, 0, gx1 + 0.08, 3.35, WALL + 0.08, C.tanHi);
  k.block(gx0 - 0.08, 3.25, 0, gx1 + 0.08, 3.42, WALL + 0.1, C.tanHi); k.block(gx0 - 0.08, 0.8, 0, gx1 + 0.08, 0.95, WALL + 0.1, C.tanHi);
  k.block(gx0 + 1.5, 2.2, WALL - 0.08, gx0 + 1.56, 3.25, WALL - 0.06, C.tanHi); // middenstijl bovenlicht (kruis)
  k.block(gx0, 2.15, WALL - 0.08, gx1, 2.21, WALL - 0.06, C.tanHi);
  // pilasters met panelen
  for (const [x0, x1] of [[L, gx0 - 0.08], [gx1 + 0.08, gx1 + 0.62], [R - 0.4, R]]) {
    k.block(x0, 0.85, 0, x1, 3.4, WALL + 0.07, C.tan);
    k.block(x0 + 0.06, 1.0, WALL + 0.07, x1 - 0.06, 2.8, WALL + 0.1, C.tanHi);
  }
  k.block(R - 1.45, 0.25, WALL - 0.12, R - 0.4, 3.1, WALL - 0.04, '2a2118'); // donkere deur
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 3.55, prof([[0.06, 0.1], [0.14, 0.2], [0.24, 0.3]]), C.tanHi, { ends: true }); // kroonlijst boven pui
  // verdiepingen: donkere baksteen, hoge witte ramen
  const F = [[4.3, 6.9], [7.4, 9.8]], X = [L + W * 0.3, L + W * 0.72];
  const holes = [];
  for (const [y0, y1] of F) for (const x of X) holes.push(rect(x - 0.5, y0, x + 0.5, y1));
  k.mat('baksteen').slab(rect(L, GF, R, COR), 0, WALL, C.dark, { holes });
  for (const [y0, y1] of F) for (const x of X) { win(x, y0, y1, 1.0, { cols: 2, rows: 4 }); sur(x, y0, y1, 1.0, C.cream, 0.04, 0.07); }
  k.mat('pleister').ledge(L - 0.08, R + 0.08, COR, prof([[0.08, 0.14], [0.18, 0.2], [0.3, 0.26]]), C.cream, { ends: true });
  hip(L, R, COR + 0.6, H, WALL + 0.25, -2.0, 1.4, C.slate);
}

// ---- Nr. 48: donkergrijze baksteen, witte etalagepui met kleine ruitjes erboven (Mapillary 135041678569353) ----
{
  k.node('n48-voor');
  const W = g48.breedte, L = -W / 2, R = W / 2, H = 9.83, GF = 3.5, COR = 8.5;
  const cols = 3, cw = (W - 0.5) / cols, xs = Array.from({ length: cols }, (_, i) => L + 0.25 + cw * (i + 0.5));
  const holes = [];
  for (const x of xs) holes.push(rect(x - cw / 2 + 0.06, 0.55, x + cw / 2 - 0.06, 2.55), rect(x - cw / 2 + 0.06, 2.62, x + cw / 2 - 0.06, 3.4));
  k.mat('pleister').slab(rect(L, 0, R, GF), 0, WALL - 0.02, C.white, { holes });
  for (const x of xs) {
    k.mat('glas').block(x - cw / 2 + 0.06, 0.6, WALL - 0.1, x + cw / 2 - 0.06, 2.5, WALL - 0.09, C.glassBlue);
    win(x, 2.62, 3.4, cw - 0.12, { colour: C.navy, glass: '3b4348', cols: 3, rows: 2, frame: 0.05 });
  }
  k.mat('natuursteen').block(L, 0, 0, R, 0.55, WALL + 0.03, C.plint);
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 3.55, prof([[0.05, 0.08], [0.12, 0.2]]), C.white, { ends: true });
  const F = [[4.2, 6.6], [7.0, 9.3]], X = [L + W * 0.3, L + W * 0.72];
  const hh = [];
  for (const [y0, y1] of F) for (const x of X) hh.push(rect(x - 0.42, y0, x + 0.42, y1));
  k.mat('baksteen').slab(rect(L, GF, R, COR), 0, WALL, C.darkBr, { holes: hh });
  for (const [y0, y1] of F) for (const x of X) { win(x, y0, y1, 0.84, { cols: 2, rows: 4 }); sur(x, y0, y1, 0.84, C.white, 0.04, 0.06); }
  k.mat('pleister').ledge(L - 0.08, R + 0.08, COR, prof([[0.08, 0.14], [0.18, 0.2], [0.3, 0.24]]), C.white, { ends: true });
  hip(L, R, COR + 0.6, H, WALL + 0.25, -2.0, 1.0, C.slate);
}

// ---- Nr. 44: laag, donkerrood-bruin baksteen, grote ruit met gordijn en oranje boogdeur (Mapillary 770333600340875) ----
{
  k.node('n44-voor');
  const W = g44.breedte, L = -W / 2, R = W / 2, H = 4.87, COR = 3.9;
  const wx1 = R - 0.2, wx0 = wx1 - 2.4, dx = L + 0.9;
  const holes = [rect(wx0, 0.85, wx1, 2.5), rect(dx - 0.4, 0, dx + 0.4, 2.2), rect(L + W * 0.5 - 0.4, 2.85, L + W * 0.5 + 0.4, 3.65)];
  k.mat('baksteen').slab(rect(L, 0, R, COR), 0, WALL, C.redDk, { holes });
  k.mat('glas').block(wx0 + 0.05, 0.9, WALL - 0.1, wx1 - 0.05, 2.45, WALL - 0.09, C.curtain);
  k.mat('schrijnwerk').block(wx0 - 0.05, 0.8, WALL - 0.06, wx1 + 0.05, 0.9, WALL + 0.1, C.navy);
  k.block(wx0 - 0.05, 2.45, WALL - 0.06, wx1 + 0.05, 2.55, WALL + 0.05, C.navy);
  k.block(wx0 - 0.05, 0.8, WALL - 0.06, wx0, 2.55, WALL + 0.05, C.navy); k.block(wx1, 0.8, WALL - 0.06, wx1 + 0.05, 2.55, WALL + 0.05, C.navy);
  k.mat('natuursteen').block(wx0 - 0.1, 0.72, 0, wx1 + 0.1, 0.82, WALL + 0.16, C.cream); // lekdorpel/vensterbank
  k.mat('schrijnwerk').block(dx - 0.4, 0, WALL - 0.08, dx + 0.4, 2.2, WALL - 0.02, C.orange);
  k.mat('glas').block(dx - 0.3, 1.5, WALL - 0.09, dx + 0.3, 2.1, WALL - 0.08, '3a4a40');
  k.mat('schrijnwerk');
  k.block(dx - 0.46, 0, WALL - 0.04, dx - 0.4, 2.3, WALL + 0.02, C.cream); k.block(dx + 0.4, 0, WALL - 0.04, dx + 0.46, 2.3, WALL + 0.02, C.cream);
  win(L + W * 0.5, 2.85, 3.65, 0.8, { cols: 2, rows: 2 });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, COR, prof([[0.06, 0.1], [0.14, 0.16]]), C.cream, { ends: true });
  hip(L, R, COR + 0.3, H, WALL + 0.2, -1.4, 0.8, C.slate);
}

// ---- Nr. 42: crème stuc met gebeeldhouwde pilasters, hoge ramen met paneel (Mapillary 770333600340875, 135041678569353) ----
{
  k.node('n42-voor');
  const W = g42.breedte, L = -W / 2, R = W / 2, H = 5.11, COR = 4.1;
  const X = [L + W * 0.3, L + W * 0.72];
  const holes = X.map((x) => rect(x - 0.45, 0.95, x + 0.45, 3.3));
  k.mat('pleister').slab(rect(L, 0, R, COR), 0, WALL, 'd2c394', { holes });
  for (const x of X) { win(x, 0.95, 3.3, 0.9, { cols: 2, rows: 4 }); sur(x, 0.95, 3.3, 0.9, 'e0d6b4', 0.04, 0.09); k.mat('pleister').block(x - 0.5, 0.35, WALL, x + 0.5, 0.85, WALL + 0.04, 'c4b684'); }
  k.mat('pleister').block(L, 0, 0, L + 0.3, COR, WALL + 0.06, 'e0d6b4'); k.block(R - 0.3, 0, 0, R, COR, WALL + 0.06, 'e0d6b4'); // pilasters
  k.ledge(L - 0.05, R + 0.05, COR, prof([[0.08, 0.12], [0.18, 0.2], [0.28, 0.26]]), 'e0d6b4', { ends: true });
  hip(L, R, COR + 0.4, H, WALL + 0.2, -1.4, 1.0, C.slate);
}

// ---- Borgmanschool (33): laag rood baksteen, hoge ramen met crème omlijsting en gele roedes, kroonlijst, pannendak ----
{
  k.node('n33-voor');
  const W = g33.breedte, L = -W / 2, R = W / 2, H = 7.73, COR = 4.6;
  const n = 8, pitch = (W - 3) / n, xs = Array.from({ length: n }, (_, i) => L + 1.5 + pitch * (i + 0.5));
  const holes = xs.map((x) => rect(x - 0.95, 1.0, x + 0.95, 3.9));
  k.mat('baksteen').slab(rect(L, 0, R, COR), 0, WALL, '4e2a22', { holes });
  for (const x of xs) {
    win(x, 1.0, 3.9, 1.9, { colour: C.yel, glass: '2c3236', cols: 2, rows: 3, frame: 0.07, bar: 0.05, z: WALL - 0.1 });
    sur(x, 1.0, 3.9, 1.9, C.cream, 0.05, 0.16);
  }
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.03, '6e655d'); // plint
  k.mat('pleister').ledge(L - 0.05, R + 0.05, COR, prof([[0.08, 0.12], [0.2, 0.18], [0.32, 0.24]]), C.cream, { ends: true });
  hip(L, R, COR + 0.55, H, WALL + 0.3, -3.8, W / 2 - 4.5, C.tile, 8);
}

// ---- Nr. 31: wit gestuct hoekhuis, drie raamtraveeën, schilddak met schoorsteen (Mapillary 135041678569353) ----
{
  k.node('n31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2, H = 9.13, COR = 6.6;
  const X = [L + W * 0.17, L + W * 0.5, L + W * 0.83];
  const holes = [rect(X[0] - 0.4, 0, X[0] + 0.4, 2.25), rect(X[1] - 0.45, 0.8, X[1] + 0.45, 2.8), rect(X[2] - 0.45, 0.8, X[2] + 0.45, 2.8)];
  for (const x of X) holes.push(rect(x - 0.4, 3.9, x + 0.4, 6.0));
  k.mat('pleister').slab(rect(L, 0, R, COR), 0, WALL, 'dbd9d0', { holes });
  k.mat('schrijnwerk').block(X[0] - 0.4, 0, WALL - 0.08, X[0] + 0.4, 2.25, WALL - 0.02, C.green);
  for (const x of [X[1], X[2]]) win(x, 0.8, 2.8, 0.9, { colour: C.white, glass: C.glass, cols: 2, rows: 3 });
  for (const x of X) win(x, 3.9, 6.0, 0.8, { cols: 2, rows: 4 });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, 3.3, prof([[0.04, 0.07], [0.1, 0.14]]), 'ece9e0', { ends: true });
  k.ledge(L - 0.06, R + 0.06, COR, prof([[0.08, 0.12], [0.2, 0.2], [0.3, 0.24]]), 'ece9e0', { ends: true });
  hip(L, R, COR + 0.5, H, WALL + 0.25, -2.2, 0.6, C.slate);
  k.mat('pleister').block(0.5, H - 0.4, -2.6, 1.0, H + 0.9, -2.1, 'e6e3da'); // schoorsteen
}

save('nieuwe-kijk-in-t-jatstra-1', k, [
  { knoop: 'n50-voor', bag: '0014100010949483', gevel: g50 }, { knoop: 'n48-voor', bag: '0014100010956561', gevel: g48 },
  { knoop: 'n44-voor', bag: '0014100010949484', gevel: g44 }, { knoop: 'n42-voor', bag: '0014100010935198', gevel: g42 },
  { knoop: 'n33-voor', bag: '0014100010935166', gevel: g33 }, { knoop: 'n31-voor', bag: '0014100010907094', gevel: g31 },
], { bron: 'docs/panden/nieuwe-kijk-in-t-jatstra-1.md', append: true });
for (const [n, g] of Object.entries({ g50, g48, g44, g42, g33, g31 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
