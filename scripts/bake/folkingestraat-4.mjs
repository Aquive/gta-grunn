// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 4. Oostwand (even, gevels kijken naar het westen; links = noord): 22 (Het KadoCafé), 24 ('t Voor Thee), 26. Westwand (oneven, gevels kijken naar het oosten; links = zuid): 25, 27, 29.
// Bakken: node scripts/bake/folkingestraat-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/folkingestraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const WIT = 'e4e1d9', GLAS = '1d2328';

/** Winkelpui in het gevelvlak: kozijnframe, glasvlakken [x0,x1] (m vanaf links), deur (x, b), fascia (y0..y1). */
const pui = (c, { h, kozijn, glas = GLAS, ruiten, deur, fascia, plint = 0.35 }) => {
  k.mat('schrijnwerk').block(c.L + 0.01, 0, WALL, c.R - 0.01, plint, WALL + 0.1, kozijn);
  for (const [x0, x1] of ruiten) k.pane(c.s((x0 + x1) / 2), plint, h - 0.15, x1 - x0, { z: WALL + 0.05, colour: kozijn, glass: glas, cols: x1 - x0 > 1.8 ? 2 : 1, rows: 1, frame: 0.07, depth: 0.08 });
  if (deur) k.pane(c.s(deur.x), 0.05, h - 0.2, deur.b, { z: WALL + 0.05, colour: deur.col ?? kozijn, glass: deur.glas ?? glas, cols: 1, rows: 1, frame: 0.1, depth: 0.08 });
  if (fascia) k.mat('schrijnwerk').block(c.L + 0.01, fascia.y0, WALL, c.R - 0.01, fascia.y1, WALL + 0.14, fascia.col);
};

// ── Folkingestraat 22 (BAG 0014100010944523, 5,78 m, BAG h 6,95; 1920; 22, 22a): wit geschilderde baksteen boven een open winkelpui met donkerblauw-zwarte fascia 'HET KADOCAFÉ' (witte letters) en houten schotten.
//    Kleur: wit = anker (wit kozijn/wand, geschat: geen wit in dezelfde schaduw te meten); fascia geschat uit Mapillary 3628637653908776 (2018-09-04); zie doc.
//    Schuin gezien: alleen één bouwlaag boven de pui, assen en hoogtes geschat. ──
const g22 = gevel('0014100010944523', [-123.3, 387.8], [-121, 393.1]);
const NAVY = '1b2233';
huis(k, {
  knoop: 'f22-voor', W: g22.breedte, mat: 'pleister', col: WIT, eave: 6.4, winCol: WIT, glass: GLAS,
  rows: [{ y0: 4.1, y1: 6.0, cols: [1.5, 4.2], w: 1.15, rows: 4, paneO: { colour: WIT, cols: 2 } }],
  roof: { y0: 6.5, y1: 7.5, diep: 8, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.55, kozijn: '2a2d33', ruiten: [[0.3, 2.9], [3.2, 5.45]], fascia: { y0: 3.1, y1: 3.95, col: NAVY } });
    k.mat('schrijnwerk').block(c.s(0.3), 0.35, WALL + 0.12, c.s(1.9), 2.7, WALL + 0.17, 'cdb98a'); // houten schotten (foto 2018)
    merkBord(k, 'HET KADOCAFÉ', { x: c.s(2.9), y: 3.52, z: WALL + 0.15, w: 5.0, h: 0.6, tekst: 'HET KADOCAFÉ', bord: false, fg: 'f4f4f2', font: 'archivo' });
    k.mat('natuursteen').block(c.L - 0.03, 6.3, 0, c.R + 0.03, 6.5, WALL + 0.14, 'cfcbc0'); // lijst
  },
});

// ── Folkingestraat 24 (BAG 0014100010927701, 5,14 m, BAG h 8,54; 1600): wit geschilderd, twee bouwlagen met hoge ramen met crème omlijsting en kroonlijst, zwarte pui met crème kozijnen (op de foto 2018: coffeeshop The Clown; OSM mei 2026: 't Voor Thee → OSM wint).
//    Kleur: wit = anker (geschat), crème omlijsting/kroonlijst geschat, pui zwart geschat. Gezien in Mapillary 309247337434406 / 956694985147028. ──
const g24 = gevel('0014100010927701', [-120.7, 393.8], [-118.4, 398.4]);
const CREME = 'd8d0b6';
huis(k, {
  knoop: 'f24-voor', W: g24.breedte, mat: 'pleister', col: WIT, eave: 7.8, winCol: CREME, glass: GLAS,
  rows: [
    { y0: 3.9, y1: 5.8, cols: [1.4, 3.7], w: 1.05, rows: 5, paneO: { colour: CREME, cols: 2 } },
    { y0: 6.3, y1: 7.5, cols: [1.4, 3.7], w: 1.05, rows: 4, paneO: { colour: CREME, cols: 2 } },
  ],
  cornice: { y: 7.8, col: CREME, big: 1.1 },
  roof: { y0: 8.0, y1: 9.2, diep: 8, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.4, kozijn: CREME, ruiten: [[0.35, 2.6], [2.8, 3.55]], deur: { x: 4.3, b: 1.0, col: '24262a' }, fascia: { y0: 3.05, y1: 3.8, col: '24262a' } });
    merkBord(k, "'T VOOR THEE", { x: c.s(2.0), y: 3.43, z: WALL + 0.16, w: 3.6, h: 0.5, tekst: "'T VOOR THEE", bord: false, fg: 'e8e2cf', font: 'playfair' }); // OSM 2026 (huisstijl geschat)
  },
});

