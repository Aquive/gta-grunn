// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oostkant noordwand Vismarkt: Vismarkt 1 (Cappuvino-glaspand, hoek Tussen beide Markten, drie gevels) en Vismarkt 3/5
// (Het Rousenhuis). Vismarkt 7 en 15–17 zijn niet gebakken (geen bruikbare foto, zie de doc).
// Bakken: node scripts/bake/vismarkt-1-17.mjs. Bronnen, maten en gezien/geschat: docs/panden/vismarkt-1-17.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Maten (m) afgelezen op
// Mapillary 1151788351951463 / 1142137069541128 (2020, bijna frontaal, ~70 px/m) en 379338190038329 / 5857300077621052.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkBord, schijf } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const playfair = await loadBakeFont('playfair');
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

// ── Vismarkt 1 (BAG 0014100010924700, 1956/verbouwd): glasgordijngevel in bronskleurige stijlen, drie glazen lagen
//    met elk een zwarte band met witte letters CAPPUVINO, op een band van gemengd rode baksteen (gouden letters
//    CAPPUVINO); terugliggende pui met crème ronde kolommen: Cappuvino-entree, Saigon (rolluik), FEBO (2×, rood).
//    Westelijk een donkere bakstenen pijler over de volle hoogte. 3D BAG: goot ±15,2 m. ──
const V1 = {
  brick: '4a2219', band: '9a4634', bandDark: '6e3226', frame: '575043', black: '141516', glass: '35505f',
  cream: 'e4d8bd', col: 'efe6d2', shutter: '8b8d8c', febo: 'd8232a', white: 'f4f4f2', gold: 'c9a04a',
};
// ronde 2: Mapillary 1142137069541128 (frontaal, vak 3,27 m ≈ 66 px/m): pui 3,25 m, band 1,1 m, lagen 3,7 m
const PUI = 3.25, BAND = 4.35, FLOORS = [[4.35, 8.05], [8.05, 11.75], [11.75, 15.4]], TOP = 15.8;

/** Glasvak over één laag: drie ruitrijen, zwarte band met letters erboven. */
function glassBay(x0, x1, [y0, y1], { letters = true } = {}) {
  const w = x1 - x0, xc = (x0 + x1) / 2, bandY = y1 - 0.45;
  k.pane(xc, y0, bandY, w, { z: 0.06, colour: V1.frame, glass: V1.glass, cols: 1, rows: 1, transom: y0 + 1.1, top: { cols: 1, rows: 2 }, frame: 0.09, bar: 0.06, depth: 0.1 });
  k.mat('schrijnwerk').block(x0, bandY, 0, x1, y1, 0.2, V1.black);
  if (letters && w > 2.5) k.sign('CAPPUVINO', xc, bandY + 0.13, 0.2, { font: archivo, size: 0.18, depth: 0.01, colour: V1.white, fit: Math.min(1.5, w * 0.45), curveSegments: 1 });
}
/** Stijl tussen de vakken (brons, over de volle glashoogte). */
const mullion = (x, w = 0.16) => k.mat('ijzer').block(x - w / 2, BAND, 0, x + w / 2, TOP - 0.25, 0.24, V1.frame);
/** Band van gemengd rode baksteen tussen pui en glas (afwisselend licht en donker gelaagd). */
function brickBand(x0, x1) {
  k.mat('baksteen');
  for (let i = 0; i < 4; i++) { const y = PUI + (i * (BAND - PUI)) / 4; k.block(x0, y, 0, x1, y + (BAND - PUI) / 4, 0.2, i % 2 ? V1.bandDark : V1.band); }
  k.mat('natuursteen').block(x0, BAND - 0.04, 0, x1, BAND + 0.04, 0.26, '3b3631');
}
/** Glazen dak-/kopse rand bovenop. */
const coping = (x0, x1) => k.mat('ijzer').block(x0, TOP - 0.25, 0, x1, TOP, 0.28, V1.frame);
// ronde 3: de BAG-lijn is de terugliggende pui; alles van Vismarkt 1 schuift DZ naar buiten, anders verdwijnt de pui
// achter de schilgevel (die ligt 12 cm achter het modelvlak).
const DZ = 0.7;
/** Terugliggende pui: achterwand + glas, plafond, kolommen op de gevellijn. */
function recessedPui(x0, x1, cols) {
  k.mat('pleister').block(x0, 0, -0.73, x1, PUI, -0.7, V1.cream); // achterwand (crème), na DZ net vóór de BAG-schil
  k.mat('pleister').block(x0, PUI - 0.05, -0.75, x1, PUI, 0.05, V1.cream); // plafond van de onderdoorloop
  for (const x of cols) k.turned(x, 0, -0.05, [[0, 0.2], [0.12, 0.17], [PUI - 0.15, 0.17], [PUI - 0.05, 0.21]], V1.col, { n: 10 });
  k.mat('natuursteen').block(x0, 0, -0.75, x1, 0.05, 0.1, '6c6a66');
}

