// Proces naar leuven.site (zie docs/panden.md). Peperstraat, plak 4: westwand (noord → zuid) 27 (Pitchers Bar), 29 (Copas),
// 31 (voormalig Sunny Beach), 33/35, 37/39; oostwand: Peperstraat 22 (Pepergasthuis): het poortje van 1640 met de bekroning van
// 1743 (`pe22a-voor`) en de lange gepleisterde westgevel met vierkante ramen (`pe22b-voor`).
// Bronnen en gezien-vs-geschat: docs/panden/peperstraat-4.md. Bakken: node scripts/bake/peperstraat-4.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters, ovaal } from './merk.mjs';
import { WALL, rect, prof, roofBack, lijstgevel, archHole } from './peperstraatKit.mjs';

const k = createKit();
await loadMerkFonts();

// ── Peperstraat 27 (BAG 0014100010913561; RCE 18663, 1750; Pitchers Bar, OSM 2026-03): GESCHAT (geen beeld): gepleisterde
//    lijstgevel met twee lagen zesruitsvensters, zwarte clubpui. ──
const g27 = gevel('0014100010913561', [302.2, 221.0], [299.9, 214.4]);
{
  k.node('pe27-voor');
  const W = g27.breedte, L = -W / 2, s = (v) => L + v;
  const GR = 3.6;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, '1f1f22', { holes: [rect(s(0.6), 0.1, s(1.8), 2.7), rect(s(2.5), 0.9, s(6.3), 2.8)] });
  k.mat('schrijnwerk');
  k.pane(s(1.2), 0.1, 2.7, 1.2, { z: WALL - 0.05, colour: '15151a', glass: '101214', panel: 1.5, panelColour: '15151a', frame: 0.08 });
  k.pane(s(4.4), 0.9, 2.8, 3.8, { z: WALL - 0.05, colour: '15151a', glass: '1d2326', cols: 3, frame: 0.09 });
  lijstgevel(k, { g: g27, mat: 'pleister', wall: 'cfc6b0', CORN: 8.9, ground: { y0: GR }, floors: [[4.2, 6.5], [7.0, 8.4]], axes: [[0.7, 2.3], [3.0, 4.6], [5.3, 6.4]], win: { colour: 'f2eee2', cols: 2, rows: 3 }, bandY: GR, sill: 'e6e0cf', corn: 'eee8d8' });
  merkBord(k, 'Pitchers Bar', { x: s(4.4), y: 2.95, z: WALL + 0.02, w: 3.6, h: 0.5, tekst: 'Pitchers Bar', bg: '15151a', fg: 'f4f1e4', font: 'archivoBlack', frac: 0.6, bordDiepte: 0.08, depth: 0.025 });
}

// ── Peperstraat 29 (BAG 0014100010906611; Copas, OSM 2026-03): SCHUIN gezien (Mapillary 928079971259203 en 1607948659396688,
//    2018-09-04, schaduw): hoge donkerrode baksteengevel (4 lagen), onderpui van donker houtwerk met crème panelen, rode
//    letters COPAS, rood-wit rond uithangbord. Kleur gemeten in schaduw (teruggerekend); assen en lagen geschat. ──
const g29 = gevel('0014100010906611', [306.5, 233.5], [303.8, 225.7]);
{
  k.node('pe29-voor');
  const W = g29.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wood: '4a2a24', cream: 'd9cdb4', glass: '1a1c1e' };
  const GR = 3.9;
  k.mat('schrijnwerk').slab(rect(L, 0, R, GR), 0, WALL, C.wood, { holes: [rect(s(0.7), 0.4, s(2.5), 3.1), rect(s(3.0), 0.4, s(5.0), 3.1), rect(s(5.5), 0.1, s(7.2), 3.1)] });
  k.pane(s(1.6), 0.4, 3.1, 1.8, { z: WALL - 0.05, colour: C.wood, glass: C.cream, frame: 0.09, transom: 2.3 });
  k.pane(s(4.0), 0.4, 3.1, 2.0, { z: WALL - 0.05, colour: C.wood, glass: C.cream, frame: 0.09, transom: 2.3 });
  k.pane(s(6.35), 0.1, 3.1, 1.7, { z: WALL - 0.05, colour: C.wood, glass: C.glass, panel: 1.4, panelColour: C.wood, frame: 0.09, transom: 2.4 });
  lijstgevel(k, { g: g29, mat: 'baksteen', wall: '7b6260', CORN: 13.2, ground: { y0: GR }, floors: [[4.5, 6.8], [7.6, 9.9], [10.6, 12.4]], axes: [[0.8, 2.2], [3.4, 4.8], [6.0, 7.4]], win: { colour: 'f1eee6', cols: 2, rows: 2 }, bandY: GR, sill: 'cfc9bc', corn: 'cfc9bc' });
  merkBord(k, 'Copas', { x: s(4.0), y: 3.2, z: WALL + 0.02, w: 2.4, h: 0.55, tekst: 'Copas', bg: '2b1714', fg: 'e0403a', font: 'pacifico', frac: 0.7, bordDiepte: 0.08, depth: 0.03 });
}

