// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 8: de dubbele Huurman-gevel 43a + 41 (Plato, 1892) op de oostwand en vier wederopbouwblokken op de
// westwand: 34, 32 (Van Os), 30 (Zeeman) en 26. Oostwand: gevels kijken naar het westen (links = noord); westwand: gevels
// kijken naar het oosten (links = zuid). Bronnen, gezien/geschat en gemeten kleuren: docs/panden/oude-ebbingestraat-8.md.
// Bakken: node scripts/bake/oude-ebbingestraat-8.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// ── Oude Ebbingestraat 43a (BAG 0014100010920499, 6,9 m, 1892) + 41, 41a (BAG 0014100010923190, 5,6 m, 1892, rijksmonument
//    486061): één neo-maniëristische dubbelgevel van Huurman. Boven een zwart marmeren pui (jaren 50) twee verdiepingen rode
//    perssteen met witte hoeklisenen met tandlijst, drie assen per pand (de middenas met witte pilasters en een gebogen kroon
//    boven het onderraam), witte kroonlijst, daarboven per pand een trapgevel met wit stucwerk en een dakraam, schilddak.
//    Zwarte pui met twee keer PLATO in crème letters op het bovenlicht, rolluiken. Kleur gemeten op Commons 'LG-Groningen- 164.JPG'
//    (2013-09-08, zonfoto, `--zon --wb`): baksteen vak 640,460,18,160 met wb 612,470,14,120 (wit pilaster zelfde zon) → #814e42
//    (zonder wb #804e45: wb poetst het rood niet weg), wit #d5dae9 (vak 612,470,14,120), zwart marmer #232529 (vak 700,665,200,25),
//    dak #616063 (vak 560,145,150,20). Maten: Commons 164 en 'Groningen Oude Ebbingestraat 41-43.JPG' (frontaal, 82 px/m op de
//    BAG-breedte); assen in foto-breuken per helft, hoogtes (pui 5,2 m, kroonlijst 11 m, top 14,6 m) geschat uit de verhoudingen. ──
const BRICK = '814e42', WIT = 'd5dae9', MARMER = '232529', LEI = '616063', RAAM = '1d2328';
const g43a = gevel('0014100010920499', [-1.6, -119.1], [1.2, -112.8]);
const g41 = gevel('0014100010923190', [1.2, -112.8], [3.6, -107.7]);

