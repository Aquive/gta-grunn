// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 3 (zuidwand, gevels kijken naar het noorden; links gezien vanaf de straat = oost): 136, 134, 132, 130, 128, 122.
// Bakken: node scripts/bake/gedempte-zuiderdiep-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gedempte-zuiderdiep-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links = oostrand), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;
const DAK = '4a4b50', ZWART = '1d2328';
/** Donkere achterwand in een puigat (anders zie je de BAG-schil). */
const achter = (c, h, col = '1c1a18') => k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, h, WALL - 0.1, col);

/** Dakkapel op het dakvlak: wangen en front in `col`, raam erin, kapje. */
const kapel = (c, x, y0, y1, w, col, frame, glass, dak, { diep = 0 } = {}) => {
  k.mat('pleister').block(c.s(x) - w / 2 - 0.12, y0, diep, c.s(x) + w / 2 + 0.12, y1, WALL + 0.12, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.25, w, { z: WALL + 0.13, colour: frame, glass, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('dak').block(c.s(x) - w / 2 - 0.2, y1, diep, c.s(x) + w / 2 + 0.2, y1 + 0.16, WALL + 0.3, dak);
};

// ── Gedempte Zuiderdiep 136 (BAG 0014100010913503, 5,4 m, BAG h 5,6; 1650, gemeentelijk monument): laag grijs gepleisterd huis, boogdeur links (donker) en boograam rechts met witte krullijsten (schelp boven de deur), witte kroonlijst, daarboven een klokgevel met witte oren.
//    Kleur gemeten: Mapillary 503478530700216 (2020-06-26 08:53, zon van achter, lensflare; schaduwgevel) vak 1883,680,80,150 --schaduw → #7f8086 (geen wb: geen neutraal vak in dezelfde schaduw).
//    Schuin gezien (±45°), alleen de westhelft; deur/raamverdeling, hoogtes en klokgevel geschat. ──
const g136 = gevel('0014100010913503', [-231.1, 546.5], [-236.4, 545.3]);
const GR136 = '7f8086', WIT = 'e9e6dd';
huis(k, {
  knoop: 'zd136-voor', W: g136.breedte, mat: 'pleister', col: GR136, eave: 3.6, winCol: WIT, glass: ZWART,
  top: { kind: 'klok', top: 5.7, neck: 1.7, waist: 1.0, col: GR136 },
  rows: [
    { y0: 0.5, y1: 2.9, cols: [4.0], w: 1.0, arch: 0.4, rows: 4, paneO: { colour: WIT, arched: 0.4 } },
    { y0: 4.1, y1: 5.1, cols: [2.7], w: 0.7, rows: 2, paneO: { colour: WIT, cols: 1 }, sill: false },
  ],
  roof: { y0: 3.7, y1: 5.5, diep: 6, col: DAK, uit: 0.2 },
  extra: (c) => {
    k.mat('pleister');
    // witte omlijsting van de boogdeur met schelp, en kroonlijst
    k.block(c.s(1.3) - 0.8, 0, WALL, c.s(1.3) + 0.8, 3.1, WALL + 0.05, WIT);
    k.block(c.s(1.3) - 0.55, 0, WALL + 0.05, c.s(1.3) + 0.55, 2.55, WALL + 0.09, '2a2f33'); // deur
    k.block(c.s(1.3) - 0.3, 3.1, WALL, c.s(1.3) + 0.3, 3.4, WALL + 0.1, WIT); // schelp
    k.block(c.L - 0.06, 3.45, 0, c.R + 0.06, 3.75, WALL + 0.2, WIT); // kroonlijst
    k.block(c.s(4.0) - 0.8, 0.4, WALL, c.s(4.0) + 0.8, 3.0, WALL + 0.04, WIT); // omlijsting raam
    k.block(c.L, 5.0, WALL, c.L + 0.18, 5.7, WALL + 0.12, WIT); // oren van de klokgevel
    k.block(c.R - 0.18, 5.0, WALL, c.R, 5.7, WALL + 0.12, WIT);
  },
});

// ── Gedempte Zuiderdiep 134 (BAG 0014100010934661, 4,7 m, BAG h 5,4; 1600, gemeentelijk monument): wit gepleisterd laag huis, twee boogramen met donkerrode kozijnen en een boogdeur met nummer 134 rechts, witte kroonlijst, steil leien dak met een dakkapel met houtsnijwerk.
//    Kleur gemeten: Mapillary 503478530700216 (2020-06-26, lensflare), vak 1486,770,22,150 --schaduw → #a2a4b1 (controle vak 1610,760,20,150: #a8a9b4); blauwig doordat een witte muur in de schaduw alleen hemellicht ontvangt (flare maakt het lichter): GEMETEN, maar onzeker. Geen wb: de muur is zelf het witte vlak.
//    Schuin gezien (±45°): gevelindeling gezien, dakhoogte en dakkapelmaat geschat. ──
const g134 = gevel('0014100010934661', [-226.5, 547.6], [-231.1, 546.5]);
const W134 = 'a2a4b1', ROOD = '5b2a2a';
huis(k, {
  knoop: 'zd134-voor', W: g134.breedte, mat: 'pleister', col: W134, eave: 3.3, winCol: ROOD, glass: ZWART,
  rows: [
    { y0: 0.8, y1: 2.7, cols: [0.95, 2.35], w: 0.95, arch: 0.4, rows: 4, paneO: { colour: ROOD, arched: 0.4 } },
    { y0: 0.0, y1: 2.8, cols: [3.8], w: 1.0, arch: 0.4, rows: 3, sill: false, paneO: { colour: ROOD, arched: 0.4, panel: 1.6, panelColour: ROOD } },
  ],
  roof: { y0: 3.4, y1: 5.5, diep: 5, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('pleister');
    k.block(c.L - 0.05, 3.2, 0, c.R + 0.05, 3.55, WALL + 0.2, 'b4b6c2'); // kroonlijst
    for (const x of [0.95, 2.35, 3.8]) k.block(c.s(x) - 0.65, 0.7, WALL, c.s(x) - 0.52, 3.0, WALL + 0.03, 'b4b6c2'), k.block(c.s(x) + 0.52, 0.7, WALL, c.s(x) + 0.65, 3.0, WALL + 0.03, 'b4b6c2');
    kapel(c, 1.65, 3.7, 5.0, 1.1, 'b4b6c2', 'b4b6c2', ZWART, DAK, { diep: -0.6 });
  },
});

// ── Gedempte Zuiderdiep 132 (BAG 0014100010939561, 5,6 m, BAG h 17,0; 2004): moderne glas-staalgevel boven een donkere glazen winkelpui, vijf lagen woningen met franse balkons, de verdiepingen steken boven de buren uit.
//    Kleur gemeten: Mapillary 4368484156754488 (2025-12-29, bewolkt), vak 1700,380,150,200 → #575956 (gemiddelde van glas en staalplaat; bewolkt = geschat). Geen wb.
//    Schuin gezien: raamverdeling uit de foto's (twee brede ramen per laag), balkonhekken en uitkraging geschat. ──
const g132 = gevel('0014100010939561', [-221.0, 548.8], [-226.5, 547.6]);
const G132 = '575956', STAAL = '2f3437';
huis(k, {
  knoop: 'zd132-voor', W: g132.breedte, mat: 'steenplaat', col: G132, eave: 16.4, winCol: STAAL, glass: '3b4a52',
  puiH: 4.2,
  rows: [4.6, 7.4, 10.2, 13.0].map((y0) => ({ y0, y1: y0 + 2.3, cols: [1.5, 4.1], w: 2.2, rows: 3, paneO: { colour: STAAL, cols: 2 } })),
  pui: (c) => {
    achter(c, 4.2, '1b2428');
    k.pane(c.s(1.4), 0.2, 4.0, 2.4, { z: 0.06, colour: STAAL, glass: '1b2428', cols: 2, rows: 3, frame: 0.08, depth: 0.08 });
    k.pane(c.s(4.1), 0.2, 4.0, 2.4, { z: 0.06, colour: STAAL, glass: '1b2428', cols: 2, rows: 3, frame: 0.08, depth: 0.08 });
  },
  extra: (c) => {
    k.mat('steenplaat').block(c.L, 4.2, 0, c.R, 4.5, WALL + 0.35, '3a4045'); // uitkraging boven de pui
    for (const y of [4.6, 7.4, 10.2, 13.0]) k.mat('ijzer').block(c.L + 0.2, y, WALL + 0.02, c.R - 0.2, y + 0.04, WALL + 0.05, '30363a').block(c.L + 0.2, y + 0.9, WALL + 0.02, c.R - 0.2, y + 0.94, WALL + 0.05, '30363a');
    k.mat('steenplaat').block(c.L - 0.03, 16.4, 0, c.R + 0.03, 16.8, WALL + 0.15, '3a4045'); // dakrand
  },
});

// ── Gedempte Zuiderdiep 130 (BAG 0014100010913502, 7,5 m, BAG h 12,0; 1930): donkerrode baksteen, drie lagen met een erker (crème kozijnen, bovenlicht in lood), houten overstek en tiledak met dakerker; winkelpui met crème fries (was Maze, nu Toko Melati).
//    Kleur gemeten: Mapillary 3885854344880543 (2025-12-29, bewolkt), vak 1685,350,40,200 → #4a342e (controle vak 1700,880,60,40: #44312a); crème kozijnen/fries geschat (geen wb: crème is niet neutraal).
//    Schuin gezien (±53°) en dichtbij; assen, erker en dak uit de foto's, de westelijke meter (rechts) geschat. ──
const g130 = gevel('0014100010913502', [-212.4, 550.5], [-219.7, 549.0]);
const B130 = '4a342e', CREME = 'd8cdb0', TEG = '5a4b3e';
huis(k, {
  knoop: 'zd130-voor', W: g130.breedte, mat: 'baksteen', col: B130, eave: 9.9, winCol: CREME, glass: ZWART,
  puiH: 3.7,
  rows: [
    { y0: 4.6, y1: 6.9, cols: [1.3], w: 1.0, rows: 4, paneO: { colour: CREME, top: { cols: 3, rows: 3 }, transom: 5.9 } },
    { y0: 7.5, y1: 9.4, cols: [1.3], w: 1.0, rows: 3, paneO: { colour: CREME, cols: 2 } },
    { y0: 4.6, y1: 6.9, cols: [6.9], w: 0.9, rows: 3, paneO: { colour: CREME } },
  ],
  roof: { y0: 9.9, y1: 12.1, diep: 7, col: TEG, uit: 0.5 },
  pui: (c) => {
    achter(c, 3.7);
    k.pane(c.s(2.2), 0.3, 3.4, 3.0, { z: 0.05, colour: CREME, glass: '1c1a18', cols: 3, rows: 2, frame: 0.07, depth: 0.08 });
    k.pane(c.s(5.4), 0.3, 3.4, 3.4, { z: 0.05, colour: CREME, glass: '1c1a18', cols: 3, rows: 2, frame: 0.07, depth: 0.08 });
    k.mat('pleister').block(c.L - 0.05, 3.6, 0, c.R + 0.05, 4.3, WALL + 0.45, CREME); // fries boven de pui
    k.mat('schrijnwerk').block(c.s(7.0), 0, WALL, c.s(7.35), 3.5, WALL + 0.08, '2d2a27'); // ingangspilaar rechts
    k.block(c.s(0.0) + 0.02, 0, WALL, c.s(0.4), 3.5, WALL + 0.08, CREME);
  },
  extra: (c) => {
    // erker op de eerste verdieping (crème, drie lichten) en erkerraam in het dak
    k.mat('baksteen').block(c.s(3.4), 4.3, 0, c.s(6.0), 7.2, WALL + 0.55, B130);
    k.mat('schrijnwerk').block(c.s(3.3), 4.3, WALL + 0.55, c.s(6.1), 4.55, WALL + 0.62, CREME); // dorpel
    k.pane(c.s(4.7), 4.7, 6.9, 2.5, { z: WALL + 0.56, colour: CREME, glass: ZWART, cols: 3, rows: 3, frame: 0.1, depth: 0.08, top: { cols: 3, rows: 2 }, transom: 5.9 });
    k.mat('schrijnwerk').block(c.s(3.3), 7.2, WALL, c.s(6.1), 7.45, WALL + 0.7, CREME); // kap van de erker
    k.mat('baksteen').block(c.s(3.5), 7.5, 0, c.s(6.0), 9.9, WALL + 0.12, B130);
    k.pane(c.s(4.75), 7.9, 9.5, 2.2, { z: WALL + 0.13, colour: CREME, glass: ZWART, cols: 3, rows: 2, frame: 0.08, depth: 0.08 });
    k.mat('schrijnwerk').block(c.L - 0.1, 9.75, 0, c.R + 0.1, 10.15, WALL + 0.6, CREME); // houten dakoverstek
    // winkelnaam (foto 2025): gouden letters op de ruit
    k.mat('schrijnwerk');
    letters(k, 'TOKO MELATI', c.s(5.4), 2.55, 0.08, 3.0, 0.32, { font: 'archivo', colour: 'd9b23c', depth: 0.02 });
    letters(k, 'Rijsttafel Producten', c.s(5.4), 2.1, 0.08, 2.5, 0.2, { font: 'archivo', colour: 'd9b23c', depth: 0.02 });
  },
});

// ── Gedempte Zuiderdiep 128 (BAG 0014100010955950, 6,3 m, BAG h 6,9; 1800): laag pand van twee lagen, baksteen met een sierfries (crème en rood), boogramen met crème omlijsting, hoge dakkapel met sierbord op het hoekdak, bakstenen schoorsteen; crème winkelpui.
//    Kleur gemeten: Mapillary 3885854344880543 (2025-12-29, bewolkt), vak 1532,700,30,120 → #56463d. Crème pui/omlijsting geschat.
//    Schuin gezien (±53°) dichtbij; ramen gezien, breedtes geschat. ──
const g128 = gevel('0014100010955950', [-206.2, 551.8], [-212.4, 550.5]);
const B128 = '56463d';
huis(k, {
  knoop: 'zd128-voor', W: g128.breedte, mat: 'baksteen', col: B128, eave: 6.8, winCol: CREME, glass: ZWART,
  puiH: 3.5,
  rows: [
    { y0: 3.95, y1: 6.0, cols: [1.4], w: 1.7, arch: 0.5, rows: 3, paneO: { colour: CREME, arched: 0.5, cols: 2 } },
    { y0: 3.95, y1: 6.0, cols: [4.0], w: 1.0, arch: 0.4, rows: 3, paneO: { colour: CREME, arched: 0.4 } },
  ],
  roof: { y0: 6.9, y1: 9.2, diep: 6, col: TEG, uit: 0.4 },
  pui: (c) => {
    achter(c, 3.5);
    k.pane(c.s(2.2), 0.3, 3.1, 3.6, { z: 0.05, colour: CREME, glass: '1c1a18', cols: 3, rows: 2, frame: 0.07, depth: 0.08 });
    k.mat('pleister').block(c.L - 0.05, 3.2, 0, c.R + 0.05, 3.8, WALL + 0.35, CREME); // fascia
    k.mat('schrijnwerk').block(c.s(4.7), 0, WALL, c.s(5.9), 3.1, WALL + 0.06, CREME);
    k.block(c.s(4.95), 0, WALL + 0.06, c.s(5.65), 2.8, WALL + 0.1, '2d2a27'); // deur
  },
  extra: (c) => {
    // sierfries van crème en rode steen onder de dakrand
    k.mat('natuursteen').block(c.L - 0.03, 6.25, 0, c.R + 0.03, 6.9, WALL + 0.18, 'cfc4a6');
    for (let x = 0.15; x < c.W - 0.3; x += 0.45) k.block(c.s(x), 6.35, WALL + 0.18, c.s(x + 0.22), 6.75, WALL + 0.22, B128);
    // dakkapel met sierbord en bakstenen schoorsteen
    k.mat('schrijnwerk').block(c.s(1.4) - 0.7, 7.0, -1.6, c.s(1.4) + 0.7, 8.9, WALL + 0.25, CREME);
    k.pane(c.s(1.4), 7.3, 8.4, 0.7, { z: WALL + 0.26, colour: '3a352f', glass: ZWART, cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(c.s(1.4) - 0.85, 8.9, -1.6, c.s(1.4) + 0.85, 9.2, WALL + 0.45, TEG);
    k.mat('baksteen').block(c.s(2.9), 7.0, -2.6, c.s(3.8), 9.6, -1.5, B128);
  },
});

// ── Gedempte Zuiderdiep 122 (BAG 0014100022188402, 5,4 m, BAG h 15,5 (achterbouw); BAG-jaar 2016): smal bakstenen herenhuis met zwarte houten winkelpui, twee boogramen met stenen krullen op de eerste verdieping, zwart overstek en een teruggelegen dakverdieping met één raam.
//    Kleur gemeten: Mapillary 1565058307884369 (2025-12-29, bewolkt), baksteen vak 1524,800,16,170 → #524a48 (bewolkt = geschat; donker door de lichte voegen in het vak); boogvensters, houtwerk en dak geschat. Geen opschrift geplaatst (OSM-naam Lash&Brow Bar 2.0 is een BAG-import van 2014, op de foto's van 2021/2025 niet terug te vinden).
//    Toewijzing aan het BAG-pand (smal ornamentenhuis naast de leisteen nieuwbouw) is niet 100 % zeker. Schuin gezien (±64°). ──
const g122 = gevel('0014100022188402', [-179.1, 554.6], [-184.4, 553.5]);
const B122 = '524a48';
huis(k, {
  knoop: 'zd122-voor', W: g122.breedte, mat: 'baksteen', col: B122, eave: 11.2, winCol: '2a2420', glass: ZWART,
  puiH: 3.8,
  rows: [
    { y0: 4.4, y1: 7.2, cols: [1.4, 3.8], w: 1.1, arch: 0.45, rows: 4, paneO: { colour: 'e7e2d3', arched: 0.45, cols: 2 } },
    { y0: 8.5, y1: 10.5, cols: [2.7], w: 1.1, rows: 3, paneO: { colour: 'e7e2d3', cols: 2 } },
  ],
  roof: { y0: 11.3, y1: 15.2, diep: 12, col: '3a3d42', uit: 0.3 },
  pui: (c) => {
    achter(c, 3.8);
    k.pane(c.s(2.7), 0.3, 3.4, 4.2, { z: 0.05, colour: '1c1a18', glass: '1a1c1e', cols: 3, rows: 2, frame: 0.08, depth: 0.08 });
    k.mat('schrijnwerk').block(c.L, 3.5, 0, c.R, 4.0, WALL + 0.25, '1c1a18'); // zwarte fascia
  },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L - 0.05, 7.4, 0, c.R + 0.05, 8.0, WALL + 0.55, '1c1a18'); // zwart houten overstek
    k.mat('natuursteen');
    for (const x of [1.4, 3.8]) k.block(c.s(x) - 0.55, 7.2, WALL, c.s(x) + 0.55, 7.45, WALL + 0.06, 'cfc7b6'); // stenen krullen/sluitstenen
    k.mat('natuursteen').block(c.L - 0.03, 11.0, 0, c.R + 0.03, 11.35, WALL + 0.2, 'cfc7b6'); // topkroon
  },
});

const delen = [
  { knoop: 'zd136-voor', bag: '0014100010913503', gevel: g136 },
  { knoop: 'zd134-voor', bag: '0014100010934661', gevel: g134 },
  { knoop: 'zd132-voor', bag: '0014100010939561', gevel: g132 },
  { knoop: 'zd130-voor', bag: '0014100010913502', gevel: g130 },
  { knoop: 'zd128-voor', bag: '0014100010955950', gevel: g128 },
  { knoop: 'zd122-voor', bag: '0014100022188402', gevel: g122 },
];
save('gedempte-zuiderdiep-3', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
