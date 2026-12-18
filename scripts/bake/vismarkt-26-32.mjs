// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Vismarkt 26 (eclectisch 1870), 28 (Hock Sieng), 30 (lijstgevel, Stadjer) en 32 (tuitgevel). Bakken: node scripts/bake/vismarkt-26-32.mjs.
// Bronnen en maten: docs/panden/vismarkt-26-32.md. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten (m) afgelezen op de frontale Commons-foto's (Hardscarf 2017) geschaald op de BAG-breedte (raster per 0,5 m);
// Vismarkt 26 op de schuine foto van CWKramer (2010) en op de rand van de foto van 28 (zelfde gevelvlak).
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const WALL = 0.14;
// Gepleisterde en geschilderde vlakken: schrijnwerk (vlak, geen natuursteenlagen uit lib/metselwerk.js).
const PL = 'schrijnwerk';
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Venstergat met elliptische boogkop (aanzet ys, pijl rise). */
const archHole = (x, y0, ys, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, ys, w, { rise }).reverse()];
/** Band tussen twee elliptische bogen (kozijn of omlijsting over de boogkop). */
function archBand(x, ys, w, rise, band, z0, z1, colour) {
  const inner = k.roundTop(x, ys, w, { rise }), outer = k.roundTop(x, ys, w + 2 * band, { rise: rise + band });
  k.slab([...inner, ...outer.reverse()], z0, z1, colour);
}
/** Omlijsting om een venster met boogkop: stijlen tot de aanzet, boogband, dorpel. */
function archSurround(x, y0, ys, w, rise, colour, { band = 0.13, d = 0.07, sill = 0.08, mat = PL } = {}) {
  k.mat(mat);
  k.block(x - w / 2 - band, y0 - sill, 0, x - w / 2, ys, WALL + d, colour);
  k.block(x + w / 2, y0 - sill, 0, x + w / 2 + band, ys, WALL + d, colour);
  archBand(x, ys, w, rise, band, 0, WALL + d, colour);
  k.block(x - w / 2 - band - 0.04, y0 - sill, 0, x + w / 2 + band + 0.04, y0, WALL + d + 0.05, colour);
}
/** Kozijn met boogkop: pane tot de aanzet plus een kozijnband over de boog. */
function archPane(x, y0, ys, w, rise, opts) {
  const f = opts.frame ?? 0.07;
  k.pane(x, y0, ys, w, { ...opts, arched: Math.max(0.02, rise - f) });
  k.mat('schrijnwerk');
  archBand(x, ys, w - 2 * f, rise - f, f, 0.01, 0.1, opts.colour);
}
/** Raamomlijsting met rechte latei. */
function surround(x, y0, y1, w, colour, { side = 0.1, lintel = 0.14, sill = 0.08, d = 0.08 } = {}) {
  k.mat('natuursteen');
  k.block(x - w / 2 - side, y0 - sill, 0, x - w / 2, y1 + lintel, WALL + d, colour);
  k.block(x + w / 2, y0 - sill, 0, x + w / 2 + side, y1 + lintel, WALL + d, colour);
  k.block(x - w / 2 - side, y1, 0, x + w / 2 + side, y1 + lintel, WALL + d + 0.03, colour);
  k.block(x - w / 2 - side - 0.03, y0 - sill, 0, x + w / 2 + side + 0.03, y0, WALL + d + 0.06, colour);
}
/** Kuif/schelp-ornament (vlak, symmetrisch), voet op (x, y), breedte w, hoogte h. */
function crest(x, y, w, h, z0, z1, colour) {
  const s = w / 0.6, t = h / 0.58;
  const half = [[0.3, 0], [0.22, 0.1], [0.31, 0.22], [0.17, 0.27], [0.14, 0.42], [0.05, 0.47], [0, 0.58]];
  const pts = [...half.map(([a, b]) => [x + a * s, y + b * t]), ...half.slice(0, -1).reverse().map(([a, b]) => [x - a * s, y + b * t])];
  k.slab(pts, z0, z1, colour);
}

