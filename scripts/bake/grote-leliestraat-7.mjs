// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Leliestraat, plak 7: Havenstraat 28/30 (hoekpand, gevel aan de Grote Leliestraat) en Grote Leliestraat 51.
// Bakken: node scripts/bake/grote-leliestraat-7.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/grote-leliestraat-7.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, cornice } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Havenstraat 28/30 (BAG 0014100010944883, h 7,23; 1894): hoekpand met de gevel (10,0 m) aan de Grote Leliestraat, deur rechts op de hoek.
//    Eén laag onder een witte kroonlijst, donkere glazuurtegel-plint, baksteen met witte vensteromlijsting, segmentbogen met witte sluitblokjes, mansardedak met brede witte dakkapel en plat dak met gegolfd metaal.
//    Kleur gemeten: Mapillary 159750026076616 (2018-09-04, bijna frontaal vanaf de overkant, gevel van de zon af): baksteen --schaduw --wit 811,585,8,100 (wit kozijn, zelfde schaduw; #908c88 raw)
//    vakken 590,495,45,40 / 660,495,25,40 / 720,495,20,40 → #8b7d7b / #81716e / #867572, gemiddeld → #867674; plint 600,715,300,25 → #4d4c4c; dakkapel 700,395,140,35 → #d1d5cf; kroonlijst 640,468,250,6 → #cccabf;
//    dakpan 612,390,70,55 --zon → #484750; deurpaneel 938,650,36,60 --zon → #34393b. Deurhout en gegolfd plat dak: geschat.
//    Frontaal gezien (tot ±10°); hoogtes uit de deurhoogte (≈ 111 px/m); de zijgevel aan de Havenstraat is niet gezien en niet gebakken. ──
const gE = gevel('0014100010944883', [-590.5, -189.4], [-582.1, -194.8]);
const BR_E = '867674', WIT = 'e8e6dd', KR_E = 'cccabf', TEG_E = '484750', KAP = 'd1d5cf', PLINT_E = '4d4c4c', GLAS = '1d2328';
huis(k, {
  knoop: 'gl-hav30-voor', W: gE.breedte, mat: 'baksteen', col: BR_E, eave: 4.8, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 3.6, cols: [0.171 * gE.breedte, 0.389 * gE.breedte], w: 1.5, rows: 2, paneO: { colour: WIT, cols: 1 } },
    { y0: 0.77, y1: 3.45, cols: [0.654 * gE.breedte], w: 2.5, rows: 1, paneO: { colour: WIT, cols: 1, glass: '4b4a4c' } },
  ],
  cornice: { y: 4.8, col: KR_E, big: 1.3 },
  roof: { y0: 4.9, y1: 6.7, diep: 2.6, col: TEG_E, uit: 0.3 },
  extra: (c) => {
    const W = gE.breedte, X = (u) => c.s(u * W);
    // plint van donkere glazuurtegels
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.77, WALL + 0.06, PLINT_E);
    // witte band onder de ramen (doorlopende dorpel) en imposten tussen de ramen
    k.mat('natuursteen');
    k.block(c.L + 0.2 * 0, 0.95, WALL, c.R - 0.01, 1.08, WALL + 0.07, WIT);
    k.block(X(0.0), 2.85, WALL, X(0.58), 3.0, WALL + 0.06, WIT); // imposten tussen de piers
    // segmentbogen (donkerder baksteen) en witte sluit-/kraagblokjes boven de ramen
    for (const u of [0.066, 0.31, 0.51, 0.72, 0.96]) k.block(X(u) - 0.25, 3.7, WALL, X(u) + 0.25, 4.1, WALL + 0.1, WIT);
    for (const u of [0.17, 0.39, 0.62, 0.83]) k.block(X(u) - 0.14, 4.1, WALL, X(u) + 0.14, 4.5, WALL + 0.09, WIT);
    // deur rechts met wit paneel erboven (op de hoek)
    k.mat('schrijnwerk').block(X(0.795), 0, WALL, X(0.925), 3.35, WALL + 0.06, WIT);
    k.block(X(0.83), 0, WALL + 0.06, X(0.89), 2.2, WALL + 0.1, '2e2927');
    k.block(X(0.833), 0.5, WALL + 0.1, X(0.887), 2.1, WALL + 0.11, '34393b'); // matglas
    k.block(X(0.82), 2.45, WALL + 0.06, X(0.9), 3.3, WALL + 0.09, KAP); // blind paneel
    // mansardedak: brede witte dakkapel met vier ruiten, platte kroon van gegolfd metaal
    k.mat('pleister').block(X(0.243), 4.95, 0, X(0.83), 6.45, WALL + 0.12, KAP);
    for (const [u0, u1] of [[0.29, 0.42], [0.43, 0.5], [0.61, 0.67], [0.69, 0.8]]) k.pane((X(u0) + X(u1)) / 2, 5.2, 6.2, (u1 - u0) * W, { z: WALL + 0.13, colour: WIT, glass: GLAS, cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    cornice(k, X(0.243), X(0.83), 6.45, KAP, 0.8, 'pleister');
    k.mat('dak').block(c.L + 0.1, 6.65, -9, c.R - 0.1, 6.95, -0.5, 'cad0d6'); // plat dak (geschat)
  },
});

