// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 2. Westwand (oneven, gevels kijken naar het O; links = zuid): 11 (De Jurkenwinkel), 13 (XO), 15a en 15 (samen één bakstenen gevel van 10,5 m).
// Oostwand (even, gevels kijken naar het W; links = noord): 12b (bakstenen blok uit de jaren tachtig met Heksenketel/Fris!) en 14 (witgeschilderd).
// Bakken: node scripts/bake/folkingestraat-2.mjs. Bronnen, gezien/geschat en gemeten kleuren: docs/panden/folkingestraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const BR = '69534d', WIT = 'd8d4c8', ZW = '1b1c1e', ROZE = '8e8391', SCHIEFER = '3a3f44', CR = 'cdc6b0';
const prof = (layers) => steppedProfile(layers, WALL);

/** Witte omlijsting (stucwerk) om een raam: twee stijlen, latei en dorpel. */
const omlijst = (c, x, y0, y1, w, col, { dik = 0.09, lat = 0.2 } = {}) => {
  k.mat('pleister');
  for (const sx of [-1, 1]) k.block(c.s(x) + sx * (w / 2 + dik / 2) - dik / 2, y0, WALL, c.s(x) + sx * (w / 2 + dik / 2) + dik / 2, y1, WALL + 0.05, col);
  k.block(c.s(x) - w / 2 - dik, y1, WALL, c.s(x) + w / 2 + dik, y1 + lat, WALL + 0.07, col);
  k.block(c.s(x) - w / 2 - dik - 0.04, y0 - 0.1, WALL, c.s(x) + w / 2 + dik + 0.04, y0, WALL + 0.08, col);
};

// ── Folkingestraat 11, 11a (BAG 0014100010934682; 1650): De Jurkenwinkel. Houten pui (bruine kozijnen, deur links, groot raam rechts), lichtroze
//    pilaster en fries met groen naambord, erboven één bakstenen verdieping met witte kozijnen en kroonlijst. 5,7 m.
//    Kleur gemeten: Mapillary 484830702578189 (2020-06-24, zon) roze fries vak 1700,310,150,50 --zon → #8e8391 (geen wit vak in beeld: geen wb); baksteen en overig geschat (doc).
//    Schuin gezien (±70°): assen/hoogtes uit BAG 6,97 m en foto's. ──
const g11 = gevel('0014100010934682', [-146.3, 356.2], [-148.6, 351]);
huis(k, {
  knoop: 'f11-voor', W: g11.breedte, mat: 'baksteen', col: BR, eave: 7.19, winCol: WIT, glass: '20262a',
  puiH: 5.1,
  rows: [{ y0: 5.55, y1: 6.95, cols: [1.45, 4.25], w: 1.1, rows: 3, paneO: { colour: WIT } }],
  cornice: { y: 7.15, col: WIT, big: 1.3 },
  roof: { y0: 7.9, y1: 9.2, diep: 7, col: SCHIEFER, uit: 0.25 },
  pui: (c) => {
    const wood = '6b4a28';
    k.mat('pleister');
    k.block(c.L - 0.02, 3.85, WALL, c.R + 0.02, 5.1, WALL + 0.12, ROZE); // fries
    k.block(c.L - 0.02, 0, WALL, c.s(0.5), 3.85, WALL + 0.1, ROZE); // pilaster
    k.mat('natuursteen').block(c.L - 0.02, 0, WALL, c.R + 0.02, 0.55, WALL + 0.08, '1b1b1d'); // plint
    k.mat('schrijnwerk');
    k.pane(c.s(1.15), 0.55, 3.8, 1.2, { z: WALL - 0.03, colour: wood, glass: '2c3438', frame: 0.08, panel: 1.0, panelColour: wood, transom: 2.9 });
    k.pane(c.s(3.7), 0.55, 3.8, 3.0, { z: WALL - 0.03, colour: wood, glass: '3a4348', frame: 0.08, cols: 2, transom: 3.2 });
    merkBord(k, 'De Jurkenwinkel', { x: c.s(3.4), y: 4.45, z: WALL + 0.13, w: 2.4, h: 0.6, tekst: 'De Jurkenwinkel', bord: true, bg: 'a8c8b0', fg: 'b0304a', font: 'playfair', frac: 0.55, bordDiepte: 0.03, pad: 0.12 });
  },
  extra: (c) => { for (const x of [1.45, 4.25]) omlijst(c, x, 5.55, 6.95, 1.1, WIT); },
});