// ── Peperstraat 31 (BAG 0014100010913562; Sunny Beach, OSM 2026-08 'disused'): SCHUIN gezien (Mapillary 1607948659396688,
//    2018-09-04): donkerblauw geschilderde baksteen met twee hoge boogramen (crème kozijn, turkoois boogje) en een deur rechts,
//    boven een turkooisgroene band wit geschilderde baksteen. Naambord niet nagebouwd (zaak gesloten). Bovenlagen geschat. ──
const g31 = gevel('0014100010913562', [309.4, 242.2], [306.3, 233.5]);
{
  k.node('pe31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { navy: '41444b', white: 'e8e6df', teal: '3fb2a6', cream: 'f1eee2', glass: '1a2024' };
  const NV = 6.0;
  k.mat('baksteen').slab(rect(L, 0, R, NV), 0, WALL, C.navy, { holes: [archHole(s(0.9), 1.0, s(2.5), 3.4, 0.7), archHole(s(3.4), 1.0, s(5.0), 3.4, 0.7), rect(s(6.2), 0.1, s(7.4), 3.3)] });
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.9, 2.5], [3.4, 5.0]]) {
    k.pane((s(a) + s(b)) / 2, 1.0, 3.4, b - a, { colour: C.cream, glass: C.glass, cols: 2, transom: 2.6, top: { cols: 2 }, frame: 0.07, arched: 0.7 });
  }
  k.pane(s(6.8), 0.1, 3.3, 1.2, { z: WALL - 0.05, colour: C.cream, glass: C.glass, panel: 1.3, panelColour: '2a2a30', frame: 0.07, transom: 2.5 });
  k.mat('pleister').slab(rect(L, NV, R, 9.6), 0, WALL, C.white, { holes: [rect(s(1.0), 6.8, s(2.4), 8.9), rect(s(3.5), 6.8, s(4.9), 8.9), rect(s(6.0), 6.8, s(7.4), 8.9)] });
  k.mat('schrijnwerk');
  for (const c of [1.7, 4.2, 6.7]) k.pane(s(c), 6.8, 8.9, 1.4, { colour: C.cream, glass: C.glass, cols: 2, rows: 1, transom: 8.2, top: { cols: 2 }, frame: 0.06 });
  k.mat('pleister');
  k.block(L, NV - 0.02, WALL, R, NV + 0.18, WALL + 0.04, C.teal, { skip: ['back'] });
  k.block(L, NV + 0.38, WALL, R, NV + 0.58, WALL + 0.04, C.teal, { skip: ['back'] });
  k.mat('natuursteen').ledge(L, R, 9.6, prof([[0.05, 0.1], [0.16, 0.16], [0.3, 0.12]]), 'e6e1d3', { ends: true });
  roofBack(k, L, R, 9.9, 12.0, 6.0, '46494e', { uit: 0.35 });
}

