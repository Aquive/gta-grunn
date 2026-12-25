// Proces naar leuven.site (zie docs/panden.md). Brugstraat, plak 4: het westelijke eind van de straat bij de A-brug.
// Noordwand (oneven, gevels kijken naar het zuiden; links = west): 29 (hoekpand met Hoge der A: wit geglazuurde baksteen,
// erker, galerijpilaren), 27 (okergele baksteen, turquoise boogramen), 25 en 23 (rode baksteen), alle vier boven de
// winkelgalerij Huurman 1909 (gele geglazuurde band, roodbruine granieten pilaren). Zuidwand (even, kijkt naar het
// noorden; links = oost): 24 (het oudste woonhuis: taupe pleister met hoge boognissen, gele omlijsting) en 28 (crème
// pleister met roze baksteen en drie boogramen per laag). Bronnen en gezien-vs-geschat: docs/panden/brugstraat-4.md.
// Bakken: node scripts/bake/brugstraat-4.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';
import { archHole } from './peperstraatKit.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Gevel van een BAG-pand met een eigen uitstek (galerij: bovenmuur op de pilaarlijn, vóór de BAG-lijn). */
const gevelUit = (bag, a, b, uit) => {
  const g = gevel(bag, a, b);
  const d = g.uit - uit;
  return { ...g, uit, anker: [+(g.anker[0] - g.normaal[0] * d).toFixed(3), +(g.anker[1] - g.normaal[1] * d).toFixed(3)] };
};
/** Zuinig raam (alleen zichtbare vlakken); grote ruiten, bogen, deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 1.7 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
  const prev = k.material;
  k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev);
  return k;
};

// Kleuren (hex = kleur overdag, zie docs/panden.md "Kleur kiezen"). Gemeten met scripts/fotokleur.mjs op Commons 10415920
// (zon, 2010-05-23) en Mapillary (bewolkt = geschat); zie de pand-doc.
const C = {
  white: '8f9298', whiteBand: '8d8b86', glass: '1f2a30', frameRed: '6a2f2b', frameGreen: '2b3a33', pinkPanel: '8f5a50',
  brick: '5c3a33', brickD: '4f2f29', ochre: '857550', teal: '3f9f9a', tileBand: 'a89a74', tileD: '8a7d5a', granite: '62504d',
  cap: '77736b', plinth: '6f6b64', stone: 'a29d92', stoneL: 'b7b2a6', roof: '2c3038', cornice: '4a4a48', wood: '4a3526', woodD: '2e2218',
  taupe: '847e72', yellow: 'b89a3a', cream: 'd1c3b0', pink: '947b6d',
};

// ═══════════════ winkelgalerij Huurman 1909: gedeelde opbouw voor 27, 25, 23 en de zuidzijde van 29 ═══
const BAND = [3.65, 4.6];
/**
 * g = gevel (met uit = 1,15); bays = x van de pilaren (vanaf de linkerhoek); axes = [[midden, breedte], ...] per laag;
 * floors = [[y0, y1], ...]; wall/matWall = muurkleur en -materiaal; win = { colour, glass, cols, rows, arched }.
 */