// zuidgevel aan de Vismarkt (4,6 m): links de bakstenen pijler, één glasvak; pui = Cappuvino-entree
const g1z = gevel('0014100010924700', [-43.8, 177.6], [-39.7, 175.6]);
{
  k.node('vm1-zuid');
  k.at({ z: DZ }, () => {
  const W = g1z.breedte, L = -W / 2, PI = L + 1.3, R = W / 2;
  k.mat('baksteen').block(L, 0, 0, PI, TOP, 0.32, V1.brick); // pijler (diepte geschat)
  brickBand(PI, R);
  for (const f of FLOORS) glassBay(PI + 0.08, R, f);
  mullion(PI + 0.08);
  coping(PI, R);
  k.mat('neon').sign('CAPPUVINO', PI + 1.45, PUI + 0.4, 0.22, { font: playfair, size: 0.5, depth: 0.04, colour: V1.gold, fit: 2.1, curveSegments: 1 });
  // ronde gouden beeldmerk-schijf (op deuren en zonneschermen, Mapillary 1142137069541128)
  k.mat('neon'); schijf(k, PI + 0.85, 1.9, -0.6, 0.16, V1.gold, 0.015, 18);
  recessedPui(PI, R, [R - 0.2]);
  // entree: glazen deuren in messing kozijn, zwart vitrinekozijn
  k.pane(PI + 1.1, 0.05, 3.1, 1.7, { z: -0.68, colour: 'b08a45', glass: '2a2622', cols: 2, rows: 1, transom: 2.4, frame: 0.07 });
  k.pane(R - 1.0, 0.05, 3.0, 1.2, { z: -0.68, colour: V1.black, glass: '2f2a24', cols: 1, rows: 1, transom: 2.7, frame: 0.07 });
  });
}

