// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderhaven, plak 5. Noordwand (oneven, gevels kijken naar het zuiden/water; links = west): 31, 29, 25/27. Zuidwand (even, gevels kijken naar het noorden/water; links = oost): 34, 36, 38.
// Bakken: node scripts/bake/noorderhaven-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/noorderhaven-5.md.
// Assen per knoop: x rechts gezien vanaf de straat/het water (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const L0 = 0.01;
const bandjes = (c, ys, col, h = 0.14) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + 0.05, col); };
/** Wit/crème trapgevel-driehoek (puntgevel) in baksteen. */
const punt = (c, y0, top, col) => k.mat('baksteen').slab([[c.L, y0], [(c.L + c.R) / 2, top], [c.R, y0]], 0, WALL, col);

// ── Noorderhaven 31 (BAG 0014100010907092, 7,2 m, h 12,57; 1938): rode baksteen, vier lagen, witte erker (bay) over de bovenlagen, luifel boven de pui.
//    Kleur gemeten: Mapillary 167646775364308 (2020-03-20, bewolkt), baksteen vak 1710,270,130,140 --wb 1573,120,14,160 (wit kozijn, neutraal #a7b0b3) → #61433d.
//    Alleen grazend gezien (±70°): assen en erker geschat, hoogtes uit BAG.
const g31 = gevel('0014100010907092', [-515.7, -113.9], [-509.3, -117.2]);
const B31 = '61433d', W31 = 'd4d6d4';
huis(k, {
  knoop: 'nh31-voor', W: g31.breedte, mat: 'baksteen', col: B31, eave: 11.6, winCol: W31, glass: '1d2328', puiH: 0,
  rows: [
    { y0: 1.0, y1: 3.1, cols: [1.5, 5.6], w: 1.3, rows: 3, paneO: { colour: W31 } },
    { y0: 4.2, y1: 6.5, cols: [1.5], w: 1.2, rows: 3, paneO: { colour: W31 } },
    { y0: 7.5, y1: 9.8, cols: [1.5], w: 1.2, rows: 3, paneO: { colour: W31 } },
    { y0: 4.2, y1: 6.5, cols: [5.6], w: 0.7, rows: 3, sill: false, paneO: { colour: W31 } },
  ],
  roof: { y0: 11.7, y1: 12.9, diep: 8, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    // erker (bay) met witte kozijnen over drie lagen, rechts
    for (const y of [4.0, 7.3, 10.2]) k.mat('pleister').block(c.s(3.0), y, 0, c.s(5.3), y + 0.18, WALL + 0.45, W31);
    for (const [y0, y1] of [[4.3, 6.6], [7.6, 9.9]]) {
      k.mat('baksteen').block(c.s(3.0), y0 - 0.2, 0, c.s(5.3), y1 + 0.2, WALL + 0.4, B31);
      k.pane(c.s(4.15), y0, y1, 1.9, { z: WALL + 0.41, colour: W31, glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.06 });
    }
    k.mat('pleister').block(c.L + 0.1, 3.4, 0, c.R - 0.1, 3.6, WALL + 0.9, W31); // luifel boven de pui
    k.mat('schrijnwerk').block(c.s(3.1), 0.2, WALL, c.s(5.0), 3.2, WALL + 0.06, W31); // pui-kozijn (glas)
    k.pane(c.s(4.05), 0.3, 3.1, 1.8, { z: WALL + 0.07, colour: W31, glass: '1d2328', cols: 2, rows: 2, frame: 0.07, depth: 0.06 });
  },
});

// ── Noorderhaven 29 (BAG 0014100010909382, 5,7 m, h 9,54; 1935): donkere geglazuurde tegels op de begane grond, rode baksteen erboven, witte kozijnen.
//    Kleur gemeten: dezelfde foto, baksteen vak 1930,40,90,160 --wb 1573,120,14,160 → #6d544c; tegelplint vak 1915,330,80,300 --wb → #4d4f51.
//    Alleen grazend gezien: alles geschat behalve materialen.
const g29 = gevel('0014100010909382', [-509.3, -117.2], [-504.2, -119.7]);
const B29 = '6d544c';
huis(k, {
  knoop: 'nh29-voor', W: g29.breedte, mat: 'baksteen', col: B29, eave: 8.5, winCol: W31, glass: '1d2328',
  rows: [
    { y0: 1.0, y1: 3.0, cols: [1.5, 4.2], w: 1.2, rows: 3, paneO: { colour: '3a3d40' } },
    { y0: 4.2, y1: 6.4, cols: [1.5, 4.2], w: 1.2, rows: 3, paneO: { colour: W31 } },
  ],
  roof: { y0: 8.6, y1: 9.6, diep: 7, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 3.6, WALL + 0.05, '4d4f51'); // donkere tegelplint (geglazuurd)
    k.mat('natuursteen').block(c.L - 0.03, 8.5, 0, c.R + 0.03, 8.75, WALL + 0.15, W31);
    k.mat('schrijnwerk').block(c.s(2.85) - 0.55, 0, WALL + 0.05, c.s(2.85) + 0.55, 2.6, WALL + 0.1, '2a2d30');
  },
});

