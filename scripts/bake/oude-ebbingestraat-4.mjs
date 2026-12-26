// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 4. Even kant (west, gevels kijken naar het oosten; links = zuid): 54-erker (BAG 958707), 58a-c, 60, 62.
// Oneven kant (oost, gevels kijken naar het westen; links = noord): 65, 63, 61-3 (Ebbinghuis-noordstuk).
// Bakken: node scripts/bake/oude-ebbingestraat-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/oude-ebbingestraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { erker, kapel, etalage, band, speklagen, WIT, GLAS, WALL } from './oe45Kit.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const DAK = '696c75'; // lei/pan (Commons LG-Groningen- 183, vak 660,320,50,40 --schaduw --wit 566,628,28,14)
const HOUT = '3f3942'; // donker houtwerk/pui (Commons Former Coop 2019, vak 100,400,150,40, bewolkt)
const ZWART = '2a2a2e';

/** Winkelpui: plint, etalage, pilasters en fascia; `naam` krijgt een bord op de fascia. */
function winkel(c, o) {
  const hoog = o.hoogte, top = o.top ?? hoog - 1.1, W = c.W, kader = o.kader ?? ZWART;
  k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.35, WALL + 0.06, o.plint ?? kader);
  let x0 = 0.3, x1 = W - 0.3;
  if (o.deur) {
    const { x, w } = o.deur;
    k.pane(c.s(x), 0.1, top - 0.1, w, { z: WALL - 0.06, colour: o.deur.col ?? kader, glass: o.deur.glas ?? GLAS, cols: 1, rows: 1, frame: 0.09, depth: 0.1 });
    if (x < W / 2) x0 = x + w / 2 + 0.15; else x1 = x - w / 2 - 0.15;
  }
  etalage(k, c, x0, x1, 0.35, top, { colour: kader, cols: o.cols ?? 3, glass: o.glas ?? GLAS });
  k.mat('schrijnwerk').block(c.L + 0.01, 0.35, 0, c.s(0.3), top, WALL + 0.1, kader).block(c.s(W - 0.3), 0.35, 0, c.R - 0.01, top, WALL + 0.1, kader);
  band(k, c, top, hoog, o.fascia ?? kader, 0.1);
  if (o.naam) merkBord(k, o.naam, { x: c.s(W / 2), y: top + 0.12, z: WALL + 0.1, w: o.bordW ?? W - 0.8, h: hoog - top - 0.24, bg: o.bg, fg: o.fg, font: o.font, bord: o.bord ?? true, bordDiepte: 0.04, pad: 0.1 });
}

// ── Oude Ebbingestraat 62 (BAG 0014100010932605, 5,63 m, BAG h 9,1; 1920): bruine baksteen, twee lagen hoge ramen met witte kozijnen, gezien op een dashcamfoto vanaf het noorden; donkere glazen pui. OSM 2025: The Tee Company (kleding), stijl geschat.
//    Kleur: Mapillary 865106964041484 (2020-06-09, bewolkt dashcam), vak 1625,60,18,100 --bewolkt --wb 500,880,300,80 (asfalt) → #4e4947 (geschat: bewolkt, dashcam, smal vak).
//    Indeling (3 assen, 2 lagen, kroonlijst) uit Coop-foto 2019 en Mapillary; hoogtes geschat. ──
const g62 = gevel('0014100010932605', [-48.3, -187.2], [-46.7, -181.8]);
huis(k, {
  knoop: 'oe62-voor', W: g62.breedte, mat: 'baksteen', col: '4e4947', eave: 11.2, puiH: 4.7, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 5.1, y1: 7.5, cols: [1.0, 2.8, 4.6], w: 1.15, rows: 4 },
    { y0: 8.0, y1: 10.2, cols: [1.0, 2.8, 4.6], w: 1.15, rows: 4 },
  ],
  cornice: { y: 10.9, col: 'd9d4c6', big: 0.8 },
  roof: { y0: 11.3, y1: 13.2, diep: 6, col: DAK, uit: 0.25 },
  pui: (c) => winkel(c, { hoogte: 4.7, naam: 'THE TEE COMPANY', bg: '1b1b1f', fg: 'f2f2f2', font: 'archivoBlack', cols: 3 }),
});

