// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Zwanestraat, plak 1 (westelijk stuk, tussen Oude Kijk in 't Jatstraat/Stoeldraaierstraat en nr. 37). Noordkant (oneven):
// hoekpand Zwanestraat 45-47 (crème stuc, okergele kozijnen, voor- en OKJ-gevel), 43a (wit geverfde baksteen met erker,
// Envogue), 41 (crème stuc met trapgevel, Gents), 39 (bruine baksteen, gestreepte zonneschermen), 37 (crème gevel met
// asymmetrische puntgevel). Zuidkant (even): 32-38 (wederopbouw 1949, travertijn begane grond, donkerbruine baksteen,
// voor- en Stoeldraaierstraatgevel) en 30 (okergele klokgevel, Bagels & Beans).
// Projectregel (2026-12): echte zaaknamen zoals op de foto, in huiskleur; logo's als eenvoudige vorm.
// Bakken: node scripts/bake/zwanestraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/zwanestraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat, y = hoogte.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';
import { loadMerkFonts, merkBord, letters, schijf } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Schijnvoegen (stucbossage): dunne terugliggende lijnen (horizontaal om de `step` m) tussen y0 en y1. */
const voegen = (x0, x1, y0, y1, col, step = 0.5) => {
  for (let y = y0 + step; y < y1 - 0.05; y += step) k.block(x0, y - 0.01, WALL, x1, y + 0.01, WALL + 0.006, col);
};
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Venster met omlijsting: kozijn (`pane`) in een gat; `sill` = waterlijst eronder, `lintel` = strek erboven. */
const win = (x, y0, y1, w, C, { cols = 2, transom = null, sill = true, lintel = null, frame = 0.07, top = null, glass = null } = {}) => {
  k.pane(x, y0, y1, w, { colour: C.frame, glass: glass ?? C.glass, cols, transom, frame, top });
  if (sill) k.mat(C.trimMat ?? 'pleister').block(x - w / 2 - 0.07, y0 - 0.08, 0, x + w / 2 + 0.07, y0, WALL + 0.07, C.trim);
  if (lintel) k.mat(C.trimMat ?? 'pleister').block(x - w / 2 - 0.07, y1, 0, x + w / 2 + 0.07, y1 + lintel, WALL + 0.05, C.trim);
};
/** Gestreept zonnescherm (opgerold, schuin naar voren): stroken om en om `c1`/`c2`. */
const scherm = (x0, x1, yTop, yBot, uit, c1, c2, n = 8) => {
  k.mat('schrijnwerk');
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
    k.add([[a, yTop, WALL + 0.06], [b, yTop, WALL + 0.06], [b, yBot, WALL + uit], [a, yBot, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], i % 2 ? c2 : c1);
  }
};
/** Gevel tussen twee punten (deel van een BAG-zijde): a = linkerhoek, b = rechterhoek gezien vanaf de straat, `ref` = normaal van een buur. */
const lineGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};

// ════════════════════════════ noordkant (oneven nummers) ════════════════════════════

