// Proces naar leuven.site (zie docs/panden.md). Peperstraat, plak 2: oostwand (noord → zuid) 8 (Caïro), 10, 12 ('t Pakhuis), 14;
// westwand (noord → zuid) 15 (Donovan's) en 17 (Club Bordeaux). Bronnen en gezien-vs-geschat: docs/panden/peperstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
// Bakken: node scripts/bake/peperstraat-2.mjs.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters, ovaal } from './merk.mjs';
import { WALL, rect, prof, roofBack, luifel, lijstgevel } from './peperstraatKit.mjs';

const k = createKit();
await loadMerkFonts();

// ── Peperstraat 8 (BAG 0014100010909214; Caïro Restaurant Shoarma-Grill): witte pleistergevel, onderpui oranje-geel onder een
//    wijnrode luifel, rode kozijnen en deur, zwarte granieten plint, crème ovaal naambord met sfinx. Gezien: Mapillary
//    2675930595986876 en 1364990990550719 (2018-09-04, schuin). Bovenramen, lijst en top geschat. ──
const g8 = gevel('0014100010909214', [285.9, 159.8], [288.8, 166.1]);
{
  k.node('pe8-voor');
  const W = g8.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'ebe8e0', orange: '9a6020', red: '9b2226', maroon: '8a2f2a', granite: '282524', cream: 'e6d9b8', glass: '23282b', frame: 'f1eee6' };
  const PUI = 3.9, CORN = 10.8;
  k.mat('pleister').slab(rect(L, 0, R, PUI), 0, WALL, C.orange, { holes: [rect(s(0.6), 0.95, s(4.5), 2.3), rect(s(5.15), 0.1, s(6.25), 2.4)] });
  k.mat('schrijnwerk');
  k.pane(s(2.55), 0.95, 2.3, 3.9, { z: WALL - 0.05, colour: C.red, glass: C.glass, cols: 2, frame: 0.1 });
  k.pane(s(5.7), 0.1, 2.4, 1.1, { z: WALL - 0.05, colour: C.red, glass: '1a1c1e', panel: 2.4, panelColour: C.red, frame: 0.08 });
  k.mat('natuursteen').block(L, 0, WALL, s(5.0), 0.95, WALL + 0.05, C.granite, { skip: ['back'] });
  k.block(s(6.4), 0, WALL, R, 0.95, WALL + 0.05, C.granite, { skip: ['back'] });
  k.mat('pleister');
  ovaal(k, s(2.6), 3.05, WALL, 2.3, 0.5, C.cream, 0.06);
  k.mat('neon');
  letters(k, 'Cairo', s(2.6), 3.12, WALL + 0.06, 3.0, 0.5, { font: 'lobster', colour: 'a02a2a', depth: 0.02 });
  letters(k, 'Shoarma - Grill', s(2.6), 2.76, WALL + 0.06, 2.6, 0.2, { font: 'lobster', colour: '7a2d26', depth: 0.02 });
  luifel(k, L, R, 4.6, 3.85, 1.0, C.maroon, 0.25);
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.white, { holes: [[0.7, 2.7], [4.2, 6.2]].flatMap(([a, b]) => [rect(s(a), 4.5, s(b), 7.4), rect(s(a), 8.0, s(b), 10.2)]) });
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.7, 2.7], [4.2, 6.2]]) for (const [y0, y1] of [[4.5, 7.4], [8.0, 10.2]]) {
    k.pane(s((a + b) / 2), y0, y1, b - a, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: y0 + (y1 - y0) * 0.7, top: { cols: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(s(a) - 0.1, y0 - 0.12, WALL, s(b) + 0.1, y0, WALL + 0.07, 'd8d2c2', { skip: ['back'] });
    k.mat('schrijnwerk');
  }
  k.mat('natuursteen').ledge(L, R, CORN, prof([[0.05, 0.1], [0.16, 0.18], [0.3, 0.14]]), C.frame, { ends: true });
  roofBack(k, L, R, CORN + 0.3, 12.6, 6.0, '5a4a44', { uit: 0.3 });
}

// ── Peperstraat 10 (BAG 0014100010909215; Karaokebar Sing Along): GESCHAT (geen beeld): rode baksteen, zwarte onderpui met
//    donker raam, twee assen ramen op twee verdiepingen, platte lijst. ──
const g10 = gevel('0014100010909215', [291.1, 168.7], [294.0, 175.3]);
{
  k.node('pe10-voor');
  const W = g10.breedte, L = -W / 2, s = (v) => L + v;
  const C = { black: '1f1f22', glass: '1d2326', brick: '7a4a3c' };
  const GR = 3.5;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, C.black, { holes: [rect(s(0.6), 0.1, s(1.7), 2.6), rect(s(2.3), 0.9, s(6.5), 2.7)] });
  k.mat('schrijnwerk');
  k.pane(s(1.15), 0.1, 2.6, 1.1, { z: WALL - 0.05, colour: '15151a', glass: '101214', panel: 1.5, panelColour: '15151a', frame: 0.08 });
  k.pane(s(4.4), 0.9, 2.7, 4.2, { z: WALL - 0.05, colour: '15151a', glass: C.glass, cols: 3, frame: 0.09 });
  lijstgevel(k, { g: g10, mat: 'baksteen', wall: C.brick, CORN: 11.0, ground: { y0: GR }, floors: [[4.3, 6.7], [7.6, 10.0]], axes: [[0.9, 2.9], [4.3, 6.3]], win: { cols: 2, rows: 2 }, bandY: 3.5 });
  merkBord(k, 'Karaokebar Sing Along', { x: s(4.4), y: 2.85, z: WALL + 0.02, w: 3.8, h: 0.55, tekst: 'Sing Along', bg: '1a1318', fg: 'ff4fa3', font: 'lobster', frac: 0.7, bordDiepte: 0.1, depth: 0.025 });
}

