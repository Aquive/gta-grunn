// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoge der A, plak 1 (noordelijk deel, tussen de Visserstraat en De Laan). Eén wand langs de Aa, gezien vanaf de kade
// van noord (links) naar zuid (rechts): 34 (witte pleistergevel met okergele houten winkelpui en rondboogvensters),
// 33 (wit pleister met balkonbalustrade, rood-witte zonneschermen en een schilddak met dakraam), 32 (moderne gevel van
// antraciet baksteen met glazen pui en glasband, witte daklijst), strook in het BAG-gat 32|31, 31 (rode baksteen boven
// een witte pleisterpui, drie assen, gele zonneschermen, witte houten kroonlijst), strook in het BAG-gat 31|30,
// 30 (eclectisch: geblokte witte pui, rode baksteen met witte banden, kroonlijst op consoles, dakkapel) en
// 29 (wit geblokt pleister, drie lagen, drie assen, pannendak).
// Zie docs/panden/hoge-der-a-1.md.
// Projectregel: geen echte merknamen of logo's (er staan hier geen opschriften op het model).
// Bakken: node scripts/bake/hoge-der-a-1.mjs.
// Assen per knoop: x rechts gezien vanaf de kade (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek (noordhoek) van de gevel.
// Maten: teruggeprojecteerd op het gevelvlak vanuit de opgeloste poses van Mapillary 292384215759537 (2018-09-04,
// lensmodel uit OpenSfM, pose bijgesteld op vijf BAG-gevelgrenzen, rms 0,9 px) en Commons 74897809 (2017-11-24,
// pinhole-pose uit BAG-hoeken, rms 5 px). 34 en 33 uit de dashcam 2020-05-25 en Mapillary 2018/2020 (schuin):
// verhoudingen, grotendeels geschat. Zie de doc.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Smal BAG-gat (< 0,4 m): richting van de buurgevel, breedte = het gat langs de gevel, anker in het midden. */
const gapStrip = (a, b, ref) => {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, off = 0.12;
  const breedte = +Math.max(0.2, Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1])).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
/** Glazen pui tussen x0 en x1 (kozijn in `col`). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06, glass = '22282b' } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: { cols } } : {}) });
/** Gat met een segmentboog bovenin (links → rechts onder, boog terug). */
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 6, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};
/** Horizontale voegen in geblokt pleisterwerk (ondiepe groeven), tussen de vensters door. */
const grooves = (x0, x1, y0, y1, step, col, cut = []) => {
  for (let y = y0 + step; y < y1 - 0.05; y += step) {
    let segs = [[x0, x1]];
    for (const [a, b, ya, yb] of cut) if (y > ya - 0.02 && y < yb + 0.02) segs = segs.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b), q]]);
    for (const [p, q] of segs) if (q - p > 0.05) k.block(p, y, WALL, q, y + 0.018, WALL + 0.006, col);
  }
};
/** Zonnescherm (doek, schuin naar buiten) boven een venster, in banen van twee kleuren. */
const awning = (x0, x1, y, drop, out, c1, c2, n = 6) => {
  k.mat('schrijnwerk');
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, c = i % 2 ? c2 : c1;
    k.add([[a, y, WALL + 0.02], [b, y, WALL + 0.02], [b, y - drop, WALL + out], [a, y - drop, WALL + out]], [[0, 1, 2, 3], [0, 3, 2, 1]], c);
  }
  // valletje aan de voorkant
  k.block(x0, y - drop - 0.18, WALL + out - 0.01, x1, y - drop, WALL + out + 0.01, c1);
};

