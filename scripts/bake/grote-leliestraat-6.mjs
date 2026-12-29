// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Leliestraat, plak 6: Grote Leliestraat 34 (gasthuisgevel: 34-3/34-5 en 34-9/34-15 met poort) en nr. 31 (wit modern huis).
// Bakken: node scripts/bake/grote-leliestraat-6.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/grote-leliestraat-6.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
// Alles schuin gezien (smalle steeg, Mapillary 2018-09-04, GoPro): indeling uit asverhoudingen, maten uit raamhoogte ± 2,4 m.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328', WIT = 'e6e3da';

// ── Grote Leliestraat 34-3/34-5 (BAG 0014100010932313, 10,0 m): lange gevel van donkere baksteen, vijf hoge segmentboogramen met wit omlijst kozijn
//    (zwarte ruitenramen), grijze plint, witte kroonlijst. Gezien op Mapillary 906036030244534 en 1396138807428066 (2018-09-04, vanaf de hoek, ± 10° van de gevelvlak).
//    Kleur GESCHAT (#686059 = gemeten donkere baksteen van GL 4 in dezelfde straat/rit, grote-leliestraat-1.md): eigen meting 1396138807428066, vak 290,150,130,420 --schaduw --wit 205,60,50,480
//    (raw anker #6f6a6a, L 0,53) gaf #b9a8a7 = roze/lila in het spel, terwijl de baksteen op de foto donkerbruin is → anker te donker, meting verworpen (zie doc).
const BRICK = '686059', PLINT = '77787a';
const g3 = gevel('0014100010932313', [-544.2, -217.7], [-552.7, -212.3]);
const gevelRij = (g, knoop, cols, extra) => huis(k, {
  knoop, W: g.breedte, mat: 'baksteen', col: BRICK, eave: 4.3, winCol: '27292b', sillCol: WIT, glass: GLAS,
  rows: [{ y0: 1.15, y1: 3.65, cols, w: 1.15, rows: 4, arch: 0.45, paneO: { colour: '27292b', cols: 2, frame: 0.06 } }],
  cornice: { y: 4.3, col: WIT, big: 0.9 },
  roof: { y0: 4.4, y1: 5.45, diep: 5, col: '4a4540', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.85, WALL + 0.04, PLINT); // plint
    k.mat('pleister');
    for (const u of cols) { // witte omlijsting: stijlen + latei
      k.block(c.s(u) - 0.69, 1.1, WALL, c.s(u) - 0.57, 3.55, WALL + 0.04, WIT); k.block(c.s(u) + 0.57, 1.1, WALL, c.s(u) + 0.69, 3.55, WALL + 0.04, WIT);
      k.block(c.s(u) - 0.69, 3.6, WALL, c.s(u) + 0.69, 3.8, WALL + 0.05, WIT);
    }
    extra?.(c);
  },
});
gevelRij(g3, 'gl6-34-3-voor', [1.0, 3.0, 5.0, 7.0, 9.0]);

