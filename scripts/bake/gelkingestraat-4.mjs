// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gelkingestraat, plak 4. Oostwand (even; gevels kijken naar het westen): 40, 48, 52, 54. Westwand (oneven; gevels kijken naar het oosten): 33, 41.
// Bakken: node scripts/bake/gelkingestraat-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gelkingestraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;
/** Donkere achterwand in een puigat (anders zie je de BAG-schil). */
const achter = (c, h, col = '1c1a18') => k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, h, WALL - 0.1, col);
/** Stoeptrap voor een deur: n treden van `rise` hoog en `tread` diep. */
const trap = (c, s0, s1, n, rise = 0.2, tread = 0.3, col = '7b8084') => {
  k.mat('natuursteen');
  for (let i = 0; i < n; i++) k.block(c.s(s0), 0, WALL, c.s(s1), rise * (n - i), WALL + tread * (i + 1), col);
};

// ── Gelkingestraat 40 (BAG 0014100010955997, 5,9 m, BAG h 12,77; horeca, hier 40/42): modern bakstenen blok (drie lagen) met donkere kozijnen, op de begane grond een donkergroene deur (RGB BAR), twee etalages met bonte affiches (Silent Disco), grijs luifeltje.
//    Kleur gemeten: Mapillary 1843780199132194 (2020-07, lage avondzon op de westgevel), vak 314,150,80,115 --zon → zie docs/panden/gelkingestraat-4.md.
//    Schuin gezien (±54°, 14 m); aantal assen, hoogtes en het balkon geschat. ──
const g40 = gevel('0014100010955997', [150.4, 255.8], [153.1, 261.1]);
const BR40 = '795951', KOZ40 = '3c3430';
huis(k, {
  knoop: 'gk40-voor', W: g40.breedte, mat: 'baksteen', col: BR40, eave: 12.5, winCol: KOZ40, glass: '1d2a30', puiH: 3.4,
  rows: [4.3, 7.4, 10.4].map((y0) => ({ y0, y1: y0 + 1.9, cols: [1.45, 4.35], w: 1.35, rows: 3, paneO: { colour: KOZ40, cols: 2 } })),
  pui: (c) => {
    achter(c, 3.4, '2a2220');
    k.mat('schrijnwerk').block(c.s(0.35), 0, WALL - 0.05, c.s(1.35), 2.6, WALL + 0.06, '1f3d33'); // deur
    merkBord(k, 'RGB BAR', { x: c.s(0.85), y: 1.7, z: WALL + 0.06, w: 0.7, h: 0.4, tekst: 'RGB BAR', bord: false, fg: '3ec97a', font: 'archivoBlack', frac: 0.9 });
    k.pane(c.s(3.55), 0.35, 3.0, 3.0, { z: WALL - 0.04, colour: '2a2220', glass: '33403f', cols: 2, rows: 1, frame: 0.1, depth: 0.1 });
    // bonte affiches achter het glas
    const kl = ['e8743b', '3b83c9', '4fb26a', 'f2c744', 'd8456b'];
    for (let i = 0; i < 5; i++) k.mat('neon').block(c.s(2.2 + i * 0.5), 0.9 + (i % 2) * 0.7, WALL - 0.02, c.s(2.6 + i * 0.5), 2.3 + (i % 3) * 0.2, WALL - 0.01, kl[i]);
    k.mat('dak').add([[c.L, 3.4, 0.05], [c.L, 3.0, 0.7], [c.R, 3.0, 0.7], [c.R, 3.4, 0.05]], [[0, 1, 2, 3]], '8a8d90'); // luifel
  },
  extra: (c) => {
    k.mat('ijzer'); k.block(c.s(3.7), 6.3, WALL, c.s(5.0), 7.3, WALL + 0.05, '2a2a2c'); // balkonhek
    k.mat('natuursteen').block(c.L - 0.02, 12.5, 0, c.R + 0.02, 12.8, WALL + 0.15, '8f8b84'); // dakrand
  },
});