// ── Peperstraat 33/35 (BAG 0014100010916213; 1899): SCHUIN gezien (Mapillary 1607948659396688, 2018-09-04): wit geschilderde
//    baksteen met twee turkooisgroene banden boven een donkerblauwe plint (1,9 m), gekleurd affiche Sunny Beach. Indeling,
//    ramen en top GESCHAT (de rest van de gevel valt buiten beeld). ──
const g33 = gevel('0014100010916213', [312.8, 254.8], [309.4, 242.2]);
{
  k.node('pe33-voor');
  const W = g33.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { navy: '41444b', white: 'e8e6df', teal: '3fb2a6', cream: 'f1eee2', glass: '1a2024' };
  const AXES = [[0.9, 2.3], [3.6, 5.0], [6.1, 7.5], [8.6, 10.0], [11.1, 12.3]];
  const holes = [...AXES.map(([a, b]) => rect(s(a), 2.2, s(b), 3.6)), ...AXES.flatMap(([a, b]) => [rect(s(a), 4.6, s(b), 6.8), rect(s(a), 7.6, s(b), 9.6)])];
  k.mat('baksteen').slab(rect(L, 0, R, 10.4), 0, WALL, C.white, { holes });
  k.mat('schrijnwerk');
  for (const [a, b] of AXES) {
    k.pane(s((a + b) / 2), 2.2, 3.6, b - a, { colour: C.cream, glass: C.glass, cols: 2, rows: 1, frame: 0.06 });
    k.pane(s((a + b) / 2), 4.6, 6.8, b - a, { colour: C.cream, glass: C.glass, cols: 2, rows: 1, transom: 6.0, top: { cols: 2 }, frame: 0.06 });
    k.pane(s((a + b) / 2), 7.6, 9.6, b - a, { colour: C.cream, glass: C.glass, cols: 2, rows: 1, transom: 8.9, top: { cols: 2 }, frame: 0.06 });
  }
  k.mat('baksteen').block(L - 0.02, 0, WALL, R + 0.02, 1.9, WALL + 0.07, C.navy, { skip: ['back'] });
  k.block(L, 1.9, WALL, R, 2.08, WALL + 0.04, C.teal, { skip: ['back'] });
  k.block(L, 3.75, WALL, R, 3.95, WALL + 0.04, C.teal, { skip: ['back'] });
  k.block(L, 4.05, WALL, R, 4.2, WALL + 0.04, C.teal, { skip: ['back'] });
  k.mat('natuursteen').ledge(L, R, 10.4, prof([[0.05, 0.1], [0.16, 0.16], [0.3, 0.12]]), 'e6e1d3', { ends: true });
  roofBack(k, L, R, 10.7, 13.0, 6.0, '5a4a44', { uit: 0.35 });
}

// ── Peperstraat 37/39 (BAG 0014100010948968; 1954): GESCHAT (geen beeld): lage baksteenbouw van twee lagen met platte lijst en
//    donkere pui. ──
const g37 = gevel('0014100010948968', [315.2, 263.6], [312.8, 254.8]);
{
  k.node('pe37-voor');
  const W = g37.breedte, L = -W / 2, s = (v) => L + v;
  const GR = 3.2;
  k.mat('pleister').slab(rect(L, 0, W / 2, GR), 0, WALL, '2a2a2e', { holes: [rect(s(0.7), 0.1, s(2.0), 2.7), rect(s(2.9), 0.9, s(7.9), 2.7)] });
  k.mat('schrijnwerk');
  k.pane(s(1.35), 0.1, 2.7, 1.3, { z: WALL - 0.05, colour: '1c1c20', glass: '101214', panel: 1.5, panelColour: '1c1c20', frame: 0.08 });
  k.pane(s(5.4), 0.9, 2.7, 5.0, { z: WALL - 0.05, colour: '1c1c20', glass: '1d2326', cols: 4, frame: 0.09 });
  lijstgevel(k, { g: g37, mat: 'baksteen', wall: '8a5a48', CORN: 6.5, ground: { y0: GR }, floors: [[3.9, 5.7]], axes: [[0.7, 2.2], [3.2, 4.7], [5.7, 7.2], [7.7, 8.4]].slice(0, 3), win: { colour: 'e8e4d8', cols: 2, rows: 1 }, bandY: GR, sill: 'bdb6a4', roofTo: 7.4 });
}