// ── Folkingestraat 13, 13a, 13b (BAG 0014100010937341; 1750): XO (restaurant). Donkere baksteen met drie hoge boogvensters (witte kozijnen) boven een crème pui:
//    pilasters, groot zwart gekozijnd raam rechts, zwarte deur links, crème kroonlijst. 6,3 m, BAG 8,79. Schuin gezien (Mapillary 4076247595730054, 2952096431728267, 2020);
//    steen, crème en kozijnen geschat (doc). ──
const g13 = gevel('0014100010937341', [-143.7, 361.9], [-146.3, 356.2]);
huis(k, {
  knoop: 'f13-voor', W: g13.breedte, mat: 'baksteen', col: BR, eave: 8.34, winCol: 'dcd6c6', glass: '1d2328',
  puiH: 4.65,
  rows: [{ y0: 5.35, y1: 7.8, cols: [1.05, 3.15, 5.25], w: 1.0, arch: 0.5, rows: 4, paneO: { colour: 'dcd6c6', arched: 0.5 } }],
  cornice: { y: 8.3, col: CR, big: 1.6 },
  roof: { y0: 9.05, y1: 10.5, diep: 8, col: SCHIEFER, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister');
    k.block(c.L - 0.02, 4.05, WALL, c.R + 0.02, 4.65, WALL + 0.1, CR); // fries
    k.ledge(c.L - 0.05, c.R + 0.05, 4.65, prof([[0.1, 0.08], [0.22, 0.16], [0.34, 0.24]]), CR);
    k.block(c.L - 0.02, 0, WALL, c.s(0.4), 4.05, WALL + 0.1, CR);
    k.block(c.s(2.45), 0, WALL, c.s(2.7), 4.05, WALL + 0.1, CR);
    k.block(c.s(6.0), 0, WALL, c.R + 0.02, 4.05, WALL + 0.1, CR);
    k.mat('natuursteen').block(c.L - 0.02, 0, WALL, c.R + 0.02, 0.5, WALL + 0.08, '1b1b1d');
    k.mat('schrijnwerk');
    k.pane(c.s(1.4), 0.5, 4.0, 1.9, { z: WALL - 0.03, colour: '1c2224', glass: '202c32', frame: 0.07, panel: 1.1, panelColour: '1c2224', transom: 3.1 });
    k.pane(c.s(4.35), 0.5, 4.0, 3.5, { z: WALL - 0.03, colour: '1c2224', glass: '2b3a40', frame: 0.08, cols: 3, transom: 3.2 });
    merkBord(k, 'XO', { x: c.s(4.35), y: 4.35, z: WALL + 0.11, w: 0.9, h: 0.4, tekst: 'XO', bord: false, fg: '3f3a32', font: 'playfair', depth: 0.015 });
  },
  extra: (c) => { for (const x of [1.05, 3.15, 5.25]) omlijst(c, x, 5.35, 7.3, 1.0, 'dcd6c6', { lat: 0.1 }); },
});

