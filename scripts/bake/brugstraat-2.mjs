// Proces naar leuven.site (zie docs/panden.md). Brugstraat, plak 2, tussen de Westerhaven-brug en de Muntstraat-kruising.
// Zuidwand (even, gevels kijken naar het noorden; links = oost): 10 (rode baksteen, hoge boogramen), 12 (Albert Heijn, getrapte
// topgevel), 14 (rode baksteen boven een roze pui), 16 (gele pleistergevel, tweekleurig). Noordwand (oneven, kijken naar het
// zuiden; links = west): 11 (rode baksteen boven zwarte pui) en 13 (wit gepleisterd, De Beren).
// Bronnen en gezien-vs-geschat: docs/panden/brugstraat-2.md. Bakken: node scripts/bake/brugstraat-2.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters, schijf } from './merk.mjs';
import { WALL, rect, prof, roofBack, luifel, lijstgevel, archHole } from './peperstraatKit.mjs';

const k = createKit();
await loadMerkFonts();

// ── Brugstraat 12 (BAG 0014100010934713, Westerhaven 62a; Albert Heijn): FRONTAAL gezien (Commons 57212846 'Brugstraat 12', 2017-03-19,
//    CC BY-SA 4.0; maten uit de foto op de BAG-breedte 5,2 m = 172 px/m). Granieten pui (grijsblauw) met glazen ingang en blauwe
//    letters, daarboven rode baksteen met gelooide kozijnen en glas-in-lood bovenlichten, linkerhelft eindigt in een crème
//    kroonlijst met tandlijst, rechterhelft rijst op tot een getrapte topgevel met boograam. ──
const g12 = gevel('0014100010934713', [-379.8, 322.6], [-385.0, 322.3]);
{
  k.node('bs12-voor');
  const W = g12.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '83644c', gran: '9a9ca5', cream: 'f0ecdc', corn: 'e9e2cf', glass: '262b30', stone: 'b9b6a8', roof: '5a4f4a', ah: '4f86dc' };
  const PUI = 4.2, CORN = 10.2, GT = 12.6;
  const F1 = [4.4, 6.65], F2 = [7.5, 9.5];
  const ax1 = [[0.9, 1.78], [2.05, 3.25], [3.55, 4.28]], ax2 = [[1.0, 2.2], [3.05, 4.15]];
  // granieten pui
  k.mat('natuursteen').slab(rect(L, 0, R, PUI), 0, WALL, C.gran, { holes: [rect(s(0.96), 0.5, s(1.74), 3.3), rect(s(2.06), 0.05, s(4.33), 3.3)] });
  k.mat('schrijnwerk');
  k.pane(s(1.35), 0.5, 3.3, 0.78, { z: WALL - 0.05, colour: '2d3b4d', glass: C.glass, frame: 0.06, transom: 2.7 });
  k.pane(s(3.195), 0.05, 3.3, 2.27, { z: WALL - 0.05, colour: '2d3b4d', glass: '3a4046', cols: 2, frame: 0.07, transom: 2.75, top: { cols: 2 } });
  letters(k.mat('neon'), 'Albert Heijn', s(3.2), 2.88, WALL + 0.06, 2.7, 0.34, { font: 'archivo', colour: C.ah, depth: 0.03 });
  // bakstenen verdiepingen
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes: [...ax1.map(([a, b]) => rect(s(a), F1[0], s(b), F1[1])), ...ax2.map(([a, b]) => rect(s(a), F2[0], s(b), F2[1]))] });
  k.mat('schrijnwerk');
  for (const [a, b] of ax1) {
    k.pane(s((a + b) / 2), F1[0], F1[1], b - a, { colour: C.cream, glass: C.glass, cols: b - a > 1 ? 2 : 1, transom: F1[0] + (F1[1] - F1[0]) * 0.74, top: { cols: b - a > 1 ? 4 : 2, rows: 2 }, frame: 0.06 });
    k.mat('natuursteen').block(s(a) - 0.1, F1[0] - 0.12, WALL, s(b) + 0.1, F1[0], WALL + 0.08, C.stone, { skip: ['back'] });
    k.mat('schrijnwerk');
  }
  for (const [a, b] of ax2) {
    k.pane(s((a + b) / 2), F2[0], F2[1], b - a, { colour: C.cream, glass: C.glass, cols: 2, transom: F2[0] + (F2[1] - F2[0]) * 0.74, top: { cols: 4, rows: 2 }, frame: 0.06 });
    k.mat('natuursteen').block(s(a) - 0.1, F2[0] - 0.12, WALL, s(b) + 0.1, F2[0], WALL + 0.08, C.stone, { skip: ['back'] });
    k.mat('schrijnwerk');
  }
  k.mat('natuursteen').ledge(L, R, PUI, prof([[0.05, 0.1], [0.12, 0.12]]), C.gran, { ends: true });
  k.ledge(L, R, 6.9, prof([[0.05, 0.1]]), C.stone, { ends: true });
  // crème kroonlijst met tandlijst boven de linkerhelft; topgevel boven de rechterhelft
  k.mat('pleister').ledge(L - 0.05, s(2.4), CORN, prof([[0.05, 0.1], [0.22, 0.18], [0.4, 0.2]]), C.corn, { ends: true });
  k.mat('natuursteen');
  for (let v = 0.15; v < 2.3; v += 0.32) k.block(s(v), CORN - 0.18, WALL, s(v) + 0.17, CORN, WALL + 0.2, C.corn);
  const top = [[2.2, CORN], [4.8, CORN], [4.8, 10.9], [4.5, 10.9], [4.5, 11.7], [4.15, 11.7], [4.15, 12.3], [3.6, GT], [3.0, 12.3], [3.0, 11.7], [2.65, 11.7], [2.65, 10.9], [2.2, 10.9]].map(([a, b]) => [s(a), b]);
  k.mat('baksteen').slab(top, 0, WALL, C.brick, { holes: [archHole(s(3.25), 10.2 + 0.2, s(3.85), 11.0, 0.3)] });
  k.mat('schrijnwerk').pane(s(3.55), 10.4, 11.3, 0.6, { colour: C.cream, glass: '9a8aa8', frame: 0.05 });
  k.mat('natuursteen').ledge(s(2.15), s(4.85), 10.9, prof([[0.05, 0.08]]), C.stone, { ends: true });
  roofBack(k, L, R, CORN + 0.3, 12.2, 6.0, C.roof, { uit: 0.3 });
}