// ── Noorderhaven 25 (BAG 0014100010935165 = 25 + 27-1…27-25, 6,8 m voorgevel, BAG h 21,84 = achterbouw): grijze pleister met boogramen op de begane grond, baksteen erboven.
//    Kleur: Mapillary 153171180110787 (2020-03-20, bewolkt, geen neutraal vak → geschat): pleister vak 1925,620,70,190 → #b7c3c8 (bluish door de bewolking: gebruikt #c9c9c4), baksteen (schaduw) vak 1580,130,110,130 → #4c3f3a.
//    Alleen grazend gezien en deels (±63°): assen en hoogte (14 m voor de voorbouw) geschat; achterbouw 27 en de uitbouwen (2,8 m en 1,8 m, 8 m dieper) niet gebakken.
const g25 = gevel('0014100010935165', [-500.3, -121.6], [-494.3, -124.7]);
const P25 = 'c9c9c4', B25 = '5a4a43';
huis(k, {
  knoop: 'nh25-voor', W: g25.breedte, mat: 'baksteen', col: B25, eave: 13.8, winCol: 'dcdcd6', glass: '1d2328',
  rows: [
    { y0: 4.3, y1: 6.7, cols: [1.5, 5.3], w: 1.3, rows: 4, paneO: { colour: 'dcdcd6' } },
    { y0: 7.9, y1: 10.2, cols: [1.5, 5.3], w: 1.3, rows: 4, paneO: { colour: 'dcdcd6' } },
    { y0: 11.3, y1: 13.2, cols: [1.5, 5.3], w: 1.3, rows: 3, paneO: { colour: 'dcdcd6' } },
  ],
  roof: { y0: 13.9, y1: 15.0, diep: 8, col: '5a5d62', uit: 0.2 },
  extra: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.9, WALL + 0.06, P25); // pleister begane grond
    for (const x of [1.5, 5.3]) k.pane(c.s(x), 0.5, 3.4, 1.3, { z: WALL + 0.07, colour: 'dcdcd6', glass: '1d2328', cols: 2, rows: 4, arched: 0.5, frame: 0.07, depth: 0.06 });
    k.mat('natuursteen').block(c.L - 0.03, 3.8, 0, c.R + 0.03, 4.05, WALL + 0.12, 'dcdcd6');
    k.mat('natuursteen').block(c.L - 0.05, 13.8, 0, c.R + 0.05, 14.1, WALL + 0.2, 'dcdcd6');
  },
});

