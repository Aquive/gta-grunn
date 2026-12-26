// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hardewikerstraat, plak 3: noordwand 25, 25a, 27, 33 (links = west) en de zuidwand 10-40 (wooncomplex 1980, voor- en oostgevel).
// Bakken: node scripts/bake/hardewikerstraat-3.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/hardewikerstraat-3.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const KOZ = 'e9e4d6', ZWART = '1a1b1e', DAK = '2a2e33';
const L0 = 0.01;
const CREME = 'f4f0de'; // geschat: zon overbelicht (gemeten #ffffff = ondergrens)

// ── Hardewikerstraat 25a (BAG 0014100010913431, 3,3 m; 1850): crème gepleisterd, erkerraam met roeden en zwarte deur op de begane grond, één raam erboven; zelfde gevel als nr. 25 (zwarte plint, donkere pannen).
//    Kleur GESCHAT (foto's overbelicht: zonvak #ffffff, Mapillary 172891104738317 vak 1760,470,30,60). Vorm: Mapillary 172891104738317, 196732472287072 (2018-09-04, schuin). ──
const g25a = gevel('0014100010913431', [-151.4, -201], [-148.4, -202.4]);
huis(k, {
  knoop: 'hw25a-voor', W: g25a.breedte, mat: 'pleister', col: CREME, eave: 5.6, winCol: KOZ, glass: '1d2326',
  rows: [
    { y0: 0.7, y1: 2.9, cols: [0.85], w: 1.35, rows: 3, paneO: { colour: KOZ, glass: '2a3034', cols: 3, transom: 2.3, top: { cols: 3, rows: 1 } } },
    { y0: 0, y1: 2.8, cols: [2.55], w: 0.9, rows: 3, sill: false, paneO: { colour: KOZ, glass: ZWART, transom: 2.2, panel: 2.15, panelColour: ZWART } },
    { y0: 3.5, y1: 5.2, cols: [0.9], w: 1.0, rows: 3, paneO: { colour: KOZ, glass: '22282b', cols: 2 } },
  ],
  cornice: { y: 5.5, col: 'e6e1d3', big: 0.9 },
  roof: { y0: 5.6, y1: 7.4, diep: 7, col: DAK, uit: 0.3 },
  extra: (c) => { k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 0.5, WALL + 0.06, '4a4d50'); },
});

// ── Hardewikerstraat 25 (BAG 0014100010955889, 4,3 m; 1850): crème gepleisterd, twee lagen: zwarte deur, twee ramen met jaloezieën, op de verdieping twee ramen; donkere pannendak. Kleur GESCHAT (zie 25a). ──
const g25 = gevel('0014100010955889', [-148.4, -202.4], [-144.5, -204.2]);
huis(k, {
  knoop: 'hw25-voor', W: g25.breedte, mat: 'pleister', col: CREME, eave: 5.4, winCol: KOZ, glass: '1d2326',
  rows: [
    { y0: 0, y1: 2.8, cols: [0.55], w: 0.9, rows: 3, sill: false, paneO: { colour: KOZ, glass: ZWART, transom: 2.2, panel: 2.15, panelColour: ZWART } },
    { y0: 0.85, y1: 2.7, cols: [1.95, 3.5], w: 1.0, rows: 3, paneO: { colour: KOZ, glass: '3a3f42', cols: 2 } },
    { y0: 3.5, y1: 5.1, cols: [1.95, 3.5], w: 1.0, rows: 3, paneO: { colour: KOZ, glass: '22282b', cols: 2 } },
  ],
  cornice: { y: 5.3, col: 'e6e1d3', big: 0.9 },
  roof: { y0: 5.4, y1: 6.6, diep: 7, col: DAK, uit: 0.3 },
  extra: (c) => { k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, 0.5, WALL + 0.06, '4a4d50'); },
});

