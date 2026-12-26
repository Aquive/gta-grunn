// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 5. Oneven kant (oost, gevels kijken naar het westen; links = noord): 61 (Ebbinghuis, hoek Hofstraat), 61-1 (Ebbinghuis-zuidstuk), 59, 57.
// Even kant (west, gevels kijken naar het oosten; links = zuid): 54 (trapgevel, monument) en 48 (hoek Butjesstraat).
// Bakken: node scripts/bake/oude-ebbingestraat-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oude-ebbingestraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { erker, kapel, etalage, band, WIT, GLAS, WALL } from './oe45Kit.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const DAK = '696c75'; // lei (Commons LG-Groningen- 183, vak 660,320,50,40 --schaduw --wit 566,628,28,14)
const ZWART = '2a2a2e';
const EBB = '6c5348', EGR = '67564f'; // Ebbinghuis baksteen / graniet: Mapillary 815437865749449 (2012-08-04, zon), vak 20,390,50,45 --zon → #695045, 250,310,25,60 → #72564c; graniet 20,470,170,20 → #67564f

/** Winkelpui: plint, etalage, pilasters, fascia (+ optioneel bord). */
function winkel(c, o) {
  const hoog = o.hoogte, top = o.top ?? hoog - 1.1, W = c.W, kader = o.kader ?? ZWART;
  k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.35, WALL + 0.06, o.plint ?? kader);
  etalage(k, c, 0.3, W - 0.3, 0.35, top, { colour: kader, cols: o.cols ?? 3, glass: o.glas ?? GLAS });
  k.mat('schrijnwerk').block(c.L + 0.01, 0.35, 0, c.s(0.3), top, WALL + 0.1, kader).block(c.s(W - 0.3), 0.35, 0, c.R - 0.01, top, WALL + 0.1, kader);
  band(k, c, top, hoog, o.fascia ?? kader, 0.1);
  if (o.naam) merkBord(k, o.naam, { x: c.s(W / 2), y: top + 0.12, z: WALL + 0.1, w: o.bordW ?? W - 0.8, h: hoog - top - 0.24, bg: o.bg, fg: o.fg, font: o.font, bord: o.bord ?? true, bordDiepte: 0.04, pad: 0.1 });
}

/** Rijen Ebbinghuis-ramen: groep van een breed 3-ruits raam + smal raam (zoals op Mapillary 815), per laag. */
const ebbRows = (xs) => [[4.7, 6.1], [7.4, 8.8]].flatMap(([y0, y1]) => [
  { y0, y1, cols: xs.breed, w: 1.55, rows: 3, paneO: { cols: 3 } },
  { y0, y1, cols: xs.smal, w: 0.75, rows: 3 },
]);

// ── Oude Ebbingestraat 61 / Hofstraat 11-2 (BAG 0014100010946287, 3,63 m, BAG h 10,41; 1935): Ebbinghuis, midden: donkerrood-bruine baksteen met witte kozijnen, zwarte granieten pui met het opschrift EBBINGEHUIS.
//    Kleur gemeten: Mapillary 815437865749449 (2012-08-04, zon), baksteen --zon → #6c5348 (gemiddelde van vak 20,390,50,45 en 250,310,25,60), graniet vak 20,470,170,20 --zon → #67564f.
//    Opschrift EBBINGEHUIS (zilverwit, archivo) gezien op de fascia (Mapillary 815 en 865106964041484, 2020). Maten uit 815 (≈ 4,2 m pui, lagen 4,7–6,1 en 7,4–8,8). ──
const g61 = gevel('0014100010946287', [-26.9, -175.2], [-25.4, -171.9]);
huis(k, {
  knoop: 'oe61-voor', W: g61.breedte, mat: 'baksteen', col: EBB, eave: 10.4, puiH: 4.2, winCol: WIT, glass: GLAS,
  rows: ebbRows({ breed: [1.0], smal: [2.75] }),
  roof: { y0: 10.4, y1: 12.9, diep: 7, col: '3a3d44', uit: 0.3 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 3.4, 0, c.R - 0.01, 4.2, WALL + 0.06, EGR);
    etalage(k, c, 0.3, c.W - 0.3, 0.2, 3.4, { colour: ZWART, cols: 2 });
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.2, WALL + 0.06, EGR);
    merkBord(k, 'EBBINGEHUIS', { x: c.s(c.W / 2), y: 3.5, z: WALL + 0.06, w: c.W - 0.3, h: 0.55, tekst: 'EBBINGEHUIS', bord: false, fg: 'd9d9d6', font: 'archivo', frac: 0.85 });
  },
});

