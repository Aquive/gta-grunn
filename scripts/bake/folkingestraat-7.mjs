// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 7. Oostwand (even, gevels kijken naar het westen; links = noord): 44, 46, 48. Westwand (oneven, gevels kijken naar het oosten; links = zuid): 45, 47, 49, 51 (Tafelgoud).
// Bakken: node scripts/bake/folkingestraat-7.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/folkingestraat-7.md.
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
const achter = (c, h, col = GLAS) => k.mat('schrijnwerk').block(c.L + 0.02, 0, 0, c.R - 0.02, h, 0.06, col);

// ── Folkingestraat 45 (BAG 0014100010934655, 5,48 m, BAG h 10,32; 1550, verbouwd): onderste laag crème gepleisterd met zwarte stalen pui (grote etalage met regenboog, open deur rechts, nr. 45), erboven donkere baksteen met hoge ramen met donkere kozijnen.
//    Kleur gemeten: Mapillary 224297452406472 (2020-06-xx, zon), baksteen vak 1600,40,45,140 --zon; crème vak 1955,150,40,250 --zon → zie docs/panden/folkingestraat-7.md.
//    Schuin gezien (Mapillary 224297452406472, 311258034001692): twee assen per laag, hoogtes geschat. ──
const g45 = gevel('0014100010934655', [-108.5, 443.4], [-106.5, 448.5]);
huis(k, {
  knoop: 'f45-voor', W: g45.breedte, mat: 'baksteen', col: '554b49', eave: 9.9, winCol: '3a2f2b', glass: GLAS, puiH: 4.3,
  rows: [
    { y0: 4.9, y1: 7.6, cols: [1.1, 3.7], w: 1.15, rows: 5, paneO: { cols: 2 } },
    { y0: 8.0, y1: 9.6, cols: [1.1, 3.7], w: 1.15, rows: 3, paneO: { cols: 2 } },
  ],
  roof: { y0: 10.1, y1: 11.0, diep: 8, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    achter(c, 4.3, GLAS);
    k.mat('pleister').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.4, WALL + 0.04, 'd2ced4'); // plint crème
    k.block(c.L + 0.01, 3.4, 0, c.R - 0.01, 4.5, WALL + 0.05, 'd2ced4'); // crème fries boven de pui
    k.block(c.L + 0.01, 0, 0, c.s(0.35), 4.5, WALL + 0.05, 'd2ced4'); k.block(c.R - 0.85, 0, 0, c.R - 0.01, 4.5, WALL + 0.05, 'd2ced4');
    etalage(k, c, 0.4, 3.1, 0.4, 3.4, { colour: '1f2123', cols: 3, rows: 1, frame: 0.1 });
    etalage(k, c, 3.1, c.W - 0.85, 0.05, 3.4, { colour: '1f2123', cols: 1, rows: 1, frame: 0.1 }); // open deur
    k.mat('natuursteen').block(c.L, 4.5, 0, c.R, 4.62, WALL + 0.08, '3a2f2b'); // donkere waterlijst
  },
});

// ── Folkingestraat 44 (BAG 0014100010944524, 6,65 m, BAG h 10,93; 1915): onderste laag oker geschilderd met glazen pui, erboven lichtblauwgrijs gepleisterd met witte kozijnen.
//    Kleur gemeten: Mapillary 224297452406472 (2020-06-xx, zon), blauw vak 60,150,100,100 --zon → #7c9ab8; oker vak 170,330,40,80 --zon → #785e43 (geen wb: geen wit vlak in hetzelfde licht).
//    Schuin gezien (Mapillary 224297452406472, 305312807758318): assen en hoogtes geschat; winkelnaam op het bord (Small & Tall?) niet leesbaar → geen letters. ──
const g44 = gevel('0014100010944524', [-100.2, 441.6], [-97.8, 447.8]);
const OKER = '785e43';
huis(k, {
  knoop: 'f44-voor', W: g44.breedte, mat: 'pleister', col: '7c9ab8', eave: 10.3, winCol: WIT, glass: GLAS, puiH: 4.4,
  rows: [
    { y0: 5.0, y1: 7.6, cols: [1.4, 3.3, 5.2], w: 1.15, rows: 5, paneO: { cols: 2 } },
    { y0: 8.1, y1: 10.0, cols: [1.4, 3.3, 5.2], w: 1.15, rows: 4, paneO: { cols: 2 } },
  ],
  roof: { y0: 10.5, y1: 11.3, diep: 8, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    achter(c, 4.4);
    k.mat('pleister').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.5, WALL + 0.04, OKER); // plint
    k.block(c.L + 0.01, 3.5, 0, c.R - 0.01, 4.6, WALL + 0.12, OKER); // fries
    k.block(c.L + 0.01, 0, 0, c.s(0.5), 4.6, WALL + 0.1, OKER); k.block(c.s(2.7), 0, 0, c.s(3.1), 4.6, WALL + 0.1, OKER); k.block(c.R - 0.5, 0, 0, c.R - 0.01, 4.6, WALL + 0.1, OKER);
    etalage(k, c, 0.5, 2.7, 0.5, 3.5, { colour: WIT, cols: 2, rows: 1 });
    etalage(k, c, 3.1, c.W - 0.5, 0.05, 3.5, { colour: WIT, cols: 2, rows: 1 });
    cornice(k, c.L, c.R, 10.3, WIT, 0.9);
  },
});

