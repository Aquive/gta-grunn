// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 6. Oostwand (even, gevels kijken naar het westen; links = noord): 38 (Mechoui), 40, 42 (Midi). Westwand (oneven, gevels kijken naar het oosten; links = zuid): 39, 41 (Goodz), 43 (Lash & Brow).
// Bakken: node scripts/bake/folkingestraat-6.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/folkingestraat-6.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL } from './huisKit.mjs';
import { erker, etalage, band } from './oe45Kit.mjs';
import { loadMerkFonts, merkBord, merkUithang, schijfUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const WIT = 'e8e4da', GLAS = '1d2328', ZWART = '2a2d30';
/** Donkere achterwand in de puiopening, zodat de BAG-schil niet doorschemert. */
const achter = (c, h, col = GLAS) => k.mat('schrijnwerk').block(c.L + 0.02, 0, 0, c.R - 0.02, h, 0.06, col);

// ── Folkingestraat 38 (BAG 0014100010927695, 6,91 m, BAG h 11,99; 1927): donkerbruine baksteen, erker op de eerste verdieping (wit kozijn, bakstenen borstwering), tweede verdieping met hoog raam; pui met breed wit geprofileerd lijstwerk, donker bewerkt fries met gebrandschilderd raam, etalage links, zwarte deur rechts; ronde uithang N. Afrikaans rest. Mechoui.
//    Kleur gemeten: Mapillary 240740387821741 (2018-09-04, zon, 38 in de schaduw), baksteen vak 1640,40,100,130 --schaduw --wit 1338,195,9,120 (wit kozijn 38 eerste verdieping in dezelfde schaduw, anker #7f8688) → #604f48 (bewolkt-gemiddelde #2f2625: veel te donker, niet gebruikt).
//    Schuin gezien (±30°): assen en hoogtes uit Mapillary 240740387821741, 1929050373914343 en 1346721605786540; de derde laag geschat. ──
const g38 = gevel('0014100010927695', [-104.1, 432], [-106.7, 425.6]);
huis(k, {
  knoop: 'f38-voor', W: g38.breedte, mat: 'baksteen', col: '604f48', eave: 10.8, winCol: WIT, glass: GLAS, puiH: 4.3,
  rows: [
    { y0: 5.0, y1: 7.1, cols: [0.8], w: 0.8, rows: 4 },
    { y0: 5.0, y1: 7.1, cols: [3.3], w: 2.2, rows: 4, paneO: { cols: 3 } },
    { y0: 7.9, y1: 10.2, cols: [0.9, 3.4], w: 1.1, rows: 5, paneO: { cols: 2 } },
  ],
  roof: { y0: 11.0, y1: 12.2, diep: 9, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    erker(k, c, { x0: 2.0, x1: 4.6, y0: 5.0, y1: 7.1, uit: 0.55, hout: WIT, cols: 3, rows: 3, zij: 0.45, console: '3a2f2a', dak: '4c4f55', kap: 0.25 });
    achter(c, 4.3);
    // pui: wit lijstwerk, donker fries, etalage links, deur rechts, bakstenen pijler rechts
    k.mat('natuursteen').block(c.s(0.15), 4.1, 0, c.s(5.75), 4.35, WALL + 0.14, WIT);
    k.block(c.s(0.15), 3.2, 0, c.s(5.75), 3.4, WALL + 0.06, WIT);
    k.mat('schrijnwerk').block(c.s(0.25), 3.4, WALL - 0.02, c.s(5.65), 4.1, WALL + 0.05, '2b2522'); // bewerkt fries
    k.block(c.s(4.55), 3.45, WALL, c.s(5.6), 4.05, WALL + 0.07, '5a3a8a'); // gebrandschilderd raam
    etalage(k, c, 0.3, 3.7, 0.55, 3.15, { colour: ZWART, cols: 3, rows: 1 });
    k.mat('schrijnwerk').block(c.s(0.2), 0, WALL - 0.02, c.s(3.8), 0.55, WALL + 0.06, '1f2123');
    k.block(c.s(3.85), 0, WALL - 0.02, c.s(5.75), 3.2, WALL + 0.06, WIT); // witte omlijsting deur
    k.block(c.s(4.1), 0, WALL + 0.06, c.s(5.5), 3.0, WALL + 0.1, '15171a'); // zwarte deur
    k.mat('baksteen').block(c.s(5.75), 0, 0, c.R - 0.01, 4.3, WALL + 0.04, '604f48'); // pijler
    merkBord(k, 'Mechoui', { x: c.s(1.9), y: 3.45, z: WALL + 0.05, w: 2.6, h: 0.5, tekst: 'Mechoui', bord: false, fg: 'd9b36c', font: 'pacifico', frac: 0.8, depth: 0.02 });
    // ronde uithang N. Afrikaans rest. Mechoui (crème, zwarte letters; foto 2018)
    schijfUithang(k, { x: c.s(6.3), y: 5.3, z: WALL, r: 0.42, uit: 0.15, bg: 'efe3b0', rand: 'efe3b0', tekst: 'Mechoui', fg: '2a1f16', sterKleur: null, font: 'pacifico' });
  },
});

// ── Folkingestraat 39 (BAG 0014100010941737, 4,65 m, BAG h 12,53; 1996): moderne donkerrode baksteen, vier lagen met hoge witte kozijnen (erkers op de hogere lagen), donkere glazen pui.
//    Kleur gemeten: Mapillary 311258034001692 (2020-06-27, zon), baksteen vak 1950,700,80,200 --zon (wb op wit kozijn in de zon wisselde van tint → geen wb; met wb 1650,740,60,10 gelijk) → #62514d.
//    Schuin en grazend gezien (Mapillary 1346721605786540, 311258034001692): assen en laaghoogtes geschat. ──
const g39 = gevel('0014100010941737', [-113, 431.3], [-111.5, 435.7]);
huis(k, {
  knoop: 'f39-voor', W: g39.breedte, mat: 'baksteen', col: '62514d', eave: 12.3, winCol: WIT, glass: GLAS, puiH: 4.0,
  rows: [
    { y0: 4.5, y1: 7.0, cols: [1.2, 3.4], w: 1.2, rows: 5, paneO: { cols: 2 } },
    { y0: 7.5, y1: 10.0, cols: [1.2, 3.4], w: 1.2, rows: 5, paneO: { cols: 2 } },
    { y0: 10.4, y1: 12.0, cols: [1.2, 3.4], w: 1.2, rows: 3, paneO: { cols: 2 } },
  ],
  extra: (c) => {
    achter(c, 4.0);
    etalage(k, c, 0.2, c.W - 0.2, 0.5, 3.6, { colour: ZWART, cols: 3, rows: 1 });
    band(k, c, 3.6, 4.0, '3a3d40', 0.1); band(k, c, 0, 0.5, '3a3d40', 0.08);
    k.mat('pleister').block(c.L, 12.3, 0, c.R, 12.6, WALL + 0.12, WIT); // dakrand
  },
});

// ── Folkingestraat 40 (BAG 0014100010930349, 5,03 m, BAG h 10,99; 1927): wit geschilderd pand met witte pilasters, open etalage (kleding), brede donkere raam op de eerste laag, witte kroonlijst; bakstenen bovenlagen.
//    Kleur: wit pleister: GESCHAT (#e6e2d6): de foto's meten blauwgrijs (schaduw; vak 1960,60,70,150 --zon: #686e7f, geen wit anker in dezelfde schaduw). Baksteen boven de lijst: geschat als nr. 42 (#765c54).
//    Alleen schuin gezien (Mapillary 1346721605786540, 1929050373914343). ──
const g40 = gevel('0014100010930349', [-102.3, 436.7], [-104.1, 432]);
huis(k, {
  knoop: 'f40-voor', W: g40.breedte, mat: 'pleister', col: 'e6e2d6', eave: 6.6, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: [{ y0: 4.4, y1: 6.2, cols: [2.5], w: 3.4, rows: 3, paneO: { cols: 4, colour: WIT } }],
  extra: (c) => {
    achter(c, 3.9, '2a2623');
    for (const x of [0.12, c.W - 0.12]) k.mat('natuursteen').block(c.s(x) - 0.12, 0, 0, c.s(x) + 0.12, 4.1, WALL + 0.1, WIT); // pilasters
    band(k, c, 3.9, 4.2, WIT, 0.12);
    etalage(k, c, 0.4, c.W - 0.4, 0.45, 3.5, { colour: WIT, cols: 2, rows: 1, glass: '2a2623' });
    cornice(k, c.L, c.R, 6.6, WIT, 1.2);
    k.mat('baksteen').slab([[c.L, 6.6], [c.R, 6.6], [c.R, 10.5], [c.L, 10.5]], 0, WALL, '765c54', { holes: [[[c.s(0.9) - 0.5, 7.5], [c.s(0.9) + 0.5, 7.5], [c.s(0.9) + 0.5, 9.6], [c.s(0.9) - 0.5, 9.6]], [[c.s(3.8) - 0.5, 7.5], [c.s(3.8) + 0.5, 7.5], [c.s(3.8) + 0.5, 9.6], [c.s(3.8) - 0.5, 9.6]]] });
    for (const x of [0.9, 3.8]) k.pane(c.s(x), 7.5, 9.6, 1.0, { z: WALL - 0.06, colour: WIT, glass: GLAS, cols: 2, rows: 4, frame: 0.07, depth: 0.07 });
    roofBack(k, c.L + 0.05, c.R - 0.05, 10.5, 11.3, 9, '4c4f55', { uit: 0.2 });
    cornice(k, c.L, c.R, 10.5, WIT, 0.9);
  },
});

// ── Folkingestraat 41 (BAG 0014100010920536, 4,53 m, BAG h 7,61; 1910): rode baksteen met lichte voegbanden, twee hoge witte ramen op de eerste laag; brede donkergrijze pui-omlijsting met bord 'goodz for fashion', witte deur rechts.
//    Kleur gemeten: Mapillary 311258034001692 (2020-06-27, zon), baksteen vak 1562,100,30,200 --zon (zonder wb) → #84767c (grauw: deels schaduw van de beugel; geschat in de zin dat de vlek smal is).
//    Frontaal-schuin gezien op 6 m (grid 311258034001692, 240740387821741, 1346721605786540): twee ramen, rest geschat. ──
const g41 = gevel('0014100010920536', [-111.5, 435.7], [-109.8, 439.9]);
huis(k, {
  knoop: 'f41-voor', W: g41.breedte, mat: 'baksteen', col: '84767c', eave: 7.2, winCol: WIT, glass: GLAS, puiH: 4.1,
  rows: [{ y0: 4.7, y1: 6.9, cols: [1.2, 3.35], w: 1.2, rows: 5, paneO: { cols: 2 } }],
  roof: { y0: 7.4, y1: 8.4, diep: 8, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    achter(c, 4.1);
    cornice(k, c.L, c.R, 7.2, 'd8d2c4', 0.8);
    const GR = '3a3b3e';
    k.mat('schrijnwerk').block(c.R - 0.65, 0, 0, c.R - 0.01, 4.1, WALL + 0.1, GR); // pijler rechts
    k.block(c.L + 0.01, 0, 0, c.L + 0.35, 4.1, WALL + 0.08, GR);
    k.block(c.L + 0.01, 3.2, WALL, c.R - 0.01, 4.1, WALL + 0.1, GR); // bordband
    etalage(k, c, 0.4, 3.2, 0.5, 3.1, { colour: GR, cols: 3, rows: 1 });
    k.mat('schrijnwerk').block(c.s(0.4), 0, WALL - 0.02, c.s(3.2), 0.5, WALL + 0.08, GR);
    k.block(c.s(3.35), 0, WALL, c.s(3.85), 3.1, WALL + 0.07, WIT); // deur
    merkBord(k, 'Goodz', { x: c.s(1.8), y: 3.35, z: WALL + 0.1, w: 3.0, h: 0.62, tekst: 'goodz for fashion', bord: false, fg: 'f4f4f0', font: 'pacifico', frac: 0.8, depth: 0.02 });
  },
});

// ── Folkingestraat 42 (BAG 0014100010937342, 5,33 m, BAG h 9,73; 1932): rode baksteen met erker op de eerste laag (wit kozijn, donkere bakstenen borstwering), tweede laag met hoog raam; brede donkere pui met zwart zonnescherm (Midi brasserie); uithangbord MIDI.
//    Kleur gemeten: Mapillary 305312807758318 (2020-07-19, bewolkt), baksteen vak 100,60,130,170 → #765c54 (bewolkt-gemiddelde, geschat).
//    Schuin gezien (Mapillary 305312807758318, 224297452406472): erker en pui uit de foto, tweede laag geschat. ──
const g42 = gevel('0014100010937342', [-102.3, 436.7], [-100.2, 441.6]);
huis(k, {
  knoop: 'f42-voor', W: g42.breedte, mat: 'baksteen', col: '765c54', eave: 9.2, winCol: WIT, glass: GLAS, puiH: 4.2,
  rows: [
    { y0: 4.9, y1: 7.2, cols: [2.0], w: 3.0, rows: 4, paneO: { cols: 3 } },
    { y0: 7.9, y1: 9.0, cols: [1.2, 3.9], w: 1.0, rows: 3, paneO: { cols: 2 } },
  ],
  roof: { y0: 9.4, y1: 10.2, diep: 8, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    erker(k, c, { x0: 0.5, x1: 3.6, y0: 4.9, y1: 7.2, uit: 0.55, hout: WIT, cols: 3, rows: 3, zij: 0.5, console: '4a3a36', dak: '4c4f55', kap: 0.25 });
    achter(c, 4.2);
    etalage(k, c, 0.35, c.W - 0.35, 0.5, 3.4, { colour: ZWART, cols: 4, rows: 1 });
    k.mat('schrijnwerk').block(c.s(0.2), 0, WALL - 0.02, c.R - 0.2, 0.5, WALL + 0.06, '1f2123');
    // zwart zonnescherm schuin boven de pui
    k.mat('schrijnwerk').add([[c.s(0.2), 3.5, WALL + 0.02], [c.R - 0.2, 3.5, WALL + 0.02], [c.R - 0.2, 3.0, WALL + 1.3], [c.s(0.2), 3.0, WALL + 1.3]], [[0, 1, 2, 3], [3, 2, 1, 0]], '24262a');
    k.block(c.s(0.2), 3.5, WALL, c.R - 0.2, 4.2, WALL + 0.06, '24262a');
    merkUithang(k, 'Midi', { x: c.R - 0.3, y: 4.6, z: WALL, w: 0.55, h: 1.3, d: 0.05, uit: 0.1, tekst: 'MIDI', bg: '1c1c20', fg: 'f4f4f0', frac: 0.35 });
  },
});

// ── Folkingestraat 43 (BAG 0014100010934646, 3,73 m, BAG h 8,79; 1957): smalle wit/crème gevel, grote witte raampartij met crème tegelwand op de eerste laag, tweede laag raam, pui Lash & Brow Bar met ronde uithang.
//    Kleur: crème tegels: GESCHAT (#e8e6e0): vak 1490,200,45,110 --zon klemt aan wit (#ffffff, overbelicht); geen ander vak.
//    Schuin gezien (Mapillary 311258034001692, 1346721605786540). ──
const g43 = gevel('0014100010934646', [-109.8, 439.9], [-108.5, 443.4]);
huis(k, {
  knoop: 'f43-voor', W: g43.breedte, mat: 'pleister', col: 'e8e6e0', eave: 8.4, winCol: WIT, glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.5, y1: 7.0, cols: [1.85], w: 2.9, rows: 5, paneO: { cols: 3 } },
    { y0: 7.6, y1: 8.1, cols: [1.85], w: 1.4, rows: 1, sill: false },
  ],
  roof: { y0: 8.6, y1: 9.4, diep: 8, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    achter(c, 3.9, '3b3d40');
    etalage(k, c, 0.25, 1.9, 0.4, 3.4, { colour: WIT, cols: 2, rows: 1 });
    k.mat('schrijnwerk').block(c.s(2.1), 0, WALL - 0.02, c.s(3.4), 3.4, WALL + 0.07, WIT); // glazen deur
    k.pane(c.s(2.75), 0.05, 3.3, 1.0, { z: WALL, colour: WIT, glass: GLAS, cols: 1, rows: 1, frame: 0.07, depth: 0.06 });
    band(k, c, 3.4, 3.9, WIT, 0.08);
    cornice(k, c.L, c.R, 8.4, WIT, 0.8);
    schijfUithang(k, { x: c.s(3.5), y: 3.6, z: WALL, r: 0.38, uit: 0.12, bg: 'f4f4f0', rand: 'f4f4f0', tekst: 'LASH & BROW', fg: '1a1a1a', sterKleur: null, font: 'archivo' });
  },
});

const delen = [
  { knoop: 'f38-voor', bag: '0014100010927695', gevel: g38 },
  { knoop: 'f39-voor', bag: '0014100010941737', gevel: g39 },
  { knoop: 'f40-voor', bag: '0014100010930349', gevel: g40 },
  { knoop: 'f41-voor', bag: '0014100010920536', gevel: g41 },
  { knoop: 'f42-voor', bag: '0014100010937342', gevel: g42 },
  { knoop: 'f43-voor', bag: '0014100010934646', gevel: g43 },
];
save('folkingestraat-6', k, delen, { bron: 'docs/panden/folkingestraat-6.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
