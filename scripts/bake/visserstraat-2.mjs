// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Visserstraat, plak 2 (Visserstraat 14, 24a, 26, 28, 30, 34, 36): de zuidwand van oost naar west, gevels kijken naar het noorden
// (links gezien vanaf de straat = west). Zie docs/panden/visserstraat-2.md voor bronnen, gemeten kleuren en gezien/geschat.
// Bakken: node scripts/bake/visserstraat-2.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, rect, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Visserstraat 14 (BAG 0014100010944636, 5,46 m, h 12,3; 1940): rode baksteen, vier lagen; begane grond met brede winkelpui en grijze betonnen
//    luifel, erboven op elke laag een brede erker/raampartij met witte kozijnen. Gezien schuin (Mapillary 937925607027004, 2020-05-29).
//    Baksteen gemeten: vak 1480,440,260,70 (`--zon --wb 1780,30,22,190`) → #49372f (let op: onder de erker, mogelijk deels in schaduw). ──
const g14 = gevel('0014100010944636', [-373.8, -36.1], [-378.8, -33.9]);
huis(k, {
  knoop: 'v14-voor', W: g14.breedte, mat: 'baksteen', col: '49372f', eave: 11.5, winCol: 'e8e6de', glass: '24313a',
  rows: [
    { y0: 4.0, y1: 5.7, cols: [2.7], w: 4.1, rows: 2, sill: false, paneO: { cols: 3 } },
    { y0: 6.9, y1: 8.6, cols: [2.7], w: 4.1, rows: 2, sill: false, paneO: { cols: 3 } },
    { y0: 9.8, y1: 11.1, cols: [1.5, 3.9], w: 1.3, rows: 2 },
  ],
  puiH: 3.3,
  pui: (c) => {
    k.mat('pleister').block(c.L - 0.03, 3.3, 0, c.R + 0.03, 3.75, WALL + 0.55, '8d8a86'); // betonnen luifel
    k.pane(c.s(2.6), 0.3, 3.2, 3.9, { z: WALL - 0.04, colour: 'e8e6de', glass: '1f2a30', cols: 3, rows: 1, transom: 2.5, frame: 0.07 });
    k.pane(c.s(5.0), 0.1, 3.2, 0.8, { z: WALL - 0.04, colour: 'e8e6de', glass: '1b2226', frame: 0.07, panel: 1.0, panelColour: '49372f' });
  },
  extra: (c) => {
    k.mat('pleister').block(c.L - 0.02, 5.7, 0, c.R + 0.02, 6.9, WALL + 0.03, '8d8a86'); // betonnen bandjes tussen de lagen
    k.block(c.L - 0.02, 8.6, 0, c.R + 0.02, 9.8, WALL + 0.03, '8d8a86');
  },
  roof: { y0: 11.6, y1: 12.5, diep: 7, col: '4a4440', uit: 0.15 },
});

// ── Visserstraat 24a/b/c (BAG 0014100010921053, 6,17 m, h 9,21; 1883): wit gepleisterde lijstgevel, drie lagen, hoge ramen met zwarte kozijnen.
//    Schuin gezien (Mapillary 158657126204337, 581223822826067): maten en kleur GESCHAT (zelfde wit als nr. 28). ──
const g24 = gevel('0014100010921053', [-403.7, -21], [-398.1, -23.6]);
huis(k, {
  knoop: 'v24-voor', W: g24.breedte, mat: 'pleister', col: 'd9d3c8', eave: 8.7, winCol: '2d3a3c', glass: '1f282c', sillCol: 'a5a3a0',
  rows: [
    { y0: 0.9, y1: 3.2, cols: [1.1, 3.4], w: 1.0, rows: 3, paneO: { colour: '2d3a3c' } },
    { y0: 4.4, y1: 6.6, cols: [1.3, 3.1, 4.9], w: 0.95, rows: 3, paneO: { colour: '2d3a3c' } },
    { y0: 7.2, y1: 8.3, cols: [1.3, 3.1, 4.9], w: 0.95, rows: 2, paneO: { colour: '2d3a3c' } },
  ],
  puiH: 0,
  cornice: { y: 8.75, col: 'e4ded2', big: 1.2 },
  roof: { y0: 8.85, y1: 10.2, diep: 7, col: '5b4e47', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk');
    k.pane(c.s(5.4), 0.1, 3.3, 1.0, { z: WALL - 0.05, colour: '2d3a3c', glass: '2a2f2c', frame: 0.09, panel: 1.3, panelColour: '2d3a3c', transom: 2.5 });
  },
});

