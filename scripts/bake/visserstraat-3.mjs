// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Visserstraat, plak 3 (westelijk stuk): noordwand (oneven, gevels kijken naar het zuiden, links = oost): 37, 41; zuidwand (even, gevels kijken naar
// het noordnoordwesten, links = west... gezien vanaf de straat): 54, 52, 50 (Zeylsgasthuis) en het lange bakstenen blok BAG 0014100010935109 (noordwand).
// Zie docs/panden/visserstraat-3.md voor bronnen, gemeten kleuren en gezien/geschat. Bakken: node scripts/bake/visserstraat-3.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Visserstraat 37 (BAG 0014100010942217, 5,10 m, h 6,05; 1650, gemeentelijk monument): laag wit gepleisterd huis met hals-/trapgevel. Alleen schuin gezien
//    (Mapillary 2512537415558229, 2020-03-20): kleur, vorm van de top en raamverdeling GESCHAT. ──
const g37 = gevel('0014100010942217', [-433.7, -12.9], [-438.2, -10.5]);
huis(k, {
  knoop: 'v37-voor', W: g37.breedte, mat: 'pleister', col: 'e4ddd0', eave: 3.7, winCol: '2d3a3c', glass: '1f282c', sillCol: 'a5a3a0',
  top: { kind: 'hals', x0: 0.3, x1: g37.breedte - 0.3, top: 6.3, neck: 2.6, cap: 0.6, col: 'e4ddd0' },
  rows: [
    { y0: 0.9, y1: 2.9, cols: [1.2], w: 1.0, rows: 3, paneO: { colour: '2d3a3c' } },
    { y0: 4.0, y1: 5.6, cols: [2.55], w: 0.9, rows: 3, paneO: { colour: '2d3a3c' } },
  ],
  roof: { y0: 3.8, y1: 6.0, diep: 6, col: '5b4e47', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk');
    k.pane(c.s(3.9), 0.1, 3.2, 0.95, { z: WALL - 0.05, colour: '2d3a3c', glass: '2a2f2c', frame: 0.09, panel: 1.3, panelColour: '2d3a3c', transom: 2.4 });
  },
});

// ── Visserstraat 41-4/43 (BAG 0014100010916341, 6,13 m, h 8,37; 1880, gemeentelijk monument, eclecticisme): bakstenen gevel met drie hoge smalle ramen per laag
//    met witte omlijsting en cassetteringen, crème kroonlijst, donkere begane grond. Schuin gezien (Mapillary 217091653265106, 2020-05-23).
//    Baksteen: vak 600,70,45,140 `--zon` → #826262 (geen wit anker: geschat). Maten en ramen GESCHAT. ──
const g41 = gevel('0014100010916341', [-452.6, -2.9], [-458.1, -0.2]);
huis(k, {
  knoop: 'v41-voor', W: g41.breedte, mat: 'baksteen', col: '826262', eave: 7.7, winCol: 'e8e4d6', glass: '1f282c', sillCol: 'c9c4b6',
  rows: [
    { y0: 3.3, y1: 5.3, cols: [1.05, 3.07, 5.1], w: 0.85, rows: 3, paneO: { colour: 'e8e4d6' } },
    { y0: 5.95, y1: 7.35, cols: [1.05, 3.07, 5.1], w: 0.85, arch: 0.35, rows: 3, paneO: { colour: 'e8e4d6', arched: 0.35 } },
  ],
  puiH: 2.8,
  pui: (c) => {
    k.mat('schrijnwerk');
    k.pane(c.s(1.6), 0.5, 2.7, 2.0, { z: WALL - 0.04, colour: '3a3532', glass: '1f282c', cols: 2, rows: 1, frame: 0.08 });
    k.pane(c.s(4.7), 0.12, 2.75, 1.1, { z: WALL - 0.04, colour: '3a3532', glass: '1b1c1d', frame: 0.1, panel: 1.5, panelColour: '3a3532', transom: 2.1 });
  },
  cornice: { y: 7.7, col: 'e8e4d6', big: 1.3 },
  roof: { y0: 7.8, y1: 9.3, diep: 6, col: '4a423e', uit: 0.2 },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.02, 2.8, 0, c.R + 0.02, 3.05, WALL + 0.06, 'e8e4d6'); // band boven de begane grond
  },
});

