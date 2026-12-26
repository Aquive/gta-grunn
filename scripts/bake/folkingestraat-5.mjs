// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Folkingestraat, plak 5. Oostwand (even, gevels kijken naar het westen; links = noord): 30 (Confetti), 34 (De Barbier), 36 (J&Z). Westwand (oneven, kijken naar het oosten; links = zuid): 31 (arcade), 35 (Heerlijk Chocolade), 37 (Beans & Grapes).
// Bakken: node scripts/bake/folkingestraat-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/folkingestraat-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const WIT = 'e4e1d9', GLAS = '1d2328';
const pui = (c, { h, kozijn, glas = GLAS, ruiten, deur, fascia, plint = 0.35 }) => {
  k.mat('schrijnwerk').block(c.L + 0.01, 0, WALL, c.R - 0.01, plint, WALL + 0.1, kozijn);
  for (const [x0, x1] of ruiten) k.pane(c.s((x0 + x1) / 2), plint, h - 0.15, x1 - x0, { z: WALL + 0.05, colour: kozijn, glass: glas, cols: x1 - x0 > 1.8 ? 2 : 1, rows: 1, frame: 0.07, depth: 0.08 });
  if (deur) k.pane(c.s(deur.x), 0.05, h - 0.2, deur.b, { z: WALL + 0.05, colour: deur.col ?? kozijn, glass: deur.glas ?? glas, cols: 1, rows: 1, frame: 0.1, depth: 0.08 });
  if (fascia) k.mat('schrijnwerk').block(c.L + 0.01, fascia.y0, WALL, c.R - 0.01, fascia.y1, WALL + 0.14, fascia.col);
};
/** Erker: uitgebouwd kozijnblok (wit kader, glas, donkere onderkant). */
const erker = (c, x, y0, y1, w, uit = 0.5) => {
  k.mat('schrijnwerk').block(c.s(x) - w / 2, y0 - 0.25, WALL, c.s(x) + w / 2, y0, WALL + uit, '3a4048');
  k.block(c.s(x) - w / 2, y0, WALL, c.s(x) + w / 2, y1, WALL + uit, 'e8e5dc');
  k.mat('glas').add([[c.s(x) - w / 2 + 0.1, y0 + 0.1, WALL + uit + 0.01], [c.s(x) + w / 2 - 0.1, y0 + 0.1, WALL + uit + 0.01], [c.s(x) + w / 2 - 0.1, y1 - 0.1, WALL + uit + 0.01], [c.s(x) - w / 2 + 0.1, y1 - 0.1, WALL + uit + 0.01]], [[0, 1, 2, 3]], GLAS);
};

// ── Folkingestraat 31 (BAG 0014100010931888, 6,49 m, BAG h 12,58; 2002; Folkingedwarsstraat 5; OSM: Smart Point): bruinrode baksteen boven een arcade met witte kolommen met turquoise voet, erkers met witte kaders, zonnescherm.
//    Kleur gemeten: Mapillary 169128791791734 (2020-07-19), baksteen vak 1248,100,70,160 --schaduw --wit 1588,60,14,200 (wit kozijn van nr. 29 in dezelfde schaduw, #b5c1c5) → #95736c.
//    Erkers links (zuid) gezien op Mapillary 169128791791734/494942874958451; de noordhelft is vlak baksteen (geen ramen gezien); turquoise geschat. ──
const g31 = gevel('0014100010931888', [-122.2, 410.1], [-124.9, 404.2]);
huis(k, {
  knoop: 'f31-voor', W: g31.breedte, mat: 'baksteen', col: '95736c', eave: 11.8, winCol: 'e8e5dc', glass: GLAS, puiH: 3.5,
  rows: [{ y0: 4.2, y1: 5.8, cols: [4.9], w: 0.8, rows: 3, paneO: { colour: 'e8e5dc' } }],
  roof: { y0: 11.9, y1: 12.5, diep: 6, col: '5c5f66', uit: 0.2 },
  pui: (c) => {
    k.mat('glas').add([[c.L + 0.1, 0.1, -1.0], [c.R - 0.1, 0.1, -1.0], [c.R - 0.1, 3.3, -1.0], [c.L + 0.1, 3.3, -1.0]], [[0, 1, 2, 3]], '2a3a3d'); // achterwand arcade
    for (const x of [0.2, 1.5, 2.8, 4.1, 5.4, 6.3]) { k.mat('pleister').block(c.s(x) - 0.14, 1.1, -0.1, c.s(x) + 0.14, 3.5, 0.18, 'e8e5dc'); k.block(c.s(x) - 0.15, 0, -0.1, c.s(x) + 0.15, 1.1, 0.19, '0f8a7e'); }
    k.mat('pleister').block(c.L, 3.3, -1.0, c.R, 3.5, 0.2, 'e8e5dc'); // balk boven de arcade
  },
  extra: (c) => { for (const y0 of [4.0, 6.9, 9.8]) erker(c, 1.7, y0, y0 + 2.0, 1.7); },
});

