// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Donkersgang, plak 1: Donkersgang 3-3b (rood geverfd huis met dakkapel), Donkersgang 5 (pakhuisgevel 1713, gemeentelijk monument),
// Gelkingestraat 46 (Gelkingehof: voorgevel aan de Gelkingestraat en de bakstenen noordgevel), Gelkingestraat 42 (RGB Bar, rode bakstenen voorgevel).
// Zie docs/panden/donkersgang-1.md. Bakken: node scripts/bake/donkersgang-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten. s = afstand vanaf de linkerhoek.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, letters } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

const gDg3 = gevel('0014100010918478', [169.5, 261.8], [175.2, 259.2]);
const gDg5 = gevel('0014100010925583', [175.2, 259.2], [182.7, 255.8]);
const gGk46 = gevel('0014100010909222', [164.4, 285], [159.9, 275.3]);
const gGk46n = gevel('0014100010909222', [159.9, 275.3], [186.8, 263.2]);
const gGk42 = gevel('0014100010939084', [155.5, 265.8], [153.2, 261.3]);

// ── Donkersgang 3, 3a, 3b (BAG 0014100010918478, 6,3 m, 9,76 m): rood geverfde baksteen, cr\u00e8me omlijstingen en houten kroonlijst met
//    consoles, dakkapel met houten bekleding, dubbele zwarte garagedeur links, raam en voordeur rechts, drie ramen (2×3 ruiten) op de
//    verdieping. Gezien (Commons 'Donkersgang 3-3b.jpg', Hardscarf 2017-03-22, CC BY-SA 4.0); hoogtes geschat (schuine foto). ──
{
  k.node('dg3-voor');
  const W = gDg3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a2c1e', cream: 'ece4cb', frame: '25292c', glass: '262c30', door: '17181a', roof: '4f5846', wood: 'b9b49c', sill: '5b5f66' };
  const CB = 7.45;
  // verdieping: drie ramen (u = 1.33, 3.52, 5.33) 2×3 ruiten
  const UP = [[1.33, 1.5], [3.55, 1.2], [5.35, 1.05]];
  const holes = UP.map(([u, w]) => rect(s(u) - w / 2, 4.45, s(u) + w / 2, 7.0));
  holes.push(rect(s(4.45) - 0.45, 1.5, s(4.45) + 0.45, 3.15)); // raam begane grond
  holes.push(rect(s(5.8) - 0.33, 0.12, s(5.8) + 0.33, 2.95)); // voordeur
  k.mat('baksteen').slab(rect(L, 0, R, CB), 0, WALL, C.brick, { holes });
  for (const [u, w] of UP) {
    k.pane(s(u), 4.45, 7.0, w, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.04 });
    k.mat('pleister').block(s(u) - w / 2 - 0.12, 4.45, 0, s(u) - w / 2 - 0.0, 7.2, WALL + 0.045, C.cream);
    k.block(s(u) + w / 2, 4.45, 0, s(u) + w / 2 + 0.12, 7.2, WALL + 0.045, C.cream);
    k.block(s(u) - w / 2 - 0.12, 7.0, 0, s(u) + w / 2 + 0.12, 7.2, WALL + 0.045, C.cream);
    k.mat('natuursteen').block(s(u) - w / 2 - 0.1, 4.33, 0, s(u) + w / 2 + 0.1, 4.45, WALL + 0.1, C.sill);
  }
  k.pane(s(4.45), 1.5, 3.15, 0.9, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.04 });
  k.mat('pleister').block(s(4.45) - 0.55, 1.5, 0, s(4.45) - 0.45, 3.3, WALL + 0.045, C.cream);
  k.block(s(4.45) + 0.45, 1.5, 0, s(4.45) + 0.55, 3.3, WALL + 0.045, C.cream);
  k.block(s(4.45) - 0.55, 3.15, 0, s(4.45) + 0.55, 3.3, WALL + 0.045, C.cream);
  k.mat('natuursteen').block(s(4.45) - 0.55, 1.38, 0, s(4.45) + 0.55, 1.5, WALL + 0.1, C.sill);
  // voordeur met bovenlicht in cr\u00e8me omlijsting
  k.pane(s(5.8), 0.12, 2.95, 0.66, { colour: C.door, glass: '1d2326', frame: 0.06, panel: 2.1, panelColour: C.door, transom: 2.15, cols: 1, rows: 1 });
  k.mat('pleister').block(s(5.8) - 0.43, 0, 0, s(5.8) - 0.33, 3.1, WALL + 0.045, C.cream);
  k.block(s(5.8) + 0.33, 0, 0, s(5.8) + 0.43, 3.1, WALL + 0.045, C.cream);
  k.block(s(5.8) - 0.43, 2.95, 0, s(5.8) + 0.43, 3.1, WALL + 0.045, C.cream);
  // dubbele garagedeur: cr\u00e8me omlijsting, zwarte vleugels met drie rijen ruiten
  k.mat('schrijnwerk');
  k.block(s(0.42), 0, 0, s(0.58), 3.62, WALL + 0.05, C.cream);
  k.block(s(2.85), 0, 0, s(3.05), 3.62, WALL + 0.05, C.cream);
  k.block(s(0.42), 3.45, 0, s(3.05), 3.62, WALL + 0.05, C.cream);
  for (const [a, b] of [[0.58, 1.72], [1.76, 2.85]]) {
    k.pane((s(a) + s(b)) / 2, 0.08, 3.45, b - a, { z: WALL - 0.02, colour: C.door, glass: '3a4044', cols: 2, rows: 3, transom: 2.6, frame: 0.08, panel: 0.9, panelColour: C.door });
  }
  k.mat('natuursteen').block(s(0.4), 0, 0, s(3.07), 0.1, WALL + 0.08, C.sill);
  // kroonlijst (houten, cr\u00e8me) met drie consoles
  k.mat('pleister').ledge(L - 0.12, R + 0.12, CB, prof([[0.12, 0.08], [0.25, 0.18], [0.35, 0.3]]), C.cream);
  for (const u of [0.65, 2.6, 4.45]) k.block(s(u) - 0.07, CB - 0.45, 0, s(u) + 0.07, CB, WALL + 0.12, C.cream);
  // dakkapel (houten bekleding), boven de middelste travee
  k.mat('schrijnwerk');
  k.block(s(2.6), CB + 0.15, -1.9, s(4.35), 9.55, WALL + 0.05, C.wood);
  k.pane(s(3.48), CB + 0.55, 9.1, 0.9, { z: WALL + 0.06, colour: C.cream, glass: C.glass, cols: 2, rows: 2, frame: 0.07 });
  k.mat('pleister').block(s(2.6) - 0.12, 9.5, -1.9, s(4.35) + 0.12, 9.68, WALL + 0.22, C.cream);
  roofBack(L, R, CB + 0.15, 10.2, 4.0, C.roof);
}