function galerij(naam, g, o) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const BACK = -g.uit + 0.06;
  const holes = [];
  for (const [c, w] of o.axes) for (const f of o.floors) holes.push(o.win.arched ? archHole(s(c - w / 2), f[0], s(c + w / 2), f[1] - o.win.arched, o.win.arched) : rect(s(c - w / 2), f[0], s(c + w / 2), f[1]));
  const top = o.outline ? o.outline(s) : rect(L, BAND[1], R, o.goot);
  k.mat(o.matWall ?? 'baksteen').slab(top, 0, WALL, o.wall, { holes });
  k.mat('pleister').slab(rect(L, BAND[0], R, BAND[1]), 0, WALL, C.tileBand);
  k.add([[L, BAND[0], WALL], [R, BAND[0], WALL], [R, BAND[0], BACK], [L, BAND[0], BACK]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.tileD);
  k.mat('natuursteen').ledge(L, R, o.goot, prof([[0.04, 0.08], [0.12, 0.16], [0.26, 0.18], [0.36, 0.1]]), C.cornice, { ends: true });
  k.ledge(L, R, BAND[1], prof([[0.03, 0.05], [0.1, 0.09]]), C.cornice, { ends: true });
  for (const [c, w] of o.axes) for (const f of o.floors) {
    k.pane(s(c), f[0], f[1] - (o.win.arched ?? 0), w, { colour: o.win.colour, glass: C.glass, cols: o.win.cols ?? 2, rows: o.win.rows ?? 3, frame: 0.06, bar: 0.03, z: 0.04, ...(o.win.arched ? { arched: o.win.arched } : {}) });
    k.mat('natuursteen').block(s(c) - w / 2 - 0.1, f[0] - 0.09, WALL - 0.02, s(c) + w / 2 + 0.1, f[0], WALL + 0.07, o.sill ?? C.stone);
  }
  o.bays.forEach((cx) => {
    const x = s(cx), z = 0.0;
    k.mat('natuursteen').block(x - 0.27, 0, z - 0.27, x + 0.27, 0.5, z + 0.27, C.plinth, { skip: ['bottom'] });
    k.turned(x, 0.5, z, [[0, 0.24], [2.45, 0.21], [2.5, 0.22], [2.6, 0.27], [2.8, 0.31], [3.0, 0.3], [3.15, 0.34]], C.granite, { n: 12 });
    k.block(x - 0.3, 3.5, z - 0.3, x + 0.3, 3.65, z + 0.3, C.cap);
    k.mat('pleister').block(x - 0.28, BAND[0], z - 0.28, x + 0.28, BAND[1], z + 0.28, C.tileBand);
  });
  // achterwand: etalages tussen de pilaren
  k.mat('schrijnwerk').block(L, 0, BACK - 0.05, R, BAND[0], BACK, o.shop.dark ?? C.woodD);
  for (let i = 0; i < o.bays.length - 1; i++) {
    const x0 = s(o.bays[i]) + 0.35, x1 = s(o.bays[i + 1]) - 0.35;
    k.pane((x0 + x1) / 2, 0.45, 3.4, x1 - x0, { z: BACK + 0.0, colour: o.shop.frame, glass: '2c2a26', frame: 0.1, depth: 0.1, transom: 2.7 });
  }
  return { W, L, R, s, BACK };
}

