// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Guldenstraat, plak 2. Westwand (even; gevels kijken naar het oosten, links = zuid): 12 (Rabobank), 20/22 (TK Maxx),
// 30-42 (Boekenvoordeel/Jeans Centre), 42-1 (Douglas, hoek Grote Markt). Oostwand (oneven, 1996-blok van plak 1; gevels kijken
// naar het westen, links = noord): 15 (Idenza), 13 (Omoda), 11.
// Bakken: node scripts/bake/guldenstraat-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/guldenstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, gableOutline, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const prof = (layers) => steppedProfile(layers, WALL);
const archContour = (x, y0, y1, w, rise, n = 12) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], ...k.roundTop(x, y1, w, { n, rise }).slice(1, -1).reverse(), [x - w / 2, y1]];

// ── Guldenstraat 12 (BAG 0014100010953150, 10,40 m, BAG h 14,76; 1957, Rabobank): grijsbeige betonnen gevel, vier lagen met
//    marineblauwe raamkozijnen, begane grond met glazen pui en bord Rabobank.
//    Kleur gemeten: Mapillary 1007637526307057 (2020-06-27, bewolkt), muur vak 1768,250,140,60 → #8f8b82 (geschat: bewolkt, geen wit anker).
//    Schuin gezien (±60°): assen, raamverdeling en hoogtes geschat uit Mapillary 562965801442145/1007637526307057 en de linkerrand van Commons 'Guldenstraat 20-22'. ──
const g12 = gevel('0014100010953150', [-48.8, 139.2], [-54.3, 130.4]);
const RB = { wall: '8f8b82', frame: '223052', glass: '2b3a4a', band: '1c2b57', tegel: 'c9c6bd' };
huis(k, {
  knoop: 'g12-voor', W: g12.breedte, mat: 'pleister', col: RB.wall, eave: 13.4, winCol: RB.frame, glass: RB.glass,
  rows: [
    { y0: 5.0, y1: 6.9, cols: [1.7, 5.2, 8.7], w: 1.7, rows: 3, sill: false, paneO: { colour: RB.frame, cols: 2 } },
    { y0: 7.8, y1: 9.7, cols: [1.7, 5.2, 8.7], w: 1.7, rows: 3, sill: false, paneO: { colour: RB.frame, cols: 2 } },
    { y0: 10.6, y1: 12.5, cols: [1.7, 5.2, 8.7], w: 1.7, rows: 3, sill: false, paneO: { colour: RB.frame, cols: 2 } },
  ],
  roof: { y0: 13.4, y1: 14.6, diep: 9, col: '5c5e63', uit: 0.15 },
  extra: (c) => {
    k.mat('natuursteen');
    for (const y of [7.15, 9.95, 12.75]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.22, WALL + 0.06, RB.tegel); // betonlijsten
    k.block(c.L - 0.03, 13.2, 0, c.R + 0.03, 13.55, WALL + 0.14, RB.tegel);
    // begane grond: donkere sokkel + glazen pui + bord
    k.mat('schrijnwerk').block(c.L + 0.02, 0.01, 0, c.R - 0.02, 4.55, WALL + 0.02, RB.frame);
    k.pane(c.s(2.9), 0.3, 3.7, 4.6, { z: WALL + 0.03, colour: RB.frame, glass: '56626c', cols: 3, rows: 2, frame: 0.07, depth: 0.07 });
    k.pane(c.s(7.9), 0.3, 3.7, 4.2, { z: WALL + 0.03, colour: RB.frame, glass: '56626c', cols: 3, rows: 2, frame: 0.07, depth: 0.07 });
    k.mat('schrijnwerk').block(c.s(0.4), 3.75, WALL, c.s(10.0), 4.6, WALL + 0.12, RB.band);
    k.mat('neon');
    letters(k, 'Rabobank', c.s(4.6), 4.17, WALL + 0.13, 5.2, 0.55, { font: 'archivo', colour: 'f2f2f2', depth: 0.03 });
    k.block(c.s(8.0), 3.95, WALL + 0.12, c.s(8.55), 4.4, WALL + 0.15, 'fd6400'); // oranje blokje (logo-accent)
  },
});