// ── Brugstraat 16 (BAG 0014100010916187; gemeentelijk monument): FRONTAAL gezien (Commons 57212861 'Brugstraat 16-16c', 2017-03-19,
//    CC BY-SA 4.0; 168 px/m op de BAG-breedte 7,7 m). Pleistergevel in twee tinten (linkerhelft donkerder okergeel, rechterhelft
//    crème), twee lagen met donkerpaarse kozijnen (links met gele omlijsting en kuifjes), felgele kroonlijst, schilddak; pui links
//    grijsgroen met pilasters, rechts crème met deur en grote etalage. ──
const g16 = gevel('0014100010916187', [-391.4, 322.0], [-399.0, 321.0]);
{
  k.node('bs16-voor');
  const W = g16.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { yL: 'dacfa8', yR: 'eeead2', plum: '4b2438', yellow: 'd9bf2e', green: '4f5448', cream: 'ebe5c9', glass: '2a2d33', roof: '3d414a', door: '1f3a2d' };
  const CORN = 10.4, GR = 4.35;
  const F1 = [4.75, 6.85], F2 = [7.65, 9.7], MID = 3.95;
  const AX = [[0.95, 2.05], [2.65, 3.75], [4.3, 5.4], [5.95, 7.05]];
  const hol = (F) => AX.map(([a, b]) => rect(s(a), F[0], s(b), F[1]));
  k.mat('pleister');
  k.slab(rect(L, GR, s(MID), CORN), 0, WALL, C.yL, { holes: [...hol(F1), ...hol(F2)].filter((_, i) => AX[i % 4][0] < MID) });
  k.slab(rect(s(MID), GR, R, CORN), 0, WALL, C.yR, { holes: [...hol(F1), ...hol(F2)].filter((_, i) => AX[i % 4][0] >= MID) });
  k.mat('schrijnwerk');
  for (const F of [F1, F2]) for (const [a, b] of AX) {
    k.pane(s((a + b) / 2), F[0], F[1], b - a, { colour: C.plum, glass: C.glass, cols: 2, rows: 1, transom: F[0] + (F[1] - F[0]) * 0.72, top: { cols: 2, rows: 1 }, frame: 0.07 });
    if (a < MID) { // gele omlijsting met kuifje
      k.block(s(a) - 0.17, F[0] - 0.05, WALL, s(a) - 0.02, F[1] + 0.17, WALL + 0.05, C.yellow, { skip: ['back'] });
      k.block(s(b) + 0.02, F[0] - 0.05, WALL, s(b) + 0.17, F[1] + 0.17, WALL + 0.05, C.yellow, { skip: ['back'] });
      k.block(s(a) - 0.17, F[1], WALL, s(b) + 0.17, F[1] + 0.17, WALL + 0.05, C.yellow, { skip: ['back'] });
      k.block(s((a + b) / 2) - 0.2, F[1] + 0.17, WALL, s((a + b) / 2) + 0.2, F[1] + 0.35, WALL + 0.05, C.yellow, { skip: ['back'] });
    }
  }
  k.mat('pleister').ledge(L, R, 7.45, prof([[0.04, 0.1]]), C.yL, { ends: true });
  k.ledge(L - 0.12, R + 0.12, CORN, prof([[0.1, 0.12], [0.3, 0.2], [0.55, 0.15]]), C.yellow, { ends: true });
  // pui
  k.mat('pleister').slab(rect(L, 0, s(3.95), GR), 0, WALL, C.green, { holes: [rect(s(0.4), 0.1, s(1.1), 2.9), rect(s(1.5), 0.55, s(3.45), 3.3)] });
  k.slab(rect(s(3.95), 0, R, GR), 0, WALL, C.cream, { holes: [rect(s(4.5), 0.1, s(5.4), 3.45), rect(s(5.7), 0.45, s(7.4), 3.45)] });
  k.mat('schrijnwerk');
  k.pane(s(0.75), 0.1, 2.9, 0.7, { z: WALL - 0.05, colour: 'f4f0e2', glass: '30343a', frame: 0.06, transom: 2.2 });
  k.pane(s(2.475), 0.55, 3.3, 1.95, { z: WALL - 0.05, colour: C.green, glass: '2f3a3a', cols: 2, frame: 0.08, transom: 2.5, top: { cols: 2 } });
  k.pane(s(4.95), 0.1, 3.45, 0.9, { z: WALL - 0.05, colour: C.door, glass: '1c2428', panel: 1.2, panelColour: C.door, frame: 0.07, transom: 2.7 });
  k.pane(s(6.55), 0.45, 3.45, 1.7, { z: WALL - 0.05, colour: C.cream, glass: '39424a', frame: 0.07 });
  k.mat('natuursteen').block(L, 0, WALL, s(0.28), 3.5, WALL + 0.09, C.green, { skip: ['back'] });
  k.block(s(3.62), 0, WALL, s(3.95), 3.5, WALL + 0.09, C.green, { skip: ['back'] });
  roofBack(k, L, R, CORN + 0.45, 12.5, 5.5, C.roof, { uit: 0.55 });
}