// oostgevel aan Tussen beide Markten (9,8 m): drie glasvakken; pui Saigon (links) en FEBO (midden en rechts)
const g1o = gevel('0014100010924700', [-39.7, 175.6], [-33.8, 167.8]);
{
  k.node('vm1-oost');
  k.at({ z: DZ }, () => {
  const W = g1o.breedte, L = -W / 2, B = W / 3;
  brickBand(L, W / 2);
  for (let i = 0; i < 3; i++) for (const f of FLOORS) glassBay(L + i * B + 0.08, L + (i + 1) * B - 0.08, f, { letters: i !== 2 || f !== FLOORS[2] });
  for (let i = 0; i <= 3; i++) mullion(L + i * B);
  coping(L, W / 2);
  recessedPui(L, W / 2, [L + 0.2, L + B, L + 2 * B, W / 2 - 0.2]);
  // Saigon: grijs rolluik met donker letterbord erboven
  k.mat('ijzer').block(L + 0.45, 0.6, -0.66, L + B - 0.3, 2.85, -0.62, V1.shutter);
  for (let y = 0.8; y < 2.85; y += 0.28) k.mat('ijzer').block(L + 0.45, y, -0.62, L + B - 0.3, y + 0.03, -0.6, '6d6f6e');
  k.mat('neon'); letters(k, 'Saigon', L + B / 2, 3.05, -0.6, 1.3, 0.3, { font: 'pacifico', colour: 'b8322a', depth: 0.03 }); // foto: rode schrijfletters
  // FEBO: rood paneel met wit logo, automatenwand, glas
  k.mat('schrijnwerk').block(L + B + 0.35, 0.05, -0.62, L + B + 0.95, 2.9, -0.55, V1.febo);
  k.pane(L + 1.5 * B + 0.3, 0.05, 2.85, B - 1.2, { z: -0.66, colour: '2b2b2b', glass: '6b5a45', cols: 4, rows: 6, frame: 0.06, bar: 0.05 }); // automaten
  k.pane(L + 2.5 * B, 0.05, 2.85, B - 0.6, { z: -0.66, colour: '2b2b2b', glass: '3a3530', cols: 2, rows: 1, transom: 2.3, frame: 0.07 });
  // Mapillary 1142137069541128: rode lichtbakken met witte vette letters FEBO, witte F op het rode paneel
  for (const u of [L + 1.5 * B, L + 2.5 * B]) merkBord(k, 'FEBO', { x: u, y: 2.86, z: -0.62, w: 1.1, h: 0.3, tekst: 'FEBO', font: 'archivoBlack', bordDiepte: 0.06, frac: 0.7 });
  k.mat('neon'); letters(k, 'F', L + B + 0.65, 1.95, -0.55, 0.35, 0.4, { font: 'archivoBlack', colour: V1.white, depth: 0.015 });
  });
}

// noordoostgevel (3,8 m): één glasvak met zwarte zonneschermen per laag (op de foto's als uitsteeksels op de hoek)
const g1n = gevel('0014100010924700', [-33.8, 167.8], [-35.6, 164.5]);
{
  k.node('vm1-noord');
  k.at({ z: DZ }, () => {
  const W = g1n.breedte, L = -W / 2;
  brickBand(L, W / 2);
  for (const f of FLOORS) {
    glassBay(L + 0.08, W / 2 - 0.08, f, { letters: false });
    // zonnescherm: schuin doek van de zwarte band 1,0 m naar buiten (geschat)
    const y = f[1] - 0.45;
    k.mat('schrijnwerk').add([[L + 0.2, y + 0.3, 0.22], [W / 2 - 0.2, y + 0.3, 0.22], [W / 2 - 0.2, y - 0.6, 1.1], [L + 0.2, y - 0.6, 1.1]], [[0, 1, 2, 3], [3, 2, 1, 0]], '18191b');
  }
  mullion(L); mullion(W / 2);
  coping(L, W / 2);
  recessedPui(L, W / 2, [W / 2 - 0.2]);
  k.pane(0, 0.05, 2.85, W - 0.8, { z: -0.66, colour: '2b2b2b', glass: '3a3530', cols: 2, rows: 1, transom: 2.3, frame: 0.07 });
  });
}