// ── Peperstraat 12 ('t Pakhuis; BAG 0014100010906613, ook Poelestraat 35): GESCHAT: hoog bakstenen pakhuisfront (15,1 m), vier
//    lagen met kleine ramen, zwarte onderpui. Alleen de Peperstraat-gevel (7,6 m) is gebakken. ──
const g12 = gevel('0014100010906613', [294.1, 175.3], [297.1, 182.3]);
{
  k.node('pe12-voor');
  const W = g12.breedte, L = -W / 2, s = (v) => L + v;
  const GR = 3.8;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, '1e1e21', { holes: [rect(s(0.6), 0.1, s(1.8), 2.7), rect(s(2.5), 0.9, s(6.9), 2.9)] });
  k.mat('schrijnwerk');
  k.pane(s(1.2), 0.1, 2.7, 1.2, { z: WALL - 0.05, colour: '15151a', glass: '101214', panel: 1.5, panelColour: '15151a', frame: 0.08 });
  k.pane(s(4.7), 0.9, 2.9, 4.4, { z: WALL - 0.05, colour: '15151a', glass: '1d2326', cols: 3, frame: 0.09 });
  lijstgevel(k, { g: g12, mat: 'baksteen', wall: '6b3f33', CORN: 15.1, ground: { y0: GR }, floors: [[4.7, 7.0], [8.1, 10.4], [11.5, 13.8]], axes: [[1.0, 2.9], [4.5, 6.4]], win: { cols: 2, rows: 3 }, bandY: 3.8, roofTo: 16.8 });
  merkBord(k, "'t Pakhuis", { x: s(4.7), y: 3.0, z: WALL + 0.02, w: 3.6, h: 0.5, tekst: "'t Pakhuis", bg: '241b17', fg: 'f2e6c8', font: 'abril', frac: 0.65, bordDiepte: 0.1, depth: 0.025 });
}

// ── Peperstraat 14 (BAG 0014100010932660; RCE 18658, kern 1450): GESCHAT: gepleisterde lijstgevel, drie lagen zesruitsvensters, deur links. ──
const g14 = gevel('0014100010932660', [298.0, 184.5], [300.9, 191.0]);
{
  k.node('pe14-voor');
  const W = g14.breedte, L = -W / 2, s = (v) => L + v;
  const GR = 3.4;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, 'd8cfb8', { holes: [rect(s(0.7), 0.1, s(1.8), 2.6), rect(s(3.1), 0.9, s(5.9), 2.7)] });
  k.mat('schrijnwerk');
  k.pane(s(1.25), 0.1, 2.6, 1.1, { z: WALL - 0.05, colour: 'f2eee2', glass: '1a1c1e', panel: 1.4, panelColour: '4a3426', transom: 2.2, top: { cols: 2 }, frame: 0.08 });
  k.pane(s(4.5), 0.9, 2.7, 2.8, { z: WALL - 0.05, colour: 'f2eee2', glass: '2a2f33', cols: 3, rows: 2, frame: 0.07 });
  lijstgevel(k, { g: g14, mat: 'pleister', wall: 'd8cfb8', CORN: 11.9, ground: { y0: GR }, floors: [[4.1, 6.8], [7.6, 10.2]], axes: [[0.8, 2.6], [4.5, 6.3]], win: { colour: 'f2eee2', cols: 2, rows: 3 }, bandY: 3.4, sill: 'e6e0cf', corn: 'eee8d8' });
}