// ── Hoge der A 34 (BAG 0014100010928127, ook Visserstraat 78/80; gemeentelijk monument): okergele houten
//    winkelpui (pilasters, hoofdgestel met kroonlijst, bovenlichtband, etalage links, deur en smal raam rechts),
//    witte pleistergevel met twee assen: hoge rondboogvensters (twee lichten en bovenlicht) op de verdieping, kleinere
//    rondboogvensters erboven, okergele kozijnen; kroonlijst met okergele consoles. Gezien: pui en eerste verdieping
//    (dashcam 2020-05-25, schuin; rand van Mapillary 2020-05-23). Geschat: alle hoogtes en de bovenste laag. ──
const g34 = gevel('0014100010928127', [-545.8, 64.5], [-543.3, 68.5]);
{
  k.node('hda34-voor');
  const W = g34.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ebe6d8', ochre: 'b08b3c', ochreD: '8f6f2c', door: '4b2b1e', glass: '2a3034', slate: '4b4f55', white: 'f1eee6' };
  const PUI = 3.7, F1 = [4.25, 6.85], F2 = [7.35, 8.3], CORN = 8.55, TOP = 8.9;
  const AX = [[0.75, 2.05], [2.65, 3.95]], AX2 = [[0.85, 1.95], [2.75, 3.85]];
  const holes = [...AX.map(([a, b]) => archHole(s(a), F1[0], s(b), F1[1], 0.28)), ...AX2.map(([a, b]) => archHole(s(a), F2[0], s(b), F2[1], 0.15))];
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.wall, { holes });
  for (const [a, b] of AX) {
    const x = s((a + b) / 2);
    k.pane(x, F1[0], F1[1], b - a, { colour: C.ochre, glass: C.glass, cols: 2, transom: 6.1, top: { cols: 2 }, frame: 0.08, arched: 0.28 });
    k.mat('pleister').arch(x, F1[1], b - a + 0.16, 0.36, 0.12, WALL, WALL + 0.04, C.white, { n: 8 });
    k.block(s(a) - 0.08, F1[0] - 0.09, 0, s(b) + 0.08, F1[0], WALL + 0.07, C.white);
  }
  for (const [a, b] of AX2) {
    const x = s((a + b) / 2);
    k.pane(x, F2[0], F2[1], b - a, { colour: C.ochre, glass: C.glass, cols: 2, frame: 0.07, arched: 0.15 });
    k.block(s(a) - 0.06, F2[0] - 0.08, 0, s(b) + 0.06, F2[0], WALL + 0.06, C.white);
  }
  // kroonlijst met okergele consoles
  k.mat('pleister');
  k.ledge(L, R, CORN, prof([[0.04, 0.08], [0.12, 0.14], [0.26, 0.13]]), C.white, { ends: true });
  k.mat('schrijnwerk');
  for (const v of [0.25, 1.4, 2.35, 3.3, W - 0.25]) k.block(s(v) - 0.07, CORN - 0.32, WALL, s(v) + 0.07, CORN, WALL + 0.2, C.ochre);
  roofBack(L, R, TOP, 10.6, 4.5, C.slate, { uit: 0.25 });
  // okergele houten pui
  k.mat('schrijnwerk');
  k.block(L, 0, 0, s(0.32), PUI, WALL + 0.12, C.ochre);
  k.block(s(W - 0.32), 0, 0, R, PUI, WALL + 0.12, C.ochre);
  k.block(L, 3.18, 0, R, PUI - 0.12, WALL + 0.1, C.ochre);
  k.ledge(L - 0.04, R + 0.04, PUI - 0.12, prof([[0.06, 0.06], [0.14, 0.06]]), C.ochreD, { ends: true });
  k.block(s(0.32), 0, 0, s(2.85), 0.55, WALL + 0.06, C.ochre); // borstwering onder de etalage
  shopGlass(s(0.32), s(2.85), 0.55, 3.18, C.ochre, { cols: 2, transom: 2.6, frame: 0.08 });
  k.pane(s(3.3), 0, 3.18, 0.8, { z: WALL - 0.08, colour: C.door, glass: C.glass, panel: 1.0, panelColour: C.door, transom: 2.6, frame: 0.07 });
  k.block(s(3.72), 0, 0, s(W - 0.32), 0.55, WALL + 0.06, C.ochre);
  shopGlass(s(3.72), s(W - 0.32), 0.55, 3.18, C.ochre, { cols: 1, transom: 2.6, frame: 0.07 });
}