// ═══════════════ Brugstraat 29 (BAG 0014100010907021; Hoge der A 1a-d; The Society Shop): hoekpand 1909 ═══
//  Gezien: Commons 10415920 (2010-05-23, CC BY-SA 3.0, frontaal op de hoek) en Mapillary 2889538511314051 / 989521848531460.
//  Zuidgevel (4,8 m) boven de galerij; westgevel (17,4 m) langs de Hoge der A. De afgeschuinde hoek zit niet in de BAG-lijn.
const g29 = gevelUit('0014100010907021', [-443.4, 307.5], [-438.6, 307.7], 1.15);
{
  const AG = 14.2;
  const F = [[4.95, 7.4], [8.25, 10.7], [11.45, 13.4]];
  const o = {
    goot: AG, wall: C.white, floors: F, axes: [[1.2, 1.1], [3.6, 1.1]], bays: [0, 2.4, 4.8], sill: C.whiteBand,
    win: { colour: C.frameRed, cols: 2, rows: 3 }, shop: { frame: C.frameRed, dark: C.woodD },
    outline: (s) => [[s(0), BAND[1]], [s(4.8), BAND[1]], [s(4.8), 15.7], [s(3.9), 15.7], [s(0), AG]],
  };
  const { W, L, s } = galerij('bs29-voor', g29, o);
  // erker (bovenste laag): roodbruin paneel met groen houtwerk
  k.mat('pleister').block(s(0.7), 12.3, WALL, s(4.1), 13.0, WALL + 0.55, C.pinkPanel);
  k.mat('schrijnwerk');
  k.pane(s(2.4), 13.0, 14.1, 3.2, { z: WALL + 0.5, colour: C.frameGreen, glass: C.glass, cols: 4, rows: 2, frame: 0.06, depth: 0.08 });
  k.block(s(0.7), 14.1, WALL, s(4.1), 14.25, WALL + 0.6, C.frameGreen);
  // balkonnetje met ijzeren hek op de tweede laag
  k.mat('schrijnwerk').block(s(3.0), 8.05, WALL, s(4.2), 8.2, WALL + 0.55, C.cornice);
  k.block(s(3.0), 8.2, WALL + 0.5, s(4.2), 9.0, WALL + 0.55, '262a2e');
  roofBack(L, L + W, AG + 0.1, 15.6, 6.0, C.roof, { uit: 0.3 });
  merkBord(k, 'The Society Shop', { x: s(2.4), y: 3.05, z: -1.0, w: 1.9, h: 0.3, tekst: 'THE SOCIETY SHOP', bg: '1a2540', fg: 'e8e4d8', font: 'archivo', frac: 0.5, bord: false });
}
const g29w = gevel('0014100010907021', [-444.4, 290.1], [-443.4, 307.5]);
{
  k.node('bs29-west');
  const W = g29w.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AG = 13.9;
  const F = [[4.95, 7.35], [8.3, 10.7], [11.5, 13.2]];
  const AX = [1.3, 3.9, 6.5, 12.3, 14.9]; // 9,4 = erker
  const holes = [];
  for (const c of AX) for (const f of F) holes.push(rect(s(c - 0.55), f[0], s(c + 0.55), f[1]));
  holes.push(rect(s(8.8), F[0][0], s(10.0), F[0][1]), rect(s(8.8), F[2][0], s(10.0), F[2][1]));
  // begane grond: grijze natuursteen met boogramen (rechts, bij de hoek), okergele baksteen links
  k.mat('natuursteen').slab(rect(s(4.6), 0, R, 3.9), 0, WALL, C.stone, {
    holes: [archHole(s(13.1), 0.5, s(16.3), 2.8, 0.55), archHole(s(9.9), 0.5, s(11.2), 2.7, 0.5), archHole(s(7.5), 0.5, s(8.7), 2.7, 0.5)],
  });
  k.mat('pleister').slab(rect(L, 0, s(4.6), 3.9), 0, WALL, C.tileBand, { holes: [rect(s(0.6), 0.6, s(2.0), 2.8), rect(s(2.5), 0.6, s(4.0), 2.8)] });
  k.mat('schrijnwerk');
  k.pane(s(14.7), 0.5, 2.8, 3.2, { colour: C.frameRed, glass: C.glass, cols: 3, rows: 1, frame: 0.1, arched: 0.55, transom: 2.5, z: 0.04 });
  k.pane(s(10.55), 0.5, 2.7, 1.3, { colour: C.frameRed, glass: C.glass, cols: 2, rows: 1, frame: 0.08, arched: 0.5, transom: 2.4, z: 0.04 });
  k.pane(s(8.1), 0.5, 2.7, 1.2, { colour: C.frameRed, glass: C.glass, cols: 2, rows: 1, frame: 0.08, arched: 0.5, transom: 2.4, z: 0.04 });
  k.pane(s(1.3), 0.6, 2.8, 1.4, { colour: C.frameRed, glass: C.glass, cols: 2, rows: 1, frame: 0.07, z: 0.04 });
  k.pane(s(3.25), 0.6, 2.8, 1.5, { colour: C.frameRed, glass: C.glass, cols: 2, rows: 1, frame: 0.07, z: 0.04 });
  // bovenmuur: wit geglazuurde baksteen
  k.mat('baksteen').slab(rect(L, 3.9, R, AG), 0, WALL, C.white, { holes });
  for (const c of AX) for (const f of F) {
    k.pane(s(c), f[0], f[1], 1.1, { colour: C.frameRed, glass: C.glass, cols: 2, rows: 3, frame: 0.06, bar: 0.03, z: 0.04 });
    k.mat('natuursteen').block(s(c) - 0.65, f[0] - 0.09, WALL - 0.02, s(c) + 0.65, f[0], WALL + 0.07, C.whiteBand);
  }
  // erker (erkerraam op de tweede en derde laag)
  k.mat('pleister').block(s(8.5), 7.9, WALL, s(10.3), 8.6, WALL + 0.6, C.pinkPanel);
  k.mat('schrijnwerk');
  k.pane(s(9.4), 8.6, 11.7, 1.6, { z: WALL + 0.55, colour: C.frameGreen, glass: C.glass, cols: 3, rows: 4, frame: 0.06, depth: 0.08 });
  k.block(s(8.5), 11.7, WALL, s(10.3), 11.85, WALL + 0.65, C.frameGreen);
  k.mat('natuursteen');
  for (const y of [4.8, 8.2, 11.4]) k.ledge(L, R, y, prof([[0.03, 0.06]]), C.whiteBand, { ends: true });
  k.ledge(L, R, AG, prof([[0.05, 0.1], [0.14, 0.16], [0.28, 0.12]]), C.cornice, { ends: true });
  roofBack(L, R, AG + 0.3, 15.3, 6.0, C.roof, { uit: 0.35 });
}