// ── Oude Ebbingestraat 60 (BAG 0014100010906492, 5,66 m, BAG h 7,73; 1650, monument): donkere bruinpaarse baksteen, drie assen met witte kozijnen (boven lagere ramen), olijfgroen-donkere pui. OSM 2025: Okaphone (nr. 60); de Coop-foto 2019 toont OKAPHONE onder het buurhuis: positie geschat.
//    Kleur: GESCHAT = nr. 62 (#4e4947): vak 1315,100,25,80 op Mapillary 865106964041484 gaf #2e2a2d (bijna zwart, in de erkerschaduw) en de Coop-foto 2019 is overbelicht (vak 1328,250,18,120 → #c0b3ba, 9 % geklipt). ──
const g60 = gevel('0014100010906492', [-46.7, -181.8], [-45, -176.4]);
huis(k, {
  knoop: 'oe60-voor', W: g60.breedte, mat: 'baksteen', col: '4e4947', eave: 10.0, puiH: 4.6, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 5.0, y1: 7.3, cols: [1.0, 2.85, 4.7], w: 1.05, rows: 4 },
    { y0: 7.9, y1: 9.0, cols: [1.0, 2.85, 4.7], w: 0.95, rows: 2 },
  ],
  cornice: { y: 9.7, col: 'c9c3b8', big: 0.7 },
  roof: { y0: 10.1, y1: 11.8, diep: 6, col: DAK, uit: 0.25 },
  pui: (c) => winkel(c, { hoogte: 4.6, kader: '3a3a30', naam: 'OKAPHONE', bg: 'ecebe8', fg: 'b3202a', font: 'archivoBlack', cols: 2, deur: { x: 0.6, w: 0.9 } }),
});

// ── Oude Ebbingestraat 58a-c (BAG 0014100010923211, 4,83 m, BAG h 7,76; 1500): oranjerode baksteen met drie boogramen beneden (hoog) en drie lage boogramen erboven, crème kozijnen en kroonlijst, zwartglazen pui met TRAINMORE (2020).
//    Kleur gemeten: Commons 'LG-Groningen- 183.JPG' (2013-09-08, CC BY-SA 3.0 nl, schaduwgevel), baksteen vak 1398,1180,25,150 en 1558,1190,22,120 --schaduw --wit 566,628,28,14 (wit lateiblok, zelfde schaduw) → #937362 / #997967 → #967565; kroonlijst vak 1220,990,300,20 (zelfde anker) → #d0c5ad.
//    Frontaal gezien (≈ 100 px/m); hoogtes uit de foto: pui 4,8 m, grote ramen 4,95–7,2, kleine 7,65–8,45, kroonlijst 9,2–9,85. ──
const g58 = gevel('0014100010923211', [-45, -176.4], [-43, -172]);
const CR58 = 'd0c5ad';
huis(k, {
  knoop: 'oe58-voor', W: g58.breedte, mat: 'baksteen', col: '967565', eave: 9.2, puiH: 4.8, winCol: CR58, glass: GLAS,
  rows: [
    { y0: 4.95, y1: 7.15, cols: [0.85, 2.4, 3.85], w: 1.25, arch: 0.4, rows: 4, paneO: { colour: CR58, arched: 0.4 } },
    { y0: 7.65, y1: 8.45, cols: [0.85, 2.4, 3.85], w: 1.2, arch: 0.3, rows: 2, paneO: { colour: CR58, arched: 0.3 } },
  ],
  cornice: { y: 9.2, col: CR58, big: 1.2 },
  roof: { y0: 9.9, y1: 11.0, diep: 6, col: '4c4f55', uit: 0.25 },
  pui: (c) => winkel(c, { hoogte: 4.8, top: 3.75, naam: 'TRAINMORE', bg: '1a1a1d', fg: 'f2f2f2', font: 'archivoBlack', cols: 3, kader: '25252a' }),
});