// ── Guldenstraat 20/22 (BAG 0014100010955928, 15,6 m, BAG h 12,83; 1959): naoorlogs kantoor/winkel, ruwbetonnen penanten, vier lagen
//    glasstroken boven lichtgrijze betonranden, onderpui met donkere fascia en bord T·K·maxx, oranje uithangbord rechts.
//    Kleur gemeten: Commons 'Guldenstraat 20-22.jpg' (2017-02-12, CC BY-SA 4.0, ProPhoto→sRGB, licht bewolkt, frontaal; geen wit vak → geschat):
//    penant vak 91,384,46,229 → #c8bfb7; betonrand vak 229,430,823,37 → #7b7d89; muurband vak 260,470,800,20 → #95806d; fascia vak 155,855,420,55 → #302834.
//    Frontaal gezien; de foto heeft convergerende verticalen (±86 % bovenaan): hoogtes uit de verhouding op de BAG-breedte, storeys ≈ 2,5 m. ──
const g20 = gevel('0014100010955928', [-54.3, 130.4], [-62.8, 117.3]);
{
  const T = { pier: 'c8bfb7', slab: '7b7d89', band: '95806d', fas: '302834', frame: '2b2d33', glass: '6d7e86' };
  const W = g20.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.node('g20-voor');
  const ST = [4.65, 7.15, 9.65, 12.15], PIER = 1.15;
  // muurplaat tussen de penanten met gaten voor de glasstroken (vier lagen)
  const gat = ST.map((y) => rect(L + PIER + 0.05, y + 0.5, R - PIER - 0.05, y + 1.75));
  k.mat('pleister').slab(rect(L + PIER, 4.6, R - PIER, 14.0), 0, WALL, T.band, { holes: gat });
  // glasstroken met kolommen
  const cw = (W - 2 * PIER - 0.1) / 6;
  for (const y of ST) {
    for (let i = 0; i < 6; i++) k.pane(s(PIER + 0.05 + (i + 0.5) * cw), y + 0.5, y + 1.75, cw, { z: 0.02, colour: T.frame, glass: T.glass, cols: 1, rows: 1, frame: 0.05, depth: 0.08 });
    k.mat('natuursteen').block(s(PIER) - 0.05, y + 1.75, 0, R - PIER + 0.05, y + 2.2, WALL + 0.42, T.slab); // doorlopende betonrand (uitkragend)
  }
  k.mat('natuursteen').block(L - 0.05, 13.97, 0, R + 0.05, 14.5, WALL + 0.5, T.slab); // dakrand
  // ruwbetonnen penanten over de volle hoogte
  k.mat('natuursteen').block(L, 0, 0, L + PIER, 14.0, WALL + 0.12, T.pier);
  k.block(R - PIER, 0, 0, R, 14.0, WALL + 0.12, T.pier);
  // onderpui: fascia en glazen winkelpui
  k.mat('schrijnwerk').block(L + PIER, 3.3, 0, R - PIER, 4.6, WALL + 0.22, T.fas);
  k.mat('natuursteen').block(L + PIER, 0, 0, R - PIER, 0.1, WALL + 0.06, '6e6a66');
  k.mat('schrijnwerk');
  k.pane(s(4.4), 0.1, 3.3, 5.3, { z: WALL, colour: T.frame, glass: '7b6a55', cols: 4, rows: 2, frame: 0.07, depth: 0.08 });
  k.pane(s(8.7), 0.1, 3.3, 2.9, { z: WALL, colour: T.frame, glass: '8a7a62', cols: 3, rows: 1, frame: 0.07, depth: 0.08 });
  k.pane(s(12.3), 0.1, 3.3, 3.7, { z: WALL, colour: T.frame, glass: '8a7a62', cols: 3, rows: 2, frame: 0.07, depth: 0.08 });
  k.mat('neon');
  letters(k, 'T·K·maxx', 0, 3.95, WALL + 0.23, 3.6, 0.6, { font: 'archivoBlack', colour: 'f2f2f2', depth: 0.03 });
  k.mat('schrijnwerk').block(R - PIER - 0.15, 3.7, WALL + 0.25, R - PIER + 0.05, 4.5, WALL + 0.55, 'e8431f'); // oranje uithangbord (haaks)
  k.mat('dak').block(L + 0.1, 14.0, -9, R - 0.1, 14.3, -0.01, '4a4c52');
}