// ── Zwanestraat 45, 47, 47a / Oude Kijk in 't Jatstraat 1a, 3a (BAG 0014100010906505): hoekpand van drie bouwlagen onder een
//    mansardedak met twee dakkapellen. Crème-grijs stuc met horizontale schijnvoegen, okergele kozijnen, gele kroonlijst
//    met oranje fries en consoles. Pui: oranjebruin houten hoekpui met paarsrode gietijzeren kolom en marineblauw
//    zonnescherm (hoek, 2014: "Stijl Company"; OSM 2026 en Mapillary 2020: Bofort), oostelijk deel met grijs zonnescherm
//    (2014: Truus & Bregje; OSM 2026: Galerie Muskee) en deur 47. Maten: Commons 'Zwanestraat 47.jpg' (2014, camerapose met de
//    solver op de gevelhoeken; kroonlijst 9,4 m, BAG-nok 13,6 m). OKJ-gevel schuin gezien: asverdeling geschat. ──
const g47 = gevel('0014100010906505', [-229.6, 135.9], [-218.6, 133]);
const g47w = gevel('0014100010906505', [-233.2, 130.3], [-230.1, 135.7]);
const C47 = { wall: 'd9d1bd', voeg: 'c9c0aa', frame: 'e2b24c', sash: 'efe8d8', glass: '2c3438', trim: 'e9d089', cornice: 'e6bf5a', frieze: 'e4a45c', timber: 'c78a30', timberD: 'a86f22', column: '7a2c46', awn: '1b2a55', awn2: 'c4c4c0', door: '203a31', roof: '40403f', shutter: '8a3a35', dorm: 'e8c35e' };
function hoek47(W, axes, { blind = null, west = false } = {}) {
  const L = -W / 2, s = (v) => L + v, R = W / 2;
  const PUI = 4.1, F1 = [4.55, 6.55], F2 = [7.35, 8.95], CB = 9.4, WW = 1.05;
  const holes = axes.flatMap((x) => [rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]), rect(s(x) - WW / 2, F2[0], s(x) + WW / 2, F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C47.wall, { holes });
  voegen(L, R, PUI, CB, C47.voeg, 0.9);
  for (const a of axes) {
    const x = s(a);
    k.mat('schrijnwerk');
    k.pane(x, F1[0], F1[1], WW, { colour: C47.frame, glass: C47.glass, cols: 2, transom: F1[1] - 0.5, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C47.frame, glass: C47.glass, cols: 2, transom: F2[1] - 0.45, frame: 0.08 });
    k.mat('pleister');
    k.block(x - WW / 2 - 0.08, F1[0] - 0.1, 0, x + WW / 2 + 0.08, F1[0], WALL + 0.07, C47.wall);
    k.block(x - WW / 2 - 0.08, F2[0] - 0.1, 0, x + WW / 2 + 0.08, F2[0], WALL + 0.07, C47.wall);
  }
  if (blind != null) {
    k.mat('pleister');
    for (const [y0, y1] of [F1, F2]) k.block(s(blind) - 0.4, y0 + 0.1, WALL, s(blind) + 0.4, y1 - 0.1, WALL + 0.025, 'cfc7b3');
  }
  // kroonlijst: gele lijst met oranje fries en consoles om de ~1,25 m
  k.mat('pleister');
  k.block(L, CB, 0, R, CB + 0.35, WALL + 0.08, C47.frieze);
  k.ledge(L - 0.04, R + 0.04, CB + 0.35, prof([[0.1, 0.06], [0.22, 0.12], [0.34, 0.2], [0.42, 0.3]]), C47.cornice);
  for (let x = L + 0.6; x < R - 0.3; x += 1.25) k.block(x - 0.07, CB - 0.28, WALL, x + 0.07, CB + 0.35, WALL + 0.17, C47.cornice);
  // mansarde achter de kroonlijst (steil onderschild, lage nok)
  const T = CB + 0.77;
  k.mat('dak').add([[L - 0.04, T, WALL + 0.35], [R + 0.04, T, WALL + 0.35], [R - 0.2, T + 2.6, WALL - 1.3], [L + 0.2, T + 2.6, WALL - 1.3], [L, T, -3.0], [R, T, -3.0]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C47.roof);
  k.mat('dak').add([[L + 0.2, T + 2.6, WALL - 1.3], [R - 0.2, T + 2.6, WALL - 1.3], [R - 0.5, T + 3.1, -3.0], [L + 0.5, T + 3.1, -3.0]], [[0, 1, 2, 3]], C47.roof);
  return { L, R, s, T, CB };
}
{
  k.node('z47-voor');
  const W = g47.breedte;
  const AX = [0.9, 2.65, 4.4, 6.15, 7.9, 9.65];
  const { L, R, s, T } = hoek47(W, AX, { blind: 10.8 });
  // dakkapellen (okergeel met rode luiken)
  for (const x of [s(2.2), s(8.2)]) {
    k.mat('schrijnwerk').block(x - 0.75, T + 0.55, WALL - 0.7, x + 0.75, T + 2.3, WALL - 0.05, C47.dorm);
    k.mat('glas').add([[x - 0.4, T + 0.85, WALL - 0.04], [x + 0.4, T + 0.85, WALL - 0.04], [x + 0.4, T + 1.9, WALL - 0.04], [x - 0.4, T + 1.9, WALL - 0.04]], [[0, 1, 2, 3]], C47.glass);
    k.mat('schrijnwerk');
    for (const sx of [-1, 1]) k.block(x + sx * 0.55 - 0.1, T + 0.85, WALL - 0.08, x + sx * 0.55 + 0.1, T + 1.95, WALL - 0.03, C47.shutter);
    k.mat('dak').add([[x - 0.85, T + 2.3, WALL - 0.05], [x + 0.85, T + 2.3, WALL - 0.05], [x + 0.85, T + 2.55, WALL - 1.1], [x - 0.85, T + 2.55, WALL - 1.1]], [[0, 1, 2, 3]], C47.roof);
  }
  // schoorsteen
  k.mat('baksteen').block(s(5.2), T + 1.2, -1.6, s(5.8), T + 3.0, -1.1, 'a24a38');
  // pui: hoekdeel (marineblauw scherm) x 0 … 6,3; oostdeel (grijs scherm) x 6,3 … einde; houten lijst op 3,7 … 4,1
  k.mat('schrijnwerk');
  k.block(L, 3.65, 0, R, 4.15, WALL + 0.18, C47.timber);
  k.ledge(L - 0.04, R, 4.15, prof([[0.22, 0.05], [0.3, 0.12]]), C47.timberD);
  k.block(L, 0, 0, s(0.35), 3.65, WALL + 0.16, C47.timber);      // hoekstijl
  k.block(s(6.2), 0, 0, s(6.4), 3.65, WALL + 0.16, C47.timber);  // tussenstijl
  k.block(R - 0.3, 0, 0, R, 3.65, WALL + 0.16, C47.timber);
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.1, '6f7073');
  // hoekdeel: etalage + deur, kolom
  k.mat('schrijnwerk');
  k.pane(s(1.5), 0.45, 3.6, 1.9, { z: WALL - 0.03, colour: C47.timberD, glass: '3a3a38', frame: 0.07, transom: 2.9, cols: 2 });
  k.pane(s(3.95), 0.45, 3.6, 3.4, { z: WALL - 0.03, colour: C47.timberD, glass: '33302c', frame: 0.07, transom: 2.9, cols: 3 });
  k.mat('ijzer').rod([s(0.5), 0.45, WALL + 0.4], [s(0.5), 3.6, WALL + 0.4], 0.09, C47.column, { n: 10 });
  // oostdeel: etalages en deur 47
  k.mat('schrijnwerk');
  k.pane(s(7.9), 0.7, 3.4, 2.2, { z: WALL - 0.03, colour: 'efe9da', glass: '55524a', frame: 0.06, transom: 2.7, cols: 2 });
  k.pane(s(10.15), 0.05, 3.4, 1.1, { z: WALL - 0.05, colour: C47.door, glass: '202422', frame: 0.07, panel: 1.0, panelColour: C47.door });
  k.block(s(6.45), 0.45, 0, s(8.9), 0.7, WALL + 0.06, 'efe9da');
  // zonneschermen (opgerold, schuin naar voren): marineblauw met wit opschrift, grijs
  k.mat('schrijnwerk');
  k.add([[s(0.45), 3.6, WALL + 0.2], [s(6.1), 3.6, WALL + 0.2], [s(6.1), 2.95, WALL + 1.15], [s(0.45), 2.95, WALL + 1.15]], [[0, 1, 2, 3], [3, 2, 1, 0]], C47.awn);
  k.block(s(0.45), 2.7, WALL + 1.1, s(6.1), 2.97, WALL + 1.17, C47.awn);
  k.add([[s(6.5), 3.55, WALL + 0.2], [R - 0.35, 3.55, WALL + 0.2], [R - 0.35, 3.0, WALL + 1.0], [s(6.5), 3.0, WALL + 1.0]], [[0, 1, 2, 3], [3, 2, 1, 0]], C47.awn2);
  k.block(s(6.5), 2.8, WALL + 0.95, R - 0.35, 3.02, WALL + 1.02, C47.awn2);
  merkBord(k, 'Bofort', { x: s(3.3), y: 2.78, z: WALL + 1.17, w: 3.4, h: 0.26, bord: false, tekst: 'BOFORT', fg: 'f2f0ea', font: 'playfair', depth: 0.01 });
  merkBord(k, 'Galerie Muskee', { x: s(9.3), y: 2.8, z: WALL + 1.02, w: 2.8, h: 0.2, bord: false, tekst: 'Galerie Muskee', fg: '4a4a4a', font: 'playfair', depth: 0.01 });
}
{
  k.node('z47-west');
  const W = g47w.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  // OKJ-gevel: zelfde opbouw, drie bouwlagen, begane grond als lage pui met segmentbogen en een blauwgroene deur
  const AX = [1.0, 3.1, 5.2];
  const { T } = hoek47(W, AX);
  // begane grond (in plaats van de pui): crème stuc met twee gevelnissen en een deur (rechts), natuurstenen plint
  k.mat('pleister').block(L, 0, 0, R, 4.15, WALL, 'e4ddcb');
  voegen(L, R, 0.6, 4.1, 'd2cab6', 0.9);
  k.mat('schrijnwerk');
  for (const a of [1.0, 3.0]) { k.pane(s(a), 0.9, 3.0, 1.0, { z: WALL - 0.03, colour: 'ece6d4', glass: '34383a', frame: 0.07, cols: 2, transom: 2.5 }); }
  k.pane(s(5.0), 0.05, 3.3, 1.0, { z: WALL - 0.04, colour: '2f5b6e', glass: '23323a', frame: 0.07, panel: 1.1, panelColour: '2f5b6e' });
  k.mat('natuursteen').block(L, 0, 0, R, 0.5, WALL + 0.05, '7a7a78');
  k.mat('schrijnwerk').block(L, 3.65, 0, R, 4.15, WALL + 0.14, C47.timber);
  // dakkapel boven as 2
  const x = s(3.1);
  k.mat('schrijnwerk').block(x - 0.7, T + 0.55, WALL - 0.7, x + 0.7, T + 2.2, WALL - 0.05, C47.dorm);
  k.mat('glas').add([[x - 0.35, T + 0.85, WALL - 0.04], [x + 0.35, T + 0.85, WALL - 0.04], [x + 0.35, T + 1.85, WALL - 0.04], [x - 0.35, T + 1.85, WALL - 0.04]], [[0, 1, 2, 3]], C47.glass);
  // straatnaambord (blauw, wit): Oude Kijk in 't Jatstraat
  k.mat('ijzer').block(s(4.2), 4.35, WALL, s(4.95), 4.5, WALL + 0.025, '1f3f7a');
}