// ── Visserstraat 50 (BAG 0014100010921052, 11,92 m; 1650, rijksmonument 18730, Zeylsgasthuis): donkere baksteen, links een laag deel (drie raampjes en deur) en
//    rechts de klokgevel met twee lagen ramen, een raam in de hals, en twee gele rococo-cartouches met opschrift; okergele kozijnen, grijsblauwe dorpels.
//    Gezien: Commons 'Groningen Visserstraat 50 RM.jpg' (2013-09-08, CC BY-SA 3.0, pageid 28208604, schuin) en 11918508. Hoogtes geschat (BAG-hoogte 5,87 m is
//    de goot; de geveltop ligt rond 9,8 m). Baksteen gemeten: vak 905,1300,70,250 `--schaduw --wit 1758,2000,25,450` (witte stijl garagepoort, zelfde schaduw)
//    → #ac897e. Geel van de kozijnen klemde (LET OP) → GESCHAT #d9b872. ──
const g50 = gevel('0014100010921052', [-471.6, 14.5], [-461.3, 8.5]);
{
  const W = g50.breedte, BR = 'ac897e', GE = 'd9b872', GL = '1f262c';
  huis(k, {
    knoop: 'v50-voor', W, mat: 'baksteen', col: BR, eave: 6.4, winCol: GE, glass: GL, sillCol: '7f8a9a',
    // lager deel links (x 0..3,5): eave 3,1; hoge deel rechts: klokgevel
    zones: [{ x0: 0, x1: 3.5, col: BR, eave: 3.1 }, { x0: 3.5, x1: W, col: BR, eave: 6.4 }],
    top: { kind: 'klok', x0: 3.5, x1: W, top: 9.8, neck: 2.2, waist: 1.6, cap: 0.5, col: BR },
    rows: [
      { y0: 0.95, y1: 2.5, cols: [0.7, 1.6, 2.6], w: 0.55, rows: 3, paneO: { colour: GE } },
      { y0: 0.95, y1: 2.9, cols: [5.8, 7.9], w: 0.95, rows: 4, paneO: { colour: GE } },
      { y0: 0.95, y1: 3.0, cols: [10.3], w: 1.4, rows: 4, paneO: { colour: GE } },
      { y0: 3.6, y1: 5.6, cols: [5.8, 7.9], w: 0.95, rows: 4, paneO: { colour: GE } },
      { y0: 7.0, y1: 8.7, cols: [6.85], w: 0.9, rows: 3, paneO: { colour: GE } },
    ],
    pui: (c) => {
      k.mat('schrijnwerk');
      k.pane(c.s(3.95), 0.12, 2.7, 0.8, { z: WALL - 0.04, colour: GE, glass: '1b1c1d', frame: 0.08, panel: 1.3, panelColour: '1b2a26', transom: 2.1 });
    },
    extra: (c) => {
      k.mat('pleister');
      k.block(c.s(9.2), 4.0, 0, c.s(11.1), 6.1, WALL + 0.08, GE); // cartouche rechts (opschrift 1668, vereenvoudigd tot ovaal blok)
      k.block(c.s(3.25), 1.9, 0, c.s(3.95), 3.0, WALL + 0.06, GE); // klein cartouche links
      k.mat('natuursteen').block(c.L - 0.03, 0, 0, c.R + 0.03, 0.2, WALL + 0.04, '55524d');
      roofBack(k, c.s(3.5), c.R - 0.05, 6.5, 9.0, 8, 'b86a44', { uit: 0.2 }); // dak achter de klokgevel
      roofBack(k, c.L + 0.05, c.s(3.5), 3.2, 4.6, 8, 'b86a44', { uit: 0.25 }); // dak van het lage deel
    },
  });
}

// ── Visserstraat 52 (BAG 0014100010935133, 4,92 m, h 5,96; 1850, rijksmonument 18731): laag baksteenhuis met zadeldak, links grijze garagedeuren, deur met zijraam
//    en twee ramen met crème omlijsting, crème goot/kroonlijst. Gezien: Commons 'Groningen Visserstraat 52-54.jpg' (2013-09-08, CC BY-SA 3.0, pageid 28208590). ──
const g52 = gevel('0014100010935133', [-477.3, 17.6], [-472.9, 15.4]);
{
  const BR = 'b99c90', CR = 'dcc3a4', GL = '202528';
  huis(k, {
    knoop: 'v52-voor', W: g52.breedte, mat: 'baksteen', col: BR, eave: 3.65, winCol: CR, glass: GL, sillCol: '8a8680',
    rows: [
      { y0: 0.75, y1: 2.95, cols: [2.55], w: 0.62, rows: 4, paneO: { colour: CR } },
      { y0: 0.75, y1: 2.95, cols: [3.7], w: 0.8, rows: 4, paneO: { colour: CR } },
    ],
    pui: (c) => {
      k.mat('schrijnwerk');
      k.pane(c.s(1.5), 0.1, 2.95, 0.75, { z: WALL - 0.04, colour: CR, glass: '2b3a35', frame: 0.07, panel: 1.2, panelColour: '2b3a35', transom: 2.2 });
      k.block(c.s(0.0), 0.0, 0.0, c.s(1.0), 2.5, WALL + 0.05, '8d8a84'); // grijze garagedeuren
    },
    cornice: { y: 3.65, col: CR, big: 1.0 },
    roof: { y0: 3.75, y1: 6.0, diep: 6, col: '3a3c36', uit: 0.3 },
  });
}

