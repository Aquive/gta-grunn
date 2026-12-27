// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Haddingestraat, plak 2. Westwand (oneven, gevels kijken naar het oosten): 31 (1934), 23 (Evangelisch-Lutherse Kerk), 21a. Oostwand (even, gevels kijken naar het westen): 28, 26.
// BAG 0014100010920578 (Haddingestraat 24, oostwand) is niet gebakken: geen foto.
// Bakken: node scripts/bake/haddingestraat-2.mjs. Bronnen, maten, gemeten kleuren en gezien/geschat: docs/panden/haddingestraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const Z0 = WALL - 0.01;
const kroon = (c, y, h, col, diep = 1, mat = 'pleister') => k.mat(mat).ledge(c.L - 0.1, c.R + 0.1, y,
  steppedProfile([[0.1 * diep, 0.14 * h], [0.22 * diep, 0.14 * h], [0.34 * diep, 0.22 * h], [0.46 * diep, 0.5 * h]], WALL), col, { ends: true });
const kapel = (c, x, y0, y1, w, col, frame, glass, dak, diep = 1.4) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.15, y0, -diep, c.s(x) + w / 2 + 0.15, y1, WALL + 0.1, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.11, colour: frame, glass, cols: 2, rows: 3, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.25, y1, -diep, c.s(x) + w / 2 + 0.25, y1 + 0.16, WALL + 0.3, dak);
};

// ── Haddingestraat 31 (BAG 0014100010944518, 6,2 m, BAG h 10,02; 1934): modernistisch pand: bovenwand van paarsbruine baksteen met één groot stalen raam (witte omlijsting, 5×7 ruitjes) en gegolfde groengrijze dakrand; benedenin gele baksteen, wit luifelbandje, groot etalageraam met zwarte roeden en links de ingang met rolluik.
//    Kleur gemeten: Commons 'Haddingestraat 31 (1).jpg' (Hardscarf, 2014-04-11, CC BY-SA 3.0 nl, bewolkt), bovenmuur vak 350,1570,1050,160 --bewolkt --wb 1406,430,46,1000 (wit raamkader, zelfde licht; raw #a6adb8, koel) → #6d635f (vak 350,1700,1000,190: #5d5755); onder gele baksteen vak 520,2770,500,140 (zelfde wb) → #564734. Bewolkt = geschat.
//    Frontaal gezien (86 px/m in de verkleinde foto). ──
const g31 = gevel('0014100010944518', [-41.3, 409.6], [-38.9, 415.3]);
huis(k, {
  knoop: 'h31-voor', W: g31.breedte, mat: 'baksteen', col: '6d635f', eave: 11.2, winCol: '23282b', glass: '1d2328', puiH: 4.0,
  rows: [{ y0: 5.2, y1: 10.6, cols: [3.03], w: 4.65, rows: 7, sill: false, paneO: { colour: '23282b', glass: '2b3a4a', cols: 5 } }],
  pui: (c) => {
    k.mat('baksteen').slab(rect(c.L + 0.01, 0, c.R - 0.01, 4.0), 0, WALL, '564734', { holes: [rect(c.s(1.65), 1.05, c.s(5.9), 3.95), rect(c.s(0.15), 0.0, c.s(1.5), 3.3)] });
    k.pane(c.s(3.78), 1.05, 3.95, 4.25, { z: WALL - 0.05, colour: '1f2326', glass: '262d31', cols: 4, rows: 2, frame: 0.07, depth: 0.07 });
    k.mat('schrijnwerk').block(c.s(0.4), 0.0, WALL - 0.04, c.s(1.35), 2.45, WALL + 0.03, 'e6e5e0'); // witte deur
    k.block(c.s(0.15), 2.5, WALL - 0.04, c.s(1.5), 3.3, WALL + 0.03, '7d8081'); // rolluik
    k.mat('natuursteen').block(c.s(1.65), 0.95, Z0, c.s(5.9), 1.05, WALL + 0.1, '2a2e30'); // dorpel
  },
  extra: (c) => {
    // groot stalen raam met witte omlijsting
    k.mat('pleister');
    k.block(c.s(0.55), 5.0, Z0, c.s(5.52), 5.2, WALL + 0.08, 'e6e5e0'); k.block(c.s(0.55), 10.6, Z0, c.s(5.52), 10.8, WALL + 0.08, 'e6e5e0');
    k.block(c.s(0.55), 5.0, Z0, c.s(0.7), 10.8, WALL + 0.08, 'e6e5e0'); k.block(c.s(5.37), 5.0, Z0, c.s(5.52), 10.8, WALL + 0.08, 'e6e5e0');
    k.mat('pleister').block(c.L - 0.2, 3.95, Z0, c.R + 0.2, 4.15, WALL + 0.4, 'e6e5e0'); // luifelbandje
    k.mat('dak').block(c.L, 11.2, Z0, c.R, 11.6, WALL + 0.12, '7f8f8a'); // gegolfde dakrand (benaderd als band)
  },
});