// ── Peperstraat 22A (BAG 0014100010951589, Pepergasthuis, hofje Poelestraat 39d): het POORTJE van 1640 met bekroning 1743:
//    FRONTAAL gezien (Commons 1787445 'Poort van het Pepergasthuis', 2007-03-14, publiek domein; ~180 px/m op de deurbreedte
//    van ~2,4 m): rode baksteen met zandstenen banden en consoles, rondboog van baksteen, dubbele houten deur met smeedijzeren
//    banden en vijf glas-in-loodvakjes erboven, stenen kroonlijst, fries met inscriptie en krullenbekroning met ovaal (Gertruid
//    Gasthuis). Ernaast wit gepleisterde muren (Mapillary 928079971259203, 2018) met rood pannendak erachter. Plek van het poortje
//    langs de gevel (± 2 m) en alle maten uit de foto geschaald: GESCHAT. ──
const g22a = gevel('0014100010951589', [309.9, 217.7], [313.3, 227.5]);
{
  k.node('pe22a-voor');
  const W = g22a.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'e8e6df', brick: '8c4b3c', stone: '77736b', wood: 'a8661f', iron: '1b1b1d', glass: '34423a', tile: 'a5543a' };
  const GX = s(8.1), HW = 2.0, WH = 3.9;
  k.mat('pleister').slab(rect(L, 0, GX - HW, WH), 0, WALL, C.white);
  k.slab(rect(GX + HW, 0, R, WH), 0, WALL, C.white);
  roofBack(k, L, GX - HW, WH + 0.35, 7.6, 6.0, C.tile, { uit: 0.35 });
  roofBack(k, GX + HW, R, WH + 0.35, 7.6, 6.0, C.tile, { uit: 0.35 });
  // poort: baksteenplaat met deuropening (rondboog), stenen plint, banden, kroonlijst, fries en bekroning
  k.mat('baksteen').slab(rect(GX - HW, 0, GX + HW, 4.05), 0, WALL, C.brick, { holes: [archHole(GX - 1.2, 0.0, GX + 1.2, 2.3, 0.85)] });
  k.mat('baksteen');
  k.arch(GX, 2.3, 2.4, 0.85, 0.5, 0, WALL + 0.1, '9a4a38'); // boog van baksteen (rode kleur)
  k.mat('natuursteen');
  for (const sd of [-1, 1]) {
    const x0 = sd < 0 ? GX - HW : GX + 1.2 + 0.15, x1 = sd < 0 ? GX - 1.2 - 0.15 : GX + HW;
    k.block(x0, 0, WALL, x1, 0.55, WALL + 0.18, C.stone, { skip: ['back'] }); // plint
    for (const y of [1.0, 1.7, 2.35]) k.block(x0 + 0.05 * -sd * -1, y, WALL, x1, y + 0.22, WALL + 0.1, C.stone, { skip: ['back'] }); // stenen blokken
  }
  k.block(GX - HW - 0.1, 4.05, WALL, GX + HW + 0.1, 4.2, WALL + 0.2, C.stone, { skip: ['back'] });
  k.ledge(GX - HW - 0.15, GX + HW + 0.15, 4.2, prof([[0.1, 0.1], [0.22, 0.12], [0.3, 0.1]]), C.stone, { ends: true });
  k.block(GX - HW, 4.52, WALL, GX + HW, 4.95, WALL + 0.14, '847f75', { skip: ['back'] }); // fries met inscriptie
  const top = [[-1.95, 4.95], [1.95, 4.95], [1.95, 5.25], [1.55, 5.3], [1.65, 5.75], [1.35, 5.8], [0.95, 5.6], [0.55, 6.1], [0.3, 6.4], [-0.3, 6.4], [-0.55, 6.1], [-0.95, 5.6], [-1.35, 5.8], [-1.65, 5.75], [-1.55, 5.3], [-1.95, 5.25]].map(([a, b]) => [GX + a, b]);
  k.slab(top, 0, WALL + 0.12, '6e6a62');
  ovaal(k, GX, 5.65, WALL + 0.12, 0.42, 0.4, '8a8579', 0.05);
  // deuren, smeedijzer en glas-in-lood
  k.mat('schrijnwerk');
  k.pane(GX, 0.0, 2.25, 2.34, { z: WALL - 0.12, colour: C.wood, glass: C.glass, panel: 2.25, panelColour: C.wood, frame: 0.06, cols: 2 });
  k.pane(GX, 2.32, 3.05, 2.2, { z: WALL - 0.16, colour: '7a4a1c', glass: C.glass, cols: 5, frame: 0.05 });
  for (const y of [0.55, 1.5]) { k.mat('ijzer'); k.block(GX - 1.1, y, WALL - 0.05, GX + 1.1, y + 0.07, WALL - 0.02, C.iron); }
  // opstand: rij blinde (stenen) stijlen langs de boog
  k.mat('natuursteen').block(GX - 0.1, 3.3, WALL, GX + 0.1, 3.75, WALL + 0.18, C.stone); // sluitsteen
}

