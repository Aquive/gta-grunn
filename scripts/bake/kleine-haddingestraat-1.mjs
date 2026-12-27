// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kleine Haddingestraat, plak 1: The Cabin (hoek Gedempte Zuiderdiep 67 / Kleine Haddingestraat 9: zuid-, hoek- en oostgevel)
// en de Heineken-trapgevel (Kleine Haddingestraat 1-3, noordgevel). Nieuwstad 14 (BAG 920542) niet gebakken: geen foto.
// Bakken: node scripts/bake/kleine-haddingestraat-1.mjs. Bronnen/kleuren: docs/panden/kleine-haddingestraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// ── The Cabin (BAG 0014100010934669, h 11,19, 1900). Baksteen #665a59 (gemeten: Mapillary 114014564087068, 2020-05-05, schaduw+wit anker = crèmebord, vak 2890,960,45,110),
//    crème (tegels, bord, lijsten) en groen (pui, plint) geschat; letters bruin geschat. Zuidgevel 5,4 m (Gedempte Zuiderdiep), afgeschuinde hoek 1,5 m, oostgevel 16,7 m (Kleine Haddingestraat).
const BR = '665a59', CR = 'e4dfcc', GR = '2e4a3b', KOZ = '3b3a3c', LET = '6b4a3f', LOOD = '4a5a50', DAK = '606068';
const gZ = gevel('0014100010934669', [-16.4, 526.4], [-11.4, 524.4]);
const gH = gevel('0014100010934669', [-11.4, 524.4], [-10.9, 523.0]);
const gO = gevel('0014100010934669', [-10.4, 522.7], [-13.5, 506.3]);

/** Bovenbouw: twee verdiepingen met kozijnen, crème banden en kroonlijst. */
const boven = (c, kols, w1) => {
  k.mat('natuursteen');
  for (const x of kols) {
    k.block(c.s(x) - w1 / 2 - 0.08, 8.0, 0, c.s(x) + w1 / 2 + 0.08, 8.2, WALL + 0.08, CR); // lateien/banden
  }
  k.block(c.L - 0.02, 8.1, 0, c.R + 0.02, 8.2, WALL + 0.05, CR); // doorgaande band
};

// zuidgevel
{
  const c = huis(k, {
    knoop: 'cabin-zuid', W: gZ.breedte, mat: 'baksteen', col: BR, eave: 10.4, winCol: KOZ, glass: '1d2328', puiH: 4.4,
    rows: [
      { y0: 5.7, y1: 8.0, cols: [0.85, 2.55, 4.4], w: 1.05, rows: 4, paneO: { colour: KOZ, cols: 2 } },
      { y0: 8.5, y1: 10.1, cols: [0.85, 2.55, 4.4], w: 1.05, rows: 3, paneO: { colour: KOZ, cols: 2 } },
    ],
    cornice: { y: 10.4, col: CR, big: 1.2 },
    roof: { y0: 10.8, y1: 11.2, diep: 9, col: DAK, uit: 0.25 },
    extra: (c) => {
      boven(c, [0.85, 2.55, 4.4], 1.05);
      // begane grond: crème bord 4,4–5,5 met letters, groene lijst, brede etalage, deur 67a, bovenlichten met lood
      k.mat('pleister').block(c.L, 4.4, 0, c.R, 5.55, WALL + 0.05, CR);
      k.mat('schrijnwerk').block(c.L, 4.0, 0, c.R, 4.4, WALL + 0.08, GR);
      k.mat('baksteen').block(c.L + 0.03, 0.02, 0, c.R - 0.03, 3.98, WALL - 0.02, BR);
      k.mat('pleister').block(c.L, 0, WALL, c.s(1.05), 2.5, WALL + 0.04, CR); // crème omlijsting deur 67a
      k.mat('schrijnwerk').block(c.s(0.12), 0, WALL + 0.04, c.s(0.98), 2.4, WALL + 0.09, GR);
      k.pane(c.s(0.55), 2.6, 3.7, 0.9, { z: WALL + 0.04, colour: GR, glass: LOOD, cols: 2, rows: 2, frame: 0.05, depth: 0.06 });
      for (const [a, b] of [[2.0, 2.85], [2.85, 3.7], [3.7, 4.5]]) k.pane(c.s((a + b) / 2), 2.75, 3.75, b - a - 0.04, { z: WALL + 0.04, colour: GR, glass: LOOD, cols: 2, rows: 3, frame: 0.05, depth: 0.06 });
      k.mat('schrijnwerk').block(c.s(2.0), 0, WALL + 0.02, c.s(4.5), 1.1, WALL + 0.1, GR); // groene stootplaat
      k.block(c.s(1.95), 2.4, WALL + 0.02, c.s(4.55), 2.95, WALL + 0.1, 'f2efe6'); // wit bord boven de etalage
      k.pane(c.s(3.25), 1.1, 2.4, 2.5, { z: WALL + 0.02, colour: GR, glass: '1d2328', cols: 3, rows: 1, frame: 0.07, depth: 0.08 });
      merkBord(k, 'THE CABIN', { x: c.s(2.7), y: 4.55, z: WALL + 0.05, w: 4.2, h: 0.6, tekst: 'THE CABIN', bord: false, fg: LET, font: 'archivo', frac: 0.9 });
    },
  });
}

