// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Ganzevoortsingel, plak 2: nr. 4 en nr. 6 (6a). Noordoostwand, gevels kijken naar het noordoosten; links = zuidoost.
// Bakken: node scripts/bake/ganzevoortsingel-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/ganzevoortsingel-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// Gemeten (Mapillary 517491996283484, 2020-05-25 16:32, schaduwgevel op zonnige foto): baksteen vak 1370,420,60,240 en 765,420,35,250 --schaduw --wit 1092,380,24,320 (wit kozijn in dezelfde schaduw, anker #a3a29f)
// → #af8c74 / #b39881 (gemiddeld #b08f78); plint vak 1000,770,250,60 → #816f60; deur vak 1650,560,100,220 → #393835; kozijnen = wit anker (#efece4).
const BRICK = 'b08f78', PLINT = '816f60', WIT = 'efece4', DEUR = '393835', GLAS = '1d2328', DAK = '4d4a4a';

/** Deureenheid met wit middenstijl, zwarte dubbele deur en tweedelig bovenlicht (foto's 517/285). */
const deur = (c, x, w = 1.4) => {
  k.mat('schrijnwerk');
  k.block(c.s(x) - w / 2 - 0.1, 0, WALL, c.s(x) - w / 2, 3.15, WALL + 0.08, WIT); // omlijsting links
  k.block(c.s(x) + w / 2, 0, WALL, c.s(x) + w / 2 + 0.1, 3.15, WALL + 0.08, WIT);
  k.block(c.s(x) - w / 2, 2.98, WALL, c.s(x) + w / 2, 3.15, WALL + 0.08, WIT);
  k.block(c.s(x) - 0.06, 0, WALL, c.s(x) + 0.06, 2.98, WALL + 0.12, WIT); // middenstijl
  k.block(c.s(x) - w / 2, 0, WALL, c.s(x) - 0.06, 2.45, WALL + 0.05, DEUR); // deurbladen
  k.block(c.s(x) + 0.06, 0, WALL, c.s(x) + w / 2, 2.45, WALL + 0.05, DEUR);
  k.block(c.s(x) - w / 2, 2.45, WALL, c.s(x) + w / 2, 2.55, WALL + 0.07, WIT); // kalf
  k.mat('glas').add([[c.s(x) - w / 2 + 0.02, 2.55, WALL + 0.02], [c.s(x) - 0.07, 2.55, WALL + 0.02], [c.s(x) - 0.07, 2.98, WALL + 0.02], [c.s(x) - w / 2 + 0.02, 2.98, WALL + 0.02]], [[0, 1, 2, 3]], GLAS);
  k.add([[c.s(x) + 0.07, 2.55, WALL + 0.02], [c.s(x) + w / 2 - 0.02, 2.55, WALL + 0.02], [c.s(x) + w / 2 - 0.02, 2.98, WALL + 0.02], [c.s(x) + 0.07, 2.98, WALL + 0.02]], [[0, 1, 2, 3]], GLAS);
};
/** Witte kalkstenen band / consoles / zwarte plint van de straatgevel. */
const lijsten = (c, consoles) => {
  k.mat('pleister');
  for (const y of [3.2, 6.3]) k.block(c.L, y, 0, c.R, y + 0.14, WALL + 0.05, WIT); // kopbanden boven de ramen
  k.block(c.L, 2.4, 0, c.s(3.3), 2.52, WALL + 0.04, WIT);   // kruisbandje van de beganegrondramen
  for (const x of consoles) k.block(c.s(x) - 0.15, 3.5, WALL, c.s(x) + 0.15, 3.98, WALL + 0.1, WIT); // witte consoles tussen de lagen
  k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.5, WALL + 0.04, PLINT);
};

// ── Ganzevoortsingel 4 (BAG 0014100010937300, 5,28 m, BAG h 9,11): rode baksteen, begane grond een vierkant raam (links) en een boograam met witte kozijnen, rechts dubbele zwarte deur met bovenlicht en witte middenstijl; erboven drie hoge witte ramen; witte consoles en banden.
//    Frontaal gezien (foto 517, 212 px/m aan de gevel; foto 285 als controle op de assen): ramen 0,85 / 2,28 m, deur 4,08 m.
const g4 = gevel('0014100010937300', [-320, 600.4], [-324.8, 598.2]);
huis(k, {
  knoop: 'gz4-voor', W: g4.breedte, mat: 'baksteen', col: BRICK, eave: 7.1, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.55, y1: 3.15, cols: [0.85], w: 1.08, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 0.55, y1: 3.2, cols: [2.3], w: 1.22, arch: 0.35, rows: 4, paneO: { colour: WIT, arched: 0.35 } },
    { y0: 4.3, y1: 6.3, cols: [1.31, 2.69, 4.36], w: 1.25, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 7.15, y1: 9.0, diep: 9, col: DAK, uit: 0.25 },
  extra: (c) => { deur(c, 4.08); lijsten(c, [1.03, 2.47, 4.17]); },
});

// ── Ganzevoortsingel 6/6a (BAG 0014100010927687, 5,24 m, BAG h 8,94): zusterpand van nr. 4 (zelfde baksteen en witte lijsten): twee boograamen op de begane grond, rechts deur met witte middenstijl, boven drie hoge ramen.
//    Foto 285 (frontaal, ≈119 px/m): ramen 0,76 / 2,41 m, deur 4,08 m; de rechterdeur is door klimop deels bedekt (deurblad geschat).
const g6 = gevel('0014100010927687', [-324.8, 598.2], [-329.1, 595.2]);
huis(k, {
  knoop: 'gz6-voor', W: g6.breedte, mat: 'baksteen', col: BRICK, eave: 7.0, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 0.55, y1: 3.2, cols: [0.76, 2.41], w: 1.2, arch: 0.35, rows: 4, paneO: { colour: WIT, arched: 0.35 } },
    { y0: 4.3, y1: 6.3, cols: [0.9, 2.46, 4.16], w: 1.2, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 7.05, y1: 8.85, diep: 9, col: DAK, uit: 0.25 },
  extra: (c) => { deur(c, 4.08, 1.3); lijsten(c, [0.84, 2.44, 4.2]); },
});

const delen = [
  { knoop: 'gz4-voor', bag: '0014100010937300', gevel: g4 },
  { knoop: 'gz6-voor', bag: '0014100010927687', gevel: g6 },
];
save('ganzevoortsingel-2', k, delen, { bron: 'docs/panden/ganzevoortsingel-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