// ── Folkingestraat 47 (BAG 0014100010917775, 6,33 m, BAG h 14,46; 1980): woonblok met donkere baksteen en groene raamkozijnen, gele balkons, onderaan een spiegelende glazen pui (Toscana).
//    Kleur: baksteen vak 1345,230,20,100 --bewolkt (Mapillary 224297452406472) → #5e5357 (geschat: schaduw, geen wit anker); gele balkonhekken geschat (#d6a21e).
//    Schuin gezien (Mapillary 1029746624500000, 224297452406472): vier lagen, glazen onderpui; assen geschat. ──
const g47 = gevel('0014100010917775', [-106, 449.6], [-103.7, 455.5]);
huis(k, {
  knoop: 'f47-voor', W: g47.breedte, mat: 'baksteen', col: '5e5357', eave: 13.9, winCol: '1f4a46', glass: GLAS, puiH: 4.2,
  rows: [
    { y0: 7.4, y1: 9.8, cols: [1.4, 4.9], w: 1.0, rows: 4, sill: false },
    { y0: 10.4, y1: 12.8, cols: [1.4, 4.9], w: 1.0, rows: 4, sill: false },
  ],
  roof: { y0: 14.0, y1: 14.5, diep: 8, col: '4c4f55', uit: 0.1 },
  extra: (c) => {
    achter(c, 4.2, '2a2623');
    etalage(k, c, 0.3, c.W - 0.3, 0.45, 3.7, { colour: '1f2123', cols: 3, rows: 1 });
    // spiegelende glaswand over de tweede en derde laag
    k.mat('glas').add([[c.s(1.2), 4.4, WALL + 0.06], [c.R - 0.15, 4.4, WALL + 0.06], [c.R - 0.15, 7.2, WALL + 0.06], [c.s(1.2), 7.2, WALL + 0.06]], [[0, 1, 2, 3]], '6a6a70');
    k.mat('schrijnwerk').block(c.s(1.2), 4.35, WALL, c.R - 0.15, 4.45, WALL + 0.1, '3a3d40'); k.block(c.s(1.2), 7.15, WALL, c.R - 0.15, 7.25, WALL + 0.1, '3a3d40');
    // gele balkons (hek) op de twee bovenste lagen
    k.mat('ijzer');
    for (const [y, x0, x1] of [[7.4, 0.3, 2.7], [10.4, 3.7, 6.0]]) {
      k.block(c.s(x0), y, WALL, c.s(x1), y + 0.1, WALL + 0.9, 'd6a21e');
      for (let x = x0; x <= x1 + 0.01; x += 0.2) k.block(c.s(x) - 0.015, y + 0.1, WALL + 0.86, c.s(x) + 0.015, y + 1.05, WALL + 0.9, 'd6a21e');
      k.block(c.s(x0), y + 1.0, WALL + 0.86, c.s(x1), y + 1.08, WALL + 0.9, 'd6a21e');
    }
    merkBord(k, 'Toscana', { x: c.s(3.2), y: 3.75, z: WALL + 0.05, w: 2.4, h: 0.4, tekst: 'Toscana', bord: false, fg: 'f0452c', font: 'pacifico', frac: 0.9, depth: 0.02 });
  },
});

