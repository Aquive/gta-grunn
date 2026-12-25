// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Boteringestraat, plak 4 (noordelijk van plak 3).
// Oostwand (oneven, kijkt naar WZW) van zuid naar noord: 37 (baksteen, SRC Reizen), 39 (witte stuc, 1924), 41 (donkere baksteen
// met halsgevel en winkelpui), 43 (baksteen met boogramen, Hotel Halbert). Westwand (even, kijkt naar ONO): 40 (baksteen met witte
// deuromlijsting), 42 (monument 18634, baksteen met witte kroonlijst).
// Bakken: node scripts/bake/oude-boteringestraat-4.mjs. Zie docs/panden/oude-boteringestraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: 37, 41, 43, 42 uit (bijna) frontale Commons-foto's op de BAG-breedte geschaald (px → m via maatFoto), 39 en 40 aan de
// fotoranden gezien en grotendeels geschat. Kleuren = de kleur overdag op de foto (geen compensatie).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkUithang, letters } from './merk.mjs';
import { WALL, rect, fixBlocks, maatFoto, roofBack, hipRoof, hek, raamGat, raamDelen } from './gevelFoto.mjs';

const k = fixBlocks(createKit());
await loadMerkFonts();
const prof = (layers) => steppedProfile(layers, WALL);
const meters = (g) => ({ W: g.breedte, L: -g.breedte / 2, R: g.breedte / 2, X: (v) => v, Y: (v) => v });
const muur = (mat, col, L, R, top, holes) => k.mat(mat).slab(rect(L, 0, R, top), 0, WALL, col, { holes });
const band = (mat, x0, x1, y0, y1, col, uit = 0.04) => k.mat(mat).block(x0, y0, WALL, x1, y1, WALL + uit, col, { skip: ['back'] });
/** Rooster van tandjes (tandlijst) onder een kroonlijst. */
const tanden = (x0, x1, y0, y1, col, mat = 'pleister') => { for (let x = x0; x < x1 - 0.1; x += 0.3) k.mat(mat).block(x, y0, WALL, x + 0.14, y1, WALL + 0.09, col, { skip: ['back'] }); };