// ── Donkersgang 5 (BAG 0014100010925583, 8,2 m, gemeentelijk monument, 1713): pakhuisgevel van donkere baksteen met witte randen: steile
//    topgevel, grote dubbele laaddeur met drie luiken boven elkaar in een wit kozijn, twee lage deuren, kleine vensters en vier boogvensters,
//    opschriften op de baksteen. Gezien (Commons 'Donkersgang 5 2014.JPG', BenS 2014-05-16, CC BY-SA 3.0 nl; frontaal). ──
{
  k.node('dg5-voor');
  const W = gDg5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '3f2219', white: 'efece2', black: '16161a', glass: '111111', roof: '48413a', text: 'cfc9b8' };
  const EV = 5.2, AP = 9.9, XA = s(4.2);
  const holes = [
    rect(s(0.3), 0.12, s(1.42), 1.95), rect(s(6.98), 0.12, s(7.96), 1.95), // lage deuren
    rect(s(1.95), 1.56, s(2.62), 2.43), rect(s(5.9), 1.56, s(6.5), 2.43),   // kleine ramen begane grond
    rect(s(1.98), 3.7, s(2.64), 4.5), rect(s(5.87), 3.65, s(6.46), 4.45),   // ramen eerste verdieping
  ];
  for (const [u, y] of [[2.88, 5.7], [5.64, 5.62], [3.2, 7.05], [5.33, 7.1]]) holes.push([[s(u) - 0.17, y], [s(u) + 0.17, y], ...k.roundTop(s(u), y + 0.38, 0.34, { rise: 0.18 }).slice(0, -1).reverse().slice(0)]);
  k.mat('baksteen').slab([[L, 0], [R, 0], [R, EV], [XA, AP], [L, EV]], 0, WALL, C.brick, { holes });
  // ramen
  for (const [a, b, y0, y1] of [[1.95, 2.62, 1.56, 2.43], [5.9, 6.5, 1.56, 2.43], [1.98, 2.64, 3.7, 4.5], [5.87, 6.46, 3.65, 4.45]]) {
    k.pane(s((a + b) / 2), y0, y1, b - a, { colour: '3a3530', glass: C.glass, cols: 2, rows: 2, frame: 0.06, bar: 0.03 });
  }
  for (const [u, y] of [[2.88, 5.7], [5.64, 5.62], [3.2, 7.05], [5.33, 7.1]]) k.pane(s(u), y, y + 0.38, 0.34, { colour: '2c2622', glass: C.glass, frame: 0.04, arched: 0.18 });
  // lage deuren: witte omlijsting, zwarte deur
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.3, 1.42], [6.98, 7.96]]) {
    k.block(s(a), 0.0, 0, s(a) + 0.1, 2.05, WALL + 0.05, C.white);
    k.block(s(b) - 0.1, 0.0, 0, s(b), 2.05, WALL + 0.05, C.white);
    k.block(s(a), 1.95, 0, s(b), 2.05, WALL + 0.05, C.white);
    k.block(s(a) + 0.1, 0.0, WALL - 0.02, s(b) - 0.1, 1.95, WALL + 0.02, C.black);
  }
  // grote laaddeur met wit kozijn en drie luiken erboven
  k.block(s(3.05), 0, 0, s(3.2), 2.78, WALL + 0.06, C.white);
  k.block(s(5.3), 0, 0, s(5.45), 2.78, WALL + 0.06, C.white);
  k.block(s(3.05), 2.6, 0, s(5.45), 2.78, WALL + 0.06, C.white);
  k.block(s(3.2), 0.0, WALL - 0.02, s(5.3), 2.6, WALL + 0.03, C.black);
  k.block(s(4.24) - 0.025, 0.0, WALL + 0.03, s(4.24) + 0.025, 2.6, WALL + 0.045, '2a2a2e'); // naad tussen de vleugels
  k.block(s(3.72), 2.78, 0, s(3.84), 8.4, WALL + 0.06, C.white);
  k.block(s(4.74), 2.78, 0, s(4.86), 8.4, WALL + 0.06, C.white);
  k.block(s(3.72), 8.28, 0, s(4.86), 8.4, WALL + 0.06, C.white);
  for (const [y0, y1] of [[2.78, 4.55], [4.65, 6.45], [6.55, 8.28]]) {
    k.block(s(3.84), y0, WALL - 0.02, s(4.74), y1, WALL + 0.03, C.black);
    k.block(s(3.84), y1 - 0.06, 0, s(4.74), y1, WALL + 0.06, C.white); // dorpel
  }
  // witte windborden langs de topgevel
  k.mat('pleister');
  k.ledgeAlong(L - 0.1, EV - 0.05, XA, AP + 0.04, prof([[0.1, 0.07], [0.22, 0.15]]), C.white);
  k.ledgeAlong(XA, AP + 0.04, R + 0.1, EV - 0.05, prof([[0.1, 0.07], [0.22, 0.15]]), C.white);
  // opschriften (verweerde witte verf op de baksteen)
  k.mat('pleister');
  letters(k, 'KACHELS', s(2.0), 3.55, WALL, 2.3, 0.2, { font: 'archivo', colour: C.text, depth: 0.012 });
  letters(k, 'FORNUIZEN', s(2.0), 3.25, WALL, 2.3, 0.2, { font: 'archivo', colour: C.text, depth: 0.012 });
  letters(k, 'KOOKPOTTEN', s(6.45), 3.55, WALL, 2.5, 0.2, { font: 'archivo', colour: C.text, depth: 0.012 });
  letters(k, 'HUISHOUDELIJKE ARTIKELEN', s(6.45), 3.25, WALL, 2.85, 0.2, { font: 'archivo', colour: C.text, depth: 0.012 });
  // muurankers
  k.mat('ijzer');
  for (const [u, y] of [[0.5, 3.9], [2.2, 3.4], [2.9, 5.2], [5.7, 5.2], [6.2, 3.4], [7.6, 3.9], [1.2, 5.0], [7.1, 5.0]]) k.block(s(u) - 0.02, y, WALL, s(u) + 0.02, y + 0.55, WALL + 0.035, '121214');
  // steile pannendaken achter de gevel (nok loodrecht op de gevel)
  const ROOF = '4a443d', D = 8.2;
  k.mat('dak').add([[L - 0.14, EV - 0.05, WALL + 0.12], [XA, AP + 0.04, WALL + 0.12], [XA, AP + 0.04, -D], [L - 0.14, EV - 0.05, -D]], [[0, 1, 2, 3]], ROOF);
  k.add([[XA, AP + 0.04, WALL + 0.12], [R + 0.14, EV - 0.05, WALL + 0.12], [R + 0.14, EV - 0.05, -D], [XA, AP + 0.04, -D]], [[0, 1, 2, 3]], ROOF);
}