// ── Hardewikerstraat 27 (BAG 0014100010920477, 4,2 m; monument, 1650): witte begane grond met twee ramen en deur, baksteen met twee lagen ramen erboven.
//    Kleur gemeten: Mapillary 172891104738317 (2018-09-04, zon), baksteen vak 1292,500,10,70 (smal), --zon --wb 1865,345,55,10 (witte vensterbank nr. 23, zelfde zon) → #cdb59f. Wit gepleisterde begane grond GESCHAT (overbelicht). ──
const g27 = gevel('0014100010920477', [-155.2, -199.3], [-151.4, -201]);
huis(k, {
  knoop: 'hw27-voor', W: g27.breedte, mat: 'baksteen', col: 'cdb59f', eave: 7.7, winCol: KOZ, glass: '1d2326',
  rows: [
    { y0: 3.9, y1: 6.0, cols: [1.1, 3.0], w: 1.0, rows: 4, paneO: { colour: KOZ, glass: '22282b', cols: 2 } },
    { y0: 6.6, y1: 7.6, cols: [1.1, 3.0], w: 1.0, rows: 2, paneO: { colour: KOZ, glass: '22282b', cols: 2 } },
  ],
  puiH: 3.2,
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.2, WALL + 0.06, 'f2eee2');
    for (const x of [0.9, 2.3]) k.pane(c.s(x), 0.75, 2.9, 1.0, { z: WALL + 0.07, colour: KOZ, glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.09 });
    k.pane(c.s(3.55), 0.0, 2.7, 0.8, { z: WALL + 0.07, colour: KOZ, glass: '2a2a2c', cols: 1, rows: 1, frame: 0.07, depth: 0.09, panel: 2.0, panelColour: '2a2a2c' });
  },
  cornice: { y: 7.7, col: 'e8e2d4', big: 0.8 },
  roof: { y0: 7.8, y1: 9.0, diep: 7, col: DAK, uit: 0.3 },
});