// ── Vismarkt 3/5 'Het Rousenhuis' (BAG 0014100010927631, 4,1 m): lichtgeel gepleisterde lijstgevel, drie assen,
//    drie lagen vensters met zwarte kozijnen en grijze dorpels, fries met zwarte letters 'Het Rousenhuis', witte
//    kroonlijst; grijze pui met blauw bedrukte bovenlichten en het bord SNEAKERS (2020). ──
const g3 = gevel('0014100010927631', [-47.3, 179.7], [-43.6, 178.0]);
{
  k.node('vm3-voor');
  const W = g3.breedte, X = (u) => u - W / 2;
  const PL = 'e8dca6', FR = '25272a', SILL = 'a7a69f', TOPW = 14.45; // ronde 2: geschaald op de Cappuvino-band (64 px/m)
  const AX = [0.9, 2.05, 3.2];
  const ROWS = [[6.0, 8.0, 0.8], [8.65, 10.6, 0.8], [12.0, 13.2, 0.75]];
  const holes = [];
  for (const u of AX) for (const [a, b, w] of ROWS) holes.push(rect(X(u) - w / 2, a, X(u) + w / 2, b));
  k.mat('pleister').slab(rect(-W / 2, 5.5, W / 2, TOPW), 0, WALL, PL, { holes });
  for (const u of AX) for (const [a, b, w] of ROWS) {
    k.pane(X(u), a, b, w, { colour: FR, glass: '262c30', cols: 2, rows: 1, transom: b - (b - a) * 0.3, top: { cols: 2, rows: 1 }, frame: 0.07 });
    k.mat('natuursteen').block(X(u) - w / 2 - 0.05, a - 0.08, 0, X(u) + w / 2 + 0.05, a, WALL + 0.06, SILL);
  }
  // fries met letters en witte kroonlijst
  k.mat('pleister');
  k.ledge(-W / 2, W / 2, 13.7, prof([[0.04, 0.06]]), 'f1ecd8');
  k.sign('Het Rousenhuis', 0, 13.85, WALL, { font: playfair, size: 0.4, depth: 0.015, colour: '2a2622', fit: 3.1, curveSegments: 1 });
  k.ledge(-W / 2 - 0.05, W / 2 + 0.05, TOPW, prof([[0.06, 0.08], [0.18, 0.12], [0.32, 0.18], [0.36, 0.08]]), 'f3f0e6');
  // pui: grijs, kroonlijstje, bovenlichten, bord, deur links en etalage
  k.mat('natuursteen');
  k.block(-W / 2, 5.3, 0, W / 2, 5.6, WALL + 0.16, '7f878c');
  k.mat('schrijnwerk');
  k.block(-W / 2, 0, 0, -W / 2 + 0.2, 5.3, WALL + 0.04, '8a9196');
  k.block(W / 2 - 0.2, 0, 0, W / 2, 5.3, WALL + 0.04, '8a9196');
  k.block(-W / 2 + 0.2, 5.0, 0, W / 2 - 0.2, 5.3, WALL, '8a9196');
  k.block(-W / 2 + 0.2, 3.75, 0, W / 2 - 0.2, 4.1, WALL, '8a9196');
  k.pane(0, 4.1, 5.0, W - 0.4, { z: 0.02, colour: '8a9196', glass: '5f88b8', cols: 5, rows: 1, frame: 0.07, bar: 0.05 });
  k.block(-W / 2 + 0.2, 3.3, 0, W / 2 - 0.2, 3.75, WALL + 0.06, '6f777c');
  k.sign('SNEAKERS', 0, 3.38, WALL + 0.06, { font: archivo, size: 0.3, depth: 0.02, colour: 'eef0f0', fit: 2.5, curveSegments: 1 });
  k.pane(X(1.1), 0.02, 3.3, 1.3, { z: -0.1, colour: '8a9196', glass: '2c3336', cols: 2, rows: 1, transom: 2.75, frame: 0.08 });
  k.pane(X(2.95), 0.02, 3.3, 1.9, { z: -0.05, colour: '8a9196', glass: '2a3134', cols: 2, rows: 1, panel: 0.45, panelColour: '7f878c', frame: 0.08 });
  k.mat('natuursteen').block(-W / 2, 0, 0, W / 2, 0.06, WALL + 0.08, '5c5a57');
}

save('vismarkt-1-17', k, [
  { knoop: 'vm1-zuid', bag: '0014100010924700', gevel: g1z },
  { knoop: 'vm1-oost', bag: '0014100010924700', gevel: g1o },
  { knoop: 'vm1-noord', bag: '0014100010924700', gevel: g1n },
  { knoop: 'vm3-voor', bag: '0014100010927631', gevel: g3 },
], { bron: 'docs/panden/vismarkt-1-17.md', append: true });