// ── Brugstraat 14 (BAG 0014100010909191): SCHUIN gezien (Mapillary 5598617540179249 en 829302877680271, 2020): rode baksteen met
//    drie assen hoge kozijnen met crème omlijsting, crème kroonlijst, onder een roze pui met houten etalagekozijnen en crème
//    hoekpilasters. Verdiepingen en pui geschat. ──
const g14 = gevel('0014100010909191', [-385.0, 322.3], [-391.4, 322.0]);
{
  k.node('bs14-voor');
  const W = g14.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { pink: 'c4a39b', wood: '8a6a3a', glass: '2a2d33', cream: 'ece4d0' };
  const GR = 4.0;
  k.mat('pleister').slab(rect(L, 0, R, GR), 0, WALL, C.pink, { holes: [rect(s(0.95), 0.12, s(5.5), 3.5)] });
  k.mat('schrijnwerk');
  k.pane(s(3.225), 0.12, 3.5, 4.55, { z: WALL - 0.05, colour: C.wood, glass: C.glass, cols: 4, rows: 1, transom: 2.55, top: { cols: 4 }, frame: 0.1 });
  k.mat('pleister').block(L, 0, WALL, s(0.6), GR, WALL + 0.1, C.cream, { skip: ['back'] });
  k.block(s(5.85), 0, WALL, R, GR, WALL + 0.1, C.cream, { skip: ['back'] });
  lijstgevel(k, { g: g14, mat: 'baksteen', wall: '7b6151', CORN: 12.6, ground: { y0: GR }, floors: [[4.6, 7.0], [7.8, 10.2], [10.8, 12.0]], axes: [[0.7, 2.0], [2.7, 4.0], [4.6, 5.9]], win: { colour: 'ece4d0', cols: 2, rows: 1 }, bandY: GR, sill: 'd9d0b8', corn: 'e9e2cf' });
}

