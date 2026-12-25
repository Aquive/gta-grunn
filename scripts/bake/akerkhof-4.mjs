// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkhof, plak 4, docs/panden/akerkhof-4.md. Zuidwand (kijkt naar het noorden), van west naar oost: 30, 28, 26, 24 en, om de hoek
// aan de Schoolholm, 20 (Hof van Holland) en 18.
// Bakken: node scripts/bake/akerkhof-4.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: 30 uit de frontale Commons-foto "Groningen Akerkhof 30.JPG" (CWKramer, 2010) op de BAG-breedte (14,0 m) geschaald; 28 voor een
// derde zichtbaar op dezelfde foto; 26, 24, 20 en 18 alleen grazend (Mapillary-dashcam 2021) gezien en **geschat**.
// Kleuren: gemeten met scripts/fotokleur.mjs (geen factor), zie docs/panden/akerkhof-4.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';
import { fixBlocks, maatFoto, roofBack, hek } from './gevelFoto.mjs';
import { WALL, rect, prof, meters, helpers, raamGat, raamDelen } from './akerkhofKit.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const { muur, band, rij } = helpers(k);
const bouwRamen = (M, W) => { for (const w of W) raamDelen(k, M, w); };

// ── Akerkhof 30 (BAG 0014100010927735, 14,0 m; RCE 485423 "Akerkhof 30 A", koetshuis 1897, G. Nijhuis, Stadswerkplaats): drie
//    brede traveeën en een smalle ingangstravee in gele/oranje verblendsteen met witte speklagen en rode boogtrommels, onder een
//    schilddak met kajuiten; de smalle travee heeft een trapgevel, een ijzeren balkon en de voordeur, beneden staan drie grote
//    segmentboogopeningen met zwart-groene koetsdeuren. Gezien: Commons "Groningen Akerkhof 30.JPG" (CWKramer, 2010, frontaal,
//    61 px/m); Mapillary 169579955140723 / 2921949874736593 (2021-06-22) voor het Stadswerkplaats-bord. ──
const g30 = gevel('0014100010927735', [-302.1, 370.1], [-315.3, 374.8]);
{
  k.node('ak30-voor');
  // px in de foto (op 1300 breed), grond y = 778
  const M = maatFoto(g30, { l: 205, r: 1060, gy: 778 });
  const X = M.X, Y = M.Y;
  const C = { brick: '8e6f64', arch: '8f6b60', band: 'efece4', frame: '1d2622', door: '1f2a24', roof: '5d6650', glass: '3a4448', ijzer: '1c1d1f' };
  const EAVE = Y(258);
  // contour: muur tot de gootlijn, drie kajuiten (spitse topgevels) en de getrapte topgevel van de ingangstravee
  const up = (px, py) => [X(px), Y(py)];
  const top = [up(205, 258), up(362, 258), up(362, 170), up(372, 150), up(400, 95), up(428, 150), up(440, 170), up(440, 258),
    up(497, 258), up(497, 128), up(520, 128), up(520, 75), up(548, 75), up(548, 12), up(582, 12), up(582, 75), up(608, 75), up(608, 128), up(628, 128), up(628, 258),
    up(680, 258), up(680, 170), up(690, 150), up(712, 115), up(735, 150), up(745, 170), up(745, 258),
    up(872, 258), up(872, 200), up(895, 160), up(925, 120), up(950, 165), up(968, 205), up(968, 258), up(1060, 258)];
  const outline = [[X(205), 0], [X(1060), 0], ...top.slice().reverse()];
  const W = [];
  const venster = (x0, x1, y0, y1, o = {}) => W.push({ x0, x1, yTop: y0, yBot: y1, kozijn: C.frame, glas: C.glass, frame: 0.07, sill: C.band, strek: { col: C.arch, h: 0.32 }, ...o });
  // bovenverdieping: leaded bovenlicht (transom) boven de grote ruit
  for (const [a, b] of [[233, 320], [362, 448], [650, 708], [730, 790], [867, 925], [945, 1000]]) venster(a, b, 345, 503, { cols: 2, rows: 1, transom: 405, tcols: 3, trows: 2 });
  venster(530, 590, 350, 458, { cols: 1, rows: 1, transom: 400, tcols: 2, trows: 1 });
  // kajuitvensters (rondboog) en het venster in de trapgevel
  venster(383, 420, 165, 250, { boog: 0.32, strek: null, sill: null, kozijn: C.band, cols: 1, rows: 2 });
  venster(702, 740, 175, 258, { boog: 0.32, strek: null, sill: null, kozijn: C.band, cols: 1, rows: 2 });
  venster(908, 945, 190, 258, { boog: 0.32, strek: null, sill: null, kozijn: C.band, cols: 1, rows: 2 });
  venster(542, 585, 165, 250, { strek: null, sill: C.band, kozijn: C.band, cols: 2, rows: 2 });
  // begane grond: drie segmentboogopeningen met koetsdeuren en de voordeur
  for (const [a, b] of [[235, 445], [640, 805], [865, 1020]]) W.push({ x0: a, x1: b, yTop: 562, yBot: 777, boog: 0.5, cols: 2, rows: 1, panel: 690, panelKleur: C.door, transom: 640, tcols: 4, trows: 1, kozijn: C.door, glas: '1c2224', frame: 0.09, depth: 0.1, sill: null });
  W.push({ x0: 527, x1: 590, yTop: 595, yBot: 765, cols: 1, rows: 1, panel: 700, panelKleur: '2b1d17', transom: 640, tcols: 2, trows: 1, kozijn: '2b1d17', glas: '1c2224', frame: 0.07, sill: null });
  muur('baksteen', C.brick, outline, W.map((w) => raamGat(M, w)));
  bouwRamen(M, W);
  // boogtrommels en witte boogbanden boven de openingen
  for (const [a, b] of [[235, 445], [640, 805], [865, 1020]]) {
    const xc = (X(a) + X(b)) / 2, span = X(b) - X(a);
    k.mat('baksteen').arch(xc, Y(590), span + 0.3, 0.5, 0.28, WALL, WALL + 0.04, C.arch);
    k.mat('pleister').arch(xc, Y(590) + 0.28, span + 0.45, 0.5, 0.14, WALL, WALL + 0.05, C.band);
  }
  k.mat('baksteen').arch((X(527) + X(590)) / 2, Y(595), 1.3, 0.25, 0.25, WALL, WALL + 0.04, C.arch);
  // speklagen: witte banden over de penanten, in het ritme van ~0,46 m
  const spek = (xa, xb, yTop, yBot) => { for (let py = yBot - 16; py > yTop + 10; py -= 28) band('pleister', X(xa), X(xb), Y(py), Y(py) + 0.14, C.band, 0.03); };
  for (const [a, b] of [[205, 233], [320, 362], [448, 495], [628, 650], [708, 730], [790, 867], [925, 945], [1000, 1060]]) spek(a, b, 345, 503);
  for (const [a, b] of [[205, 235], [445, 497], [628, 640], [1020, 1060], [805, 865]]) spek(a, b, 600, 777);
  for (const [a, b] of [[205, 362], [440, 497], [628, 680], [745, 872], [968, 1060]]) spek(a, b, 262, 340);
  band('pleister', X(205), X(1060), Y(524), Y(508), C.band, 0.06); // lijst onder de vensters
  // ijzeren balkon voor de smalle travee
  k.mat('ijzer').block(X(500), Y(533), WALL, X(625), Y(527), WALL + 0.5, C.ijzer, { skip: ['back'] });
  hek(k, X(500), X(625), Y(533), Y(462), WALL + 0.5, C.ijzer, { gap: 0.14 });
  k.mat('natuursteen').block(X(497), Y(612), WALL, X(628), Y(595), WALL + 0.3, '8d8a82', { skip: ['back'] }); // bordes onder de deur
  // Stadswerkplaats (uithangbord op krullend ijzer, geel met zwarte letters)
  merkUithang(k, 'Stadswerkplaats', { x: X(850), y: Y(612), z: WALL + 0.02, w: 0.7, h: 0.32, d: 0.04, uit: 0.04, tekst: 'STADSWERKPLAATS', fg: '1a1a1a', bg: 'f1c232', font: 'archivo', frac: 0.5 });
  // gootlijst (donkere lijst op de witte kroon)
  k.mat('pleister').ledge(X(205) - 0.05, X(1060) + 0.05, EAVE, prof([[0.1, 0.1], [0.22, 0.16], [0.36, 0.28]]), C.band, { ends: true });
  roofBack(k, X(205) + 0.1, X(1060) - 0.1, EAVE + 0.4, 12.0, 7, C.roof, { uit: 0.3 });
}