// ── Folkingestraat 15a-e en 15, 15 (BAG 0014100010948946 en 0014100010927694; 1865, gemeentelijk monument 'vml. arbeidsbeurs', neoclassicisme): één bakstenen gevel van
//    2 × 5,25 m met zes gelijke vensterassen (steek 1,55 m), brede witte kroonlijst en een groot dakkapel-met-fronton boven 15a; beneden links Cook & Co (2014) / My Jewellery (2020, OSM) met
//    deur + bovenlicht op de grens van beide panden, rechts de donkergroene deur van 15a. Frontaal-schuin: Commons 'Folkingestraat 15.jpg' (2014-01, CC BY-SA 3.0, bewolkt avondlicht):
//    asafstanden uit het perspectief-rooster (zes assen op gelijke afstand, kruisverhouding), kleuren gemeten. Kleur: Mapillary 156575836421566 (2018-09-04, schaduwmuur)
//    baksteen vak 400,20,30,200 --schaduw --wit 208,10,22,170 (wit kozijn in dezelfde schaduw) → #69534d; wit (kroonlijst/kozijn) en slaten dak geschat. ──
const g15a = gevel('0014100010948946', [-141.7, 366.7], [-143.7, 361.9]);
const g15 = gevel('0014100010927694', [-139.4, 371.4], [-141.6, 366.6]);
{
  const KOZ = '1d2a24', GLS = '1a2226', ZWF = '151517';
  const venster = { y0: 5.0, y1: 7.45, w: 1.05, rows: 4, paneO: { colour: KOZ, glass: GLS, cols: 2 } };
  // 15 (links, 5,3 m): drie assen, twee etalageramen, de linkerhelft van de winkeldeur
  huis(k, {
    knoop: 'f15-voor', W: g15.breedte, mat: 'baksteen', col: BR, eave: 7.94, winCol: KOZ, glass: GLS,
    rows: [
      { ...venster, cols: [1.7, 3.25, 4.8] },
      { y0: 0.95, y1: 3.45, cols: [0.7], w: 0.75, rows: 5, sill: true, paneO: { colour: KOZ, glass: '3b3f3c', cols: 1 } },
      { y0: 0.95, y1: 3.55, cols: [2.55], w: 1.25, rows: 5, sill: true, paneO: { colour: KOZ, glass: '3b3f3c', cols: 2 } },
      { y0: 0.05, y1: 3.95, cols: [4.85], w: 0.9, sill: false, paneO: { colour: KOZ, glass: '202626', transom: 3.2, cols: 1 } },
    ],
    cornice: { y: 7.9, col: 'cfccc2', big: 2.2 },
    roof: { y0: 8.7, y1: 10.5, diep: 7, col: SCHIEFER, uit: 0.3 },
    extra: (c) => {
      for (const x of [1.7, 3.25, 4.8]) omlijst(c, x, 5.0, 7.45, 1.05, 'dcd9d0', { lat: 0.12 });
      for (const [x, w, y1] of [[0.7, 0.75, 3.45], [2.55, 1.25, 3.55]]) omlijst(c, x, 0.95, y1, w, 'dcd9d0', { lat: 0.1 });
      k.mat('schrijnwerk').block(c.L - 0.02, 3.9, WALL, c.s(5.0), 4.5, WALL + 0.1, ZWF); // winkelfries (donker)
      k.block(c.L + 0.02, 0, WALL, c.R - 0.02, 0.15, WALL + 0.05, '3a3430');
      merkBord(k, 'my', { x: c.s(4.0), y: 4.2, z: WALL + 0.12, w: 0.9, h: 0.4, tekst: 'my', bord: false, fg: 'e8509a', font: 'pacifico', depth: 0.02 });
    },
  });
  // 15a (rechts, 5,2 m): drie assen, etalage, de rechterhelft van de winkeldeur en de groene voordeur 15a met bovenlicht; dakkapel met fronton
  huis(k, {
    knoop: 'f15a-voor', W: g15a.breedte, mat: 'baksteen', col: BR, eave: 7.94, winCol: KOZ, glass: GLS,
    rows: [
      { ...venster, cols: [1.06, 2.61, 4.16] },
      { y0: 0.05, y1: 3.95, cols: [0.65], w: 1.3, sill: false, paneO: { colour: KOZ, glass: '202626', transom: 3.2, cols: 1 } },
      { y0: 0.95, y1: 3.55, cols: [2.6], w: 1.1, rows: 5, sill: true, paneO: { colour: KOZ, glass: '3b3f3c', cols: 2 } },
      { y0: 0.05, y1: 3.1, cols: [4.36], w: 1.0, sill: false, paneO: { colour: '1b2a22', glass: '1e2a26', panel: 1.6, cols: 1 } },
      { y0: 3.2, y1: 3.85, cols: [4.36], w: 1.0, sill: false, rows: 2, paneO: { colour: '1b2a22', glass: '1a2226', cols: 2 } },
    ],
    cornice: { y: 7.9, col: 'cfccc2', big: 2.2 },
    roof: { y0: 8.7, y1: 10.9, diep: 7, col: SCHIEFER, uit: 0.3 },
    extra: (c) => {
      for (const x of [1.06, 2.61, 4.16]) omlijst(c, x, 5.0, 7.45, 1.05, 'dcd9d0', { lat: 0.12 });
      omlijst(c, 2.6, 0.95, 3.55, 1.1, 'dcd9d0', { lat: 0.1 });
      omlijst(c, 4.36, 0.05, 3.85, 1.0, 'dcd9d0', { lat: 0.15 });
      k.mat('schrijnwerk').block(c.s(0.0), 3.9, WALL, c.s(1.3), 4.5, WALL + 0.1, ZWF);
      // dakkapel met fronton (baksteen, drie ramen, witte lijst)
      k.mat('baksteen').block(c.s(0.2), 8.7, -1.5, c.s(3.5), 10.5, WALL + 0.14, BR);
      k.pane(c.s(1.85), 9.0, 10.15, 2.7, { z: WALL + 0.15, colour: KOZ, glass: GLS, cols: 3, rows: 3, frame: 0.06, depth: 0.06 });
      k.mat('pleister').block(c.s(0.1), 10.5, -1.5, c.s(3.6), 10.7, WALL + 0.24, 'dcd9d0');
      k.add([[c.s(0.1), 10.7, WALL + 0.24], [c.s(3.6), 10.7, WALL + 0.24], [c.s(1.85), 11.55, WALL + 0.24]], [[0, 1, 2]], 'dcd9d0');
      k.mat('dak').block(c.s(0.1), 10.7, -1.5, c.s(3.6), 10.75, WALL + 0.1, SCHIEFER);
    },
  });
}