// ── Hoge der A 33 (BAG 0014100010951696; gemeentelijk monument): wit pleister, pui met glas in witte kozijnen,
//    balkon met witte balustrade op de pui, drie assen met rood-witte zonneschermen, kroonlijst op consoles,
//    leien schilddak met dakraam en een stalen rookkanaal. Gezien: alleen schuin en deels (Mapillary 2018-09-04
//    2771500623111956; in 2020 in de steigers). Indeling en hoogtes grotendeels geschat. ──
const g33 = gevel('0014100010951696', [-543.3, 68.5], [-539.5, 74.3]);
{
  k.node('hda33-voor');
  const W = g33.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ebe7dc', trim: 'f3f1ea', frame: 'f2f0ea', glass: '2a3034', red: 'a8282c', redW: 'efe6dc', slate: '4a4d52', steel: 'a3a7aa', grey: '9b9a95' };
  const PUI = 3.9, F1 = [4.55, 6.6], F2 = [7.2, 8.25], CORN = 8.6, TOP = 9.05;
  const AX = [[0.8, 2.0], [2.85, 4.05], [4.9, 6.1]];
  const holes = AX.flatMap(([a, b]) => [rect(s(a), F1[0], s(b), F1[1]), rect(s(a) + 0.05, F2[0], s(b) - 0.05, F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.wall, { holes });
  for (const [a, b] of AX) {
    const x = s((a + b) / 2);
    k.pane(x, F1[0], F1[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.05, top: { cols: 2 }, frame: 0.07 });
    k.pane(x, F2[0], F2[1], b - a - 0.1, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('pleister');
    k.block(s(a) - 0.1, F1[1], 0, s(b) + 0.1, F1[1] + 0.14, WALL + 0.06, C.trim);
    k.block(s(a) - 0.06, F2[0] - 0.08, 0, s(b) + 0.06, F2[0], WALL + 0.06, C.trim);
    awning(s(a) - 0.05, s(b) + 0.05, F1[1] + 0.12, 0.55, 0.8, C.red, C.redW, 5);
    awning(s(a), s(b), F2[1] + 0.05, 0.22, 0.3, C.red, C.redW, 5);
  }
  // kroonlijst op consoles
  k.mat('pleister');
  k.block(L, CORN - 0.3, 0, R, CORN, WALL + 0.04, C.trim);
  k.ledge(L - 0.04, R + 0.04, CORN, prof([[0.05, 0.08], [0.14, 0.17], [0.3, 0.2]]), C.trim, { ends: true });
  for (const v of [0.25, 2.42, 4.47, W - 0.25]) k.block(s(v) - 0.11, CORN - 0.55, WALL, s(v) + 0.11, CORN, WALL + 0.26, C.trim);
  roofBack(L, R, TOP, 11.9, 4.8, C.slate, { uit: 0.3 });
  k.mat('glas').add([[s(4.3), 10.0, -1.05], [s(5.1), 10.0, -1.05], [s(5.1), 10.75, -2.1], [s(4.3), 10.75, -2.1]], [[0, 1, 2, 3]], '3a4146');
  k.mat('ijzer').block(s(2.6) - 0.08, 11.0, -2.9, s(2.6) + 0.08, 12.4, -2.74, C.steel);
  // balkon met witte balustrade op de pui
  k.mat('pleister');
  k.block(L, PUI - 0.25, 0, R, PUI, WALL + 0.55, C.trim);
  k.block(L, PUI + 0.75, WALL + 0.4, R, PUI + 0.85, WALL + 0.56, C.trim);
  for (let x = L + 0.12; x < R - 0.08; x += 0.17) k.block(x - 0.035, PUI, WALL + 0.44, x + 0.035, PUI + 0.75, WALL + 0.52, C.trim);
  // pui: penanten, glas in witte kozijnen, deur rechts
  k.block(L, 0, 0, s(0.35), PUI - 0.25, WALL + 0.1, C.wall);
  k.block(s(W - 0.35), 0, 0, R, PUI - 0.25, WALL + 0.1, C.wall);
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.04, C.grey);
  shopGlass(s(0.35), s(3.0), 0.45, PUI - 0.25, C.frame, { cols: 2, transom: 2.85, frame: 0.07 });
  shopGlass(s(3.0), s(5.35), 0.45, PUI - 0.25, C.frame, { cols: 2, transom: 2.85, frame: 0.07 });
  k.pane(s(5.95), 0, PUI - 0.25, 0.95, { z: WALL - 0.08, colour: C.frame, glass: C.glass, panel: 1.0, transom: 2.85, frame: 0.07 });
}

// ── Hoge der A 32 (BAG 0014100010923373): moderne gevel van antraciet baksteen; lichte betonnen plint, glazen pui
//    over bijna de hele breedte (donkere kozijnen), glasband op de eerste verdieping met rechts een inpandige loggia
//    met stalen hek, drie vensters met witte kozijnen op de tweede, brede witte daklijst. Gezien (Mapillary
//    2018-09-04, teruggeprojecteerd; dashcam 2020): pui, glasband, rechter twee vensters en de daklijst. Geschat: het
//    linker venster (alleen een kozijnrand gezien), het dak. ──
const g32 = gevel('0014100010923373', [-539.5, 74.3], [-535.9, 79.8]);
{
  k.node('hda32-voor');
  const W = g32.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '3b3a3b', plint: 'bab7af', dark: '2a2c2e', glass: '22282b', white: 'eae8e1', slate: '505357', steel: '3a3c3e' };
  const PUI = [1.0, 3.55], BAND = [4.3, 7.5], F2 = [7.7, 9.35], FAS = [9.45, 10.5];
  const AX2 = [[0.65, 2.05], [2.75, 4.15], [4.85, 6.2]];
  const holes = [rect(s(0.3), PUI[0], s(W - 0.3), PUI[1]), rect(s(0.3), BAND[0], s(W - 0.3), BAND[1]), ...AX2.map(([a, b]) => rect(s(a), F2[0], s(b), F2[1]))];
  k.mat('baksteen').slab(rect(L, 0, R, FAS[0]), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, PUI[0], WALL + 0.05, C.plint);
  shopGlass(s(0.3), s(W - 0.3), PUI[0], PUI[1], C.dark, { cols: 4, frame: 0.07, glass: C.glass });
  // glasband: links glas, rechts de loggia als glas iets terug (≤ 8 cm, anders toont de BAG-schil zich) met hek ervoor
  shopGlass(s(0.3), s(4.6), BAND[0], BAND[1], C.dark, { cols: 3, frame: 0.07, glass: C.glass, transom: 4.95 });
  k.mat('baksteen').block(s(4.6) - 0.06, BAND[0], 0, s(4.6), BAND[1], WALL, C.brick);
  k.pane(s((4.6 + W - 0.3) / 2), BAND[0], BAND[1], W - 4.9, { z: WALL - 0.1, colour: C.dark, glass: '1b1f22', cols: 2, frame: 0.06 });
  k.mat('ijzer');
  for (const y of [BAND[0] + 0.45, BAND[0] + 0.75, BAND[0] + 1.05]) k.block(s(4.62), y, WALL - 0.04, s(W - 0.32), y + 0.03, WALL, C.steel);
  k.block(s(4.62), BAND[0] + 1.05, WALL - 0.06, s(W - 0.32), BAND[0] + 1.1, WALL + 0.01, C.steel);
  k.mat('baksteen').block(s(0.3), PUI[1], WALL - 0.02, s(W - 0.3), PUI[1] + 0.12, WALL + 0.03, '3a3b3d');
  for (const [a, b] of AX2) k.pane(s((a + b) / 2), F2[0], F2[1], b - a, { colour: C.white, glass: C.glass, cols: 2, transom: 8.75, top: { cols: 1 }, frame: 0.08 });
  // brede witte daklijst
  k.mat('pleister').block(L - 0.02, FAS[0], 0, R + 0.02, FAS[1], WALL + 0.12, C.white);
  roofBack(L, R, FAS[1], 12.4, 4.8, C.slate, { uit: 0.0 });
}

// ── Strook in het BAG-gat 32|31 (0,32 m): antraciete hoek met de regenpijp van 31. ──
const g31 = gevel('0014100010909322', [-536.0, 80.1], [-532.9, 85.0]);
const gS1 = gapStrip([-535.9, 79.8], [-536.0, 80.1], g31);
{
  k.node('hda32-strook');
  const W = gS1.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L - 0.02, 0, 0, R + 0.02, 10.0, WALL, '3b3a3b');
  k.mat('ijzer').block(R - 0.12, 0, WALL, R - 0.02, 9.4, WALL + 0.1, '3c3e40');
}