/** Eén helft van de Plato-gevel: axes = x van links in m (voor de 3 ramen), top = { x0, x1, top, dormer }. */
function plato(knoop, g, { axes, ornate, top, deurLinks }) {
  huis(k, {
    knoop, W: g.breedte, mat: 'baksteen', col: BRICK, eave: 11.0, winCol: WIT, glass: RAAM, sillCol: WIT,
    puiH: 5.2,
    rows: [
      { y0: 5.5, y1: 7.85, cols: axes, w: 1.0, rows: 2, paneO: { colour: '2a2e30', transom: 6.95, top: { cols: 1 }, cols: 1 }, sill: false },
      { y0: 8.5, y1: 10.5, cols: axes, w: 0.95, rows: 2, paneO: { colour: '2a2e30', transom: 9.7, top: { cols: 1 }, cols: 1 }, sill: false },
    ],
    top: { kind: 'trap', x0: top.x0, x1: top.x1, top: top.top, neck: 0.9, steps: 2, col: BRICK },
    cornice: { y: 11.0, col: WIT, big: 1.5, mat: 'pleister' },
    roof: { y0: 11.2, y1: 13.4, diep: 8, col: LEI, uit: 0.2 },
    pui: (c) => {
      const { W, L, R, s } = c;
      k.mat('natuursteen');
      k.block(L, 0, 0, L + 0.5, 5.2, WALL + 0.07, MARMER); k.block(R - 0.5, 0, 0, R, 5.2, WALL + 0.07, MARMER);
      k.block(L, 4.55, 0, R, 5.2, WALL + 0.07, MARMER); // fries
      k.block(L, 0, 0, R, 0.35, WALL + 0.09, MARMER); // plint
      // bovenlicht met kleine ruitjes: crème kozijnen, donker glas, PLATO in crème letters
      k.pane(s(W / 2), 3.55, 4.55, W - 1.0, { z: WALL - 0.02, colour: 'cfc9ae', glass: '1c2022', cols: Math.round((W - 1.0) / 0.55), rows: 1, frame: 0.06, depth: 0.06 });
      merkBord(k, 'Plato', { x: s(W / 2), y: 3.62, z: WALL + 0.05, w: Math.min(3.3, W - 1.6), h: 0.85, tekst: 'PLATO', bord: false, fg: 'ddd5a8', font: 'archivoBlack', depth: 0.05, frac: 0.82, slant: 0.2 });
      // winkelpui: grijs rolluik en een etalage; bij 43a links een open ingang
      const x0 = deurLinks ? 2.55 : 0.55;
      k.mat('schrijnwerk');
      k.block(s(x0), 0.35, WALL - 0.03, R - 0.5, 3.55, WALL + 0.04, '8e9194');
      for (let y = 0.5; y < 3.5; y += 0.14) k.block(s(x0), y, WALL + 0.04, R - 0.5, y + 0.02, WALL + 0.055, '6f7276');
      if (deurLinks) { k.mat('glas'); k.add([[L + 0.5, 0.35, WALL - 0.05], [s(2.5), 0.35, WALL - 0.05], [s(2.5), 3.55, WALL - 0.05], [L + 0.5, 3.55, WALL - 0.05]], [[0, 1, 2, 3]], '0f1213'); }
    },
    extra: (c) => {
      const { L, R, s } = c;
      k.mat('pleister');
      // witte hoeklisenen met tandlijst over de volle hoogte tussen pui en kroonlijst
      for (const x of [L, R - 0.3]) {
        k.block(x, 5.2, 0, x + 0.3, 11.0, WALL + 0.03, WIT);
        for (let y = 5.5; y < 10.8; y += 0.55) k.block(x + (x === L ? 0.3 : -0.2), y, 0, x + (x === L ? 0.5 : 0), y + 0.3, WALL + 0.03, WIT);
      }
      k.block(L, 5.2, 0, R, 5.38, WALL + 0.07, WIT); // waterlijst boven de pui
      // middenas: witte pilasters en een gebogen kroon boven het onderraam
      const m = axes[ornate];
      for (const dx of [-0.68, 0.5]) k.block(s(m) + dx, 5.4, 0, s(m) + dx + 0.18, 7.9, WALL + 0.1, WIT);
      k.block(s(m) - 0.75, 7.9, 0, s(m) + 0.75, 8.3, WALL + 0.14, WIT);
      k.block(s(m) - 0.5, 8.3, 0, s(m) + 0.5, 8.45, WALL + 0.1, WIT);
      for (const x of axes) { k.block(s(x) - 0.62, 7.85, 0, s(x) + 0.62, 7.97, WALL + 0.08, WIT); k.block(s(x) - 0.6, 10.5, 0, s(x) + 0.6, 10.62, WALL + 0.08, WIT); } // dorpel/boogdeksel
      // trapgevel: wit stucwerk als randlijst en dakraam
      const gx = s((top.x0 + top.x1) / 2);
      k.block(gx - 0.8, 11.4, WALL, gx + 0.8, 11.55, WALL + 0.1, WIT);
      k.block(s(top.x0) - 0.05, 11.0, 0, s(top.x1) + 0.05, 11.2, WALL + 0.06, WIT);
      k.pane(gx, 11.9, 13.2, 0.85, { z: WALL - 0.02, colour: WIT, glass: RAAM, cols: 1, rows: 2, frame: 0.08, depth: 0.08 });
      k.block(gx - 0.55, 13.2, 0, gx + 0.55, 13.42, WALL + 0.1, WIT);
      k.block(gx - 0.18, top.top - 0.35, 0, gx + 0.18, top.top, WALL + 0.05, WIT);
    },
  });
}
// 43a: 3 ramen links (foto-breuken 0,25 / 0,52 / 0,81 van de helft), 41: 0,18 / 0,45 / 0,72; middenas = het ornamentramen.
plato('oe43a-voor', g43a, { axes: [1.75, 3.6, 5.55], ornate: 1, top: { x0: 1.3, x1: 5.5, top: 15.2 }, deurLinks: true });
plato('oe41-voor', g41, { axes: [1.0, 2.55, 4.05], ornate: 1, top: { x0: 0.6, x1: 4.6, top: 14.6 }, deurLinks: false });