// ── Oude Ebbingestraat 54 (erkerhuis, BAG 0014100010958707, zonder adres in BAG; deurbordje 54; 5,77 m, BAG h 8,76 (foto ≈ 16 m); 1875): donkerrode baksteen met witte banden, driezijdige houten erker op witte console, balkonrailing, drie hoge ramen met houten bovenlichten en gouden frieslijst, witte kroonlijst, leien mansardedak met dakkapel; beneden donkerbruine houten pui met boogetalage (2019/2020), TRAINMORE.
//    Kleur gemeten: Commons 'LG-Groningen- 183.JPG' (2013-09-08, schaduwgevel), baksteen vak 552,700,35,110 en 765,720,20,100 --schaduw --wit 566,628,28,14 (wit blok tussen de ramen, zelfde schaduw) → #9b857d / #a18d84 → #9e8980; leien vak 660,320,50,40 (zelfde anker) → #696c75.
//    Hout/pui: Commons 'Former Coop supermarket' (2019, bewolkt), vak 100,400,150,40 → #3f3942 (geschat, bewolkt). Maten uit de frontale foto (99,6 px/m): erker 4,9–9,4 m, bovenramen 10,1–12,5, kroonlijst 13,3–13,9, dakkapel tot 16 m. ──
const gE = gevel('0014100010958707', [-40.5, -166.8], [-43, -172]);
const BRE = '9e8980';
huis(k, {
  knoop: 'oe54e-voor', W: gE.breedte, mat: 'baksteen', col: BRE, eave: 13.4, puiH: 5.0, winCol: HOUT, glass: GLAS,
  rows: [{ y0: 10.15, y1: 12.5, cols: [1.15, 2.88, 4.45], w: 1.2, rows: 5, paneO: { colour: HOUT, cols: 2 } }],
  cornice: { y: 13.4, col: WIT, big: 1.3 },
  roof: { y0: 13.8, y1: 16.2, diep: 5, col: DAK, uit: 0.35 },
  pui: (c) => {
    // donkere gepleisterde pui met boogetalage en deur (Coop-foto 2019); wanden dicht, gaten voor de kozijnen
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.3, WALL + 0.06, '2a2528');
    k.pane(c.s(0.85), 0.3, 3.4, 1.25, { z: WALL - 0.06, colour: HOUT, glass: GLAS, cols: 1, rows: 1, frame: 0.1, depth: 0.1 }); // deur
    k.pane(c.s(3.1), 0.3, 3.5, 2.75, { z: WALL - 0.06, colour: WIT, glass: GLAS, cols: 3, rows: 1, frame: 0.08, depth: 0.1 });
    k.pane(c.s(5.2), 0.3, 3.4, 0.75, { z: WALL - 0.06, colour: WIT, glass: GLAS, cols: 1, rows: 1, frame: 0.08, depth: 0.1 });
    k.mat('pleister').block(c.L + 0.01, 3.5, 0, c.R - 0.01, 5.0, WALL + 0.09, HOUT);
    k.block(c.L + 0.01, 0.3, 0, c.s(0.22), 3.5, WALL + 0.09, HOUT).block(c.s(1.5), 0.3, 0, c.s(1.72), 3.5, WALL + 0.09, HOUT).block(c.s(4.5), 0.3, 0, c.s(4.82), 3.5, WALL + 0.09, HOUT).block(c.s(5.6), 0.3, 0, c.R - 0.01, 3.5, WALL + 0.09, HOUT);
    merkBord(k, 'TRAIN MORE', { x: c.s(3.1), y: 3.75, z: WALL + 0.09, w: 2.2, h: 0.4, tekst: 'TRAINMORE', bord: false, fg: 'f2f2f2', font: 'archivoBlack', frac: 0.9 });
  },
  extra: (c) => {
    erker(k, c, { x0: 0.2, x1: 5.55, y0: 5.4, y1: 9.35, uit: 0.85, hout: HOUT, glas: '4a5660', dak: DAK, cols: 3, rows: 3, zij: 0.85 });
    // balkonrailing boven de erker
    k.mat('schrijnwerk').block(c.s(0.55), 9.7, 0, c.s(5.2), 9.8, WALL + 0.1, HOUT);
    for (let x = 0.7; x < 5.2; x += 0.22) k.block(c.s(x), 9.8, WALL, c.s(x) + 0.04, 10.55, WALL + 0.06, HOUT);
    k.block(c.s(0.55), 10.5, 0, c.s(5.2), 10.6, WALL + 0.1, HOUT);
    // witte vensterbanken/latei: witte blokken tussen de ramen (zie foto)
    k.mat('natuursteen'); for (const x of [1.15, 2.88, 4.45]) { k.block(c.s(x) - 0.75, 12.55, 0, c.s(x) + 0.75, 12.72, WALL + 0.07, WIT); k.block(c.s(x) - 0.7, 12.85, 0, c.s(x) + 0.7, 13.15, WALL + 0.04, 'd8b860'); }
    kapel(k, c, c.W / 2, 14.0, 15.6, 1.4, WIT, HOUT, GLAS, DAK);
  },
});