// ── Hoge der A 31 (BAG 0014100010909322; OSM: galerie): rode baksteen boven een witte pleisterpui met twee
//    lichtblauwe deuren en een groot venster; drie assen, gele zonneschermen boven de vensters van de eerste
//    verdieping, kleinere vensters met een lage segmentboog op de tweede; witte houten kroonlijst, leien dak met
//    een wit rookkanaal. Gezien (Mapillary 2018-09-04, teruggeprojecteerd, ± 0,3 m): alle maten; het dak geschat. ──
{
  k.node('hda31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '683428', pui: 'e3e0d7', frame: 'f2f0ea', glass: '2a3034', blue: 'a7c0c4', yel: 'e6cd62', yelW: 'f1ead0', white: 'f0eee7', slate: '4d5156', pipe: '3c3e40' };
  const PUI = 4.2, F1 = [4.5, 6.6], F2 = [7.55, 8.55], CORN = 9.3, TOP = 9.85;
  const AX = [[0.9, 2.2], [2.6, 3.95], [4.3, 5.55]];
  const holes = AX.flatMap(([a, b]) => [rect(s(a), F1[0], s(b), F1[1]), archHole(s(a), F2[0], s(b), F2[1] - 0.08, 0.08)]);
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes });
  for (const [a, b] of AX) {
    const x = s((a + b) / 2);
    k.pane(x, F1[0], F1[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 5.95, top: { cols: 2 }, frame: 0.07 });
    k.pane(x, F2[0], F2[1] - 0.08, b - a, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07, arched: 0.08 });
    k.mat('natuursteen').block(s(a) - 0.05, F1[0] - 0.08, 0, s(b) + 0.05, F1[0], WALL + 0.05, C.white);
    k.block(s(a) - 0.05, F2[0] - 0.08, 0, s(b) + 0.05, F2[0], WALL + 0.05, C.white);
    awning(s(a) - 0.08, s(b) + 0.08, F1[1] + 0.25, 0.75, 0.85, C.yel, C.yelW, 6);
  }
  // witte houten kroonlijst (bakgoot) met tandlijst
  k.mat('schrijnwerk');
  k.block(L, CORN, 0, R, TOP - 0.15, WALL + 0.06, C.white);
  for (let x = L + 0.1; x < R - 0.05; x += 0.22) k.block(x, CORN - 0.12, WALL, x + 0.1, CORN, WALL + 0.12, C.white);
  k.ledge(L - 0.04, R + 0.04, TOP - 0.15, prof([[0.08, 0.06], [0.3, 0.09]]), C.white, { ends: true });
  roofBack(L, R, TOP, 11.6, 4.5, C.slate, { uit: 0.35 });
  k.mat('pleister').block(s(2.3), 10.6, -3.4, s(2.75), 11.7, -2.95, C.white);
  // witte pleisterpui: twee lichtblauwe deuren, groot venster in het midden
  k.mat('pleister').slab(rect(L, 0, R, PUI), 0, WALL + 0.04, C.pui, { holes: [rect(s(0.5), 0.0, s(1.36), 3.75), rect(s(1.8), 1.15, s(4.25), 3.8), rect(s(4.57), 0.0, s(5.5), 3.75)] });
  k.ledge(L, R, PUI - 0.1, prof([[0.06, 0.06], [0.12, 0.06]]), C.white, { ends: true });
  for (const [a, b] of [[0.5, 1.36], [4.57, 5.5]]) k.pane(s((a + b) / 2), 0, 3.75, b - a, { z: WALL - 0.06, colour: C.blue, glass: C.glass, panel: 1.1, panelColour: C.blue, transom: 3.05, frame: 0.07 });
  shopGlass(s(1.8), s(4.25), 1.15, 3.8, C.frame, { cols: 2, transom: 3.05, frame: 0.07 });
  k.mat('ijzer').block(L - 0.06, 0, WALL + 0.04, L + 0.04, CORN, WALL + 0.14, C.pipe);
}