// ── Folkingestraat 30 (BAG 0014100010937340, 12,49 m, BAG h 11,8; 1986; Confetti, twee winkels naast een middenportaal): oranjebruine baksteen, gele lijsten boven de etalages, vier lagen met witte kozijnen en balkons, smalle verticale spleetramen boven het portaal; roze-wit hangbord Confetti.
//    Kleur gemeten: Mapillary 139488901536929 (2020-06-26, zon, frontaal), baksteen vakken 1050,150,100,70 (#8f7772) en 340,330,150,80 (#7b6456) --zon, gemiddeld → #856d64 (met wb/wit: #857b79 / #9b8e8b, zie doc; geen betrouwbaar wit in dezelfde zon); gele lijst vak 420,520,200,24 --zon → #a97e31.
//    Gezien: de middelste ±9 m frontaal; de buitenste meters en de dakrand zijn geschat. ──
const g30 = gevel('0014100010937340', [-116.7, 402.3], [-111.6, 413.7]);
const GEEL = 'a97e31';
huis(k, {
  knoop: 'f30-voor', W: g30.breedte, mat: 'baksteen', col: '856d64', eave: 11.3, winCol: 'e8e5dc', glass: GLAS, puiH: 3.2,
  rows: [
    { y0: 4.1, y1: 6.2, cols: [2.9, 9.6], w: 2.5, rows: 2, paneO: { colour: 'e8e5dc', cols: 3 } },
    { y0: 7.0, y1: 9.1, cols: [2.9, 9.6], w: 2.5, rows: 2, paneO: { colour: 'e8e5dc', cols: 3 } },
    { y0: 9.6, y1: 10.9, cols: [2.9, 9.6], w: 2.5, rows: 2, paneO: { colour: 'e8e5dc', cols: 3 } },
    { y0: 4.3, y1: 9.6, cols: [5.45, 6.9], w: 0.32, rows: 1, sill: false, paneO: { colour: 'e8e5dc', glass: '5a6a78' } },
  ],
  roof: { y0: 11.4, y1: 11.8, diep: 7, col: '5c5f66', uit: 0.1 },
  pui: (c) => {
    pui(c, { h: 3.2, kozijn: '1f3a2e', ruiten: [[0.9, 4.9], [7.6, 11.6]], deur: { x: 6.2, b: 1.2, col: '1f2022' } });
    k.mat('schrijnwerk').block(c.s(0.5), 0, WALL, c.s(0.9), 3.2, WALL + 0.06, '856d64');
  },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.s(0.6), 3.15, WALL, c.s(5.1), 3.5, WALL + 0.22, GEEL); // gele lijst linker winkel
    k.block(c.s(7.4), 3.15, WALL, c.s(11.9), 3.5, WALL + 0.22, GEEL); // gele lijst rechter winkel
    merkUithang(k, 'Confetti', { x: c.s(5.0), y: 3.7, z: WALL + 0.02, w: 0.9, h: 0.7, d: 0.1, uit: 0.5, tekst: 'confetti', fg: 'ffffff', bg: 'd81b78', font: 'archivoBlack', frac: 0.32 });
    for (const x of [2.9, 9.6]) for (const y of [4.1, 7.0]) k.mat('ijzer').block(c.s(x) - 1.2, y - 0.02, WALL + 0.02, c.s(x) + 1.2, y + 0.9, WALL + 0.08, '2a2c30'); // balkonhek (lage balustrade)
  },
});