// ── Visserstraat 54 (BAG 0014100010907025, 5,19 m, h 6,52; 1850, rijksmonument 18732): bakstenen huis met trapgeveltje boven de middenas, twee grote ramen en een zwarte
//    deur met bovenlicht in crème omlijsting rechts (huisnummerbordje 54), crème kroonlijst rechts. Gezien: dezelfde Commons-foto (frontaal, pageid 28208590). Baksteen: vak 1010,1250,35,380
//    `--schaduw --wit 862,1250,22,250` (crème kozijnstijl in zelfde schaduw; kozijn is crème, geen zuiver wit → hex mogelijk iets te licht) → #b99c90; crème lijst vak 1300,960,200,40 → #dcc3a4. ──
const g54 = gevel('0014100010907025', [-481.9, 20], [-477.3, 17.6]);
{
  const BR = 'b99c90', CR = 'dcc3a4', GL = '202528';
  huis(k, {
    knoop: 'v54-voor', W: g54.breedte, mat: 'baksteen', col: BR, eave: 3.9, winCol: CR, glass: GL, sillCol: '8a8680',
    top: { kind: 'trap', x0: 0.2, x1: 3.3, top: 6.9, neck: 0.9, steps: 2, col: BR },
    rows: [
      { y0: 0.75, y1: 3.1, cols: [0.85, 2.3], w: 0.95, rows: 4, paneO: { colour: CR } },
      { y0: 4.4, y1: 6.1, cols: [1.6], w: 0.95, rows: 3, paneO: { colour: CR } },
    ],
    pui: (c) => {
      k.mat('schrijnwerk');
      k.pane(c.s(4.2), 0.1, 3.3, 1.2, { z: WALL - 0.04, colour: CR, glass: '25302c', frame: 0.1, panel: 1.5, panelColour: '1b2a26', transom: 2.5 });
    },
    extra: (c) => {
      k.mat('pleister').block(c.s(3.3) - 0.02, 3.7, 0, c.R + 0.1, 4.0, WALL + 0.35, CR); // kroonlijst rechts
      k.block(c.L - 0.03, 3.4, 0, c.s(3.3), 3.6, WALL + 0.14, CR); // goot links
    },
    roof: { y0: 3.95, y1: 6.2, diep: 6, col: '3a3c36', uit: 0.25 },
  });
}

// ── BAG 0014100010935109 (adres niet in de BAG-cache/OSM; 21,73 m, h 8,06; 1915): lang bakstenen blok aan de noordwand, twee lagen, negen assen met witte
//    omlijste ramen, zwarte tegelplint, kroonlijst met consoles. Gezien schuin (Mapillary 289911319422027 bewolkt, 160191292720842, 2020-05-23/24): assen en aantallen GESCHAT.
//    Baksteen: bewolkte foto, vak 405,500,60,90 `--bewolkt` → #695951 (geschat); schaduw-/zonmeting met wit anker onbetrouwbaar (kozijn te donker). ──
const gX = gevel('0014100010935109', [-470.7, 5.8], [-490.1, 15.6]);
{
  const BR = '695951', WH = 'e8e6dd', cols = Array.from({ length: 9 }, (_, i) => 1.4 + i * 2.35);
  huis(k, {
    knoop: 'vx-voor', W: gX.breedte, mat: 'baksteen', col: BR, eave: 7.2, winCol: WH, glass: '1f282c', sillCol: 'c9c4b6',
    rows: [
      { y0: 1.35, y1: 3.4, cols, w: 0.95, rows: 4, paneO: { colour: WH } },
      { y0: 4.6, y1: 6.5, cols, w: 0.95, rows: 4, paneO: { colour: WH } },
    ],
    cornice: { y: 7.2, col: WH, big: 1.0 },
    roof: { y0: 7.3, y1: 8.4, diep: 7, col: '3a3532', uit: 0.15 },
    extra: (c) => {
      k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 1.1, WALL + 0.04, '1d1d20'); // zwarte tegelplint
      k.mat('pleister');
      for (const x of cols) k.block(c.s(x) - 1.15, 6.7, 0, c.s(x) - 0.95, 7.2, WALL + 0.15, WH); // consoles onder de kroonlijst
    },
  });
}

save('visserstraat-3', k, [
  { knoop: 'v37-voor', bag: '0014100010942217', gevel: g37 },
  { knoop: 'v41-voor', bag: '0014100010916341', gevel: g41 },
  { knoop: 'v50-voor', bag: '0014100010921052', gevel: g50 },
  { knoop: 'v52-voor', bag: '0014100010935133', gevel: g52 },
  { knoop: 'v54-voor', bag: '0014100010907025', gevel: g54 },
  { knoop: 'vx-voor', bag: '0014100010935109', gevel: gX },
], { bron: 'docs/panden/visserstraat-3.md', append: true });
for (const [n, g] of Object.entries({ g37, g41, g50, g52, g54, gX })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