// ── Guldenstraat 30-42 (BAG 0014100010948887, 15,6 m; Boekenvoordeel, Jeans Centre; 1957; BAG h 6,63 klopt niet met de foto: vier lagen ≈ 17 m): lichte gele baksteen met witte raamomlijstingen,
//    twee verdiepingen met glazen loggia's en witte balkonhekken, donkerblauwe onderpui met opschrift JEANS CENTRE (groen).
//    Kleur gemeten: Commons 'Groningen - Guldenstraat 30-42.jpg' (2017-02-12, CC BY-SA 4.0, ProPhoto→sRGB, bewolkt/diffuus, frontaal; wit kozijn te smal (<8 px) → geen wit anker, geschat):
//    baksteen vak 130,698,1000,32 → #b8a291 (bovenrij 130,205,1000,50: #c0b4b0); onderpui-fascia vak 650,1160,190,45 → #576d91 (links 90,1158,100,50: #4f5a78).
//    Frontaal; 57 px/m op de BAG-breedte, hoogtes uit de foto. ──
const g30 = gevel('0014100010948887', [-62.8, 117.3], [-72.4, 105]);
{
  const C = { brick: 'b8a291', frame: 'f0eee6', navy: '2c3446', fas: '576d91', glass: '4b5a68', rail: 'efede6', slab: 'cfc6b8', side: '7d5a4a' };
  const W = g30.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.node('g30-voor');
  const XS = [1.4, 3.86, 6.3, 8.8, 11.2, 13.6];
  const loggiaA = [[0.2, 4.0], [7.8, 12.3]]; // glazen loggia's
  const gat = [
    ...XS.flatMap((x) => [rect(s(x) - 0.8, 14.8, s(x) + 0.8, 16.4), rect(s(x) - 0.8, 8.35, s(x) + 0.8, 9.95)]),
    ...[[11.5, 13.9], [4.8, 7.4]].flatMap(([y0, y1]) => [...loggiaA.map(([a, b]) => rect(s(a), y0, s(b), y1)), rect(s(4.0) + 0.3, y0, s(7.4), y1), rect(s(12.3) + 0.3, y0, s(15.3), y1)]),
  ];
  k.mat('baksteen').slab(rect(L + 0.3, 4.4, R - 0.3, 17.2), 0, WALL, C.brick, { holes: gat });
  k.mat('baksteen').block(L, 0, 0, L + 0.3, 17.2, WALL + 0.08, C.side).block(R - 0.3, 0, 0, R, 17.2, WALL + 0.08, C.side); // gemetselde zijkanten
  // vensters met witte omlijsting
  for (const [y0, y1] of [[14.8, 16.4], [8.35, 9.95]]) for (const x of XS) {
    k.mat('schrijnwerk').pane(s(x), y0, y1, 1.6, { z: 0.02, colour: C.frame, glass: C.glass, cols: 1, rows: 1, frame: 0.1, depth: 0.08 });
    k.pane(s(x), y0 + 0.1, y1 - 0.1, 1.4, { z: 0.05, colour: C.navy, glass: C.glass, cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
  }
  // loggia's: glaspartij in donkere kozijnen; balkons met wit hek
  for (const [y0, y1] of [[11.5, 13.9], [4.8, 7.4]]) {
    for (const [a, b] of loggiaA) k.pane(s((a + b) / 2), y0, y1, b - a, { z: -0.3, colour: C.navy, glass: C.glass, cols: Math.round((b - a) / 1.1), rows: 2, frame: 0.07, depth: 0.1 });
    for (const [a, b] of [[4.3, 7.4], [12.6, 15.3]]) {
      k.mat('natuursteen').block(s(a) - 0.1, y0 - 0.4, -0.9, s(b), y0 - 0.1, WALL + 0.35, C.slab); // balkonvloer
      k.mat('schrijnwerk').block(s(a) - 0.1, y0 - 0.1, -0.2, s(b), y0 + 0.05, -0.1, C.slab);
      k.pane((s(a) + s(b)) / 2, y0, y1, b - a, { z: -0.5, colour: C.navy, glass: '3a4a55', cols: 2, rows: 2, frame: 0.06, depth: 0.08 });
      k.mat('ijzer');
      for (let x = s(a); x <= s(b); x += 0.18) k.rod([x, y0 - 0.1, WALL + 0.3], [x, y0 + 0.95, WALL + 0.3], 0.012, C.rail, { n: 4 });
      k.block(s(a) - 0.05, y0 + 0.95, WALL + 0.27, s(b), y0 + 1.02, WALL + 0.34, C.rail);
    }
    k.mat('natuursteen').block(L + 0.3, y1, 0, R - 0.3, y1 + 0.3, WALL + 0.5, C.slab); // doorlopende betonrand (afdak voor loggia)
  }
  k.mat('natuursteen').block(L, 17.0, 0, R, 17.3, WALL + 0.18, C.slab); // dakrand
  // onderpui: marineblauwe fascia, winkelpuien, twee deuren
  k.mat('schrijnwerk').block(L + 0.3, 3.5, 0, R - 0.3, 4.4, WALL + 0.2, C.fas);
  k.block(L + 0.3, 0, 0, R - 0.3, 0.2, WALL + 0.05, '2a2d36');
  k.pane(s(3.0), 0.2, 3.5, 5.2, { z: WALL, colour: C.navy, glass: '9a8a6e', cols: 3, rows: 2, frame: 0.07, depth: 0.08 });
  k.pane(s(5.9), 0.2, 3.1, 0.95, { z: WALL, colour: '2c3040', glass: '3b3f4e', cols: 1, rows: 2, frame: 0.07, depth: 0.08 });
  k.pane(s(8.4), 0.2, 3.1, 1.2, { z: WALL, colour: C.fas, glass: '4b5565', cols: 1, rows: 2, frame: 0.07, depth: 0.08 });
  k.pane(s(12.3), 0.2, 3.5, 5.6, { z: WALL, colour: C.navy, glass: '8a7e6a', cols: 4, rows: 2, frame: 0.07, depth: 0.08 });
  k.mat('neon');
  letters(k, 'JEANS CENTRE', s(12.2), 3.95, WALL + 0.21, 5.0, 0.55, { font: 'archivoBlack', colour: '63dc2a', depth: 0.03 });
  k.mat('schrijnwerk').block(s(0.6), 3.6, WALL + 0.2, s(5.0), 4.3, WALL + 0.26, '161a26');
  k.block(s(1.0), 3.68, WALL + 0.26, s(2.8), 4.22, WALL + 0.29, 'e8431f'); // 'TE HUUR'-bord (rood/wit, gezien)
  k.mat('dak').block(L + 0.35, 16.9, -9, R - 0.35, 17.15, -0.01, '4a4c52');
}

// ── Guldenstraat 42-1 (BAG 0014100010940681, 17,1 m, BAG h 17,55; 1939; Douglas, gemeentelijk monument): donkerrode baksteen met hoge getoogde ramen met groen-grijze kozijnen en gele hoekblokken,
//    zwarte natuurstenen pilaren en glazen pui, opschrift Douglas (turquoise neon, schrijfletters), lage dakrand en zadeldak.
//    Kleur gemeten: Commons 'Douglas Guldenstraat, Groningen (2017).jpg' (2017-10-10, CC BY-SA 4.0, nat/bewolkt, schuin van links): baksteen vak 137,361,347,32 → #604c4c (rechts 914,366,183,27: #5c4c4c; nat → donker, geschat); sokkel/pilaren zwart.
//    Gezien: Commons + Mapillary 525734035467978/182171760347412 (2020-06-24, schuin); deel van de gevel buiten beeld → assen (7 ramen) geschat. ──
const g421 = gevel('0014100010940681', [-72.5, 105.1], [-84.6, 93]);
{
  const D = { brick: '604c4c', frame: '3d4a44', glass: '3a4a56', stone: '8f8a80', black: '18191b', neon: '4fe3c4' };
  const W = g421.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.node('g421-voor');
  const XS = [1.45, 3.9, 6.35, 8.8, 11.25, 13.7, 16.1];
  const gat = [...XS.map((x) => rect(s(x) - 0.62, 5.7, s(x) + 0.62, 10.2)), ...XS.map((x) => rect(s(x) - 0.55, 11.2, s(x) + 0.55, 13.3))];
  k.mat('baksteen').slab(rect(L, 4.4, R, 14.6), 0, WALL, D.brick, { holes: gat });
  k.slab(rect(L, 14.6, R, 15.0), 0, WALL + 0.0, D.brick);
  for (const x of XS) {
    k.mat('schrijnwerk').pane(s(x), 5.7, 10.2, 1.24, { z: 0.02, colour: D.frame, glass: D.glass, cols: 2, rows: 5, frame: 0.07, depth: 0.09 });
    k.pane(s(x), 11.2, 13.3, 1.1, { z: 0.02, colour: D.frame, glass: D.glass, cols: 2, rows: 3, frame: 0.06, depth: 0.08 });
    k.mat('natuursteen');
    k.block(s(x) - 0.75, 5.55, 0, s(x) + 0.75, 5.7, WALL + 0.1, D.stone); // dorpel
    k.block(s(x) - 0.7, 10.2, 0, s(x) + 0.7, 10.38, WALL + 0.06, D.stone); // lateivlak
  }
  k.mat('natuursteen').block(L - 0.05, 14.6, 0, R + 0.05, 15.1, WALL + 0.3, 'a09b92'); // kroonlijst
  // onderpui: zwarte pilaren, brede luifelrand, glazen etalages
  k.mat('natuursteen');
  for (const x of [0.0, 4.6, 12.0, 16.75]) k.block(s(x) - (x === 0 ? 0 : 0.5), 0, 0, s(x) + (x === 0 ? 0.6 : (x > 16 ? 0 : 0.5)), 4.4, WALL + 0.35, D.black);
  k.block(L + 0.02, 3.7, 0, R - 0.02, 4.4, WALL + 0.45, D.black); // luifelrand
  k.mat('schrijnwerk');
  k.pane(s(2.35), 0.1, 3.7, 3.4, { z: WALL, colour: '2f4a43', glass: '8a7a6a', cols: 2, rows: 2, frame: 0.06, depth: 0.07 });
  k.pane(s(8.3), 0.1, 3.7, 7.0, { z: WALL, colour: '2a2d2e', glass: '9a8a72', cols: 6, rows: 2, frame: 0.06, depth: 0.07 });
  k.pane(s(14.3), 0.1, 3.7, 4.0, { z: WALL, colour: '2a2d2e', glass: '8a7a6a', cols: 3, rows: 2, frame: 0.06, depth: 0.07 });
  k.mat('neon');
  letters(k, 'Douglas', s(8.3), 4.85, WALL + 0.02, 3.4, 0.9, { font: 'pacifico', colour: D.neon, depth: 0.04 });
  roofBack(k, L + 0.05, R - 0.05, 15.0, 17.5, 9, '5a4a46', { uit: 0.3 });
}

// ── Oostwand, 1996-blok (plak 1: Guldenstraat 9-1): vijf eenheden van ±5,8 m met rondboogpui, drie vensterrijen, trapgevel. Hier 15 (Idenza), 13 (Omoda) en 11.
//    Kleur gemeten: Mapillary 108512467983574 (2020-06-20, helder/diffuus, schuin): baksteen vak 73,183,122,244 → #6a5d5a (bewolkt-modus: geschat); natuursteen plint vak 20,600,100,90 → #aca69f; kozijnen zwart.
const E = { brick: '6a5d5a', brickL: '786b68', cream: 'aca69f', creamD: '8f8a83', slate: '3c4046', frame: 'e8e5da', black: '1f2125', glass: '4a5a66', rail: '2a2c2f' };
const EAVE = 14.9, TOP = 17.2, F = [[6.4, 8.3], [9.4, 11.3], [12.4, 14.3]], SPRING = 3.9, RISE = 1.9, OPEN = 4.5;
const gabledRoof = (L, R, y0, y1, diep, col, uit = 0.2) => {
  k.mat('dak');
  for (const [a, b] of [[L, 0], [R, 0]]) {
    const q = [[a, y0, WALL + uit], [b, y1, WALL + uit], [b, y1, -diep], [a, y0, -diep]];
    k.add(q, [[0, 1, 2, 3]], col); k.add([...q].reverse(), [[0, 1, 2, 3]], col);
  }
};
function eenheid(naam, g, o = {}) {
  const W = g.breedte, L = -W / 2, R = W / 2;
  k.node(naam);
  const gat = [archContour(0, 0, SPRING, OPEN, RISE)];
  const loggia = new Set(o.loggia ?? []);
  F.forEach(([a, b], i) => {
    if (loggia.has(i)) gat.push(rect(-1.15, a - 0.05, 1.15, b));
    else for (const x of [-1.3, 1.3]) gat.push(rect(x - 0.5, a, x + 0.5, b));
  });
  k.mat('baksteen').slab(rect(L, -0.4, R, EAVE), 0, WALL, E.brick, { holes: gat });
  k.mat('baksteen').slab(archContour(0, 0.03, SPRING, OPEN + 0.5, RISE + 0.25), 0, WALL + 0.05, E.brickL, { holes: [archContour(0, 0.03, SPRING, OPEN - 0.04, RISE - 0.02)] });
  k.mat('natuursteen');
  for (const s of [-1, 1]) {
    k.block(s < 0 ? L : R - 0.9, -0.4, 0, s < 0 ? L + 0.9 : R, 1.5, WALL + 0.07, E.cream);
    k.block(s * (OPEN / 2 + 0.05) - (s < 0 ? 0.55 : 0), SPRING - 0.5, 0, s * (OPEN / 2 + 0.05) + (s < 0 ? 0 : 0.55), SPRING + 0.1, WALL + 0.12, E.cream);
  }
  k.block(L - 0.02, 5.7, 0, L + 0.5, 7.4, WALL + 0.2, E.cream);
  if (o.laatste) k.block(R - 0.5, 5.7, 0, R + 0.02, 7.4, WALL + 0.2, E.cream);
  k.block(L, 5.55, 0, R, 5.75, WALL + 0.04, E.creamD);
  k.ledge(L - 0.03, R + 0.03, EAVE - 0.2, prof([[0.05, 0.1], [0.2, 0.14]]), E.cream);
  const fascY = 2.7, fh = 0.6, kleur = o.kozijn ?? E.black;
  k.mat('schrijnwerk').pane(0, 0, fascY, OPEN, { colour: kleur, glass: E.glass, cols: 4, rows: 1, frame: 0.07, z: 0.03 });
  k.block(-OPEN / 2, fascY, 0.02, OPEN / 2, fascY + fh, WALL + 0.07, o.fascia ?? E.black);
  k.pane(0, fascY + fh, SPRING, OPEN, { colour: kleur, glass: E.glass, cols: 4, rows: 1, frame: 0.07, z: 0.03, arched: RISE });
  for (const x of [-OPEN / 4, 0, OPEN / 4]) {
    const hx = SPRING + RISE * Math.sqrt(Math.max(0, 1 - (x / (OPEN / 2)) ** 2));
    k.block(x - 0.03, SPRING, 0.0, x + 0.03, hx - 0.07, 0.09, kleur);
  }
  F.forEach(([a, b], i) => {
    if (loggia.has(i)) {
      k.mat('schrijnwerk').block(-1.15, a - 0.05, -0.55, 1.15, b, -0.5, '2c2622');
      k.pane(0, a, b - 0.2, 1.6, { colour: E.frame, glass: E.glass, cols: 2, rows: 3, frame: 0.05, z: -0.52, depth: 0.05 });
      k.mat('ijzer');
      for (let x = -1.1; x <= 1.1; x += 0.2) k.rod([x, a, 0.14], [x, a + 1.0, 0.14], 0.012, E.rail, { n: 4 });
      k.block(-1.15, a + 1.0, 0.12, 1.15, a + 1.05, 0.17, E.rail);
      k.mat('natuursteen').block(-1.3, a - 0.1, 0, 1.3, a - 0.05, WALL + 0.06, E.cream);
    } else for (const x of [-1.3, 1.3]) {
      k.mat('schrijnwerk').pane(x, a, b, 1.0, { colour: E.frame, glass: E.glass, cols: 2, rows: 3, frame: 0.055, z: 0.02 });
      k.mat('natuursteen').block(x - 0.62, a - 0.1, 0, x + 0.62, a, WALL + 0.07, E.cream);
    }
  });
  const top = gableOutline('trap', { x0: L + 0.05, x1: R - 0.05, y0: EAVE - 0.05, top: TOP, neck: 1.0, steps: 3 });
  const gw = [[-0.45, 15.4], [0.45, 15.4], [0.45, 16.1], ...k.roundTop(0, 16.1, 0.9, { n: 8, rise: 0.4 }).slice(1, -1).reverse(), [-0.45, 16.1]];
  k.mat('baksteen').slab(top, 0, WALL, E.brick, { holes: [gw] });
  k.mat('schrijnwerk').pane(0, 15.4, 16.1, 0.9, { colour: E.frame, glass: E.glass, cols: 2, rows: 2, frame: 0.05, z: 0.02, arched: 0.4 });
  k.mat('natuursteen');
  const st = (TOP - EAVE) / 4, dx = (W - 0.1 - 1.0) / 2 / 3;
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const xa = s * (W / 2 - 0.05 - i * dx), xb = s * (W / 2 - 0.05 - (i + 1) * dx);
    k.block(Math.min(xa, xb) - 0.05, EAVE - 0.05 + (i + 1) * st, 0, Math.max(xa, xb) + 0.05, EAVE - 0.05 + (i + 1) * st + 0.1, WALL + 0.07, E.cream);
  }
  gabledRoof(L + 0.1, R - 0.1, EAVE, TOP - 0.4, 11.0, E.slate);
  return { W, L, R };
}
const g15 = gevel('0014100010927608', [-50.4, 116.4], [-47.4, 121.3]);
const g13 = gevel('0014100010955913', [-47.4, 121.3], [-44.1, 126.1]);
const g11 = gevel('0014100010955912', [-44.1, 126.1], [-40.6, 130.7]);
{ // Guldenstraat 15: Idenza (zwart bord, witte letters; foto 2020)
  eenheid('g15-voor', g15, { laatste: true, loggia: [1] });
  k.mat('schrijnwerk').block(-OPEN / 2, 3.0, 0.02, OPEN / 2, 3.7, WALL + 0.08, '151515');
  k.mat('neon');
  letters(k, 'IDENZA', 0, 3.0 + 0.35, WALL + 0.09, 2.6, 0.38, { font: 'archivo', colour: 'f2f2f2', depth: 0.03 });
}
{ // Guldenstraat 13: Omoda (OSM; geen foto van het bord)
  eenheid('g13-voor', g13, { deur: 1.15 });
  k.mat('schrijnwerk').block(-OPEN / 2, 3.0, 0.02, OPEN / 2, 3.7, WALL + 0.08, '111111');
  k.mat('neon');
  letters(k, 'OMODA', 0, 3.35, WALL + 0.09, 2.4, 0.34, { font: 'archivo', colour: 'f2f2f2', depth: 0.03 });
}
{ // Guldenstraat 11: geen naam bekend
  eenheid('g11-voor', g11, { loggia: [1] });
}

const delen = [
  { knoop: 'g12-voor', bag: '0014100010953150', gevel: g12 },
  { knoop: 'g20-voor', bag: '0014100010955928', gevel: g20 },
  { knoop: 'g30-voor', bag: '0014100010948887', gevel: g30 },
  { knoop: 'g421-voor', bag: '0014100010940681', gevel: g421 },
  { knoop: 'g15-voor', bag: '0014100010927608', gevel: g15 },
  { knoop: 'g13-voor', bag: '0014100010955913', gevel: g13 },
  { knoop: 'g11-voor', bag: '0014100010955912', gevel: g11 },
];
save('guldenstraat-2', k, delen, { bron: 'docs/panden/guldenstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