// ── Folkingestraat 34 (BAG 0014100010926615, 6,54 m, BAG h 9,69; 1923; gem. monument, expressionisme; OSM: De Barbier, kapper): zwart gepolijste granieten pui met witte letters DE BARBIER, daarboven donkerrode baksteen met witte ramen.
//    Kleur gemeten: Mapillary 214340313547095 (2018-09-04), baksteen vak 1415,110,55,90 --schaduw --wit 1410,25,14,80 (wit kozijn in dezelfde schaduw, #8b97a0) → #796664. Pui zwart (geschat), Commons 'De Barbier, Groningen (2018)' (nr 34 zichtbaar).
//    Alleen een smalle strook bovengevel gezien; assen en hoogtes geschat. ──
const g34 = gevel('0014100010926615', [-111.6, 413.7], [-109, 419.7]);
huis(k, {
  knoop: 'f34-voor', W: g34.breedte, mat: 'baksteen', col: '796664', eave: 9.2, winCol: 'e8e5dc', glass: GLAS,
  rows: [
    { y0: 4.2, y1: 6.4, cols: [1.6, 4.9], w: 1.5, rows: 4, paneO: { colour: 'e8e5dc', cols: 2 } },
    { y0: 7.0, y1: 8.8, cols: [1.6, 4.9], w: 1.5, rows: 3, paneO: { colour: 'e8e5dc', cols: 2 } },
  ],
  roof: { y0: 9.3, y1: 10.3, diep: 8, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.6, kozijn: '16171a', ruiten: [[0.3, 3.3]], deur: { x: 4.5, b: 1.5, col: '16171a' }, fascia: { y0: 3.6, y1: 4.0, col: '16171a' } });
    k.mat('natuursteen').block(c.L + 0.01, 0.3, WALL + 0.1, c.R - 0.01, 3.7, WALL + 0.16, '1c1d20'); // granietpaneel
    merkBord(k, 'DE BARBIER', { x: c.s(3.2), y: 3.82, z: WALL + 0.17, w: 3.4, h: 0.42, tekst: 'DE BARBIER', bord: false, fg: 'f4f4f2', font: 'playfair' });
  },
});

// ── Folkingestraat 36 (BAG 0014100010930348, 5,15 m, BAG h 10,28; 1925; J&Z Tweedehandswinkel): donkergrijs-blauw geruwd stucwerk met een groot raam, daaronder een brede etalage met gele letters; geel-blauwe vlag.
//    Kleur: Mapillary 214340313547095, wand vak 1700,40,150,100 --schaduw --wit 1606,30,16,140 → #4b4c53 (GESCHAT: 14 % van het witte anker is overbelicht, de hex is een ondergrens). ──
const g36 = gevel('0014100010930348', [-108.8, 420.9], [-106.7, 425.6]);
huis(k, {
  knoop: 'f36-voor', W: g36.breedte, mat: 'pleister', col: '4b4c53', eave: 9.6, winCol: 'e8e5dc', glass: GLAS,
  rows: [
    { y0: 4.3, y1: 6.6, cols: [2.4], w: 3.3, rows: 4, paneO: { colour: 'e8e5dc', cols: 3 } },
    { y0: 7.3, y1: 9.1, cols: [1.4, 3.7], w: 1.2, rows: 3, paneO: { colour: 'e8e5dc', cols: 2 } },
  ],
  roof: { y0: 9.7, y1: 10.8, diep: 8, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.7, kozijn: '1c1d20', ruiten: [[0.5, 4.7]], fascia: { y0: 3.7, y1: 3.95, col: '2a2c30' }, plint: 0.5 });
    merkBord(k, 'J&Z', { x: c.s(2.6), y: 3.3, z: WALL + 0.14, w: 3.8, h: 0.5, tekst: 'J&Z Tweedehandswinkel', bord: false, fg: 'b8c01c', font: 'archivo' });
    merkUithang(k, 'J&Z', { x: c.s(0.35), y: 3.2, z: WALL + 0.02, w: 0.7, h: 1.0, d: 0.03, uit: 0.6, tekst: 'J&Z', fg: '1f3a8c', bg: 'f2d21c', font: 'archivoBlack', frac: 0.4 });
  },
});