// ── Strook in het BAG-gat 31|30 (0,36 m): rode baksteen met de witte pui doorgezet. ──
const g30 = gevel('0014100010930443', [-532.7, 85.3], [-528.8, 91.6]);
const gS2 = gapStrip([-532.9, 85.0], [-532.7, 85.3], g30);
{
  k.node('hda31-strook');
  const W = gS2.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L - 0.02, 4.2, 0, R + 0.02, 9.3, WALL, '72382b');
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, 4.2, WALL + 0.04, 'e3e0d7');
}

// ── Hoge der A 30 (BAG 0014100010930443; gemeentelijk monument, eclectisch): geblokte witte pleisterpui met
//    twee vensters en rechts de voordeur met bovenlicht; verdieping van rode baksteen met witte banden, hoge
//    vensters met witte lateien en sluitstenen (balkonhekje voor het linker venster); witte kroonlijst op consoles,
//    leien dak met een witte dakkapel. Gezien (Mapillary 2018, Commons 2017): opbouw, hoogtes ± 0,3 m; de assen
//    lagen in de twee beelden ~0,6 m uit elkaar (gemiddeld). ──
{
  k.node('hda30-voor');
  const W = g30.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '77392c', band: 'ece8de', wall: 'e8e5da', groove: 'd3cfc3', frame: 'f2f0ea', glass: '2a3034', door: '33302c', slate: '44474c', grey: 'a9a59b' };
  const PUI = 4.3, F0 = [0.75, 3.45], F1 = [4.85, 7.6], CORN = 8.55, TOP = 9.0;
  const AX = [[0.85, 2.15], [2.9, 4.2], [5.1, 6.4]];
  // pui: geblokt pleister
  const puiHoles = [rect(s(AX[0][0]), F0[0], s(AX[0][1]), F0[1]), rect(s(AX[1][0]), F0[0], s(AX[1][1]), F0[1]), rect(s(AX[2][0]), 0.1, s(AX[2][1]), F0[1])];
  k.mat('pleister').slab(rect(L, 0, R, PUI), 0, WALL, C.wall, { holes: puiHoles });
  grooves(L, R, 0.6, PUI - 0.2, 0.36, C.groove, AX.map(([a, b], i) => [s(a) - 0.12, s(b) + 0.12, i === 2 ? 0 : F0[0], F0[1] + 0.3]));
  k.mat('natuursteen').block(L, 0, 0, R, 0.6, WALL + 0.03, C.grey);
  for (const [a, b] of AX.slice(0, 2)) {
    k.pane(s((a + b) / 2), F0[0], F0[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 2.9, top: { cols: 2 }, frame: 0.07 });
    k.mat('pleister').block(s(a) - 0.12, F0[1], 0, s(b) + 0.12, F0[1] + 0.3, WALL + 0.06, C.band);
  }
  k.pane(s((AX[2][0] + AX[2][1]) / 2), 0.1, F0[1], AX[2][1] - AX[2][0], { z: WALL - 0.08, colour: C.frame, glass: C.glass, panel: 2.45, panelColour: C.door, transom: 2.55, top: { cols: 2 }, frame: 0.07 });
  k.mat('pleister').block(s(AX[2][0]) - 0.12, F0[1], 0, s(AX[2][1]) + 0.12, F0[1] + 0.3, WALL + 0.06, C.band);
  k.ledge(L, R, PUI - 0.15, prof([[0.05, 0.08], [0.12, 0.07]]), C.band, { ends: true });
  // verdieping: rode baksteen met witte banden
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes: AX.map(([a, b]) => rect(s(a), F1[0], s(b), F1[1])) });
  k.mat('pleister');
  for (const y of [PUI + 0.3, 6.15, 7.0]) {
    let segs = [[0, W]];
    if (y > F1[0] - 0.12 && y < F1[1]) for (const [a, b] of AX) segs = segs.flatMap(([p, q]) => [[p, Math.min(q, a - 0.02)], [Math.max(p, b + 0.02), q]]);
    for (const [p, q] of segs) if (q - p > 0.05) k.block(s(p), y, WALL, s(q), y + 0.18, WALL + 0.012, C.band);
  }
  for (const [a, b] of AX) {
    const x = s((a + b) / 2);
    k.pane(x, F1[0], F1[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.95, top: { cols: 2 }, frame: 0.07 });
    k.block(s(a) - 0.12, F1[1], 0, s(b) + 0.12, F1[1] + 0.3, WALL + 0.05, C.band);
    k.block(x - 0.12, F1[1] - 0.05, WALL + 0.02, x + 0.12, F1[1] + 0.38, WALL + 0.09, C.band);
    k.block(s(a) - 0.06, F1[0] - 0.08, 0, s(b) + 0.06, F1[0], WALL + 0.06, C.band);
  }
  k.mat('ijzer');
  for (const y of [F1[0] + 0.15, F1[0] + 0.85]) k.block(s(AX[0][0]), y, WALL + 0.02, s(AX[0][1]), y + 0.03, WALL + 0.06, '2b2c2e');
  for (let x = s(AX[0][0]) + 0.1; x < s(AX[0][1]); x += 0.13) k.block(x, F1[0] + 0.15, WALL + 0.03, x + 0.02, F1[0] + 0.85, WALL + 0.05, '2b2c2e');
  // fries en kroonlijst op consoles
  k.mat('pleister');
  k.block(L, CORN - 0.45, 0, R, CORN, WALL + 0.04, C.band);
  k.ledge(L - 0.04, R + 0.04, CORN, prof([[0.05, 0.08], [0.15, 0.17], [0.32, 0.2]]), C.band, { ends: true });
  for (const v of [0.35, 2.52, 4.65, W - 0.35]) k.block(s(v) - 0.1, CORN - 0.6, WALL, s(v) + 0.1, CORN, WALL + 0.28, C.band);
  roofBack(L, R, TOP, 11.1, 4.6, C.slate, { uit: 0.3 });
  // dakkapel (wit) in het midden
  const DX = [3.0, 4.45];
  k.block(s(DX[0]), TOP - 0.1, -0.9, s(DX[1]), 10.25, -0.1, C.band);
  k.slab([[s(DX[0]) - 0.1, 10.25], [s(DX[1]) + 0.1, 10.25], [s((DX[0] + DX[1]) / 2), 10.55]], -0.9, 0.0, C.band);
  k.pane(s((DX[0] + DX[1]) / 2), 9.15, 10.05, 1.05, { z: -0.08, colour: C.frame, glass: C.glass, cols: 2, frame: 0.06 });
}