// ── Grote Leliestraat 34-9/34-15 (BAG 0014100010960219, 8,5 m): zelfde gevel met de poort naar het hofje links (wit omlijste rondboog met smeedijzeren hekwerk), daarnaast ramen.
//    Gezien op Mapillary 941113206706348, 549301539392948 en 285539059968934 (schuin, ± 25°). Kleur: zelfde baksteen als 34-3 (zelfde gevel, zelfde foto's; geschat voor dit deel).
const g15 = gevel('0014100010960219', [-535.2, -223.4], [-542.4, -218.8]);
huis(k, {
  knoop: 'gl6-34-15-voor', W: g15.breedte, mat: 'baksteen', col: BRICK, eave: 4.3, winCol: '27292b', sillCol: WIT, glass: GLAS,
  rows: [
    { y0: 0, y1: 4.0, cols: [1.85], w: 2.9, arch: 1.3, sill: false, paneO: { colour: '202225', glass: '101214', cols: 5, rows: 6, frame: 0.05 } }, // poort met hekwerk
    { y0: 1.15, y1: 3.65, cols: [4.55, 6.45], w: 1.15, rows: 4, arch: 0.45, paneO: { colour: '27292b', cols: 2, frame: 0.06 } },
  ],
  cornice: { y: 4.3, col: WIT, big: 0.9 },
  roof: { y0: 4.4, y1: 5.4, diep: 5, col: '4a4540', uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 3.5, 0, 0, c.R - 0.01, 0.85, WALL + 0.04, PLINT);
    k.mat('pleister');
    k.block(c.L + 0.05, 0, WALL, c.L + 0.45, 4.1, WALL + 0.12, WIT); k.block(c.L + 3.25, 0, WALL, c.L + 3.65, 4.1, WALL + 0.12, WIT); // pilasters
    k.block(c.L + 0.05, 4.0, WALL, c.L + 3.65, 4.25, WALL + 0.12, WIT); // kroon boven de poort
    for (const u of [4.55, 6.45]) {
      k.block(c.s(u) - 0.69, 1.1, WALL, c.s(u) - 0.57, 3.55, WALL + 0.04, WIT); k.block(c.s(u) + 0.57, 1.1, WALL, c.s(u) + 0.69, 3.55, WALL + 0.04, WIT);
      k.block(c.s(u) - 0.69, 3.6, WALL, c.s(u) + 0.69, 3.8, WALL + 0.05, WIT);
    }
  },
});

// ── Grote Leliestraat 31 (BAG 0014100010928155, 11,3 m): wit gepleisterd modern huis (twee lagen, plat dak): links een witte wand met deur en klein raam, rechts twee grote
//    grijs omkaderde raampartijen over beide lagen. Gezien op Mapillary 473177920594417 (2018-09-04, zon op de gevel, ± 20 m, ± 35° schuin). Wit overbelicht (68 % ≥ 250) → kleur geschat (#e9e6dc),
//    kozijnen geschat (#3d4448). Dakhoogte: BAG 5,2 m, op de foto gelijk aan de bovenrand van het BAG-blok.
const g31 = gevel('0014100010928155', [-554.5, -224.5], [-545.0, -230.6]);
huis(k, {
  knoop: 'gl6-31-voor', W: g31.breedte, mat: 'pleister', col: 'e9e6dc', eave: 5.3, winCol: '3d4448', sillCol: 'cfcdc4', glass: GLAS,
  rows: [
    { y0: 0, y1: 2.3, cols: [1.3], w: 1.0, sill: false, paneO: { colour: '3d4448', cols: 1, rows: 1, panel: 2.0, panelColour: '4a5256', transom: 2.1, frame: 0.07 } }, // voordeur
    { y0: 3.5, y1: 4.7, cols: [2.9], w: 0.9, rows: 3, paneO: { colour: '3d4448', cols: 1 } }, // klein raam boven
    { y0: 0.9, y1: 2.7, cols: [6.5, 9.2], w: 2.4, rows: 4, paneO: { colour: '3d4448', cols: 3, frame: 0.08 } }, // glaspartij beneden
    { y0: 3.3, y1: 4.9, cols: [6.5, 9.2], w: 2.4, rows: 3, paneO: { colour: '3d4448', cols: 3, frame: 0.08 } }, // glaspartij boven
  ],
  cornice: { y: 5.3, col: 'cfcdc4', big: 0.5 },
  roof: { y0: 5.35, y1: 5.5, diep: 6, col: '55524d', uit: 0.1 },
  extra: (c) => { k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.3, WALL + 0.03, '8a8a86'); }, // plint (geschat)
});

const delen = [
  { knoop: 'gl6-34-3-voor', bag: '0014100010932313', gevel: g3 },
  { knoop: 'gl6-34-15-voor', bag: '0014100010960219', gevel: g15 },
  { knoop: 'gl6-31-voor', bag: '0014100010928155', gevel: g31 },
];
save('grote-leliestraat-6', k, delen, { bron: 'docs/panden/grote-leliestraat-6.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