// ── Oude Boteringestraat 37 (BAG 0014100010920489; rijksmonument 18619, SRC Reizen): drie traveeën roodbruine baksteen
//    met witte kozijnen, brede witte kroonlijst, onder de 1e verdieping een witte waterlijst, links witte deuromlijsting
//    met consoles en zwarte dubbele deur, rechts twee ramen met boogstrek en hek. Gezien: Commons 11640478 (2010, bijna
//    frontaal, 94 px/m op de BAG-breedte 6,35 m; hoogte met factor 0,9 op de BAG-hoogte getrokken). ──
const g37 = gevel('0014100010920489', [-162.9, -56.0], [-165.9, -61.6]);
{
  k.node('ob37-voor');
  const M = maatFoto(g37, { l: 92, r: 690, gy: 1010, vs: 0.9 });
  const C = { brick: '9a6654', lint: 'a47360', white: 'f4f1ea', sill: 'd4cfc8', blind: '9b9484', glass: '6c7880', door: '16181a', cream: 'cbc5c0' };
  const W = [];
  for (const [a, b] of [[160, 280], [335, 447], [500, 600]]) W.push({ x0: a, x1: b, yTop: 183, yBot: 283, cols: 2, rows: 1, kozijn: C.white, glas: C.glass, sill: C.sill, strek: { col: C.lint, h: 0.3 } });
  for (const [a, b] of [[152, 277], [337, 450], [507, 622]]) W.push({ x0: a, x1: b, yTop: 338, yBot: 553, cols: 2, rows: 2, kozijn: C.white, glas: C.blind, sill: C.sill, strek: { col: C.lint, h: 0.3 } });
  for (const [a, b] of [[348, 457], [543, 650]]) W.push({ x0: a, x1: b, yTop: 660, yBot: 937, cols: 1, rows: 2, kozijn: C.white, glas: C.blind, sill: C.sill, strek: { col: C.lint, h: 0.3 } });
  W.push({ x0: 133, x1: 252, yTop: 665, yBot: 1010, cols: 1, rows: 1, panel: 755, panelKleur: C.door, kozijn: C.door, glas: '14181c', frame: 0.07 });
  const top = M.Y(190);
  muur('baksteen', C.brick, M.L, M.R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', M.L, M.R, 0, 0.35, '8f8a84', 0.05);
  // waterlijst (wit) onder de verdieping en deuromlijsting met consoles
  band('pleister', M.L - 0.05, M.R + 0.05, M.Y(600), M.Y(550), C.cream, 0.1);
  band('pleister', M.X(100), M.X(133), 0, M.Y(600), C.white, 0.08);
  band('pleister', M.X(252), M.X(285), 0, M.Y(600), C.white, 0.08);
  band('pleister', M.X(88), M.X(300), M.Y(660), M.Y(600), C.white, 0.14);
  for (const x of [112, 270]) band('pleister', M.X(x - 10), M.X(x + 10), M.Y(655), M.Y(625), C.white, 0.2);
  // fries en kroonlijst (wit)
  band('pleister', M.L - 0.02, M.R + 0.02, top, M.Y(100), 'ece8e2', 0.05);
  k.mat('pleister').ledge(M.L - 0.06, M.R + 0.06, M.Y(100), prof([[0.12, 0.1], [0.28, 0.16], [0.46, 0.2]]), C.white, { ends: true });
  hipRoof(k, M.L + 0.3, M.R - 0.3, M.Y(55), M.Y(30), -1.2, 1.2, 1.2, 5, '55585e', { uit: 0.5 });
  k.mat('baksteen').block(M.X(335), M.Y(55), -2.0, M.X(400), M.Y(55) + 1.1, -1.2, '8a5a4a');
  hek(k, M.X(280), M.R - 0.05, 0, 0.95, WALL + 0.85, '1d2124');
  // uithangbord SRC (linkerrand)
  merkUithang(k, 'SRC', { x: M.L + 0.1, y: M.Y(625) - 0.1, z: WALL, w: 0.7, h: 0.8, uit: 0.1, tekst: 'SRC', fg: 'c1272d', bg: 'f4f4f0', font: 'archivoBlack', frac: 0.45 });
}

// ── Oude Boteringestraat 39 (BAG 0014100010905500; kantoor 1924): wit gepleisterd pand van drie lagen tussen 37 en 41:
//    glazen winkelpui met witte pilasters, boven twee hoge ramen per laag en een witte kroonlijst met consoles. Gezien aan
//    de rand van Commons 56999252 (2017: wit) en Mapillary 2020 (witte pui, SRC-bord ernaast); de indeling is **geschat**. ──
const g39 = gevel('0014100010905500', [-166.0, -61.9], [-168.8, -67.1]);
{
  k.node('ob39-voor');
  const M = meters(g39), L = M.L, R = M.R, W0 = M.W;
  const C = { wall: 'dcd9d0', white: 'f4f2ec', glass: '6f7a80', sill: 'c9c5ba', door: '24272a' };
  const W = [];
  for (const dx of [-1.3, 1.3]) for (const [y0, y1] of [[3.9, 6.2], [6.7, 8.8], [9.2, 10.3]]) W.push({ x0: dx - 0.55, x1: dx + 0.55, yBot: y0, yTop: y1, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.sill, omlijst: { col: C.white, b: 0.08 } });
  W.push({ x0: L + 0.6, x1: R - 1.7, yBot: 0.6, yTop: 3.2, cols: 3, rows: 1, transom: 2.55, tcols: 3, trows: 1, kozijn: C.white, glas: '8a949a', frame: 0.07 });
  W.push({ x0: R - 1.45, x1: R - 0.45, yBot: 0.12, yTop: 3.1, cols: 1, rows: 1, panel: 2.2, panelKleur: C.door, transom: 2.3, tcols: 1, trows: 1, kozijn: C.door, glas: '1c2124', frame: 0.07 });
  const top = 10.6;
  muur('pleister', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.45, '9a9890', 0.05);
  band('pleister', L, L + 0.5, 0, 3.6, C.white, 0.08);
  band('pleister', R - 0.4, R, 0, 3.6, C.white, 0.08);
  band('pleister', L, R, 3.45, 3.75, C.white, 0.08);
  band('pleister', L, R, top, top + 0.3, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.06, R + 0.06, top + 0.3, prof([[0.14, 0.1], [0.3, 0.14], [0.46, 0.18]]), C.white, { ends: true });
  tanden(L + 0.1, R - 0.1, top - 0.2, top, C.white);
  roofBack(k, L + 0.1, R - 0.1, top + 0.6, 12.4, 5, '6d7062', { uit: 0.3 });
  void W0;
}

// ── Oude Boteringestraat 40 (BAG 0014100010944412; gemeentelijk monument, 9,5 m): drie lagen oranjebruine baksteen met witte
//    kroonlijst en tandlijst; rechts de deur met witte pilasterlijst, ruitvormig bovenlicht en zwarte deur. Gezien: alleen
//    de rechterhelft aan de linkerrand van Commons 28215788 (2013) en Mapillary 2020; de linkerhelft is **geschat**. ──
const g40 = gevel('0014100010944412', [-177.5, -56.2], [-180.8, -62.5]);
{
  k.node('ob40-voor');
  const M = meters(g40), L = M.L, R = M.R, W0 = M.W, cx = (i) => L + ((i + 0.5) * W0) / 3;
  const C = { wall: '9a6f65', white: 'efece4', sill: 'c9c5ba', glass: '4c5660', door: '15171a', lint: 'a67a6e' };
  const W = [];
  for (const i of [0, 1]) {
    W.push({ x0: cx(i) - 0.7, x1: cx(i) + 0.7, yBot: 0.95, yTop: 3.3, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.sill, omlijst: { col: C.white, b: 0.08 } });
    W.push({ x0: cx(i) - 0.65, x1: cx(i) + 0.65, yBot: 4.4, yTop: 6.5, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.sill, strek: { col: C.lint, h: 0.3 } });
  }
  W.push({ x0: cx(2) - 0.65, x1: cx(2) + 0.65, yBot: 4.4, yTop: 6.5, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.sill, strek: { col: C.lint, h: 0.3 } });
  for (const i of [0, 1, 2]) W.push({ x0: cx(i) - 0.55, x1: cx(i) + 0.55, yBot: 7.1, yTop: 8.2, cols: 2, rows: 2, kozijn: C.white, glas: C.glass, sill: C.sill, strek: { col: C.lint, h: 0.3 } });
  W.push({ x0: cx(2) - 0.5, x1: cx(2) + 0.5, yBot: 0.1, yTop: 3.4, cols: 1, rows: 1, panel: 2.5, panelKleur: C.door, transom: 2.6, tcols: 1, trows: 1, kozijn: C.door, glas: '262c30', frame: 0.07 });
  const top = 8.3;
  muur('baksteen', C.wall, L, R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', L, R, 0, 0.5, '8a847c', 0.05);
  // deuromlijsting
  band('pleister', cx(2) - 0.85, cx(2) - 0.6, 0, 3.9, C.white, 0.1);
  band('pleister', cx(2) + 0.6, cx(2) + 0.85, 0, 3.9, C.white, 0.1);
  band('pleister', cx(2) - 0.95, cx(2) + 0.95, 3.75, 4.05, C.white, 0.14);
  band('pleister', L, R, top, top + 0.8, C.white, 0.05);
  k.mat('pleister').ledge(L - 0.06, R + 0.06, top + 0.8, prof([[0.14, 0.1], [0.3, 0.14], [0.46, 0.18]]), C.white, { ends: true });
  tanden(L + 0.1, R - 0.1, top, top + 0.2, 'd2cec5');
  hipRoof(k, L + 0.3, R - 0.3, top + 1.3, 9.6, -1.5, 1.5, 1.2, 5, '6d7062', { uit: 0.5 });
}

// ── Oude Boteringestraat 41 (BAG 0014100010913442; gemeentelijk monument, voormalig winkel/woonhuis; OSM geen naam, op de
//    foto antiquariaat/kunstboekhandel Philip Elchers): smalle donkerbruine baksteengevel met drie hoge vensters
//    (geel-groen ruitjesglas boven), witte kroonlijstvleugels op consoles links en rechts van een bakstenen halsgevel met
//    dakkapel en gebogen witte kap; beneden een crème pui met blauwgrijs marmer, een naambord 'philip elchers', een grote etalage
//    en rechts een zwarte deur. Gezien: Commons 56999252 (2017-02-12, frontaal, 110,7 px/m op 5,6 m). ──
const g41 = gevel('0014100010913442', [-169.3, -68.1], [-171.8, -73.1]);
{
  k.node('ob41-voor');
  const M = maatFoto(g41, { l: 182, r: 802, gy: 1205 });
  const C = { brick: '77685a', lint: '6d6252', white: 'f0ede2', cream: 'd8d5c5', marble: '5b6169', glass: '8a8c80', tile: '2b3544', blind: '9fa59d' };
  const W = [];
  for (const [a, b] of [[258, 382], [432, 553], [607, 728]]) W.push({ x0: a, x1: b, yTop: 442, yBot: 685, cols: 1, rows: 1, transom: 528, tcols: 4, trows: 2, kozijn: C.white, glas: '8e8f78', sill: 'cfcbbd', strek: { col: C.lint, h: 0.35 } });
  W.push({ x0: 447, x1: 540, yTop: 190, yBot: 292, cols: 2, rows: 2, kozijn: C.white, glas: '3a444a', sill: 'cfcbbd', frame: 0.06 });
  W.push({ x0: 252, x1: 568, yTop: 852, yBot: 1150, cols: 1, rows: 1, transom: 930, tcols: 6, trows: 1, kozijn: C.cream, glas: C.blind, frame: 0.07 });
  W.push({ x0: 636, x1: 722, yTop: 885, yBot: 1195, cols: 1, rows: 1, panel: 975, panelKleur: '181a1c', transom: 940, tcols: 1, trows: 1, kozijn: '181a1c', glas: '2a2e34', frame: 0.06 });
  const yS = M.Y(300), yG = M.Y(110), xg0 = M.X(400), xg1 = M.X(590);
  // muurplaat met halsgevel (gaten in beide delen)
  const hole = (w) => raamGat(M, w);
  const gevelDeel = W.filter((w) => w.yTop < 300), onderDeel = W.filter((w) => w.yTop >= 300);
  k.mat('baksteen').slab([[M.L, 0], [M.R, 0], [M.R, yS], [xg1, yS], [xg1, yG], [xg0, yG], [xg0, yS], [M.L, yS]], 0, WALL, C.brick, { holes: [...onderDeel, ...gevelDeel].map(hole) });
  for (const w of W) raamDelen(k, M, w);
  // kap boven de halsgevel (gebogen, wit)
  { const x0 = M.X(390), x1 = M.X(595), xc = (x0 + x1) / 2, y0 = yG, pts = [[x0, y0]];
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); pts.push([xc + ((x1 - x0) / 2) * Math.cos(a), y0 + 0.42 * Math.sin(a)]); }
    pts.push([x1, y0]); k.mat('pleister').slab(pts, WALL, WALL + 0.1, C.white, { back: false }); }
  // kroonlijstvleugels op consoles
  for (const [a, b] of [[212, 420], [560, 760]]) {
    k.mat('pleister').block(M.X(a), M.Y(320), WALL, M.X(b), M.Y(255), WALL + 0.55, C.white, { skip: ['back'] });
    for (let i = 0; i < 3; i++) { const x = M.X(a + 25 + i * ((b - a - 50) / 2)); k.mat('pleister').block(x - 0.07, M.Y(345), WALL, x + 0.07, M.Y(320), WALL + 0.3, C.white, { skip: ['back'] }); }
  }
  // dak tussen de vleugels
  roofBack(k, M.X(212), M.X(760), yS + 0.1, M.Y(215), 6, C.tile, { uit: 0.3 });
  // pui: marmeren pijlers, naamband, plint, planten-/dakgoot
  band('natuursteen', M.X(182), M.X(235), 0, M.Y(930), C.marble, 0.05);
  band('natuursteen', M.X(752), M.X(802), 0, M.Y(930), C.marble, 0.05);
  band('natuursteen', M.X(182), M.X(802), 0, M.Y(1160), '4f545b', 0.05);
  band('pleister', M.X(182), M.X(802), M.Y(930), M.Y(770), C.cream, 0.07);
  band('baksteen', M.X(210), M.X(775), M.Y(788), M.Y(764), '25272a', 0.22);
  letters(k, 'philip elchers', M.X(400), M.Y(812), WALL + 0.07, M.w(262, 540), 0.36, { font: 'archivo', colour: '2a2a2c', depth: 0.02 });
}