// ── Folkingestraat 12b, 12c (BAG 0014100010930345; 1985): groot bakstenen blok (Heksenketel, byOni, Fris!) van 13,7 m met zwart gebakstenen pui en twee bouwlagen met
//    hoge ramen en oranje balkondeuren onder een licht gebogen dakrand; alleen de zuidwestgevel is gebakken. Schuin gezien (Mapillary 484830702578189, 217530443182447, 2020/2018).
//    Kleur gemeten: Mapillary 484830702578189 (2020, zon) baksteen vak 40,260,80,70 --zon → #5a5052; pui, oranje en kozijnen geschat. Hoogte BAG 9,1 (foto: ± 11 m): 10 m. ──
const g12b = gevel('0014100010930345', [-138.6, 353.8], [-132.7, 366.2]);
huis(k, {
  knoop: 'f12b-voor', W: g12b.breedte, mat: 'baksteen', col: '5a5052', eave: 10.0, winCol: '2a2c2e', glass: '3a4a56',
  puiH: 4.1,
  rows: [
    { y0: 4.9, y1: 7.0, cols: [1.45, 4.15, 6.85, 9.55, 12.25], w: 1.2, rows: 3, paneO: { colour: '2a2c2e', glass: '425260' } },
    { y0: 7.6, y1: 9.6, cols: [1.45, 4.15, 6.85, 9.55, 12.25], w: 1.2, rows: 3, paneO: { colour: '2a2c2e', glass: '425260' } },
  ],
  roof: { y0: 10.0, y1: 11.0, diep: 8, col: '504c4c', uit: 0.15 },
  pui: (c) => {
    k.mat('baksteen').block(c.L - 0.02, 0, WALL, c.R + 0.02, 4.1, WALL + 0.03, '1f1f21'); // zwarte baksteen
    k.mat('schrijnwerk');
    k.pane(c.s(2.4), 0.6, 3.7, 4.0, { z: WALL + 0.02, colour: '15161a', glass: '4a5560', frame: 0.08, cols: 2, transom: 3.2 });
    k.pane(c.s(7.3), 0.1, 3.8, 1.5, { z: WALL + 0.02, colour: '15161a', glass: '4a5560', frame: 0.08, panel: 1.0, panelColour: '15161a', transom: 3.1 });
    k.pane(c.s(10.9), 0.6, 3.7, 3.6, { z: WALL + 0.02, colour: '15161a', glass: '4a5560', frame: 0.08, cols: 2, transom: 3.2 });
    k.mat('pleister').block(c.L - 0.02, 4.1, WALL, c.R + 0.02, 4.3, WALL + 0.08, '3a3638'); // lijst boven de pui
  },
  extra: (c) => {
    // oranje balkondeuren (geschat) op twee assen
    for (const x of [1.45, 9.55]) {
      k.mat('schrijnwerk').block(c.s(x) - 0.55, 4.9, WALL - 0.04, c.s(x) + 0.55, 7.0, WALL + 0.03, 'a8542c');
    }
    merkBord(k, 'HEKSENKETEL', { x: c.s(7.3), y: 4.45, z: WALL + 0.1, w: 2.2, h: 0.3, tekst: 'HEKSENKETEL', bord: false, fg: 'e8e2d0', font: 'archivo', depth: 0.012 });
  },
});

