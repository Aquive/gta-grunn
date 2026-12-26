// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 3. Westwand (oneven, gevels kijken naar het O; links = zuid): 17 (Folk Concept Store), 19 (witte halsgevel 1893), 21 (Le Souk), 23 (Albert Hogeveen).
// Oostwand (kijkt naar het W; links = noord): 16 (gele baksteen met erker, Belluci), 18 (crème, Just in Beer), 20 (baksteen, antiquariaat ISIS).
// Bakken: node scripts/bake/folkingestraat-3.mjs. Bronnen, gezien/geschat en gemeten kleuren: docs/panden/folkingestraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const BR = '69534d', SCHIEFER = '3a3f44', WITV = 'bfc0bf', CREME = '646460', CRQ = '656365';
const prof = (layers) => steppedProfile(layers, WALL);
const omlijst = (c, x, y0, y1, w, col, { dik = 0.09, lat = 0.2 } = {}) => {
  k.mat('pleister');
  for (const sx of [-1, 1]) k.block(c.s(x) + sx * (w / 2 + dik / 2) - dik / 2, y0, WALL, c.s(x) + sx * (w / 2 + dik / 2) + dik / 2, y1, WALL + 0.05, col);
  k.block(c.s(x) - w / 2 - dik, y1, WALL, c.s(x) + w / 2 + dik, y1 + lat, WALL + 0.07, col);
  k.block(c.s(x) - w / 2 - dik - 0.04, y0 - 0.1, WALL, c.s(x) + w / 2 + dik + 0.04, y0, WALL + 0.08, col);
};
const dak = (c, y0, y1, diep, col = SCHIEFER, uit = 0.3) => k.mat('dak').add([[c.L + 0.05, y0, WALL + uit], [c.R - 0.05, y0, WALL + uit], [c.R - 0.05, y1, -diep], [c.L + 0.05, y1, -diep], [c.L + 0.05, y0, -diep], [c.R - 0.05, y0, -diep]], [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

// ── Folkingestraat 17, 17a-c (BAG 0014100010934681; 1600): Folk Concept Store (OSM 2026; 2020 'Fashion Outlet'). Bakstenen gevel (3 lagen) met witte kozijnen
//    en een zwarte pui met zilverkleurig raam en zwart luifeldoek. 5,6 m, BAG 10,1. Schuin gezien: Mapillary 378822233443811, 961847327977027 (2020), 419639779654124 (2018).
//    Steen geschat (#69534d, zie doc); assen/hoogtes uit de foto's. ──
const g17 = gevel('0014100010934681', [-137.1, 376.5], [-139.3, 371.3]);
huis(k, {
  knoop: 'f17-voor', W: g17.breedte, mat: 'baksteen', col: BR, eave: 10.04, winCol: 'dcd9d0', glass: '20262a', puiH: 4.45,
  rows: [
    { y0: 5.0, y1: 7.5, cols: [1.0, 2.8, 4.6], w: 0.95, rows: 5, paneO: { colour: 'dcd9d0' } },
    { y0: 8.1, y1: 9.6, cols: [1.0, 2.8, 4.6], w: 0.85, rows: 3, paneO: { colour: 'dcd9d0' } },
  ],
  cornice: { y: 10.0, col: 'cfccc2', big: 1.4 },
  roof: { y0: 10.7, y1: 11.6, diep: 8, col: SCHIEFER, uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L - 0.02, 3.8, WALL, c.R + 0.02, 4.45, WALL + 0.14, '1b1c1e');
    k.block(c.L - 0.02, 0, WALL, c.s(0.35), 3.8, WALL + 0.1, '1b1c1e'); k.block(c.s(c.W - 0.35), 0, WALL, c.R + 0.02, 3.8, WALL + 0.1, '1b1c1e');
    k.pane(c.s(2.8), 0.3, 3.75, 4.5, { z: WALL - 0.03, colour: '2a2c30', glass: '3a4650', frame: 0.07, cols: 2, transom: 3.2 });
    k.mat('dak').block(c.s(0.2), 3.55, WALL, c.s(c.W - 0.2), 3.8, WALL + 1.1, '17181a'); // luifeldoek
    merkBord(k, 'FOLK', { x: c.s(c.W / 2), y: 4.12, z: WALL + 0.16, w: 1.6, h: 0.4, tekst: 'FOLK', bord: false, fg: 'e8e2d0', font: 'archivoBlack', depth: 0.015 });
  },
  extra: (c) => { for (const x of [1.0, 2.8, 4.6]) omlijst(c, x, 5.0, 7.5, 0.95, 'dcd9d0', { lat: 0.12 }); },
});

// ── Folkingestraat 19, 19a (BAG 0014100010916236; 1650, gevel 1893; gemeentelijk monument, neorenaissance): witgepleisterde halsgevel met jaartal 1893 en pinakel, twee hoge
//    schuifvensters met bovenlicht, gootlijst, donkere pui (blauwgroen) met deur links en etalage rechts; El Maida (restaurant, OSM). 4,7 m. Frontaal: Commons 'Folkingestraat 19.jpg'
//    (2014-01, CC BY-SA 3.0, bewolkt); maten uit het raster (300 px/m, maaiveld uit BAG-goot 8,66 ≈ 8,5). Kleur: wand vak 1010,1250,140,350 --wb 1195,1250,30,450 (wit kozijn) → #bfc0bf;
//    pui vak 700,2100,200,60 → #0e0e12 (bewolkt, geschat). ──
const g19 = gevel('0014100010916236', [-135.3, 380.8], [-137.1, 376.5]);
huis(k, {
  knoop: 'f19-voor', W: g19.breedte, mat: 'pleister', col: WITV, eave: 8.5, winCol: '1f3236', glass: '2a3238', puiH: 4.15,
  rows: [{ y0: 4.75, y1: 6.85, cols: [1.28, 3.4], w: 1.25, rows: 4, paneO: { colour: '1f3236', transom: 6.1, cols: 2 } }],
  cornice: { y: 4.35, col: 'cfccc2', big: 0.7 },
  extra: (c) => {
    const s = c.s;
    // halsgevel: schouders, schuine zijden, hals met jaartalblok en pinakel
    k.mat('pleister').slab([[s(0.15), 8.5], [s(4.55), 8.5], [s(4.55), 8.75], [s(3.4), 9.45], [s(3.4), 10.0], [s(1.65), 10.0], [s(1.65), 9.45], [s(0.15), 8.75]], 0, WALL, WITV, { holes: [rect(s(1.93), 7.7, s(2.93), 8.9)] });
    k.pane(s(2.43), 7.7, 8.9, 1.0, { z: WALL - 0.04, colour: '1f3236', glass: '4a4036', frame: 0.07, rows: 3 });
    k.mat('pleister').block(s(1.8), 10.0, WALL, s(3.25), 10.45, WALL + 0.1, 'cfccc2');
    k.add([[s(1.8), 10.45, WALL + 0.1], [s(3.25), 10.45, WALL + 0.1], [s(2.52), 10.9, WALL + 0.1]], [[0, 1, 2]], 'cfccc2');
    for (const x of [1.28, 3.4]) omlijst(c, x, 4.75, 6.85, 1.25, 'cfccc2', { lat: 0.1 });
    k.block(c.L - 0.02, 7.4, WALL, c.R + 0.02, 7.55, WALL + 0.06, 'cfccc2');
    // pui: donker blauwgroen, deur links, etalage rechts
    k.mat('schrijnwerk');
    k.block(c.L - 0.02, 3.75, WALL, c.R + 0.02, 4.15, WALL + 0.12, '0e0e12');
    k.block(c.L - 0.02, 0, WALL, c.s(0.3), 3.75, WALL + 0.12, '0e0e12'); k.block(c.s(c.W - 0.3), 0, WALL, c.R + 0.02, 3.75, WALL + 0.12, '0e0e12'); k.block(c.s(1.75), 0, WALL, c.s(1.95), 3.75, WALL + 0.12, '0e0e12');
    k.pane(c.s(1.0), 0.05, 3.7, 1.0, { z: WALL - 0.03, colour: '1a2226', glass: '202a2e', frame: 0.07, panel: 1.5, panelColour: '1a2226', transom: 3.0 });
    k.pane(c.s(3.25), 0.4, 3.7, 2.5, { z: WALL - 0.03, colour: '0e0e12', glass: '3a4046', frame: 0.07, cols: 2, transom: 3.0 });
    k.mat('natuursteen').block(c.L - 0.02, 0, WALL, c.R + 0.02, 0.4, WALL + 0.1, '0e0e12');
  },
});

// ── Folkingestraat 21, 21a (BAG 0014100010920577; 1650): Le Souk. Crème/okergeel gepleisterde gevel met rustica-banden en een siervolle ronde ingangsboog (letters LE SOUK), erboven twee hoge ramen met
//    okerkleurige lijsten. 4,6 m, BAG 7,42. Mapillary 369375814504934 (2018-09-04, zon; ook de zijkant van 19 en de mensen), Commons 'Folkingestraat 19.jpg' (linkerbuur).
//    Kleur gemeten: Mapillary 369375814504934 vakken 20,250,60,110 (#5d5d5b) en 400,380,60,100 (#696a63) --zon → gemiddeld #646460 (geen wit vak in zon: geen wb). ──
const g21 = gevel('0014100010920577', [-133.6, 385.1], [-135.3, 380.8]);
huis(k, {
  knoop: 'f21-voor', W: g21.breedte, mat: 'pleister', col: CREME, eave: 7.64, winCol: '8a7a52', glass: '22282c', puiH: 4.3,
  rows: [{ y0: 4.75, y1: 7.0, cols: [1.15, 3.4], w: 1.05, rows: 4, paneO: { colour: '8a7a52' } }],
  cornice: { y: 7.6, col: '7a7a74', big: 1.0 },
  roof: { y0: 8.2, y1: 9.3, diep: 7, col: '5c3f36', uit: 0.25 },
  pui: (c) => {
    k.mat('natuursteen');
    k.block(c.L - 0.02, 0, WALL, c.s(0.5), 4.3, WALL + 0.1, '6c6c66'); k.block(c.s(c.W - 0.5), 0, WALL, c.R + 0.02, 4.3, WALL + 0.1, '6c6c66');
    k.block(c.L - 0.02, 3.4, WALL, c.R + 0.02, 4.3, WALL + 0.1, '6c6c66');
    k.mat('pleister').block(c.s(0.5), 0, -0.7, c.s(c.W - 0.5), 3.4, -0.6, '2a2018'); // donkere winkel
    for (let i = 0; i < 7; i++) { const a = (-0.9 + (i * 1.8) / 6); k.block(c.s(c.W / 2) + a * 1.6 - 0.07, 3.0 + 0.4 * (1 - a * a), WALL, c.s(c.W / 2) + a * 1.6 + 0.07, 3.45 + 0.4 * (1 - a * a), WALL + 0.14, '7e7e76'); }
    merkBord(k, 'LE SOUK', { x: c.s(c.W / 2), y: 3.85, z: WALL + 0.12, w: 2.0, h: 0.4, tekst: 'LE SOUK', bord: false, fg: '8a7a58', font: 'playfair', depth: 0.02 });
  },
  extra: (c) => { for (const x of [1.15, 3.4]) omlijst(c, x, 4.75, 7.0, 1.05, '8a7a52', { lat: 0.12 }); },
});

// ── Folkingestraat 23, 23a (BAG 0014100010906588; 1550, gemeentelijk monument, eclecticisme): Antiquariaat Albert Hogeveen. Witgeschilderd, twee bouwlagen met drie hoge ramen en gietijzeren
//    sierankers, kroonlijst met dakkapel; zwart geschilderde pui met gietijzeren pilasters, grote etalage midden, deur links en rechts. 5,7 m (BAG 3,2 klopt niet: foto-eaves 7,7). Frontaal: Commons
//    'Folkingestraat 23.jpg' (2014-01, CC BY-SA 3.0, bewolkt), 123 px/m. Kleur: wand vak 700,1150,60,200 --wb 700,1150,60,200 → #d7d7d7 (bewolkt, geschat); pui zwart #101012 geschat. ──
const g23 = gevel('0014100010906588', [-131, 391], [-133.2, 385.7]);
huis(k, {
  knoop: 'f23-voor', W: g23.breedte, mat: 'pleister', col: 'd7d7d7', eave: 7.74, winCol: '2d3a36', glass: '2a3236', puiH: 4.3,
  rows: [{ y0: 5.0, y1: 7.0, cols: [1.2, 2.75, 4.3], w: 1.0, rows: 4, paneO: { colour: '2d3a36' } }],
  cornice: { y: 7.7, col: 'cfccc2', big: 1.5 },
  roof: { y0: 8.5, y1: 10.0, diep: 7, col: '3b3b3f', uit: 0.3 },
  pui: (c) => {
    const ZW = '101012';
    k.mat('schrijnwerk');
    k.block(c.L - 0.02, 3.75, WALL, c.R + 0.02, 4.3, WALL + 0.15, ZW);
    for (const [a, b] of [[0, 0.4], [1.75, 2.0], [4.0, 4.25], [c.W - 0.4, c.W]]) k.block(c.s(a), 0, WALL, c.s(b), 3.75, WALL + 0.14, ZW);
    k.pane(c.s(0.95), 0.1, 3.7, 1.0, { z: WALL - 0.03, colour: ZW, glass: '24292c', frame: 0.07, panel: 1.5, panelColour: ZW, transom: 3.0 });
    k.pane(c.s(3.0), 0.5, 3.7, 1.9, { z: WALL - 0.03, colour: ZW, glass: '5a4a38', frame: 0.07, cols: 2, transom: 3.2 });
    k.pane(c.s(4.85), 0.1, 3.7, 1.1, { z: WALL - 0.03, colour: ZW, glass: '24292c', frame: 0.07, panel: 1.6, panelColour: ZW, transom: 3.1 });
    k.mat('natuursteen').block(c.L - 0.02, 0, WALL, c.R + 0.02, 0.4, WALL + 0.12, ZW);
    merkBord(k, 'ALBERT HOGEVEEN', { x: c.s(3.0), y: 3.3, z: WALL + 0.05, w: 1.7, h: 0.2, tekst: 'ALBERT HOGEVEEN', bord: false, fg: 'e8dcb0', font: 'archivo', depth: 0.01 });
  },
  extra: (c) => {
    for (const x of [1.2, 2.75, 4.3]) omlijst(c, x, 5.0, 7.0, 1.0, 'cfccc2', { lat: 0.12 });
    // dakkapel met fronton
    k.mat('pleister').block(c.s(1.7), 8.5, -1.4, c.s(3.7), 9.9, WALL + 0.12, 'd7d7d7');
    k.pane(c.s(2.7), 8.8, 9.6, 1.5, { z: WALL + 0.13, colour: '2d3a36', glass: '2a3236', cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
    k.add([[c.s(1.55), 9.9, WALL + 0.2], [c.s(3.85), 9.9, WALL + 0.2], [c.s(2.7), 10.5, WALL + 0.2]], [[0, 1, 2]], 'cfccc2');
  },
});

// ════════════════ oostwand ════════════════

// ── Folkingestraat 16, 16a, 16b (BAG 0014100010944522; 1939): Belluci (kleding). Lichtgele (okergele) baksteen met bakstenen erker op de eerste verdieping (witte kozijnen, glas-in-lood bovenramen),
//    zwarte pui met witte banden en groot etalageraam, wit luifeldoek. 6,1 m, BAG 10,1. Mapillary 3713903508739125, 154716443278511 (2020), 419639779654124 (2018). Kleur: gemeten
//    vak (3713903508739125, 140,350,90,110 --zon) gaf #4c4d4e (grijs: vak raakte mortel/schaduw) → geschat okergele baksteen #9a9068. ──
const g16 = gevel('0014100010944522', [-130.4, 371.1], [-127.8, 376.6]);
huis(k, {
  knoop: 'f16-voor', W: g16.breedte, mat: 'baksteen', col: '9a9068', eave: 10.04, winCol: 'e6e2d6', glass: '20262a', puiH: 4.1,
  rows: [{ y0: 7.9, y1: 9.6, cols: [1.5, 4.5], w: 1.0, rows: 3, paneO: { colour: 'e6e2d6' } }],
  cornice: { y: 10.0, col: 'dcd9d0', big: 1.2 },
  roof: { y0: 10.7, y1: 11.7, diep: 8, col: SCHIEFER, uit: 0.3 },
  pui: (c) => {
    k.mat('schrijnwerk');
    k.block(c.L - 0.02, 3.7, WALL, c.R + 0.02, 4.1, WALL + 0.12, '15161a');
    for (const [a, b] of [[0, 0.5], [c.W - 0.5, c.W]]) { k.block(c.s(a), 0, WALL, c.s(b), 3.7, WALL + 0.12, '15161a'); k.block(c.s(a), 1.2, WALL + 0.12, c.s(b), 1.35, WALL + 0.125, 'e6e2d6'); k.block(c.s(a), 2.6, WALL + 0.12, c.s(b), 2.75, WALL + 0.125, 'e6e2d6'); }
    k.pane(c.s(c.W / 2), 0.45, 3.65, c.W - 1.1, { z: WALL - 0.03, colour: '15161a', glass: '4a5560', frame: 0.07, cols: 3, transom: 3.0 });
    k.mat('dak').block(c.s(0.5), 3.4, WALL, c.s(c.W - 0.5), 3.6, WALL + 0.9, 'e6e2d6'); // luifel
    merkBord(k, 'BELLUCI', { x: c.s(c.W / 2), y: 3.9, z: WALL + 0.14, w: 2.0, h: 0.3, tekst: 'BELLUCI', bord: false, fg: 'e6e2d6', font: 'archivo', depth: 0.012 });
  },
  extra: (c) => {
    // erker op de eerste verdieping
    k.mat('baksteen').block(c.s(0.9), 4.7, WALL, c.s(5.2), 7.4, WALL + 0.55, '9a9068');
    k.mat('pleister').block(c.s(0.8), 4.55, WALL, c.s(5.3), 4.75, WALL + 0.62, 'e6e2d6');
    k.block(c.s(0.8), 7.4, WALL, c.s(5.3), 7.6, WALL + 0.62, 'e6e2d6');
    k.pane(c.s(3.05), 5.0, 7.15, 3.6, { z: WALL + 0.56, colour: 'e6e2d6', glass: '2a343a', cols: 3, frame: 0.07, transom: 6.3, depth: 0.07 });
    for (const x of [1.5, 4.5]) omlijst(c, x, 7.9, 9.6, 1.0, 'e6e2d6', { lat: 0.1 });
  },
});

// ── Folkingestraat 18, 18a, 18b (BAG 0014100010937339; 1915, gemeentelijk monument): Just in Beer. Crème pui met rustica-pilasters, deur (nr. 18) links en brede etalage rechts; erboven witgeschilderde
//    gevel met bruine verticale banden en drie assen. 5,8 m. Mapillary 419639779654124 (2018-09-04, zon), 3713903508739125, 154716443278511 (2020); BAG-hoogte 4,08 klopt niet (foto's: ± 9 m).
//    Kleur gemeten: crème pilaster vak 165,520,40,300 (154716443278511) --zon → #656365 (zon; geen wit vak) ; wit bovenstuk = #bfc0bf (nr. 19, geschat); bruin geschat. ──
const g18 = gevel('0014100010937339', [-127.8, 376.6], [-125.5, 381.9]);
huis(k, {
  knoop: 'f18-voor', W: g18.breedte, mat: 'pleister', col: WITV, eave: 9.14, winCol: 'e6e2d6', glass: '20262a', puiH: 4.2,
  rows: [
    { y0: 4.8, y1: 7.0, cols: [1.0, 2.9, 4.8], w: 0.95, rows: 4, paneO: { colour: 'e6e2d6' } },
    { y0: 7.5, y1: 8.8, cols: [1.0, 2.9, 4.8], w: 0.9, rows: 3, paneO: { colour: 'e6e2d6' } },
  ],
  cornice: { y: 9.1, col: 'cfccc2', big: 1.2 },
  roof: { y0: 9.8, y1: 11.0, diep: 8, col: SCHIEFER, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister');
    k.block(c.L - 0.02, 3.7, WALL, c.R + 0.02, 4.2, WALL + 0.12, CRQ);
    for (const [a, b] of [[0, 0.4], [1.55, 1.75], [c.W - 0.35, c.W]]) k.block(c.s(a), 0, WALL, c.s(b), 3.7, WALL + 0.12, CRQ);
    k.mat('natuursteen').block(c.L - 0.02, 0, WALL, c.R + 0.02, 0.45, WALL + 0.1, '5a5a58');
    k.mat('schrijnwerk');
    k.pane(c.s(0.95), 0.1, 3.65, 1.0, { z: WALL - 0.03, colour: 'e6e2d6', glass: '20262a', frame: 0.07, panel: 1.5, panelColour: 'e6e2d6', transom: 2.9 });
    k.pane(c.s(3.7), 0.45, 3.65, 3.5, { z: WALL - 0.03, colour: 'e6e2d6', glass: '2a343a', frame: 0.07, cols: 2, transom: 3.1 });
  },
  extra: (c) => {
    for (const x of [1.0, 2.9, 4.8]) omlijst(c, x, 4.8, 7.0, 0.95, 'e6e2d6', { lat: 0.1 });
    k.mat('baksteen'); for (const x of [1.95, 3.85]) k.block(c.s(x) - 0.12, 7.3, WALL, c.s(x) + 0.12, 8.95, WALL + 0.07, '5a4640');
  },
});

// ── Folkingestraat 20, 20a (BAG 0014100010913527; 1915): antiquariaat ISIS. Donkere baksteen met drie slanke boogvensters (witte kozijnen) en kroonlijst, crème pui met marineblauwe kozijnen,
//    luifel en een deur (nr. 20) rechts. 6,2 m. Mapillary 154716443278511 (2020), 369375814504934 (2018-09-04); BAG 5,5 klopt niet (foto's: ± 8,5 m). Baksteen geschat (#69534d: het meetvak
//    gaf met wit anker een grauw #a59e96, wit-vak te donker/niet wit; niet gebruikt); crème pui gemeten (zie 18). ──
const g20 = gevel('0014100010913527', [-125.5, 381.9], [-123.3, 387.7]);
huis(k, {
  knoop: 'f20-voor', W: g20.breedte, mat: 'baksteen', col: BR, eave: 8.44, winCol: 'dcd9d0', glass: '20262a', puiH: 4.1,
  rows: [{ y0: 4.85, y1: 7.5, cols: [1.15, 3.1, 5.05], w: 0.95, arch: 0.4, rows: 5, paneO: { colour: 'dcd9d0', arched: 0.4 } }],
  cornice: { y: 8.4, col: 'dcd9d0', big: 1.4 },
  roof: { y0: 9.1, y1: 10.3, diep: 8, col: SCHIEFER, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister');
    k.block(c.L - 0.02, 3.5, WALL, c.R + 0.02, 4.1, WALL + 0.12, CRQ);
    k.ledge(c.L - 0.05, c.R + 0.05, 3.5, prof([[0.1, 0.1], [0.3, 0.2], [0.6, 0.28]]), CRQ);
    for (const [a, b] of [[0, 0.5], [2.4, 2.6], [c.W - 0.9, c.W - 0.7]]) k.block(c.s(a), 0, WALL, c.s(b), 3.5, WALL + 0.12, CRQ);
    k.mat('schrijnwerk');
    k.pane(c.s(1.5), 0.4, 3.4, 1.7, { z: WALL - 0.03, colour: '1d2740', glass: '3a4650', frame: 0.07, cols: 2, transom: 2.9 });
    k.pane(c.s(3.7), 0.4, 3.4, 2.2, { z: WALL - 0.03, colour: '1d2740', glass: '3a4650', frame: 0.07, cols: 2, transom: 2.9 });
    k.pane(c.s(c.W - 0.4), 0.05, 3.4, 0.8, { z: WALL - 0.03, colour: '1d2740', glass: '202a38', frame: 0.07, panel: 1.5, panelColour: '1d2740', transom: 2.8 });
    merkBord(k, 'ISIS', { x: c.s(3.0), y: 3.8, z: WALL + 0.13, w: 1.4, h: 0.4, tekst: 'ISIS', bord: false, fg: '5a98c4', font: 'archivoBlack', depth: 0.015 });
  },
  extra: (c) => { for (const x of [1.15, 3.1, 5.05]) omlijst(c, x, 4.85, 7.1, 0.95, 'dcd9d0', { lat: 0.15 }); },
});

const delen = [
  { knoop: 'f17-voor', bag: '0014100010934681', gevel: g17 },
  { knoop: 'f19-voor', bag: '0014100010916236', gevel: g19 },
  { knoop: 'f21-voor', bag: '0014100010920577', gevel: g21 },
  { knoop: 'f23-voor', bag: '0014100010906588', gevel: g23 },
  { knoop: 'f16-voor', bag: '0014100010944522', gevel: g16 },
  { knoop: 'f18-voor', bag: '0014100010937339', gevel: g18 },
  { knoop: 'f20-voor', bag: '0014100010913527', gevel: g20 },
];
save('folkingestraat-3', k, delen, { bron: 'docs/panden/folkingestraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