// ── Akerkhof 28 (BAG 0014100010906622, 5,4 m; gemeentelijk monument 1911 "overgangsarchitectuur"): donkerrode baksteen met een
//    wit/zwart erker op de eerste verdieping, een leaded venster ernaast, zwarte lijst met witte panelen onder de kajuit en een
//    witte dakkapel. Gezien: rechterderde (3,3 m) van de Commons-foto "Groningen Akerkhof 30.JPG" (linkerrand, 112,8 px/m op 2400 breed).
//    Geschat: de linkerhelft en de begane grond onder de lijst. ──
const g28 = gevel('0014100010906622', [-296.8, 368.4], [-301.9, 370.2]);
{
  k.node('ak28-voor');
  const M = maatFoto(g28, { l: -231, r: 378, gy: 1440 });
  const X = M.X, Y = M.Y, L = M.L, R = M.R;
  const C = { brick: '684b4d', white: 'efece4', frame: '1c1f22', glass: '3a4448', roof: '4a4f52' };
  const W = [];
  const EAVE = Y(430), TOP = Y(315);
  // eerste verdieping: leaded venster rechts, de erker links is een gat met ruit op een uitbouw
  W.push({ x0: 205, x1: 340, yTop: 510, yBot: 790, cols: 2, rows: 1, transom: 590, tcols: 3, trows: 2, kozijn: C.frame, glas: C.glass, frame: 0.08, sill: C.white, omlijst: { col: C.white, b: 0.09 }, strek: { col: '7a5b5c', h: 0.28 } });
  W.push({ x0: -100, x1: 170, yTop: 495, yBot: 790, cols: 3, rows: 1, transom: 590, tcols: 3, trows: 2, kozijn: C.white, glas: C.glass, frame: 0.07, depth: 0.08, z: 0.45, sill: null });
  // begane grond: drie hoge vensters met leaded bovenlicht
  for (const [a, b] of [[-190, -110], [0, 80], [90, 230], [245, 320]]) W.push({ x0: a, x1: b, yTop: 945, yBot: 1340, cols: 1, rows: 1, transom: 1010, tcols: 2, trows: 1, kozijn: C.frame, glas: C.glass, frame: 0.07, sill: null });
  muur('baksteen', C.brick, rect(L, 0, R, EAVE), W.map((w) => raamGat(M, w)));
  bouwRamen(M, W.filter((w) => w.z === undefined));
  raamDelen(k, M, { ...W[1], z: 0.45 });
  // erker: bodem en dak, zijwanden in wit
  const bx0 = X(-100) - 0.04, bx1 = X(170) + 0.04;
  k.mat('pleister').block(bx0, Y(800), WALL, bx1, Y(790), WALL + 0.55, C.white, { skip: ['back'] });
  k.mat('schrijnwerk').block(bx0, Y(495), WALL, bx1, Y(480), WALL + 0.55, C.frame, { skip: ['back'] });
  k.mat('pleister').block(bx0, Y(790), WALL, bx0 + 0.06, Y(495), WALL + 0.5, C.white, { skip: ['back'] });
  k.mat('pleister').block(bx1 - 0.06, Y(790), WALL, bx1, Y(495), WALL + 0.5, C.white, { skip: ['back'] });
  // witte lijst onder de ramen en boven het begane grondvenster
  band('pleister', L, R, Y(935), Y(912), C.white, 0.06);
  band('pleister', X(160), R, Y(815), Y(800), C.white, 0.05);
  // zwarte lijst met witte panelen onder de kajuit
  muur('schrijnwerk', C.frame, rect(L, EAVE, R, TOP), []);
  for (const [a, b] of [[-200, -60], [30, 200], [230, 360]]) band('pleister', X(a), X(b), Y(385), Y(345), C.white, 0.05);
  k.mat('schrijnwerk').ledge(L - 0.08, R + 0.04, TOP, prof([[0.1, 0.1], [0.22, 0.2], [0.34, 0.32]]), C.frame, { ends: true });
  // witte dakkapel
  k.mat('pleister').block(X(-60), TOP + 0.34, WALL, X(215), Y(110), WALL + 0.16, C.white, { skip: ['back', 'bottom'] });
  k.mat('schrijnwerk').pane((X(-60) + X(215)) / 2, Y(300), Y(150), 1.7, { z: WALL + 0.04, colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.06, depth: 0.06, lean: true });
  roofBack(k, L + 0.1, R - 0.1, TOP + 0.4, 12.0, 7, C.roof, { uit: 0.3 });
}

