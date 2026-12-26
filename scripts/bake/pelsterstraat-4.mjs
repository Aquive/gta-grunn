// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Pelsterstraat, plak 4. Westwand (oneven, gevels kijken naar het oosten; links = zuid): 31 (nieuwbouw 2023) en 37 (voormalige Rijks-HBS, rijksmonument 18652). Oostwand (even, gevels kijken naar het westen; links = noord): 26, 28, 30 (28-32 = gemeentelijk monument, functionalisme).
// Bakken: node scripts/bake/pelsterstraat-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/pelsterstraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'efece4', GLAS = '1d2328';
const dak = (id) => bagPand(id).roofColor.slice(1);

// ── Pelsterstraat 37 (BAG 0014100010948911, rijksmonument 18652, 1862; ex Rijks-HBS, arch. J.G. van Beusekom; kantoor): dertien traveeën, twee bouwlagen, rode baksteen op donkere plint,
//    hoge ramen met cream hardstenen omlijsting (beneden 8, boven 6 ruiten), middenrisaliet van drie traveeën met omlijste ingang, kroonlijst, leien schilddak.
//    Kleur gemeten: Commons 'Groningen Pelsterstraat 37.JPG' (CC BY-SA 3.0 nl, 2010, bewolkt en nat, schuin op de wand): baksteen vak 585,660,70,340 → #685248 (bewolkt = geschat; nat); omlijsting vak 533,680,26,270 → #828176; plint vak 300,1250,600,120 → #494b4d.
//    Frontaal niet gezien: asverdeling uit het aantal traveeën (13) over de BAG-breedte; ramen- en verdiepingshoogtes uit de foto geschat.
const BAG37 = '0014100010948911';
const g37 = gevel(BAG37, [38.5, 402.7], [16.0, 359.7]);
const W37 = g37.breedte, N = 13, P = W37 / N;
const axen = Array.from({ length: N }, (_, i) => +(P * (i + 0.5)).toFixed(3));
const DEURAS = axen[6];
huis(k, {
  knoop: 'ps37-voor', W: W37, mat: 'baksteen', col: '685248', eave: 10.2, winCol: '828176', glass: GLAS,
  rows: [
    { y0: 1.1, y1: 4.7, cols: axen.filter((_, i) => i !== 6), w: 1.4, rows: 8, paneO: { colour: '26282b', cols: 2 } },
    { y0: 5.7, y1: 8.9, cols: axen, w: 1.4, rows: 6, paneO: { colour: '26282b', cols: 2 } },
  ],
  cornice: { y: 10.2, col: '9a9a8c', big: 1.6 },
  roof: { y0: 10.9, y1: 14.41, diep: 10, col: dak(BAG37), uit: 0.4 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 0.95, WALL + 0.06, '494b4d'); // donkere plint
    // omlijste ingang (midden van het risaliet): donkere deur, cream omlijsting en kalf op consoles
    const x = c.s(DEURAS);
    k.mat('schrijnwerk').block(x - 0.95, 0.95, WALL, x + 0.95, 4.5, WALL + 0.17, '828176');
    k.block(x - 0.7, 0.95, WALL + 0.17, x + 0.7, 3.7, WALL + 0.21, '2a2420');
    k.block(x - 0.7, 3.75, WALL + 0.17, x + 0.7, 4.3, WALL + 0.19, '14181a');
    k.mat('natuursteen').block(x - 1.25, 4.5, 0, x + 1.25, 4.8, WALL + 0.35, '9a9a8c').block(x - 1.0, 3.0, 0, x - 0.95, 4.5, WALL + 0.05, '828176');
    // trap voor de ingang
    k.block(x - 1.2, 0, 0, x + 1.2, 0.35, WALL + 0.9, '8d8a84').block(x - 1.1, 0.35, 0, x + 1.1, 0.7, WALL + 0.55, '8d8a84');
    // middenrisaliet (drie traveeën): lisenen aan weerszijden, zelfde baksteen
    k.mat('baksteen').block(c.s(axen[5] - P / 2), 0.95, WALL, c.s(axen[5] - P / 2) + 0.3, 10.2, WALL + 0.1, '685248').block(c.s(axen[7] + P / 2) - 0.3, 0.95, WALL, c.s(axen[7] + P / 2), 10.2, WALL + 0.1, '685248');
  },
});