// ── Hoge der A 29 (BAG 0014100010930444; gemeentelijk monument): wit geblokt pleister over de hele hoogte, drie
//    lagen en drie assen (vensters met crème kozijnen, op de begane grond met bovenlicht), grijze plint,
//    kroonlijst, donker pannendak (nok 12,2 m teruggeprojecteerd; 3D BAG 11,3). Gezien: Commons 2017 (frontaal,
//    pose uit BAG-hoeken) en Mapillary 2018; asmaten ± 0,2 m. ──
const g29 = gevel('0014100010930444', [-528.8, 91.6], [-524.7, 96.8]);
{
  k.node('hda29-voor');
  const W = g29.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ebe9e2', groove: 'd5d2c8', trim: 'f3f2ec', frame: 'efece2', glass: '2a3034', grey: 'b2aea4', roof: '3d3a38' };
  const F0 = [0.8, 3.5], F1 = [4.1, 6.65], F2 = [7.2, 8.6], CORN = 9.05, TOP = 9.35;
  const AX = [[0.72, 1.97], [2.78, 4.03], [4.88, 6.13]];
  const holes = AX.flatMap(([a, b]) => [rect(s(a), F0[0], s(b), F0[1]), rect(s(a), F1[0], s(b), F1[1]), rect(s(a) + 0.05, F2[0], s(b) - 0.05, F2[1])]);
  k.mat('pleister').slab(rect(L, 0, R, CORN), 0, WALL, C.wall, { holes });
  const cut = AX.flatMap(([a, b]) => [[s(a) - 0.1, s(b) + 0.1, F0[0], F0[1] + 0.2], [s(a) - 0.1, s(b) + 0.1, F1[0], F1[1] + 0.2], [s(a) - 0.1, s(b) + 0.1, F2[0], F2[1]]]);
  grooves(L, R, 0.75, CORN - 0.5, 0.32, C.groove, cut);
  k.mat('natuursteen').block(L, 0, 0, R, 0.75, WALL + 0.04, C.grey);
  for (const [a, b] of AX) {
    const x = s((a + b) / 2);
    k.pane(x, F0[0], F0[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 2.95, top: { cols: 2 }, frame: 0.07 });
    k.pane(x, F1[0], F1[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.0, top: { cols: 2 }, frame: 0.07 });
    k.pane(x, F2[0], F2[1], b - a - 0.1, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
    k.mat('pleister');
    for (const F of [F0, F1]) k.block(s(a) - 0.1, F[1], 0, s(b) + 0.1, F[1] + 0.18, WALL + 0.06, C.trim);
    for (const F of [F1, F2]) k.block(s(a) - 0.06, F[0] - 0.08, 0, s(b) + 0.06, F[0], WALL + 0.06, C.trim);
  }
  k.mat('pleister');
  k.ledge(L, R, 3.85, prof([[0.04, 0.06], [0.08, 0.06]]), C.trim, { ends: true });
  k.ledge(L - 0.04, R + 0.04, CORN, prof([[0.05, 0.08], [0.14, 0.12], [0.28, 0.1]]), C.trim, { ends: true });
  roofBack(L, R, TOP, 12.2, 4.4, C.roof, { uit: 0.3 });
}

save('hoge-der-a-1', k, [
  { knoop: 'hda34-voor', bag: '0014100010928127', gevel: g34 },
  { knoop: 'hda33-voor', bag: '0014100010951696', gevel: g33 },
  { knoop: 'hda32-voor', bag: '0014100010923373', gevel: g32 },
  { knoop: 'hda32-strook', bag: '0014100010909322', gevel: gS1 },
  { knoop: 'hda31-voor', bag: '0014100010909322', gevel: g31 },
  { knoop: 'hda31-strook', bag: '0014100010930443', gevel: gS2 },
  { knoop: 'hda30-voor', bag: '0014100010930443', gevel: g30 },
  { knoop: 'hda29-voor', bag: '0014100010930444', gevel: g29 },
], { bron: 'docs/panden/hoge-der-a-1.md', append: true });
for (const [n, g] of Object.entries({ g34, g33, g32, gS1, g31, gS2, g30, g29 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
