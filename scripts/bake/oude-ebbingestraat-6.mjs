// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 6 (agent oe67). Oostwand (oneven, gevels kijken naar het westen; links = noord): 55, 53, 51, 49.
// Westwand (even, gevels kijken naar het oosten; links = zuid): 46. BAG 0014100010941658 (46a-46h) is een achterpand
// (rij van 35 m achter nr. 46, geen straatgevel, geen foto): niet gebakken.
// Bakken: node scripts/bake/oude-ebbingestraat-6.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oude-ebbingestraat-6.md.
// Foto-assen: Mapillary 284478333130198 (2012-08-04, frontaal, ~60 px/m); pixelmaten staan in de comments (m = (px - links)/60; y = (922 - py)/62).
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane, WALL } from './huisKit.mjs';
import { huisBanden, erker } from './oe67Kit.mjs';
import { loadMerkFonts, merkBord, schijf } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const SLATE = '4f535a', IJZER = '3a3f2a', KOZ_OLIJF = '6a4e2c', KOZ_ROOD = '5a2622', WIT = 'f2f2f2';
const doek = (x0, x1, y0, z0, y1, z1, col) => k.add([[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
/** IJzeren balkon met leuning: x0..x1 vanaf links, vloer y, hoogte 0,9, uit 0,45. */
const balkon = (c, x0, x1, y) => {
  k.mat('ijzer').block(c.s(x0), y, WALL, c.s(x1), y + 0.07, WALL + 0.45, IJZER);
  k.block(c.s(x0), y + 0.85, WALL + 0.42, c.s(x1), y + 0.9, WALL + 0.45, IJZER);
  for (let x = x0 + 0.08; x < x1; x += 0.2) k.block(c.s(x), y + 0.07, WALL + 0.42, c.s(x) + 0.03, y + 0.85, WALL + 0.45, IJZER);
};

// ── Oude Ebbingestraat 55 (BAG 0014100010927612, 5,86 m, BAG h 11,71; 1905): wit geschilderd huis, drie lagen met hoge witte schuiframen, een wit houten balkonerker op de tweede laag, brede witte kroonlijst met consoles; beneden een crème gebogen zonnescherm voor café 30ML.
//    Kleur: Mapillary 284478333130198 (2012-08-04, zon) wit vak 395,320,25,130 --zon → hex klemt aan #ffffff (overbelicht, gemeten gemiddelde #dedad6): GESCHAT, gebruikt #f2f2f2 (zoals Engeland). Geen wb.
//    Links aan de rand van de foto (72 px/m i.p.v. 60: wijdhoek): x = (px-105)/72,5 ; y = (880-py)/66 met py in het uitsnede-L (0,50). Bovenverdiepingen gezien, ramen geschat uit de foto. ──
const g55 = gevel('0014100010927612', [-16.2, -151.4], [-13.7, -146.1]);
huisBanden(k, {
  knoop: 'oe55-voor', W: g55.breedte, mat: 'pleister', winCol: WIT, glass: '2a3035', sillCol: 'd8d4cc',
  bands: [{ y0: 0, y1: 10.0, col: WIT, mat: 'pleister' }],
  rows: [
    { y0: 0.3, y1: 1.7, cols: [2.9], w: 4.2, rows: 2, sill: false, paneO: { colour: '3a3530', glass: '1d2328', cols: 5 } },
    { y0: 4.0, y1: 6.2, cols: [1.45, 3.0, 4.8], w: 0.85, rows: 4, paneO: { colour: WIT } },
    { y0: 7.3, y1: 9.2, cols: [2.1, 3.65, 5.0], w: 1.0, rows: 4, paneO: { colour: WIT } },
  ],
  cornice: { y: 10.0, col: WIT, big: 1.2 },
  roof: { y0: 10.5, y1: 11.7, diep: 9, col: SLATE, uit: 0.2 },
  extra: (c) => {
    // houten balkonerker (wit) onder de bovenste ramen
    k.mat('schrijnwerk').block(c.s(2.0), 6.4, WALL, c.s(4.1), 7.2, WALL + 0.85, WIT);
    k.block(c.s(1.95), 7.2, WALL, c.s(4.15), 7.28, WALL + 0.9, 'd8d4cc');
    // gebogen crème zonnescherm
    doek(c.s(0.1), c.R - 0.05, 3.2, WALL + 1.0, 1.9, WALL + 0.06, 'e6d9b4');
    k.mat('schrijnwerk').block(c.s(0.1), 3.15, WALL, c.R - 0.05, 3.3, WALL + 1.0, 'e6d9b4');
    // consoles onder de kroonlijst
    k.mat('pleister');
    for (let x = 0.2; x < c.W - 0.1; x += 0.7) k.block(c.s(x), 9.45, WALL, c.s(x) + 0.14, 9.95, WALL + 0.12, WIT);
  },
});

// ── Oude Ebbingestraat 53 (BAG 0014100010941672, 4,92 m, BAG h 13,25; 1905 Art Nouveau): lichte beige baksteen/tegelwerk met grijze natuurstenen ringen, trapgevel met drie dakraampjes, bruingroene kozijnen, ronde vensters aan weerszijden van een olijfgroene erker, daaronder het Mondriaan-zonnescherm (Godert Walter) en een loodglas-band.
//    Kleur gemeten: Mapillary 284478333130198, wand vak 510,280,55,100 --zon → #d4c8c5 (gemiddeld #cfc3b9, zon, niet overbelicht). Geen wb (foto neutraal, wolken wit).
//    Frontaal (60 px/m: gevel 295 px = 4,92 m). Uitsnede (300,50): links px 205; y = (922-py)/62. Trap gebakken als driehoek (geschat), erker en ronde vensters gezien. ──
const g53 = gevel('0014100010941672', [-13.7, -146.1], [-11.7, -141.6]);
const BEIGE53 = 'd4c8c5';
huisBanden(k, {
  knoop: 'oe53-voor', W: g53.breedte, mat: 'baksteen', winCol: KOZ_OLIJF, glass: '1d2328', sillCol: '9a9288',
  bands: [
    { y0: 0, y1: 4.2, col: 'e4dcc6', mat: 'pleister' },
    { y0: 4.2, y1: 10.8, col: BEIGE53, mat: 'baksteen' },
  ],
  gable: { pts: [[0.0, 10.8], [0.78, 10.8], [3.03, 13.25], [4.92, 10.8]], col: BEIGE53, mat: 'baksteen' },
  rows: [
    { y0: 0.45, y1: 3.2, cols: [2.3], w: 4.25, rows: 3, sill: false, paneO: { colour: 'e8e0cc', glass: '1d2328', cols: 5 } },
    { y0: 3.3, y1: 4.15, cols: [2.3], w: 4.25, rows: 1, sill: false, paneO: { colour: 'e8e0cc', glass: '3a4a48', cols: 8 } },
    { y0: 5.5, y1: 7.5, cols: [1.25, 3.9], w: 0.8, arch: 0.4, rows: 3, sill: false, paneO: { colour: KOZ_OLIJF, arched: 0.4 } },
    { y0: 8.74, y1: 10.5, cols: [2.75], w: 3.3, rows: 3, paneO: { colour: KOZ_OLIJF, cols: 4 } },
  ],
  extra: (c) => {
    erker(k, c, 1.6, 3.7, 5.0, 8.5, 0.7, '8a8a45', KOZ_OLIJF, '1d2328');
    // dakraampjes in de trap
    k.pane(c.s(2.93), 11.3, 12.0, 1.17, { z: WALL + 0.0, colour: KOZ_OLIJF, glass: '1d2328', cols: 3, rows: 1, frame: 0.05, depth: 0.05 });
    // Mondriaan-zonnescherm (Godert Walter), gezien: blokken geel/rood/zwart/blauw/wit
    const vl = [['f2f2f2', 0], ['d8321e', 0.5], ['f2f2f2', 1.0], ['151717', 1.5], ['f2f2f2', 2.0], ['2a58a8', 2.5], ['f2f2f2', 3.2], ['f0c320', 3.7]];
    const cols = ['f0c320', '151717', 'f2f2f2', '2a58a8', 'f2f2f2'];
    const bw = (c.W - 0.1) / cols.length;
    cols.forEach((col, i) => doek(c.s(0.05 + bw * i), c.s(0.05 + bw * (i + 1)), 3.1, WALL + 0.85, 1.85, WALL + 0.06, col));
    void vl;
    k.mat('schrijnwerk').block(c.s(0.05), 1.7, WALL, c.R - 0.05, 2.05, WALL + 0.06, 'f2f2f2');
    merkBord(k, 'GODERT WALTER', { x: c.s(c.W / 2), y: 1.87, z: WALL + 0.07, w: 2.4, h: 0.3, tekst: 'GODERT WALTER', bord: false, fg: '151717', font: 'archivo', frac: 0.8 });
  },
});

// ── Oude Ebbingestraat 51 (BAG 0014100010927613, 4,92 m, BAG h 12,91; 1905): middenpand van het Art Nouveau-ensemble: onder rode (roze) baksteen, boven beige tegelwerk met mozaïekpaneel en twee ijzeren balkons, leien dak met dakkapel; beneden loodglas-band, ingang links en etalage met mannequins (Dance Pointe).
//    Kleur gemeten: Mapillary 284478333130198, rode baksteen vak 805,430,35,140 --zon → #9a695c (gemiddeld #b8816b, zon); beige bovenlaag: tegelwerk overbelicht (LET OP 8 %) → GESCHAT = #d4c8c5 (muur van nr. 53). Geen wb.
//    Frontaal gezien (60 px/m, uitsnede (300,50), links px 500). Ramen en balkons gezien; dakkapel en leien dak geschat. ──
const g51 = gevel('0014100010927613', [-11.7, -141.7], [-9.7, -137.2]);
huisBanden(k, {
  knoop: 'oe51-voor', W: g51.breedte, mat: 'baksteen', winCol: KOZ_ROOD, glass: '1d2328', sillCol: '9a9288',
  bands: [
    { y0: 0, y1: 4.2, col: 'e4dcc6', mat: 'pleister' },
    { y0: 4.2, y1: 5.0, col: 'd8cfc0', mat: 'natuursteen' },
    { y0: 5.0, y1: 8.4, col: '9a695c', mat: 'baksteen' },
    { y0: 8.4, y1: 11.1, col: BEIGE53, mat: 'baksteen' },
  ],
  rows: [
    { y0: 0.3, y1: 3.0, cols: [1.0], w: 0.9, rows: 1, sill: false, paneO: { colour: '5a2a28', glass: '4a2a28', cols: 1 } },
    { y0: 0.5, y1: 3.2, cols: [3.2], w: 3.2, rows: 3, sill: false, paneO: { colour: '3a3530', glass: '1d2328', cols: 3 } },
    { y0: 3.35, y1: 4.15, cols: [2.5], w: 4.7, rows: 1, sill: false, paneO: { colour: 'e8e0cc', glass: '3a4a48', cols: 8 } },
    { y0: 5.65, y1: 7.65, cols: [1.1, 3.75], w: 0.75, rows: 4, paneO: { colour: KOZ_ROOD } },
    { y0: 5.65, y1: 7.65, cols: [2.45], w: 1.15, arch: 0.3, rows: 4, paneO: { colour: KOZ_ROOD, arched: 0.3 } },
    { y0: 9.06, y1: 10.5, cols: [0.97, 3.85], w: 0.67, rows: 3, paneO: { colour: KOZ_ROOD } },
    { y0: 9.06, y1: 10.5, cols: [2.27], w: 1.23, rows: 3, paneO: { colour: KOZ_ROOD, cols: 3 } },
  ],
  roof: { y0: 11.1, y1: 12.7, diep: 8, col: SLATE, uit: 0.25 },
  extra: (c) => {
    balkon(c, 0.45, 1.8, 8.35); balkon(c, 3.1, 4.4, 8.35);
    k.mat('natuursteen').block(c.s(1.75), 8.45, WALL, c.s(2.95), 9.0, WALL + 0.03, '5a8a8a'); // mozaïekpaneel (gezien: blauwgroen)
    k.mat('baksteen').block(c.s(1.6), 11.1, 0, c.s(2.95), 12.5, WALL + 0.12, '8a5a4a'); // dakkapel
    k.pane(c.s(2.27), 11.3, 12.3, 0.75, { z: WALL + 0.13, colour: KOZ_ROOD, glass: '1d2328', cols: 2, rows: 2, frame: 0.05, depth: 0.05 });
  },
});

// ── Oude Ebbingestraat 49 (BAG 0014100010955918, 4,92 m, BAG h 12,65; 1905/1913 Art Nouveau, G. Gisius): beige tegelwerk-gevel met trapgevel, ronde vensters naast een olijfgroene erker, balkon met smeedwerk onder drie hoge ramen; zwart/donkerbruin pui met het bord USED PRODUCTS en twee oranje schijven.
//    Kleur gemeten: Mapillary 284478333130198, beige wand vak 1075,300,25,80 --zon → #dfcabe (gemiddeld #d4c4b5; 5 % overbelicht op een tweede vak, daarom dit smalle vak); pui (bruinrood) vak 1102,640,18,110 --zon → #6d5953. Geen wb.
//    Frontaal (60 px/m, uitsnede R (1050,50), links px 45 → 1095). ──
const g49 = gevel('0014100010955918', [-9.7, -137.2], [-7.7, -132.7]);
const BEIGE49 = 'dfcabe';
huisBanden(k, {
  knoop: 'oe49-voor', W: g49.breedte, mat: 'baksteen', winCol: KOZ_OLIJF, glass: '1d2328', sillCol: '9a9288',
  bands: [
    { y0: 0, y1: 4.7, col: '6d5953', mat: 'baksteen' },
    { y0: 4.7, y1: 10.8, col: BEIGE49, mat: 'baksteen' },
  ],
  gable: { pts: [[0.0, 10.8], [1.2, 13.0], [3.5, 10.8], [4.92, 10.8]], col: BEIGE49, mat: 'baksteen' },
  rows: [
    { y0: 0.5, y1: 3.0, cols: [1.4], w: 1.7, rows: 3, sill: false, paneO: { colour: '151717', glass: '1d2328', cols: 2 } },
    { y0: 0.5, y1: 3.0, cols: [3.5], w: 2.0, rows: 3, sill: false, paneO: { colour: '151717', glass: '1d2328', cols: 3 } },
    { y0: 5.5, y1: 7.5, cols: [0.65], w: 0.75, arch: 0.37, rows: 3, sill: false, paneO: { colour: KOZ_OLIJF, arched: 0.37 } },
    { y0: 5.5, y1: 7.5, cols: [4.25], w: 0.7, arch: 0.35, rows: 3, sill: false, paneO: { colour: KOZ_OLIJF, arched: 0.35 } },
    { y0: 8.66, y1: 10.4, cols: [1.75], w: 3.2, rows: 3, paneO: { colour: KOZ_OLIJF, cols: 4 } },
  ],
  roof: { y0: 10.8, y1: 12.0, diep: 8, col: SLATE, uit: 0.2 },
  extra: (c) => {
    erker(k, c, 1.0, 3.2, 5.0, 8.5, 0.7, '8a8a45', KOZ_OLIJF, '1d2328');
    k.pane(c.s(1.5), 11.2, 11.8, 1.17, { z: WALL + 0.0, colour: KOZ_OLIJF, glass: '1d2328', cols: 3, rows: 1, frame: 0.05, depth: 0.05 });
    balkon(c, 1.1, 2.85, 8.5);
    merkBord(k, 'USED PRODUCTS', { x: c.s(2.5), y: 3.85, z: WALL + 0.03, w: 4.15, h: 1.0, tekst: 'USED PRODUCTS', bord: true, bg: '111111', fg: 'f2a21f', font: 'archivoBlack', frac: 0.45, bordDiepte: 0.08, pad: 0.3 });
    schijf(k, c.s(0.9), 2.9, WALL + 0.05, 0.33, 'e8590c'); schijf(k, c.s(3.6), 2.9, WALL + 0.05, 0.33, 'e8590c');
  },
});

// ── Oude Ebbingestraat 46 (BAG 0014100010906500, 6,3 m front, BAG h 10; 1750): westwand, gevel kijkt naar het oosten. Smaakaron (macarons): antracietgrijs betimmerde gevel (horizontale delen met witte neuslijsten) boven een glazen pui met aluminium kozijnen en dubbele deur; zwart bord met roze neon-S en SMAAKARON; boven witte ramen. Rode baksteen zichtbaar bij de bovenste hoek (buurpand).
//    Kleur: Commons 'Smaakaron, Groningen (2023) 01.jpg' (CC BY-SA 4.0, schemerfoto met koel licht): bovenste delen vak 1420,330,300,100 --bewolkt --wb 35,100,28,380 (wit raamkozijn links) → #52575f; pui-/onderdelen vak 1500,560,150,120 (zelfde wb) → #39404b. GESCHAT (schemer, kunstlicht). Alleen de onderste verdieping gezien: ramen en hoogte uit BAG (10 m) en de afstand tot nr. 44/48 geschat.
const g46 = gevel('0014100010906500', [-26.7, -134.1], [-28.8, -140.0]);
huisBanden(k, {
  knoop: 'oe46-voor', W: g46.breedte, mat: 'schrijnwerk', winCol: 'f2f2f2', glass: '2a3035', sillCol: 'd8d4cc',
  bands: [
    { y0: 0, y1: 3.4, col: '39404b', mat: 'schrijnwerk' },
    { y0: 3.4, y1: 9.4, col: '52575f', mat: 'schrijnwerk' },
  ],
  rows: [
    { y0: 0.2, y1: 3.0, cols: [3.15], w: 5.4, rows: 2, sill: false, paneO: { colour: 'a6a9ad', glass: '3a3f45', cols: 5 } },
    { y0: 4.1, y1: 5.9, cols: [1.1, 3.15, 5.2], w: 1.0, rows: 4, paneO: { colour: 'f2f2f2' } },
    { y0: 6.6, y1: 8.4, cols: [1.1, 3.15, 5.2], w: 1.0, rows: 4, paneO: { colour: 'f2f2f2' } },
  ],
  cornice: { y: 9.4, col: 'f2f2f2', big: 1 },
  roof: { y0: 9.8, y1: 10.5, diep: 9, col: SLATE, uit: 0.2 },
  extra: (c) => {
    k.mat('pleister');
    for (const y of [3.6, 4.5, 6.3, 7.1, 8.9]) k.block(c.L - 0.01, y, 0, c.R + 0.01, y + 0.08, WALL + 0.08, 'f2f2f2'); // witte neuslijsten
    merkBord(k, 'SMAAKARON', { x: c.s(c.W * 0.42), y: 3.75, z: WALL + 0.03, w: 3.4, h: 0.9, tekst: 'SMAAKARON', bord: true, bg: '111317', fg: 'e84a9a', font: 'archivo', frac: 0.45, bordDiepte: 0.12, pad: 0.3 });
  },
});

const delen = [
  { knoop: 'oe55-voor', bag: '0014100010927612', gevel: g55 },
  { knoop: 'oe53-voor', bag: '0014100010941672', gevel: g53 },
  { knoop: 'oe51-voor', bag: '0014100010927613', gevel: g51 },
  { knoop: 'oe49-voor', bag: '0014100010955918', gevel: g49 },
  { knoop: 'oe46-voor', bag: '0014100010906500', gevel: g46 },
];
save('oude-ebbingestraat-6', k, delen, { bron: 'docs/panden/oude-ebbingestraat-6.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