// ── Gelkingestraat 33 (BAG 0014100010930332, 6,8 m, BAG h 11,44; rijksmonument 18458, 1500; drie traveeën): crème gepleisterd herenhuis, rustica-voegen, hoog souterrain met hek, deur links met gouden waaier, boven twee lagen groene ramen, kroonlijst en mansardedak.
//    Kleur gemeten: Commons 'Groningen Gelkingestraat 33.JPG' (2010-10, CC BY-SA 3.0 nl, bewolkt, frontaal), vak 510,450,66,250 → zie docs/panden/gelkingestraat-4.md (bewolkt = geschat).
//    Frontaal gezien (153 px/m); assen en hoogtes uit de foto, het dak geschat. ──
const g33 = gevel('0014100010930332', [150.7, 286.4], [153.7, 292.5]);
const C33 = 'cfcabe', GROEN33 = '2f4a3f';
huis(k, {
  knoop: 'gk33-voor', W: g33.breedte, mat: 'pleister', col: C33, eave: 8.9, winCol: GROEN33, sillCol: '7f878b', glass: '1d2a30',
  rows: [
    { y0: 0.15, y1: 1.2, cols: [3.3, 5.35], w: 1.25, rows: 2, sill: false, paneO: { colour: '3a3f42', cols: 2 } }, // souterrainramen
    { y0: 1.75, y1: 4.65, cols: [3.3, 5.35], w: 1.25, rows: 7, paneO: { colour: GROEN33, cols: 2 } },
    { y0: 5.3, y1: 7.55, cols: [1.45, 3.35, 5.25], w: 1.15, rows: 6, paneO: { colour: GROEN33, cols: 2 } },
    { y0: 7.85, y1: 8.3, cols: [1.45, 3.35, 5.25], w: 1.1, rows: 1, sill: false, paneO: { colour: GROEN33, cols: 2 } },
  ],
  cornice: { y: 8.5, col: 'ece4cf', big: 1.5 },
  roof: { y0: 9.0, y1: 11.4, diep: 8, col: 'b5552f', uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(0.72), 1.0, WALL - 0.02, c.s(1.86), 3.4, WALL + 0.06, GROEN33); // deur
    k.pane(c.s(1.29), 3.45, 4.6, 1.14, { z: WALL + 0.02, colour: 'e9dfc7', glass: '7a5a2a', cols: 1, rows: 1, frame: 0.07, depth: 0.06 }); // waaierlicht
    k.mat('natuursteen').block(c.s(0.62), 0.95, 0, c.s(1.96), 1.0, WALL + 0.08, '8d9396'); // dorpel
    trap(c, 0.55, 2.05, 4, 0.25, 0.3);
    k.mat('ijzer'); for (let i = 0; i < 12; i++) k.block(c.s(2.45 + i * 0.35), 0, WALL + 0.45, c.s(2.47 + i * 0.35), 1.0, WALL + 0.47, '1c1c1e'); // souterrainhek
    k.block(c.s(2.4), 0.98, WALL + 0.44, c.R - 0.1, 1.02, WALL + 0.48, '1c1c1e');
  },
});