// ── Brugstraat 10 (BAG 0014100010934714): SCHUIN gezien (Mapillary 5598617540179249; Commons 57212846 links): rode baksteen,
//    hoge kozijnen met donkerblauwe lijsten en gemetselde boogtopjes, donkere glazen pui, crème kroonlijst. Geschat: assen en lagen. ──
const g10 = gevel('0014100010934714', [-374.7, 322.9], [-379.8, 322.6]);
{
  k.node('bs10-voor');
  const W = g10.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.mat('pleister').slab(rect(L, 0, R, 3.9), 0, WALL, '2b2f36', { holes: [rect(s(0.4), 0.1, s(W - 0.4), 3.5)] });
  k.mat('schrijnwerk');
  k.pane(s(W / 2), 0.1, 3.5, W - 0.8, { z: WALL - 0.05, colour: '1f242b', glass: '1b2026', cols: 3, frame: 0.09, transom: 2.7, top: { cols: 3 } });
  lijstgevel(k, { g: g10, mat: 'baksteen', wall: '867267', CORN: 9.6, ground: { y0: 3.9 }, floors: [[4.5, 6.9], [7.4, 8.9]], axes: [[0.55, 2.05], [3.0, 4.5]], win: { colour: '2f4a7a', cols: 2, rows: 1 }, bandY: 3.9, sill: 'cfc7b4', corn: 'e9e2cf' });
}

