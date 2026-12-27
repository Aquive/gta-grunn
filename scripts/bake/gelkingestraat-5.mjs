// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gelkingestraat, plak 5 (zuidelijk deel tot de Carolieweg). Oostwand (gevels kijken naar het westen): 56, 58 (twee delen), Carolieweg 16-1. Westwand (gevels kijken naar het oosten): 43, 49a, Carolieweg 16.
// Bakken: node scripts/bake/gelkingestraat-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gelkingestraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, schijf } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;
/** Donkere achterwand in een puigat (anders zie je de BAG-schil). */
const achter = (c, h, col = '1c1a18') => k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, h, WALL - 0.1, col);

// ── Gelkingestraat 56 (BAG 0014100010951595, 6,1 m, BAG h 13,33; 1910; 56a-g): gele/okerkleurige baksteen met zandstenen banden, drie lagen witte schuiframen, begane grond met zwarte plint en witte roedenramen (SpareRibs House).
//    Kleur gemeten: Mapillary 3001669480114339 (2020-06, bewolkt), vak 416,55,48,273 → zie docs/panden/gelkingestraat-5.md (bewolkt = geschat).
//    Schuin gezien (±52°, 16 m); assen, hoogtes en roedenverdeling geschat. Naam SpareRibs House = echte naam op de foto. ──
const g56 = gevel('0014100010951595', [172.6, 311.9], [173.9, 317.9]);
const OK56 = 'c3a182', ZAND56 = 'e0d6bd';
huis(k, {
  knoop: 'gk56-voor', W: g56.breedte, mat: 'baksteen', col: OK56, eave: 12.2, winCol: 'f2f0ea', sillCol: ZAND56, glass: '1f282c', puiH: 3.6,
  rows: [4.7, 7.9, 10.4].map((y0, i) => ({ y0, y1: y0 + (i === 2 ? 1.5 : 2.3), cols: [1.5, 4.5], w: 1.5, rows: i === 2 ? 3 : 4, paneO: { colour: 'f2f0ea', cols: 2 } })),
  cornice: { y: 12.2, col: ZAND56, big: 1.0 },
  roof: { y0: 12.5, y1: 13.3, diep: 8, col: '4a4b50', uit: 0.25 },
  pui: (c) => {
    achter(c, 3.6, '1b1b1b');
    k.mat('schrijnwerk').block(c.L, 0, 0, c.R, 0.9, WALL + 0.04, '1b1b1b'); // zwarte plint
    k.pane(c.s(2.35), 0.9, 3.3, 3.8, { z: WALL - 0.04, colour: 'f4f2ec', glass: '262a2c', cols: 4, rows: 3, frame: 0.07, depth: 0.09 });
    k.pane(c.s(5.2), 0.9, 3.3, 1.1, { z: WALL - 0.04, colour: 'f4f2ec', glass: '262a2c', cols: 1, rows: 3, frame: 0.07, depth: 0.09 });
    merkBord(k, 'SpareRibs House', { x: c.s(3.05), y: 3.3, z: WALL + 0.02, w: 5.6, h: 0.9, tekst: 'SpareRibs HOUSE', bord: true, bg: 'f2f2f0', fg: '2b3d73', font: 'archivo', frac: 0.55, bordDiepte: 0.04, pad: 0.3 });
  },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [4.45, 7.65, 10.15]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.14, WALL + 0.04, ZAND56); // zandstenen banden
  },
});