// ── Oude Ebbingestraat 61-1 (BAG 0014100010946082, 11,10 m, BAG h 10,79; 1935): Ebbinghuis, zuidstuk: dezelfde baksteen met groepen witte ramen (breed + smal), granieten pui met etalages (2020: Subway), aan de zuidkant een geveltje met boograam.
//    Kleur: zie nr. 61 (#6c5348, #67564f). Subway: merkstijl uit brandStyles (groen/geel). Verdeling uit Mapillary 815 (schuin); aantal assen geschat. ──
const g611 = gevel('0014100010946082', [-25.4, -171.9], [-20.8, -161.8]);
huis(k, {
  knoop: 'oe611-voor', W: g611.breedte, mat: 'baksteen', col: EBB, eave: 10.4, puiH: 4.2, winCol: WIT, glass: GLAS,
  rows: ebbRows({ breed: [1.2, 4.2, 7.2], smal: [2.75, 5.75] }),
  roof: { y0: 10.4, y1: 12.9, diep: 7, col: '3a3d44', uit: 0.3 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 3.4, 0, c.R - 0.01, 4.2, WALL + 0.06, EGR);
    etalage(k, c, 0.3, 5.2, 0.2, 3.4, { colour: ZWART, cols: 3 }); etalage(k, c, 5.5, c.W - 0.3, 0.2, 3.4, { colour: ZWART, cols: 4 });
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.2, WALL + 0.06, EGR).block(c.s(5.2), 0.2, 0, c.s(5.5), 3.4, WALL + 0.08, EGR);
    merkBord(k, 'Subway', { x: c.s(7.2), y: 3.5, z: WALL + 0.06, w: 1.9, h: 0.5 });
  },
  extra: (c) => {
    // geveltje aan de zuidkant (rechts) met boograam en pannendak
    const x0 = 8.75, x1 = c.W - 0.1;
    k.mat('baksteen').slab([[c.s(x0), 10.4], [c.s(x1), 10.4], [c.s((x0 + x1) / 2), 13.4]], 0, WALL, EBB);
    k.pane(c.s((x0 + x1) / 2), 10.9, 12.2, 0.9, { z: WALL, colour: WIT, glass: GLAS, cols: 1, rows: 3, frame: 0.06, depth: 0.06, arched: 0.35 });
    kapel(k, c, 3.0, 10.4, 12.0, 1.3, WIT, WIT, GLAS, DAK); kapel(k, c, 6.6, 10.4, 12.0, 1.3, WIT, WIT, GLAS, DAK);
  },
});