// ── Vismarkt 26 (RCE 486656: woonhuis eclectisch 1870, P.M.A. Huurman; winkelpui): witte pleistergevel, pilasters,
//    rijk versierde vensterkoppen; zwart gepolijste stenen pui (Wijsneus, 2020); BAG 6,3 m ──
const g26 = gevel('0014100010944528', [-56.3, 236.9], [-61.5, 240.4]);
{
  k.node('vm26-voor');
  const W = g26.breedte, X = (u) => u - W / 2;
  const ST = 'ebe5d6', ORN = 'ddd4c0', FR = '2e3a35', PUI = 4.4, TOP = 12.3;
  const AX = [1.3, 3.13, 4.96], WW = 1.1;
  const holes = [];
  for (const u of AX) { holes.push(archHole(X(u), 4.62, 6.75, WW, 0.15)); holes.push(archHole(X(u), 8.12, 9.8, WW, 0.28)); }
  k.mat(PL).slab(rect(-W / 2, PUI, W / 2, TOP), 0, WALL, ST, { holes });
  // ramen: grote onderruit met bovenlicht (donkergroene kozijnen, Commons 2010)
  for (const u of AX) {
    archPane(X(u), 4.62, 6.75, WW, 0.15, { colour: FR, glass: '262c2e', cols: 1, rows: 1, transom: 6.15, top: { cols: 1, rows: 1 }, frame: 0.07 });
    archPane(X(u), 8.12, 9.8, WW, 0.28, { colour: FR, glass: '262c2e', cols: 1, rows: 1, transom: 9.25, top: { cols: 1, rows: 1 }, frame: 0.07 });
    archSurround(X(u), 4.62, 6.75, WW, 0.15, ST, { band: 0.12 });
    archSurround(X(u), 8.12, 9.8, WW, 0.28, ST, { band: 0.12 });
    k.mat(PL);
    // kap boven de onderste vensters, cartouche in de borstwering erboven, schelp op de bovenste boog
    k.ledge(X(u) - 0.78, X(u) + 0.78, 7.02, steppedProfile([[0.12, 0.08], [0.2, 0.1]]), ST);
    crest(X(u), 7.22, 0.9, 0.55, 0, WALL + 0.1, ORN);
    crest(X(u), 10.15, 0.7, 0.55, 0, WALL + 0.1, ORN);
    k.block(X(u) - 0.09, 9.95, 0, X(u) + 0.09, 10.3, WALL + 0.12, ORN); // sluitsteen
  }
  // pilasters: hoeken breed, tussen de assen smal, met kapiteel onder de banden
  k.mat(PL);
  const pil = [[0, 0.32], [W - 0.32, W]];
  for (let i = 0; i < AX.length - 1; i++) { const m = (AX[i] + AX[i + 1]) / 2; pil.push([m - 0.11, m + 0.11]); }
  for (const [a, b] of pil) {
    k.block(X(a), PUI, 0, X(b), 7.0, WALL + 0.06, ST);
    k.block(X(a) - 0.04, 6.85, 0, X(b) + 0.04, 7.05, WALL + 0.1, ORN);
    k.block(X(a), 8.05, 0, X(b), 10.75, WALL + 0.06, ST);
    k.block(X(a) - 0.04, 10.55, 0, X(b) + 0.04, 10.78, WALL + 0.1, ORN);
  }
  // banden: boven de pui, borstweringsband met lijst (sill van de bovenste vensters), fries en kroonlijst met consoles
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, PUI, steppedProfile([[0.1, 0.1], [0.16, 0.1]]), ST);
  k.ledge(-W / 2 - 0.02, W / 2 + 0.02, 7.85, steppedProfile([[0.12, 0.1], [0.2, 0.1]]), ST);
  k.ledge(-W / 2 - 0.02, W / 2 + 0.02, 10.8, steppedProfile([[0.08, 0.12], [0.12, 0.08]]), ST);
  for (const u of [0.16, W - 0.16, ...AX.slice(0, -1).map((a, i) => (a + AX[i + 1]) / 2)]) {
    k.block(X(u) - 0.13, 11.0, 0, X(u) + 0.13, 11.75, WALL + 0.3, ORN);
    k.block(X(u) - 0.1, 10.85, 0, X(u) + 0.1, 11.0, WALL + 0.18, ORN);
  }
  k.ledge(-W / 2 - 0.05, W / 2 + 0.05, 11.75, steppedProfile([[0.1, 0.08], [0.3, 0.12], [0.48, 0.16], [0.55, 0.08]]), ST);
  k.block(-W / 2, 12.2, 0, W / 2, 12.85, WALL + 0.04, ST); // attiek boven de kroonlijst
  k.ledge(-W / 2 - 0.02, W / 2 + 0.02, 12.8, steppedProfile([[0.1, 0.08]]), ST);
  // smeedijzeren balkonhekje voor het linker bovenvenster
  k.mat('ijzer');
  { const x0 = X(AX[0]) - 0.6, x1 = X(AX[0]) + 0.6;
    for (const y of [8.12, 8.95]) k.rod([x0, y, 0.32], [x1, y, 0.32], 0.018, '1d2022', { n: 4, caps: false });
    for (let x = x0; x <= x1 + 1e-6; x += 0.12) k.rod([x, 8.12, 0.32], [x, 8.95, 0.32], 0.01, '1d2022', { n: 3, caps: false }); }
  // pui: zwart gepolijste natuursteen, roodbruine houten kozijnen (Mapillary 2020, Wijsneus)
  const BL = '18191b', WOOD = '6a2c1f';
  k.mat('natuursteen');
  k.block(-W / 2, 0, 0, X(0.45), PUI, WALL + 0.12, BL);
  k.block(X(W - 0.45), 0, 0, W / 2, PUI, WALL + 0.12, BL);
  k.block(-W / 2, 3.6, 0, W / 2, PUI, WALL + 0.1, BL);
  k.block(X(0.45), 0, 0, X(W - 0.45), 0.45, WALL + 0.06, BL);
  k.block(-W / 2, 0, 0, W / 2, 0.08, WALL + 0.25, '2a2b2d');
  k.mat('baksteen').block(X(0.45), 0.45, -0.25, X(W - 0.45), 3.6, -0.24, '3a2a24'); // achterwand van het portiek
  k.pane(X(1.7), 0.45, 3.6, 2.5, { colour: WOOD, glass: '22272a', cols: 1, rows: 1, transom: 3.05, top: { cols: 2, rows: 1 }, frame: 0.1 });
  k.pane(X(3.6), 0.08, 3.6, 1.3, { z: -0.2, colour: WOOD, glass: '1f2426', cols: 1, rows: 1, transom: 3.05, top: { cols: 1, rows: 1 }, panel: 0.5, panelColour: WOOD, frame: 0.1 });
  k.pane(X(5.1), 0.45, 3.6, 1.38, { colour: WOOD, glass: '22272a', cols: 1, rows: 1, transom: 3.05, top: { cols: 1, rows: 1 }, frame: 0.1 });
  k.mat('schrijnwerk');
  for (const u of [2.95, 4.25]) k.block(X(u) - 0.05, 0.08, -0.2, X(u) + 0.05, 3.6, WALL + 0.02, WOOD); // dagkanten van het portiek
}