// ── Folkingestraat 46 (BAG 0014100010913499, 4,88 m, BAG h 9,62; 1932): rode baksteen met twee erkers boven elkaar (wit kozijn), smal hoog raam, donkere pui met Stella Artois-bord.
//    Kleur gemeten: Mapillary 305312807758318 (2020-07-19, bewolkt), baksteen vak 788,380,30,50 → #644848 (bewolkt-gemiddelde, geschat).
//    Schuin gezien (Mapillary 224297452406472, 305312807758318). ──
const g46 = gevel('0014100010913499', [-97.8, 447.8], [-95.9, 452.3]);
huis(k, {
  knoop: 'f46-voor', W: g46.breedte, mat: 'baksteen', col: '644848', eave: 9.2, winCol: WIT, glass: GLAS, puiH: 4.0,
  rows: [
    { y0: 4.9, y1: 7.4, cols: [0.65], w: 0.7, rows: 5 },
    { y0: 4.9, y1: 7.4, cols: [3.0], w: 2.0, rows: 4, paneO: { cols: 3 } },
    { y0: 8.0, y1: 9.0, cols: [0.65], w: 0.7, rows: 2 },
    { y0: 8.0, y1: 9.0, cols: [3.0], w: 2.0, rows: 2, paneO: { cols: 3 } },
  ],
  roof: { y0: 9.4, y1: 10.2, diep: 8, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    achter(c, 4.0, '23262a');
    erker(k, c, { x0: 1.7, x1: 4.3, y0: 4.9, y1: 7.4, uit: 0.5, hout: WIT, cols: 3, rows: 3, zij: 0.45, console: '4a3a36', dak: '4c4f55', kap: 0.2 });
    etalage(k, c, 0.3, 3.4, 0.5, 3.4, { colour: ZWART, cols: 3, rows: 1 });
    k.mat('schrijnwerk').block(c.s(3.6), 0, WALL - 0.02, c.s(4.6), 3.2, WALL + 0.07, ZWART);
    schijfUithang(k, { x: c.s(0.7), y: 4.2, z: WALL, r: 0.3, uit: 0.12, bg: 'f2ede0', rand: 'c8102e', tekst: 'STELLA', fg: 'c8102e', sterKleur: null, font: 'archivoBlack' });
  },
});

// ── Folkingestraat 49 (BAG 0014100010906554, 5,44 m, BAG h 9,94; 1924): rode baksteen met gele (oker) raamkozijnen, twee lagen met dubbele ramen, begane grond met okerkleurige pui, zalmroze dubbele deur en gele deur (Dubbeltje J).
//    Kleur gemeten: Mapillary 324464032634196 (2020-xx, zon), baksteen vak 1955,90,85,150 --zon --wb 1645,100,10,200 (wit kozijn Tafelgoud in dezelfde zon; zonder wb #604542) → #5c473f.
//    Schuin gezien (Mapillary 1029746624500000, 324464032634196). ──
const g49 = gevel('0014100010906554', [-103.7, 455.5], [-101.8, 460.6]);
const OKR = 'd9a21e';
huis(k, {
  knoop: 'f49-voor', W: g49.breedte, mat: 'baksteen', col: '5c473f', eave: 9.5, winCol: OKR, glass: GLAS, puiH: 3.9,
  rows: [
    { y0: 4.6, y1: 7.2, cols: [1.4, 3.9], w: 1.4, rows: 5, paneO: { cols: 2 } },
    { y0: 7.9, y1: 9.3, cols: [1.4, 3.9], w: 1.4, rows: 3, paneO: { cols: 2 } },
  ],
  roof: { y0: 9.6, y1: 10.4, diep: 8, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    achter(c, 3.9, '2b2a28');
    k.mat('schrijnwerk').block(c.L + 0.2, 0, 0, c.R - 0.2, 0.55, WALL + 0.06, OKR); // plint
    k.block(c.L + 0.2, 3.5, WALL, c.R - 0.2, 3.9, WALL + 0.06, OKR);
    k.block(c.L + 0.2, 0, WALL, c.L + 0.4, 3.9, WALL + 0.06, OKR); k.block(c.R - 0.4, 0, WALL, c.R - 0.2, 3.9, WALL + 0.06, OKR);
    etalage(k, c, 0.4, 1.3, 0.55, 3.5, { colour: OKR, cols: 1, rows: 1 });
    k.mat('schrijnwerk').block(c.s(1.4), 0, WALL - 0.02, c.s(3.5), 3.4, WALL + 0.07, OKR); // dubbele deur: zalmroze
    k.block(c.s(1.55), 0.05, WALL + 0.07, c.s(3.35), 3.3, WALL + 0.1, 'e8856a');
    k.block(c.s(3.7), 0, WALL, c.s(4.6), 3.3, WALL + 0.08, OKR); // gele deur
    merkUithang(k, 'Dubbeltje J', { x: c.s(2.5), y: 4.1, z: WALL, w: 0.9, h: 0.45, d: 0.06, uit: 0.1, tekst: 'Dubbeltje J', bg: 'e9d9b5', fg: 'c8472a', frac: 0.5 });
  },
});