// ── Zwanestraat 43a (BAG 0014100010934597): wit geverfde baksteen, vier bouwlagen. Op de eerste verdieping een erker
//    (driezijdig, loodglas bovenlichten, olijfgele kozijnen), erboven balkonhek en twee vensterreeksen. Pui: bruinzwart houten
//    fries met gouden "ENVOGUE", bakstenen penanten, grote etalages. Maten: Commons 'Zwanestraat - bij avond.jpg' (2016,
//    camerapose met de solver op de penanten), asverdeling en erkerbreedte uit dezelfde foto; hoogtes geschat (BAG 12,4 m). ──
const g43 = gevel('0014100010934597', [-218.6, 133], [-213.4, 131.8]);
{
  k.node('z43a-voor');
  const W = g43.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'e9e5d6', frame: 'dcd39a', glass: '2b3236', fascia: '1d1714', gold: 'd2ae58', brick: '85463a', door: 'e8e0c6', roof: '3d3f42' };
  const PUI = 4.15, EY0 = 4.55, EY1 = 7.35, F2 = [8.15, 10.2], F3 = [10.95, 12.0], CB = 12.15, TOP = 12.6;
  const AX2 = [1.55, 3.8];
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: [...AX2.flatMap((x) => [rect(s(x) - 0.55, F2[0], s(x) + 0.55, F2[1]), rect(s(x) - 0.5, F3[0], s(x) + 0.5, F3[1])]), rect(s(0.7), EY0, s(4.65), EY1)] });
  for (const x of AX2) {
    k.pane(s(x), F2[0], F2[1], 1.1, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - 0.5, frame: 0.08 });
    k.pane(s(x), F3[0], F3[1], 1.0, { colour: C.frame, glass: C.glass, cols: 2, transom: F3[1] - 0.4, frame: 0.08 });
    k.mat('pleister').block(s(x) - 0.62, F2[0] - 0.08, 0, s(x) + 0.62, F2[0], WALL + 0.07, C.wall);
    k.block(s(x) - 0.57, F3[0] - 0.08, 0, s(x) + 0.57, F3[0], WALL + 0.07, C.wall);
    k.mat('baksteen');
  }
  // erker: driezijdig, uitkragend 0,75 m; onderkant (baksteen, aflopend) op 4,3, bovenkant plat dak met hek
  k.mat('baksteen');
  const eb = [[s(0.55), EY0 - 0.25, WALL], [s(4.8), EY0 - 0.25, WALL], [s(4.2), EY0 - 0.25, WALL + 0.75], [s(1.15), EY0 - 0.25, WALL + 0.75]];
  k.add([...eb, [s(0.55), EY1 + 0.25, WALL], [s(4.8), EY1 + 0.25, WALL], [s(4.2), EY1 + 0.25, WALL + 0.75], [s(1.15), EY1 + 0.25, WALL + 0.75]],
    [[0, 1, 2, 3], [4, 7, 6, 5], [3, 2, 6, 7], [0, 3, 7, 4], [2, 1, 5, 6]], C.wall);
  k.mat('schrijnwerk');
  const zf = WALL + 0.78;
  for (const x of [1.65, 2.67, 3.7]) k.pane(s(x), EY0 + 0.15, EY1 - 0.1, 0.92, { z: zf - 0.04, colour: C.frame, glass: C.glass, cols: 1, transom: EY1 - 0.9, frame: 0.07, top: { cols: 3, rows: 2 } });
  k.mat('ijzer');
  for (let x = 1.15; x <= 4.2; x += 0.16) k.block(s(x) - 0.01, EY1 + 0.25, zf - 0.02, s(x) + 0.01, EY1 + 1.0, zf, '202224');
  k.block(s(1.15), EY1 + 0.98, zf - 0.02, s(4.2), EY1 + 1.02, zf, '202224');
  // kroonlijst en dak
  k.mat('pleister').block(L, CB, 0, R, CB + 0.18, WALL + 0.07, 'f1ede0');
  k.ledge(L - 0.03, R + 0.03, CB + 0.18, prof([[0.1, 0.06], [0.22, 0.14], [0.3, 0.25]]), 'f1ede0');
  // pui: bakstenen penanten, zwarte fries met gouden opschrift, etalage + deur
  k.mat('baksteen');
  k.block(L, 0, 0, s(0.5), 3.4, WALL + 0.12, C.brick);
  k.block(s(4.84), 0, 0, R, 3.4, WALL + 0.12, C.brick);
  k.mat('schrijnwerk').block(L, 3.2, 0, R, PUI, WALL + 0.2, C.fascia);
  merkBord(k, 'Envogue', { x: s(2.65), y: 3.4, z: WALL + 0.2, w: 3.2, h: 0.55, bord: false, tekst: 'ENVOGUE', fg: C.gold, font: 'playfair', depth: 0.02 });
  k.mat('schrijnwerk');
  k.pane(s(2.15), 0.45, 3.15, 2.5, { z: WALL - 0.02, colour: C.fascia, glass: '4a4e5a', frame: 0.07, cols: 2, transom: 2.6 });
  k.pane(s(4.15), 0.05, 3.15, 0.85, { z: WALL - 0.04, colour: C.door, glass: '3a3c3c', frame: 0.07, panel: 1.0, panelColour: C.door });
  k.block(s(0.5), 0.05, 0, s(3.4), 0.45, WALL + 0.04, C.fascia);
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '4f5052');
  // uithangbord (zwart met gouden opschrift) links boven de pui
  k.mat('schrijnwerk').block(s(0.2), 4.35, WALL + 0.15, s(0.32), 5.45, WALL + 0.95, C.fascia);
}