// ── Pelsterstraat 31 (BAG 0014100040020572, 25,2 m, BAG h 13,58; bouwjaar 2023; winkel + 31-1…31d woningen, OSM-naam 'Jakob Ferdinand Sijpko Domela Nieuwenhuis Nijegaard'): nieuwbouwblok van vier lagen.
//    GESCHAT (geen foto: de Commons-foto's zijn van vóór de nieuwbouw, Mapillary dekt dit deel niet): baksteen in grijsbruin, regelmatig raamraster, winkelpui op de begane grond, plat dak met opstaande rand. Kleur geschat #8b7e72.
const BAG31 = '0014100040020572';
const g31 = gevel(BAG31, [15.8, 358.9], [4.6, 336.3]);
const cols31 = Array.from({ length: 9 }, (_, i) => +(1.5 + i * ((g31.breedte - 3.0) / 8)).toFixed(3));
huis(k, {
  knoop: 'ps31-voor', W: g31.breedte, mat: 'baksteen', col: '8b7e72', eave: 12.6, winCol: '3a3f45', glass: GLAS, puiH: 3.6,
  pui: (c) => {
    const n = 4, w = (c.W - 0.6) / n;
    for (let i = 0; i < n; i++) k.pane(c.s(0.3 + w * (i + 0.5)), 0.4, 3.4, w - 0.1, { z: WALL - 0.06, colour: '3a3f45', glass: GLAS, cols: 2, rows: 1, transom: 2.7, frame: 0.07 });
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.4, WALL + 0.04, '5a5d61');
  },
  rows: [
    { y0: 4.5, y1: 6.7, cols: cols31, w: 1.3, rows: 3, sill: true },
    { y0: 7.8, y1: 10.0, cols: cols31, w: 1.3, rows: 3 },
    { y0: 11.0, y1: 12.3, cols: cols31, w: 1.3, rows: 2 },
  ],
  extra: (c) => { k.mat('natuursteen').block(c.L - 0.03, 12.6, 0, c.R + 0.03, 13.1, WALL + 0.14, '6f7276'); },
});

// ── Pelsterstraat 26 (BAG 0014100010927655, 8,3 m, BAG h 9,28; 1915; wonen, 26a): gepleisterd pand van drie lagen; alleen de zuidelijke rand gezien (links op de foto van nr 28-30b): crème stuc, donkerblauwe deur rechts, hoog raam met witte omlijsting erboven, kroonlijst.
//    Kleur gemeten: Commons 'Pelsterstraat 28-30b.jpg' (CC BY-SA 4.0, 2017-03-11 15:49) stuc vak 100,1450,55,200 --schaduw --wit 285,1125,17,310 (wit kozijn van nr 28) → #d6bd95; deur vak 0,1700,60,350 → #1f273c. De rest van de gevel (assen, deur- en raamverdeling) geschat.
const BAG26 = '0014100010927655';
const g26 = gevel(BAG26, [21.9, 345.4], [25.4, 352.9]);
const W26 = g26.breedte;
huis(k, {
  knoop: 'ps26-voor', W: W26, mat: 'pleister', col: 'd6bd95', eave: 8.0, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 2.9, cols: [1.3, 4.2], w: 1.1, rows: 4 },
    { y0: 3.7, y1: 6.0, cols: [1.3, 4.2, W26 - 0.9], w: 1.1, rows: 5 },
    { y0: 6.7, y1: 7.8, cols: [1.3, 4.2, W26 - 0.9], w: 1.0, rows: 3 },
  ],
  cornice: { y: 8.0, col: WIT, big: 1.0 },
  roof: { y0: 8.6, y1: 9.28, diep: 7, col: dak(BAG26), uit: 0.2 },
  extra: (c) => {
    const x = W26 - 0.9;
    k.mat('schrijnwerk').block(c.s(x) - 0.65, 0.3, WALL, c.s(x) + 0.65, 3.1, WALL + 0.07, WIT);
    k.block(c.s(x) - 0.5, 0.3, WALL + 0.07, c.s(x) + 0.5, 2.8, WALL + 0.1, '1f273c'); // donkerblauwe deur (gezien)
    k.mat('natuursteen').block(c.L - 0.01, 0, 0, c.R + 0.01, 0.5, WALL + 0.05, '6a6d70');
  },
});

