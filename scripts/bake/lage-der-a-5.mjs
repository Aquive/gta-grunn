// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Lage der A, plak 5 (docs/panden/lage-der-a-5.md). Westwand langs de Aa, gevels kijken naar het oosten (water); van noord naar zuid:
// 5 (De Vooruitgang), 4 (De Oude Drogisterij), 3 (Frankrijk), 2 (Dekkleeden), 1-1 (Achterpand), 1 (hoek Astraat). Links = zuid.
// Bakken: node scripts/bake/lage-der-a-5.mjs.
// Assen per knoop: x rechts gezien vanaf het water (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const GLAS = '1d2328', WIT = 'e6e2d8', GROEN = '2c6659', STEEN = 'a89c88', SLEI = '3a3c42';

/** Rij kleine blokjes (kantelen / tandlijst) langs de bovenrand. */
const tanden = (c, y0, h, n, b, col) => { k.mat('natuursteen'); for (let i = 0; i < n; i++) k.block(c.s(0.5 + (i * (c.W - 1)) / (n - 1)) - b / 2, y0, WALL, c.s(0.5 + (i * (c.W - 1)) / (n - 1)) + b / 2, y0 + h, WALL + 0.08, col); };
/** Gebogen deel (cirkelsegment) bovenop een muur: akkoord op y0 van x0 tot x1, stijghoogte `rise`. */
const boog = (c, x0, x1, y0, rise, col, mat) => {
  const n = 10, pts = [[c.s(x0), y0], [c.s(x1), y0]];
  for (let i = 0; i <= n; i++) { const t = 1 - i / n, u = 2 * t - 1; pts.push([c.s(x0 + (x1 - x0) * t), y0 + rise * (1 - u * u)]); }
  k.mat(mat).slab(pts, 0, WALL, col);
};