// ── Zwanestraat 41 (BAG 0014100010958696): crème stuc in neorenaissance, drie verdiepingen met rondbooggevels, kroonlijst
//    op consoles en een trapgevel met pinakels. Pui: modern, donkergrijze fries "GENTS" (herenmode). Maten geschat: alleen
//    zeer schuin gezien (Commons 'Zwanestraat - bij avond.jpg', 2016); asverdeling twee assen volgens BAG-breedte. ──
const g41 = gevel('0014100010958696', [-213.4, 131.8], [-207.3, 130.4]);
{
  k.node('z41-voor');
  const W = g41.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'ece6d6', trim: 'f4f0e4', frame: 'eee9da', glass: '2b3236', fascia: '23262c', roof: '3d3f42', shadow: 'd8d0b8' };
  const PUI = 4.2, F1 = [4.85, 7.75], F2 = [8.45, 10.45], CB = 11.0, AX = [1.65, 4.55], WW = 1.3;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: AX.flatMap((x) => [[...k.roundTop(s(x), F1[1] - 0.45, WW, { n: 8, rise: 0.45 }), [s(x) + WW / 2, F1[0]], [s(x) - WW / 2, F1[0]]], rect(s(x) - 0.55, F2[0], s(x) + 0.55, F2[1])]) });
  voegen(L, R, PUI, CB, 'ddd6c2', 0.55);
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.95, frame: 0.08, arched: 0.45 });
    k.pane(s(x), F2[0], F2[1], 1.1, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - 0.5, frame: 0.08 });
    k.mat('pleister');
    k.arch(s(x), F1[1] - 0.45, WW + 0.15, 0.45, 0.17, 0, WALL + 0.07, C.trim);
    for (const sx of [-1, 1]) k.block(s(x) + sx * (WW / 2 + 0.12) - 0.1, F1[0], 0, s(x) + sx * (WW / 2 + 0.12) + 0.1, F1[1] - 0.45, WALL + 0.07, C.trim);
    k.block(s(x) - 0.7, F2[1], 0, s(x) + 0.7, F2[1] + 0.2, WALL + 0.09, C.trim);
    k.block(s(x) - 0.68, F2[0] - 0.1, 0, s(x) + 0.68, F2[0], WALL + 0.07, C.trim);
  }
  k.block(L, F1[1] + 0.15, 0, R, F1[1] + 0.35, WALL + 0.05, C.trim); // waterlijst
  k.block(L, F1[0] - 0.12, 0, R, F1[0], WALL + 0.05, C.trim);
  k.ledge(L - 0.04, R + 0.04, CB, prof([[0.08, 0.1], [0.2, 0.12], [0.34, 0.14], [0.46, 0.2]]), C.trim);
  for (let x = L + 0.4; x < R - 0.2; x += 0.78) k.block(x - 0.06, CB - 0.3, WALL, x + 0.06, CB, WALL + 0.18, C.trim);
  // trapgevel met pinakels
  const gx = gableOutline('trap', { x0: L + 0.35, x1: R - 0.35, y0: CB + 0.55, top: CB + 2.3, neck: 1.3, steps: 3 });
  k.slab(gx, 0, WALL, C.wall);
  k.block(L + 0.3, CB + 0.5, 0, R - 0.3, CB + 0.6, WALL + 0.06, C.trim);
  k.pane(s(3.13), CB + 0.85, CB + 1.95, 0.85, { colour: C.frame, glass: C.glass, cols: 1, frame: 0.07, arched: 0.35 });
  for (const x of [L + 0.5, R - 0.5, 0]) k.mat('natuursteen').turned(x, CB + 0.6 + (x === 0 ? 1.7 : 0.15), WALL * 0.5, [[0, 0.1], [0.25, 0.07], [0.4, 0.1], [0.65, 0.0]], C.trim);
  // pui: donkere fries met "GENTS", etalage, deur, plint
  k.mat('schrijnwerk');
  k.block(L, 3.3, 0, R, PUI, WALL + 0.14, C.fascia);
  k.block(L, 0, 0, s(0.3), 3.3, WALL + 0.1, '2d2f33');
  k.block(R - 0.3, 0, 0, R, 3.3, WALL + 0.1, '2d2f33');
  k.pane(s(2.1), 0.5, 3.25, 3.0, { z: WALL - 0.02, colour: '2d2f33', glass: '4a4d52', frame: 0.07, cols: 3, transom: 2.7 });
  k.pane(s(4.75), 0.05, 3.25, 1.1, { z: WALL - 0.04, colour: '2d2f33', glass: '3a3d41', frame: 0.07, panel: 0.5, panelColour: '2d2f33' });
  k.block(s(0.3), 0.05, 0, s(3.6), 0.5, WALL + 0.04, '2d2f33');
  merkBord(k, 'Gents', { x: s(3.13), y: 3.45, z: WALL + 0.14, w: 2.6, h: 0.6, bord: false, tekst: 'GENTS', fg: 'f2f0ea', font: 'archivoBlack', depth: 0.02 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '4f5052');
}

