// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poeleplein, plak 2: de zuidwand van het plein, Poelestraat 33 (The Blokes: grijs-lila gepleisterde lijstgevel met
// gouden sierstukken), 31 (donkere baksteen met witte vensters en rode pui), de strook in het BAG-gat 31|29, 29 (Twister:
// rode baksteen met hoekblokken en fronton, rijksmonument 18664) en 27 (wit geschilderd, erker en dakkapel, café
// De Brouwerij). Poelestraat 23 is niet gebakken (geen bruikbare foto). Projectregel (2026-12): echte zaaknamen zoals op de
// foto, in huiskleur; logo's als eenvoudige vorm.
// Bakken: node scripts/bake/poeleplein-2.mjs. Bronnen, maten en gezien/geschat: docs/panden/poeleplein-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (de wand kijkt naar het noorden: links = oost), y = hoogte.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';
import { loadMerkFonts, letters, schijfUithang } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Boogvormig gat (rechthoek met rondboog erop): y1 = aanzet van de boog, `rise` = pijl. */
const archContour = (x, y0, y1, w, rise, n = 10) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], ...k.roundTop(x, y1, w, { n, rise }).slice(1, -1).reverse(), [x - w / 2, y1]];
/** Gevel tussen twee punten (BAG-gat): a = linkerhoek, b = rechterhoek gezien vanaf de straat, `ref` = buurgevel. */
const lineGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};