// ── Brugstraat 11 (BAG 0014100010935112; RCE 18430): SCHUIN gezien (Mapillary 292113085906341, 2020, wazig): rode baksteen met drie
//    assen grote witte kozijnen op vier lagen boven een zwarte pui met zwart zonnescherm; Broodje van Eigen Deeg (OSM) met ronde
//    gele beer. Lagen, assen en top geschat. ──
const g11 = gevel('0014100010935112', [-386.5, 307.9], [-377.6, 306.9]);
{
  k.node('bs11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { black: '1c1d20', glass: '262b30' };
  k.mat('pleister').slab(rect(L, 0, R, 3.9), 0, WALL, C.black, { holes: [rect(s(0.5), 0.1, s(W - 0.5), 3.3)] });
  k.mat('schrijnwerk');
  k.pane(s(W / 2), 0.1, 3.3, W - 1.0, { z: WALL - 0.05, colour: C.black, glass: C.glass, cols: 5, frame: 0.08, transom: 2.6, top: { cols: 5 } });
  luifel(k, L, R, 3.7, 3.0, 1.4, C.black, 0.3);
  lijstgevel(k, { g: g11, mat: 'baksteen', wall: '7f5d4f', CORN: 13.0, ground: { y0: 3.9 }, floors: [[4.5, 6.9], [7.6, 9.9], [10.5, 12.4]], axes: [[0.8, 2.4], [3.7, 5.3], [6.6, 8.2]], win: { colour: 'f1eee6', cols: 2, rows: 2 }, bandY: 3.9, sill: 'd9d0b8', corn: 'e9e2cf' });
  merkBord(k, 'Broodje van Eigen Deeg', { x: s(3.3), y: 3.3, z: WALL + 0.05, w: 4.4, h: 0.45, tekst: 'BROODJE VAN EIGEN DEEG', bg: '1c1d20', fg: 'e8e0d0', font: 'archivo', frac: 0.55, bordDiepte: 0.06, depth: 0.025 });
  schijf(k.mat('neon'), s(0.9), 3.1, WALL + 0.08, 0.28, 'f2c200', 0.04);
}

// ── Brugstraat 13 (BAG 0014100010913986; gemeentelijk monument): SCHUIN gezien (Mapillary 1314767515591531, 2020): wit gepleisterd,
//    twee grote assen witte kozijnen op drie lagen, kroonlijst, zwarte pui met grijs zonnescherm en geel opschrift DE BEREN met
//    ronde gele beer. Lagen en assen geschat. ──
const g13 = gevel('0014100010913986', [-392.9, 308.3], [-387.1, 308.2]);
{
  k.node('bs13-voor');
  const W = g13.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.mat('pleister').slab(rect(L, 0, R, 3.9), 0, WALL, '1f2023', { holes: [rect(s(0.4), 0.1, s(W - 0.4), 3.3)] });
  k.mat('schrijnwerk');
  k.pane(s(W / 2), 0.1, 3.3, W - 0.8, { z: WALL - 0.05, colour: '1f2023', glass: '262b30', cols: 3, frame: 0.08, transom: 2.6, top: { cols: 3 } });
  luifel(k, L, R, 3.5, 2.8, 1.4, '55585c', 0.3);
  lijstgevel(k, { g: g13, mat: 'pleister', wall: 'bcb4a6', CORN: 11.6, ground: { y0: 3.9 }, floors: [[4.4, 6.7], [7.3, 9.5], [10.0, 11.0]], axes: [[0.7, 2.3], [3.5, 5.1]], win: { colour: 'f2efe6', cols: 2, rows: 2 }, bandY: 3.9, sill: 'e0dac8', corn: 'e8e2d0' });
  merkBord(k, 'De Beren', { x: s(3.4), y: 3.45, z: WALL + 0.05, w: 2.6, h: 0.4, tekst: 'DE BEREN', bg: '1c1d20', fg: 'f2c200', font: 'archivoBlack', frac: 0.6, bordDiepte: 0.06, depth: 0.025 });
  schijf(k.mat('neon'), s(1.2), 3.2, WALL + 0.08, 0.24, 'f2c200', 0.04);
}

const delen = [
  { knoop: 'bs12-voor', bag: '0014100010934713', gevel: g12 }, { knoop: 'bs16-voor', bag: '0014100010916187', gevel: g16 },
  { knoop: 'bs14-voor', bag: '0014100010909191', gevel: g14 }, { knoop: 'bs10-voor', bag: '0014100010934714', gevel: g10 },
  { knoop: 'bs11-voor', bag: '0014100010935112', gevel: g11 }, { knoop: 'bs13-voor', bag: '0014100010913986', gevel: g13 },
];
save('brugstraat-2', k, delen, { bron: 'docs/panden/brugstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'normaal', d.gevel.normaal.map((v) => v.toFixed(3)).join(','));