// ── Oude Ebbingestraat 54 (BAG 0014100010906493, 5,60 m, BAG h 15,68; 1900, G. Nijhuis, rijksmonument 18642/486093): neorenaissance trapgevel van gele baksteen met rode speklagen: drie ramen met schelpvullingen op de verdieping, middenvenster in de top met twee nissen met beelden, klauwstukken en pinakels; beneden witte gepleisterde pui met Handyman-winkel (zoals 2012/2017).
//    Kleur gemeten: Commons 'LG-Groningen- 182.JPG' (2013-09-08, CC BY-SA 3.0 nl, schaduwgevel), rode laag vak 925,1033,40,25 en 925,970,40,25 --schaduw --wit 1052,920,6,150 (wit kozijnstijl in dezelfde schaduw; L 0,78) → #a77d6a / #ad826e → #ab806c; crème laag vak 925,1074,40,14 → #c7ad8c.
//    Maten (frontaal: Commons 183, 99,6 px/m, plus 182 schuin): pui 5,5 m, ramen 5,9–8,2, schelpen 8,3–8,9, lijst 8,9–9,15, topraam 9,5–11,7, top 14,0 + pinakel 15,6. Laagverdeling van de speklagen geschat (0,55 m). ──
const g54 = gevel('0014100010906493', [-38.2, -161.7], [-40.5, -166.8]);
const ROOD = 'ab806c', CREME = 'c7ad8c';
huis(k, {
  knoop: 'oe54-voor', W: g54.breedte, mat: 'baksteen', col: ROOD, eave: 9.15, puiH: 5.5, winCol: WIT, glass: GLAS,
  top: { kind: 'trap', top: 14.0, neck: 0.9, steps: 4, col: ROOD },
  rows: [{ y0: 5.9, y1: 8.2, cols: [1.35, 3.1, 4.65], w: 1.1, rows: 4, paneO: { cols: 2 } }],
  pui: (c) => {
    // witte gepleisterde pui met Handyman-etalage (rechts een deur), rood/blauwe banden
    k.mat('pleister').block(c.L + 0.01, 0, 0, c.R - 0.01, 5.5, WALL + 0.06, WIT);
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.45, WALL + 0.1, '5a5a5e');
    etalage(k, c, 0.55, 4.0, 0.45, 3.1, { colour: '1f3f86', cols: 3, rows: 2 });
    k.pane(c.s(4.55), 0.1, 3.3, 0.9, { z: WALL - 0.06, colour: '3a2a22', glass: GLAS, cols: 1, rows: 1, frame: 0.09, depth: 0.1 });
    k.mat('schrijnwerk').block(c.s(0.5), 3.1, WALL, c.s(4.05), 3.85, WALL + 0.12, 'b3202a'); // rode band GRATIS PRINTER PAPIER
    k.block(c.s(0.5), 0.45, WALL + 0.02, c.s(4.05), 0.95, WALL + 0.12, '1f3f86'); // blauwe onderband
    merkBord(k, 'HANDYMAN', { x: c.s(2.3), y: 3.95, z: WALL + 0.1, w: 3.7, h: 0.75, tekst: 'HANDYMAN', bord: true, bg: 'f4f4f2', fg: '1d3a7a', font: 'archivoBlack', frac: 0.62, bordDiepte: 0.05, pad: 0.15 });
  },
  extra: (c) => {
    // speklagen: crème banden tussen de ramen (eerste verdieping) en rond de ramen als omlijsting
    k.mat('natuursteen');
    for (let y = 5.55; y < 9.0; y += 0.55) for (const [a, b] of [[0, 0.8], [1.9, 2.55], [3.65, 4.1], [5.2, c.W]]) k.block(c.s(a) + 0.01, y, 0, c.s(b) - 0.01, y + 0.24, WALL + 0.03, CREME);
    for (const x of [1.35, 3.1, 4.65]) { k.block(c.s(x) - 0.7, 8.3, 0, c.s(x) + 0.7, 8.85, WALL + 0.08, CREME); k.block(c.s(x) - 0.7, 5.75, 0, c.s(x) - 0.62, 8.3, WALL + 0.06, CREME); k.block(c.s(x) + 0.62, 5.75, 0, c.s(x) + 0.7, 8.3, WALL + 0.06, CREME); }
    k.block(c.L - 0.05, 8.9, 0, c.R + 0.05, 9.2, WALL + 0.18, CREME); // lijst
    // topraam met twee nissen
    k.pane(c.s(3.1), 9.55, 11.7, 1.05, { z: WALL, colour: WIT, glass: GLAS, cols: 2, rows: 5, frame: 0.07, depth: 0.07 });
    k.mat('natuursteen'); for (const x of [1.1, 5.0]) { k.block(c.s(x) - 0.35, 9.5, WALL, c.s(x) + 0.35, 10.8, WALL + 0.08, CREME); }
    k.block(c.s(3.1) - 0.8, 11.7, WALL, c.s(3.1) + 0.8, 12.0, WALL + 0.12, CREME);
    for (const [x, y] of [[0.35, 9.2], [c.W - 0.35, 9.2], [c.W / 2, 14.0]]) k.block(c.s(x) - 0.12, y, 0, c.s(x) + 0.12, y + (y > 13 ? 1.6 : 0.8), 0.22, CREME); // pinakels
  },
});