// ── Gelkingestraat 46 (BAG 0014100010909222, voorgevel 10,7 m, 13,34 m): lichtgroen gestuct (pleister), drie lagen, limoengroene houten
//    kozijnen en kroonlijst, erker op de eerste verdieping, zwarte pui met glazen etalage, gele deuren; opschrift GELKINGE HOF (2020) in het raam.
//    Gezien (Commons 'Gelkingestraat 46 (1) en (2)', Hardscarf 2014-03-02, CC BY-SA 3.0 nl; Mapillary 477359126863193, 843922209809404, 181026100584997 uit 2020). ──
{
  k.node('gk46-voor');
  const W = gGk46.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'dbe5c4', lime: '8fae38', glass: '2a3434', black: '211d1b', granite: '1f1f21', yellow: 'd9b323', cornice: 'a3bf4a', roof: '7d4332' };
  const CB = 10.75;
  const F1 = [[2.35, 1.45], [9.3, 1.25]], F2 = [[1.9, 1.3], [4.35, 1.25], [6.65, 1.2], [8.95, 1.1]];
  const holes = [];
  for (const [u, w] of F1) holes.push(rect(s(u) - w / 2, 4.75, s(u) + w / 2, 7.45));
  holes.push(rect(s(6.0) - 1.3, 4.75, s(6.0) + 1.3, 7.45)); // erker
  for (const [u, w] of F2) holes.push(rect(s(u) - w / 2, 8.5, s(u) + w / 2, 10.1));
  k.mat('pleister').slab(rect(L, 4.2, R, CB), 0, WALL, C.wall, { holes });
  for (const [u, w] of F1) k.pane(s(u), 4.75, 7.45, w, { colour: C.lime, glass: C.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.04, transom: 6.55, top: { cols: 2, rows: 1 } });
  for (const [u, w] of F2) k.pane(s(u), 8.5, 10.1, w, { colour: C.lime, glass: C.glass, cols: 2, rows: 3, frame: 0.06, bar: 0.035 });
  // erker: drie vlakken, 0,45 m vooruit, onderkant en bovenkant limoengroen
  k.mat('schrijnwerk');
  const BX = s(6.0);
  k.block(BX - 1.5, 4.5, 0, BX + 1.5, 4.75, WALL + 0.5, C.lime);
  k.block(BX - 1.5, 7.45, 0, BX + 1.5, 7.62, WALL + 0.5, C.lime);
  k.pane(BX, 4.78, 7.45, 1.9, { z: WALL + 0.42, colour: C.lime, glass: C.glass, cols: 2, rows: 1, frame: 0.07, transom: 6.55, top: { cols: 2, rows: 1 } });
  k.at({ x: BX - 0.95, z: WALL + 0.42, yaw: 0.65 }, () => k.pane(-0.45, 4.78, 7.45, 0.9, { z: 0, colour: C.lime, glass: C.glass, rows: 1, frame: 0.07, transom: 6.55 }));
  k.at({ x: BX + 0.95, z: WALL + 0.42, yaw: -0.65 }, () => k.pane(0.45, 4.78, 7.45, 0.9, { z: 0, colour: C.lime, glass: C.glass, rows: 1, frame: 0.07, transom: 6.55 }));
  // zwarte pui: bovenregel, graniet hoekpijlers, glazen etalage, twee gele deuren
  k.mat('schrijnwerk');
  k.block(L, 3.55, 0, R, 4.2, WALL + 0.14, C.black);
  k.block(L, 0.0, 0, L + 0.5, 3.55, WALL + 0.12, C.granite);
  k.block(R - 0.5, 0.0, 0, R, 3.55, WALL + 0.12, C.granite);
  k.pane(s(0.9), 0.3, 3.4, 0.7, { z: WALL, colour: C.yellow, glass: '37332a', frame: 0.08, panel: 1.0, panelColour: C.yellow });
  k.pane(s(9.45), 0.3, 3.4, 1.0, { z: WALL, colour: C.yellow, glass: '37332a', frame: 0.08, panel: 1.2, panelColour: C.yellow });
  for (const [a, b] of [[1.4, 4.3], [4.35, 7.2], [7.25, 8.85]]) k.pane(s((a + b) / 2), 0.35, 3.45, b - a, { z: WALL - 0.02, colour: C.black, glass: '2d3736', cols: 1, rows: 1, frame: 0.07, transom: 3.0 });
  k.mat('neon');
  letters(k, 'GELKINGE', s(5.8), 2.05, WALL + 0.02, 2.0, 0.42, { font: 'archivoBlack', colour: 'e7c425', depth: 0.012 });
  letters(k, 'HOF', s(5.8), 1.55, WALL + 0.02, 1.0, 0.42, { font: 'archivoBlack', colour: 'e7c425', depth: 0.012 });
  // kroonlijst
  k.mat('pleister').ledge(L - 0.1, R + 0.1, CB, prof([[0.15, 0.1], [0.28, 0.24], [0.4, 0.4], [0.55, 0.58]]), C.cornice);
  k.block(L - 0.05, CB + 0.05, 0, R + 0.05, CB + 0.55, WALL + 0.1, C.cornice);
  roofBack(L, R, CB + 0.55, 13.34, 5.3, C.roof);
}