// ── Gelkingestraat 43 (BAG 0014100010946344, 10,3 m in twee geveldelen (6,2 + 4,0 m), BAG h 14,73; 1995): rode baksteen met zandstenen banden, vier lagen witte ramen met verticale roedenverdeling, begane grond met muntgroene kozijnen; uithangbord Haastje Repje.
//    Kleur gemeten: Commons 'Gelkingestraat 41.jpg' (2014-03-02, linkerbuur, CC BY-SA 3.0 nl, bewolkt), vak 384,51,256,230 → zie docs/panden/gelkingestraat-5.md (geschat).
//    Gezien op Mapillary 3001669480114339 (grazend) en als linkerbuur van nr. 41; assen en hoogtes geschat. ──
const g43 = gevel('0014100010946344', [165, 319.4], [168.3, 329.2]);
const R43 = 'a36e65', MINT = '9fd0b8';
huis(k, {
  knoop: 'gk43-voor', W: g43.breedte, mat: 'baksteen', col: R43, eave: 14.2, winCol: 'f0eee8', sillCol: 'd9d0c0', glass: '1d2328', puiH: 4.0,
  rows: [4.7, 7.6, 10.5, 12.9].map((y0, i) => ({ y0, y1: y0 + (i === 3 ? 1.1 : 2.0), cols: [1.5, 4.0, 6.5, 9.0], w: 1.5, rows: i === 3 ? 2 : 4, paneO: { colour: 'f0eee8', cols: 2 } })),
  pui: (c) => {
    achter(c, 4.0, '1f2224');
    for (const x of [1.4, 3.9, 6.4, 8.9]) k.pane(c.s(x), 0.3, 3.5, 2.3, { z: WALL - 0.04, colour: MINT, glass: '23292b', cols: 1, rows: 2, frame: 0.09, depth: 0.1 });
    k.mat('schrijnwerk').block(c.L, 3.6, 0, c.R, 4.0, WALL + 0.06, '2f3538'); // donkere band boven de etalages
  },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [4.45, 7.35, 10.25, 12.65]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.12, WALL + 0.04, 'd9d0c0');
    k.block(c.L - 0.02, 14.2, 0, c.R + 0.02, 14.5, WALL + 0.12, 'd9d0c0'); // dakrand
    schijf(k, c.s(1.0), 4.6, WALL + 0.35, 0.4, 'efe3c2', 0.04); // uithangbord Haastje Repje
    k.mat('ijzer').block(c.s(0.9), 4.55, WALL, c.s(1.1), 4.65, WALL + 0.36, '2a2a2c');
  },
});

// ── Gelkingestraat 49a (BAG 0014100010937327, 10,0 m, BAG h 12,98; hier 49a/49b): modern kantoor- en winkelblok: begane grond van gepolijst donker graniet met luchtroosters en een donkere inrit/ingang, daarboven een vliesgevel van groenblauw glas met lichte aluminium profielen.
//    Kleuren geschat uit Mapillary 4316950981671531 (2020-06, bewolkt, schuin ±60°); glas weerspiegelt de lucht: geen betrouwbare wandkleur, dus geschat.
//    Maten: BAG-breedte, 6 vakken van ~1,65 m, vier lagen glas; ingang en roosters uit de foto geschat. ──
const g49 = gevel('0014100010937327', [168.6, 330.2], [171.9, 339.6]);
huis(k, {
  knoop: 'gk49a-voor', W: g49.breedte, mat: 'steenplaat', col: '72716e', eave: 4.4, winCol: 'b8c0c0', glass: '1f282c',
  rows: [],
  pui: null,
  extra: (c) => {
    // ingang: donkere nis
    k.mat('schrijnwerk').block(c.s(1.3), 0, WALL - 0.04, c.s(3.7), 3.1, WALL + 0.02, '151a1e');
    k.pane(c.s(5.55), 1.5, 3.2, 1.0, { z: WALL, colour: 'b9b6ae', glass: '4a4d50', cols: 1, rows: 9, frame: 0.05, depth: 0.08 }); // luchtroosters
    k.pane(c.s(6.95), 1.5, 3.2, 1.0, { z: WALL, colour: 'b9b6ae', glass: '4a4d50', cols: 1, rows: 9, frame: 0.05, depth: 0.08 });
    k.mat('schrijnwerk').block(c.s(8.1), 1.2, WALL, c.s(8.7), 3.0, WALL + 0.03, '1a1a1c'); // affiche
    // vliesgevel boven: lichte profielen, groenblauw glas
    k.mat('schrijnwerk').block(c.L, 4.4, 0, c.R, 4.7, WALL + 0.25, 'cfd3d0'); // vloerband
    k.mat('glas').add([[c.L, 4.7, WALL + 0.04], [c.R, 4.7, WALL + 0.04], [c.R, 12.8, WALL + 0.04], [c.L, 12.8, WALL + 0.04]], [[0, 1, 2, 3]], '5f8189');
    k.mat('schrijnwerk');
    const bays = 6;
    for (let i = 0; i <= bays; i++) k.block(c.s((c.W * i) / bays) - 0.05, 4.7, WALL, c.s((c.W * i) / bays) + 0.05, 12.9, WALL + 0.14, 'c6cdcb');
    for (const y of [4.7, 6.7, 8.7, 10.7, 12.8]) k.block(c.L, y - 0.05, WALL, c.R, y + 0.05, WALL + 0.14, 'c6cdcb');
    k.block(c.L, 12.8, 0, c.R, 13.0, WALL + 0.2, 'cfd3d0'); // dakrand
  },
});