// ── Gelkingestraat 41 (BAG 0014100010925008, 5,9 m, BAG h 9,34; 1600, rijksmonument?): crème stucgevel met tandlijst, drie assen (onder grote, boven kleine ramen met marineblauwe kozijnen), marineblauwe pui met bord HAASTJE REPJE.
//    Kleur gemeten: Commons 'Gelkingestraat 41.jpg' (2014-03-02, CC BY-SA 3.0 nl, bewolkt, frontaal), vak 920,960,130,360 → zie docs/panden/gelkingestraat-4.md (geschat).
//    Frontaal gezien (110 px/m). Het opschrift is de echte naam (foto 2014). ──
const g41 = gevel('0014100010925008', [163, 313.8], [165, 319.4]);
const C41 = 'abb0b4', NAVY = '1b2236';
huis(k, {
  knoop: 'gk41-voor', W: g41.breedte, mat: 'pleister', col: C41, eave: 8.6, winCol: NAVY, sillCol: '7d8486', glass: '1d2328', puiH: 3.9,
  rows: [
    { y0: 4.8, y1: 6.9, cols: [1.0, 2.95, 4.8], w: 1.1, rows: 4, paneO: { colour: NAVY, cols: 2 } },
    { y0: 7.35, y1: 8.05, cols: [1.0, 2.95, 4.8], w: 1.05, rows: 1, sill: false, paneO: { colour: NAVY, cols: 2 } },
  ],
  cornice: { y: 8.5, col: 'efebe0', big: 1.1 },
  roof: { y0: 8.7, y1: 9.34, diep: 8, col: '45484d', uit: 0.25 },
  pui: (c) => {
    achter(c, 3.9, '2a2a2e');
    k.mat('schrijnwerk').block(c.s(0.3), 0.1, WALL - 0.05, c.s(1.3), 3.0, WALL + 0.06, NAVY); // deur
    k.pane(c.s(0.8), 0.15, 2.9, 0.85, { z: WALL + 0.07, colour: NAVY, glass: 'cfd6d6', cols: 1, rows: 1, frame: 0.06, depth: 0.05 });
    k.pane(c.s(3.55), 0.25, 3.1, 3.9, { z: WALL - 0.04, colour: NAVY, glass: '2b2a28', cols: 3, rows: 1, frame: 0.09, depth: 0.1, top: { cols: 3, rows: 1 } });
    merkBord(k, 'Haastje Repje', { x: c.s(2.95), y: 3.15, z: WALL + 0.02, w: 5.2, h: 0.75, tekst: 'HAASTJE REPJE', bord: true, bg: NAVY, fg: 'cfc3a8', font: 'archivo', frac: 0.6, bordDiepte: 0.05, pad: 0.35 });
  },
  extra: (c) => {
    k.mat('pleister'); for (let x = 0.1; x < c.W - 0.2; x += 0.34) k.block(c.s(x), 8.3, 0, c.s(x + 0.16), 8.5, WALL + 0.16, 'efebe0'); // tandlijst
  },
});

