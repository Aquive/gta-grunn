// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 7: oostkop bij de Rademarkt. Noordwand (even, gevels kijken naar het zuidoosten... zie doc): Weeva/Martini Hotel (8-10) en Oosterstraat 71 (Four Rose's); westwand (oneven): 9a, 5, 3 en BAG 0014100010941745 (zonder adres).
// Bakken: node scripts/bake/gedempte-zuiderdiep-7.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gedempte-zuiderdiep-7.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkVerticaal } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const WIT = 'f2f2f2', GLAS = '1d2328', GEEL = 'e8b83a', CREME = 'f4f0e0';

/** Gestreepte luifel (geel/wit) van x0 tot x1 aan de gevel, onderkant op y, 1,0 m uitstekend. */
const luifel = (c, x0, x1, y, uit = 1.0, stroken = 6) => {
  k.mat('pleister');
  const n = Math.max(2, Math.round(((x1 - x0) / (stroken > 0 ? 0.35 : 1)))), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = c.s(x0 + i * w), b = c.s(x0 + (i + 1) * w), col = i % 2 ? CREME : GEEL;
    k.add([[a, y + 0.85, WALL + 0.02], [b, y + 0.85, WALL + 0.02], [b, y, WALL + uit], [a, y, WALL + uit]], [[0, 3, 2, 1]], col);
  }
  k.add([[c.s(x0), y + 0.85, WALL + 0.02], [c.s(x0), y, WALL + uit], [c.s(x0), y, WALL + 0.02]], [[0, 1, 2]], GEEL);
  k.add([[c.s(x1), y + 0.85, WALL + 0.02], [c.s(x1), y, WALL + 0.02], [c.s(x1), y, WALL + uit]], [[0, 1, 2]], GEEL);
};