// ── Carolieweg 16 (BAG 0014100010944508, 16,0 m, BAG h 13,69; 1932; hier Carolieweg 14a/16): witgepleisterd pand met witte kozijnen en donkere ruiten, begane grond met etalage en donkergroene deur.
//    GESCHAT: alleen op de rand van Mapillary 950011488872519 en 219922326261479 gezien (schuin, ±50°, 14 m); kleur van het witte stuc uit het vak 1693,314,55,96 (zie docs/panden/gelkingestraat-5.md); assen en hoogtes geschat. ──
const gC16 = gevel('0014100010944508', [171.9, 339.6], [177.9, 354.4]);
const C16 = 'bab5a5';
huis(k, {
  knoop: 'gkC16-voor', W: gC16.breedte, mat: 'pleister', col: C16, eave: 11.9, winCol: 'f4f2ec', sillCol: 'b8b6ae', glass: '1d2328', puiH: 4.2,
  rows: [4.9, 8.4].map((y0) => ({ y0, y1: y0 + 2.7, cols: [1.5, 4.1, 6.7, 9.3, 11.9, 14.5], w: 1.3, rows: 5, paneO: { colour: 'f4f2ec', cols: 2 } })),
  cornice: { y: 11.8, col: 'f1efe8', big: 1.3 },
  roof: { y0: 12.1, y1: 13.69, diep: 9, col: '4a4b50', uit: 0.3 },
  pui: (c) => {
    achter(c, 4.2, '24282a');
    k.pane(c.s(6.2), 0.4, 3.9, 10.8, { z: WALL - 0.04, colour: 'f4f2ec', glass: '262b2d', cols: 6, rows: 1, frame: 0.09, depth: 0.1 });
    k.mat('schrijnwerk').block(c.s(12.2), 0.1, WALL - 0.05, c.s(13.6), 3.4, WALL + 0.06, '1e3a2e'); // deur
    k.mat('natuursteen').block(c.L, 4.0, 0, c.R, 4.25, WALL + 0.12, 'cfccc2');
  },
});