// ── Peperstraat 22B (zelfde BAG-pand): de lange gepleisterde westgevel van het hofje, tussen het poortje en Kleine Peperstraat:
//    SCHUIN gezien (Mapillary 928079971259203, 2018-09-04): wit gepleisterd, laag, met een groot vierkant raam met donkere
//    roeden en een rood pannendak erachter. Raamverdeling over de lengte (elke 6,6 m) en dakhoogte GESCHAT. ──
const g22b = gevel('0014100010951589', [314.3, 230.3], [326.1, 264.8]);
{
  k.node('pe22b-voor');
  const W = g22b.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const holes = [], WX = [];
  for (let c = 2.9; c < W - 2.5; c += 6.6) { WX.push(c); holes.push(rect(s(c - 1.1), 0.9, s(c + 1.1), 3.3)); }
  k.mat('pleister').slab(rect(L, 0, R, 4.2), 0, WALL, 'e8e6df', { holes });
  k.mat('schrijnwerk');
  for (const c of WX) {
    k.pane(s(c), 0.9, 3.3, 2.2, { colour: '2d2f33', glass: '23282c', cols: 3, rows: 3, frame: 0.06, bar: 0.035, z: 0.04, lean: true });
    k.mat('natuursteen').block(s(c) - 1.2, 0.8, WALL, s(c) + 1.2, 0.9, WALL + 0.07, 'cfc9bc', { skip: ['back'] });
    k.mat('schrijnwerk');
  }
  k.mat('pleister').block(L, 0, WALL, R, 0.35, WALL + 0.04, 'bfbab0', { skip: ['back'] });
  roofBack(k, L, R, 4.55, 9.2, 6.0, 'a5543a', { uit: 0.4 });
}

const delen = [
  { knoop: 'pe27-voor', bag: '0014100010913561', gevel: g27 }, { knoop: 'pe29-voor', bag: '0014100010906611', gevel: g29 },
  { knoop: 'pe31-voor', bag: '0014100010913562', gevel: g31 }, { knoop: 'pe33-voor', bag: '0014100010916213', gevel: g33 },
  { knoop: 'pe37-voor', bag: '0014100010948968', gevel: g37 },
  { knoop: 'pe22a-voor', bag: '0014100010951589', gevel: g22a }, { knoop: 'pe22b-voor', bag: '0014100010951589', gevel: g22b },
];
save('peperstraat-4', k, delen, { bron: 'docs/panden/peperstraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2), 'normaal', d.gevel.normaal.map((v) => v.toFixed(3)).join(','));