// ── Oude Ebbingestraat 34, 34a-c, 36, 36a, 36b (BAG 0014100010917791, 8,1 m, 1954, BAG 9,2 m): wederopbouw, grijze geglazuurde
//    baksteen (Mapillary 759457231405083, 2020-06-09, dashcam schuin van het noorden; wb op de straat 1000,950,300,60, vak 1700,100,140,120
//    bewolkt → #81878a; geschat: dashcam, wb op asfalt). Links drie boven elkaar uitkragende erkers met olijfgroen-gele kozijnen,
//    rechts een vlakke wand met kleine vierkante raampjes; donkere glazen pui onder een witte luifelrand. Indeling gezien (schuin),
//    maten en onderste verdieping geschat. ──
const g34 = gevel('0014100010917791', [-10.8, -100.3], [-13.8, -107.8]);
huis(k, {
  knoop: 'oe34-voor', W: g34.breedte, mat: 'baksteen', col: '81878a', eave: 9.0, winCol: 'c9ccc4', glass: '1d2328', sillCol: 'c9ccc4', puiH: 3.9,
  rows: [
    { y0: 5.2, y1: 6.5, cols: [6.3], w: 0.75, rows: 2, paneO: { colour: 'c9ccc4' } },
    { y0: 7.7, y1: 8.7, cols: [6.3], w: 0.75, rows: 2, paneO: { colour: 'c9ccc4' } },
  ],
  roof: { y0: 9.1, y1: 10.8, diep: 8, col: '4a4d4a', uit: 0.2 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.3, WALL + 0.05, '3a3d40');
    k.pane(c.s(c.W / 2), 0.3, 3.6, c.W - 0.3, { z: WALL - 0.03, colour: '23272b', glass: '15191c', cols: 4, rows: 1, frame: 0.1, depth: 0.08 });
    k.mat('pleister').block(c.L - 0.05, 3.6, 0, c.R + 0.05, 3.95, WALL + 0.55, 'd4d6d0'); // witte luifelrand
  },
  extra: (c) => {
    // drie erkers (olijfgroen-gele kozijnen) boven elkaar op de linkerhelft
    for (const [y0, y1] of [[4.0, 5.6], [5.8, 7.4], [7.6, 9.0]]) {
      k.mat('schrijnwerk').block(c.s(0.5), y0, WALL, c.s(4.3), y1, WALL + 0.45, '8d8a3c');
      k.mat('glas');
      k.add([[c.s(0.65), y0 + 0.25, WALL + 0.46], [c.s(4.15), y0 + 0.25, WALL + 0.46], [c.s(4.15), y1 - 0.2, WALL + 0.46], [c.s(0.65), y1 - 0.2, WALL + 0.46]], [[0, 1, 2, 3]], '27343a');
      for (let i = 1; i < 5; i++) k.mat('schrijnwerk').block(c.s(0.5 + (i * 3.8) / 5) - 0.025, y0 + 0.25, WALL + 0.45, c.s(0.5 + (i * 3.8) / 5) + 0.025, y1 - 0.2, WALL + 0.5, 'cfd2c8');
    }
  },
});