// ── Gelkingestraat 58 (BAG 0014100010948961, twee geveldelen, BAG h 10,54; 1903; horeca): (a) 4,6 m rode baksteen met witte houten erker over twee lagen en kastanjebruine pui (restaurant Proevens); (b) 8,0 m crèmekleurig gepleisterd pand met sierlijsten en getoogde ramen op een grijze rustica-plint (igi groen).
//    Kleur gemeten: (a) Mapillary 3001669480114339 (2020-06, bewolkt), vak 519,171,113,89; (b) Mapillary 4316950981671531 (2020-06), vak 202,150,89,180 → zie docs/panden/gelkingestraat-5.md (bewolkt = geschat).
//    Schuin gezien (±55°, 12 m): assen, hoogtes en de erker geschat. Namen = echte namen op de foto (Proevens, igi groen). ──
const g58a = gevel('0014100010948961', [173.3, 320.7], [174.9, 325]);
const BR58 = '835648';
huis(k, {
  knoop: 'gk58a-voor', W: g58a.breedte, mat: 'baksteen', col: BR58, eave: 11.2, winCol: 'f2efe6', sillCol: 'e0d6bd', glass: '1d2328', puiH: 3.9,
  rows: [
    { y0: 9.9, y1: 10.9, cols: [2.3], w: 1.4, rows: 2, paneO: { colour: 'f2efe6', cols: 2 } },
  ],
  cornice: { y: 11.2, col: 'e0d6bd', big: 1.0 },
  roof: { y0: 11.5, y1: 12.2, diep: 8, col: '4a4b50', uit: 0.25 },
  pui: (c) => {
    achter(c, 3.9, '2a1a1c');
    k.pane(c.s(2.3), 0.4, 3.6, 3.6, { z: WALL - 0.04, colour: '5a1f26', glass: '2a2224', cols: 2, rows: 2, frame: 0.1, depth: 0.1 });
    k.mat('natuursteen').block(c.L, 3.7, 0, c.R, 3.95, WALL + 0.1, 'e0d6bd');
    merkBord(k, 'Proevens', { x: c.s(2.3), y: 3.2, z: WALL + 0.04, w: 1.5, h: 0.35, tekst: 'Proevens', bord: true, bg: 'f2f2f2', fg: '1f4aa0', font: 'archivo', frac: 0.6, bordDiepte: 0.04, pad: 0.12 });
  },
  extra: (c) => {
    // witte houten erker over twee lagen
    k.mat('schrijnwerk').block(c.s(0.7), 4.6, WALL, c.s(3.9), 9.4, WALL + 0.95, 'efede6');
    k.pane(c.s(2.3), 4.9, 9.0, 3.0, { z: WALL + 0.96, colour: 'efede6', glass: '6e7f84', cols: 4, rows: 7, frame: 0.05, depth: 0.04 });
    k.mat('dak').block(c.s(0.6), 9.4, WALL, c.s(4.0), 9.6, WALL + 1.05, '5a5c60');
    k.mat('natuursteen'); for (const y of [4.45, 9.65]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.12, WALL + 0.04, 'e0d6bd');
  },
});
const g58b = gevel('0014100010948961', [175.4, 324.8], [178.4, 332.2]);
const C58 = 'b9ad8f';
huis(k, {
  knoop: 'gk58b-voor', W: g58b.breedte, mat: 'pleister', col: C58, eave: 10.0, winCol: '3a3a38', sillCol: 'b7ada0', glass: '1d2328', puiH: 2.9,
  rows: [
    { y0: 4.1, y1: 6.9, cols: [1.1, 3.0, 4.9, 6.8], w: 1.1, arch: 0.45, rows: 4, paneO: { colour: '3a3a38', arched: 0.45, cols: 1 } },
    { y0: 7.4, y1: 9.4, cols: [1.1, 3.0, 4.9, 6.8], w: 1.1, arch: 0.45, rows: 3, paneO: { colour: '3a3a38', arched: 0.45, cols: 1 } },
  ],
  cornice: { y: 9.9, col: 'f4ecc8', big: 1.2 },
  roof: { y0: 10.2, y1: 10.54, diep: 8, col: '4a4b50', uit: 0.25 },
  pui: (c) => {
    achter(c, 2.9, '1f1f1f');
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 2.4, WALL + 0.06, 'a39d96'); // grijze rustica-plint
    for (const y of [0.6, 1.2, 1.8]) k.block(c.L, y - 0.02, WALL + 0.06, c.R, y + 0.02, WALL + 0.09, '7d7770');
    k.mat('schrijnwerk').block(c.L, 2.4, 0, c.R, 3.0, WALL + 0.07, '2a2a2c'); // donkere band
    for (const x of [1.4, 3.6, 5.8]) k.pane(c.s(x), 0.7, 2.0, 1.0, { z: WALL + 0.07, colour: '4a4a4c', glass: '2b3536', cols: 1, rows: 1, frame: 0.06, depth: 0.05 });
  },
  extra: (c) => {
    merkBord(k, 'igi groen', { x: c.s(4.0), y: 3.25, z: WALL + 0.03, w: 3.0, h: 0.55, tekst: 'igi groen', bord: false, fg: '3fae49', font: 'archivo', frac: 0.9 });
    k.mat('natuursteen'); for (const y of [3.95, 7.2]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.12, WALL + 0.05, 'b7ada0');
  },
});