// ═══════════════ Brugstraat 27 (BAG 0014100010935103): okergele baksteen, drie boogramen met turquoise lijsten per laag ═══
//  Gezien: Commons 10415920 (2010, frontaal-schuin), Mapillary 989521848531460 (2020-07-08), 2889538511314051 (2020-03-20).
const g27 = gevelUit('0014100010935103', [-438.6, 307.7], [-433.5, 307.6], 1.15);
{
  const AG = 12.0;
  const { W, L, s } = galerij('bs27-voor', g27, {
    goot: AG, wall: C.ochre, floors: [[5.0, 7.3], [7.95, 10.2], [10.75, 11.6]], axes: [[0.85, 1.0], [2.55, 1.0], [4.25, 1.0]],
    bays: [0, 2.55, 5.1], win: { colour: C.teal, cols: 1, rows: 3, arched: 0.4 }, sill: C.stoneL, shop: { frame: C.wood, dark: C.woodD },
  });
  roofBack(L, L + W, AG + 0.3, 14.2, 6.0, C.roof, { uit: 0.3 });
}

// ═══════════════ Brugstraat 25 (BAG 0014100010928102): rode baksteen, drie grote ramen per laag boven de galerij ═══
//  Gezien: Mapillary 2889538511314051 en 989521848531460 (schuin, 2020); lagen en assen geschat.
const g25 = gevelUit('0014100010928102', [-433.5, 307.6], [-426.5, 307.5], 1.15);
{
  const AG = 12.2;
  const { W, L, s } = galerij('bs25-voor', g25, {
    goot: AG, wall: C.brick, floors: [[5.0, 7.4], [8.05, 10.4], [10.9, 11.7]], axes: [[1.3, 1.5], [3.5, 1.5], [5.7, 1.5]],
    bays: [0, 3.5, 7.0], win: { colour: 'a9684a', cols: 2, rows: 3 }, shop: { frame: '7e8f2f', dark: C.woodD },
  });
  roofBack(L, L + W, AG + 0.3, 14.3, 6.0, C.roof, { uit: 0.3 });
}

// ═══════════════ Brugstraat 23 (BAG 0014100010917805; Muts): rode baksteen, vier lagen, twee ramen per laag ═══
//  Gezien: Mapillary 2696098260629402 (2020-07-08, schuin); hoogte uit de BAG (15,2 m), assen en lagen geschat.
const g23 = gevelUit('0014100010917805', [-426.5, 307.5], [-421.0, 307.3], 1.15);
{
  const AG = 14.8;
  const { W, L, s } = galerij('bs23-voor', g23, {
    goot: AG, wall: C.brickD, floors: [[5.0, 7.3], [8.0, 10.3], [10.95, 13.0], [13.55, 14.3]], axes: [[1.4, 1.3], [4.1, 1.3]],
    bays: [0, 2.75, 5.5], win: { colour: 'c9bfa8', cols: 2, rows: 3 }, shop: { frame: C.wood, dark: C.woodD },
  });
  merkBord(k, 'Muts', { x: s(1.4), y: 3.05, z: -1.0, w: 1.3, h: 0.3, tekst: 'MUTS', bg: '1c1d20', fg: 'f1eee6', font: 'archivo', frac: 0.6, bord: false });
  roofBack(L, L + W, AG + 0.3, 16.6, 6.0, C.roof, { uit: 0.3 });
}