// ── Haddingestraat 23 (BAG 0014100010909231, 14,4 m, BAG h 11,66): Evangelisch-Lutherse Kerk (opschrift EVANG. LUTHERSCHE KERK, jaartal 1874): twee vleugels van rode baksteen met hoge ramen (beneden rondboog) en grijze lijsten, midden een grijs portaal tussen twee gele pilasters met rondboogpoort met hek en een rondboograam, bekroning met blauw fronton met zwaan; tandlijst onder de kroonlijst.
//    Kleur gemeten: Commons 'Groningen Haddingestraat 23.jpg' (CWKramer, 2010-09-28, CC BY-SA 3.0 nl, bewolkt, schuin ± 35°), baksteen vak 547,640,115,290 → #9d7968 (andere vakken #9d9089 / #806c63 raken lijsten: niet gebruikt); grijs vak 1045,770,260,570 → #adaaa9; geel vak 960,480,85,1650 → #c9b396. Geen wb (geen neutraal vlak). Bewolkt = geschat.
//    Schuin gezien; symmetrisch verdeeld (vleugels 5,4 m, portaal 3,6 m), hoogtes uit de verhoudingen (cornice ± 9,4 m). ──
const g23 = gevel('0014100010909231', [-54.1, 379.1], [-48.5, 392.4]);
const BR23 = '9d7968', GRIJS = 'adaaa9', GEEL = 'c9b396', KOZ = '6a3a32';
const AX23 = [2.0, 4.4, 10.0, 12.4];
huis(k, {
  knoop: 'h23-voor', W: g23.breedte, mat: 'baksteen', col: BR23, eave: 9.3, winCol: KOZ, glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 4.0, cols: AX23, w: 1.5, arch: 0.6, rows: 5, sill: false, paneO: { colour: KOZ, arched: 0.6, cols: 2 } },
    { y0: 4.9, y1: 8.2, cols: AX23, w: 1.3, arch: 0.25, rows: 6, sill: false, paneO: { colour: KOZ, arched: 0.25, cols: 2 } },
  ],
  roof: { y0: 10.3, y1: 11.0, diep: 6, col: '5f6064', uit: 0.3 },
  extra: (c) => {
    k.mat('pleister');
    k.block(c.L, 0, Z0, c.L + 0.7, 9.3, WALL + 0.1, GRIJS); k.block(c.R - 0.7, 0, Z0, c.R, 9.3, WALL + 0.1, GRIJS); // grijze hoekpilasters
    k.block(c.s(5.3), 0, Z0, c.s(9.1), 9.3, WALL + 0.05, GRIJS); // portaalwand
    k.block(c.s(5.0), 0, Z0, c.s(5.65), 9.3, WALL + 0.28, GEEL); k.block(c.s(8.75), 0, Z0, c.s(9.4), 9.3, WALL + 0.28, GEEL); // gele pilasters
    for (const x of [5.0, 8.75]) for (const y of [2.3, 4.6, 6.9]) k.block(c.s(x) - 0.04, y, Z0, c.s(x) + 0.69, y + 0.18, WALL + 0.34, 'b99f78');
    // rondboogpoort met hek, rondboograam erboven
    k.mat('schrijnwerk').block(c.s(7.2) - 0.95, 0, WALL - 0.02, c.s(7.2) + 0.95, 3.9, WALL + 0.03, '1f2224');
    k.mat('natuursteen').block(c.s(7.2) - 1.15, 3.9, Z0, c.s(7.2) + 1.15, 4.5, WALL + 0.1, GRIJS);
    k.mat('pleister').block(c.s(7.2) - 0.7, 4.7, Z0, c.s(7.2) + 0.7, 8.7, WALL + 0.02, 'a0a09e');
    k.pane(c.s(7.2), 4.9, 8.4, 1.1, { z: WALL + 0.09, colour: 'e9e4d6', glass: '1d2328', cols: 2, rows: 6, frame: 0.06, depth: 0.06, arched: 0.5 });
    // grijze vensterlijsten en tandlijst
    k.mat('natuursteen'); for (const x of AX23) k.block(c.s(x) - 0.95, 4.65, Z0, c.s(x) + 0.95, 4.9, WALL + 0.15, GRIJS);
    k.mat('pleister');
    for (let x = 0.9; x < 5.0; x += 0.5) { k.block(c.s(x), 8.6, Z0, c.s(x) + 0.25, 9.1, WALL + 0.08, BR23); k.block(c.s(x) + 0.25, 8.6, Z0, c.s(x) + 0.5, 9.1, WALL + 0.14, GRIJS); }
    for (let x = 9.5; x < 13.6; x += 0.5) { k.block(c.s(x), 8.6, Z0, c.s(x) + 0.25, 9.1, WALL + 0.08, BR23); k.block(c.s(x) + 0.25, 8.6, Z0, c.s(x) + 0.5, 9.1, WALL + 0.14, GRIJS); }
    k.mat('natuursteen').block(c.L, 0, Z0, c.R, 0.9, WALL + 0.07, '3b3b3d'); // donkere plint
    kroon(c, 9.3, 0.9, GRIJS, 1.1);
    // bekroning: gele omlijsting met blauw fronton (zwaan)
    k.mat('pleister'); k.block(c.s(5.7), 10.0, Z0, c.s(8.7), 11.7, WALL + 0.12, GEEL); k.block(c.s(6.2), 10.2, Z0, c.s(8.2), 11.2, WALL + 0.2, '5b7fa6');
    k.block(c.s(6.5), 10.5, Z0, c.s(7.9), 10.9, WALL + 0.26, 'e9e6dd'); // zwaan (benaderd)
  },
});