// ── Gelkingestraat 48 (BAG 0014100010927708, 9,6 m, BAG h 10,91; 1344, monument; hier 48/50): olijfgroen gepleisterd herenhuis met crème kroonlijst, portaal links met dubbele deur en bovenlicht (nr. 48), twee lagen hoge ramen, souterrain, rood pannendak met dakramen.
//    Kleur gemeten: Commons 'Gelkingestraat 48.jpg' (2014-03-02, CC BY-SA 3.0 nl, bewolkt, frontaal), vak 830,864,110,400 → zie docs/panden/gelkingestraat-4.md (geschat).
//    Frontaal gezien (76 px/m horizontaal, 95 px/m verticaal); hoogtes uit de foto. ──
const g48 = gevel('0014100010927708', [164.5, 285.3], [167.7, 294.4]);
const C48 = '82816a', DK48 = '1f2c2c', CR48 = 'ece3d2';
huis(k, {
  knoop: 'gk48-voor', W: g48.breedte, mat: 'pleister', col: C48, eave: 8.7, winCol: DK48, sillCol: '6a7478', glass: '1d2a30',
  rows: [
    { y0: 0.15, y1: 1.3, cols: [4.3, 6.1, 8.1], w: 1.15, rows: 3, sill: false, paneO: { colour: DK48, cols: 2 } }, // souterrain
    { y0: 1.7, y1: 4.6, cols: [5.25, 7.5], w: 1.25, rows: 7, paneO: { colour: DK48, cols: 2 } },
    { y0: 5.7, y1: 8.0, cols: [2.45, 5.2, 7.4], w: 1.2, rows: 6, paneO: { colour: DK48, cols: 2 } },
  ],
  cornice: { y: 8.5, col: CR48, big: 2.0 },
  roof: { y0: 8.9, y1: 10.9, diep: 9, col: 'b45a32', uit: 0.3 },
  extra: (c) => {
    // portaal links: crème omlijsting, dubbele groene deur met bovenlicht
    k.mat('natuursteen'); k.block(c.s(0.7), 1.1, 0, c.s(2.9), 5.1, WALL + 0.1, CR48);
    k.mat('schrijnwerk'); k.block(c.s(1.0), 1.15, WALL + 0.1, c.s(2.6), 3.7, WALL + 0.14, '1f3a30');
    k.block(c.s(1.8) - 0.03, 1.15, WALL + 0.14, c.s(1.8) + 0.03, 3.7, WALL + 0.16, CR48);
    k.pane(c.s(1.8), 3.8, 4.95, 1.55, { z: WALL + 0.11, colour: CR48, glass: '9fb0b4', cols: 2, rows: 1, frame: 0.06, depth: 0.05 });
    k.mat('natuursteen').block(c.s(0.62), 5.1, 0, c.s(2.98), 5.25, WALL + 0.2, '7f878b'); // lood boven het portaal
    trap(c, 0.5, 3.0, 4, 0.25, 0.3);
    k.mat('ijzer'); for (let i = 0; i < 14; i++) k.block(c.s(3.4 + i * 0.4), 0, WALL + 0.45, c.s(3.42 + i * 0.4), 1.0, WALL + 0.47, '1c1c1e');
    k.block(c.s(3.35), 0.98, WALL + 0.44, c.R - 0.1, 1.02, WALL + 0.48, '1c1c1e');
  },
});

// ── Gelkingestraat 52 (BAG 0014100010916222, 7,6 m, BAG h 13,25; 1545, monument; hier 52/52a-g): witte stucgevel met brede kroonlijst en drie lagen, op de begane grond grote boogramen.
//    Kleur gemeten: Mapillary 304964594443136 (2020-06, bewolkt), vak 7,314,54,150 (--wb op asfalt 690,1300,260,60) → zie docs/panden/gelkingestraat-4.md (geschat).
//    Alleen schuin en aan de rand gezien (±55°, 16 m): assen, bogen, ramen en hoogtes geschat. ──
const g52 = gevel('0014100010916222', [168.9, 299.1], [171.3, 306.3]);
const C52 = 'cdd0ce';
huis(k, {
  knoop: 'gk52-voor', W: g52.breedte, mat: 'pleister', col: C52, eave: 12.0, winCol: 'f4f2ec', sillCol: 'b8b6ae', glass: '1f282c', puiH: 4.3,
  rows: [
    { y0: 4.8, y1: 7.5, cols: [1.3, 3.8, 6.3], w: 1.2, rows: 4, paneO: { colour: 'f4f2ec', cols: 2 } },
    { y0: 8.2, y1: 10.9, cols: [1.3, 3.8, 6.3], w: 1.2, rows: 4, paneO: { colour: 'f4f2ec', cols: 2 } },
  ],
  cornice: { y: 11.9, col: 'f1efe8', big: 1.7 },
  roof: { y0: 12.2, y1: 13.25, diep: 9, col: '4a4b50', uit: 0.3 },
  pui: (c) => {
    achter(c, 4.3, '2a2c2e');
    for (const x of [1.3, 3.8, 6.3]) k.pane(c.s(x), 0.35, 4.05, 1.9, { z: WALL - 0.02, colour: 'f4f2ec', glass: '3a4548', arched: 0.95, cols: 2, rows: 3, frame: 0.08, depth: 0.1 });
  },
});