// ── Poelestraat 33, 33a (BAG 0014100010909217, The Blokes): grijs-lila gepleisterde lijstgevel van 8,4 m, twee verdiepingen
//    met drie rondgesloten vensters per laag in witte stucomlijstingen en vergulde rococo-sierstukken, hoekpilasters,
//    rijke witte kroonlijst met fries en een dakkapel. Donkerblauwe pui met hoofdgestel "THE BLOKES" (kleine "THE",
//    grote crème letters), luifel "FOOD - BAR - LOUNGE" met Jupiler en Coca-Cola, etalageband en drie deuropeningen.
//    Maten: Commons 'Poelestraat 33-33a.jpg' (Hardscarf 2017, frontaal, perspectiefgecorrigeerd): 82 px/m op de
//    BAG-breedte, maaiveld op de onderkant van de pui. Dakvorm en daklaag grotendeels geschat. ──
const g33 = gevel('0014100010909217', [306.9, 122.6], [298.7, 124.4]);
{
  k.node('p33-voor');
  const W = g33.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: '8a7e82', pil: '968b90', trim: 'ebe8de', fries: 'e3dfd2', gold: 'b8a36b', sill: '6b6169', navy: '1f2136', navy2: '181a2c', glassA: '6a5a4c', glassB: '4a4a52', letter: 'dcd5b6', roof: 'b0613f', zinc: '8c9298', curt: 'aeb2b8' };
  const AX = [1.65, 4.2, 6.75].map(s), WW = 1.28;
  const LOW = [5.1, 7.37, 0.35], UP = [9.25, 10.45, 0.3]; // [dorpel, aanzet boog, pijl]
  const bord = 0.25, CB = 11.45, PUI = 4.88;
  const holes = AX.flatMap((x) => [archContour(x, LOW[0], LOW[1], WW, LOW[2]), archContour(x, UP[0], UP[1], WW, UP[2])]);
  k.mat('pleister').slab(rect(L, PUI - 0.08, R, CB), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    for (const [r, tr] of [[LOW, 6.8], [UP, null]]) {
      // witte stucomlijsting (boog), gouden sierstuk erboven, donkere dorpel met kraagstenen
      k.mat('pleister').slab(archContour(x, r[0] - 0.1, r[1], WW + 2 * bord, r[2] + 0.1), WALL, WALL + 0.05, C.trim, { holes: [archContour(x, r[0], r[1], WW, r[2])] });
      k.mat('natuursteen').block(x - WW / 2 - 0.3, r[0] - 0.16, 0, x + WW / 2 + 0.3, r[0] - 0.08, WALL + 0.11, C.sill);
      for (const sx of [-1, 1]) k.block(x + sx * 0.65 - 0.06, r[0] - 0.4, WALL, x + sx * 0.65 + 0.06, r[0] - 0.16, WALL + 0.07, C.sill);
      k.pane(x, r[0], r[1], WW, { colour: C.trim, glass: C.curt, cols: 2, transom: tr, top: tr ? { cols: 2, rows: 1 } : null, arched: r[2], frame: 0.07, z: 0.02 });
      const cy = r[1] + r[2] + bord + 0.04;
      k.mat('neon').slab([[-0.55, 0.02], [-0.5, 0.12], [-0.38, 0.17], [-0.26, 0.12], [-0.14, 0.14], [-0.14, 0.3], [-0.06, 0.42], [0, 0.5], [0.06, 0.42], [0.14, 0.3], [0.14, 0.14], [0.26, 0.12], [0.38, 0.17], [0.5, 0.12], [0.55, 0.02], [0.4, -0.04], [0, -0.02], [-0.4, -0.04]].map(([a, b]) => [x + a, cy + b]), WALL + 0.04, WALL + 0.09, C.gold);
    }
  }
  // hoekpilasters met paneel, hoofdgestel, kroonlijst met brede uitkraging
  k.mat('pleister');
  for (const [a, b] of [[0, 0.5], [W - 0.5, W]]) {
    k.block(s(a), PUI, 0, s(b), CB, WALL + 0.05, C.pil);
    k.block(s(a) + 0.07, PUI + 0.9, WALL + 0.05, s(b) - 0.07, CB - 0.9, WALL + 0.08, C.wall);
    k.block(s(a) - 0.04, CB - 0.2, 0, s(b) + 0.04, CB + 0.1, WALL + 0.2, C.trim);
  }
  k.block(L, CB, 0, R, CB + 0.3, WALL + 0.07, C.trim);
  k.block(L, CB + 0.3, 0, R, CB + 0.9, WALL + 0.04, C.fries);
  for (let x = L + 0.55; x < R - 0.4; x += 0.7) k.block(x - 0.07, CB + 0.55, WALL + 0.04, x + 0.07, CB + 0.9, WALL + 0.14, C.trim);
  k.ledge(L - 0.45, R + 0.45, CB + 0.9, prof([[0.12, 0.12], [0.3, 0.18], [0.7, 0.55], [0.78, 0.16], [0.7, 0.14]]), C.trim);
  roofBack(L - 0.4, R + 0.4, 13.95, 15.7, 4.6, C.roof, { uit: 0.7 });
  // dakkapel (wit, plat zinken dak) boven het midden
  k.mat('pleister').block(s(3.3), 13.7, -0.9, s(4.95), 14.95, -0.7, C.trim);
  k.block(s(3.3), 13.7, -0.9, s(3.34), 14.95, -0.2, C.trim);
  k.block(s(4.91), 13.7, -0.9, s(4.95), 14.95, -0.2, C.trim);
  k.mat('glas').add([[s(3.65), 14.0, -0.69], [s(4.6), 14.0, -0.69], [s(4.6), 14.7, -0.69], [s(3.65), 14.7, -0.69]], [[0, 1, 2, 3]], '3b4247');
  k.mat('dak').block(s(3.2), 14.95, -0.95, s(5.05), 15.1, -0.1, C.zinc);
  // pui: donkerblauw, etalageband, drie deuropeningen
  k.mat('schrijnwerk');
  k.block(L, 0, 0, R, PUI, WALL + 0.08, C.navy);
  k.block(L + 0.05, 4.12, WALL + 0.08, R - 0.05, PUI, WALL + 0.15, C.navy2);
  k.block(L, 0, WALL + 0.08, R, 0.18, WALL + 0.12, C.navy2);
  for (let i = 0; i < 6; i++) k.pane(s(0.72 + 0.585 + i * 1.17), 2.5, 3.65, 1.17, { z: WALL - 0.04, colour: C.navy, glass: i % 2 ? C.glassA : C.glassB, frame: 0.05 });
  k.block(s(0.65), 2.38, WALL - 0.02, s(7.85), 2.5, WALL + 0.1, C.navy);
  k.block(s(0.73), 0, WALL - 0.02, s(2.62), 2.38, WALL + 0.06, '25273f');
  for (const x of [s(1.19), s(2.15)]) k.block(x - 0.35, 0.3, WALL + 0.06, x + 0.35, 2.1, WALL + 0.09, '1c1e30');
  k.pane(s(3.6), 0.05, 2.38, 1.83, { z: WALL - 0.04, colour: C.navy, glass: C.glassB, frame: 0.06, cols: 2 });
  k.pane(s(5.0), 0.05, 2.38, 0.86, { z: WALL - 0.04, colour: C.navy, glass: C.glassA, frame: 0.06 });
  k.pane(s(6.53), 0.05, 2.38, 1.83, { z: WALL - 0.04, colour: C.navy, glass: C.glassB, frame: 0.06, cols: 2 });
  // luifel (opgerold, donker) met schuine bovenkant en vlak voorschort
  k.add([[L + 0.45, 4.15, WALL + 0.12], [R - 0.15, 4.15, WALL + 0.12], [R - 0.15, 3.86, WALL + 0.62], [L + 0.45, 3.86, WALL + 0.62]], [[0, 1, 2, 3], [3, 2, 1, 0]], '171826');
  k.block(L + 0.45, 3.7, WALL + 0.58, R - 0.15, 3.92, WALL + 0.64, '171826');
  // opschriften: THE BLOKES (crème), FOOD - BAR - LOUNGE, Jupiler (wit) en Coca-Cola (rood) op de luifel
  k.mat('neon');
  letters(k, 'THE', s(2.14), 4.6, WALL + 0.15, 0.62, 0.26, { font: 'archivo', colour: C.letter, depth: 0.04 });
  letters(k, 'BLOKES', s(4.2), 4.52, WALL + 0.15, 3.05, 0.5, { font: 'archivoBlack', colour: C.letter, depth: 0.05 });
  letters(k, 'FOOD - BAR - LOUNGE', s(4.1), 3.81, WALL + 0.64, 3.1, 0.14, { font: 'archivo', colour: C.letter, depth: 0.012 });
  letters(k, 'Jupiler', s(1.2), 3.81, WALL + 0.64, 0.75, 0.15, { font: 'archivoBlack', colour: 'f4f4f0', depth: 0.012 });
  letters(k, 'Coca-Cola', s(7.2), 3.81, WALL + 0.64, 0.9, 0.17, { font: 'pacifico', colour: 'd8212a', depth: 0.012 });
  // Jupiler-schijf (rood, haaks op de gevel) links van het hoofdgestel
  schijfUithang(k, { x: s(0.18), y: 4.85, z: WALL + 0.15, r: 0.28, uit: 0.08, bg: 'c8272b', rand: 'f4f4f0', tekst: 'Jupiler', font: 'archivoBlack', sterKleur: null });
  k.mat('natuursteen').block(L, 0, 0, R, 0.07, WALL + 0.14, '3b3d46');
}