// ── Oude Ebbingestraat 32, 32-1 (BAG 0014100010955903, 15,6 m, 1956, gemeentelijk monument): Van Os-pand. Onder een zware donkere
//    luifelband (breed vlak, donkerzwart, schuin naar achteren) een open glazen pui met tassen; erboven bruine baksteen met een balkon
//    met smeedijzeren hek, een breed raam en pieren in grijsbruine baksteen. Mapillary 960171231434846 (2020-06-09, dashcam):
//    fries vak 1500,310,150,60 → #1e2125; baksteenpijler vak 1415,80,22,180 → #5e5c57 (beide bewolkt, wb asfalt 700,900,300,60: geschat).
//    VAN OS-bord (wit op zwart) gezien; indeling van de bovenverdiepingen deels geschat. ──
const g32 = gevel('0014100010955903', [-7.4, -82.8], [-11.4, -97.9]);
huis(k, {
  knoop: 'oe32-voor', W: g32.breedte, mat: 'baksteen', col: '5e5c57', eave: 12.4, winCol: 'c9ccc4', glass: '1d2328', sillCol: 'c9ccc4', puiH: 4.0,
  rows: [
    { y0: 4.9, y1: 6.5, cols: [1.4, 5.0, 11.6], w: 1.3, rows: 3, paneO: { colour: 'c9ccc4', cols: 2 } },
    { y0: 7.6, y1: 9.3, cols: [1.4, 5.0, 11.6], w: 1.3, rows: 3, paneO: { colour: 'c9ccc4', cols: 2 } },
    { y0: 10.4, y1: 12.0, cols: [1.4, 5.0, 11.6], w: 1.3, rows: 3, paneO: { colour: 'c9ccc4', cols: 2 } },
  ],
  roof: { y0: 12.5, y1: 14.0, diep: 9, col: '4a4d4a', uit: 0.2 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.25, WALL + 0.05, '2a2d30');
    k.pane(c.s(c.W / 2), 0.25, 3.5, c.W - 0.4, { z: WALL - 0.03, colour: '1e2125', glass: '14181b', cols: 8, rows: 1, frame: 0.1, depth: 0.08 });
    // luifelband: donkerzwart, onder schuin naar achteren
    k.mat('pleister').block(c.L - 0.05, 3.5, 0, c.R + 0.05, 4.0, WALL + 0.9, '1e2125');
    merkBord(k, 'Van Os', { x: c.s(c.W * 0.86), y: 2.75, z: WALL + 0.02, w: 1.7, h: 0.5, tekst: 'VAN OS', bord: true, bg: '14181b', fg: 'f2f2f0', font: 'archivoBlack', frac: 0.55, bordDiepte: 0.05 });
  },
  extra: (c) => {
    // balkon met smeedijzeren hek boven de pui (linkerbalkon bij s ≈ 3)
    k.mat('natuursteen').block(c.s(2.9), 4.0, 0, c.s(4.6), 4.2, WALL + 0.8, 'b8bab2');
    k.mat('schrijnwerk');
    for (let x = 2.95; x < 4.6; x += 0.14) k.block(c.s(x), 4.2, WALL + 0.76, c.s(x) + 0.02, 5.1, WALL + 0.78, '1f2224');
    k.block(c.s(2.9), 5.08, WALL + 0.74, c.s(4.6), 5.14, WALL + 0.8, '1f2224');
    k.mat('baksteen');
    for (const x of [3.0, 6.7, 9.0]) k.block(c.s(x), 4.0, WALL, c.s(x + 0.45), 12.4, WALL + 0.05, '4c4842'); // donkerdere pieren (steen)
    k.mat('natuursteen').block(c.L - 0.05, 12.4, 0, c.R + 0.05, 12.7, WALL + 0.2, 'b8bab2');
  },
});