// ── 5 (BAG 0014100010932148; BAG h 16,33; 1854, gemeentelijk monument 'De Vooruitgang'; 17,9 m): hoog pakhuis van oranjerode baksteen, zes lagen met kleine witte ramen onder boogjes en drie assen Franse deuren met groene balkonplaten,
//    twee ronde ramen op twee hoogtes, stenen banden op 3,4 en 8,4 m, op de begane grond een witte deur en het bord 'DE VOOR UITGANG', bovenaan een tandlijst.
//    Kleur GESCHAT (#b48b77): Commons 'Appartementen Groningen 1510-111.jpg' (2015-10-23, CC BY-SA 4.0), HDR-bewerkt en bewolkt; fotokleur --bewolkt op drie baksteenvakken
//    (797,336,86,48 → #b5856f; 1200,230,77,96 → #b48b77; 1330,250,60,90 → #b48c79), 11–12 % overbelicht (ondergrens). Groen/stenen banden/wit: geschat.
//    GEZIEN frontaal (Commons 1510-101/-111, 2015; Lage der A 5-7, 2017), assen en rijen afgelezen op 44 px/m (de breedte uit de BAG). ──
const g5 = gevel('0014100010932148', [-490.5, 258.8], [-491.3, 240.9]);
const kl5 = [1.25, 4.77, 7.27, 10.68, 13.18, 16.6], bal5 = [3.07, 8.98, 15.0];
huis(k, {
  knoop: 'lda5-voor', W: g5.breedte, mat: 'baksteen', col: 'b48b77', eave: 16.0, winCol: WIT, glass: GLAS,
  rows: [
    ...[1.6, 4.3, 6.7, 9.1, 13.9].map((y0) => ({ y0, y1: y0 + 1.1, cols: kl5, w: 0.7, rows: 2, paneO: { colour: WIT, cols: 1 } })),
    { y0: 11.5, y1: 12.6, cols: [1.25, 4.77, 13.18, 16.6], w: 0.7, rows: 2, paneO: { colour: WIT, cols: 1 } },
    ...[3.45, 6.0, 8.45, 10.8, 13.3].map((y0) => ({ y0, y1: y0 + 1.8, cols: bal5, w: 1.0, rows: 4, sill: false, paneO: { colour: GROEN, cols: 2 } })),
    { y0: 0.9, y1: 2.7, cols: [3.07, 15.0], w: 1.0, rows: 3, sill: false, paneO: { colour: GROEN, cols: 2 } },
  ],
  roof: { y0: 16.0, y1: 16.33, diep: 8, col: SLEI, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen');
    for (const y of [3.3, 8.3]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.2, WALL + 0.07, STEEN); // stenen banden
    k.block(c.L - 0.04, 15.75, 0, c.R + 0.04, 16.0, WALL + 0.12, STEEN); // dekband
    tanden(c, 16.0, 0.3, 15, 0.3, WIT);
    k.mat('schrijnwerk');
    for (const x of bal5) for (const y of [3.45, 6.0, 8.45, 10.8, 13.3]) { // groene balkonplaten en leuningen
      k.block(c.s(x) - 0.75, y - 0.32, 0, c.s(x) + 0.75, y - 0.02, WALL + 0.4, GROEN);
      k.block(c.s(x) - 0.75, y + 0.88, WALL + 0.36, c.s(x) + 0.75, y + 0.93, WALL + 0.4, GROEN);
      k.block(c.s(x) - 0.75, y - 0.02, WALL + 0.36, c.s(x) - 0.7, y + 0.93, WALL + 0.4, GROEN); k.block(c.s(x) + 0.7, y - 0.02, WALL + 0.36, c.s(x) + 0.75, y + 0.93, WALL + 0.4, GROEN);
    }
    // ronde ramen op 11,5 en 14,3 m (assen 7,27 en 10,68)
    for (const x of [7.27, 10.68]) for (const y of [12.05, 14.45]) {
      k.mat('natuursteen'); const n = 16, ring = [], hole = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ring.push([c.s(x) + 0.42 * Math.cos(a), y + 0.42 * Math.sin(a)]); hole.push([c.s(x) + 0.32 * Math.cos(a), y + 0.32 * Math.sin(a)]); }
      k.block(c.s(x) - 0.3, y - 0.3, WALL, c.s(x) + 0.3, y + 0.3, WALL + 0.02, '1d2328');
      k.block(c.s(x) - 0.45, y - 0.05, WALL + 0.0, c.s(x) + 0.45, y + 0.05, WALL + 0.05, WIT); k.block(c.s(x) - 0.05, y - 0.45, WALL + 0.0, c.s(x) + 0.05, y + 0.45, WALL + 0.05, WIT);
    }
    // witte deur op de begane grond (as 8,98) en bord 'DE VOOR UITGANG'
    k.mat('schrijnwerk').block(c.s(8.98) - 0.8, 0, WALL, c.s(8.98) + 0.8, 2.6, WALL + 0.05, WIT);
    k.block(c.s(8.98) - 0.65, 2.0, WALL + 0.05, c.s(8.98) + 0.65, 2.5, WALL + 0.07, GLAS);
    k.mat('schrijnwerk').block(c.s(12.0) - 2.2, 3.6, WALL, c.s(12.0) + 2.2, 4.1, WALL + 0.06, 'f2efe6');
    k.mat('schrijnwerk'); letters(k, 'DE VOOR UITGANG', c.s(12.0), 3.85, WALL + 0.06, 4.0, 0.34, { font: 'archivoBlack', colour: '1a1a1a', depth: 0.02 });
  },
});