// ── Oude Ebbingestraat 65 (BAG 0014100010909159, 6,45 m, BAG h 9,17; 1915): crème pand met houten erker op de verdieping, hoge ramen met witte kozijnen, brede kroonlijst; beneden donkere pui (OSM 2024: Game Mania).
//    Kleur: GESCHAT (#e0dccf): de dashcamvakken (Mapillary 306694254416422, 2020, vak 112,60,30,70 --wb asfalt → #6a6c73) vielen deels op lucht; geen foto met een zuivere muur. Indeling uit Mapillary 306 en 815 (2012) schuin: 3 assen, twee lagen en erker; geschat. ──
const g65 = gevel('0014100010909159', [-34.7, -194.9], [-32.6, -188.8]);
huis(k, {
  knoop: 'oe65-voor', W: g65.breedte, mat: 'pleister', col: 'e0dccf', eave: 11.0, puiH: 4.6, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 5.2, y1: 7.6, cols: [1.1, 5.2], w: 1.15, rows: 4 },
    { y0: 8.2, y1: 10.2, cols: [1.1, 3.2, 5.2], w: 1.1, rows: 4 },
  ],
  cornice: { y: 10.8, col: WIT, big: 1.1 },
  roof: { y0: 11.2, y1: 12.9, diep: 6, col: DAK, uit: 0.3 },
  extra: (c) => erker(k, c, { x0: 2.0, x1: 4.45, y0: 5.4, y1: 7.7, uit: 0.6, hout: '5a4a3e', dak: DAK, cols: 2, rows: 3, zij: 0.45, kap: 0.25 }),
  pui: (c) => winkel(c, { hoogte: 4.6, kader: '2a2a2e', naam: 'GAME MANIA', bg: '1b1b1f', fg: 'e0e0e0', font: 'archivoBlack', cols: 3, deur: { x: 5.5, w: 0.9 } }),
});

// ── Oude Ebbingestraat 63 / Hofstraat 3-4 (BAG 0014100010923210, 5,22 m, BAG h 11,3; 1915): donkerbruine baksteen als de Ebbinghuis-wand, witte kozijnen met uitgebouwde raamkasten (bay), zwarte pui (OSM 2024: Foto Argenta).
//    Kleur: GESCHAT (#6c5348 = Ebbinghuis, Mapillary 815437865749449 --zon): de dashcamvakken (Mapillary 306694254416422, vak 105,170,45,130 → #1c1d1e) geven vrijwel zwart (diepe schaduw/onderbelicht). Indeling: Mapillary 306 (schuin). ──
const g63 = gevel('0014100010923210', [-32.6, -188.8], [-30.8, -183.9]);
huis(k, {
  knoop: 'oe63-voor', W: g63.breedte, mat: 'baksteen', col: '6c5348', eave: 11.2, puiH: 4.4, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 4.9, y1: 7.0, cols: [1.1, 3.4], w: 1.3, rows: 3, paneO: { cols: 2 } },
    { y0: 7.8, y1: 9.9, cols: [1.1, 3.4], w: 1.3, rows: 3, paneO: { cols: 2 } },
  ],
  cornice: { y: 10.9, col: '4a3a33', big: 0.8 },
  roof: { y0: 11.3, y1: 13.0, diep: 6, col: DAK, uit: 0.3 },
  pui: (c) => winkel(c, { hoogte: 4.4, kader: '1f1f22', naam: 'FOTO ARGENTA', bg: '1f1f22', fg: 'd9322a', font: 'archivoBlack', cols: 2 }),
});