// afgeschuinde hoek met deur 67 en tegelbekleding
{
  const c = huis(k, {
    knoop: 'cabin-hoek', W: gH.breedte, mat: 'baksteen', col: BR, eave: 10.4, winCol: KOZ, glass: '1d2328', puiH: 4.4,
    rows: [{ y0: 5.7, y1: 8.0, cols: [0.75], w: 0.75, rows: 4, paneO: { colour: KOZ } }, { y0: 8.5, y1: 10.1, cols: [0.75], w: 0.75, rows: 3, paneO: { colour: KOZ } }],
    cornice: { y: 10.4, col: CR, big: 1.2 },
    roof: { y0: 10.8, y1: 11.2, diep: 8, col: DAK, uit: 0.25 },
    extra: (c) => {
      k.mat('pleister').block(c.L + 0.03, 0.45, 0, c.R - 0.03, 3.3, WALL + 0.05, CR); // crème tegels
      k.block(c.L, 4.4, 0, c.R, 5.55, WALL + 0.05, CR);
      k.mat('natuursteen').block(c.L + 0.03, 0, 0, c.R - 0.03, 0.45, WALL + 0.06, '25282a'); // zwarte tegelplint
      k.mat('schrijnwerk').block(c.s(0.28), 0, WALL + 0.05, c.s(1.22), 2.4, WALL + 0.1, GR); // deur 67
      k.pane(c.s(0.75), 3.7, 4.3, 0.8, { z: WALL + 0.04, colour: GR, glass: LOOD, cols: 2, rows: 1, frame: 0.05, depth: 0.06 });
      k.mat('pleister').block(c.L - 0.35, 3.3, 0, c.R + 0.35, 3.6, WALL + 0.55, CR); // luifel
      k.mat('schrijnwerk').block(c.L, 3.6, 0, c.R, 4.4, WALL, GR);
    },
  });
}

// oostgevel (geschat: de foto's tonen haar alleen onder een scherpe hoek)
{
  const W = gO.breedte, kols = [], bw = 2.5; for (let x = 1.4; x < W - 0.9; x += bw) kols.push(x);
  huis(k, {
    knoop: 'cabin-oost', W, mat: 'baksteen', col: BR, eave: 10.4, winCol: KOZ, glass: '1d2328', puiH: 4.4,
    rows: [
      { y0: 5.7, y1: 8.0, cols: kols, w: 1.15, rows: 4, paneO: { colour: KOZ, cols: 2 } },
      { y0: 8.5, y1: 10.1, cols: kols, w: 1.15, rows: 3, paneO: { colour: KOZ, cols: 2 } },
    ],
    cornice: { y: 10.4, col: CR, big: 1.2 },
    roof: { y0: 10.8, y1: 11.2, diep: 8, col: DAK, uit: 0.25 },
    extra: (c) => {
      boven(c, kols, 1.15);
      k.mat('baksteen').block(c.L + 0.03, 0.02, 0, c.R - 0.03, 4.38, WALL - 0.02, BR);
      k.mat('pleister').block(c.L, 4.4, 0, c.s(4.5), 5.55, WALL + 0.05, CR); // het crème bord loopt nog even door
      k.mat('schrijnwerk').block(c.L, 4.0, 0, c.s(4.5), 4.4, WALL + 0.08, GR);
      for (let x = 1.2; x < W - 0.8; x += bw) k.pane(c.s(x + 0.5), 1.0, 3.6, 1.6, { z: WALL + 0.03, colour: GR, glass: '1d2328', cols: 2, rows: 3, frame: 0.07, depth: 0.08 });
      k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.5, WALL + 0.05, '25282a');
    },
  });
}