// ── Zwanestraat 39, 39a (BAG 0014100010955906): rode baksteen met witte kozijnen, vier bouwlagen, plat dak met hekwerk;
//    op de eerste en tweede verdieping gestreepte (marine/wit) zonneschermen. Pui: Stadsoppas (kinderopvang, OSM), witte
//    pilasters, glas. Hoogtes en assen: Commons 'Zwanestraat 37.jpg' (2014, linkerbuur) en de avondfoto (2016); grotendeels geschat. ──
const g39 = gevel('0014100010955906', [-207, 130.1], [-200.9, 128.9]);
{
  k.node('z39-voor');
  const W = g39.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '6a3a2d', trim: 'efece2', frame: 'f2efe6', glass: '3a3a38', navy: '1f2d52', wit: 'f1efe8', rail: '2a2c2d', pui: 'f0eee6' };
  const PUI = 4.4, F = [[5.1, 7.5], [8.4, 10.8], [11.7, 13.4]], CB = 13.6, AX = [1.55, 4.65], WW = 1.25;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: AX.flatMap((x) => F.map(([y0, y1]) => rect(s(x) - WW / 2, y0, s(x) + WW / 2, y1))) });
  for (const x of AX) F.forEach(([y0, y1], i) => {
    k.pane(s(x), y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.55, frame: 0.08 });
    k.mat('natuursteen').block(s(x) - WW / 2 - 0.08, y0 - 0.1, 0, s(x) + WW / 2 + 0.08, y0, WALL + 0.07, 'd6d1c2');
    k.block(s(x) - WW / 2 - 0.08, y1, 0, s(x) + WW / 2 + 0.08, y1 + 0.16, WALL + 0.05, 'd6d1c2');
    if (i < 2) scherm(s(x) - WW / 2 + 0.05, s(x) + WW / 2 - 0.05, y1 + 0.05, y1 - 0.9, 0.55, C.navy, C.wit, 8);
  });
  k.mat('natuursteen');
  k.block(L, 11.2, 0, R, 11.35, WALL + 0.05, 'd6d1c2');
  k.block(L, CB, 0, R, CB + 0.22, WALL + 0.07, 'd6d1c2');
  k.ledge(L - 0.03, R + 0.03, CB + 0.22, prof([[0.12, 0.06], [0.22, 0.12]]), 'd6d1c2');
  // hekwerk op het platte dak
  k.mat('ijzer');
  k.block(L + 0.05, CB + 0.4, WALL - 0.4, R - 0.05, CB + 0.44, WALL - 0.36, C.rail);
  for (let x = L + 0.1; x <= R - 0.1; x += 0.2) k.block(x - 0.01, CB + 0.34, WALL - 0.4, x + 0.01, CB + 1.0, WALL - 0.38, C.rail);
  k.block(L + 0.05, CB + 0.98, WALL - 0.4, R - 0.05, CB + 1.02, WALL - 0.36, C.rail);
  // pui: witte pilasters, etalageruiten, deur
  k.mat('pleister');
  k.block(L, 0, 0, s(0.45), 4.2, WALL + 0.1, C.pui);
  k.block(R - 0.45, 0, 0, R, 4.2, WALL + 0.1, C.pui);
  k.block(L, 4.0, 0, R, PUI, WALL + 0.14, C.pui);
  k.mat('schrijnwerk');
  k.pane(s(2.0), 0.5, 3.95, 2.6, { z: WALL - 0.02, colour: C.frame, glass: '4a4c4b', frame: 0.07, cols: 3, transom: 3.3 });
  k.pane(s(4.45), 0.05, 3.95, 1.2, { z: WALL - 0.04, colour: '2f4a3a', glass: '3a3d3b', frame: 0.07, panel: 1.0, panelColour: '2f4a3a' });
  k.block(s(0.45), 0.05, 0, s(3.3), 0.5, WALL + 0.04, C.frame);
  merkBord(k, 'Stadsoppas', { x: s(4.45), y: 4.05, z: WALL + 0.14, w: 1.5, h: 0.28, bord: false, tekst: 'Stadsoppas', fg: '3a7a4a', font: 'varela', depth: 0.015 });
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '4f5052');
}