// ── 4 (BAG 0014100010929763; BAG h 13,3; 1929; 7,6 m): 'De Oude Drogisterij': donkergrijs-paarse baksteen, twee verdiepingen met witte vensters (boven drie ramen, onder een erker en een raam), stenen trapgevel, daarachter een teruggelegen glazen penthouse met zinken rand;
//    begane grond: rode houten winkelpui met gouden opschrift op donkerrood, glazen deur en winkelruiten met kleine luifels.
//    Kleur GESCHAT (#9a928c): zelfde foto (1510-101), vak 1127,487,280,25 (baksteen boven de ramen) --bewolkt, 12 % overbelicht; 2e vak 1130,624,300,26 → #9d8d7b. Pui (#7a2d22), penthouse: geschat.
//    GEZIEN frontaal (Commons 1510-101, 2015). ──
const g4 = gevel('0014100010929763', [-490.3, 267.4], [-490.4, 259.8]);
huis(k, {
  knoop: 'lda4-voor', W: g4.breedte, mat: 'baksteen', col: '9a928c', eave: 10.5, winCol: WIT, glass: GLAS, puiH: 3.5,
  rows: [
    { y0: 7.3, y1: 9.5, cols: [1.45, 3.05, 5.5], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 3.8, y1: 6.0, cols: [5.5], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 3.5, WALL + 0.05, '7a2d22'); // houten pui in rood
    k.block(c.L + 0.01, 2.2, WALL + 0.05, c.R - 0.01, 3.0, WALL + 0.1, '5a1f1a'); // fries
    for (const [x, w] of [[1.4, 2.0], [5.5, 2.3]]) { k.pane(c.s(x), 0.5, 2.1, w, { z: WALL + 0.04, colour: '5a1f1a', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.08 }); }
    k.pane(c.s(3.55), 0.2, 2.1, 1.1, { z: WALL + 0.04, colour: '5a1f1a', glass: GLAS, cols: 1, rows: 2, frame: 0.07, depth: 0.08 });
    k.mat('schrijnwerk'); k.block(c.s(1.4) - 1.0, 2.1, WALL + 0.05, c.s(1.4) + 1.0, 2.2, WALL + 0.45, 'e6dcc6'); k.block(c.s(5.5) - 1.1, 2.1, WALL + 0.05, c.s(5.5) + 1.1, 2.2, WALL + 0.45, 'e6dcc6');
    k.mat('schrijnwerk'); letters(k, 'DE OUDE DROGISTERIJ', c.s(3.8), 2.6, WALL + 0.1, 4.0, 0.42, { font: 'abril', colour: 'd9b24c', depth: 0.02 });
  },
  extra: (c) => {
    k.mat('baksteen').slab([[c.L, 10.5], [c.R, 10.5], [c.s(c.W / 2), 11.5]], 0, WALL, '9a928c'); // trapgevel (top)
    k.mat('natuursteen').block(c.L - 0.03, 10.4, 0, c.R + 0.03, 10.6, WALL + 0.08, 'c9c4b4');
    k.mat('baksteen').block(c.s(0.2) - 0.0, 3.5, 0, c.s(c.W - 0.2), 3.6, WALL + 0.12, '8a7f78');
    // erker boven de pui (witte kozijnen, plat dak)
    k.mat('pleister').block(c.s(1.0), 3.5, WALL, c.s(3.35), 6.1, WALL + 0.55, WIT);
    k.pane(c.s(2.18), 3.7, 5.8, 2.1, { z: WALL + 0.56, colour: WIT, glass: GLAS, cols: 3, rows: 2, frame: 0.07, depth: 0.07 });
    // teruggelegen penthouse met glazen voorkant
    k.mat('dak').block(c.L + 0.2, 10.5, -5, c.R - 0.2, 13.3, -1.2, '565a5f');
    k.mat('glas').add([[c.L + 0.4, 11.0, -1.18], [c.R - 0.4, 11.0, -1.18], [c.R - 0.4, 13.0, -1.18], [c.L + 0.4, 13.0, -1.18]], [[0, 1, 2, 3]], '3d4a52');
  },
});