// ── Hardewikerstraat 33 (BAG 0014100010920476, 4,5 m; monument, 1650): geelgeschilderd, twee assen met okerkleurige kozijnen, drie lagen met dakkapel, begane grond met etalageramen en deur op een grijsgroene plint; hoekhuis 31 (gebakken) grenst oost.
//    Kleur gemeten: Mapillary 299128738429680 (2018-09-04, zon), vak 1330,450,30,60, zonder wb (geen wit vlak in dezelfde zon) → #bdbfa1 (tweede foto 2955256818041954 vak 1160,500,40,60: #bfc59e). Kozijn-/plintkleuren geschat. ──
const g33 = gevel('0014100010920476', [-173.1, -190.9], [-169, -192.8]);
huis(k, {
  knoop: 'hw33-voor', W: g33.breedte, mat: 'pleister', col: 'bdbfa1', eave: 8.5, winCol: 'c9a548', glass: '1d2326',
  rows: [
    { y0: 3.9, y1: 6.3, cols: [1.2, 3.3], w: 0.95, rows: 4, paneO: { colour: 'c9a548', glass: '22282b', cols: 2 } },
    { y0: 6.9, y1: 8.3, cols: [1.2, 3.3], w: 0.9, rows: 3, paneO: { colour: 'c9a548', glass: '22282b', cols: 2 } },
  ],
  puiH: 3.3,
  pui: (c) => {
    k.mat('pleister').block(c.L + L0, 0, 0, c.R - L0, 3.3, WALL + 0.06, '858a7c');
    k.pane(c.s(0.9), 0.85, 3.0, 1.1, { z: WALL + 0.07, colour: 'c9a548', glass: '2a3034', cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(2.2), 0.0, 3.0, 0.8, { z: WALL + 0.07, colour: 'c9a548', glass: '1d2a24', cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(3.5), 0.85, 3.0, 1.3, { z: WALL + 0.07, colour: 'c9a548', glass: '2a3034', cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
    k.mat('pleister').block(c.L + L0, 3.3, 0, c.R - L0, 3.5, WALL + 0.1, 'c9a548'); // okerkleurige band boven de pui
  },
  cornice: { y: 8.5, col: 'c2a55a', big: 1.1 },
  roof: { y0: 8.6, y1: 10.4, diep: 8, col: DAK, uit: 0.3 },
  extra: (c) => {
    k.mat('pleister').block(c.s(1.4), 8.6, 0, c.s(3.1), 9.9, WALL + 0.4, 'bdbfa1'); // dakkapel
    k.pane(c.s(2.25), 8.9, 9.7, 0.8, { z: WALL + 0.4, colour: 'c9a548', glass: '22282b', cols: 1, rows: 2, frame: 0.05, depth: 0.06 });
  },
});

// ── Hardewikerstraat 10-40 (BAG 0014100010923188; wooncomplex 1980, vijf lagen): donkere baksteen met witte kozijnen, regelmatige ramen, garage-rolluik en een glazen trappenhuis.
//    Voorgevel (32,6 m, noordgevel, schaduw) kleur gemeten: Mapillary 1436834543329951 (2018-09-04, zon), vak 385,230,115,330, --schaduw --wb 680,410,10,230 (wit kozijn in de schaduw) → #746461 (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #856e67).
//    Oostgevel (14,3 m, schaduw): Mapillary 2833824550202431, vak 88,483,190,205, --schaduw --wb 293,175,8,500 → #625d5f (oud, schaduwregel zonder anker; herijkt 2026-12-26 met --wit naar #8d8381). Raamverdeling en rolluikpositie GESCHAT. ──
const g10 = gevel('0014100010923188', [-117.5, -207.9], [-147.3, -194.7]);
const cols10 = []; for (let x = 1.4; x < g10.breedte - 0.8; x += 2.45) cols10.push(+x.toFixed(2));
huis(k, {
  knoop: 'hw10-voor', W: g10.breedte, mat: 'baksteen', col: '856e67', eave: 11.4, winCol: KOZ, glass: '1f282c',
  rows: [
    { y0: 3.6, y1: 5.6, cols: cols10, w: 1.3, rows: 3, paneO: { colour: KOZ, glass: '2a3438', cols: 2 } },
    { y0: 6.6, y1: 8.6, cols: cols10, w: 1.3, rows: 3, paneO: { colour: KOZ, glass: '2a3438', cols: 2 } },
    { y0: 9.5, y1: 11.0, cols: cols10, w: 1.3, rows: 2, paneO: { colour: KOZ, glass: '2a3438', cols: 2 } },
    { y0: 0.9, y1: 2.6, cols: cols10.filter((x) => x < 15 || x > 21), w: 1.3, rows: 2, paneO: { colour: KOZ, glass: '2a3438', cols: 2 } },
  ],
  cornice: { y: 11.3, col: 'cfc9bd', big: 0.6 },
  roof: { y0: 11.4, y1: 12.2, diep: 8, col: DAK, uit: 0.2 },
  extra: (c) => { k.mat('ijzer').block(c.s(15.5), 0.05, WALL, c.s(20.5), 3.5, WALL + 0.1, '4a3f3a'); }, // garage-rolluik (geschat)
});
const g10o = gevel('0014100010923188', [-111.7, -194.8], [-117.5, -207.9]);
huis(k, {
  knoop: 'hw10-oost', W: g10o.breedte, mat: 'baksteen', col: '8d8381', eave: 11.4, winCol: KOZ, glass: '1f282c',
  rows: [3.6, 6.6, 9.5].map((y0, i) => ({ y0, y1: y0 + (i === 2 ? 1.5 : 2.0), cols: [2.2, 5.4, 8.6, 11.8], w: 1.5, rows: 3, paneO: { colour: KOZ, glass: '2a3438', cols: 2 } })),
  cornice: { y: 11.3, col: 'cfc9bd', big: 0.6 },
  roof: { y0: 11.4, y1: 12.2, diep: 8, col: DAK, uit: 0.2 },
});

const delen = [
  { knoop: 'hw25a-voor', bag: '0014100010913431', gevel: g25a },
  { knoop: 'hw25-voor', bag: '0014100010955889', gevel: g25 },
  { knoop: 'hw27-voor', bag: '0014100010920477', gevel: g27 },
  { knoop: 'hw33-voor', bag: '0014100010920476', gevel: g33 },
  { knoop: 'hw10-voor', bag: '0014100010923188', gevel: g10 },
  { knoop: 'hw10-oost', bag: '0014100010923188', gevel: g10o },
];
save('hardewikerstraat-3', k, delen, { bron: 'docs/panden/hardewikerstraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
