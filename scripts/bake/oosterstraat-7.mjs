// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oosterstraat, plak 7 (hoek Grote Markt). Westwand (kijkt naar het oosten, links = zuid): 5, 3. Oostwand (kijkt naar het westen, links = noord): 2/4 (hoek Poelestraat 1), 6, 8, 10.
// Bakken: node scripts/bake/oosterstraat-7.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oosterstraat-7.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkBord, schijf } from './merk.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
await loadMerkFonts();
zuinigePane(k);
const DAK = '2a2e33', ZWART = '1c1c1e';
const L0 = 0.01; // inzet tegen coplanaire zijvlakken

// ── Oosterstraat 10 (BAG 0014100010944500, 5,9 m, BAG h 8,95; gemeentelijk monument 1915): crème gepleisterde gevel, drie smalle assen, getrapte witte kroonlijst, witte pui met rolluik; Konbu Streetfood (OSM).
//    Kleur gemeten: Mapillary 214099686948723 (2020-09, schaduwkant), vak 1260,220,20,40, --wb 1300,518,60,16 (witte lijst boven de pui van nr. 12) → #bab5a4 (controle vak 1250,300,25,30: #cccab8).
//    Alleen schuin en van ver gezien: assen, verdiepingen en pui geschat. ──
const g10 = gevel('0014100010944500', [186.8, 156.2], [189.4, 161.5]);
huis(k, {
  knoop: 'o10-voor', W: g10.breedte, mat: 'pleister', col: 'bab5a4', eave: 8.6, puiH: 3.6, winCol: 'e9e4d6',
  rows: [{ y0: 4.0, y1: 6.2, cols: [1.0, 2.95, 4.9], w: 0.95, rows: 4 }, { y0: 6.8, y1: 8.2, cols: [1.0, 2.95, 4.9], w: 0.95, rows: 3 }],
  cornice: { y: 8.5, col: 'ece7d8', big: 1.0 },
  roof: { y0: 8.7, y1: 10.0, diep: 8, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.06, 'ddd9cb');
    k.pane(c.s(1.6), 0.3, 3.0, 2.4, { z: WALL + 0.07, colour: '2a2a2c', glass: '14181a', cols: 2, rows: 1, frame: 0.08, depth: 0.1 });
    k.mat('ijzer').block(c.s(3.3), 0.1, WALL, c.s(5.5), 2.9, WALL + 0.12, '5a5d60'); // rolluik
    merkBord(k, 'Konbu Streetfood', { x: c.s(3.0), y: 3.25, z: WALL + 0.1, w: 3.0, h: 0.4, tekst: 'KONBU STREETFOOD', bg: ZWART, fg: 'f2efe6', font: 'archivo', frac: 0.55 });
  },
});

// ── Oosterstraat 8 (BAG 0014100010944499, 8,3 m, BAG h 9,84; gemeentelijk monument): donkerbruine baksteen met witte raamomlijstingen, lichtgrijze betonband boven een glazen pui met donkere stalen kozijnen; Hartendief (OSM, rood hartbord).
//    Kleur gemeten: Mapillary 139673984854981 (2020-06, bewolkt), vak 1823,130,40,170, --wb 1870,60,20,200 (wit kozijn) → #8a7974 (tweede vak 1993,20,50,200: #887b79); betonband vak 1748,420,280,130 → #a9a8a6.
//    Schuin gezien (twee verdiepingen, drie assen); hoogte en pui deels geschat. ──
const g8 = gevel('0014100010944499', [183.4, 148.6], [186.8, 156.2]);
huis(k, {
  knoop: 'o8-voor', W: g8.breedte, mat: 'baksteen', col: '8a7974', eave: 9.3, puiH: 3.7, winCol: 'f2efe6',
  rows: [{ y0: 4.7, y1: 7.0, cols: [1.4, 4.15, 6.9], w: 1.25, rows: 4 }, { y0: 7.6, y1: 9.0, cols: [1.4, 4.15, 6.9], w: 1.25, rows: 3 }],
  cornice: { y: 9.2, col: 'e6e1d3', big: 0.8 },
  roof: { y0: 9.3, y1: 10.6, diep: 8, col: DAK, uit: 0.25 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 3.7, 0, c.R - L0, 4.55, WALL + 0.12, 'a9a8a6'); // grijze betonband
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.7, WALL + 0.05, '2a2e33');
    k.pane(c.s(4.15), 0.25, 3.55, 7.6, { z: WALL + 0.06, colour: '2a2e33', glass: '1d2328', cols: 4, rows: 1, frame: 0.08, depth: 0.1, transom: 2.7 });
    k.mat('neon'); schijf(k, c.s(0.5), 3.2, WALL + 0.1, 0.3, 'c9322e', 0.04); schijf(k, c.s(0.5), 3.2, WALL + 0.15, 0.12, 'f2efe6', 0.02); // Hartendief-uithangbord (geschat: rood, wit hart)
  },
});