// ── Weeva / Martini Hotel (BAG 0014100010953684, gevel 41,84 m, BAG h 14,76; gemeentelijk monument 'W.E.E.V.A., Gedempte Zuiderdiep 8/10', neoclassicisme, 1850, ANNO 1874): lange rij van donkerrode baksteen met witte lijstgevels en kroonlijst, 3–4 lagen, grijsgroene pilasters, gestreepte luifels boven het terras, bord WEEVA. Links (noordoost) het hotel, rechts het hoge einde bij de glazen toren.
//    Kleur gemeten: Commons '20130420 Gedempte Zuiderdiep 8-10 (vm Hotel WEEVA - Martini Hotel) Groningen NL.jpg' (2013-04-20, zonnig, lage zon op de gevel), baksteen vak 881,345,20,50 --zon --wb 905,330,3,85 (wit kozijn in dezelfde zon) → #6f5c53 (controle met wb 850,244,40,6: #6e5c52); hotelpilaster vak 410,420,10,30 → #7b7c7a; kroonlijst vak 905,232,50,10 → #a0998e (zon, wb).
//    Schuin gezien (±45°): assen op de ritmiek van de foto (15 assen, 2,75 m), verdiepingen 3 links / 4 rechts uit de foto; hoogtes uit BAG + verhouding. ──
const gW = gevel('0014100010953684', [302.3, 402.6], [269.6, 428.7]);
const BRW = '6f5c53', PIL = '7b7c7a', KROON = 'a0998e';
const colsW = Array.from({ length: 15 }, (_, i) => 1.5 + 2.75 * i);
const colsR = colsW.filter((x) => x > 13.5);
huis(k, {
  knoop: 'zd8-10-voor', W: gW.breedte, mat: 'baksteen', col: BRW, eave: 13.4, winCol: WIT, glass: GLAS,
  zones: [{ x0: 0, x1: 5.6, col: PIL, eave: 11.0 }, { x0: 5.6, x1: 14.0, col: BRW, eave: 11.0 }, { x0: 14.0, x1: gW.breedte, col: BRW, eave: 13.4 }],
  rows: [
    { y0: 1.1, y1: 2.8, cols: colsW.filter((x) => Math.abs(x - 29.0) > 1.2), w: 1.15, rows: 3, paneO: { colour: WIT } },
    { y0: 4.0, y1: 6.5, cols: colsW, w: 1.2, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.3, y1: 9.7, cols: colsW, w: 1.2, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.5, y1: 12.3, cols: colsR, w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 11.1, y1: 13.0, diep: 8, col: '929d96', uit: 0.3 },
  extra: (c) => {
    cornice(k, c.s(0), c.s(14.0), 11.0, KROON, 1.1);
    cornice(k, c.s(14.0), c.R, 13.4, KROON, 1.3);
    roofBack(k, c.s(14.0), c.R - 0.05, 13.5, 14.76, 9, '929d96', { uit: 0.3 });
    // pilasters (grijsgroen) tussen de bundels assen
    k.mat('pleister');
    for (const x of [5.6, 14.0, 17.4, 23.2, 26.4, 33.4, 39.0]) k.block(c.s(x) - 0.22, 0, 0, c.s(x) + 0.22, x < 14 ? 11.0 : 13.4, WALL + 0.07, PIL);
    // voordeur Weeva
    k.mat('schrijnwerk').block(c.s(29.0) - 0.8, 0, WALL, c.s(29.0) + 0.8, 2.7, WALL + 0.06, '2a2e33');
    merkBord(k, 'WEEVA', { x: c.s(29.0), y: 3.0, z: WALL + 0.05, w: 2.4, h: 0.5, tekst: 'WEEVA', bord: true, bg: '2a2d2c', fg: 'f2f2f2', font: 'archivoBlack', frac: 0.7, bordDiepte: 0.08, pad: 0.15 });
    merkVerticaal(k, 'WEEVA', { x: c.s(22.1), y: 5.2, z: WALL + 0.02, w: 0.55, h: 2.6, fg: 'f2f2f2', bg: '1c1e1e', font: 'archivoBlack' });
    merkBord(k, 'MARTINI HOTEL', { x: c.s(3.0), y: 3.1, z: WALL + 0.05, w: 3.6, h: 0.5, tekst: 'MARTINI HOTEL', bord: true, bg: '2a2d2c', fg: 'd8d8d0', font: 'archivo', frac: 0.6, bordDiepte: 0.06, pad: 0.15 });
    // gestreepte luifels boven het terras
    for (const [a, b] of [[8.2, 11.0], [14.3, 17.0], [17.6, 20.0], [20.4, 22.6], [25.8, 28.0], [30.6, 33.0], [35.2, 38.0]]) luifel(c, a, b, 2.9, 1.0);
    // terrasschutting (hout)
    k.mat('schrijnwerk').block(c.s(7.0), 0, WALL + 1.2, c.s(40.5), 1.0, WALL + 1.28, 'a8742c');
  },
});

// ── Oosterstraat 71 / Gedempte Zuiderdiep (BAG 0014100010920591, 6,39 m, BAG h 10,17; rijksmonument 18607, lijstgevel 1800; Four Rose's): donkerrode baksteen, twee lagen witte ramen met kroonlijst, houten winkelpui in oker met donkergrijze plint en een rode vaandelplaat.
//    Kleur gemeten: Commons 'LG-Groningen- Oosterstraat 71.JPG' (2013-09-08, zon van opzij), baksteen vak 560,420,40,30 --zon --wb 650,430,5,85 (wit kozijn) → #7d6160 (zonder wb: roze #a98074; hoek-meetvak 560,480,17,30 met wb #b37e7b: lichte hoek, niet gebruikt); pui vak 600,520,25,8 --zon --wb → #825127 (7 % overbelicht: geschat); plint donkergrijs: geschat #3a3d40.
//    Hoek frontaal-schuin gezien; assen uit de foto (2 per laag). ──
const g71 = gevel('0014100010920591', [287, 370.8], [292.7, 367.9]);
huis(k, {
  knoop: 'oo71-voor', W: g71.breedte, mat: 'baksteen', col: '7d6160', eave: 8.9, winCol: WIT, glass: GLAS, puiH: 3.8,
  rows: [
    { y0: 4.3, y1: 6.5, cols: [1.5, 4.8], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.0, y1: 8.4, cols: [1.5, 4.8], w: 1.2, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.9, col: 'e8e2d4', big: 1.2 },
  roof: { y0: 9.0, y1: 10.17, diep: 6, col: '8e8a78', uit: 0.25 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, WALL - 0.03, c.R - 0.01, 0.5, WALL + 0.07, '3a3d40'); // plint
    k.mat('schrijnwerk').block(c.L + 0.01, 3.3, WALL - 0.03, c.R - 0.01, 3.78, WALL + 0.14, '825127'); // fries
    for (const x of [0.2, 3.2, c.W - 0.2]) k.block(c.s(x) - 0.15, 0.5, WALL - 0.03, c.s(x) + 0.15, 3.3, WALL + 0.12, '825127');
    k.pane(c.s(1.6), 0.55, 3.25, 2.5, { z: WALL - 0.02, colour: '825127', glass: GLAS, cols: 1, rows: 2, frame: 0.06, depth: 0.06 });
    k.pane(c.s(4.7), 0.55, 3.25, 2.6, { z: WALL - 0.02, colour: '825127', glass: GLAS, cols: 1, rows: 2, frame: 0.06, depth: 0.06 });
  },
});

// ── ZD 3 (BAG 0014100010923281, 9,57 m, BAG h 14,45; 1935; De Oude Wacht): rode baksteen, vier lagen met erkers (drie ruiten) en witte kozijnen, gele/witte luifels boven de pui.
//    Kleur gemeten: Mapillary 313856513567906 (2020-06-26 10:51, zon schuin op de gevel), baksteen vak 1568,375,95,80 --zon --wb 1693,512,14,88 (wit kozijn van 41745, zelfde zon) → #705c56.
//    Schuin gezien; assen en erkers uit de foto, hoogtes uit BAG, pui geschat. ──
const g3 = gevel('0014100010923281', [261.9, 391.6], [270, 386.5]);
huis(k, {
  knoop: 'zd3-voor', W: g3.breedte, mat: 'baksteen', col: '705c56', eave: 12.8, winCol: WIT, glass: GLAS, puiH: 3.7,
  rows: [
    { y0: 4.1, y1: 6.4, cols: [2.0, 7.4], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.1, y1: 9.4, cols: [2.0], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 10.1, y1: 12.2, cols: [2.0], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 12.9, y1: 14.45, diep: 8, col: '8c978f', uit: 0.25 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L, 3.3, 0, c.R, 3.7, WALL + 0.1, 'e8e2d4');
    k.pane(c.s(4.8), 0.1, 3.3, 8.0, { z: WALL - 0.04, colour: '3a3a36', glass: GLAS, cols: 6, rows: 2, frame: 0.07, depth: 0.07 });
  },
  extra: (c) => {
    // erker (drie ruiten) boven de pui, rechts: lagen 2–4
    k.mat('baksteen').block(c.s(7.4) - 1.25, 6.8, 0, c.s(7.4) + 1.25, 12.6, WALL + 0.55, '705c56');
    for (const [y0, y1] of [[7.1, 9.4], [10.1, 12.2]]) {
      k.pane(c.s(7.4), y0, y1, 1.9, { z: WALL + 0.56, colour: WIT, glass: GLAS, cols: 3, rows: 4, frame: 0.06, depth: 0.06 });
    }
    luifel(c, 0.4, 3.8, 3.0, 1.0); luifel(c, 5.6, 9.2, 3.0, 1.0);
  },
});

// ── BAG 0014100010941745 (adres onbekend, 10,84 m, BAG h 9,3; 1800; geen verblijfsobject; naast nr. 3, tussen 3 en de Oosterstraat): bruinrode baksteen, twee lagen witte ramen, gele/witte luifels en een groene deur.
//    Kleur gemeten: Mapillary 313856513567906, baksteen vak 1680,340,35,25 --zon --wb 1693,512,14,88 → #6a5c58.
//    Schuin gezien; assen en luifels uit de foto, rechterhelft (naar de Oosterstraat) geschat. ──
const gX = gevel('0014100010941745', [270, 386.5], [278.6, 379.9]);
huis(k, {
  knoop: 'zd-x41745-voor', W: gX.breedte, mat: 'baksteen', col: '6a5c58', eave: 8.6, winCol: WIT, glass: GLAS, puiH: 3.7,
  rows: [
    { y0: 4.0, y1: 6.3, cols: [1.7, 4.7, 7.7], w: 1.35, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.8, y1: 8.1, cols: [1.7, 4.7, 7.7], w: 1.25, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.6, col: 'e8e2d4', big: 0.9 },
  roof: { y0: 8.7, y1: 9.3, diep: 8, col: 'a6a495', uit: 0.2 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L, 3.3, 0, c.R, 3.7, WALL + 0.1, 'e8e2d4');
    k.pane(c.s(3.6), 0.1, 3.3, 5.4, { z: WALL - 0.04, colour: '3a3a36', glass: GLAS, cols: 4, rows: 2, frame: 0.07, depth: 0.07 });
    k.pane(c.s(8.0), 0.1, 3.3, 3.4, { z: WALL - 0.04, colour: '2f4a3a', glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.07 }); // groene deur/pui
  },
  extra: (c) => { luifel(c, 0.3, 6.4, 2.9, 1.0); luifel(c, 6.5, 10.4, 2.9, 1.0); },
});

// ── ZD 5 (BAG 0014100010920603, 4,46 m, BAG h 11,65; 1915; Proeflokaal 't Kelderke): olijfgroen stuc, drie lagen met witte kozijnen, groen-wit gestreepte luifel boven de pui.
//    Kleur gemeten: Mapillary 313856513567906, vak 1420,445,25,60 --zon --wb 1693,512,14,88 (klein vak, schuin gezien) → #737461.
//    Schuin en van ver gezien: assen geschat (2 per laag), pui en dak geschat. ──
const g5 = gevel('0014100010920603', [258.2, 394.1], [261.9, 391.6]);
huis(k, {
  knoop: 'zd5-voor', W: g5.breedte, mat: 'pleister', col: '737461', eave: 10.3, winCol: WIT, glass: GLAS, puiH: 3.3,
  rows: [
    { y0: 3.8, y1: 6.0, cols: [1.1, 3.35], w: 1.0, rows: 4, paneO: { colour: WIT } },
    { y0: 6.7, y1: 8.8, cols: [1.1, 3.35], w: 1.0, rows: 4, paneO: { colour: WIT } },
  ],
  cornice: { y: 10.3, col: 'e8e2d4', big: 0.9 },
  roof: { y0: 10.4, y1: 11.65, diep: 7, col: '7f8a80', uit: 0.2 },
  pui: (c) => {
    k.pane(c.s(2.23), 0.1, 3.0, 3.6, { z: WALL - 0.04, colour: '2f3a32', glass: GLAS, cols: 3, rows: 2, frame: 0.07, depth: 0.07 });
  },
  extra: (c) => {
    k.mat('pleister'); const a = c.s(0.1), b = c.s(g5.breedte - 0.1);
    k.add([[a, 3.55, WALL + 0.02], [b, 3.55, WALL + 0.02], [b, 2.8, WALL + 1.0], [a, 2.8, WALL + 1.0]], [[0, 3, 2, 1]], "2f5a3c");
  },
});

// ── ZD 9a (BAG 0014100010941770, 8,87 m, BAG h 12,94; 1850; woningen 9a/9d/9k): GESCHAT, geen foto van dit pand: rood geschilderde gevel met witte omlijsting zoals de buren op de foto, vier lagen, rechthoekige ramen.
//    Kleur: buurpand (rood) vak 1335,290,50,70 van Mapillary 547262029595119 --zon --wb 1300,247,14,85 → #856b62 (buur, GESCHAT voor dit pand).
const g9a = gevel('0014100010941770', [242.6, 402.9], [250.3, 398.5]);
huis(k, {
  knoop: 'zd9a-voor', W: g9a.breedte, mat: 'baksteen', col: '856b62', eave: 11.6, winCol: WIT, glass: GLAS, puiH: 3.4,
  rows: [
    { y0: 3.9, y1: 6.2, cols: [1.7, 4.45, 7.2], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.9, y1: 9.1, cols: [1.7, 4.45, 7.2], w: 1.2, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 9.6, y1: 11.2, cols: [1.7, 4.45, 7.2], w: 1.1, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 11.6, col: 'e8e2d4', big: 1.0 },
  roof: { y0: 11.7, y1: 12.94, diep: 8, col: '7b847b', uit: 0.2 },
  pui: (c) => {
    k.mat('schrijnwerk').block(c.L, 3.0, 0, c.R, 3.4, WALL + 0.1, 'e8e2d4');
    k.pane(c.s(2.2), 0.1, 2.9, 3.2, { z: WALL - 0.04, colour: '3a3a36', glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.07 });
    k.pane(c.s(6.4), 0.1, 2.9, 3.2, { z: WALL - 0.04, colour: '3a3a36', glass: GLAS, cols: 2, rows: 2, frame: 0.07, depth: 0.07 });
  },
});

const delen = [
  { knoop: 'zd8-10-voor', bag: '0014100010953684', gevel: gW },
  { knoop: 'oo71-voor', bag: '0014100010920591', gevel: g71 },
  { knoop: 'zd3-voor', bag: '0014100010923281', gevel: g3 },
  { knoop: 'zd-x41745-voor', bag: '0014100010941745', gevel: gX },
  { knoop: 'zd5-voor', bag: '0014100010920603', gevel: g5 },
  { knoop: 'zd9a-voor', bag: '0014100010941770', gevel: g9a },
];
save('gedempte-zuiderdiep-7', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-7.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