// ── Oude Ebbingestraat 30, 30a, 30b, 30c (BAG 0014100010941659, 10,3 m, 1956, BAG 14,0 m): Zeeman-blok. Beneden een groene en een gele pui
//    met geel Zeeman-luifel (zonnescherm met bord ZEEMAN, blauwe letters op geel) en een groene winkelpui; erboven drie lagen
//    antraciet/blauwgrijze borstweringen met witte kozijnen en grote ruiten, bruine baksteenstroken tussen de assen. Mapillary
//    229261242301570 (2020-06-09, dashcam): paneel vak 1660,130,20,50 bewolkt + wb asfalt 700,900,300,60 → #616370 (geschat);
//    ruiten en gele Zeeman-affiches gezien, assen en hoogtes geschat. ──
const g30 = gevel('0014100010941659', [-4.7, -72.9], [-7.4, -82.8]);
huis(k, {
  knoop: 'oe30-voor', W: g30.breedte, mat: 'baksteen', col: '616370', eave: 13.2, winCol: 'dfe2dc', glass: '3a424a', sillCol: 'dfe2dc', puiH: 4.1,
  rows: [
    { y0: 4.9, y1: 7.2, cols: [2.3, 6.6], w: 2.0, rows: 3, paneO: { colour: 'dfe2dc', cols: 2, glass: '5a636c' } },
    { y0: 7.9, y1: 10.2, cols: [2.3, 6.6], w: 2.0, rows: 3, paneO: { colour: 'dfe2dc', cols: 2, glass: '5a636c' } },
    { y0: 10.9, y1: 13.0, cols: [2.3, 6.6], w: 2.0, rows: 3, paneO: { colour: 'dfe2dc', cols: 2, glass: '5a636c' } },
  ],
  roof: { y0: 13.3, y1: 14.8, diep: 9, col: '4a4d4a', uit: 0.2 },
  pui: (c) => {
    const { s, W, L, R } = c;
    k.mat('natuursteen').block(L, 0, 0, R, 0.25, WALL + 0.05, '3a3d40');
    k.pane(s(W * 0.28), 0.25, 3.6, W * 0.52, { z: WALL - 0.03, colour: '2f5a3f', glass: '1a2a22', cols: 3, rows: 1, frame: 0.1, depth: 0.08 }); // groene pui
    k.pane(s(W * 0.79), 0.25, 3.6, W * 0.38, { z: WALL - 0.03, colour: 'e8c81a', glass: '2a2d2a', cols: 2, rows: 1, frame: 0.12, depth: 0.08 }); // gele pui
    // gele luifel (schuin) boven de gele pui en bord
    k.mat('pleister').add([[s(W * 0.58), 3.7, WALL + 0.02], [R, 3.7, WALL + 0.02], [R, 3.35, WALL + 1.3], [s(W * 0.58), 3.35, WALL + 1.3]], [[0, 1, 2, 3], [3, 2, 1, 0]], 'e8c81a');
    merkBord(k, 'Zeeman', { x: s(W * 0.79), y: 3.72, z: WALL + 0.02, w: 3.0, h: 0.45, tekst: 'ZEEMAN', bord: true, bg: 'e8c81a', fg: '1b3a8a', font: 'archivoBlack', frac: 0.7, bordDiepte: 0.05 });
    merkBord(k, 'Zeeman', { x: s(W * 0.28), y: 3.7, z: WALL + 0.02, w: 2.0, h: 0.3, tekst: 'GALL', bord: false, fg: 'e8e8e0', font: 'archivo', frac: 0.7 });
  },
  extra: (c) => {
    // witte lisenen tussen de assen, bruine baksteenstroken
    k.mat('pleister');
    for (const x of [0.1, 4.45, 8.8]) k.block(c.s(x), 4.1, 0, c.s(x + 0.2), 13.2, WALL + 0.08, 'dfe2dc');
    k.mat('baksteen');
    k.block(c.s(4.55), 4.1, 0, c.s(4.95), 13.2, WALL + 0.04, '6a5648');
    k.mat('natuursteen').block(c.L - 0.05, 13.2, 0, c.R + 0.05, 13.5, WALL + 0.2, 'b8bab2');
  },
});