// ── Oosterstraat 6 (BAG 0014100010920604, 6,0 m, BAG h 10,4; gemeentelijk monument): grijsgeschilderde baksteen met zwarte kozijnen (drie assen, twee lagen), lichtgrijze stenen pui met stalen rolluik; Optiek Magnifiek (OSM).
//    Kleur gemeten: Mapillary 245049267376865 (2020-06, bewolkt), vak 1800,50,45,190, --wb 1650,610,150,18 (wit kozijn pui) → #76787a (wb 1650,620,12,150: #75787c); pui-natuursteen vak 1590,420,160,120 → #acaaaa.
//    Schuin gezien; assen en hoogte geschat. ──
const g6 = gevel('0014100010920604', [181.2, 142.8], [183.4, 148.4]);
huis(k, {
  knoop: 'o6-voor', W: g6.breedte, mat: 'baksteen', col: '76787a', eave: 10.0, puiH: 4.3, winCol: '1f2224', glass: '1d2326',
  rows: [{ y0: 4.8, y1: 7.5, cols: [1.0, 3.0, 5.0], w: 1.2, rows: 4 }, { y0: 8.0, y1: 9.7, cols: [1.0, 3.0, 5.0], w: 1.2, rows: 3 }],
  cornice: { y: 9.9, col: '5a5d60', big: 0.7 },
  roof: { y0: 10.1, y1: 11.4, diep: 8, col: DAK, uit: 0.25 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 4.3, WALL + 0.06, 'acaaaa');
    k.mat('ijzer').block(c.s(0.5), 0.1, WALL, c.R - 0.4, 3.0, WALL + 0.12, '6c7076'); // rolluik
    merkBord(k, 'Optiek Magnifiek', { x: c.s(4.2), y: 3.6, z: WALL + 0.1, w: 1.7, h: 0.5, tekst: 'Optiek Magnifiek', bg: 'b8b8b0', fg: '3a3d40', font: 'archivo', frac: 0.5 });
  },
});