// ── Zwanestraat 37, 37a (BAG 0014100010934598): crème gestuct (bossage in schijnvoegen) onder een asymmetrische puntgevel: de
//    linker rand klimt steil naar de top (2,7 m van links), rechts loopt de pannenrand lager door. Eerste verdieping drie
//    vensters met loodglas bovenlichten, in de top één venster. Pui: zwart/wit houten pui met fries, glas, deur,
//    consoles. Maten: Commons 'Zwanestraat 37.jpg' (2014; gerectificeerd, verticaal 1,04× rekfactor, BAG goot 8,8 m). Naam
//    Blanche (OSM 2026; op de foto van 2014 "ECO POP UP STORE"): bordvorm van de foto, letter geschat. ──
const g37 = gevel('0014100010934598', [-200.9, 128.9], [-194.8, 127.5]);
{
  k.node('z37-voor');
  const W = g37.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'eadcb0', voeg: 'd9caa0', trim: 'f0ece0', frame: 'f0ece0', glass: '2c3236', black: '1b2321', white: 'efebde', roof: '6c4036', zinc: '9aa3a8' };
  const PUI = 4.75;
  const out = [[L, PUI], [R, PUI], [R, 10.45], [s(2.75), 13.3], [L + 0.1, 8.5], [L, 8.5]];
  const holes = [rect(s(0.85) - 0.5, 4.95, s(0.85) + 0.5, 7.35), rect(s(2.37) - 0.56, 5.1, s(2.37) + 0.56, 7.7), rect(s(4.35) - 0.66, 5.2, s(4.35) + 0.66, 8.5), rect(s(2.5) - 0.54, 8.2, s(2.5) + 0.54, 10.3)];
  k.mat('pleister').slab(out, 0, WALL, C.wall, { holes });
  voegen(L + 0.05, R - 0.05, PUI, 8.4, C.voeg, 0.48);
  win(s(0.85), 4.95, 7.35, 1.0, C, { cols: 2, transom: 6.7, lintel: 0.12, top: { cols: 2, rows: 2 } });
  win(s(2.37), 5.1, 7.7, 1.12, C, { cols: 2, transom: 6.95, lintel: 0.12, top: { cols: 2, rows: 2 } });
  win(s(4.35), 5.2, 8.5, 1.32, C, { cols: 2, transom: 7.6, lintel: 0.14, top: { cols: 3, rows: 2 } });
  win(s(2.5), 8.2, 10.3, 1.08, C, { cols: 2, transom: null, lintel: 0.14 });
  // randlijsten langs de puntgevel (witte daklijst)
  k.mat('pleister');
  k.ledgeAlong(L, 8.5, s(2.75), 13.3, prof([[0.07, 0.07], [0.15, 0.14]]), C.frame);
  k.ledgeAlong(s(2.75), 13.3, R, 10.45, prof([[0.07, 0.07], [0.15, 0.14]]), C.frame);
  k.block(R - 0.55, 10.35, 0, R + 0.05, 10.55, WALL + 0.14, C.frame);
  // pannendak (rechter schild, gezien vanaf de straat) en nokken: het huis loopt diep door
  k.mat('dak').add([[s(2.75), 13.3, WALL + 0.02], [R, 10.45, WALL + 0.02], [R, 10.45, -4.2], [s(2.75), 13.3, -4.2]], [[0, 1, 2, 3]], C.roof);
  // pui: witte pilasters met consoles, zwarte fries, glas, deur, plint met panelen, zinken kap
  k.mat('pleister');
  k.block(L, 0, 0, s(0.5), 4.6, WALL + 0.1, C.white);
  k.block(R - 0.6, 0, 0, R, 4.6, WALL + 0.12, C.white);
  k.mat('schrijnwerk');
  k.block(L - 0.1, 4.55, 0, R + 0.02, 4.8, WALL + 0.5, C.zinc);
  k.block(L + 0.5, 3.55, 0, R - 0.6, 4.4, WALL + 0.12, C.black);
  merkBord(k, 'Blanche', { x: s(2.9), y: 3.7, z: WALL + 0.12, w: 2.4, h: 0.5, bord: false, tekst: 'BLANCHE', fg: 'f0ece0', font: 'playfair', depth: 0.02 });
  k.pane(s(1.5), 0.55, 3.5, 1.9, { z: WALL - 0.02, colour: C.black, glass: '55503f', frame: 0.07, cols: 3, transom: 2.8 });
  k.pane(s(3.3), 0.2, 3.5, 1.0, { z: WALL - 0.04, colour: C.black, glass: '3f3a30', frame: 0.07, panel: 1.1, panelColour: C.black, transom: 3.0 });
  k.pane(s(5.0), 0.55, 3.5, 1.6, { z: WALL - 0.02, colour: C.black, glass: '55503f', frame: 0.07, cols: 2, transom: 2.8 });
  k.block(s(0.5), 0.05, 0, s(2.45), 0.55, WALL + 0.04, C.black); k.block(s(4.2), 0.05, 0, R - 0.6, 0.55, WALL + 0.04, C.black);
  k.mat('ijzer');
  for (const x of [s(0.5), R - 0.62]) k.block(x - 0.05, 3.75, WALL + 0.1, x + 0.05, 4.4, WALL + 0.34, C.white);
  k.mat('natuursteen').block(L, 0, 0, R, 0.08, WALL + 0.12, '4f5052');
}

// ════════════════════════════ zuidkant (even nummers) ════════════════════════════