// ── Visserstraat 26 (BAG 0014100010923385, 5,10 m, h 6,51; 1915): laag wit pand, twee lagen. Schuin gezien (Mapillary 510406176766675, 581223822826067):
//    GESCHAT (maten, kleur = nr. 28). ──
const g26 = gevel('0014100010923385', [-408, -18.3], [-403.4, -20.5]);
huis(k, {
  knoop: 'v26-voor', W: g26.breedte, mat: 'pleister', col: 'd9d3c8', eave: 5.9, winCol: '2d3a3c', glass: '1f282c', sillCol: 'a5a3a0',
  rows: [
    { y0: 0.9, y1: 3.0, cols: [1.1, 2.7], w: 1.0, rows: 3, paneO: { colour: '2d3a3c' } },
    { y0: 3.8, y1: 5.4, cols: [1.1, 2.7], w: 1.0, rows: 3, paneO: { colour: '2d3a3c' } },
  ],
  cornice: { y: 6.0, col: 'e4ded2', big: 0.9 },
  roof: { y0: 6.1, y1: 7.3, diep: 6, col: '5b4e47', uit: 0.2 },
  extra: (c) => {
    k.mat('schrijnwerk');
    k.pane(c.s(4.3), 0.1, 3.2, 0.95, { z: WALL - 0.05, colour: '2d3a3c', glass: '2a2f2c', frame: 0.09, panel: 1.3, panelColour: '2d3a3c', transom: 2.4 });
  },
});

// ── Visserstraat 28, 28a, 28b (BAG 0014100010914008, 4,96 m, h 9,54; 1915): crème gepleisterd met rustica-voegen, twee lagen: boven drie hoge ramen
//    (links en midden met boogvormig bovenlicht, grijze dorpels), onder twee ramen en een zwarte deur met glas-in-lood, alle drie met boog. Zware kroonlijst.
//    Gezien: Commons 'Groningen Visserstraat 28.jpg' (2013-09-08, CC BY-SA 3.0, pageid 28208439; vrijwel frontaal).
//    Pleister gemeten: vak 430,1880,420,130, `--schaduw --wit 1352,1830,50,250` (witte pilaster van het buurpand, zelfde schaduw) → #d9d3c8. Kozijnen en dorpels geschat. ──
const g28 = gevel('0014100010914008', [-412.7, -16.6], [-408.3, -18.9]);
huis(k, {
  knoop: 'v28-voor', W: g28.breedte, mat: 'pleister', col: 'd9d3c8', eave: 8.55, winCol: '2b3a3e', glass: '2a3338', sillCol: 'a09fa0',
  rows: [
    { y0: 0.95, y1: 3.3, cols: [0.78, 2.28], w: 0.85, arch: 0.3, rows: 3, paneO: { colour: '2b3a3e', arched: 0.3 } },
    { y0: 4.9, y1: 7.7, cols: [0.78, 2.05], w: 0.85, arch: 0.3, rows: 3, paneO: { colour: '2b3a3e', arched: 0.3 } },
    { y0: 4.9, y1: 7.7, cols: [3.85], w: 1.25, rows: 3, paneO: { colour: '2b3a3e', cols: 2, top: { cols: 2, rows: 1 }, transom: 6.9 } },
  ],
  cornice: { y: 8.6, col: 'e3ddd0', big: 1.5 },
  roof: { y0: 8.7, y1: 10.3, diep: 6, col: '4a423e', uit: 0.25 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 3.75, 0, c.R, 3.95, WALL + 0.05, 'ddd7cb'); // gordelband
    k.mat('schrijnwerk');
    k.pane(c.s(4.2), 0.1, 3.5, 1.0, { z: WALL - 0.05, colour: '1f2a28', glass: '5a4a22', frame: 0.1, panel: 2.0, panelColour: '1f2a28', transom: 2.3 });
  },
});