// ── Gelkingestraat 46, noordgevel (29,5 m): kale, verweerde bakstenen zijgevel aan het gat naast de pui (in 2014 braakliggend); onderaan
//    afgebladderd stucwerk, lange muurankers, witte goot. Gezien (Commons 'Gelkingestraat 46 (1)', 2014); het achterste deel is geschat. ──
{
  k.node('gk46-noord');
  const W = gGk46n.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6b3a2e', plaster: 'b4afa3', gutter: 'ece7dc', roof: '8a4a37' };
  // gezien vanaf de straat is de gevel gespiegeld: x loopt van de straatkant (rechts, hier u = W) naar achteren; we nemen u vanaf de linkerhoek van de gevel (achterkant)
  const EV = 10.75;
  k.mat('baksteen').slab(rect(L, 3.2, R, EV), 0, WALL, C.brick);
  k.mat('pleister').slab(rect(L, 0, R, 3.2), 0, WALL, C.plaster);
  k.mat('ijzer');
  for (const u of [W - 1.0, W - 2.3, W - 3.9, W - 5.2, W - 6.9, W - 8.4, W - 10.0, W - 11.6, W - 13.1]) {
    const y = 5.0 + ((u * 7.3) % 1.6);
    k.block(s(u) - 0.025, y, WALL, s(u) + 0.025, y + 2.4 + ((u * 3.1) % 1.0), WALL + 0.035, '16161a');
  }
  k.mat('pleister').ledge(L - 0.05, R + 0.05, EV, prof([[0.1, 0.1], [0.2, 0.18]]), C.gutter);
  roofBack(L, R, EV + 0.1, 13.34, 5.5, C.roof);
}