// ── Poelestraat 31, 31a … 31h (BAG 0014100010913559): donkere baksteen van 6,6 m, drie verdiepingen. Op de eerste laag drie
//    witte vensters met donkerblauwe latei (2-ruits roeden), op de tweede laag twee (breed + smal), witte kroonlijst en
//    pannendak; rode houten pui met dubbele glasdeuren. Maten uit Mapillary 1087787055063932 en 230523362182091
//    (2018-09-04, vrijwel frontaal, 74 px/m op de BAG-breedte); hoogte van de kroonlijst en het dak geschat (3D BAG 12,8 m).
//    Opschrift GUSTO (OSM 2026, geen foto): geschat. ──
const g31 = gevel('0014100010913559', [298.7, 124.4], [292.3, 125.9]);
{
  k.node('p31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6e3b34', mortar: '5a2f2a', frame: 'efece4', glass: '5d656d', navy: '2b3560', red: '98262c', redD: '6e1a1f', cornice: 'e7e3d6', roof: '9a4e39', wood: '5a2a20' };
  const LOWR = [[1.35, 1.45], [3.3, 1.5], [5.6, 1.15]], UPR = [[2.4, 1.4], [4.3, 0.9]];
  const LS = [4.15, 6.05], US = [7.2, 9.05], PUI = 3.9, CB = 10.4;
  k.mat('baksteen').slab(rect(L, PUI - 0.08, R, CB), 0, WALL, C.brick, { holes: [...LOWR.map(([c, w]) => rect(s(c) - w / 2, LS[0], s(c) + w / 2, LS[1])), ...UPR.map(([c, w]) => rect(s(c) - w / 2, US[0], s(c) + w / 2, US[1]))] });
  for (const [c, w] of LOWR) {
    k.pane(s(c), LS[0], LS[1], w, { colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: LS[1] - 0.6, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.mat('schrijnwerk').block(s(c) - w / 2 - 0.1, LS[1], 0, s(c) + w / 2 + 0.1, LS[1] + 0.28, WALL + 0.05, C.navy);
    k.mat('natuursteen').block(s(c) - w / 2 - 0.06, LS[0] - 0.08, 0, s(c) + w / 2 + 0.06, LS[0], WALL + 0.08, '9a9488');
  }
  for (const [c, w] of UPR) {
    k.pane(s(c), US[0], US[1], w, { colour: C.frame, glass: C.glass, cols: w > 1 ? 2 : 1, rows: 2, transom: US[1] - 0.6, top: { cols: w > 1 ? 2 : 1, rows: 1 }, frame: 0.07 });
    k.mat('schrijnwerk').block(s(c) - w / 2 - 0.1, US[1], 0, s(c) + w / 2 + 0.1, US[1] + 0.2, WALL + 0.05, C.navy);
    k.mat('natuursteen').block(s(c) - w / 2 - 0.06, US[0] - 0.08, 0, s(c) + w / 2 + 0.06, US[0], WALL + 0.08, '9a9488');
  }
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.25, WALL + 0.06, C.cornice);
  k.ledge(L - 0.03, R + 0.03, CB + 0.25, prof([[0.1, 0.08], [0.3, 0.15], [0.5, 0.3]]), C.cornice);
  roofBack(L, R, CB + 0.78, 13.0, 4.2, C.roof, { uit: 0.5 });
  // pui: rood hout, twee dubbele glasdeuren, gesloten delen met donker venster, fries met opschrift
  k.mat('schrijnwerk');
  k.block(L, 0, 0, R, PUI, WALL + 0.08, C.red);
  k.block(L, 3.2, WALL + 0.08, R, PUI, WALL + 0.14, C.redD);
  k.pane(s(2.85), 0.05, 2.75, 1.5, { z: WALL - 0.03, colour: C.red, glass: '2e2d2d', frame: 0.07, cols: 2, rows: 3 });
  k.pane(s(4.5), 0.05, 2.75, 1.5, { z: WALL - 0.03, colour: C.red, glass: '2e2d2d', frame: 0.07, cols: 2, rows: 3 });
  k.pane(s(1.0), 0.9, 2.75, 0.85, { z: WALL - 0.03, colour: C.red, glass: '2e2d2d', frame: 0.07, cols: 2 });
  k.mat('neon');
  letters(k, 'GUSTO', s(3.4), 3.55, WALL + 0.14, 1.6, 0.34, { font: 'archivoBlack', colour: 'efe6cf', depth: 0.03 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.12, WALL + 0.1, '4a4a4c');
}

// ── Gat 31|29 (geen BAG-pand, 0,8 m): donkere steeg met groene poort; erboven de schaduwwand van 31. Mapillary
//    230523362182091 en Commons 'Groningen Poelestraat 29.jpg' (groene poort links van 29). Geschat. ──
const g31s = lineGevel([292.3, 125.9], [291.5, 126.1], g31);
{
  k.node('p31-strook');
  const W = g31s.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L, 0, -0.05, R, 9.4, WALL - 0.06, '3d2723');
  k.mat('schrijnwerk').block(L + 0.04, 0, WALL - 0.06, R - 0.04, 2.4, WALL - 0.02, '3d5a47');
  k.block(L, 2.4, WALL - 0.06, R, 2.5, WALL - 0.01, '2b3a30');
  k.mat('pleister').block(L - 0.03, 9.4, 0, R + 0.03, 9.7, WALL + 0.2, '8a8478');
}

// ── Poelestraat 29 (BAG 0014100010956005, rijksmonument 18664, Twister): rode baksteen van 6,1 m, twee verdiepingen met drie
//    witte, hoge vensters, hoekblokken van natuursteen, zeer grote gesneden consoles met rozet en festoen onder de kroonlijst,
//    drie kleine zolderramen in het fries en een fronton met arend. Begane grond: twee ramen met roedeverdeling en een
//    houten deur met bovenlicht, gele opschrift "Twister". Maten: Commons 'Groningen Poelestraat 29.jpg' (frontaal van onderaf,
//    153 px/m op de BAG-breedte; hoogtes verticaal uit de rij vensters gecorrigeerd), Mapillary 1087787055063932. ──
const g29 = gevel('0014100010956005', [291.5, 126.1], [285.5, 127.2]);
{
  k.node('p29-voor');
  const W = g29.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '8a4a3b', stone: 'e3dcc8', trim: 'ece7da', frame: '2c3230', glass: '4b5359', wood: '6a3a1c', roof: 'a0533a', text: 'f0cb1c', dark: '302d30' };
  const AX = [0.95, 2.8, 4.9].map(s), WW = 1.05;
  const F1 = [4.3, 6.35], GF = [0.75, 3.2];
  const gfx = [[0.75, 1.2], [2.76, 1.55]].map(([c, w]) => [s(c), w]);
  const door = s(5.0);
  const holes = [
    ...AX.map((x) => rect(x - WW / 2, F1[0], x + WW / 2, F1[1])),
    ...gfx.map(([x, w]) => rect(x - w / 2, GF[0], x + w / 2, GF[1])),
    rect(door - 0.55, 0.2, door + 0.55, 3.15),
  ];
  k.mat('baksteen').slab(rect(L, 0.15, R, 6.9), 0, WALL, C.brick, { holes });
  // vensters eerste verdieping: wit kozijn in witte omlijsting, brede stenen boog (rollaag) erboven
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.trim, glass: 'b4b8bd', cols: 1, rows: 2, transom: 5.5, frame: 0.07, z: 0.02 });
    k.mat('natuursteen');
    k.block(x - WW / 2 - 0.2, F1[0] - 0.1, 0, x + WW / 2 + 0.2, F1[0], WALL + 0.1, C.stone);
    for (const sx of [-1, 1]) k.block(x + sx * (WW / 2 + 0.09) - 0.09, F1[0], 0, x + sx * (WW / 2 + 0.09) + 0.09, F1[1] + 0.1, WALL + 0.045, C.stone);
    k.block(x - WW / 2 - 0.18, F1[1], 0, x + WW / 2 + 0.18, F1[1] + 0.12, WALL + 0.045, C.stone);
    k.mat('baksteen').block(x - WW / 2 - 0.25, F1[1] + 0.12, 0, x + WW / 2 + 0.25, F1[1] + 0.4, WALL + 0.025, '7d4033');
  }
  // begane grond: ramen met roedeverdeling (donkere kozijnen), omlijsting en rollaag
  for (const [x, w] of gfx) {
    k.pane(x, GF[0], GF[1], w, { colour: C.frame, glass: '3a3f43', cols: 2, rows: 2, transom: GF[1] - 0.95, top: { cols: 4, rows: 2 }, frame: 0.08, z: 0.02 });
    k.mat('natuursteen');
    k.block(x - w / 2 - 0.2, GF[0] - 0.1, 0, x + w / 2 + 0.2, GF[0], WALL + 0.1, C.stone);
    for (const sx of [-1, 1]) k.block(x + sx * (w / 2 + 0.09) - 0.09, GF[0], 0, x + sx * (w / 2 + 0.09) + 0.09, GF[1] + 0.1, WALL + 0.045, C.stone);
    k.block(x - w / 2 - 0.18, GF[1], 0, x + w / 2 + 0.18, GF[1] + 0.12, WALL + 0.045, C.stone);
    k.mat('baksteen').block(x - w / 2 - 0.25, GF[1] + 0.12, 0, x + w / 2 + 0.25, GF[1] + 0.4, WALL + 0.025, '7d4033');
  }
  // deur met bovenlicht (hout), witte omlijsting
  k.pane(door, 0.2, 3.15, 1.1, { z: 0.02, colour: C.wood, glass: '3a3f43', frame: 0.07, panel: 2.15, panelColour: C.wood, transom: 2.3 });
  k.mat('natuursteen');
  for (const sx of [-1, 1]) k.block(door + sx * 0.63 - 0.09, 0.2, 0, door + sx * 0.63 + 0.09, 3.25, WALL + 0.045, C.trim);
  k.block(door - 0.8, 3.15, 0, door + 0.8, 3.3, WALL + 0.045, C.trim);
  k.mat('natuursteen').block(door - 0.75, 0, 0.05, door + 0.75, 0.2, WALL + 0.5, '77746e');
  // hoekblokken (afwisselend lang en kort) links en rechts
  k.mat('natuursteen');
  let i = 0;
  for (let y = 0.2; y < 6.7; y += 0.55, i++) {
    const long = i % 2 === 0;
    k.block(L - 0.02, y, 0, L + (long ? 0.5 : 0.3), y + 0.4, WALL + 0.04, C.stone);
    k.block(R - (long ? 0.3 : 0.5), y, 0, R + 0.02, y + 0.4, WALL + 0.04, C.stone);
  }
  // fries met drie zolderramen, vier consoles met rozet en festoen, kroonlijst en fronton
  k.mat('pleister').block(L, 6.9, 0, R, 7.75, WALL, C.trim);
  for (const [c, w] of [[1.05, 1.2], [3.05, 1.2], [4.95, 1.2]]) {
    k.mat('pleister').block(s(c) - w / 2 - 0.08, 7.0, WALL, s(c) + w / 2 + 0.08, 7.65, WALL + 0.03, C.trim);
    k.pane(s(c), 7.08, 7.57, w, { colour: C.frame, glass: '3a4046', cols: 2, frame: 0.05, z: WALL + 0.02 });
  }
  k.mat('pleister');
  for (const c of [0.44, 1.94, 3.75, 5.65]) {
    k.block(s(c) - 0.19, 6.75, 0, s(c) + 0.19, 7.8, WALL + 0.12, C.trim);
    k.block(s(c) - 0.12, 6.45, 0, s(c) + 0.12, 6.75, WALL + 0.09, C.trim);
    k.mat('natuursteen').block(s(c) - 0.1, 7.3, WALL + 0.12, s(c) + 0.1, 7.5, WALL + 0.15, 'cfc8b4');
    k.mat('pleister');
  }
  k.block(L, 6.5, 0, R, 6.7, WALL + 0.04, C.trim);
  k.ledge(L - 0.05, R + 0.05, 7.75, prof([[0.12, 0.08], [0.3, 0.12], [0.38, 0.14]]), C.trim);
  // fronton (driehoek met tympaan, arend als blokvorm), pannendak erachter
  const fx0 = s(1.5), fx1 = s(4.65), fxm = (fx0 + fx1) / 2;
  k.mat('pleister').slab([[fx0, 8.09], [fx1, 8.09], [fxm, 9.05]], 0, WALL + 0.02, C.trim);
  k.ledgeAlong(fx0 - 0.1, 8.09, fxm, 9.09, prof([[0.1, 0.1], [0.22, 0.1]]), C.trim);
  k.ledgeAlong(fxm, 9.09, fx1 + 0.1, 8.09, prof([[0.1, 0.1], [0.22, 0.1]]), C.trim);
  k.mat('natuursteen').block(fxm - 0.4, 8.22, WALL + 0.02, fxm + 0.4, 8.55, WALL + 0.07, 'b9ad8b');
  k.block(fxm - 0.15, 8.55, WALL + 0.02, fxm + 0.15, 8.75, WALL + 0.07, 'b9ad8b');
  roofBack(L, R, 8.25, 10.3, 4.0, C.roof, { uit: 0.3 });
  // opschrift Twister (geel, vet); raamfolie met witte cirkel (eenvoudig: ring)
  k.mat('neon');
  letters(k, 'Twister', s(2.85), 4.0, WALL + 0.02, 2.4, 0.55, { font: 'alfaslab', colour: C.text, depth: 0.05 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.2, WALL + 0.06, '55524c');
}