// ── Folkingestraat 14, 14a (BAG 0014100010955982; 1650): witgeschilderd pand met rustica-hoeken, drie lagen (BAG 8,49), crème pui met deur; boekhandel de Wijde Wereld (OSM).
//    5,0 m. Alleen de zuid-/noordrand en een deel van de verdiepingen zijn gezien (Mapillary 3713903508739125, 2020): grotendeels geschat; wit gemeten op nr. 19 (Commons, #bfc0bf). ──
const g14 = gevel('0014100010955982', [-132.7, 366.5], [-130.6, 371]);
huis(k, {
  knoop: 'f14-voor', W: g14.breedte, mat: 'pleister', col: 'bfc0bf', eave: 8.34, winCol: 'dcd9d0', glass: '20262a',
  puiH: 4.1,
  rows: [
    { y0: 4.75, y1: 6.85, cols: [1.4, 3.6], w: 1.05, rows: 4, paneO: { colour: 'dcd9d0' } },
    { y0: 7.2, y1: 8.0, cols: [1.4, 3.6], w: 1.0, rows: 2, paneO: { colour: 'dcd9d0' } },
  ],
  cornice: { y: 8.3, col: 'cfccc2', big: 1.3 },
  roof: { y0: 9.0, y1: 10.2, diep: 7, col: SCHIEFER, uit: 0.25 },
  pui: (c) => {
    k.mat('pleister').block(c.L - 0.02, 3.65, WALL, c.R + 0.02, 4.1, WALL + 0.1, 'b8b2a2');
    k.block(c.L - 0.02, 0, WALL, c.s(0.35), 3.65, WALL + 0.1, 'b8b2a2'); k.block(c.s(c.W - 0.35), 0, WALL, c.R + 0.02, 3.65, WALL + 0.1, 'b8b2a2');
    k.mat('natuursteen').block(c.L - 0.02, 0, WALL, c.R + 0.02, 0.5, WALL + 0.07, '2a2a2c');
    k.mat('schrijnwerk');
    k.pane(c.s(1.2), 0.5, 3.6, 1.2, { z: WALL - 0.03, colour: '1c2224', glass: '202c32', frame: 0.07, panel: 1.1, panelColour: '1c2224', transom: 3.0 });
    k.pane(c.s(3.35), 0.5, 3.6, 2.2, { z: WALL - 0.03, colour: '1c2224', glass: '2b3a40', frame: 0.07, cols: 2, transom: 3.0 });
  },
  extra: (c) => { for (const x of [1.4, 3.6]) omlijst(c, x, 4.75, 6.85, 1.05, 'e6e3da', { lat: 0.12 }); },
});

const delen = [
  { knoop: 'f11-voor', bag: '0014100010934682', gevel: g11 },
  { knoop: 'f13-voor', bag: '0014100010937341', gevel: g13 },
  { knoop: 'f15-voor', bag: '0014100010927694', gevel: g15 },
  { knoop: 'f15a-voor', bag: '0014100010948946', gevel: g15a },
  { knoop: 'f12b-voor', bag: '0014100010930345', gevel: g12b },
  { knoop: 'f14-voor', bag: '0014100010955982', gevel: g14 },
];
save('folkingestraat-2', k, delen, { bron: 'docs/panden/folkingestraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