// ── Noorderhaven 34 (BAG 0014100010942191, 12,8 m, h 11,25; 1643, rijksmonument 18594): vijf traveeën brede pilastergevel met geblokte kroonlijst en fors tympaan, bordes met ijzeren hek boven de deur (4e as).
//    Kleur gemeten: Commons 'Groningen Noorderhaven 34.jpg' (2010-09-30, CC BY-SA 3.0 nl, bewolkt), baksteen vak 905,930,100,250 → #6d5b56 (zonder wb: crème sokkels zijn niet neutraal, met wb wordt de tint roze); crème pilaster/sokkel vak 640,1210,120,100 → #d0d0c9.
//    Schuin gezien (±35°), maar volledig: assen, deur, hek en kroonlijst uit de foto, breedte 12,8 m = 5 × 2,56 m.
const g34 = gevel('0014100010942191', [-473.3, -70.2], [-484.1, -63.4]);
const B34 = '6d5b56', C34 = 'd0d0c9';
{
  const ctx = huis(k, {
    knoop: 'nh34-voor', W: g34.breedte, mat: 'baksteen', col: B34, eave: 9.6, winCol: C34, glass: '2a3236',
    rows: [
      { y0: 0.95, y1: 3.5, cols: [1.28, 3.84, 6.4, 11.52], w: 1.3, rows: 5, paneO: { colour: C34 } },
      { y0: 4.5, y1: 7.0, cols: [1.28, 3.84, 6.4, 8.96, 11.52], w: 1.3, rows: 5, paneO: { colour: C34 } },
      { y0: 8.0, y1: 9.1, cols: [1.28, 3.84, 6.4, 8.96, 11.52], w: 1.2, rows: 2, paneO: { colour: C34 } },
    ],
    roof: { y0: 9.7, y1: 11.3, diep: 10, col: '5a5d62', uit: 0.2 },
    extra: (c) => {
      for (let i = 0; i <= 5; i++) { // pilasters: crème sokkel en kapiteel, baksteen schacht
        const x = i * 2.56, x0 = Math.max(0, x - 0.3), x1 = Math.min(c.W, x + 0.3);
        k.mat('baksteen').block(c.s(x0), 1.0, WALL, c.s(x1), 9.1, WALL + 0.16, B34);
        k.mat('natuursteen').block(c.s(x0) - 0.05, 0, WALL, c.s(x1) + 0.05, 1.0, WALL + 0.22, C34);
        k.block(c.s(x0) - 0.05, 9.1, WALL, c.s(x1) + 0.05, 9.6, WALL + 0.24, C34);
      }
      // deur 4e as + bovenlicht
      k.mat('schrijnwerk').block(c.s(8.96) - 0.7, 0, WALL, c.s(8.96) + 0.7, 3.3, WALL + 0.07, C34);
      k.block(c.s(8.96) - 0.55, 0, WALL + 0.07, c.s(8.96) + 0.55, 2.45, WALL + 0.11, '1d2023');
      k.pane(c.s(8.96), 2.55, 3.25, 1.0, { z: WALL + 0.08, colour: C34, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
      // bordes met hek boven de deur
      k.mat('natuursteen').block(c.s(8.96) - 1.2, 3.55, 0, c.s(8.96) + 1.2, 3.8, WALL + 1.0, C34);
      k.mat('ijzer'); for (let x = -1.15; x <= 1.15; x += 0.18) k.block(c.s(8.96 + x) - 0.015, 3.8, WALL + 0.96, c.s(8.96 + x) + 0.015, 4.55, WALL + 0.99, '1d1f22');
      k.block(c.s(8.96) - 1.2, 4.5, WALL + 0.95, c.s(8.96) + 1.2, 4.56, WALL + 1.0, '1d1f22');
      // geblokte kroonlijst en tympaan over de middelste vier traveeën
      k.mat('pleister').block(c.L - 0.12, 9.6, 0, c.R + 0.12, 10.0, WALL + 0.42, C34);
      k.slab([[c.s(1.0), 10.0], [c.s(6.4), 11.6], [c.s(11.8), 10.0]], WALL, WALL + 0.3, C34);
    },
  });
}

// ── Noorderhaven 36 (BAG 0014100010907034, 5,4 m, h 9,57; RCE 18595 'smal pand met verdieping onder zadeldak tegen puntgevel'): rode baksteen, puntgevel, twee lagen met witte kozijnen, zwarte deur rechts met rijk bovenlicht.
//    Kleur gemeten: Commons 'Groningen Noorderhaven 36.jpg' (2010-09-30, CC BY-SA 3.0 nl, zon met lensflare), baksteen vak 516,1700,110,180 --zon --wb 160,2030,200,120 (witte sokkel van nr. 34 in dezelfde zon, neutraal #cecfca) → #6d5559.
//    Frontaal-schuin gezien: assen 1,45 / 3,3 / 4,9 m, deur rechts; gevelvorm uit de foto, hoogtes uit BAG.
const g36 = gevel('0014100010907034', [-488.6, -60.3], [-484, -63.2]);
const B36 = '6d5559', W36 = 'cfd0cb';
{
  const c = huis(k, {
    knoop: 'nh36-voor', W: g36.breedte, mat: 'baksteen', col: B36, eave: 7.3, winCol: W36, glass: '1d2328',
    rows: [
      { y0: 0.9, y1: 3.2, cols: [1.45, 3.3], w: 1.1, rows: 4, paneO: { colour: W36 } },
      { y0: 4.1, y1: 6.5, cols: [1.45, 3.3, 4.7], w: 1.0, rows: 4, paneO: { colour: W36 } },
    ],
    extra: (c) => {
      punt(c, 7.3, 10.2, B36);
      k.pane(c.s(2.7), 7.6, 8.9, 0.8, { z: WALL - 0.06, colour: W36, glass: '1d2328', cols: 1, rows: 3, frame: 0.06, depth: 0.06 });
      k.mat('schrijnwerk').block(c.s(4.7) - 0.6, 0, WALL, c.s(4.7) + 0.6, 3.6, WALL + 0.06, W36);
      k.block(c.s(4.7) - 0.45, 0, WALL + 0.06, c.s(4.7) + 0.45, 2.7, WALL + 0.1, '1d2023');
      k.pane(c.s(4.7), 2.85, 3.5, 0.8, { z: WALL + 0.07, colour: W36, glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
      k.mat('natuursteen').block(c.L, 3.95, 0, c.R, 4.05, WALL + 0.04, W36); // bandje
    },
  });
}

// ── Noorderhaven 38 (BAG 0014100040038459, 6,2 m, h 10,1; 1650 in BAG, gevel ±1890 door de banden): oranjebruine baksteen met witte banden en boogvormige strekken, drie lagen, platte witte kroonlijst met tandjes en leien pyramidedak, zwarte deur links.
//    Kleur gemeten: Commons 'Groningen - Noorderhaven 38.jpg' (2017, CC BY-SA 4.0, frontaal, scherp): baksteen vak 1480,2070,85,220 --wb 1480,1835,85,30 (witte band, neutraal) → #8c6038 (zonder wb #906035; op de foto van 36 oogt dezelfde muur roder: één frontale bron, niet bijgesteld); witte band → #c7c1b9.
//    Frontaal gezien: assen 1,06 / 3,0 / 4,87 m uit de foto (81 px/m), hoogtes uit de foto.
const g38 = gevel('0014100040038459', [-493.9, -57], [-488.6, -60.3]);
const B38 = '8c6038', W38 = 'c7c1b9', K38 = '23282d';
huis(k, {
  knoop: 'nh38-voor', W: g38.breedte, mat: 'baksteen', col: B38, eave: 8.45, winCol: K38, glass: '1d2328',
  rows: [
    { y0: 0.8, y1: 3.05, cols: [3.0, 4.87], w: 1.2, rows: 3, paneO: { colour: K38 } },
    { y0: 4.05, y1: 6.1, cols: [1.0, 3.0, 4.85], w: 1.15, rows: 3, paneO: { colour: K38 } },
    { y0: 7.0, y1: 7.6, cols: [1.0, 3.0, 4.85], w: 1.2, rows: 1, paneO: { colour: K38 } },
  ],
  cornice: { y: 8.45, col: 'e3e0da', big: 1.5 },
  roof: { y0: 9.9, y1: 11.2, diep: 6, col: '3c4044', uit: 0.3 },
  extra: (c) => {
    bandjes(c, [0.6, 3.1, 3.85, 6.15, 6.85, 7.65], W38);
    k.mat('schrijnwerk').block(c.s(1.0) - 0.62, 0, WALL, c.s(1.0) + 0.62, 3.6, WALL + 0.06, 'e3e0da');
    k.block(c.s(1.0) - 0.5, 0, WALL + 0.06, c.s(1.0) + 0.5, 2.7, WALL + 0.1, '15181a');
    k.pane(c.s(1.0), 2.8, 3.5, 0.9, { z: WALL + 0.07, colour: 'e3e0da', glass: '1d2328', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen'); for (const x of [1.0, 3.0, 4.85]) for (const y of [6.15, 3.1]) k.block(c.s(x) - 0.75, y, 0, c.s(x) + 0.75, y + 0.12, WALL + 0.05, W38);
  },
});

const delen = [
  { knoop: 'nh31-voor', bag: '0014100010907092', gevel: g31 },
  { knoop: 'nh29-voor', bag: '0014100010909382', gevel: g29 },
  { knoop: 'nh25-voor', bag: '0014100010935165', gevel: g25 },
  { knoop: 'nh34-voor', bag: '0014100010942191', gevel: g34 },
  { knoop: 'nh36-voor', bag: '0014100010907034', gevel: g36 },
  { knoop: 'nh38-voor', bag: '0014100040038459', gevel: g38 },
];
save('noorderhaven-5', k, delen, { bron: 'docs/panden/noorderhaven-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