// ── Zwanestraat 32-38 / Stoeldraaierstraat 31 (BAG 0014100010934624): wederopbouwblok 1949, vier bouwlagen. Begane grond
//    in travertijnkleurige natuursteen met grote etalages; op de westhoek (Stoeldraaierstraat) een uitkragend dak op een
//    zwarte stalen kolom. Daarboven donkerbruine baksteen met een raster van witte vensters (5 assen), lage dakrand. Hangend
//    spandoek Simon Lévelt (groen met crème letters, 2011/2016). Maten: Mapillary 259275229317560 en 590127919058839
//    (2020), Commons 'Zwanestraat 30.jpg' (2011), RCE 20094448 (1977) en de avondfoto (2016): breedte BAG, hoogtes geschat. ──
const g32 = gevel('0014100010934624', [-206, 139.4], [-219.5, 144]);
const g32w = gevel('0014100010934624', [-219.5, 144], [-216.9, 150.5]);
const C32 = { brick: '5c4437', trav: 'd8cfb7', travD: 'c4baa0', frame: 'efece4', glass: '2a3236', black: '1d1f21', coping: 'cfc6af', post: '1c1d1f', green: '2c4a2e', cream: 'efe3c0' };
function wederopbouw(W, axes, { corner = 'right', name = 'voor' } = {}) {
  const L = -W / 2, s = (v) => L + v, R = W / 2;
  const PUI = 4.3, F = [[5.15, 6.9], [8.05, 9.8], [10.95, 12.0]], CB = 12.2, WW = 1.6;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C32.brick, { holes: axes.flatMap((x) => F.map(([y0, y1]) => rect(s(x) - WW / 2, y0, s(x) + WW / 2, y1))) });
  for (const x of axes) F.forEach(([y0, y1]) => {
    k.pane(s(x), y0, y1, WW, { colour: C32.frame, glass: C32.glass, cols: 2, transom: y1 - 0.45, frame: 0.07 });
    k.mat('natuursteen').block(s(x) - WW / 2 - 0.06, y0 - 0.07, 0, s(x) + WW / 2 + 0.06, y0, WALL + 0.06, C32.travD);
  });
  k.mat('natuursteen');
  k.block(L, CB, 0, R, CB + 0.3, WALL + 0.1, C32.coping);
  k.block(L, PUI - 0.25, 0, R, PUI + 0.12, WALL + 0.35, C32.trav); // uitkragende lijst boven de natuurstenen pui (dakrand)
  return { L, R, s, PUI };
}
{
  k.node('z32-voor');
  const W = g32.breedte;
  const AX = [1.45, 4.3, 7.15, 10.0, 12.85];
  const { L, R, s, PUI } = wederopbouw(W, AX);
  // begane grond: travertijn pilasters tussen grote etalages, band erboven, donkere kozijnen; hoekkolom rechts (westhoek)
  k.mat('natuursteen');
  k.block(L, 0, 0, R, 0.55, WALL + 0.08, C32.travD);
  for (const x of [0, 2.9, 5.75, 8.6, 11.45, 13.6]) k.block(s(x), 0.55, 0, s(Math.min(x + 0.62, W)), PUI - 0.25, WALL + 0.12, C32.trav);
  k.block(L, 3.7, 0, R, PUI - 0.25, WALL + 0.16, C32.trav);
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.62, 2.9], [3.52, 5.75], [6.37, 8.6], [9.22, 11.45], [12.07, 13.6]]) k.pane(s((a + b) / 2), 0.55, 3.65, b - a, { z: WALL - 0.04, colour: C32.black, glass: '4b4e50', frame: 0.07, cols: Math.max(1, Math.round((b - a) / 1.1)), transom: 2.95 });
  // uitkragend dak aan de westhoek: plaat 0,4 m dik, 2,2 m uitstek over de hoek, zwarte kolom
  k.mat('natuursteen').block(s(10.4), 3.95, WALL, R + 0.05, 4.4, WALL + 2.2, C32.trav);
  k.mat('ijzer').rod([R - 0.15, 0, WALL + 2.0], [R - 0.15, 3.95, WALL + 2.0], 0.11, C32.post, { n: 10 });
  // Simon Lévelt: hangend spandoek (groen, crème letters), links aan de gevel
  k.mat('schrijnwerk').block(s(2.15), 5.7, WALL + 0.45, s(2.2), 8.5, WALL + 1.3, '3a3a38'); // beugel
  k.block(s(2.05), 5.8, WALL + 0.5, s(2.3), 8.6, WALL + 1.25, C32.green);
  k.mat('neon');
  k.at({ x: s(2.31), y: 0, z: WALL + 0.875, yaw: Math.PI / 2 }, () => {
    letters(k, 'Simon Lévelt', 0, 7.2, 0, 2.2, 0.42, { font: 'abril', colour: C32.cream, depth: 0.008 });
    letters(k, 'koffie & thee sinds 1817', 0, 6.65, 0, 1.9, 0.18, { font: 'archivo', colour: C32.cream, depth: 0.008 });
  });
}
{
  k.node('z32-west');
  const W = g32w.breedte;
  const AX = [1.2, 3.5, 5.8];
  const { L, R, s, PUI } = wederopbouw(W, AX);
  k.mat('natuursteen');
  k.block(L, 0, 0, R, 0.55, WALL + 0.08, C32.travD);
  k.block(L, 3.7, 0, R, PUI - 0.25, WALL + 0.16, C32.trav);
  for (const x of [0, 2.3, 4.6, W - 0.5]) k.block(s(x), 0.55, 0, s(x + 0.5), PUI - 0.25, WALL + 0.12, C32.trav);
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.5, 2.3], [2.8, 4.6], [5.1, W - 0.5]]) k.pane(s((a + b) / 2), 0.55, 3.65, b - a, { z: WALL - 0.04, colour: C32.black, glass: '4b4e50', frame: 0.07, cols: 2, transom: 2.95 });
  k.mat('natuursteen').block(L - 0.05, 3.95, WALL, s(5.2), 4.4, WALL + 2.0, C32.trav);
}