// ═══════════════ Brugstraat 28 (BAG 0014100010948983; DE Café, OSM): crème pleister met roze baksteen, drie boogramen per laag ═══
//  Schuin gezien (Mapillary 509672140380798, 162444655741280, 2020): gevel en kleuren; lagen, assen en pui geschat.
const g28 = gevel('0014100010948983', [-436.3, 318.2], [-441.3, 317.8]);
{
  k.node('bs28-voor');
  const W = g28.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AG = 13.2;
  const AX = [0.95, 2.5, 4.05];
  const F = [[4.8, 7.2], [7.9, 10.2], [10.8, 12.6]];
  const holes = [];
  for (const c of AX) for (const f of F) holes.push(archHole(s(c - 0.45), f[0], s(c + 0.45), f[1] - 0.4, 0.4));
  k.mat('baksteen').slab(rect(L, 3.9, R, AG), 0, WALL, C.pink, { holes });
  for (const c of AX) for (const f of F) {
    k.pane(s(c), f[0], f[1] - 0.4, 0.9, { colour: 'e6dcc6', glass: C.glass, cols: 1, rows: 3, frame: 0.06, z: 0.04, arched: 0.4 });
    k.mat('pleister').block(s(c) - 0.58, f[0] - 0.1, WALL - 0.02, s(c) + 0.58, f[0], WALL + 0.07, C.cream);
  }
  // hoekkwaders (crème) en kroonlijst
  k.mat('pleister');
  for (let y = 4.2; y < AG - 0.3; y += 0.7) { k.block(L, y, WALL - 0.01, L + 0.3, y + 0.35, WALL + 0.06, C.cream); k.block(R - 0.3, y + 0.35, WALL - 0.01, R, y + 0.7, WALL + 0.06, C.cream); }
  k.ledge(L - 0.03, R + 0.03, AG, prof([[0.06, 0.1], [0.16, 0.16], [0.3, 0.14]]), C.cream, { ends: true });
  roofBack(L, R, AG + 0.3, 14.8, 6.0, C.roof, { uit: 0.3 });
  // pui: lichte plint, café (OSM: DE Café) met grote ruit en deur
  k.mat('pleister').slab(rect(L, 0, R, 3.9), 0, WALL, C.cream, { holes: [rect(s(0.45), 0.5, s(3.0), 3.2), rect(s(3.4), 0.1, s(4.5), 3.2)] });
  k.mat('schrijnwerk');
  k.pane(s(1.725), 0.5, 3.2, 2.55, { z: WALL - 0.05, colour: '3a3a3c', glass: '23292c', cols: 2, frame: 0.08, transom: 2.5, top: { cols: 2 } });
  k.pane(s(3.95), 0.1, 3.2, 1.1, { z: WALL - 0.05, colour: '3a3a3c', glass: '23292c', panel: 1.0, panelColour: '3a3a3c', frame: 0.07, transom: 2.5 });
  merkBord(k, 'DE Café', { x: s(2.5), y: 3.35, z: WALL + 0.05, w: 2.0, h: 0.4, tekst: 'DE CAFÉ', bg: '2b2b2d', fg: 'e8e0d0', font: 'archivo', frac: 0.55, bordDiepte: 0.06, depth: 0.025 });
}