// ── Pelsterstraat 28 (BAG 0014100010955941, 5,2 m, BAG h 9,31; 1930; gemeentelijk monument 'Pelsterstraat 28, 30 en 32, bedrijfspand met wonen', functionalisme): drie lagen rode baksteen met brede bandvensters in witte kozijnen met een smal blauwgrijs draairaam,
//    begane grond met grijze aluminium glaspui, rechts een klein raam met wit rolluik, glazen (matglas) balkonhek, grijze afdekrand.
//    Kleur gemeten: Commons 'Pelsterstraat 28-30b.jpg' (CC BY-SA 4.0, 2017-03-11 15:49), baksteen vak 350,1550,550,55 --schaduw --wit 285,1125,17,310 (wit kozijn, #e1e2e4) → #9f644d (geen overbelichting; bewolkt-gemiddelde zou #aa6147 zijn).
//    Frontaal gezien (± 93 px/m op de 5,2 m BAG-breedte); balkonhoogte en rechterbovenhoek (nr 30) geschat.
const BAG28 = '0014100010955941';
const g28 = gevel(BAG28, [25.4, 352.9], [27.5, 357.7]);
const BR = '9f644d';
huis(k, {
  knoop: 'ps28-voor', W: g28.breedte, mat: 'baksteen', col: BR, eave: 8.4, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.25, y1: 2.45, cols: [1.65], w: 2.5, sill: false, rows: 1, paneO: { colour: '8a8f94', cols: 4 } },
    { y0: 0.85, y1: 1.6, cols: [4.3], w: 0.6, sill: false, rows: 4, paneO: { colour: WIT, cols: 1 } },
    { y0: 2.85, y1: 4.75, cols: [1.45], w: 2.5, rows: 2, paneO: { colour: WIT, cols: 3 } },
    { y0: 2.9, y1: 4.7, cols: [2.95], w: 0.45, rows: 4, sill: false, paneO: { colour: '3f4a56', cols: 1 } },
    { y0: 2.75, y1: 4.05, cols: [4.25], w: 0.9, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 5.1, y1: 7.5, cols: [1.45], w: 2.5, rows: 2, paneO: { colour: WIT, cols: 3 } },
    { y0: 5.2, y1: 7.4, cols: [2.95], w: 0.45, rows: 5, sill: false, paneO: { colour: '3f4a56', cols: 1 } },
  ],
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(3.45), 4.15, WALL, c.R, 5.0, WALL + 0.12, 'a5b2a6').block(c.s(3.45), 4.05, WALL, c.R, 4.15, WALL + 0.14, '6d7378'); // matglazen balkonhek met afdekrand
    k.mat('natuursteen').block(c.L - 0.02, 8.4, 0, c.R + 0.02, 8.6, WALL + 0.08, '7d8186'); // grijze afdekrand
  },
});

// ── Pelsterstraat 30 (BAG 0014100010927654, 7,0 m, BAG h 12,54; 1936; zelfde gemeentelijk monument): hoger blok van vier lagen: begane grond met doorgang (ijzeren hekken) en winkelpui, erboven een breed erkerraam over de volle breedte in witte kozijnen,
//    een groot raam op de tweede laag, een terugliggende derde laag en een glazen dakterrashek. Kleur = nr 28 (#9f644d, zelfde foto).
//    Alleen de linker ±2 m gezien (foto 28-30b, rechtsonder); de rest geschat (breedte uit BAG).
const BAG30 = '0014100010927654';
const g30 = gevel(BAG30, [27.5, 357.7], [30.4, 364.1]);
const W30 = g30.breedte;
huis(k, {
  knoop: 'ps30-voor', W: W30, mat: 'baksteen', col: BR, eave: 11.7, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.3, y1: 2.5, cols: [W30 - 1.7], w: 2.8, sill: false, rows: 1, paneO: { colour: '3f444a', cols: 3 } },
    { y0: 2.9, y1: 4.6, cols: [W30 / 2], w: W30 - 0.6, rows: 2, sill: false, paneO: { colour: WIT, cols: 5 } },
    { y0: 5.4, y1: 7.7, cols: [W30 / 2 + 0.7], w: W30 - 2.0, rows: 2, paneO: { colour: WIT, cols: 3 } },
    { y0: 9.5, y1: 10.9, cols: [W30 - 1.4], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  extra: (c) => {
    k.mat('ijzer').block(c.s(0.35), 0.2, WALL, c.s(2.35), 2.7, WALL + 0.05, '3d4147'); // ijzeren hekken in de doorgang
    k.mat('natuursteen').block(c.L - 0.02, 4.6, 0, c.R + 0.02, 4.75, WALL + 0.12, WIT); // lijst onder het erkerraam
    k.mat('schrijnwerk').block(c.L, 11.7, 0, c.R, 12.0, WALL + 0.05, '6d7378').block(c.L + 0.05, 12.0, WALL - 0.02, c.R - 0.05, 12.9, WALL + 0.04, '8a948f'); // glazen terrashek op de dakrand
  },
});

const delen = [
  { knoop: 'ps37-voor', bag: BAG37, gevel: g37 },
  { knoop: 'ps31-voor', bag: BAG31, gevel: g31 },
  { knoop: 'ps26-voor', bag: BAG26, gevel: g26 },
  { knoop: 'ps28-voor', bag: BAG28, gevel: g28 },
  { knoop: 'ps30-voor', bag: BAG30, gevel: g30 },
];
save('pelsterstraat-4', k, delen, { bron: 'docs/panden/pelsterstraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
