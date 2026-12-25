// Proces naar leuven.site (zie docs/panden.md). Peperstraat, plak 3: oostwand (noord → zuid) 16 (Streetlife), 18, 20 (Pepergasthuis,
// topgevel 1834); westwand (noord → zuid) 19 en 25 (Dorst!?). Bronnen en gezien-vs-geschat: docs/panden/peperstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
// Bakken: node scripts/bake/peperstraat-3.mjs.
import { createKit, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, schijf, ovaal } from './merk.mjs';
import { WALL, rect, prof, roofBack, archHole, spitsHole, lijstgevel } from './peperstraatKit.mjs';

const k = createKit();
await loadMerkFonts();

// ── Peperstraat 16 (BAG 0014100010913565; Streetlife): GESCHAT (geen beeld): lage baksteengevel van twee lagen, zwarte pubpui. ──
const g16 = gevel('0014100010913565', [300.9, 191.1], [304.4, 201.7]);
{
  k.node('pe16-voor');
  const W = g16.breedte, L = -W / 2, s = (v) => L + v;
  const GR = 3.3;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, '1e1e21', { holes: [rect(s(0.8), 0.1, s(2.0), 2.6), rect(s(2.7), 0.9, s(6.0), 2.5), rect(s(6.6), 0.9, s(10.2), 2.5)] });
  k.mat('schrijnwerk');
  k.pane(s(1.4), 0.1, 2.6, 1.2, { z: WALL - 0.05, colour: '15151a', glass: '101214', panel: 1.5, panelColour: '15151a', frame: 0.08 });
  k.pane(s(4.35), 0.9, 2.5, 3.3, { z: WALL - 0.05, colour: '15151a', glass: '1d2326', cols: 3, frame: 0.09 });
  k.pane(s(8.4), 0.9, 2.5, 3.6, { z: WALL - 0.05, colour: '15151a', glass: '1d2326', cols: 3, frame: 0.09 });
  lijstgevel(k, { g: g16, mat: 'baksteen', wall: '6a4034', CORN: 7.5, ground: { y0: GR }, floors: [[4.1, 6.5]], axes: [[0.9, 2.5], [3.4, 5.0], [5.9, 7.5], [8.4, 10.0]], win: { colour: 'e8e4d8', cols: 2, rows: 2 }, bandY: GR, sill: 'bdb6a4', roofTo: 9.4 });
  merkBord(k, 'Streetlife', { x: s(5.2), y: 2.65, z: WALL + 0.02, w: 3.4, h: 0.5, tekst: 'Streetlife', bg: '15151a', fg: 'f2c230', font: 'archivoBlack', frac: 0.6, bordDiepte: 0.08, depth: 0.025 });
}

