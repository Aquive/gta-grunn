// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkstraat, plak 3. Westwand (gevels kijken naar het oosten; links = zuid): 20 (groen tegelwerk 2018) en 22 (Armhuiszittend Convent).
// Oostwand (gevel kijkt naar het westen; links = noord): 19/21. Niet gebakken: 16, 18 (alleen bewegingsonscherpe schuine beelden), 11 (niet te identificeren).
// Bakken: node scripts/bake/akerkstraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/akerkstraat-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

const GLAS = '1d2328';

// ── Akerkstraat 22, Armhuiszittend Convent (BAG 0014100010925043, 29,99 m, BAG h 8,25; 1650, gemeentelijk monument): lage lange gevel van rode baksteen met donkere plint, hoge boogramen met witte omlijsting en witte gordijnen, twee gewelfde deuren (zwart), gevelstenen/cartouches in witte steen, leien zadeldak met een trapgevel aan het noordeinde.
//    Kleur gemeten: Mapillary 519085172581105 (2020-07-08, iPhone, bewolkt), baksteen vak 1100,820,100,80 --wb 1472,700,20,400 (witte deurpost nr. 24/26 in hetzelfde licht) → #95807e: bewolkt = GESCHAT. De dashcam-zonfoto 1371811109872150 (2021-04-20, vak 235,420,130,250 --zon --wb 447,450,18,200 → #7d6958) is verworpen: de dashcam trekt de baksteen naar geel (tan), terwijl alle drie de telefoonfoto's roze-rood tonen (zie docs/panden/akerkstraat-3.md).
//    Schuin gezien (±75°): ramen/deuren op de foto langs de gevel geteld (links = zuid): vier ramen en twee deuren in het zuidelijke deel, noordwaarts regelmatig ±2,5 m; GESCHAT binnen ±0,6 m. ──
const g22 = gevel('0014100010925043', [-285.5, 203.6], [-279.6, 174.2]);
const KLOOSTER = '95807e', WITK = 'e3d6c8', LEIDAK = '3b3f46', DEURGROEN = '1f2a25', PLINT = '3a312c', STEEN = 'c9c6bc';
huis(k, {
  knoop: 'ak22-voor', W: g22.breedte, mat: 'baksteen', col: KLOOSTER, eave: 5.2, winCol: WITK, glass: GLAS,
  rows: [
    { y0: 0.85, y1: 3.3, cols: [1.2, 6.6, 9.3, 11.8, 17.2, 19.7, 22.2, 24.7, 27.2, 28.9], w: 1.05, arch: 0.45, rows: 6, paneO: { colour: WITK, arched: 0.45, cols: 2 }, sill: true },
    { y0: 0.0, y1: 3.05, cols: [4.0, 14.4], w: 1.05, arch: 0.45, rows: 5, paneO: { colour: DEURGROEN, glass: DEURGROEN, arched: 0.45, cols: 1 }, sill: false },
  ],
  top: { kind: 'trap', x0: 23.6, x1: 27.2, top: 8.4, neck: 1.3, steps: 3, col: KLOOSTER },
  roof: { y0: 5.3, y1: 8.25, diep: 9, col: LEIDAK, uit: 0.35 },
  extra: (c) => {
    k.mat('baksteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.75, WALL + 0.04, PLINT); // donkere plint
    // goot/lijst onder het dak
    k.mat('natuursteen').block(c.L - 0.05, 5.0, 0, c.R + 0.05, 5.25, WALL + 0.25, 'b9a99a');
    // gevelstenen (cartouches) in witte steen
    k.mat('natuursteen');
    k.block(c.s(2.4) - 0.75, 3.35, WALL, c.s(2.4) + 0.75, 4.55, WALL + 0.09, STEEN);
    k.block(c.s(2.4) - 0.55, 3.55, WALL + 0.09, c.s(2.4) + 0.55, 4.35, WALL + 0.12, '7d776c');
    k.block(c.s(8.0) - 0.3, 3.5, WALL, c.s(8.0) + 0.3, 4.2, WALL + 0.07, STEEN);
    k.block(c.s(10.6) - 0.2, 3.4, WALL, c.s(10.6) + 0.2, 4.1, WALL + 0.07, STEEN);
    // witte stoelen rond de deuren
    k.mat('natuursteen');
    for (const x of [4.0, 14.4]) k.block(c.s(x) - 0.72, 0, WALL, c.s(x) - 0.55, 2.9, WALL + 0.06, 'ddd3c4'), k.block(c.s(x) + 0.55, 0, WALL, c.s(x) + 0.72, 2.9, WALL + 0.06, 'ddd3c4');
  },
});

// ── Akerkstraat 20 (BAG 0014100022192051, 9,96 m, BAG h 13,41; nieuwbouw 2018): vier lagen met donkergroen geglazuurd tegelwerk, op de begane grond een donkere glaspui met gouden kozijnen, op de eerste en tweede laag een gebogen glazen erker met gouden basis, diepe ramen met lichte omlijsting.
//    Kleur gemeten: Mapillary 162584292471824 (2020-07-08, bewolkt), tegels vak 1910,350,50,600 → #696752 (vak 1500,150,100,200: #7b7b6e bovenin, lichter door reflectie); gouden delen geschat #b8964a. Geen wb: geschat.
//    Alleen schuin vanaf het noorden gezien (±70°) en de pui van dichtbij (dashcam 2021-06-22, 420391752284524): ramen en erker GESCHAT binnen ±0,7 m. ──
const g20 = gevel('0014100022192051', [-285.7, 204.6], [-287.5, 214.4]);
const TEGEL = '696752', GOUD = 'b8964a', GOUD2 = '8a7036';
huis(k, {
  knoop: 'ak20-voor', W: g20.breedte, mat: 'baksteen', col: TEGEL, eave: 13.3, winCol: GOUD2, glass: GLAS,
  puiH: 4.3,
  rows: [
    { y0: 5.4, y1: 7.9, cols: [8.0], w: 1.8, rows: 5, paneO: { colour: GOUD2, cols: 2 } },
    { y0: 8.7, y1: 11.1, cols: [2.3, 8.0], w: 1.6, rows: 5, paneO: { colour: GOUD2, cols: 2 } },
    { y0: 11.6, y1: 13.0, cols: [2.3, 5.1, 8.0], w: 1.5, rows: 3, paneO: { colour: GOUD2, cols: 2 } },
  ],
  extra: (c) => {
    // begane grond: donkere glaspui met gouden stijlen en plint
    k.mat('glas').add([[c.L + 0.2, 0.55, WALL - 0.02], [c.R - 0.2, 0.55, WALL - 0.02], [c.R - 0.2, 4.1, WALL - 0.02], [c.L + 0.2, 4.1, WALL - 0.02]], [[0, 1, 2, 3]], '1c2a2a');
    k.mat('schrijnwerk');
    for (const x of [0.2, 2.6, 5.0, 7.4, 9.76]) k.block(c.s(x) - 0.05, 0.4, WALL - 0.04, c.s(x) + 0.05, 4.15, WALL + 0.04, GOUD);
    k.block(c.L + 0.15, 0.4, WALL - 0.04, c.R - 0.15, 0.6, WALL + 0.04, GOUD);
    k.block(c.L + 0.15, 4.1, WALL - 0.04, c.R - 0.15, 4.35, WALL + 0.04, GOUD);
    // glazen erker (eerste en tweede laag): gouden basis, glasfront, gouden lijst
    k.mat('schrijnwerk').block(c.s(3.7), 4.35, 0, c.s(6.3), 5.0, WALL + 0.6, GOUD);
    k.mat('glas').add([[c.s(3.8), 5.0, WALL + 0.6], [c.s(6.2), 5.0, WALL + 0.6], [c.s(6.2), 9.4, WALL + 0.6], [c.s(3.8), 9.4, WALL + 0.6]], [[0, 1, 2, 3]], '4d5d64');
    k.mat('schrijnwerk');
    for (const x of [3.7, 5.0, 6.3]) k.block(c.s(x) - 0.04, 5.0, WALL + 0.5, c.s(x) + 0.04, 9.4, WALL + 0.62, GOUD2);
    k.block(c.s(3.7), 9.4, 0, c.s(6.3), 9.65, WALL + 0.65, GOUD2);
    k.mat('natuursteen').block(c.L - 0.03, 13.3, 0, c.R + 0.03, 13.6, WALL + 0.1, '8f8d89'); // afdekrand plat dak
  },
});

// ── Akerkstraat 19/21 (BAG 0014100010930447, 5,80 m, BAG h 8,46; 1897): donkere roodbruine baksteen met ochre-gele banden en lateien, witte kozijnen in groepen van drie smalle ramen, begane grond met twee ramen en deur, crème kroonlijst met gele rand.
//    Kleur gemeten: Mapillary 283081413536804 (2020-07-08, bewolkt), baksteen tussen de banden vak 1000,560,25,70 → #6b615c (vak 1002,447,30,36 met voeg: #888078); ochre geschat #d9a92e (foto), crème kroonlijst #d8cdb8 geschat. Geen wb: geschat.
//    Schuin gezien (±75°), smal en deels verborgen door 23: ramen/banden GESCHAT. ──
const g19 = gevel('0014100010930447', [-276.7, 188.7], [-277.8, 194.4]);
const BR19 = '6b615c', OCHER = 'd9a92e', CREME = 'd8cdb8', WITR = 'e9e4d6';
huis(k, {
  knoop: 'ak19-voor', W: g19.breedte, mat: 'baksteen', col: BR19, eave: 8.1, winCol: WITR, glass: GLAS,
  rows: [
    { y0: 0.55, y1: 2.9, cols: [1.1, 2.9], w: 1.2, rows: 4, paneO: { colour: WITR, cols: 2 } },
    { y0: 3.9, y1: 6.2, cols: [1.0, 2.9, 4.8], w: 0.95, rows: 5, paneO: { colour: WITR, cols: 2 } },
    { y0: 6.75, y1: 8.0, cols: [1.0, 2.9, 4.8], w: 0.95, rows: 3, paneO: { colour: WITR, cols: 2 } },
  ],
  cornice: { y: 8.1, col: CREME, big: 1.0 },
  roof: { y0: 8.9, y1: 9.5, diep: 6, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen');
    for (const y of [3.45, 6.3]) k.block(c.L - 0.01, y, 0, c.R + 0.01, y + 0.2, WALL + 0.04, OCHER); // gele banden
    for (const y of [3.35, 6.6]) k.block(c.L - 0.01, y, 0, c.R + 0.01, y + 0.1, WALL + 0.04, OCHER);
    k.block(c.L - 0.01, 8.0, 0, c.R + 0.01, 8.12, WALL + 0.06, OCHER);
    // voordeur rechts met bovenlicht
    k.mat('schrijnwerk').block(c.s(4.95) - 0.6, 0, WALL, c.s(4.95) + 0.6, 3.3, WALL + 0.05, WITR);
    k.block(c.s(4.95) - 0.46, 0, WALL + 0.05, c.s(4.95) + 0.46, 2.4, WALL + 0.09, '2a2a2e');
    k.pane(c.s(4.95), 2.45, 3.2, 0.92, { z: WALL + 0.06, colour: WITR, glass: GLAS, cols: 2, rows: 1, frame: 0.04, depth: 0.04 });
  },
});

const delen = [
  { knoop: 'ak22-voor', bag: '0014100010925043', gevel: g22 },
  { knoop: 'ak20-voor', bag: '0014100022192051', gevel: g20 },
  { knoop: 'ak19-voor', bag: '0014100010930447', gevel: g19 },
];
save('akerkstraat-3', k, delen, { bron: 'docs/panden/akerkstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