// ── Zwanestraat 30, 30a (BAG 0014100010920521, rijksmonument 18745): okergele klokgevel van drie assen met schelpornamenten, een
//    venster in de hals en een kap met frontonnetje (grijs). Pui: donkere deur en etalage, rond uithangbord "Bagels & Beans"
//    (bruin met crème letters, 2011, OSM 2026). Maten: Commons 'Zwanestraat 30.jpg' (2011, zeer schuin; verticale schaal uit de
//    deurhoogte en de BAG-hoogte 10 m = top), 3D BAG; assen gelijkmatig, details geschat. ──
const g30 = gevel('0014100010920521', [-199.3, 137.8], [-206, 139.4]);
{
  k.node('z30-voor');
  const W = g30.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'cfb676', trim: 'e3d3a0', frame: 'eee9da', glass: '2b3236', roof: 'a4523a', cap: '8d8b82', door: '2a2523', shell: 'dccb92' };
  const PUI = 3.0, F1 = [3.4, 5.6], AX = [1.2, 3.45, 5.7], WW = 1.0;
  // klokgevel als één omtrek vanaf de aanzet: onder de aanzet een rechthoek, daarboven de klok
  const klok = gableOutline('klok', { x0: L, x1: R, y0: 6.0, top: 9.55, neck: 2.5, waist: 1.7, n: 8 });
  k.mat('pleister').slab(rect(L, PUI, R, 6.0), 0, WALL, C.wall, { holes: [...AX.map((x) => rect(s(x) - WW / 2, F1[0], s(x) + WW / 2, F1[1]))] });
  voegen(L, R, PUI, 6.0, 'bfa564', 0.6);
  k.slab(klok, 0, WALL, C.wall, { holes: [rect(s(W / 2) - 0.45, 6.55, s(W / 2) + 0.45, 8.1)] });
  for (const x of AX) win(s(x), F1[0], F1[1], WW, C, { cols: 2, transom: F1[1] - 0.5, lintel: 0.12 });
  win(s(W / 2), 6.55, 8.1, 0.9, C, { cols: 2, transom: null, lintel: 0.1 });
  // schelpornamenten (halfronde waaiers) onder de oren en boven de eerste verdieping
  k.mat('pleister');
  for (const [x, y] of [[0.75, 5.4 + 0.4], [W / 2, 5.95], [W - 0.85, 5.4 + 0.4]]) k.arch(s(x), y, 0.7, 0.3, 0.12, 0, WALL + 0.05, C.shell);
  k.block(L, 5.75, 0, R, 5.9, WALL + 0.07, C.trim);
  k.ledge(L - 0.02, R + 0.02, PUI - 0.2, prof([[0.12, 0.06], [0.22, 0.14]]), C.trim);
  // fronton (grijs) op de top
  const xm = s(W / 2), TY = 9.55;
  k.mat('natuursteen').add([[xm - 1.45, TY - 0.15, WALL + 0.16], [xm + 1.45, TY - 0.15, WALL + 0.16], [xm, TY + 0.85, WALL + 0.16]], [[0, 1, 2]], C.cap);
  k.block(xm - 1.5, TY - 0.3, 0, xm + 1.5, TY - 0.15, WALL + 0.22, C.cap);
  // rode pannen links achter de klok (het dak helt naar de straat toe af)
  k.mat('dak').add([[L, 7.3, WALL - 0.1], [L + 1.1, 8.55, WALL - 0.1], [L + 1.1, 8.55, -3.5], [L, 7.3, -3.5]], [[0, 1, 2, 3]], C.roof);
  // pui: donkere deur links, etalage rechts, plint
  k.mat('schrijnwerk');
  k.pane(s(1.0), 0.05, 2.65, 1.0, { z: WALL - 0.04, colour: C.door, glass: '2f2b28', frame: 0.07, panel: 1.0, panelColour: C.door, transom: 2.2 });
  k.pane(s(4.35), 0.5, 2.75, 3.6, { z: WALL - 0.03, colour: '3a322c', glass: '3b3733', frame: 0.07, cols: 3, transom: 2.2 });
  k.block(s(1.55), 0.05, 0, s(2.55), 2.75, WALL + 0.02, 'c9ad6a');
  k.block(s(1.55), 0.05, 0, s(2.55), 0.5, WALL + 0.05, '3a322c');
  k.block(L, 2.75, 0, R, PUI, WALL + 0.16, '3a322c');
  k.mat('natuursteen').block(L, 0, 0, R, 0.05, WALL + 0.12, '6f6c64');
  // rond uithangbord: Bagels & Beans (bruin, crème letters)
  const zc = WALL + 0.12 + 0.34, xb = s(2.2);
  k.mat('ijzer').block(xb - 0.02, 3.35, WALL, xb + 0.02, 3.4, zc, '2a2a2a');
  k.mat('schrijnwerk');
  for (const side of [1, -1]) k.at({ x: xb + side * 0.03, y: 0, z: zc, yaw: (side * Math.PI) / 2 }, () => {
    k.mat('schrijnwerk'); schijf(k, 0, 3.05, 0, 0.34, 'f1ead6', 0.012, 28); schijf(k, 0, 3.05, 0.012, 0.29, '4a2e1d', 0.008, 28);
    k.mat('neon'); letters(k, 'BAGELS', 0, 3.15, 0.02, 0.5, 0.14, { font: 'varela', colour: 'f3e2c0', depth: 0.008 }); letters(k, '& BEANS', 0, 2.97, 0.02, 0.5, 0.13, { font: 'varela', colour: 'f3e2c0', depth: 0.008 });
  });
}

// de OKJ-/Stoeldraaierstraat-muren zijn BAG-gevels van de knopen hierboven; ze liggen niet aan elkaar (geen stroken nodig)
save('zwanestraat-1', k, [
  { knoop: 'z47-voor', bag: '0014100010906505', gevel: g47 },
  { knoop: 'z47-west', bag: '0014100010906505', gevel: g47w },
  { knoop: 'z43a-voor', bag: '0014100010934597', gevel: g43 },
  { knoop: 'z41-voor', bag: '0014100010958696', gevel: g41 },
  { knoop: 'z39-voor', bag: '0014100010955906', gevel: g39 },
  { knoop: 'z37-voor', bag: '0014100010934598', gevel: g37 },
  { knoop: 'z32-voor', bag: '0014100010934624', gevel: g32 },
  { knoop: 'z32-west', bag: '0014100010934624', gevel: g32w },
  { knoop: 'z30-voor', bag: '0014100010920521', gevel: g30 },
], { bron: 'docs/panden/zwanestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g47, g47w, g43, g41, g39, g37, g32, g32w, g30 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