// ── Oude Boteringestraat 42 (BAG 0014100022188731; rijksmonument 18634): drie traveeën donkere grijsbruine baksteen met witte
//    kozijnen; boven twee rijen (hoge schuiframen, kleinere bovenvensters), een witte kroonlijst met fries en schilddak;
//    beneden twee ramen en rechts de deur met witte pilasters, driehoekig fronton en waaiervormig bovenlicht, over een hardstenen
//    stoep. Gezien: Commons 28215788 (2013, frontaal, 69 px/m op 6,3 m). ──
const g42 = gevel('0014100022188731', [-180.9, -62.8], [-183.7, -68.4]);
{
  k.node('ob42-voor');
  const M = maatFoto(g42, { l: 205, r: 642, gy: 830, vs: 0.97 });
  const C = { brick: '82706a', lint: '7a6763', white: 'f1f0ee', cream: 'd2d0d2', glass: '55606a', door: '16181a' };
  const W = [];
  W.push({ x0: 250, x1: 330, yTop: 205, yBot: 283, cols: 1, rows: 1, kozijn: C.white, glas: 'd8d8d8', sill: C.cream });
  for (const [a, b, y0, y1] of [[370, 452, 197, 268], [510, 597, 187, 258]]) W.push({ x0: a, x1: b, yTop: y0, yBot: y1, cols: 2, rows: 2, kozijn: C.white, glas: C.glass, sill: C.cream });
  for (const [a, b, y0, y1] of [[240, 325, 315, 495], [367, 455, 308, 488], [513, 607, 300, 478]]) W.push({ x0: a, x1: b, yTop: y0, yBot: y1, cols: 2, rows: 3, kozijn: C.white, glas: C.glass, sill: C.cream });
  for (const [a, b, y0, y1] of [[235, 323, 555, 770], [366, 456, 552, 775]]) W.push({ x0: a, x1: b, yTop: y0, yBot: y1, cols: 1, rows: 2, transom: y0 + 60, tcols: 2, trows: 1, kozijn: C.white, glas: '7e8a92', sill: C.cream });
  W.push({ x0: 525, x1: 612, yTop: 555, yBot: 830, cols: 1, rows: 1, panel: 740, panelKleur: C.door, transom: 637, tcols: 3, trows: 1, kozijn: C.door, glas: '22282c', frame: 0.06 });
  const top = M.Y(180);
  muur('baksteen', C.brick, M.L, M.R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', M.X(190), M.X(645), 0, 0.28, 'a39f98', 0.05);
  k.mat('natuursteen').block(M.L, 0, WALL, M.R, 0.3, WALL + 0.9, 'a39f98', { skip: ['back'] });
  // deuromlijsting met fronton
  band('pleister', M.X(500), M.X(525), 0, M.Y(545), C.white, 0.1);
  band('pleister', M.X(612), M.X(640), 0, M.Y(545), C.white, 0.1);
  band('pleister', M.X(482), M.X(648), M.Y(548), M.Y(510), C.white, 0.16);
  // fries en kroonlijst
  band('pleister', M.L - 0.03, M.R + 0.03, top, M.Y(125), C.cream, 0.05);
  tanden(M.L + 0.1, M.R - 0.1, M.Y(150), M.Y(130), C.white);
  k.mat('pleister').ledge(M.L - 0.08, M.R + 0.08, M.Y(125), prof([[0.12, 0.1], [0.28, 0.14], [0.44, 0.2]]), C.white, { ends: true });
  hipRoof(k, M.L + 0.3, M.R - 0.3, M.Y(95), M.Y(55), -1.3, 1.3, 1.2, 5, '5a4a44', { uit: 0.5 });
}

// ── Oude Boteringestraat 43 (BAG 0014100040038458; rijksmonument 18620; 2010 NH Hotel De Ville, OSM 2023 Hotel Halbert, Garde
//    Hotels): drie traveeën oranjerode baksteen met boogvormige, donker gekozijnde ramen met waaiers, brede witte kroonlijst
//    met tandlijst en schilddak; rechts de ingang met houten deur en een metalen luifel met hotelnaam. Gezien: Commons 11640486
//    (2010-09-29, frontaal, 93 px/m op 5,9 m; naam volgens OSM 2023, bordvorm van de foto, kleur van de letters geschat). ──
const g43 = gevel('0014100040038458', [-171.8, -73.1], [-174.3, -78.5]);
{
  k.node('ob43-voor');
  const M = maatFoto(g43, { l: 98, r: 648, gy: 975 });
  const C = { brick: 'ad6e52', lint: 'c08a68', white: 'e9e4da', frame: '2e3b3a', glass: '566660', sill: 'a39a8e', door: '8a5a2c' };
  const W = [];
  for (const [a, b] of [[155, 254], [318, 421], [487, 597]]) W.push({ x0: a, x1: b, yTop: 205, yBot: 282, boog: 0.4, cols: 2, rows: 1, kozijn: C.frame, glas: '8c9690', frame: 0.05, sill: C.sill, strek: { col: C.lint, h: 0.28, boog: 1 } });
  for (const [a, b] of [[152, 252], [318, 430], [492, 615]]) W.push({ x0: a, x1: b, yTop: 335, yBot: 578, boog: 0.55, cols: 2, rows: 5, kozijn: C.frame, glas: C.glass, frame: 0.06, sill: C.sill, strek: { col: C.lint, h: 0.3, boog: 1 } });
  for (const [a, b] of [[148, 252], [318, 436]]) W.push({ x0: a, x1: b, yTop: 650, yBot: 898, boog: 0.4, cols: 2, rows: 5, kozijn: C.frame, glas: '3a4442', frame: 0.06, sill: C.sill, strek: { col: C.lint, h: 0.3, boog: 1 } });
  W.push({ x0: 508, x1: 640, yTop: 650, yBot: 960, cols: 2, rows: 1, panel: 800, panelKleur: C.door, kozijn: C.door, glas: '1c1612', frame: 0.07 });
  const top = M.Y(200);
  muur('baksteen', C.brick, M.L, M.R, top, W.map((w) => raamGat(M, w)));
  for (const w of W) raamDelen(k, M, w);
  band('natuursteen', M.L, M.R, 0, 0.45, '8d867c', 0.05);
  band('natuursteen', M.L, M.R, M.Y(600), M.Y(585), C.sill, 0.06);
  band('pleister', M.L - 0.03, M.R + 0.03, top, M.Y(100), 'd0cac2', 0.05);
  tanden(M.L + 0.1, M.R - 0.1, M.Y(125), M.Y(100), C.white);
  k.mat('pleister').ledge(M.L - 0.1, M.R + 0.1, M.Y(100), prof([[0.12, 0.1], [0.3, 0.14], [0.5, 0.2]]), 'd0cac2', { ends: true });
  hipRoof(k, M.L + 0.3, M.R - 0.3, M.Y(60), M.Y(8), -1.5, 1.5, 1.4, 6, '3a3e48', { uit: 0.5 });
  // luifel boven de ingang: schuin metalen vlak met naamband
  { const x0 = M.X(442), x1 = M.X(675), yt = M.Y(668), yl = M.Y(742), zf = WALL + 0.95;
    k.mat('ijzer').add([[x0, yt, WALL + 0.05], [x1, yt, WALL + 0.05], [x1, yl, zf], [x0, yl, zf]], [[0, 1, 2, 3], [3, 2, 1, 0]], 'a8a8a0');
    k.mat('ijzer').block(x0, yl - 0.18, zf - 0.02, x1, yl, zf + 0.03, '3a3d40');
    letters(k, 'HOTEL HALBERT', (x0 + x1) / 2, yl - 0.09, zf + 0.03, x1 - x0 - 0.3, 0.12, { font: 'archivo', colour: 'e8e2d2', depth: 0.015 }); }
}

save('oude-boteringestraat-4', k, [
  { knoop: 'ob37-voor', bag: '0014100010920489', gevel: g37 },
  { knoop: 'ob39-voor', bag: '0014100010905500', gevel: g39 },
  { knoop: 'ob40-voor', bag: '0014100010944412', gevel: g40 },
  { knoop: 'ob41-voor', bag: '0014100010913442', gevel: g41 },
  { knoop: 'ob42-voor', bag: '0014100022188731', gevel: g42 },
  { knoop: 'ob43-voor', bag: '0014100040038458', gevel: g43 },
], { bron: 'docs/panden/oude-boteringestraat-4.md', append: true });
for (const [n, g] of Object.entries({ g37, g39, g40, g41, g42, g43 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