// ── Folkingestraat 35 (BAG 0014100010931889, 5,87 m, BAG h 10,23; 1915; OSM: Heerlijk Chocolade): honingkleurige houten pui met roedeverdeling en houten deur, bruine bovengevel met twee lagen ramen; bruine vlag Heerlijk chocolade.
//    Kleur gemeten: Mapillary 855430731727485 (2018-09-04, zon), bovengevel vak 20,90,160,100 --zon → #352827; houten deur vak 175,440,70,60 --zon → #362418 (donker door de belichting van de foto; geen wit anker in dezelfde zon). ──
const g35 = gevel('0014100010931889', [-115.6, 424.2], [-117.9, 418.8]);
huis(k, {
  knoop: 'f35-voor', W: g35.breedte, mat: 'pleister', col: '352827', eave: 9.4, winCol: 'e8e5dc', glass: GLAS,
  rows: [
    { y0: 4.2, y1: 6.4, cols: [1.6, 4.2], w: 1.2, rows: 4, paneO: { colour: 'e8e5dc', cols: 2 } },
    { y0: 7.0, y1: 8.9, cols: [1.6, 4.2], w: 1.2, rows: 3, paneO: { colour: 'e8e5dc', cols: 2 } },
  ],
  roof: { y0: 9.5, y1: 10.6, diep: 8, col: '5c5f66', uit: 0.2 },
  extra: (c) => {
    pui(c, { h: 3.7, kozijn: '362418', ruiten: [[0.35, 2.3], [3.0, 4.6]], deur: { x: 2.65, b: 0.8, col: '362418' }, fascia: { y0: 3.7, y1: 4.0, col: '362418' } });
    merkUithang(k, 'Heerlijk chocolade', { x: c.R - 0.2, y: 3.4, z: WALL + 0.02, w: 0.6, h: 1.1, d: 0.03, uit: 0.6, tekst: 'Heerlijk\nchocolade', fg: 'e8d9b0', bg: '4a3a30', font: 'playfair', frac: 0.3 });
  },
});

// ── Folkingestraat 37 (BAG 0014100010944533, 5,29 m, BAG h 12,39; 1995; OSM: Beans & Grapes): donkere paarsbruine baksteen, zwarte glazen pui met witte letters Beans & Grapes, erkers met witte kaders.
//    Kleur gemeten: Mapillary 240740387821741 (2018-09-04, zon), baksteen vak 120,130,150,150 --zon → #262224 (zonder wit anker: dat vak bleek glas; zeer donker door de belichting: ondergrens). ──
const g37 = gevel('0014100010944533', [-114.2, 429.3], [-115.6, 424.2]);
huis(k, {
  knoop: 'f37-voor', W: g37.breedte, mat: 'baksteen', col: '262224', eave: 12.0, winCol: 'e8e5dc', glass: GLAS,
  rows: [
    { y0: 4.4, y1: 6.6, cols: [4.2], w: 0.9, rows: 4, paneO: { colour: 'e8e5dc' } },
    { y0: 7.4, y1: 9.6, cols: [4.2], w: 0.9, rows: 4, paneO: { colour: 'e8e5dc' } },
    { y0: 10.2, y1: 11.6, cols: [4.2], w: 0.9, rows: 3, paneO: { colour: 'e8e5dc' } },
  ],
  roof: { y0: 12.1, y1: 12.5, diep: 6, col: '5c5f66', uit: 0.1 },
  extra: (c) => {
    pui(c, { h: 3.8, kozijn: '16171a', ruiten: [[0.3, 3.0], [3.3, 5.0]], plint: 0.6 });
    for (const y0 of [4.2, 7.0, 9.8]) erker(c, 1.9, y0, y0 + 2.1, 2.2, 0.4);
    merkBord(k, 'Beans & Grapes', { x: c.s(1.7), y: 1.8, z: WALL + 0.14, w: 2.2, h: 0.8, tekst: 'Beans\n& Grapes', bord: false, fg: 'e8eaec', font: 'archivo' });
  },
});

const delen = [
  { knoop: 'f31-voor', bag: '0014100010931888', gevel: g31 },
  { knoop: 'f30-voor', bag: '0014100010937340', gevel: g30 },
  { knoop: 'f34-voor', bag: '0014100010926615', gevel: g34 },
  { knoop: 'f36-voor', bag: '0014100010930348', gevel: g36 },
  { knoop: 'f35-voor', bag: '0014100010931889', gevel: g35 },
  { knoop: 'f37-voor', bag: '0014100010944533', gevel: g37 },
];
save('folkingestraat-5', k, delen, { bron: 'docs/panden/folkingestraat-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