// ── Oosterstraat 5 (BAG 0014100010916216, 5,2 m, BAG h 14,0; gemeentelijk monument 1915): wit gepleisterde gevel met bossage-voegen, drie assen, twee lagen met ronde lateien, rode zonneschermen, kroonlijst en dakkapel; pui met rood bord Hasret.
//    Kleur gemeten: Commons 'Groningen - Oosterstraat 5.jpg' (2017-06-04, CC BY-SA 4.0, bewolkt), vak 450,1475,860,90, --wb 717,300,16,180 (wit kozijn dakkapel) → #e9e3de (controle wb 430,1442,220,14 sluitlijst: #e4e3e9).
//    Letters Hasret vak 424,2312,33,86 → #bb5b43; zonnescherm vak 400,1665,260,80 → #6e4d44. Frontaal gezien. Kozijnkleur (donkerrood) geschat. ──
const g5 = gevel('0014100010916216', [168.7, 141.2], [167, 136.3]);
huis(k, {
  knoop: 'o5-voor', W: g5.breedte, mat: 'pleister', col: 'e9e3de', eave: 10.7, puiH: 2.9, winCol: 'ece6d4',
  rows: [{ y0: 3.85, y1: 6.25, cols: [1.09, 2.58, 4.09], w: 1.0, rows: 4, paneO: { colour: '5a2a2a' } }, { y0: 7.13, y1: 9.23, cols: [1.09, 2.58, 4.09], w: 1.0, rows: 4, paneO: { colour: '5a2a2a' } }],
  cornice: { y: 10.55, col: 'efe9dc', big: 1.2 },
  roof: { y0: 10.8, y1: 13.7, diep: 7, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 2.9, WALL + 0.06, 'e6e0d6');
    k.pane(c.s(1.55), 0.25, 2.6, 1.9, { z: WALL + 0.07, colour: '8a2a1c', glass: '1d2328', cols: 1, rows: 1, frame: 0.07, depth: 0.1 });
    k.pane(c.s(3.7), 0.25, 2.6, 1.9, { z: WALL + 0.07, colour: '8a2a1c', glass: '1d2328', cols: 1, rows: 1, frame: 0.07, depth: 0.1 });
    k.mat('neon'); letters(k, 'HASRET', c.s(2.6), 3.0, WALL + 0.07, 3.6, 0.5, { font: 'archivoBlack', colour: 'bb5b43', depth: 0.03 });
  },
  extra: (c) => {
    k.mat('schrijnwerk');
    for (const x of [1.09, 2.58, 4.09]) k.block(c.s(x) - 0.58, 5.9, WALL, c.s(x) + 0.58, 6.4, WALL + 0.45, '6e4d44'); // rode zonneschermen
    k.mat('pleister'); // dakkapel
    k.block(c.s(2.58) - 0.8, 10.75, 0.0, c.s(2.58) + 0.8, 12.6, WALL + 0.1, 'ece6d4');
    k.pane(c.s(2.58), 11.0, 12.3, 1.0, { z: WALL + 0.11, colour: 'ece6d4', glass: '3a2f33', cols: 2, rows: 2, frame: 0.05, depth: 0.06 });
  },
});

// ── Oosterstraat 3 / 1d-1e (BAG 0014100010906603, 6,3 m, BAG h 14,6; gemeentelijk monument): beige gepleisterde gevel (bossage), twee lagen met drie hoge ramen en glas-in-lood bovenlichten, crème kozijnen, brede overstekende kroonlijst, bruine houten pui met lantaarn; Gustatio (ristorante italiano).
//    Kleur gemeten: Commons 'Oosterstraat 1-1f.jpg' (2017-02-12, CC BY-SA 4.0, lage zon), vakken 600,690,380,70 / 490,680,55,210 / 350,720,60,60, --zon → #75725c (alle drie binnen 3 hex); kozijn vak 328,830,18,320 --zon → #a39b78; pui vak 190,1300,50,380 --zon → #3b2b23.
//    Frontaal gezien; dak en dakkapel geschat. ──
const g3 = gevel('0014100010906603', [167, 136.3], [164.7, 130.4]);
huis(k, {
  knoop: 'o3-voor', W: g3.breedte, mat: 'pleister', col: '75725c', eave: 10.3, puiH: 4.2, winCol: 'a39b78', glass: '1d2328',
  rows: [{ y0: 4.56, y1: 7.03, cols: [1.83, 3.53, 5.25], w: 1.15, rows: 3, paneO: { transom: 6.1, top: { cols: 4, rows: 2 } } }, { y0: 8.42, y1: 9.8, cols: [1.87, 3.5, 5.27], w: 1.15, rows: 2 }],
  cornice: { y: 10.1, col: 'b7b08d', big: 1.7 },
  roof: { y0: 10.5, y1: 13.0, diep: 8, col: DAK, uit: 0.45 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 4.2, WALL + 0.06, '3b2b23');
    k.pane(c.s(1.75), 0.35, 3.5, 2.1, { z: WALL + 0.07, colour: '3b2b23', glass: '1d2328', cols: 2, rows: 1, frame: 0.1, depth: 0.1, arched: 0.35 });
    k.pane(c.s(4.7), 0.35, 3.5, 2.1, { z: WALL + 0.07, colour: '3b2b23', glass: '1d2328', cols: 2, rows: 1, frame: 0.1, depth: 0.1, arched: 0.35 });
    k.pane(c.s(3.2), 0.1, 3.4, 1.15, { z: WALL + 0.07, colour: '3b2b23', glass: '14181a', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 1.0, panelColour: '3b2b23' });
    k.mat('neon'); letters(k, 'GUSTATIO', c.s(1.75), 2.0, WALL + 0.03, 1.6, 0.22, { font: 'archivo', colour: 'e8e2cf', depth: 0.01 }); // geëtst op het raam
  },
});