// ── Kleine Haddingestraat 1-3 (BAG 0014100010920558, h 8,76, 1984): Heineken-trapgevel aan de noordkant (6,7 m): wit met rode kozijnen en deuren, donkere plint,
//    vier trappen met donkere deksteen, neonletters Heineken op de top. Rood #6d5254 gemeten (Mapillary 202151628416302, 2018-09-04, vak 646,556,48,78, `--schaduw --wit 702,488,20,118`: witte pilaster in dezelfde schaduw);
//    wit geschat (ankerwit #e9e6de). Frontaal gezien (17 px/cm-schaal: gevel 590 px = 6,7 m). Zij- en achtergevel niet gezien.
{
  const g = gevel('0014100010920558', [-26.1, 473.4], [-19.5, 472.2]);
  const W = g.breedte, ROOD = '6d5254', WIT = 'e9e6de', PLINT = '25282a';
  huis(k, {
    knoop: 'heineken-noord', W, mat: 'pleister', col: WIT, eave: 4.45, winCol: ROOD, glass: '1d2328', puiH: 3.75,
    rows: [],
    roof: { y0: 4.5, y1: 8.4, diep: 10, col: DAK, uit: 0.2 },
    extra: (c) => {
      // trapgevel (met de twee vensters als gat) boven de fascia
      const hol = [2.6, 4.3].map((x) => rect(c.s(x) - 0.65, 4.4, c.s(x) + 0.65, 7.3));
      k.mat('pleister').slab(gableOutline('trap', { x0: c.L, x1: c.R, y0: 4.45, top: 8.6, neck: 4.1, steps: 4 }), 0, WALL, WIT, { holes: hol });
      for (const x of [2.6, 4.3]) k.pane(c.s(x), 4.4, 7.3, 1.3, { z: WALL - 0.06, colour: ROOD, glass: '1d2328', cols: 2, rows: 4, frame: 0.07, depth: 0.1 });
      k.mat('pleister').block(c.L + 0.03, 0.02, 0, c.R - 0.03, 3.73, WALL - 0.02, WIT);
      k.block(c.L, 3.75, 0, c.R, 4.4, WALL + 0.07, WIT); // fascia
      k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.45, WALL + 0.05, PLINT);
      k.mat('schrijnwerk').block(c.s(0.34), 0, WALL + 0.02, c.s(1.53), 3.5, WALL + 0.08, ROOD); // deur links
      k.block(c.s(5.54), 0, WALL + 0.02, c.s(6.6), 3.5, WALL + 0.08, ROOD); // deur rechts
      k.pane(c.s(3.5), 0.8, 3.5, 2.9, { z: WALL + 0.02, colour: ROOD, glass: '1d2328', cols: 2, rows: 3, frame: 0.08, depth: 0.08 });
      merkBord(k, 'Heineken', { x: c.s(W / 2), y: 8.6, z: 0.0, w: 3.0, h: 0.55, tekst: 'Heineken', bord: false, fg: 'a8323a', font: 'archivoBlack', frac: 0.95 });
    },
  });
}

const delen = [
  { knoop: 'cabin-zuid', bag: '0014100010934669', gevel: gZ },
  { knoop: 'cabin-hoek', bag: '0014100010934669', gevel: gH },
  { knoop: 'cabin-oost', bag: '0014100010934669', gevel: gO },
  { knoop: 'heineken-noord', bag: '0014100010920558', gevel: gevel('0014100010920558', [-26.1, 473.4], [-19.5, 472.2]) },
];
save('kleine-haddingestraat-1', k, delen, { bron: 'docs/panden/kleine-haddingestraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