// ── 3 (BAG 0014100010913937; BAG h 13,24; 1915, gemeentelijk monument 'pakhuis'; 6,0 m): pakhuis 'Frankrijk': donkerrode baksteen, drie assen (smalle ramen links en rechts, Franse ramen met bruine luiken en balkonhek in het midden), witte kroonlijst met naamplaat,
//    op de begane grond een houten dubbele deur onder een boog en de oranje bordjes 'WATERSPORT' en 'JACHTBESLAG'.
//    Kleur GESCHAT (#ac958b): foto 1510-101, vak 1020,660,60,30 --bewolkt (17 % overbelicht). Luiken/deur: geschat. GEZIEN frontaal (Commons 1510-101, 2015). ──
const g3 = gevel('0014100010913937', [-490.3, 273.4], [-490.3, 267.4]);
huis(k, {
  knoop: 'lda3-voor', W: g3.breedte, mat: 'baksteen', col: 'ac958b', eave: 12.4, winCol: '3c3835', glass: GLAS,
  rows: [
    ...[[10.2, 11.1], [7.4, 8.3], [5.2, 6.0], [3.0, 3.7]].map(([y0, y1]) => ({ y0, y1, cols: [0.8, 5.1], w: 0.6, rows: 2, paneO: { colour: '3c3835', cols: 1 } })),
    ...[[9.6, 11.2], [6.7, 8.3], [4.2, 5.9], [1.8, 3.5]].map(([y0, y1]) => ({ y0, y1, cols: [2.95], w: 1.0, rows: 3, paneO: { colour: '3c3835', cols: 2 } })),
  ],
  cornice: { y: 12.4, col: 'd9d4c6', big: 1.6 },
  extra: (c) => {
    k.mat('schrijnwerk');
    for (const [y0, y1] of [[9.6, 11.2], [6.7, 8.3], [4.2, 5.9], [1.8, 3.5]]) for (const sg of [-1, 1]) k.block(c.s(2.95) + sg * 0.95 - 0.25, y0, WALL, c.s(2.95) + sg * 0.95 + 0.25, y1, WALL + 0.06, '5e4d44'); // luiken
    for (const y of [9.6, 6.7, 4.2]) k.block(c.s(2.95) - 0.55, y - 0.05, WALL, c.s(2.95) + 0.55, y + 0.5, WALL + 0.12, '2a2a2c'); // balkonhek
    k.mat('natuursteen').block(c.s(1.9), 12.45, WALL + 0.08, c.s(4.0), 13.0, WALL + 0.12, 'efe9da');
    letters(k, 'FRANKRIJK', c.s(2.95), 12.72, WALL + 0.13, 1.9, 0.34, { font: 'playfair', colour: '2a2a2c', depth: 0.015 });
    k.mat('schrijnwerk').block(c.s(2.95) - 0.7, 0, WALL, c.s(2.95) + 0.7, 2.9, WALL + 0.06, '5a4630'); // houten dubbele deur
    k.block(c.s(2.95) - 0.02, 0, WALL + 0.06, c.s(2.95) + 0.02, 2.9, WALL + 0.08, '2a1f14');
    k.block(c.s(0.8) - 0.3, 0.7, WALL, c.s(0.8) + 0.3, 1.6, WALL + 0.04, GLAS); k.block(c.s(5.1) - 0.45, 0, WALL, c.s(5.1) + 0.45, 1.8, WALL + 0.04, '211a14');
    for (const [x, t] of [[0.85, 'WATERSPORT'], [5.15, 'JACHTBESLAG']]) { k.mat('schrijnwerk').block(c.s(x) - 0.65, 1.95, WALL, c.s(x) + 0.65, 2.25, WALL + 0.05, 'd9871e'); letters(k, t, c.s(x), 2.1, WALL + 0.05, 1.2, 0.2, { font: 'archivo', colour: '1a1a1a', depth: 0.01 }); }
    // dak achter de kroonlijst
    roofBack(k, c.L + 0.05, c.R - 0.05, 13.0, 13.24, 8, SLEI, { uit: 0.2 });
  },
});