// ── Folkingestraat 26 (BAG 0014100010930346, 4,25 m, BAG h 3,76 maar de foto toont twee lagen: GESCHAT 7,0 m; 1915): grijsgeschilderd/wit, zwarte pui met grote etalage, witte kroonlijst; OSM 2023: Zumo.
//    Kleur: wand geschat (grijswit, in schaduw van de luifel, geen anker); pui zwart geschat. Mapillary 309247337434406 (2018). ──
const g26 = gevel('0014100010930346', [-118.4, 398.4], [-116.7, 402.3]);
huis(k, {
  knoop: 'f26-voor', W: g26.breedte, mat: 'pleister', col: 'c9c8c5', eave: 6.6, winCol: '2a2d33', glass: GLAS,
  rows: [{ y0: 4.0, y1: 6.0, cols: [2.1], w: 3.0, rows: 4, paneO: { colour: '2a2d33', cols: 3 } }],
  roof: { y0: 6.7, y1: 7.4, diep: 6, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.3, kozijn: '1f2022', ruiten: [[0.3, 2.7]], deur: { x: 3.4, b: 1.1, col: 'e4e1d9' }, fascia: { y0: 3.3, y1: 3.75, col: 'e4e1d9' } });
    k.mat('natuursteen').block(c.L - 0.06, 6.4, 0, c.R + 0.06, 6.75, WALL + 0.22, 'e4e1d9'); // kroonlijst
    merkBord(k, 'ZUMO', { x: c.s(2.0), y: 3.52, z: WALL + 0.12, w: 1.8, h: 0.34, tekst: 'ZUMO', bord: false, fg: '24262a', font: 'archivo' }); // OSM 2023 (huisstijl geschat)
  },
});

// ── Folkingestraat 25 (BAG 0014100010955981, 4,43 m aan de straat, BAG h 10,35; 1560; hoekpand Folkingedwarsstraat 13; OSM: De Zwarte Raaf, kapper): donkere leisteen-grijze bovengevel (drie lagen) en zwarte pui met open deuren en kappaal.
//    Kleur gemeten: Mapillary 525034858513074 (2018-09-04, zon, gevel in schaduw), wand vak 230,40,30,150 --schaduw --wit 60,200,40,250 (wit pilaster van nr. 27 in dezelfde schaduw: #95979b, 40 px breed) → #5f5d64; pui vak 330,390,170,40 --zon → #222426. Alleen de straatgevel; de zijgevel aan Folkingedwarsstraat is niet gebakken. ──
const g25 = gevel('0014100010955981', [-128.9, 395.9], [-130.8, 391.9]);
huis(k, {
  knoop: 'f25-voor', W: g25.breedte, mat: 'pleister', col: '5f5d64', eave: 9.3, winCol: '3a3f48', glass: GLAS,
  rows: [
    { y0: 4.1, y1: 6.5, cols: [1.1, 3.2], w: 1.0, rows: 6, paneO: { colour: '3a3f48', cols: 2 } },
    { y0: 6.9, y1: 9.0, cols: [1.1, 3.2], w: 1.0, rows: 5, paneO: { colour: '3a3f48', cols: 2 } },
  ],
  roof: { y0: 9.4, y1: 10.8, diep: 8, col: '3c4049', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.6, kozijn: '222426', ruiten: [[0.35, 1.9], [3.0, 4.1]], deur: { x: 2.45, b: 1.15, col: '222426' }, fascia: { y0: 3.6, y1: 3.95, col: '222426' } });
    // kappaal naast de deur
    k.mat('schrijnwerk').block(c.s(0.18), 1.3, WALL + 0.1, c.s(0.26), 2.6, WALL + 0.18, 'f4f4f2');
    k.block(c.s(0.18), 1.7, WALL + 0.1, c.s(0.26), 1.85, WALL + 0.19, 'c0392b'); k.block(c.s(0.18), 2.0, WALL + 0.1, c.s(0.26), 2.15, WALL + 0.19, '2c4a8c');
  },
});