// ── Visserstraat 30, 30a (BAG 0014100010942221, 9,35 m, h 11,33; 1890): rode baksteen met gele lijsten en schilden, eclectisch: rechts het hoge deel (twee assen,
//    drie lagen, ondiepe boogvelden met geel ruitmetselwerk, witte kozijnen, gele kroonlijst, dakkapel met trapje), links een lager deel met trapgevel.
//    Gezien: Commons 'Groningen Visserstraat 30.jpg' (2013-09-08, CC BY-SA 3.0, pageid 28208440; schuin vanaf het westen) en 28 (linkerrand).
//    Baksteen gemeten: vak 800,1810,157,250 `--schaduw --wit 1034,2790,18,300` → #95706b; geel (gevelband 1350,2625,150,45) → #caa66b. Asverdeling links geschat. ──
const g30 = gevel('0014100010942221', [-421.1, -12.5], [-412.7, -16.6]);
{
  const BR = '95706b', GE = 'caa66b', CR = 'ece8dc', GL = '262d33';
  const W = g30.breedte;
  const c = huis(k, {
    knoop: 'v30-voor', W, mat: 'baksteen', col: BR, eave: 9.9, winCol: CR, glass: GL, sillCol: GE,
    top: { kind: 'trap', x0: 0.0, x1: 3.3, top: 11.0, neck: 1.2, steps: 3, col: BR },
    puiH: 3.4,
    rows: [
      { y0: 3.95, y1: 6.1, cols: [5.0, 7.9], w: 1.35, rows: 3, paneO: { transom: 5.2, top: { cols: 2, rows: 1 } } },
      { y0: 6.85, y1: 9.05, cols: [5.0, 7.9], w: 1.35, rows: 3, paneO: { transom: 8.3, top: { cols: 2, rows: 1 } } },
      { y0: 4.4, y1: 6.6, cols: [1.65], w: 0.9, rows: 3, paneO: { transom: 5.8 } },
      { y0: 7.4, y1: 9.3, cols: [1.65], w: 0.8, rows: 2 },
    ],
    pui: (cx) => {
      k.mat('baksteen');
      k.pane(cx.s(7.9), 0.5, 3.3, 1.5, { z: WALL - 0.04, colour: CR, glass: GL, cols: 1, rows: 2, transom: 2.5, frame: 0.1 });
      k.pane(cx.s(5.0), 0.12, 3.3, 1.05, { z: WALL - 0.04, colour: CR, glass: '1b1c1d', frame: 0.1, panel: 2.0, panelColour: '1b1c1d', transom: 2.5, cols: 1 });
      k.pane(cx.s(1.0), 0.12, 3.3, 0.95, { z: WALL - 0.04, colour: CR, glass: '1b1c1d', frame: 0.09, panel: 2.0, panelColour: '1b1c1d', transom: 2.5 });
      k.pane(cx.s(2.2), 0.6, 3.1, 0.85, { z: WALL - 0.04, colour: CR, glass: GL, frame: 0.09, rows: 2 });
    },
    extra: (cx) => {
      // gele lijsten: dorpelbanden, strekken boven de ramen, bredere kroonlijst; wit onderkroon
      k.mat('pleister');
      for (const [x0, x1] of [[3.4, W + 0.05]]) {
        k.block(cx.s(x0), 3.4, 0, cx.s(x1), 3.65, WALL + 0.1, GE); // band boven de pui
        k.block(cx.s(x0), 6.5, 0, cx.s(x1), 6.65, WALL + 0.08, GE);
        k.block(cx.s(x0), 9.1, 0, cx.s(x1), 9.4, WALL + 0.1, GE);
        for (const xx of [5.0, 7.9]) { k.block(cx.s(xx) - 0.85, 6.1, 0, cx.s(xx) + 0.85, 6.3, WALL + 0.09, GE); k.block(cx.s(xx) - 0.85, 9.05, 0, cx.s(xx) + 0.85, 9.2, WALL + 0.09, GE); }
      }
      k.block(cx.s(3.4) - 0.02, 9.9, 0, cx.R + 0.06, 10.25, WALL + 0.42, 'ece8dc'); // kroonlijst (wit/crème met geel)
      k.block(cx.s(3.4) - 0.02, 9.75, 0, cx.R + 0.06, 9.9, WALL + 0.3, GE);
      k.block(cx.L - 0.03, 3.55, 0, cx.s(3.3), 3.75, WALL + 0.1, GE);
      k.block(cx.L - 0.03, 6.7, 0, cx.s(3.3), 6.85, WALL + 0.08, GE);
      k.mat('dak');
      k.block(cx.s(4.9), 10.25, -3.0, cx.s(8.0), 11.2, WALL, BR); // dakkapel met trapje (vereenvoudigd)
    },
    roof: { y0: 10.3, y1: 12.2, diep: 7, col: '4a423e', uit: 0.3 },
  });
}