// ── Peperstraat 18 (BAG 0014100010923267): frontaal gezien (Commons 57000077, 2017-02-12): oranjebruine baksteen, zwarte pui met
//    pilasters en consoles, twee grote bleke etalageramen (3 × 2 ruiten) tussen twee zwarte deuren met bovenlicht, vier
//    boograamnen met glas-in-lood bovenlicht, crème kroonlijst, schilddak. Maten uit de foto (117,7 px/m op de breedte). ──
const g18 = gevel('0014100010923267', [304.4, 201.7], [307.0, 209.5]);
{
  k.node('pe18-voor');
  const W = g18.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '877562', black: '353847', cream: 'e0e3c3', frame: 'e7e3c8', blind: 'cfcdbd', glass: '7d848a', roof: 'a65f43' };
  const PUI = 3.36, CORN = 7.2;
  const UP = [[0.76, 2.0], [2.55, 3.78], [4.29, 5.56], [6.12, 7.35]];
  const holes = [rect(s(0.47), 0.1, s(1.4), 3.3), rect(s(1.78), 0.6, s(3.95), 3.3), rect(s(4.14), 0.6, s(6.33), 3.3), rect(s(6.7), 0.1, s(7.7), 3.3)];
  k.mat('pleister').slab(rect(L, 0, R, PUI), 0, WALL, C.black, { holes });
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.47, 1.4], [6.7, 7.7]]) k.pane(s((a + b) / 2), 0.1, 3.3, b - a, { z: WALL - 0.05, colour: C.black, glass: '2e3846', panel: 2.46, panelColour: C.black, transom: 2.55, top: { cols: 3 }, frame: 0.07 });
  for (const [a, b] of [[1.78, 3.95], [4.14, 6.33]]) k.pane(s((a + b) / 2), 0.6, 3.3, b - a, { z: WALL - 0.05, colour: C.frame, glass: C.blind, cols: 3, rows: 2, transom: 2.45, top: { cols: 3 }, frame: 0.06 });
  k.mat('pleister');
  for (const [a, b] of [[0, 0.47], [1.4, 1.78], [3.95, 4.14], [6.33, 6.7], [7.7, W]]) { // pilasters
    k.block(s(a), 0, WALL, s(b), PUI, WALL + 0.07, C.black, { skip: ['back'] });
    if (b - a > 0.3) k.block(s(a) + 0.03, PUI - 0.35, WALL + 0.07, s(b) - 0.03, PUI, WALL + 0.14, C.black); // console
  }
  k.block(L - 0.03, PUI, WALL, R + 0.03, PUI + 0.55, WALL + 0.12, C.black, { skip: ['back'] }); // fries
  k.block(s(1.78), 0.05, WALL - 0.02, s(6.33), 0.6, WALL + 0.02, C.black);
  k.mat('baksteen').slab(rect(L, PUI + 0.55, R, CORN), 0, WALL, C.brick, { holes: UP.map(([a, b]) => rect(s(a), 4.16, s(b), 6.6)) });
  k.mat('schrijnwerk');
  for (const [a, b] of UP) {
    k.pane(s((a + b) / 2), 4.16, 6.6, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.74, top: { cols: 4 }, frame: 0.06, arched: 0.15 });
    k.mat('natuursteen').block(s(a) - 0.08, 4.06, WALL, s(b) + 0.08, 4.16, WALL + 0.07, C.cream, { skip: ['back'] });
    k.mat('schrijnwerk');
  }
  k.mat('pleister').ledge(L, R, CORN, prof([[0.05, 0.08], [0.2, 0.2], [0.34, 0.5]]), C.cream, { ends: true });
  roofBack(k, L, R, CORN + 0.8, 9.6, 6.0, C.roof, { uit: 0.4 });
}

// ── Peperstraat 19 (BAG 0014100010956008; RCE 18660, kern 1550): GESCHAT (geen beeld): gepleisterde lijstgevel van drie lagen, deur links. ──
const g19 = gevel('0014100010956008', [293.0, 194.7], [290.6, 188.2]);
{
  k.node('pe19-voor');
  const W = g19.breedte, L = -W / 2, s = (v) => L + v;
  const GR = 3.5;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, 'd8cfb8', { holes: [rect(s(0.8), 0.1, s(1.9), 2.7), rect(s(3.3), 0.9, s(6.0), 2.7)] });
  k.mat('schrijnwerk');
  k.pane(s(1.35), 0.1, 2.7, 1.1, { z: WALL - 0.05, colour: 'f2eee2', glass: '1a1c1e', panel: 1.5, panelColour: '3a2a20', transom: 2.3, top: { cols: 2 }, frame: 0.08 });
  k.pane(s(4.65), 0.9, 2.7, 2.7, { z: WALL - 0.05, colour: 'f2eee2', glass: '2a2f33', cols: 3, rows: 2, frame: 0.07 });
  lijstgevel(k, { g: g19, mat: 'pleister', wall: 'd8cfb8', CORN: 12.1, ground: { y0: GR }, floors: [[4.2, 6.9], [7.8, 10.5]], axes: [[0.8, 2.6], [4.3, 6.1]], win: { colour: 'f2eee2', cols: 2, rows: 3 }, bandY: GR, sill: 'e6e0cf', corn: 'eee8d8' });
}