// ── Folkingestraat 27 (BAG 0014100010948949, 4,12 m, BAG h 10,0; 1915; gemeentelijk monument; OSM: Elan, sieraden): wit geschilderd, brede etalage met witte pilasters en kroonlijst, witte deur met rond ruitje, twee bouwlagen met hoge ramen; zwarte vlag ELAN (gouden letters).
//    Kleur: wit = anker (geschat); Mapillary 169128791791734 (2020-07-19) en 525034858513074. ──
const g27 = gevel('0014100010948949', [-127.1, 399.6], [-128.9, 395.9]);
huis(k, {
  knoop: 'f27-voor', W: g27.breedte, mat: 'pleister', col: WIT, eave: 9.3, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 3.9, y1: 6.2, cols: [1.0, 3.0], w: 1.2, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.8, y1: 8.8, cols: [1.0, 3.0], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.3, col: WIT, big: 1.1 },
  roof: { y0: 9.5, y1: 10.6, diep: 8, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.5, kozijn: WIT, ruiten: [[0.2, 2.35]], deur: { x: 3.2, b: 1.2, col: WIT, glas: '2b3438' } });
    k.mat('pleister').block(c.L + 0.02, 3.4, WALL + 0.05, c.R - 0.02, 3.8, WALL + 0.16, WIT); // lijst boven de pui
    merkUithang(k, 'ELAN', { x: c.R - 0.45, y: 3.0, z: WALL + 0.02, w: 0.8, h: 0.62, d: 0.03, uit: 0.5, tekst: 'ELAN', fg: 'c9a24a', bg: '16171a', font: 'archivo', frac: 0.4 });
  },
});

// ── Folkingestraat 29 (BAG 0014100010948950, 5,10 m, BAG h 10,66; 1885; gemeentelijk monument; OSM: Nust): donkerbruine baksteen met witte omlijsting, beneden een boogvenster en twee deuren met bovenlicht, twee lagen met drie hoge (boog)ramen, zwarte plint; witte vlag Nust.
//    Kleur gemeten: Mapillary 169128791791734 (2020-07-19), baksteen vak 1620,320,110,60 --schaduw --wit 1588,60,14,200 (wit kozijn in dezelfde schaduw: #b5c1c5, 14 px) → #635650. ──
const g29 = gevel('0014100010948950', [-124.9, 404.2], [-127.1, 399.6]);
huis(k, {
  knoop: 'f29-voor', W: g29.breedte, mat: 'baksteen', col: '635650', eave: 9.8, winCol: 'e8e5dc', glass: GLAS,
  rows: [
    { y0: 1.0, y1: 3.1, cols: [1.15], w: 1.3, arch: 0.4, rows: 3, paneO: { colour: 'e8e5dc', arched: 0.4 } },
    { y0: 0.25, y1: 3.2, cols: [3.15, 4.1], w: 0.8, arch: 0.35, rows: 1, sill: false, paneO: { colour: '1f2a26', arched: 0.35, glass: '1f2a26' } },
    { y0: 3.8, y1: 6.5, cols: [0.9, 2.55, 4.2], w: 1.0, arch: 0.4, rows: 5, paneO: { colour: 'e8e5dc', cols: 2, arched: 0.4 } },
    { y0: 7.0, y1: 9.3, cols: [0.9, 2.55, 4.2], w: 1.0, rows: 4, paneO: { colour: 'e8e5dc', cols: 2 } },
  ],
  roof: { y0: 9.9, y1: 11.0, diep: 8, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.8, WALL + 0.05, '2a2c30'); // zwarte plint
    k.mat('natuursteen').block(c.L - 0.05, 9.8, 0, c.R + 0.05, 10.1, WALL + 0.16, 'e8e5dc'); // kroonlijst
    merkUithang(k, 'Nust', { x: c.s(0.35), y: 4.2, z: WALL + 0.02, w: 0.7, h: 1.0, d: 0.03, uit: 0.5, tekst: 'Nust', fg: '2aa6b4', bg: 'f4f2ea', font: 'varela', frac: 0.35 });
  },
});

const delen = [
  { knoop: 'f22-voor', bag: '0014100010944523', gevel: g22 },
  { knoop: 'f24-voor', bag: '0014100010927701', gevel: g24 },
  { knoop: 'f26-voor', bag: '0014100010930346', gevel: g26 },
  { knoop: 'f25-voor', bag: '0014100010955981', gevel: g25 },
  { knoop: 'f27-voor', bag: '0014100010948949', gevel: g27 },
  { knoop: 'f29-voor', bag: '0014100010948950', gevel: g29 },
];
save('folkingestraat-4', k, delen, { bron: 'docs/panden/folkingestraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