// ── Visserstraat 34, 34a, 34b en 36, 36a, 36b (BAG 0014100010935132 / 35131, 4,92 + 4,79 m, h 11,1/11,2; 1992): moderne bakstenen woon-/winkelpanden.
//    36: bruinrode baksteen, begane grond met brede winkelpui onder een rood geschilderde fascia, erboven een erker met witte kozijnen op twee lagen;
//    34: lichtgrijs/wit geglazuurd baksteen met donkere stalen kozijnen en een bruine baksteenstrook. Gezien schuin (Mapillary 510182860121929, 531958311300194,
//    2020-05-29): afmetingen en asverdeling GESCHAT.
//    Baksteen 36 gemeten: vak 1750,130,160,120 `--zon --wb 1415,60,28,260` → #433025; rode fascia 1660,420,150,50 (`--zon`) → #4a2922; baksteen 34: 1260,570,100,80 → #44332f. Wit/lichtgrijs geglazuurd (34) = geschat #c9c8c3. ──
const g34 = gevel('0014100010935132', [-426.3, -9.5], [-422, -11.9]);
huis(k, {
  knoop: 'v34-voor', W: g34.breedte, mat: 'baksteen', col: 'c9c8c3', eave: 10.6, winCol: '2d3236', glass: '1f282c', sillCol: '55595c',
  zones: [{ x0: 0, x1: 1.7, col: '44332f' }, { x0: 1.7, x1: g34.breedte, col: 'c9c8c3' }],
  puiH: 3.3,
  rows: [
    { y0: 4.1, y1: 6.2, cols: [3.5], w: 1.5, rows: 3, paneO: { colour: '2d3236', cols: 2 } },
    { y0: 7.2, y1: 9.3, cols: [3.5], w: 1.5, rows: 3, paneO: { colour: '2d3236', cols: 2 } },
    { y0: 4.3, y1: 6.0, cols: [0.85], w: 0.7, rows: 2, paneO: { colour: '2d3236' } },
    { y0: 7.4, y1: 9.1, cols: [0.85], w: 0.7, rows: 2, paneO: { colour: '2d3236' } },
  ],
  pui: (c) => {
    k.pane(c.s(2.7), 0.3, 3.2, 3.0, { z: WALL - 0.04, colour: '2d3236', glass: '1f282c', cols: 2, rows: 1, transom: 2.5, frame: 0.07 });
    k.pane(c.s(0.8), 0.1, 3.2, 0.8, { z: WALL - 0.04, colour: '2d3236', glass: '1b2226', frame: 0.07, panel: 1.0, panelColour: '44332f' });
  },
  roof: { y0: 10.7, y1: 11.1, diep: 6, col: '55595c', uit: 0.15 },
});

const g36 = gevel('0014100010935131', [-430.5, -7.2], [-426.3, -9.5]);
huis(k, {
  knoop: 'v36-voor', W: g36.breedte, mat: 'baksteen', col: '433025', eave: 10.7, winCol: 'e8e6de', glass: '24313a', sillCol: '8d8a86',
  rows: [
    { y0: 4.3, y1: 6.1, cols: [2.4], w: 3.0, rows: 2, sill: false, paneO: { cols: 3 } },
    { y0: 7.4, y1: 9.2, cols: [2.4], w: 3.0, rows: 2, sill: false, paneO: { cols: 3 } },
  ],
  puiH: 3.3,
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L - 0.02, 2.95, 0, c.R + 0.02, 3.75, WALL + 0.14, '4a2922'); // rode fascia boven de winkelpui
    k.pane(c.s(2.5), 0.3, 2.9, 4.2, { z: WALL - 0.04, colour: 'e8e6de', glass: '30363a', cols: 3, rows: 1, transom: 2.2, frame: 0.07 });
    k.mat('baksteen').block(c.L, 0, 0, c.R, 0.35, WALL + 0.03, '4a2922'); // donkerrode plint
  },
  extra: (c) => {
    k.mat('pleister');
    k.block(c.s(0.4), 6.1, 0, c.s(c.W - 0.4), 6.35, WALL + 0.45, 'e8e4d6'); // onderkant van de erkers (wit)
    k.block(c.s(0.4), 9.2, 0, c.s(c.W - 0.4), 9.45, WALL + 0.45, 'e8e4d6');
  },
  roof: { y0: 10.8, y1: 11.2, diep: 6, col: '55595c', uit: 0.15 },
});

save('visserstraat-2', k, [
  { knoop: 'v14-voor', bag: '0014100010944636', gevel: g14 },
  { knoop: 'v24-voor', bag: '0014100010921053', gevel: g24 },
  { knoop: 'v26-voor', bag: '0014100010923385', gevel: g26 },
  { knoop: 'v28-voor', bag: '0014100010914008', gevel: g28 },
  { knoop: 'v30-voor', bag: '0014100010942221', gevel: g30 },
  { knoop: 'v34-voor', bag: '0014100010935132', gevel: g34 },
  { knoop: 'v36-voor', bag: '0014100010935131', gevel: g36 },
], { bron: 'docs/panden/visserstraat-2.md', append: true });
for (const [n, g] of Object.entries({ g14, g24, g26, g28, g30, g34, g36 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