// ═══════════════ Brugstraat 24 (BAG 0014100010920608; RCE 18433, oudste woonhuis van Groningen) ═══
//  Gezien: Mapillary 2696098260629402 (2020-07-08, schuin) en 2889538511314051; RCE-omschrijving (hoge nissen, halve
//  bundelpijlers). Drie assen (deur + twee ramen), vier lagen, taupe pleister met gele boogomlijsting. Aantal lagen en
//  de topgevel geschat.
const g24 = gevel('0014100010920608', [-416.5, 319.8], [-424.8, 318.7]);
{
  k.node('bs24-voor');
  const W = g24.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AG = 13.6;
  const AX = [[1.55, 1.3], [4.75, 1.0], [7.1, 1.0]];
  const F = [[4.7, 7.3], [8.2, 10.8], [11.6, 13.0]];
  const holes = [];
  for (const [c, w] of AX) {
    for (const f of F) holes.push(archHole(s(c - w / 2), f[0], s(c + w / 2), f[1] - 0.45, 0.45));
  }
  k.mat('pleister').slab(rect(L, 3.9, R, AG), 0, WALL, C.taupe, { holes });
  for (const [c, w] of AX) for (const f of F) {
    k.pane(s(c), f[0], f[1] - 0.45, w, { colour: 'e8e2d0', glass: C.glass, cols: 2, rows: 4, frame: 0.06, z: 0.04, arched: 0.45 });
    // gele boogomlijsting
    k.mat('pleister');
    k.block(s(c) - w / 2 - 0.16, f[0] - 0.05, WALL, s(c) - w / 2 - 0.02, f[1] - 0.4, WALL + 0.05, C.yellow);
    k.block(s(c) + w / 2 + 0.02, f[0] - 0.05, WALL, s(c) + w / 2 + 0.16, f[1] - 0.4, WALL + 0.05, C.yellow);
    k.block(s(c) - w / 2 - 0.16, f[1] - 0.4, WALL, s(c) + w / 2 + 0.16, f[1] + 0.1, WALL + 0.05, C.yellow);
  }
  // begane grond: donkere plint, boogdeur links (geel omlijst), twee boogramen
  k.mat('pleister').slab(rect(L, 0, R, 3.9), 0, WALL, C.taupe, {
    holes: [archHole(s(0.85), 0.1, s(2.25), 2.6, 0.7), archHole(s(4.2), 0.55, s(5.3), 2.6, 0.45), archHole(s(6.55), 0.55, s(7.65), 2.6, 0.45)],
  });
  k.mat('schrijnwerk');
  k.pane(s(1.55), 0.1, 2.6, 1.4, { z: WALL - 0.05, colour: '1f1d1b', glass: '1c2428', panel: 1.2, panelColour: '1f1d1b', frame: 0.08, arched: 0.7, transom: 2.55 });
  k.pane(s(4.75), 0.55, 2.6, 1.1, { z: WALL - 0.05, colour: 'e8e2d0', glass: C.glass, cols: 2, rows: 3, frame: 0.06, arched: 0.45 });
  k.pane(s(7.1), 0.55, 2.6, 1.1, { z: WALL - 0.05, colour: 'e8e2d0', glass: C.glass, cols: 2, rows: 3, frame: 0.06, arched: 0.45 });
  k.mat('pleister');
  k.block(s(0.65), 0.1, WALL, s(0.8), 3.0, WALL + 0.07, C.yellow); k.block(s(2.3), 0.1, WALL, s(2.45), 3.0, WALL + 0.07, C.yellow);
  k.block(s(0.65), 3.0, WALL, s(2.45), 3.15, WALL + 0.07, C.yellow);
  k.block(s(0), 0, WALL - 0.01, s(W), 0.5, WALL + 0.04, '3a3836'); // zwarte plint
  // lijsten
  k.mat('natuursteen');
  k.ledge(L, R, 3.9, prof([[0.05, 0.08], [0.1, 0.12]]), 'a6a196', { ends: true });
  k.ledge(L - 0.03, R + 0.03, AG, prof([[0.06, 0.1], [0.18, 0.16], [0.34, 0.14]]), 'b9b2a2', { ends: true });
  k.mat('dak');
  roofBack(L, R, AG + 0.3, 17.4, 8.0, C.roof, { uit: 0.3 });
}

const delen = [
  { knoop: 'bs29-voor', bag: '0014100010907021', gevel: g29 }, { knoop: 'bs29-west', bag: '0014100010907021', gevel: g29w },
  { knoop: 'bs27-voor', bag: '0014100010935103', gevel: g27 }, { knoop: 'bs25-voor', bag: '0014100010928102', gevel: g25 },
  { knoop: 'bs23-voor', bag: '0014100010917805', gevel: g23 }, { knoop: 'bs28-voor', bag: '0014100010948983', gevel: g28 },
  { knoop: 'bs24-voor', bag: '0014100010920608', gevel: g24 },
];
save('brugstraat-4', k, delen, { bron: 'docs/panden/brugstraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'normaal', d.gevel.normaal.map((v) => v.toFixed(3)).join(','));