// ── Grote Leliestraat 51 (BAG 0014100010949482, 4,8 m, BAG h 5,34; 1895): één laag met winkelpui onder een zware crème kroonlijst, bakstenen frieze met crème sluitblokken en segmentbogen, dakkapel met fronton, zwartgeglazuurde pannen.
//    Kleur gemeten: Mapillary 161663072540092 (2018-09-04, zonbeschenen, schuin ±27°), --zon --wb 1915,580,18,100 (wit voordeurpaneel van het buurpand in dezelfde zon, #d3d5c7): baksteen vak 1770,480,26,190 → #8b7e75; crème steen vak 1781,459,28,28 → #c7ad8f, 1674,380,18,34 → #d2b692 (gemiddeld #cdb190);
//    dakpan vak 1540,360,40,30 → #76736d; groene deur/raam vak 1530,560,45,60 → #6f7677. Kozijnen donkergrijs: geschat.
//    Hoogtes uit de buurdeur (2,1 m = 116 px/m); gevel schuin gezien: asverdeling uit breukdelen van de gevelbreedte. ──
const gD = gevel('0014100010949482', [-592.5, -200.1], [-588.5, -202.7]);
const BR_D = '8b7e75', CREME = 'cdb190', KOZ = '2d3638', TEG_D = '76736d';
huis(k, {
  knoop: 'gl-51-voor', W: gD.breedte, mat: 'baksteen', col: BR_D, eave: 4.9, winCol: KOZ, glass: GLAS,
  rows: [
    { y0: 2.15, y1: 3.1, cols: [0.14 * gD.breedte], w: 0.75, rows: 2, sill: false, paneO: { colour: KOZ, cols: 1 } }, // bovenlicht boven de deur
    { y0: 2.7, y1: 3.7, cols: [0.59 * gD.breedte], w: 2.6, rows: 1, sill: false, paneO: { colour: KOZ, cols: 3 } }, // bovenlicht over de breedte van de winkelpui (drie ruiten)
  ],
  cornice: { y: 4.9, col: CREME, big: 1.5 },
  roof: { y0: 5.0, y1: 7.2, diep: 5, col: TEG_D, uit: 0.3 },
  extra: (c) => {
    const W = gD.breedte, X = (u) => c.s(u * W);
    k.mat('schrijnwerk');
    // groene deur links (geschat: donkergroen) met crème omlijsting
    k.block(X(0.04), 0, WALL, X(0.24), 2.15, WALL + 0.05, CREME);
    k.block(X(0.075), 0, WALL + 0.05, X(0.205), 2.1, WALL + 0.09, '3b5750');
    // winkelpui: groot raam (matte folie) met crème omlijsting en donker kozijn
    k.mat('natuursteen').block(X(0.29), 0, WALL, X(0.89), 2.55, WALL + 0.05, CREME);
    k.mat('schrijnwerk').block(X(0.31), 0.27, WALL + 0.05, X(0.87), 2.5, WALL + 0.08, KOZ);
    k.mat('glas').add([[X(0.325), 0.33, WALL + 0.09], [X(0.855), 0.33, WALL + 0.09], [X(0.855), 2.42, WALL + 0.09], [X(0.325), 2.42, WALL + 0.09]], [[0, 1, 2, 3]], 'c9ccc4');
    k.mat('natuursteen').block(X(0.29), 2.55, WALL, X(0.89), 2.7, WALL + 0.09, CREME); // dorpel van het bovenlicht
    // crème banden en sluitblokken in de frieze
    k.block(c.L + 0.01, 3.78, 0, c.R - 0.01, 3.9, WALL + 0.05, CREME);
    for (const u of [0.12, 0.27, 0.42, 0.63, 0.83, 0.95]) k.block(X(u) - 0.16, 4.0, WALL, X(u) + 0.16, 4.5, WALL + 0.08, CREME);
    // dakkapel met fronton: bakstenen wangen, crème hoekblokken, wit-crème kozijn
    k.mat('baksteen').block(X(0.26), 5.0, -1.2, X(0.8), 7.0, WALL + 0.12, BR_D);
    k.pane(X(0.4), 5.35, 6.6, 1.0, { z: WALL + 0.13, colour: 'e8e6dd', glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
    k.mat('natuursteen');
    for (const y of [5.2, 5.7, 6.2]) { k.block(X(0.26) - 0.04, y, WALL, X(0.26) + 0.22, y + 0.3, WALL + 0.16, CREME); k.block(X(0.8) - 0.22, y, WALL, X(0.8) + 0.04, y + 0.3, WALL + 0.16, CREME); }
    k.block(X(0.24), 7.0, -1.2, X(0.82), 7.2, WALL + 0.3, CREME);
    k.add([[X(0.24), 7.2, WALL + 0.3], [X(0.82), 7.2, WALL + 0.3], [X(0.53), 7.8, WALL + 0.3]], [[0, 1, 2]], CREME); // fronton
  },
});

const delen = [
  { knoop: 'gl-hav30-voor', bag: '0014100010944883', gevel: gE },
  { knoop: 'gl-51-voor', bag: '0014100010949482', gevel: gD },
];
save('grote-leliestraat-7', k, delen, { bron: 'docs/panden/grote-leliestraat-7.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