// ── Folkingestraat 48 (BAG 0014100010923291, 4,53 m, BAG h 3,71; 1893): laag pand (één laag) tussen nr. 46 en Klinkhamer (nr. 50): lichte gepleisterde gevel met glazen pui. NIET gezien (geen foto toont het front) → GEHEEL GESCHAT.
const g48 = gevel('0014100010923291', [-95.2, 454.2], [-93.5, 458.4]);
huis(k, {
  knoop: 'f48-voor', W: g48.breedte, mat: 'pleister', col: 'd6d0c2', eave: 3.5, winCol: WIT, glass: GLAS, puiH: 2.9, rows: [],
  roof: { y0: 3.6, y1: 3.8, diep: 6, col: '5a5d62', uit: 0.1 },
  extra: (c) => {
    achter(c, 2.9, '2b2a28');
    etalage(k, c, 0.3, 2.9, 0.45, 2.8, { colour: ZWART, cols: 2, rows: 1 });
    k.mat('schrijnwerk').block(c.s(3.1), 0, WALL - 0.02, c.R - 0.3, 2.8, WALL + 0.07, ZWART);
    cornice(k, c.L, c.R, 3.5, WIT, 0.5);
  },
});

// ── Folkingestraat 51 (BAG 0014100010951638, 3,96 m, BAG h 9,47; 1915): donkerbruine baksteen met witte kozijnen (twee ramen per laag), zwarte stalen etalage met zwart bord 'Tafelgoud' (gouden letters), ronde logo-uithang.
//    Kleur: baksteen GESCHAT (#4f3a36): vak 1722,70,36,150 (Mapillary 324464032634196) pakt hemelreflectie in de ruiten; wit kozijn staat in de zon terwijl de muur donker is.
//    Schuin gezien (Mapillary 324464032634196, 1029746624500000). ──
const g51 = gevel('0014100010951638', [-101.8, 460.6], [-100.4, 464.3]);
huis(k, {
  knoop: 'f51-voor', W: g51.breedte, mat: 'baksteen', col: '4f3a36', eave: 9.0, winCol: WIT, glass: GLAS, puiH: 4.4,
  rows: [
    { y0: 4.9, y1: 7.5, cols: [1.1, 2.85], w: 1.0, rows: 5, paneO: { cols: 2 } },
    { y0: 8.0, y1: 9.0, cols: [1.1, 2.85], w: 1.0, rows: 2, paneO: { cols: 2 } },
  ],
  roof: { y0: 9.3, y1: 10.0, diep: 8, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    achter(c, 4.4, '15171a');
    k.mat('schrijnwerk').block(c.L + 0.01, 3.3, 0, c.R - 0.01, 4.4, WALL + 0.14, '15171a'); // bord
    k.block(c.L + 0.01, 0, 0, c.L + 0.25, 3.3, WALL + 0.1, '15171a'); k.block(c.R - 0.25, 0, 0, c.R - 0.01, 3.3, WALL + 0.1, '15171a');
    etalage(k, c, 0.25, c.W - 0.25, 0.45, 3.3, { colour: '15171a', cols: 2, rows: 3, frame: 0.1 });
    merkBord(k, 'Tafelgoud', { x: c.s(c.W / 2), y: 3.55, z: WALL + 0.14, w: 3.0, h: 0.6, tekst: 'Tafelgoud', bord: false, fg: 'c9a24a', font: 'playfair', frac: 0.8, depth: 0.02 });
    schijfUithang(k, { x: c.R - 0.4, y: 4.9, z: WALL, r: 0.32, uit: 0.12, bg: '1a1a1e', rand: '1a1a1e', tekst: 'Tafelgoud', fg: 'f4f4f0', sterKleur: null, font: 'playfair' });
  },
});

const delen = [
  { knoop: 'f45-voor', bag: '0014100010934655', gevel: g45 },
  { knoop: 'f44-voor', bag: '0014100010944524', gevel: g44 },
  { knoop: 'f47-voor', bag: '0014100010917775', gevel: g47 },
  { knoop: 'f46-voor', bag: '0014100010913499', gevel: g46 },
  { knoop: 'f49-voor', bag: '0014100010906554', gevel: g49 },
  { knoop: 'f48-voor', bag: '0014100010923291', gevel: g48 },
  { knoop: 'f51-voor', bag: '0014100010951638', gevel: g51 },
];
save('folkingestraat-7', k, delen, { bron: 'docs/panden/folkingestraat-7.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
