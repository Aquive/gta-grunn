// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Pelsterstraat, plak 6. Oostwand (even; gevels kijken naar het westen, links = noord): 56-60 (BAG …917800, incl. zijgevel Bruine Ruiterstraat 10 aan de noordkant), 62 (…934637).
// Westwand, zuidhoek: Gedempte Zuiderdiep 43 / Pelsterstraat 59-63 (BAG …920548), twee gevels (GZ-zijde en Pelsterstraat-zijde).
// Niet gebakken (geen bruikbare foto): Pelsterstraat 48/50 (BAG …924800) en 51 (De Pelster, …924784).
// Bakken: node scripts/bake/pelsterstraat-6.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/pelsterstraat-6.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const L0 = 0.01;
const CREAM = 'e6dfc8', DONKER = '1c2a2e', GLAS = '1d2328';
const bandjes = (c, ys, col, h = 0.16) => { k.mat('natuursteen'); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + 0.05, col); };

// ── Pelsterstraat 56-60 (BAG 0014100010917800, 15,02 m, BAG h 6,06; 1850; gemeentelijk monument Bruine Ruiterstraat 10): laag, donker geverfd baksteen (60 en 58), crème vensteromlijstingen, forse crème kroonlijst, pannendak met twee dakramen.
//    Gezien: Commons 'Pelsterstraat 60.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt, frontaal; 215 px/m). Alleen nr. 60 (rechts, 5,4 m) en een stuk van 58 zijn gezien; 56 en de rest van 58 (s 0–8) zijn GESCHAT.
//    Kleur (bewolkt = geschat): nr. 60 baksteen vak 765,1200,100,250 → #7a5f65; nr. 58 vak 330,1150,150,400 → #714d4e; dak vak 700,500,300,200 → #a48f81; kozijn #f5f2e9 is overbelicht (31 %): geschat #e6dfc8.
const g60 = gevel('0014100010917800', [74, 459.1], [79.7, 473]);
huis(k, {
  knoop: 'pe60-voor', W: g60.breedte, mat: 'baksteen', col: '7a5f65', eave: 3.9, winCol: CREAM, glass: GLAS,
  zones: [{ x0: 0, x1: 9.6, col: '714d4e', eave: 3.9 }, { x0: 9.6, x1: g60.breedte, col: '7a5f65', eave: 3.9 }],
  rows: [
    { y0: 1.0, y1: 3.0, cols: [10.6, 12.4], w: 1.15, rows: 4, paneO: { colour: DONKER, cols: 2 } },
    { y0: 1.0, y1: 3.0, cols: [8.6], w: 1.05, rows: 4, paneO: { colour: DONKER, cols: 2 } },
    { y0: 1.0, y1: 3.0, cols: [1.7, 4.0], w: 1.1, rows: 4, paneO: { colour: DONKER, cols: 2 } }, // geschat
  ],
  cornice: { y: 3.9, col: CREAM, big: 1.4 },
  roof: { y0: 4.0, y1: 6.4, diep: 6, col: 'a48f81', uit: 0.25 },
  extra: (c) => {
    // crème omlijsting om elk raam (foto: ~12 cm breed), dorpel grijsblauw
    k.mat('schrijnwerk');
    for (const [x, w] of [[10.6, 1.15], [12.4, 1.15], [8.6, 1.05], [1.7, 1.1], [4.0, 1.1]]) {
      k.block(c.s(x) - w / 2 - 0.1, 0.9, WALL, c.s(x) - w / 2, 3.1, WALL + 0.05, CREAM);
      k.block(c.s(x) + w / 2, 0.9, WALL, c.s(x) + w / 2 + 0.1, 3.1, WALL + 0.05, CREAM);
      k.block(c.s(x) - w / 2 - 0.1, 3.0, WALL, c.s(x) + w / 2 + 0.1, 3.1, WALL + 0.05, CREAM);
    }
    // deur van nr. 60 (rechts): zwarte deur met crème omlijsting en bovenlicht
    const dx = c.s(14.15);
    k.block(dx - 0.62, 0, WALL, dx + 0.62, 3.1, WALL + 0.05, CREAM);
    k.block(dx - 0.48, 0.05, WALL + 0.05, dx + 0.48, 2.25, WALL + 0.09, '1c2428');
    k.pane(dx, 2.35, 3.0, 0.96, { z: WALL + 0.06, colour: DONKER, glass: GLAS, cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    // deur 56/58 (geschat)
    const d2 = c.s(6.3);
    k.block(d2 - 0.55, 0, WALL, d2 + 0.55, 3.0, WALL + 0.05, CREAM);
    k.block(d2 - 0.45, 0.05, WALL + 0.05, d2 + 0.45, 2.6, WALL + 0.09, '2a2e33');
  },
});

// ── Bruine Ruiterstraat 10 (zelfde BAG; gemeentelijk monument, pakhuis met verdieping en zolder, halfronde lichtvensters naast het hijsluik): noordelijke kopgevel van 5,28 m aan de steeg, donkere baksteen, groene dubbele deur met latten-bovenlicht, groen hijsluik met luifel.
//    Gezien: Commons 'Groningen Bruine Ruiterstraat 10 Gedempte Zuiderdiep 39.JPG' (2010-10-09, CC BY-SA 3.0 nl; schuin, bewolkt). Kleur: baksteen vak 480,500,110,500 → #6f5c56 (bewolkt = geschat). Hoogten geschat uit de foto (goot ±7 m, nok ±9,9 m; BAG h 6,06 = gemiddelde over het hele pand).
const gB = gevel('0014100010917800', [78.8, 456.9], [74, 459.1]);
const BR10 = '6f5c56', GROEN = '35473d';
{
  const W = gB.breedte, EAVE = 7.0, TOP = 9.9;
  const c = huis(k, {
    knoop: 'br10-voor', W, mat: 'baksteen', col: BR10, eave: EAVE, winCol: GROEN, glass: GLAS,
    rows: [
      { y0: 3.9, y1: 4.7, cols: [0.9], w: 0.5, arch: 0.25, rows: 2, sill: false, paneO: { colour: GROEN, arched: 0.25, cols: 1 } },
      { y0: 6.0, y1: 6.7, cols: [0.9, 4.4], w: 0.45, arch: 0.22, rows: 2, sill: false, paneO: { colour: GROEN, arched: 0.22, cols: 1 } },
    ],
    roof: { y0: EAVE, y1: TOP, diep: 6, col: '8a4c3a', uit: 0.15 },
    extra: (c) => {
      // kopgevel (driehoek) boven de dakrand
      k.mat('baksteen').slab([[c.L, EAVE], [c.R, EAVE], [(c.L + c.R) / 2, TOP]], 0, WALL, BR10);
      // grote dubbele deur met latten-bovenlicht
      k.mat('schrijnwerk');
      k.block(c.s(2.5) - 1.0, 0, WALL, c.s(2.5) + 1.0, 2.65, WALL + 0.07, GROEN);
      k.block(c.s(2.5) - 1.0, 2.65, WALL, c.s(2.5) + 1.0, 3.2, WALL + 0.05, 'cfc8b4'); // latten-bovenlicht
      k.block(c.s(2.5) - 0.02, 0.05, WALL + 0.07, c.s(2.5) + 0.02, 2.6, WALL + 0.09, '22302a');
      // hijsluik met luifel
      k.block(c.s(2.5) - 0.45, 4.2, WALL, c.s(2.5) + 0.45, 6.8, WALL + 0.06, GROEN);
      k.block(c.s(2.5) - 0.7, 6.8, WALL, c.s(2.5) + 0.7, 6.95, WALL + 0.7, '2b3a31');
      // kleine halfronde lichtvensters naast het hijsluik (rechts) en toegangsdeur rechts
      k.block(c.s(4.35) - 0.4, 0, WALL, c.s(4.35) + 0.4, 2.3, WALL + 0.05, '2d3b33');
    },
  });
}

// ── Pelsterstraat 62 (BAG 0014100010934637, 10,3 m, BAG h 10,57; 1909; café Wadapartja): GESCHAT, alleen de linker ±1,5 m is gezien: baksteen met lichter oranje banden, crème band boven de begane grond, rode deur met bovenlicht, drie lagen.
//    Kleur geschat (vakken overbelicht, 7–43 %): baksteen laag vak 1575,1300,45,350 → #b48b7c, hoog/band #d3a185/#df9f7e (ondergrenzen) → gebruikt #9c6c58 (geschat, donkerder dan de ondergrens omdat de foto hoogbelicht is) — NIET gemeten.
const g62 = gevel('0014100010934637', [79.7, 473], [83.3, 482.6]);
const B62 = '9c6c58', BAND62 = 'c98a64';
huis(k, {
  knoop: 'pe62-voor', W: g62.breedte, mat: 'baksteen', col: B62, eave: 9.6, winCol: CREAM, glass: GLAS,
  rows: [
    { y0: 1.0, y1: 3.1, cols: [3.4, 6.2, 8.8], w: 1.3, rows: 4, paneO: { colour: CREAM, cols: 2 } },
    { y0: 4.4, y1: 6.5, cols: [1.4, 3.4, 6.2, 8.8], w: 1.2, rows: 4, paneO: { colour: CREAM, cols: 2 } },
    { y0: 7.1, y1: 9.0, cols: [1.4, 3.4, 6.2, 8.8], w: 1.2, rows: 4, paneO: { colour: CREAM, cols: 2 } },
  ],
  roof: { y0: 9.7, y1: 11.3, diep: 8, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    bandjes(c, [3.35, 6.75, 9.3], BAND62, 0.3);
    k.mat('natuursteen').block(c.L - 0.02, 3.7, 0, c.R + 0.02, 4.1, WALL + 0.08, CREAM); // crème band boven de begane grond
    k.mat('schrijnwerk').block(c.s(1.0) - 0.55, 0, WALL, c.s(1.0) + 0.55, 3.2, WALL + 0.05, CREAM);
    k.block(c.s(1.0) - 0.45, 0.05, WALL + 0.05, c.s(1.0) + 0.45, 2.4, WALL + 0.09, '8f2f26'); // rode deur
    k.pane(c.s(1.0), 2.5, 3.1, 0.88, { z: WALL + 0.06, colour: CREAM, glass: GLAS, cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    k.mat('natuursteen').block(c.L - 0.05, 9.6, 0, c.R + 0.05, 9.95, WALL + 0.2, CREAM); // deklijst
  },
});

// ── Gedempte Zuiderdiep 43 / Pelsterstraat 59-63 (BAG 0014100010920548, hoek, 1901, h 12,29; gemeentelijk monument): rode baksteen met crème banden en ontlastingsbogen, hoge witte schuiframen met roedenverdeling, trapgevel, begane grond met boogvensters en mosterdgele houten pui/lijst.
//    Gezien: Commons 'Groningen - Gedempte Zuiderdiep 43.jpg' (2015-02-14, CC BY-SA 4.0; schuin vanaf het zuidoosten, lage zon, café 't Hoekje; coördinaten 53.2150,6.5676 gecontroleerd). Op het moment van de foto: Cafetaria 't Hoekje; nu OSM 'Mout' (pub): geen opschrift geplaatst (geen foto met de huidige naam).
//    Kleur: baksteen vak 650,830,50,160 --zon (geen wb; lage warme zon) → #96594f. Banden/ pui/ dak geschat (crème #d9cdb0, pui mosterdgeel #a89b55, leisteen #4c4f55). Hoogten uit de foto (125 px/m bij de hoek), GZ-gevel 4 assen, Pelsterstraat-gevel geschat (verkort gezien).
const gGZ = gevel('0014100010920548', [67.9, 490.3], [75.9, 487.1]);
const BR43 = '96594f', STEEN = 'd9cdb0', PUI = 'a89b55', WIT = 'ece8dc', DK = '4c4f55';
huis(k, {
  knoop: 'gz43-gz', W: gGZ.breedte, mat: 'baksteen', col: BR43, eave: 10.3, winCol: WIT, glass: GLAS,
  top: { kind: 'trap', top: 14.0, neck: 1.3, steps: 4, col: BR43 },
  rows: [
    { y0: 0.9, y1: 3.3, cols: [1.0], w: 0.7, arch: 0.3, rows: 3, paneO: { colour: '5a2b24', arched: 0.3 } },
    { y0: 0.9, y1: 3.3, cols: [2.4], w: 1.1, arch: 0.4, rows: 3, paneO: { colour: '5a2b24', arched: 0.4 } },
    { y0: 0.3, y1: 3.4, cols: [4.95], w: 2.2, arch: 0.6, rows: 3, paneO: { colour: '5a2b24', arched: 0.6, cols: 3 } },
    { y0: 0.9, y1: 3.4, cols: [7.4], w: 1.7, arch: 0.55, rows: 3, paneO: { colour: '5a2b24', arched: 0.55, cols: 2 } },
    { y0: 4.2, y1: 6.2, cols: [1.3, 3.0, 5.15, 7.15], w: 1.15, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.8, y1: 9.9, cols: [1.3, 3.0, 5.15, 7.15], w: 1.15, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.9, y1: 12.2, cols: [4.0], w: 0.9, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 3.5, 0, c.R + 0.03, 3.85, WALL + 0.1, PUI); // mosterdgele lijst boven de pui
    bandjes(c, [4.0, 6.4, 7.5, 10.1], STEEN);
    for (const x of [1.3, 3.0, 5.15, 7.15]) { k.block(c.s(x) - 0.7, 6.25, 0, c.s(x) + 0.7, 6.5, WALL + 0.05, STEEN); k.block(c.s(x) - 0.7, 9.95, 0, c.s(x) + 0.7, 10.2, WALL + 0.05, STEEN); }
    roofBack(k, c.L + 0.05, c.R - 0.05, 10.3, 12.5, 7, DK, { uit: 0.2 });
  },
});

const gPE = gevel('0014100010920548', [75.9, 487.1], [70.9, 472.4]);
huis(k, {
  knoop: 'gz43-pelsterstraat', W: gPE.breedte, mat: 'baksteen', col: BR43, eave: 10.3, winCol: WIT, glass: GLAS,
  zones: [{ x0: 0, x1: 9.0, col: BR43, eave: 10.3 }, { x0: 9.0, x1: gPE.breedte, col: BR43, eave: 9.0 }],
  rows: [
    { y0: 0.9, y1: 3.3, cols: [1.2, 3.4, 5.6, 7.8], w: 1.2, arch: 0.4, rows: 3, paneO: { colour: '5a2b24', arched: 0.4 } },
    { y0: 0.9, y1: 3.2, cols: [10.8, 13.0], w: 1.5, rows: 3, paneO: { colour: '5a2b24', cols: 2 } },
    { y0: 4.2, y1: 6.2, cols: [1.4, 3.6, 5.7, 7.8], w: 1.1, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 4.2, y1: 6.2, cols: [10.8, 13.0], w: 1.3, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.0, y1: 8.8, cols: [10.8, 13.0], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.8, y1: 9.9, cols: [1.4, 3.6, 5.7, 7.8], w: 1.1, rows: 5, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 9.1, y1: 12.0, diep: 7, col: DK, uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 3.5, 0, c.R + 0.03, 3.85, WALL + 0.1, PUI);
    bandjes(c, [4.0, 6.4, 7.5], STEEN);
  },
});

const delen = [
  { knoop: 'pe60-voor', bag: '0014100010917800', gevel: g60 },
  { knoop: 'br10-voor', bag: '0014100010917800', gevel: gB },
  { knoop: 'pe62-voor', bag: '0014100010934637', gevel: g62 },
  { knoop: 'gz43-gz', bag: '0014100010920548', gevel: gGZ },
  { knoop: 'gz43-pelsterstraat', bag: '0014100010920548', gevel: gPE },
];
save('pelsterstraat-6', k, delen, { bron: 'docs/panden/pelsterstraat-6.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