// ── Peperstraat 15 (BAG 0014100010906533; RCE 18659; Donovan's): donkere (schaduw)baksteen, zwarte onderpui met ingang links;
//    gezien: alleen de bakstenen pijler tegen de zwarte poort (Mapillary 2675930595986876, schaduw); lijst en ramen geschat. ──
const g15 = gevel('0014100010906533', [284.7, 174.0], [281.9, 167.7]);
{
  k.node('pe15-voor');
  const W = g15.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const GR = 3.6;
  k.mat('pleister').slab(rect(L, 0, R, GR), 0, WALL, '1f1f22', { holes: [rect(s(0.6), 0.1, s(1.8), 2.6), rect(s(2.6), 1.0, s(6.0), 2.6)] });
  k.mat('schrijnwerk');
  k.pane(s(1.2), 0.1, 2.6, 1.2, { z: WALL - 0.05, colour: '15151a', glass: '101214', panel: 1.6, panelColour: '15151a', frame: 0.08 });
  k.pane(s(4.3), 1.0, 2.6, 3.4, { z: WALL - 0.05, colour: '15151a', glass: '1d2326', cols: 3, frame: 0.09 });
  lijstgevel(k, { g: g15, mat: 'baksteen', wall: '755f57', CORN: 8.8, ground: { y0: GR }, floors: [[4.3, 6.5], [7.0, 8.3]], axes: [[1.0, 2.8], [4.1, 5.9]], win: { cols: 2, rows: 3 }, bandY: GR, sill: 'cfc9bc' });
  k.mat('natuursteen');
  for (let v = 0.3; v < W - 0.3; v += 0.55) k.block(s(v), 8.4, WALL, s(v) + 0.3, 8.8, WALL + 0.18, 'cfc9bc'); // geblokte kroonlijst (RCE)
  merkBord(k, "Donovan's", { x: s(3.4), y: 2.75, z: WALL + 0.02, w: 5.0, h: 0.6, tekst: "Donovan's", bg: '15151a', fg: 'f4f1e4', font: 'archivoBlack', frac: 0.6, bordDiepte: 0.08, depth: 0.025 });
}

// ── Peperstraat 17 (BAG 0014100010909219; Club Bordeaux, OSM 2022): GESCHAT (bouwjaar 1940): brede baksteengevel, zwarte
//    clubpui met dubbele deur, vijf assen ramen op twee verdiepingen, platte lijst. ──
const g17 = gevel('0014100010909219', [290.6, 188.2], [285.8, 176.3]);
{
  k.node('pe17-voor');
  const W = g17.breedte, L = -W / 2, s = (v) => L + v;
  const GR = 3.8;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, '1c1c1f', { holes: [rect(s(1.0), 0.1, s(2.9), 2.7), rect(s(4.0), 1.0, s(7.0), 2.6), rect(s(7.8), 1.0, s(11.8), 2.6)] });
  k.mat('schrijnwerk');
  k.pane(s(1.95), 0.1, 2.7, 1.9, { z: WALL - 0.05, colour: '15151a', glass: '101214', panel: 1.6, panelColour: '15151a', cols: 2, frame: 0.08 });
  k.pane(s(5.5), 1.0, 2.6, 3.0, { z: WALL - 0.05, colour: '15151a', glass: '1d2326', cols: 2, frame: 0.09 });
  k.pane(s(9.8), 1.0, 2.6, 4.0, { z: WALL - 0.05, colour: '15151a', glass: '1d2326', cols: 3, frame: 0.09 });
  lijstgevel(k, { g: g17, mat: 'baksteen', wall: '6a4034', CORN: 10.6, ground: { y0: GR }, floors: [[4.6, 6.9], [7.8, 10.0]], axes: [[0.8, 2.3], [3.3, 4.8], [5.8, 7.3], [8.3, 9.8], [10.8, 12.0]], win: { colour: 'e8e4d8', cols: 2, rows: 2 }, bandY: GR, sill: 'bdb6a4' });
  merkBord(k, 'Club Bordeaux', { x: s(1.95), y: 2.85, z: WALL + 0.02, w: 3.0, h: 0.5, tekst: 'Club Bordeaux', bg: '5a1620', fg: 'e2c46a', font: 'playfair', frac: 0.6, bordDiepte: 0.08, depth: 0.025 });
}

const delen = [
  { knoop: 'pe8-voor', bag: '0014100010909214', gevel: g8 }, { knoop: 'pe10-voor', bag: '0014100010909215', gevel: g10 },
  { knoop: 'pe12-voor', bag: '0014100010906613', gevel: g12 }, { knoop: 'pe14-voor', bag: '0014100010932660', gevel: g14 },
  { knoop: 'pe15-voor', bag: '0014100010906533', gevel: g15 }, { knoop: 'pe17-voor', bag: '0014100010909219', gevel: g17 },
];
save('peperstraat-2', k, delen, { bron: 'docs/panden/peperstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'normaal', d.gevel.normaal.map((v) => v.toFixed(3)).join(','));
