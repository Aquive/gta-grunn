// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 2. Oostwand (oneven, gevels kijken naar het westen; links = noord): 83, 81, 79. Westwand
// (even, gevels kijken naar het oosten; links = zuid): 72, 70. 76 (BAG 0014100010920478) stond al in hardewikerstraat-1.
// Bakken: node scripts/bake/oude-ebbingestraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oude-ebbingestraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;
const WIT = 'eeece4', GLAS = '1d2328';

// ── Oude Ebbingestraat 83 (BAG 0014100010934587, 4,85 m, BAG h 9,41; 1915): rode baksteen (Amsterdamse School-achtig) met witte inleg-stippen,
//    begane grond winkelpui, op de eerste laag een driedelige erker met stenen deklijst, op de tweede laag twee hoge ramen met in het midden een spitsbogige nis,
//    daarboven een klokgevel met schoorsteentje. Kleur gemeten: Mapillary 949961365776804 (2020-06-09, dashcam, bewolkt), baksteen
//    vak 524,498,50,14 --wb 500,790,350,60 (asfalt, neutraal) → zie BR83 (bewolkt: geschat).
//    Schuin gezien (±25°, 25–30 m): assen en laagverdeling uit de foto, maten uit de BAG-breedte. ──
const BR83 = '4f4345';
const g83 = gevel('0014100010934587', [-50.5, -248.8], [-49.3, -244.1]);
huis(k, {
  knoop: 'oe83-voor', W: g83.breedte, mat: 'baksteen', col: BR83, eave: 9.4, winCol: WIT, glass: GLAS,
  top: { kind: 'klok', top: 11.7, neck: 2.0, waist: 0.9, col: BR83 },
  puiH: 3.55,
  rows: [
    { y0: 7.0, y1: 9.0, cols: [0.7, g83.breedte - 0.7], w: 0.8, rows: 4, paneO: { colour: WIT, cols: 1 } },
    { y0: 7.0, y1: 9.25, cols: [g83.breedte / 2], w: 0.85, arch: 0.42, rows: 4, paneO: { colour: WIT, arched: 0.42, glass: '14181b' } },
    { y0: 4.3, y1: 6.4, cols: [g83.breedte / 2], w: 2.5, sill: false, rows: 4, paneO: { z: WALL + 0.34, colour: WIT, cols: 3, glass: GLAS } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.55, WALL + 0.06, '3c3f42');
    k.pane(c.s(1.75), 0.5, 3.1, 2.9, { z: WALL + 0.07, colour: '8a8d90', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(4.1), 0.0, 3.1, 0.9, { z: WALL + 0.07, colour: '8a8d90', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09, panel: 0.9, panelColour: '5b5e61' });
  },
  extra: (c) => {
    const e0 = c.s(c.W / 2 - 1.4), e1 = c.s(c.W / 2 + 1.4), bz = WALL + 0.38;
    k.mat('natuursteen');
    k.block(e0 - 0.08, 4.05, 0, e1 + 0.08, 4.3, bz + 0.06, 'a9a79f'); // erkervloer (stenen deklijst)
    k.block(e0 - 0.08, 6.4, 0, e1 + 0.08, 6.65, bz + 0.06, 'a9a79f'); // erkerdak
    k.mat('baksteen');
    k.block(e0, 4.3, WALL, e0 + 0.1, 6.4, bz, BR83); // wangen
    k.block(e1 - 0.1, 4.3, WALL, e1, 6.4, bz, BR83);
    k.mat('natuursteen').block(c.L - 0.03, 6.85, 0, c.R + 0.03, 7.0, WALL + 0.08, 'a9a79f'); // doorlopende band onder de tweede laag
    k.block(c.L - 0.03, 9.25, 0, c.R + 0.03, 9.4, WALL + 0.1, 'a9a79f'); // aanzet klokgevel
  },
});

// ── Oude Ebbingestraat 81 (BAG 0014100010948857, 5,22 m, BAG h 11,33; 1915; OSM: Vincent van Ellen, fietsenwinkel, 2025): wit gepleisterd, twee lagen met twee witte ramen,
//    kroonlijst en een dakkapel; de winkel met groen-wit opschrift 'Vincent van Ellen tweewielers' en blauwe vlaggen.
//    Kleur gemeten: Mapillary 949961365776804 (2020-06-09, bewolkt), vak 662,533,80,18 --wb 500,790,350,60 → zie WIT81 (bewolkt: geschat). Grazend gezien. ──
const WIT81 = 'b4b4b5';
const g81 = gevel('0014100010948857', [-49.3, -244.1], [-48.2, -239]);
huis(k, {
  knoop: 'oe81-voor', W: g81.breedte, mat: 'pleister', col: WIT81, eave: 9.7, winCol: WIT, glass: GLAS,
  puiH: 3.4,
  rows: [
    { y0: 3.95, y1: 6.5, cols: [1.25, g81.breedte - 1.25], w: 1.05, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.1, y1: 9.2, cols: [1.25, g81.breedte - 1.25], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.4, WALL + 0.06, '3b3e41');
    k.pane(c.s(1.3), 0.45, 2.7, 1.9, { z: WALL + 0.07, colour: '7c7f82', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(3.35), 0.45, 2.7, 1.5, { z: WALL + 0.07, colour: '7c7f82', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(4.65), 0.0, 2.7, 0.8, { z: WALL + 0.07, colour: '7c7f82', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09, panel: 0.9, panelColour: '5b5e61' });
    merkBord(k, 'Vincent van Ellen', { x: c.s(c.W / 2), y: 3.05, z: WALL + 0.16, w: c.W - 0.5, h: 0.46, tekst: 'Vincent van Ellen', bord: true, bg: '2f6a55', fg: 'f2f2ee', font: 'archivo', frac: 0.62, bordDiepte: 0.1, pad: 0.2 });
  },
  cornice: { y: 9.7, col: 'f3f1e8', big: 1.0 },
  roof: { y0: 9.8, y1: 11.3, diep: 8, col: '4a4d52', uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.s(c.W / 2 - 0.65), 9.8, 0, c.s(c.W / 2 + 0.65), 11.0, WALL + 0.4, WIT81); // dakkapel
    k.pane(c.s(c.W / 2), 10.05, 10.85, 0.7, { z: WALL + 0.41, colour: WIT, glass: GLAS, cols: 1, rows: 2, frame: 0.05, depth: 0.06 });
  },
});

// ── Oude Ebbingestraat 79 (BAG 0014100010923209, 4,49 m, BAG h 10,21; 1915; OSM: Hercules, fietsenwinkel): wit gepleisterd naast 81, twee lagen met twee witte ramen, kroonlijst, schuin dak met dakkapel.
//    Kleur: zelfde witte verf als 81 (Mapillary 949961365776804, vak 662,533,80,18, de twee witte panden zijn op de foto niet te scheiden): GESCHAT. Grazend gezien; ramen en pui geschat. ──
const g79 = gevel('0014100010923209', [-48.2, -239], [-47.3, -234.6]);
huis(k, {
  knoop: 'oe79-voor', W: g79.breedte, mat: 'pleister', col: WIT81, eave: 9.3, winCol: WIT, glass: GLAS,
  puiH: 3.4,
  rows: [
    { y0: 3.95, y1: 6.4, cols: [1.1, g79.breedte - 1.1], w: 0.95, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.95, y1: 8.95, cols: [1.1, g79.breedte - 1.1], w: 0.95, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.4, WALL + 0.06, '44484b');
    k.pane(c.s(1.3), 0.5, 2.7, 1.6, { z: WALL + 0.07, colour: '8a8d90', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(3.55), 0.0, 2.7, 0.95, { z: WALL + 0.07, colour: '8a8d90', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
    merkBord(k, 'Hercules', { x: c.s(c.W / 2), y: 3.05, z: WALL + 0.16, w: c.W - 0.7, h: 0.42, tekst: 'HERCULES', bord: true, bg: '25282d', fg: 'f2f2ee', font: 'archivoBlack', frac: 0.62, bordDiepte: 0.1, pad: 0.2 });
  },
  cornice: { y: 9.3, col: 'f3f1e8', big: 0.9 },
  roof: { y0: 9.4, y1: 10.2, diep: 8, col: '4a4d52', uit: 0.3 },
});

// ── Oude Ebbingestraat 72 (BAG 0014100010941642, 5,18 m, BAG h 8,83; OSM: Chocolate Company, café, 2024): wit/crème gepleisterd met hoge witte ramen en kroonlijst, witte winkelpui met zwart zonnescherm en het uithangbord CH CO café;
//    (de Halfords-hoek op BAG 0014100010934589, plak hardewikerstraat-1, grenst noord). Kleur gemeten: Mapillary 166561858804819 (2020-06-09, dashcam, bewolkt), vak 1413,100,45,70 --wb 420,770,400,80 (asfalt) → zie CR72 (bewolkt: geschat).
//    Schuin gezien; de verdeling van de ramen geschat. ──
const CR72 = '90918e';
const g72 = gevel('0014100010941642', [-56.3, -213.1], [-57.2, -218.2]);
huis(k, {
  knoop: 'oe72-voor', W: g72.breedte, mat: 'pleister', col: CR72, eave: 8.5, winCol: WIT, glass: GLAS,
  puiH: 3.5,
  rows: [
    { y0: 4.0, y1: 6.3, cols: [1.3, g72.breedte - 1.3], w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.85, y1: 8.15, cols: [1.3, g72.breedte - 1.3], w: 1.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.5, WALL + 0.06, 'f0eee6');
    k.pane(c.s(1.5), 0.55, 2.95, 2.4, { z: WALL + 0.07, colour: 'f0eee6', glass: '1a2024', cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(3.7), 0.55, 2.95, 1.2, { z: WALL + 0.07, colour: 'f0eee6', glass: '1a2024', cols: 2, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(4.7), 0.0, 3.0, 0.8, { z: WALL + 0.07, colour: 'f0eee6', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
    // zwart zonnescherm (schuin doek) boven de etalage
    const y0 = 3.15, y1 = 2.75, z1 = WALL + 1.2;
    k.mat('schrijnwerk').add([[c.L + 0.2, y0, WALL + 0.1], [c.R - 0.2, y0, WALL + 0.1], [c.R - 0.2, y1, z1], [c.L + 0.2, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], '26282b');
    merkUithang(k, 'CH CO café', { x: c.s(0.4), y: 3.3, z: WALL, w: 0.75, h: 0.7, tekst: 'CH CO\ncafé', bg: '1c1c1e', fg: 'f2f2ee', font: 'archivoBlack', frac: 0.45 });
  },
  cornice: { y: 8.5, col: 'f3f1e8', big: 0.9 },
  roof: { y0: 8.6, y1: 9.8, diep: 8, col: '4a4d52', uit: 0.3 },
});

// ── Oude Ebbingestraat 70 (BAG 0014100010948858, 4,42 m, BAG h 10,15; OSM: Ozan, döner kebap): wit gepleisterd, drie lagen met twee ramen, kroonlijst, begane grond met kebabzaak (OZAN, gele plaat met rood opschrift: geschat).
//    Kleur: crème pleister zoals de buur 68 (Mapillary 318736276312645, zelfde witte rij; geschat). Alleen in de rij gezien (het 2020-beeld toont de rij schuin van het noorden); ramen en pui geschat. ──
const CR70 = '8a8b85';
const g70 = gevel('0014100010948858', [-54, -208.5], [-55, -212.8]);
huis(k, {
  knoop: 'oe70-voor', W: g70.breedte, mat: 'pleister', col: CR70, eave: 9.7, winCol: WIT, glass: GLAS,
  puiH: 3.4,
  rows: [
    { y0: 3.95, y1: 6.4, cols: [1.1, g70.breedte - 1.1], w: 0.95, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.95, y1: 9.1, cols: [1.1, g70.breedte - 1.1], w: 0.95, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 3.4, WALL + 0.06, '3c3f42');
    k.pane(c.s(1.25), 0.5, 2.7, 1.7, { z: WALL + 0.07, colour: '8a8d90', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.09 });
    k.pane(c.s(3.3), 0.0, 2.7, 0.95, { z: WALL + 0.07, colour: '8a8d90', glass: '22282b', cols: 1, rows: 1, frame: 0.07, depth: 0.09 });
    merkBord(k, 'Ozan', { x: c.s(c.W / 2), y: 3.05, z: WALL + 0.16, w: c.W - 0.5, h: 0.5, tekst: 'OZAN', bord: true, bg: 'e8b630', fg: 'b8191f', font: 'archivoBlack', frac: 0.66, bordDiepte: 0.1, pad: 0.2 });
  },
  cornice: { y: 9.7, col: 'f3f1e8', big: 0.9 },
  roof: { y0: 9.8, y1: 10.15, diep: 6, col: '4a4d52', uit: 0.3 },
});

const delen = [
  { knoop: 'oe83-voor', bag: '0014100010934587', gevel: g83 },
  { knoop: 'oe81-voor', bag: '0014100010948857', gevel: g81 },
  { knoop: 'oe79-voor', bag: '0014100010923209', gevel: g79 },
  { knoop: 'oe72-voor', bag: '0014100010941642', gevel: g72 },
  { knoop: 'oe70-voor', bag: '0014100010948858', gevel: g70 },
];
save('oude-ebbingestraat-2', k, delen, { bron: 'docs/panden/oude-ebbingestraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