// ── Oude Ebbingestraat 59 (BAG 0014100010948872, 5,78 m, BAG h 10,86; 1850, monument): smal pand met roze-rode baksteen, twee lagen witte ramen, witte erker op de eerste verdieping, tweede laag met boogdeur en balkonhekje, grijze stenen kroonrand; beneden witte pui (2012: Hans Anders; OSM 2024: Baerends & Kolkena, juwelier, stijl geschat).
//    Kleur gemeten: Mapillary 815437865749449 (2012-08-04, zon), baksteen vak 887,470,8,60 --zon → #735a53 (smal vak tussen de ramen). Maten uit uitsnede 815 (845..965, 300..630). ──
const g59 = gevel('0014100010948872', [-20.8, -161.8], [-18.5, -156.5]);
huis(k, {
  knoop: 'oe59-voor', W: g59.breedte, mat: 'baksteen', col: '735a53', eave: 11.4, puiH: 4.3, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 4.9, y1: 7.3, cols: [0.9, 4.85], w: 1.0, rows: 4, paneO: { cols: 2 } },
    { y0: 8.2, y1: 10.5, cols: [0.9, 4.85], w: 1.0, rows: 4, paneO: { cols: 2 } },
    { y0: 8.15, y1: 10.6, cols: [2.9], w: 1.1, arch: 0.55, rows: 4, paneO: { cols: 2, arched: 0.55 } },
  ],
  extra: (c) => {
    erker(k, c, { x0: 1.8, x1: 4.0, y0: 5.0, y1: 7.0, uit: 0.5, hout: WIT, dak: WIT, console: WIT, glas: GLAS, cols: 3, rows: 3, zij: 0.35, kap: 0.15 });
    k.mat('schrijnwerk').block(c.s(2.25), 8.2, WALL, c.s(3.55), 8.3, WALL + 0.25, WIT); // balkonhekje
    for (let x = 2.3; x < 3.5; x += 0.2) k.block(c.s(x), 8.3, WALL + 0.2, c.s(x) + 0.03, 9.1, WALL + 0.24, WIT);
    k.mat('natuursteen').block(c.L - 0.03, 11.4, 0, c.R + 0.03, 12.3, WALL + 0.1, '8a8a86'); // grijze kroonrand (geschat)
    k.block(c.L + 0.2, 12.3, 0, c.R - 0.2, 12.6, WALL + 0.05, '8a8a86');
  },
  pui: (c) => {
    k.mat('pleister').block(c.L + 0.01, 0, 0, c.R - 0.01, 4.3, WALL + 0.06, WIT);
    etalage(k, c, 0.35, 3.3, 0.25, 3.3, { colour: 'efece4', cols: 2 });
    k.pane(c.s(4.35), 0.1, 3.4, 1.3, { z: WALL - 0.06, colour: 'efece4', glass: GLAS, cols: 1, rows: 1, frame: 0.1, depth: 0.1 });
    merkBord(k, 'Baerends & Kolkena', { x: c.s(2.9), y: 3.45, z: WALL + 0.07, w: 4.6, h: 0.6, tekst: 'BAERENDS & KOLKENA', bord: true, bg: 'f4f1e8', fg: '3a3a3e', font: 'archivo', frac: 0.55, bordDiepte: 0.04, pad: 0.1 });
  },
});