// ── 2 (BAG 0014100010935074; BAG h 17,77; 1850, gemeentelijk monument 'pakhuis'; 6,2 m): 'Dekkleeden': smal hoog pakhuis van rode baksteen met bovenin links een ronde boog, daarnaast vijf assen smalle roedenramen op vijf lagen,
//    links een as hoge Franse deuren met groene luiken, bovenaan het opschrift DEKKLEEDEN in steen, onderin een donkere pui.
//    Kleur GESCHAT (#b49c93): foto 1510-101, vak 625,380,150,40 --bewolkt, 21 % overbelicht (HDR). Luiken (#3d5b4e): geschat. GEZIEN frontaal (Commons 1510-101, 2015; 'Lage der A 2', 2017). ──
const g2 = gevel('0014100010935074', [-490.4, 279.6], [-490.3, 273.4]);
const smal2 = [[14.3, 15.9], [11.3, 13.0], [8.8, 10.2], [5.9, 7.5], [3.1, 4.7]];
const deur2 = [[13.5, 16.0], [10.6, 12.9], [8.0, 9.8], [5.1, 7.0], [2.2, 4.0]];
huis(k, {
  knoop: 'lda2-voor', W: g2.breedte, mat: 'baksteen', col: 'b49c93', eave: 17.0, winCol: '2f2f31', glass: GLAS, puiH: 2.0,
  rows: [
    ...smal2.map(([y0, y1]) => ({ y0, y1, cols: [2.5, 3.2, 3.9, 4.6, 5.3], w: 0.5, rows: 4, paneO: { colour: '2f2f31', cols: 1 } })),
    ...deur2.map(([y0, y1]) => ({ y0, y1, cols: [1.1], w: 1.0, rows: 4, paneO: { colour: '2f2f31', cols: 2 } })),
  ],
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 2.0, WALL + 0.04, '2a2d30');
    k.pane(c.s(3.9), 0.2, 1.9, 3.4, { z: WALL + 0.02, colour: '3a3e42', glass: GLAS, cols: 3, rows: 1, frame: 0.07, depth: 0.08 });
    k.pane(c.s(1.1), 0.2, 1.9, 1.2, { z: WALL + 0.02, colour: '3a3e42', glass: GLAS, cols: 1, rows: 1, frame: 0.07, depth: 0.08 });
  },
  extra: (c) => {
    boog(c, 0, 2.6, 17.0, 0.77, 'b49c93', 'baksteen'); // ronde top links
    k.mat('natuursteen').block(c.s(0.0) - 0.02, 16.95, 0, c.s(2.6) + 0.02, 17.05, WALL + 0.08, 'c9c4b4');
    k.mat('schrijnwerk');
    for (const [y0, y1] of deur2) for (const sg of [-1, 1]) k.block(c.s(1.1) + sg * 0.85 - 0.22, y0 - 0.05, WALL, c.s(1.1) + sg * 0.85 + 0.22, y1 + 0.05, WALL + 0.06, '3d5b4e'); // luiken
    k.mat('natuursteen').block(c.s(2.4), 16.35, WALL, c.R + 0.02, 17.05, WALL + 0.08, 'c4bfb2');
    letters(k, 'DEKKLEEDEN', c.s(4.3), 16.7, WALL + 0.09, 3.4, 0.5, { font: 'alfaslab', colour: 'e8e3d6', depth: 0.03 });
    roofBack(k, c.L + 0.05, c.R - 0.05, 17.0, 17.77, 7, SLEI, { uit: 0.2 });
  },
});