// ── Peperstraat 25 (BAG 0014100010941772; Dorst!?): schuin/deels gezien (rechterdeel op Commons 57000120, 2017): blauwpaars
//    geschilderde baksteen onder een trapgevel, onderpui van ruwe steen-look met rondboogdeur en lantaarns, kleine ramen met
//    gemetselde boogjes. Links en gevelbreedte geschat. ──
const g25 = gevel('0014100010941772', [299.9, 214.4], [298.2, 209.4]);
{
  k.node('pe25-voor');
  const W = g25.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { paint: '72759c', stone: '6f6a63', frame: 'f1eee6', glass: '2a2f33' };
  const GR = 3.0, CORN = 6.0, TOP = 9.15;
  const oculus = Array.from({ length: 16 }, (_, i) => [0 + 0.32 * Math.cos((i / 16) * 2 * Math.PI), 7.7 + 0.32 * Math.sin((i / 16) * 2 * Math.PI)]);
  k.mat('pleister').slab(rect(L, 0, R, GR), 0, WALL, C.stone, { holes: [archHole(s(3.9), 0.1, s(4.9), 2.5, 0.45), rect(s(0.6), 0.9, s(3.0), 2.0)] });
  k.mat('baksteen').slab(rect(L, GR, R, CORN), 0, WALL, C.paint, { holes: [archHole(s(0.9), 3.7, s(1.9), 5.2, 0.2), archHole(s(3.4), 3.7, s(4.4), 5.2, 0.2)] });
  k.slab(gableOutline('trap', { x0: L, x1: R, y0: CORN, top: TOP, neck: 0.9, steps: 3 }), 0, WALL, C.paint, { holes: [oculus.map(([x, y]) => [x, y])] });
  k.mat('schrijnwerk');
  k.pane(s(4.4), 0.1, 2.5, 1.0, { z: WALL - 0.05, colour: '1d1d20', glass: '151517', panel: 2.5, panelColour: '1d1d20', frame: 0.08, arched: 0.45 });
  k.pane(s(1.8), 0.9, 2.0, 2.4, { z: WALL - 0.05, colour: '1d1d20', glass: C.glass, cols: 3, frame: 0.08 });
  for (const x of [1.4, 3.9]) k.pane(s(x), 3.7, 5.2, 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: 4.7, top: { cols: 2 }, frame: 0.06, arched: 0.2 });
  k.mat('ijzer');
  for (const v of [3.55, 5.0]) k.block(s(v) - 0.1, 2.55, WALL, s(v) + 0.1, 3.0, WALL + 0.2, '2a2118'); // lantaarns
  merkBord(k, 'Dorst!?', { x: s(1.8), y: 2.15, z: WALL + 0.02, w: 2.6, h: 0.5, tekst: 'Dorst!?', bg: '24201c', fg: 'f2e6c8', font: 'archivoBlack', frac: 0.6, bordDiepte: 0.08, depth: 0.025 });
  roofBack(k, L, R, TOP + 0.2, 11.0, 6.0, '3d4044', { uit: 0.2 });
}