// ── Akerkhof 26 (BAG 0014100010916247, 6,1 m, 1813) en 24 (BAG 0014100010920607, 8,0 m, 1880): lichte, gepleisterde gevels van drie
//    lagen met een donker blauwgrijs winkelfront. Alleen grazend gezien op de Mapillary-dashcam van 2021-06-22 (169579955140723,
//    2921949874736593, links van 28): indeling, aantal vensters en maten **geschat**. ──
function pleisterPand(id, a, b, naam, o) {
  const g = gevel(id, a, b);
  k.node(naam);
  const M = meters(g), L = M.L, R = M.R, w = R - L;
  const C = { wall: o.wall, white: 'efece4', glass: '3a4248', pui: '2a3138', frame: o.frame ?? 'f2eee4' };
  const GND = 4.3, EAVE = o.eave;
  const n = o.travee, xs = Array.from({ length: n }, (_, i) => L + (w * (i + 0.5)) / n);
  const Wn = [];
  for (const [y0, y1] of o.rijen) Wn.push(...rij(M, xs, y0, y1, o.breed, { cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, sill: C.white, omlijst: { col: C.white, b: 0.1 } }));
  muur('pleister', C.wall, rect(L, GND, R, EAVE), Wn.map((q) => raamGat(M, q)));
  bouwRamen(M, Wn);
  muur('schrijnwerk', C.pui, rect(L, 0, R, GND), [rect(L + 0.4, 0.15, R - 0.4 - (o.deur ?? 0), 3.3)]);
  k.mat('schrijnwerk').pane((L + 0.4 + R - 0.4 - (o.deur ?? 0)) / 2, 0.15, 3.3, w - 0.8 - (o.deur ?? 0), { z: WALL - 0.06, colour: '3a4148', glass: '1c2024', cols: n, rows: 1, transom: 2.5, top: { cols: n, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  band('pleister', L, R, GND, GND + 0.18, C.white, 0.05);
  band('pleister', L, R, EAVE, EAVE + 0.4, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.4, prof([[0.1, 0.1], [0.24, 0.14], [0.38, 0.22]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.8, EAVE + 2.6, 7, '5a5f62', { uit: 0.3 });
  return g;
}
const g26 = pleisterPand('0014100010916247', [-291.0, 366.4], [-296.8, 368.4], 'ak26-voor', { wall: '868c8c', eave: 9.5, travee: 2, breed: 1.25, rijen: [[4.9, 7.0], [7.5, 9.0]], deur: 0.9 });
const g24 = pleisterPand('0014100010920607', [-283.4, 363.8], [-291.0, 366.4], 'ak24-voor', { wall: '868c8c', eave: 9.4, travee: 3, breed: 1.25, rijen: [[4.9, 7.0], [7.5, 8.9]], deur: 0 });

// ── Akerkhof 20 (BAG 0014100010909238, 11,5 m; gemeentelijk monument "Hof van Holland", Schoolholm 2, 1600): hoog wit/lichtgrijs
//    gepleisterd pand van drie lagen met hoge zwart omlijste vensters en een zwarte tweedelige voordeur (20A) links, gezien in
//    Mapillary 504824387526136 en 374990183848066 (2021). Hoogte uit de BAG (9,2 m); maten **geschat**. Bord: Huis van Groningen. ──
const g20 = gevel('0014100010909238', [-246.6, 343.4], [-256.4, 349.5]);
{
  k.node('ak20-voor');
  const M = meters(g20), L = M.L, R = M.R, w = R - L;
  const C = { wall: '868c8c', white: 'efece4', glass: '2b3236', frame: '1c1f22' };
  const GND = 3.5, EAVE = 8.4;
  const xs = [-4.2, -1.4, 1.4, 4.2];
  const Wn = [...rij(M, xs, 4.0, 6.1, 1.2, { cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.white, omlijst: { col: C.white, b: 0.1 } }),
    ...rij(M, xs, 6.6, 8.0, 1.2, { cols: 2, rows: 2, kozijn: C.white, glas: C.glass, sill: C.white, omlijst: { col: C.white, b: 0.1 } })];
  muur('pleister', C.wall, rect(L, GND, R, EAVE), Wn.map((q) => raamGat(M, q)));
  bouwRamen(M, Wn);
  // begane grond: zwarte dubbele deur links (20A, witte omlijsting) en twee hoge vensters
  const door = { x0: L + 0.6, x1: L + 2.4, yBot: 0.15, yTop: 3.2, cols: 2, rows: 1, panel: 1.9, panelKleur: C.frame, transom: 2.5, tcols: 2, trows: 1, kozijn: C.frame, glas: '1a1d20', frame: 0.09, sill: null, omlijst: { col: C.white, b: 0.2 } };
  const gw = [door, ...[2.0, 5.4].map((x) => ({ x0: x - 0.8, x1: x + 0.8, yBot: 0.9, yTop: 3.2, cols: 2, rows: 2, kozijn: C.frame, glas: C.glass, frame: 0.08, sill: C.white, omlijst: { col: C.white, b: 0.1 } }))];
  muur('pleister', C.wall, rect(L, 0, R, GND), gw.map((q) => raamGat(M, q)));
  bouwRamen(M, gw);
  band('pleister', L, R, GND, GND + 0.2, C.white, 0.05);
  band('pleister', L, R, EAVE, EAVE + 0.4, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.4, prof([[0.1, 0.1], [0.24, 0.14], [0.38, 0.22]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.8, 10.8, 8, '5a5f62', { uit: 0.3 });
  void w;
}

// ── Akerkhof 18 (BAG 0014100010944531, 11,5 m, 1936; Dumo Tweewielers): laag (BAG 3,9 m) wit pand met een brede etalage, aan het
//    Schoolholm naast 20. Alleen grazend gezien (Mapillary 2021, bakfietsreclame DUMO op het plein); alles **geschat**. ──
const g18 = gevel('0014100010944531', [-235.1, 336.2], [-244.8, 342.4]);
{
  k.node('ak18-voor');
  const M = meters(g18), L = M.L, R = M.R, w = R - L;
  const C = { wall: 'dcdad2', white: 'efece4', glass: '2a3236', pui: '23282c' };
  const EAVE = 3.9;
  muur('pleister', C.wall, rect(L, 0, R, EAVE), [rect(L + 0.7, 0.35, R - 0.7, 3.0)]);
  k.mat('schrijnwerk').pane(0, 0.35, 3.0, w - 1.4, { z: WALL - 0.06, colour: C.pui, glass: '1c2124', cols: 4, rows: 1, transom: 2.3, top: { cols: 4, rows: 1 }, frame: 0.07, depth: 0.08, lean: true });
  merkBord(k, 'DUMO', { x: 0, y: 3.42, z: WALL + 0.03, w: 2.2, h: 0.4, tekst: 'DUMO', bord: true, bg: 'f1ebdd', fg: '1a1a1a', font: 'archivoBlack' });
  band('pleister', L, R, EAVE, EAVE + 0.3, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EAVE + 0.3, prof([[0.1, 0.08], [0.2, 0.12]]), C.white, { ends: true });
  roofBack(k, L + 0.1, R - 0.1, EAVE + 0.6, 5.4, 8, '5a5f62', { uit: 0.3 });
}

save('akerkhof-4', k, [
  { knoop: 'ak30-voor', bag: '0014100010927735', gevel: g30 },
  { knoop: 'ak28-voor', bag: '0014100010906622', gevel: g28 },
  { knoop: 'ak26-voor', bag: '0014100010916247', gevel: g26 },
  { knoop: 'ak24-voor', bag: '0014100010920607', gevel: g24 },
  { knoop: 'ak20-voor', bag: '0014100010909238', gevel: g20 },
  { knoop: 'ak18-voor', bag: '0014100010944531', gevel: g18 },
], { bron: 'docs/panden/akerkhof-4.md', append: true });