// ── Haddingestraat 21a (BAG 0014100010930343, 6,2 m, BAG h 10,33; 1856, in de Commons-titel 'Haddingestraat 21'): witte gepleisterde lijstgevel, twee lagen, drie assen met hoge ramen in grijsgroene omlijsting met stucmaskers, rode deur rechts met bovenlicht, brede kroonlijst, dakkapel met twee ramen op een leien mansarde.
//    Kleur gemeten: Commons 'Groningen Haddingestraat 21.jpg' (CWKramer, 2010-09-28, CC BY-SA 3.0 nl, bewolkt), muur vak 230,770,120,380 → #bfbfc0 (bewolkt = geschat), deur vak 1350,1780,170,300 → #57302e. Dak geschat.
//    Frontaal-schuin gezien (126 px/m): assen en hoogtes uit de foto. ──
const g21 = gevel('0014100010930343', [-57.2, 372], [-54.7, 377.7]);
huis(k, {
  knoop: 'h21a-voor', W: g21.breedte, mat: 'pleister', col: 'bfbfc0', eave: 7.2, winCol: 'dcdcd9', glass: '1d2328',
  rows: [
    { y0: 0.65, y1: 3.5, cols: [1.15, 3.1], w: 1.2, rows: 6, sill: false, paneO: { colour: 'dcdcd9', cols: 2 } },
    { y0: 4.45, y1: 6.55, cols: [1.15, 3.1, 5.05], w: 1.2, rows: 5, sill: false, paneO: { colour: 'dcdcd9', cols: 2 } },
  ],
  roof: { y0: 8.5, y1: 10.2, diep: 4, col: '3f4448', uit: 0.4 },
  extra: (c) => {
    k.mat('pleister');
    for (const x of [1.15, 3.1]) { k.block(c.s(x) - 0.78, 0.65, Z0, c.s(x) - 0.6, 3.85, WALL + 0.06, 'a9aeb0'); k.block(c.s(x) + 0.6, 0.65, Z0, c.s(x) + 0.78, 3.85, WALL + 0.06, 'a9aeb0'); k.block(c.s(x) - 0.78, 3.5, Z0, c.s(x) + 0.78, 3.85, WALL + 0.06, 'a9aeb0'); }
    for (const x of [1.15, 3.1, 5.05]) { k.block(c.s(x) - 0.78, 4.45, Z0, c.s(x) - 0.6, 6.9, WALL + 0.06, 'a9aeb0'); k.block(c.s(x) + 0.6, 4.45, Z0, c.s(x) + 0.78, 6.9, WALL + 0.06, 'a9aeb0'); k.block(c.s(x) - 0.78, 6.55, Z0, c.s(x) + 0.78, 6.9, WALL + 0.06, 'a9aeb0'); }
    // deur rechts met bovenlicht
    k.block(c.s(5.05) - 0.78, 0, Z0, c.s(5.05) - 0.6, 3.5, WALL + 0.06, 'a9aeb0'); k.block(c.s(5.05) + 0.6, 0, Z0, c.s(5.05) + 0.78, 3.5, WALL + 0.06, 'a9aeb0'); k.block(c.s(5.05) - 0.78, 3.2, Z0, c.s(5.05) + 0.78, 3.5, WALL + 0.06, 'a9aeb0');
    k.mat('schrijnwerk').block(c.s(5.05) - 0.6, 0.05, WALL - 0.04, c.s(5.05) + 0.6, 2.4, WALL + 0.03, '57302e');
    k.pane(c.s(5.05), 2.45, 3.2, 1.0, { z: WALL - 0.05, colour: 'dcdcd9', glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen').block(c.L, 0, Z0, c.R, 0.4, WALL + 0.05, '1d1f20'); // zwarte plint
    kroon(c, 7.2, 1.3, 'bfbfc0', 1.4);
    kapel(c, 3.1, 8.5, 10.0, 1.8, 'bfbfc0', 'dcdcd9', '1d2328', '3f4448', 2.5);
  },
});

// ── Haddingestraat 26 (BAG 0014100010909232, 15,0 m, BAG h 14,0; 1925): groot bakstenen schoolachtig gebouw, donkere baksteen met grijze plint, hoge stalen ramen met rondboog (dubbele hoogte), kleinere ramen erboven, lijst, plat dak. GESCHAT: alleen grazend gezien (Mapillary 1913347018829224, 2018-09-04, GoPro, in de schaduw).
//    Kleur: fotogemiddelde van de schaduwmuur vak 208,180,50,250 (zonder wit/grijs anker) → #484549 (bewolkt-modus = geschat; koele GoPro). ──
const g26 = gevel('0014100010909232', [-39.7, 390.8], [-45.2, 376.8]);
huis(k, {
  knoop: 'h26-voor', W: g26.breedte, mat: 'baksteen', col: '484549', eave: 13.0, winCol: 'cfcfcc', glass: '1d2328',
  rows: [
    { y0: 1.6, y1: 6.9, cols: [1.9, 4.7, 7.5, 10.3, 13.1], w: 1.8, arch: 0.7, rows: 9, sill: false, paneO: { colour: 'cfcfcc', arched: 0.7, cols: 2 } },
    { y0: 8.0, y1: 11.4, cols: [1.9, 4.7, 7.5, 10.3, 13.1], w: 1.5, arch: 0.4, rows: 6, sill: false, paneO: { colour: 'cfcfcc', arched: 0.4, cols: 2 } },
  ],
  roof: { y0: 13.5, y1: 14.0, diep: 6, col: '4b4f58', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L, 0, Z0, c.R, 1.3, WALL + 0.08, '3d4248'); // grijze plint
    k.block(c.L, 7.2, Z0, c.R, 7.5, WALL + 0.07, '6a6e72'); k.block(c.L - 0.05, 12.7, Z0, c.R + 0.05, 13.2, WALL + 0.2, '6a6e72');
  },
});

// ── Haddingestraat 28 (BAG 0014100010955983, 18,7 m, BAG h 10,38; 1915): lange donkere bakstenen gevel met kleine rondboogramen op de begane grond, blauwgrijze lijst, twee lagen hoge rondboogramen, leien mansarde met dakkapellen. GESCHAT: alleen grazend gezien (Mapillary 813713912607041 en 1176034682845333, 2018-09-04, GoPro, schaduw).
//    Kleur: fotogemiddelde schaduwmuur vak 640,400,60,60 → #363a40; gekozen #484549 (gelijk aan nr. 26: zelfde type donkere baksteen; beide geschat). ──
const g28 = gevel('0014100010955983', [-38.9, 392.6], [-31.8, 409.9]);
const AX28 = Array.from({ length: 10 }, (_, i) => 1.2 + i * 1.8);
huis(k, {
  knoop: 'h28-voor', W: g28.breedte, mat: 'baksteen', col: '484549', eave: 9.2, winCol: 'cfcfcc', glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 2.5, cols: AX28, w: 0.8, arch: 0.3, rows: 3, sill: false, paneO: { colour: '2a2e33', arched: 0.3 } },
    { y0: 3.7, y1: 6.2, cols: AX28, w: 1.0, arch: 0.35, rows: 5, sill: false, paneO: { colour: 'cfcfcc', arched: 0.35, cols: 2 } },
    { y0: 6.7, y1: 8.6, cols: AX28, w: 1.0, arch: 0.3, rows: 4, sill: false, paneO: { colour: 'cfcfcc', arched: 0.3, cols: 2 } },
  ],
  roof: { y0: 9.6, y1: 11.4, diep: 4, col: '4b4f58', uit: 0.35 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L, 3.05, Z0, c.R, 3.45, WALL + 0.07, '6f7681'); // blauwgrijze lijst
    k.block(c.L, 0, Z0, c.R, 0.6, WALL + 0.06, '2e3236');
    kroon(c, 9.2, 0.7, '6f7681', 1.0, 'natuursteen');
    for (const x of [AX28[1], AX28[4], AX28[7]]) kapel(c, x, 9.8, 11.0, 1.0, '484549', 'cfcfcc', '1d2328', '4b4f58', 1.6);
  },
});

const delen = [
  { knoop: 'h31-voor', bag: '0014100010944518', gevel: g31 },
  { knoop: 'h23-voor', bag: '0014100010909231', gevel: g23 },
  { knoop: 'h21a-voor', bag: '0014100010930343', gevel: g21 },
  { knoop: 'h26-voor', bag: '0014100010909232', gevel: g26 },
  { knoop: 'h28-voor', bag: '0014100010955983', gevel: g28 },
];
save('haddingestraat-2', k, delen, { bron: 'docs/panden/haddingestraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