// ── Peperstraat 20 (BAG 0014100010956007; Pepergasthuis, voorgevel 1834): frontaal gezien (Commons 105602335, 2015-10-23): rode
//    baksteen topgevel met drie spitsboogvensters in gemetselde spitsbogen, rondboogdeur (zwarte dubbele deur, jaartal 1834),
//    gedenksteen, twee ronde blinde vensters, wijzerplaat en een leien torentje. Kleuren: bewolkte foto (geschat). ──
const g20 = gevel('0014100010956007', [307.0, 209.5], [309.9, 217.7]);
{
  k.node('pe20-voor');
  const W = g20.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '90736d', hood: 'a8705f', cream: 'e4dcc0', stone: 'cfc9bc', black: '1a1a1d' };
  const EAVE = 7.5, RIDGE = 12.0, XC = W / 2;
  const WIN = [[0.5, 2.7, 2.55, 6.0, 0.78], [3.45, 5.25, 3.85, 5.85, 0.9], [6.0, 8.2, 2.55, 6.0, 0.78]]; // x0 x1 sill spring rise
  const circle = (cx, cy, r, n = 16) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
  const holes = [...WIN.map(([a, b, y0, y1, r]) => spitsHole(s(a), y0, s(b), y1, r)), archHole(s(3.5), 0.1, s(5.5), 2.6, 0.7)];
  k.mat('baksteen').slab([[L, 0], [R, 0], [R, EAVE], [0, RIDGE], [L, EAVE]], 0, WALL, C.brick, { holes });
  // lichte gemetselde spitsbogen en rondboog rond de gaten
  for (const [a, b, , y1, r] of WIN) { // gemetselde spitsboog als U-band rond de boog
    const yb = y1 - 0.6, o = spitsHole(s(a) - 0.3, yb, s(b) + 0.3, y1, r + 0.35), i = spitsHole(s(a), yb, s(b), y1, r);
    k.slab([o[1], ...o.slice(2), o[0], i[0], ...i.slice(2).reverse(), i[1]], 0, WALL + 0.03, C.hood, { sides: false });
  }
  k.slab(archHole(s(3.2), 0.1, s(5.8), 2.6, 1.0), 0, WALL + 0.03, C.hood, { holes: [archHole(s(3.5), 0.1, s(5.5), 2.6, 0.7)], sides: false });
  k.mat('schrijnwerk');
  for (const [a, b, y0, y1, r] of WIN) {
    const xm = s((a + b) / 2), x0 = s(a), x1 = s(b);
    const outer = spitsHole(x0, y0, x1, y1, r), inner = spitsHole(x0 + 0.09, y0 + 0.09, x1 - 0.09, y1, r - 0.06);
    k.slab(outer, WALL - 0.09, WALL - 0.01, C.cream, { holes: [inner], sides: false });
    k.block(xm - 0.03, y0 + 0.09, WALL - 0.08, xm + 0.03, y1 + r * 0.55, WALL - 0.03, C.cream);
    for (const f of [0.28, 0.55, 0.8]) k.block(x0 + 0.09, y0 + (y1 - y0) * f - 0.02, WALL - 0.08, x1 - 0.09, y0 + (y1 - y0) * f + 0.02, WALL - 0.03, C.cream);
    k.mat('glas').slab(inner, WALL - 0.11, WALL - 0.1, '2c343a', { sides: false });
    k.mat('schrijnwerk').block(x0 - 0.12, y0 - 0.13, WALL, x1 + 0.12, y0, WALL + 0.09, C.stone, { skip: ['back'] });
  }
  k.pane(s(4.5), 0.1, 2.6, 2.0, { z: WALL - 0.06, colour: C.black, glass: '151517', panel: 2.6, panelColour: C.black, frame: 0.1, arched: 0.7 });
  k.mat('pleister').block(s(4.5) - 0.3, 3.45, WALL, s(4.5) + 0.3, 3.7, WALL + 0.04, C.stone); // jaartal 1834
  k.mat('pleister');
  for (const [cx, cy, r] of [[2.84, 7.7, 0.55], [W - 2.84, 7.7, 0.55], [XC, 11.0, 0.48]]) { schijf(k, s(cx), cy, WALL, r + 0.13, C.hood, 0.03); schijf(k, s(cx), cy, WALL, r, 'cfc8b8', 0.05); }
  k.block(s(XC) - 0.55, 9.4, WALL, s(XC) + 0.55, 10.4, WALL + 0.05, C.stone); // klokkenstoel
  schijf(k, s(XC), 9.9, WALL + 0.05, 0.46, '2b3a5c', 0.03); schijf(k, s(XC), 9.9, WALL + 0.07, 0.4, 'e8e4d8', 0.02);
  ovaal(k, s(XC), 8.0, WALL, 0.62, 0.27, '2a2a2c', 0.04); ovaal(k, s(XC), 8.0, WALL + 0.04, 0.55, 0.22, 'd8d2c2', 0.02); // gedenksteen 1834
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, 0.0, prof([[0.04, 0.04]]), C.stone, { ends: true });
  // leien torentje op de nok
  k.mat('dak').add([[s(XC) - 0.45, RIDGE - 0.35, 0.3], [s(XC) + 0.45, RIDGE - 0.35, 0.3], [s(XC) + 0.45, RIDGE - 0.35, -0.6], [s(XC) - 0.45, RIDGE - 0.35, -0.6], [s(XC), RIDGE + 1.9, -0.15]],
    [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], '3d4044');
}

const delen = [
  { knoop: 'pe16-voor', bag: '0014100010913565', gevel: g16 }, { knoop: 'pe18-voor', bag: '0014100010923267', gevel: g18 },
  { knoop: 'pe19-voor', bag: '0014100010956008', gevel: g19 }, { knoop: 'pe25-voor', bag: '0014100010941772', gevel: g25 },
  { knoop: 'pe20-voor', bag: '0014100010956007', gevel: g20 },
];
save('peperstraat-3', k, delen, { bron: 'docs/panden/peperstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'normaal', d.gevel.normaal.map((v) => v.toFixed(3)).join(','));