// ── Gelkingestraat 54 (BAG 0014100010919523, 4,7 m, BAG h 13,26; 1900; hotel-pension): donkerrode baksteen met zandstenen banden en getoogde ramen, witte balustrade-balkons op de eerste verdieping, mansardedak met dakkapel, donkere pui.
//    Kleur gemeten: Commons 'Gelkingestraat 54 (Groningen) (91).jpg' (2016-09-07, CC BY-SA 2.0, zon, frontaal), vakken 370,915,120,240 en 1405,680,85,470 --zon → zie docs/panden/gelkingestraat-4.md.
//    Frontaal gezien (121 px/m); de BAG-gevel is 4,7 m, de foto toont twee assen: assen op de BAG-breedte geschat. Kozijnen roodbruin, balkons wit. ──
const g54 = gevel('0014100010919523', [171.5, 307.3], [172.5, 311.9]);
const BR54 = '554c4a', ZAND54 = 'c9b99a';
huis(k, {
  knoop: 'gk54-voor', W: g54.breedte, mat: 'baksteen', col: BR54, eave: 11.0, winCol: '7a2f26', sillCol: ZAND54, glass: '1d2328', puiH: 3.8,
  rows: [
    { y0: 4.4, y1: 7.3, cols: [1.2, 3.5], w: 1.45, arch: 0.6, rows: 4, paneO: { colour: 'f0ede6', arched: 0.6, cols: 2 } },
    { y0: 7.9, y1: 10.2, cols: [1.2, 3.5], w: 1.45, arch: 0.5, rows: 3, paneO: { colour: '7a2f26', arched: 0.5, cols: 2 } },
  ],
  cornice: { y: 11.0, col: '6a3a2e', big: 1.0, mat: 'baksteen' },
  roof: { y0: 11.3, y1: 13.2, diep: 8, col: '2f2f33', uit: 0.3 },
  pui: (c) => {
    achter(c, 3.8, '231a17');
    k.pane(c.s(2.35), 0.3, 3.4, 3.8, { z: WALL - 0.04, colour: '3a1f1a', glass: '1a1512', cols: 2, rows: 1, frame: 0.09, depth: 0.1 });
    k.mat('natuursteen').block(c.L, 3.8, 0, c.R, 4.05, WALL + 0.9, 'd9d6cd'); // balkonplaat
  },
  extra: (c) => {
    k.mat('natuursteen'); for (const y of [4.1, 7.65, 10.4]) k.block(c.L + L0, y, 0, c.R - L0, y + 0.14, WALL + 0.04, ZAND54); // zandstenen banden
    k.mat('pleister'); // witte balustrade
    k.block(c.L, 4.05, WALL + 0.8, c.R, 4.15, WALL + 0.95, 'ece9e0'); k.block(c.L, 4.95, WALL + 0.8, c.R, 5.05, WALL + 0.95, 'ece9e0');
    for (let x = 0.15; x < c.W; x += 0.36) k.block(c.s(x), 4.15, WALL + 0.82, c.s(x + 0.07), 4.95, WALL + 0.9, 'ece9e0');
    k.mat('schrijnwerk').block(c.s(1.75), 11.3, -0.1, c.s(2.95), 12.9, WALL + 0.2, '7a2f26'); // dakkapel
    k.pane(c.s(2.35), 11.45, 12.7, 0.9, { z: WALL + 0.21, colour: '7a2f26', glass: '1d2328', cols: 2, rows: 1, frame: 0.05, depth: 0.04 });
  },
});

const delen = [
  { knoop: 'gk40-voor', bag: '0014100010955997', gevel: g40 },
  { knoop: 'gk33-voor', bag: '0014100010930332', gevel: g33 },
  { knoop: 'gk41-voor', bag: '0014100010925008', gevel: g41 },
  { knoop: 'gk48-voor', bag: '0014100010927708', gevel: g48 },
  { knoop: 'gk52-voor', bag: '0014100010916222', gevel: g52 },
  { knoop: 'gk54-voor', bag: '0014100010919523', gevel: g54 },
];
save('gelkingestraat-4', k, delen, { bron: 'docs/panden/gelkingestraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