// ── Oude Ebbingestraat 26, 26a, 26b (BAG 0014100010941660, 6,5 m, 1954, BAG 12,8 m): smal pand van donkerbruine baksteen,
//    vier lagen smalle witte staande ramen in twee assen, erker met witte kozijnen op de tweede laag, een lichte lijst boven
//    de gevel en een groene winkelpui (OSM: Holland & Barrett). Mapillary 229261242301570 (2020-06-09, dashcam, schuin); baksteen vak
//    1435,150,25,100 bewolkt + wb asfalt 700,900,300,60 → #565353 (geschat). Indeling gezien (schuin), maten geschat. ──
const g26 = gevel('0014100010941660', [-0.8, -58.1], [-2.4, -64.4]);
huis(k, {
  knoop: 'oe26-voor', W: g26.breedte, mat: 'baksteen', col: '565353', eave: 12.0, winCol: 'dfe2dc', glass: '1d2328', sillCol: 'dfe2dc', puiH: 3.9,
  rows: [
    { y0: 4.5, y1: 6.3, cols: [1.5, 4.9], w: 0.75, rows: 3, paneO: { colour: 'dfe2dc' } },
    { y0: 7.1, y1: 8.9, cols: [1.5, 4.9], w: 0.75, rows: 3, paneO: { colour: 'dfe2dc' } },
    { y0: 9.7, y1: 11.5, cols: [1.5, 4.9], w: 0.75, rows: 3, paneO: { colour: 'dfe2dc' } },
  ],
  top: { kind: 'trap', x0: 0.4, x1: 6.1, top: 13.4, neck: 2.2, steps: 1, col: '565353' },
  roof: { y0: 12.1, y1: 13.6, diep: 8, col: '4a4d4a', uit: 0.2 },
  pui: (c) => {
    k.mat('natuursteen').block(c.L, 0, 0, c.R, 0.25, WALL + 0.05, '3a3d40');
    k.pane(c.s(c.W / 2), 0.25, 3.45, c.W - 0.4, { z: WALL - 0.03, colour: '1f4a35', glass: '16241c', cols: 3, rows: 1, frame: 0.1, depth: 0.08 });
    k.mat('pleister').block(c.L, 3.45, 0, c.R, 3.9, WALL + 0.12, '1f4a35');
    merkBord(k, 'Holland & Barrett', { x: c.s(c.W / 2), y: 3.5, z: WALL + 0.12, w: 4.6, h: 0.34, tekst: 'HOLLAND & BARRETT', bord: false, fg: 'e8e8e0', font: 'archivoBlack', frac: 0.8, depth: 0.02 });
  },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.05, 12.0, 0, c.R + 0.05, 12.25, WALL + 0.18, 'd9d4c0');
    k.mat('schrijnwerk').block(c.s(0.5), 6.7, WALL, c.s(2.6), 9.2, WALL + 0.4, 'dfe2dc'); // erker (geschat)
    k.mat('glas').add([[c.s(0.62), 6.9, WALL + 0.41], [c.s(2.48), 6.9, WALL + 0.41], [c.s(2.48), 9.0, WALL + 0.41], [c.s(0.62), 9.0, WALL + 0.41]], [[0, 1, 2, 3]], '1d2328');
  },
});

const delen = [
  { knoop: 'oe43a-voor', bag: '0014100010920499', gevel: g43a },
  { knoop: 'oe41-voor', bag: '0014100010923190', gevel: g41 },
  { knoop: 'oe34-voor', bag: '0014100010917791', gevel: g34 },
  { knoop: 'oe32-voor', bag: '0014100010955903', gevel: g32 },
  { knoop: 'oe30-voor', bag: '0014100010941659', gevel: g30 },
  { knoop: 'oe26-voor', bag: '0014100010941660', gevel: g26 },
];
save('oude-ebbingestraat-8', k, delen, { bron: 'docs/panden/oude-ebbingestraat-8.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