// ── 1-1 (BAG 0014100010943915; BAG h 11,95; 1915; 7,1 m): 'Achterpand': groengrijs geschilderd huis van drie lagen met witte kozijnen (4 assen), witte kroonlijst, zwart pannen mansardedak met dakkapel; begane grond met glazen deur links en winkelruit rechts.
//    Kleur gemeten (#7b8a85): foto 1510-101, vak 200,655,260,22 --bewolkt (niet overbelicht; HDR/bewolkt → fotogemiddelde, dus geschat). GEZIEN frontaal (Commons 1510-101, 2015). ──
const g11 = gevel('0014100010943915', [-491.2, 286.7], [-490.4, 279.6]);
huis(k, {
  knoop: 'lda11-voor', W: g11.breedte, mat: 'pleister', col: '7b8a85', eave: 8.6, winCol: WIT, glass: GLAS, puiH: 2.4,
  rows: [
    { y0: 6.3, y1: 7.8, cols: [1.35, 2.9, 4.4, 6.0], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 2.9, y1: 5.2, cols: [1.35, 2.9, 4.4, 6.0], w: 1.05, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.5, col: 'e4e0d4', big: 1.2 },
  roof: { y0: 8.9, y1: 11.95, diep: 7, col: SLEI, uit: 0.35 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.01, 0, 0, c.R - 0.01, 2.4, WALL + 0.03, '6b7a75');
    k.pane(c.s(1.6), 0.1, 2.3, 1.5, { z: WALL + 0.01, colour: WIT, glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.07 });
    k.pane(c.s(5.0), 0.7, 2.2, 2.4, { z: WALL + 0.01, colour: WIT, glass: GLAS, cols: 3, rows: 1, frame: 0.07, depth: 0.07 });
  },
  extra: (c) => {
    // dakkapel (as 3,9)
    k.mat('pleister').block(c.s(3.9) - 0.7, 9.4, 0, c.s(3.9) + 0.7, 10.7, WALL + 0.2, WIT);
    k.pane(c.s(3.9), 9.6, 10.5, 0.9, { z: WALL + 0.21, colour: WIT, glass: GLAS, cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(c.s(3.9) - 0.85, 10.7, 0, c.s(3.9) + 0.85, 10.85, WALL + 0.35, SLEI);
  },
});

// ── 1 (BAG 0014100010906926; BAG h 15,74; 1922, gemeentelijk monument 'Astraat 1 en Lage der A 1', Art Nouveau; hoekpand met Astraat 1a, 13,1 m aan de Aa): donkere baksteen met crème banden, vier lagen, steil leien dak.
//    Kleur GESCHAT (#9a948f): foto 1510-101 (linkerrand, zuidzijde van het pand), vak 100,700,70,60 --bewolkt, 10 % overbelicht; de oostgevel zelf is nauwelijks gezien (alleen het zuidelijke deel op 1510-101, plus Mapillary 952027658944552 voor de Astraat-zijde):
//    indeling (4 assen, boogpoort links) GESCHAT; de Astraat-gevel en de hoekerker zijn niet gebouwd. ──
const g1 = gevel('0014100010906926', [-492.7, 300.9], [-491.3, 287.8]);
huis(k, {
  knoop: 'lda1-voor', W: g1.breedte, mat: 'baksteen', col: '9a948f', eave: 12.4, winCol: 'd9d4c6', glass: GLAS, puiH: 3.2,
  rows: [
    { y0: 4.3, y1: 6.5, cols: [1.5, 4.2, 6.9, 9.6, 12.0], w: 1.1, rows: 4, paneO: { colour: 'd9d4c6', cols: 2 } },
    { y0: 7.6, y1: 9.8, cols: [1.5, 4.2, 6.9, 9.6, 12.0], w: 1.1, rows: 4, paneO: { colour: 'd9d4c6', cols: 2 } },
  ],
  cornice: { y: 12.3, col: 'd9d4c6', big: 1.2 },
  roof: { y0: 12.7, y1: 15.74, diep: 9, col: SLEI, uit: 0.35 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 3.2, WALL + 0.03, '7a6a60');
    k.mat('schrijnwerk');
    k.pane(c.s(2.2), 0.1, 2.6, 1.6, { z: WALL + 0.01, colour: '2a2623', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.07 });
    k.pane(c.s(6.6), 0.5, 2.5, 3.0, { z: WALL + 0.01, colour: '2a2623', glass: GLAS, cols: 3, rows: 1, frame: 0.07, depth: 0.07 });
    k.pane(c.s(10.6), 0.5, 2.5, 2.6, { z: WALL + 0.01, colour: '2a2623', glass: GLAS, cols: 3, rows: 1, frame: 0.07, depth: 0.07 });
  },
  extra: (c) => {
    k.mat('natuursteen');
    for (const y of [3.2, 7.2, 10.5]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.18, WALL + 0.07, 'd9d4c6'); // crème banden
  },
});

const delen = [
  { knoop: 'lda5-voor', bag: '0014100010932148', gevel: g5 },
  { knoop: 'lda4-voor', bag: '0014100010929763', gevel: g4 },
  { knoop: 'lda3-voor', bag: '0014100010913937', gevel: g3 },
  { knoop: 'lda2-voor', bag: '0014100010935074', gevel: g2 },
  { knoop: 'lda11-voor', bag: '0014100010943915', gevel: g11 },
  { knoop: 'lda1-voor', bag: '0014100010906926', gevel: g1 },
];
save('lage-der-a-5', k, delen, { bron: 'docs/panden/lage-der-a-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