// ── Oosterstraat 2 / 4, hoek Poelestraat 1 (BAG 0014100010934706, 17,2 m Oosterstraat + 2,3 m hoekvlak + 5,5 m Poelestraat; BAG h 13,4): rode/oranje baksteen met gele en groene siermetselwerkbanden (Art Nouveau-achtig, 1890-1900), hoektoren met erker op witte kraagstenen, balkonnetje en trapgevel-top,
//    ronde en getoogde ramen, consoles onder de kroonlijst; plint donkerbruine baksteen met witte spaarvelden en turquoise Pearle-reclame.
//    Kleur gemeten: Commons 'Oosterstraat 2-4 - Poelestraat 1.jpg' (2017-02-12, CC BY-SA 4.0, HDR met lila lucht, dus --wb): rood-bruine baksteen (schaduw) vakken 777,1219,61,140 / 1003,1402,55,98, --wb 365,1630,410,55 (witte kraagstenen in de schaduw) → #a6967a (tweede vak #a79879);
//    toren vak 508,742,50,170 → #94816c; gele baksteen zuidstuk (zon) vakken 1640,1700,40,40 / 1500,1600,50,60, --zon --wb 830,1830,120,90 (witte spaarvelden in de zon) → #d4bc7f (eerste vak #d1ba80); plint vak 1010,1810,120,90 → #7c7472;
//    Pearle-turquoise vak 835,1965,90,60 → #83bdd1; witte spaarvelden → #ebeff9; erkerkozijn vak 665,1195,14,330 → #a88c77 (alle zonder wb).
//    Gezien: de hoek en de Oosterstraatgevel (schuin vanaf het noordwesten); geschat: assen en ramen van het zuidstuk, de Poelestraatgevel, hoogtes. ──
const g2a = gevel('0014100010934706', [181.1, 142.4], [175.6, 126.1]);
const g2b = gevel('0014100010934706', [175.6, 126.1], [176.9, 124.2]);
const g2c = gevel('0014100010934706', [176.9, 124.2], [182.4, 124.2]);
const ROOD = 'a6967a', GEEL = 'd4bc7f', PLINT = '7c7472', TEAL = '83bdd1', WIT2 = 'ebeff9', ERKER = 'a88c77';
const pearleBord = (c, x, w) => {
  k.mat('neon').block(c.s(x - w / 2), 3.1, WALL, c.s(x + w / 2), 3.75, WALL + 0.18, TEAL);
  merkBord(k, 'Pearle', { x: c.s(x), y: 3.43, z: WALL + 0.2, w: w - 0.3, h: 0.42, tekst: 'PEARLE', bg: TEAL, fg: 'f4f1e4', font: 'archivoBlack', frac: 0.6 });
};
huis(k, {
  knoop: 'o2-voor', W: g2a.breedte, mat: 'baksteen', col: ROOD, eave: 12.0, puiH: 4.2, winCol: 'c9b08a',
  zones: [{ x0: 0, x1: 7.4, col: ROOD }, { x0: 7.4, x1: g2a.breedte, col: GEEL }],
  rows: [
    { y0: 4.9, y1: 7.3, cols: [1.3, 3.7, 6.1, 8.9, 11.3, 13.7, 16.0], w: 1.1, rows: 4, arch: 0.45, paneO: { arched: 0.45, colour: 'c9b08a' } },
    { y0: 8.0, y1: 10.2, cols: [1.3, 3.7, 6.1, 8.9, 11.3, 13.7, 16.0], w: 1.1, rows: 4 },
  ],
  cornice: { y: 11.8, col: 'c9b88c', big: 1.5 },
  roof: { y0: 12.1, y1: 14.0, diep: 8, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('baksteen').block(c.L + L0, 0, 0, c.R - L0, 4.2, WALL + 0.06, PLINT);
    k.mat('pleister');
    for (const x of [1.2, 3.8, 6.4, 9.2, 12.3, 15.2]) k.block(c.s(x - 0.65), 3.0, WALL + 0.06, c.s(x + 0.65), 4.15, WALL + 0.09, WIT2); // witte spaarvelden
    for (const [x, w] of [[4.2, 4.6], [10.4, 5.0]]) k.pane(c.s(x), 0.25, 2.9, w, { z: WALL + 0.07, colour: '2a2a2c', glass: '1d2328', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    pearleBord(c, 4.2, 5.0); pearleBord(c, 10.4, 5.4);
  },
});
huis(k, {
  knoop: 'o2-hoek', W: g2b.breedte, mat: 'baksteen', col: '94816c', eave: 12.6, puiH: 3.3, winCol: ERKER,
  top: { kind: 'hals', top: 15.4, neck: 1.7, cap: 1.1, col: '94816c' },
  rows: [{ y0: 7.6, y1: 9.3, cols: [1.15], w: 0.95, rows: 3, paneO: { colour: ERKER } }, { y0: 10.6, y1: 11.8, cols: [1.15], w: 0.95, rows: 2, paneO: { colour: ERKER } }, { y0: 12.7, y1: 14.2, cols: [1.15], w: 0.8, rows: 2, sill: false, paneO: { colour: ERKER } }],
  cornice: { y: 12.4, col: 'c9b88c', big: 0.9 },
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.3, WALL + 0.06, '5a4a44'); // donkere hoekpui
    k.pane(c.s(1.15), 0.1, 3.1, 1.6, { z: WALL + 0.07, colour: '2a2a2c', glass: '14181a', cols: 1, rows: 1, frame: 0.08, depth: 0.1, panel: 0.9, panelColour: '2a2a2c' });
    // witte kraagstenen en erker (eerste verdieping) met balkonnetje
    k.mat('natuursteen').block(c.s(0.0), 3.3, 0, c.s(2.3), 3.9, WALL + 0.65, 'f0ede6');
    k.mat('schrijnwerk').block(c.s(0.1), 3.9, 0, c.s(2.2), 6.9, WALL + 0.5, ERKER);
    k.pane(c.s(1.15), 4.15, 6.6, 1.7, { z: WALL + 0.51, colour: ERKER, glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.05 });
    k.block(c.s(0.05), 6.9, 0, c.s(2.25), 7.05, WALL + 0.62, ERKER);
    k.block(c.s(0.05), 7.05, WALL + 0.55, c.s(2.25), 7.9, WALL + 0.6, ERKER); // balustrade
    pearleBord(c, 1.15, 2.1);
  },
});
huis(k, {
  knoop: 'o2-poele', W: g2c.breedte, mat: 'baksteen', col: '94816c', eave: 11.4, puiH: 3.6, winCol: 'c9b08a',
  rows: [{ y0: 4.9, y1: 7.3, cols: [1.4, 4.1], w: 1.1, rows: 4 }, { y0: 8.0, y1: 10.2, cols: [1.4, 4.1], w: 1.1, rows: 4 }],
  cornice: { y: 11.2, col: 'c9b88c', big: 1.2 },
  roof: { y0: 11.5, y1: 13.0, diep: 8, col: DAK, uit: 0.3 },
  pui: (c) => {
    k.mat('baksteen').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.06, PLINT);
    k.mat('pleister').block(c.s(0.5), 2.4, WALL + 0.06, c.s(2.3), 3.55, WALL + 0.09, WIT2);
    k.block(c.s(3.2), 2.4, WALL + 0.06, c.s(5.0), 3.55, WALL + 0.09, WIT2);
  },
});

const delen = [
  { knoop: 'o10-voor', bag: '0014100010944500', gevel: g10 },
  { knoop: 'o8-voor', bag: '0014100010944499', gevel: g8 },
  { knoop: 'o6-voor', bag: '0014100010920604', gevel: g6 },
  { knoop: 'o2-voor', bag: '0014100010934706', gevel: g2a },
  { knoop: 'o2-hoek', bag: '0014100010934706', gevel: g2b },
  { knoop: 'o2-poele', bag: '0014100010934706', gevel: g2c },
  { knoop: 'o5-voor', bag: '0014100010916216', gevel: g5 },
  { knoop: 'o3-voor', bag: '0014100010906603', gevel: g3 },
];
save('oosterstraat-7', k, delen, { bron: 'docs/panden/oosterstraat-7.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