// ── Carolieweg 16-1 (BAG 0014100010917973, 17,2 m, BAG h 12,79; 1885, monument; hier Carolieweg 16-1/18, Gelkingestraat 64a): rode baksteen met okergele kozijnen, op de begane grond zes boogvormige etalages met rode penanten (Apriori), daarboven twee lagen hoge ramen.
//    Kleur gemeten: Mapillary 866232817259865 / 950011488872519 (2020-06, bewolkt) → zie docs/panden/gelkingestraat-5.md (geschat).
//    Schuin gezien (±45°, 11 m); aantal bogen en ramen geschat. Naam Apriori = verticaal opschrift in de ruiten (niet nagebouwd). ──
const gC161 = gevel('0014100010917973', [178.4, 332.2], [185, 348.1]);
const R161 = 'c58b73', GEEL = 'cfa92a';
huis(k, {
  knoop: 'gkC161-voor', W: gC161.breedte, mat: 'baksteen', col: R161, eave: 12.3, winCol: GEEL, sillCol: 'cfc3a8', glass: '262a2c', puiH: 4.1,
  rows: [4.9, 8.6].map((y0) => ({ y0, y1: y0 + 2.9, cols: [1.45, 4.3, 7.2, 10.05, 12.9, 15.75], w: 1.4, rows: 4, paneO: { colour: GEEL, cols: 2 } })),
  roof: { y0: 12.4, y1: 12.79, diep: 8, col: '4a4b50', uit: 0.2 },
  pui: (c) => {
    achter(c, 4.1, '24282a');
    for (const x of [1.45, 4.3, 7.2, 10.05, 12.9, 15.75]) k.pane(c.s(x), 0.35, 3.9, 2.3, { z: WALL - 0.04, colour: GEEL, glass: '2d3234', arched: 0.5, cols: 2, rows: 2, frame: 0.1, depth: 0.1 });
    k.mat('baksteen'); for (const x of [0.0, 2.9, 5.75, 8.6, 11.45, 14.3, 17.0]) k.block(c.s(x) - 0.15, 0, 0, c.s(x) + 0.15, 4.1, WALL + 0.12, 'a8281f'); // rode penanten
  },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [4.2, 8.35]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.14, WALL + 0.04, 'cfc3a8');
    k.block(c.L - 0.02, 12.3, 0, c.R + 0.02, 12.55, WALL + 0.14, 'cfc3a8'); // dakrand
  },
});

const delen = [
  { knoop: 'gk56-voor', bag: '0014100010951595', gevel: g56 },
  { knoop: 'gk43-voor', bag: '0014100010946344', gevel: g43 },
  { knoop: 'gk49a-voor', bag: '0014100010937327', gevel: g49 },
  { knoop: 'gkC16-voor', bag: '0014100010944508', gevel: gC16 },
  { knoop: 'gk58a-voor', bag: '0014100010948961', gevel: g58a },
  { knoop: 'gk58b-voor', bag: '0014100010948961', gevel: g58b },
  { knoop: 'gkC161-voor', bag: '0014100010917973', gevel: gC161 },
];
save('gelkingestraat-5', k, delen, { bron: 'docs/panden/gelkingestraat-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