// ── Poelestraat 27, 27a (BAG 0014100010937319, café De Brouwerij): wit geschilderde baksteen van 6,0 m, twee verdiepingen:
//    links en rechts een venster met roeden, in het midden een erker met zinken dakje, witte gootlijst, dakkapel met punt
//    (dichtgetimmerd venster) en rode pannen; cafépui crème met gouden "BROUWERIJ" en groen zonnescherm. Maten uit Mapillary
//    1087787055063932 (2018-09-04, schuin, 120 px/m op de BAG-breedte); pui en hoogte van de dakkapel geschat. ──
const g27 = gevel('0014100010937319', [285.5, 127.1], [279.6, 128.4]);
{
  k.node('p27-voor');
  const W = g27.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ece9e1', trim: 'f3f1ea', frame: '2a2e30', glass: '565f66', roof: 'a85a3d', zinc: '5f6e80', pui: 'e6dbae', gold: 'd2a646', green: '2f4a3c', board: 'c9aa72' };
  const SILL = 4.2, TOP = 6.5, GUT = 7.75, PUI = 3.95;
  const wx = [[1.15, 1.1], [4.8, 1.1]];
  k.mat('pleister').slab(rect(L, PUI - 0.1, R, GUT), 0, WALL, C.wall, { holes: [...wx.map(([c, w]) => rect(s(c) - w / 2, SILL, s(c) + w / 2, TOP)), rect(s(3.2) - 0.7, SILL, s(3.2) + 0.7, TOP)] });
  for (const [c, w] of wx) {
    k.pane(s(c), SILL, TOP, w, { colour: C.frame, glass: C.glass, cols: 3, rows: 2, transom: TOP - 1.1, top: { cols: 3, rows: 2 }, frame: 0.06, z: 0.02 });
    k.mat('pleister');
    k.block(s(c) - w / 2 - 0.12, SILL - 0.08, 0, s(c) + w / 2 + 0.12, SILL, WALL + 0.08, C.trim);
    for (const sx of [-1, 1]) k.block(s(c) + sx * (w / 2 + 0.06) - 0.06, SILL, WALL, s(c) + sx * (w / 2 + 0.06) + 0.06, TOP + 0.08, WALL + 0.035, C.trim);
    k.block(s(c) - w / 2 - 0.12, TOP, WALL, s(c) + w / 2 + 0.12, TOP + 0.1, WALL + 0.035, C.trim);
  }
  // erker (3 zijden benaderd met één blok): wit onderstuk, kozijn met roeden, zinken dakje, gootlijst
  {
    const ex = s(3.2), ew = 1.7, ed = 0.55;
    k.mat('pleister').block(ex - ew / 2, SILL - 0.45, 0, ex + ew / 2, SILL - 0.05, WALL + ed, C.trim);
    for (const sx of [-1, 1]) k.block(ex + sx * ew / 2 - 0.05, SILL - 0.05, WALL, ex + sx * ew / 2 + 0.05, TOP + 0.1, WALL + ed, C.trim);
    k.pane(ex, SILL, TOP, ew - 0.1, { colour: C.trim, glass: C.glass, cols: 4, rows: 3, transom: TOP - 1.0, top: { cols: 4, rows: 3 }, frame: 0.06, z: WALL + ed - 0.12, depth: 0.1 });
    k.mat('pleister').block(ex - ew / 2 - 0.05, TOP + 0.1, 0, ex + ew / 2 + 0.05, TOP + 0.2, WALL + ed + 0.06, C.trim);
    k.mat('dak').add([[ex - ew / 2 - 0.05, TOP + 0.2, WALL + ed + 0.06], [ex + ew / 2 + 0.05, TOP + 0.2, WALL + ed + 0.06], [ex + ew / 2 + 0.05, TOP + 0.7, WALL + 0.05], [ex - ew / 2 - 0.05, TOP + 0.7, WALL + 0.05]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.zinc);
  }
  // gootlijst in twee delen (de dakkapel staat in het gevelvlak), pannendak, dakkapel met puntgevel en dichtgetimmerd raam
  k.mat('pleister');
  for (const [a, b] of [[0, 2.15], [3.85, W]]) {
    k.block(s(a), GUT, 0, s(b), GUT + 0.15, WALL + 0.07, C.trim);
    k.ledge(s(a) - (a === 0 ? 0.03 : 0), s(b) + (b === W ? 0.03 : 0), GUT + 0.15, prof([[0.12, 0.08], [0.3, 0.12]]), C.trim);
  }
  roofBack(L, R, GUT + 0.35, 10.1, 3.4, C.roof, { uit: 0.3 });
  const dm = s(3.0);
  k.slab([[dm - 0.85, GUT], [dm + 0.85, GUT], [dm + 0.85, 9.15], [dm, 10.35], [dm - 0.85, 9.15]], 0, WALL, C.wall);
  k.mat('pleister');
  k.ledgeAlong(dm - 0.95, 9.1, dm, 10.42, prof([[0.1, 0.1], [0.22, 0.08]]), C.trim);
  k.ledgeAlong(dm, 10.42, dm + 0.95, 9.1, prof([[0.1, 0.1], [0.22, 0.08]]), C.trim);
  k.block(dm - 0.55, 8.1, WALL, dm + 0.55, 9.3, WALL + 0.04, C.trim);
  k.mat('schrijnwerk').block(dm - 0.45, 8.2, WALL + 0.04, dm + 0.45, 9.2, WALL + 0.07, C.board);
  k.block(dm - 0.45, 8.9, WALL + 0.07, dm + 0.45, 9.2, WALL + 0.09, C.frame);
  // pui: cafégevel, crème met gouden letters, groen zonnescherm
  k.mat('schrijnwerk');
  k.block(L, 0, 0, R, PUI, WALL + 0.08, C.pui);
  k.block(L, 3.3, WALL + 0.08, R, PUI, WALL + 0.14, 'e0d19a');
  k.pane(s(1.2), 0.5, 3.15, 1.7, { z: WALL - 0.03, colour: C.pui, glass: '3a3c3d', frame: 0.07, cols: 2, transom: 2.5 });
  k.pane(s(3.4), 0.05, 3.15, 1.0, { z: WALL - 0.03, colour: C.pui, glass: '3a3c3d', frame: 0.07, panel: 0.9, panelColour: C.pui, transom: 2.5 });
  k.pane(s(5.0), 0.5, 3.15, 1.4, { z: WALL - 0.03, colour: C.pui, glass: '3a3c3d', frame: 0.07, cols: 2, transom: 2.5 });
  k.mat('neon');
  letters(k, 'BROUWERIJ', s(4.8), 3.62, WALL + 0.14, 1.6, 0.26, { font: 'archivo', colour: C.gold, depth: 0.02 });
  k.mat('schrijnwerk').add([[L, 3.3, WALL + 0.1], [R, 3.3, WALL + 0.1], [R, 2.85, WALL + 0.95], [L, 2.85, WALL + 0.95]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.green);
  k.mat('natuursteen').block(L, 0, 0, R, 0.12, WALL + 0.1, '77746e');
}

save('poeleplein-2', k, [
  { knoop: 'p33-voor', bag: '0014100010909217', gevel: g33 },
  { knoop: 'p31-voor', bag: '0014100010913559', gevel: g31 },
  { knoop: 'p31-strook', bag: '0014100010913559', gevel: g31s },
  { knoop: 'p29-voor', bag: '0014100010956005', gevel: g29 },
  { knoop: 'p27-voor', bag: '0014100010937319', gevel: g27 },
], { bron: 'docs/panden/poeleplein-2.md', append: true });
for (const [n, g] of Object.entries({ g33, g31, g31s, g29, g27 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