// ── Oude Ebbingestraat 61-3 (BAG 0014100010938849, 8,55 m, BAG h 10,58; 1935): noordstuk van het Ebbinghuis: donkerrood-bruine baksteen met witte kozijnen in groepen, zwart natuurstenen pui met etalages. Zie plak 5 voor 61 en 61-1.
//    Kleur gemeten: Mapillary 815437865749449 (2012-08-04, zon, west-gevel), baksteen vak 20,390,50,45 --zon → #695045 en 250,310,25,60 → #72564c → #6c5348; pui (graniet) vak 20,470,170,20 --zon → #67564f. ──
const g613 = gevel('0014100010938849', [-30.4, -183], [-26.9, -175.2]);
const EBB = '6c5348', EGR = '67564f';
huis(k, {
  knoop: 'oe613-voor', W: g613.breedte, mat: 'baksteen', col: EBB, eave: 10.4, puiH: 4.2, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 4.7, y1: 6.1, cols: [1.45, 5.6], w: 1.55, rows: 3, paneO: { cols: 3 } },
    { y0: 4.7, y1: 6.1, cols: [3.15, 4.15], w: 0.75, rows: 3 },
    { y0: 4.7, y1: 6.1, cols: [7.6], w: 1.1, rows: 3 },
    { y0: 7.4, y1: 8.8, cols: [1.45, 5.6], w: 1.55, rows: 3, paneO: { cols: 3 } },
    { y0: 7.4, y1: 8.8, cols: [3.15, 4.15], w: 0.75, rows: 3 },
    { y0: 7.4, y1: 8.8, cols: [7.6], w: 1.1, rows: 3 },
  ],
  roof: { y0: 10.4, y1: 12.9, diep: 7, col: '3a3d44', uit: 0.3 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 3.4, 0, c.R - 0.01, 4.2, WALL + 0.06, EGR);
    etalage(k, c, 0.3, 4.0, 0.2, 3.4, { colour: '2a2a2e', cols: 3 }); etalage(k, c, 4.3, c.W - 0.3, 0.2, 3.4, { colour: '2a2a2e', cols: 3 });
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.2, WALL + 0.06, EGR);
    k.block(c.s(4.0), 0.2, 0, c.s(4.3), 3.4, WALL + 0.08, EGR);
  },
  extra: (c) => { kapel(k, c, 2.2, 10.4, 12.0, 1.2, WIT, WIT, GLAS, DAK); kapel(k, c, 6.3, 10.4, 12.0, 1.2, WIT, WIT, GLAS, DAK); },
});

const delen = [
  { knoop: 'oe62-voor', bag: '0014100010932605', gevel: g62 },
  { knoop: 'oe60-voor', bag: '0014100010906492', gevel: g60 },
  { knoop: 'oe58-voor', bag: '0014100010923211', gevel: g58 },
  { knoop: 'oe54e-voor', bag: '0014100010958707', gevel: gE },
  { knoop: 'oe65-voor', bag: '0014100010909159', gevel: g65 },
  { knoop: 'oe63-voor', bag: '0014100010923210', gevel: g63 },
  { knoop: 'oe613-voor', bag: '0014100010938849', gevel: g613 },
];
save('oude-ebbingestraat-4', k, delen, { bron: 'docs/panden/oude-ebbingestraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
void speklagen; void roofBack;