// ── Gelkingestraat 42 (BAG 0014100010939084, voorgevel 5,05 m, 12,35 m; RGB Bar): oranjerode baksteen, vier lagen, begane grond met glazen deur
//    en raam met 'BAR SILENT DISCO' in kleurige letters, zwart granieten plint, beige kozijnen, balkon met witte balustrade op de tweede laag. Gezien
//    (Mapillary 293466838923119 en 298475188439067, 2020; schuin, de bovenste lagen en de rechterrand zijn geschat). ──
{
  k.node('gk42-voor');
  const W = gGk42.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a2f20', frame: 'd8c795', glass: '2a3236', granite: '222224', white: 'efece6', dark: '3b3a3a' };
  const CB = 12.0;
  const holes = [rect(s(0.55), 5.0, s(2.45), 7.1), rect(s(3.4), 5.0, s(4.45), 7.1), rect(s(0.55), 8.1, s(2.45), 10.0), rect(s(3.4), 8.1, s(4.45), 10.0), rect(s(0.55), 10.8, s(2.45), 11.7), rect(s(3.4), 10.8, s(4.45), 11.7)];
  k.mat('baksteen').slab(rect(L, 4.0, R, CB), 0, WALL, C.brick, { holes });
  for (const [x0, x1, y0, y1] of [[0.55, 2.45, 5.0, 7.1], [3.4, 4.45, 5.0, 7.1], [0.55, 2.45, 8.1, 10.0], [3.4, 4.45, 8.1, 10.0], [0.55, 2.45, 10.8, 11.7], [3.4, 4.45, 10.8, 11.7]]) {
    k.pane(s((x0 + x1) / 2), y0, y1, x1 - x0, { colour: C.frame, glass: C.glass, cols: x1 - x0 > 1.5 ? 2 : 1, rows: 1, frame: 0.07 });
  }
  // balkon met witte balustrade op de tweede laag
  k.mat('schrijnwerk');
  k.block(s(0.45), 7.55, 0, s(2.55), 7.7, WALL + 0.6, C.dark);
  k.block(s(0.45), 7.7, WALL + 0.55, s(2.55), 8.1, WALL + 0.6, C.white);
  // begane grond: zwarte granieten plint en pui met glas
  k.block(L, 0, 0, s(0.3), 4.0, WALL + 0.06, C.granite);
  k.block(s(4.2), 0, 0, R, 4.0, WALL + 0.06, C.granite);
  k.pane(s(1.3), 0.3, 3.7, 1.9, { z: WALL - 0.02, colour: '1d1f20', glass: '1b2a28', cols: 1, rows: 1, frame: 0.08, transom: 3.0 });
  k.pane(s(3.3), 0.4, 3.6, 1.4, { z: WALL - 0.02, colour: '1d1f20', glass: '1b2a28', cols: 1, frame: 0.08 });
  k.block(L, 3.7, 0, R, 4.0, WALL + 0.12, C.white); // luifelrand
  k.mat('neon');
  letters(k, 'B', s(0.85), 2.2, WALL + 0.02, 0.45, 0.7, { font: 'archivoBlack', colour: '2a9d5c', depth: 0.012 });
  letters(k, 'A', s(1.3), 2.2, WALL + 0.02, 0.5, 0.7, { font: 'archivoBlack', colour: '36a853', depth: 0.012 });
  letters(k, 'R', s(1.75), 2.2, WALL + 0.02, 0.45, 0.7, { font: 'archivoBlack', colour: '2f6fd0', depth: 0.012 });
  letters(k, 'SILENT DISCO', s(1.3), 1.6, WALL + 0.02, 1.5, 0.18, { font: 'archivo', colour: 'f2f2f2', depth: 0.01 });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, CB, prof([[0.1, 0.08], [0.2, 0.16]]), C.white);
  roofBack(L, R, CB + 0.1, 13.2, 4.0, '6f3d2c');
}

save('donkersgang-1', k, [
  { knoop: 'dg3-voor', bag: '0014100010918478', gevel: gDg3 },
  { knoop: 'dg5-voor', bag: '0014100010925583', gevel: gDg5 },
  { knoop: 'gk46-voor', bag: '0014100010909222', gevel: gGk46 },
  { knoop: 'gk46-noord', bag: '0014100010909222', gevel: gGk46n },
  { knoop: 'gk42-voor', bag: '0014100010939084', gevel: gGk42 },
], { bron: 'docs/panden/donkersgang-1.md', append: true });
for (const [n, g] of Object.entries({ gDg3, gDg5, gGk46, gGk46n, gGk42 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