// ── Oude Ebbingestraat 57 (BAG 0014100010934607, 5,60 m, BAG h 11,57; 1904): gele baksteen met crème speklagen, witte kozijnen, drie lagen met een witte erker op de eerste laag; beneden glazen pui met boogvormig gevelstuk (Kattencafé Op z'n kop, OSM 2023).
//    Kleur gemeten: Mapillary 284478333130198 (2012-08-04, zon, frontaal), baksteen vak 10,440,55,45 --zon → #a88f76. Indeling uit 284 en 296735602099073 (2020); Kattencafé uit Commons 'Cat café in Groningen' (ronde bordje, glazen pui). ──
const g57 = gevel('0014100010934607', [-18.5, -156.5], [-16.2, -151.4]);
huis(k, {
  knoop: 'oe57-voor', W: g57.breedte, mat: 'baksteen', col: 'a88f76', eave: 11.9, puiH: 4.2, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 4.7, y1: 7.0, cols: [4.4], w: 0.95, rows: 4, paneO: { cols: 2 } },
    { y0: 7.8, y1: 10.1, cols: [1.0, 4.4], w: 0.95, rows: 4, paneO: { cols: 2 } },
    { y0: 10.5, y1: 11.5, cols: [1.0, 2.8, 4.4], w: 0.9, rows: 3 },
  ],
  cornice: { y: 11.9, col: WIT, big: 0.9 },
  roof: { y0: 12.3, y1: 13.6, diep: 6, col: '4c4f55', uit: 0.25 },
  extra: (c) => {
    erker(k, c, { x0: 0.25, x1: 2.45, y0: 5.0, y1: 7.3, uit: 0.55, hout: WIT, dak: WIT, console: WIT, glas: GLAS, cols: 3, rows: 3, zij: 0.4, kap: 0.15 });
    k.mat('natuursteen');
    for (const y of [7.35, 10.2]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.14, WALL + 0.04, 'f4eee4'); // lichte banden
  },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.3, WALL + 0.06, '3a3a3e');
    etalage(k, c, 0.3, c.W - 0.3, 0.3, 3.3, { colour: '3a3a3e', cols: 3 });
    band(k, c, 3.3, 4.2, 'efece4', 0.08);
    // ronde uithang van het Kattencafé (zwarte schijf met witte letters)
    merkBord(k, "OP Z'N KOP", { x: c.s(c.W - 0.55), y: 2.7, z: WALL + 0.1, w: 0.7, h: 0.7, tekst: "OP Z'N KOP", bord: true, bg: '1b1b1f', fg: 'f2f2f2', font: 'archivo', frac: 0.3, bordDiepte: 0.04 });
  },
});

// ── Oude Ebbingestraat 48 / Butjesstraat 2 (BAG 0014100010906499, 5,13 m, BAG h 9,65; 1546, monument): hoekpand op de westwand, bruine baksteen met drie assen witte kozijnen op drie lagen, beneden donkere pui (2020: kik, OSM 2022: Seven Seas Candy Store, stijl geschat).
//    Kleur gemeten: Mapillary 155034649923058 (2020-06-09, bewolkt dashcam), vak 1292,100,18,150 --bewolkt --wb 300,850,300,100 (asfalt) → #7b7271 (geschat: bewolkt, dashcam). Indeling uit 155 (schuin): drie assen, drie lagen. ──
const g48 = gevel('0014100010906499', [-29.1, -141.1], [-30.9, -145.9]);
huis(k, {
  knoop: 'oe48-voor', W: g48.breedte, mat: 'baksteen', col: '7b7271', eave: 11.6, puiH: 4.2, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 4.6, y1: 7.1, cols: [0.9, 2.55, 4.2], w: 1.0, rows: 4, paneO: { cols: 2 } },
    { y0: 7.7, y1: 10.0, cols: [0.9, 2.55, 4.2], w: 1.0, rows: 4, paneO: { cols: 2 } },
    { y0: 10.4, y1: 11.3, cols: [0.9, 2.55, 4.2], w: 0.8, rows: 2 },
  ],
  cornice: { y: 11.6, col: 'c9c3b8', big: 0.7 },
  roof: { y0: 12.0, y1: 13.4, diep: 6, col: DAK, uit: 0.25 },
  pui: (c) => winkel(c, { hoogte: 4.2, kader: '3a3d44', naam: 'SEVEN SEAS CANDY STORE', bg: 'f1ece0', fg: 'c2185b', font: 'archivoBlack', cols: 3 }),
});

const delen = [
  { knoop: 'oe61-voor', bag: '0014100010946287', gevel: g61 },
  { knoop: 'oe611-voor', bag: '0014100010946082', gevel: g611 },
  { knoop: 'oe54-voor', bag: '0014100010906493', gevel: g54 },
  { knoop: 'oe59-voor', bag: '0014100010948872', gevel: g59 },
  { knoop: 'oe57-voor', bag: '0014100010934607', gevel: g57 },
  { knoop: 'oe48-voor', bag: '0014100010906499', gevel: g48 },
];
save('oude-ebbingestraat-5', k, delen, { bron: 'docs/panden/oude-ebbingestraat-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