// ── Vismarkt 28 (Hock Sieng): donkerbruine baksteen, drie assen boogvensters met crème omlijsting en vergulde kuiven,
//    witte kroonlijst met consoles; zwarte pui met rode onderpanelen, bamboe zuilen en bordes; BAG 5,8 m ──
const g28 = gevel('0014100010923296', [-61.7, 240.3], [-66.4, 243.7]);
{
  k.node('vm28-voor');
  const W = g28.breedte, X = (u) => u - W / 2;
  const BRICK = '5f4234', CR = 'e6dcbf', GOLD = 'c8a04a', WH = 'ebe6d8', PUI = 4.55, TOP = 10.62;
  const AX = [1.1, 2.85, 4.6], WW = 1.15;
  const holes = [];
  for (const u of AX) { holes.push(archHole(X(u), 4.77, 6.7, WW, 0.25)); holes.push(archHole(X(u), 7.85, 9.47, WW, 0.25)); }
  k.mat('baksteen').slab(rect(-W / 2, PUI, W / 2, TOP), 0, WALL, BRICK, { holes });
  for (const u of AX) {
    archPane(X(u), 4.77, 6.7, WW, 0.25, { colour: 'efe7d2', glass: '9a9a96', cols: 2, rows: 1, transom: 6.22, top: { cols: 2, rows: 1 }, frame: 0.07 });
    archPane(X(u), 7.85, 9.47, WW, 0.25, { colour: 'efe7d2', glass: '9a9a96', cols: 2, rows: 1, transom: 9.0, top: { cols: 2, rows: 1 }, frame: 0.07 });
    archSurround(X(u), 4.77, 6.7, WW, 0.25, CR, { band: 0.15 });
    archSurround(X(u), 7.85, 9.47, WW, 0.25, CR, { band: 0.15 });
    k.mat('ijzer');
    crest(X(u), 7.08, 0.62, 0.6, 0, WALL + 0.12, GOLD);
    crest(X(u), 9.82, 0.62, 0.6, 0, WALL + 0.12, GOLD);
  }
  // witte lichtbak (uithangbord) tussen de middelste en rechter as
  k.mat('neon').block(X(3.66), 5.3, 0.1, X(3.8), 8.3, 0.75, 'f4f4f2');
  // hoofdgestel: architraaf, fries met consoles aan de randen, kroonlijst
  k.mat(PL);
  k.block(-W / 2, TOP - 0.02, 0, W / 2, 10.9, WALL + 0.06, WH);
  k.block(-W / 2, 10.9, 0, W / 2, 11.5, WALL + 0.02, WH);
  for (const u of [0.15, W - 0.15]) { k.block(X(u) - 0.14, 10.6, 0, X(u) + 0.14, 11.55, WALL + 0.28, WH); k.block(X(u) - 0.1, 10.45, 0, X(u) + 0.1, 10.65, WALL + 0.16, WH); }
  k.ledge(-W / 2 - 0.06, W / 2 + 0.06, 11.5, steppedProfile([[0.12, 0.1], [0.32, 0.14], [0.5, 0.18], [0.56, 0.1]]), WH);
  k.ledge(-W / 2 - 0.02, W / 2 + 0.02, 10.88, steppedProfile([[0.06, 0.06]]), WH);
  // pui: granieten pijlers met lichte kopstenen, zwarte fries met letters
  k.mat('natuursteen');
  const GR = '3b3d40', BL = '17181a';
  k.block(-W / 2, 0.45, 0, X(0.5), PUI, WALL + 0.12, GR);
  k.block(X(W - 0.5), 0.45, 0, W / 2, PUI, WALL + 0.12, GR);
  for (const [a, b] of [[0, 0.5], [W - 0.5, W]]) { k.block(X(a), 3.8, 0, X(b), PUI, WALL + 0.14, '8e9194'); k.block(X(a), 0.45, 0, X(b), 1.05, WALL + 0.14, '8e9194'); }
  k.block(X(0.5), 3.65, 0, X(W - 0.5), PUI, WALL + 0.1, BL);
  k.block(X(0.5), 3.45, -0.1, X(W - 0.5), 3.65, WALL - 0.04, 'dedcd4'); // verlichte onderkant van de fries
  k.mat('schrijnwerk');
  k.sign('RESTAURANT', 0, 4.2, WALL + 0.1, { font: archivo, size: 0.2, depth: 0.02, colour: 'f2efe6', tracking: 0.1, curveSegments: 1 });
  k.sign('HOCK SIENG', 0, 3.8, WALL + 0.1, { font: archivo, size: 0.34, depth: 0.03, colour: 'f2efe6', fit: 2.45, curveSegments: 1 });
  // bordes en trap (hardsteen), zwarte kozijnen met rode onderpanelen, glazen deur in het midden
  k.mat('natuursteen');
  k.block(-W / 2, 0, 0, W / 2, 0.45, WALL + 0.55, '55585b');
  k.block(X(2.3), 0, 0, X(3.5), 0.3, WALL + 0.85, '5d6063');
  k.block(X(2.3), 0, 0, X(3.5), 0.15, WALL + 1.15, '64676a');
  for (const [u, w] of [[1.42, 1.85], [4.32, 1.55]]) k.pane(X(u), 0.45, 3.45, w, { colour: '1c1d1f', glass: '24292c', cols: 2, rows: 2, transom: 1.4, panel: 1.35, panelColour: 'd44a2a', frame: 0.08 });
  // rode onderpanelen in vakken (zwarte latjes: 6 × 2 per raam)
  for (const [u, w] of [[1.42, 1.85], [4.32, 1.55]]) {
    const a = X(u) - w / 2 + 0.08, b = X(u) + w / 2 - 0.08;
    for (let i = 1; i < 6; i++) k.block(a + ((b - a) * i) / 6 - 0.015, 0.53, 0.07, a + ((b - a) * i) / 6 + 0.015, 1.35, 0.1, '1c1d1f');
    k.block(a, 0.93, 0.07, b, 0.96, 0.1, '1c1d1f');
  }
  k.pane(X(2.92), 0.45, 3.45, 1.0, { z: -0.05, colour: '1c1d1f', glass: '1e2325', cols: 1, rows: 1, transom: 2.75, frame: 0.08 });
  // bamboe zuilen naast de deur
  k.mat('schrijnwerk');
  for (const u of [2.0, 3.83]) { k.rod([X(u), 0.45, 0.42], [X(u), 3.65, 0.42], 0.065, 'c9a65e', { n: 6 }); for (const y of [1.3, 2.2, 3.0]) k.rod([X(u), y, 0.42], [X(u), y + 0.04, 0.42], 0.075, 'a8894a', { n: 6, caps: false }); }
  // leuningen langs de trap
  k.mat('ijzer');
  for (const u of [2.3, 3.5]) k.rod([X(u), 1.35, 1.2], [X(u), 1.4, 0.35], 0.02, 'a8aaad', { n: 4 });
}

// ── Vismarkt 30 (30a): witte lijstgevel met hoge donkere vensters, kroonlijst; donkere winkelpui met gietijzeren
//    kolommetjes en trap (Stadjer, Mapillary 2020; Tosti World, Commons 2017); BAG 4,5 m ──
const g30 = gevel('0014100010923295', [-66.4, 243.7], [-70.2, 246.1]);
{
  k.node('vm30-voor');
  const W = g30.breedte, X = (u) => u - W / 2;
  const ST = 'e9e3d3', FR = '2b3036', PUI = 4.65, TOP = 8.95;
  const AX = [0.98, 2.3, 3.62], WW = 0.9;
  const holes = [];
  for (const u of AX) { holes.push(rect(X(u) - WW / 2, 4.75, X(u) + WW / 2, 6.62)); holes.push(rect(X(u) - WW / 2, 7.15, X(u) + WW / 2, 8.22)); }
  k.mat(PL).slab(rect(-W / 2, PUI, W / 2, TOP), 0, WALL, ST, { holes });
  for (const u of AX) {
    k.pane(X(u), 4.75, 6.62, WW, { colour: FR, glass: '1f2427', cols: 2, rows: 1, transom: 5.95, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.pane(X(u), 7.15, 8.22, WW, { colour: FR, glass: '1f2427', cols: 2, rows: 2, transom: 7.85, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.mat(PL);
    for (const y of [6.62, 8.22]) { k.arch(X(u), y + 0.02, WW + 0.2, 0.06, 0.13, 0, WALL + 0.04, ST); }
    for (const y of [4.75, 7.15]) k.mat('natuursteen').block(X(u) - WW / 2 - 0.1, y - 0.08, 0, X(u) + WW / 2 + 0.1, y, WALL + 0.12, '34383d'); // donkere dorpels
    k.mat(PL);
  }
  k.mat(PL);
  k.ledge(-W / 2, W / 2, 8.38, steppedProfile([[0.05, 0.06], [0.08, 0.05]]), ST);
  k.ledge(-W / 2 - 0.05, W / 2 + 0.05, TOP - 0.05, steppedProfile([[0.1, 0.1], [0.25, 0.12], [0.4, 0.16], [0.45, 0.08]]), ST);
  k.block(-W / 2, TOP + 0.45, 0, W / 2, TOP + 0.55, WALL + 0.08, 'dcd5c4');
  // pui: donkerblauw geschilderd hout, witte kozijnen met gietijzeren kolommetjes, fries met naam
  const DK = '1f2530', WH = 'efede6';
  k.mat('schrijnwerk');
  k.block(-W / 2, 0, 0, X(0.42), PUI, WALL + 0.12, DK);
  k.block(X(W - 0.38), 0, 0, W / 2, PUI, WALL + 0.12, DK);
  k.block(-W / 2, 4.05, 0, W / 2, PUI, WALL + 0.1, DK);
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, PUI - 0.05, steppedProfile([[0.08, 0.06], [0.14, 0.06]]), DK);
  k.block(X(0.42), 0, 0, X(W - 0.38), 1.2, WALL + 0.04, DK); // onderpanelen
  k.pane(X(0.96), 1.2, 4.05, 1.0, { colour: WH, glass: '262b2e', cols: 1, rows: 1, transom: 3.55, top: { cols: 1, rows: 1 }, frame: 0.07 });
  k.pane(X(3.56), 1.2, 4.05, 1.06, { colour: WH, glass: '262b2e', cols: 1, rows: 1, transom: 3.55, top: { cols: 1, rows: 1 }, frame: 0.07 });
  k.pane(X(2.28), 0.72, 4.05, 1.36, { colour: WH, glass: '1d2124', cols: 2, rows: 1, transom: 3.45, top: { cols: 1, rows: 1 }, frame: 0.07 });
  k.mat('ijzer');
  for (const u of [1.54, 3.0]) k.turned(X(u), 1.2, 0.2, [[0, 0.07], [0.15, 0.07], [0.2, 0.05], [2.6, 0.05], [2.7, 0.08], [2.85, 0.08]], WH, { n: 8 });
  k.mat('schrijnwerk');
  k.sign('STADJER', 0, 4.18, WALL + 0.1, { font: archivo, size: 0.34, depth: 0.03, colour: 'ead9b4', tracking: 0.06, curveSegments: 1 });
  // stoep: drie treden voor de deur
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(X(1.45), 0, 0, X(3.15), 0.72 - 0.24 * i, WALL + 0.3 + 0.3 * i, '5e6266');
}

// ── Vismarkt 32 (32a): crème geschilderde baksteen, rechte tuitgevel met pinakel, witte kozijnen; vernist houten
//    winkelpui met glas-in-lood bovenlichten (Koppie); BAG 4,6 m ──
const g32 = gevel('0014100010930355', [-70.2, 246.1], [-74.1, 248.5]);
{
  k.node('vm32-voor');
  const W = g32.breedte, X = (u) => u - W / 2;
  const BR = 'e4ddcb', WH = 'f3f1ea', WOOD = 'b26c2c', PUI = 4.65, EAVE = 7.45, APEX = 9.95;
  const AX = [[0.9, 0.92], [2.21, 0.98], [3.64, 1.04]];
  const holes = [];
  for (const [u, w] of AX) holes.push(rect(X(u) - w / 2, 4.78, X(u) + w / 2, 6.75));
  holes.push(rect(X(2.25) - 0.48, 7.5, X(2.25) + 0.48, 8.7));
  const out = [[-W / 2, PUI], [W / 2, PUI], [W / 2, EAVE], [W / 2 - 0.22, EAVE], [0, APEX], [-W / 2 + 0.22, EAVE], [-W / 2, EAVE]];
  k.mat('baksteen').slab(out, 0, WALL, BR, { holes });
  for (const [u, w] of AX) {
    k.pane(X(u), 4.78, 6.75, w, { colour: WH, glass: '262b2e', cols: 2, rows: 1, transom: 6.1, top: { cols: 2, rows: 1 }, frame: 0.08 });
    k.mat('natuursteen').block(X(u) - w / 2 - 0.06, 4.7, 0, X(u) + w / 2 + 0.06, 4.8, WALL + 0.08, '3a3c3e');
  }
  k.pane(X(2.25), 7.5, 8.7, 0.96, { colour: WH, glass: '262b2e', cols: 2, rows: 2, frame: 0.08 });
  k.mat('natuursteen').block(X(2.25) - 0.54, 7.42, 0, X(2.25) + 0.54, 7.52, WALL + 0.08, '3a3c3e');
  // dekstenen langs de tuit, schouderstukken aan de voet, voetstuk met pinakel (pijnappel) op de top
  const L = Math.hypot(W / 2 - 0.22, APEX - EAVE);
  const cop = [[0, -0.02], [0.08, -0.02], [0.08, 0.14], [0, 0.14]];
  k.mat('baksteen');
  k.ledgeAlong(-W / 2 + 0.22, EAVE, 0, APEX, cop, 'dcd4c1');
  k.ledgeAlong(0, APEX, W / 2 - 0.22, EAVE, cop, 'dcd4c1');
  for (const s of [-1, 1]) k.block(s > 0 ? W / 2 - 0.4 : -W / 2, EAVE - 0.2, 0, s > 0 ? W / 2 : -W / 2 + 0.4, EAVE + 0.05, WALL + 0.08, 'dcd4c1');
  k.block(-0.2, APEX - 0.25, 0, 0.2, APEX + 0.42, WALL + 0.08, 'dcd4c1');
  k.block(-0.25, APEX + 0.36, -0.02, 0.25, APEX + 0.46, WALL + 0.12, 'd2cab6');
  k.mat('natuursteen').turned(0, APEX + 0.46, WALL / 2, [[0, 0.12], [0.08, 0.15], [0.22, 0.14], [0.36, 0.08], [0.46, 0.0]], 'cfc5ae', { n: 8 });
  void L;
  // muurankers
  k.mat('ijzer');
  for (const [x, y] of [[X(1.55), 5.6], [X(2.95), 5.6], [X(1.1), 8.75], [X(3.4), 8.75]]) k.block(x - 0.025, y - 0.25, WALL, x + 0.025, y + 0.25, WALL + 0.04, '2a2b2c');
  // pui: vernist hout, glas-in-lood bovenlichten, deur rechts, hardstenen plint en stoep
  k.mat('schrijnwerk');
  k.block(-W / 2, 0.45, 0, X(0.32), PUI, WALL + 0.12, WOOD);
  k.block(X(W - 0.3), 0.45, 0, W / 2, PUI, WALL + 0.12, WOOD);
  k.block(-W / 2, 3.95, 0, W / 2, PUI, WALL + 0.12, WOOD); // brede houten fries (foto: 3,95-4,65)
  k.ledge(-W / 2 - 0.04, W / 2 + 0.04, PUI - 0.1, steppedProfile([[0.08, 0.05], [0.14, 0.05]]), '9e5e26');
  k.block(X(0.32), 0.45, 0, X(3.15), 0.85, WALL + 0.04, WOOD);
  k.pane(X(1.74), 0.85, 3.15, 2.82, { colour: WOOD, glass: '262b2e', cols: 2, rows: 1, frame: 0.09 });
  // glas-in-lood bovenlichten: zes losse raampjes boven de etalage, één boven de deur
  for (let i = 0; i < 6; i++) k.pane(X(0.32) + (2.82 / 6) * (i + 0.5) + 0.0, 3.15, 3.95, 2.82 / 6, { colour: WOOD, glass: '4a4f4c', cols: 2, rows: 3, frame: 0.07, bar: 0.015 });
  k.pane(X(3.72), 0.6, 3.15, 0.95, { colour: WOOD, glass: '1f2426', panel: 1.2, panelColour: WOOD, frame: 0.1 });
  k.pane(X(3.72), 3.15, 3.95, 0.95, { colour: WOOD, glass: '4a4f4c', cols: 4, rows: 3, frame: 0.08, bar: 0.015 });
  k.block(X(3.2), 0.45, 0, X(3.24), 3.95, WALL + 0.1, WOOD);
  k.mat('natuursteen');
  k.block(-W / 2, 0, 0, X(3.24), 0.45, WALL + 0.1, '6c6a66');
  k.block(X(3.24), 0, 0, W / 2, 0.6, WALL + 0.45, '74726d');
  k.block(X(3.24), 0, 0, W / 2, 0.3, WALL + 0.75, '7b7974');
}

// De generatorgevel op de BAG-schil heeft reliëf (vensteromlijstingen) dat tot ± 0,25 m voor de BAG-lijn komt en dan door
// de ruiten heen zichtbaar is (28, rechteras: baksteen en een witte boog achter het glas). Daarom 0,15 m extra naar buiten.
const EXTRA = 0.15;
for (const g of [g26, g28, g30, g32]) { g.anker = [g.anker[0] + g.normaal[0] * EXTRA, g.anker[1] + g.normaal[1] * EXTRA]; g.uit += EXTRA; }

save('vismarkt-26-32', k, [
  { knoop: 'vm26-voor', bag: '0014100010944528', gevel: g26 },
  { knoop: 'vm28-voor', bag: '0014100010923296', gevel: g28 },
  { knoop: 'vm30-voor', bag: '0014100010923295', gevel: g30 },
  { knoop: 'vm32-voor', bag: '0014100010930355', gevel: g32 },
], { bron: 'docs/panden/vismarkt-26-32.md', append: true });
