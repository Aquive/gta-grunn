// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Astraat, plak 1 (oostelijk stuk bij het Aweg/Westerhaven-kruispunt, noordwand oneven, zuidwand even):
// 3 (Moustache, rode baksteen met crème banden), 5 (Groninger Kaasboetiek, donkere baksteen boven witte pui),
// 4 (Shampoo, crème stuc boven zwarte pui), 6 (Mr. Dam, okergele boogpui), 8 (De Stijlmeester, donkere baksteen).
// Projectregel (2026-12): echte zaaknamen zoals op de foto, in huiskleur; logo's als eenvoudige vorm.
// Bakken: node scripts/bake/astraat-1.mjs. Bronnen, maten en gezien/geschat: docs/panden/astraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat, y = hoogte.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

/** Schuifraam met stenen dorpel en omlijsting (strek) op `x`; mat = materiaal van de omlijsting. */
function raam(s, x, y0, y1, w, { trim, frame = 'e8e4d8', glass = '2c3338', cols = 2, rows = 1, transom = null, sill = true, lintel = 0.2, jam = 0.1, mat = 'natuursteen' } = {}) {
  k.pane(s(x), y0, y1, w, { colour: frame, glass, cols, rows, transom: transom ?? y1 - 0.5, frame: 0.07 });
  k.mat(mat);
  if (sill) k.block(s(x) - w / 2 - 0.1, y0 - 0.1, 0, s(x) + w / 2 + 0.1, y0, WALL + 0.07, trim);
  if (lintel) k.block(s(x) - w / 2 - jam, y1, 0, s(x) + w / 2 + jam, y1 + lintel, WALL + 0.06, trim);
  if (jam > 0.02) for (const sx of [-1, 1]) k.block(s(x) + sx * (w / 2 + jam / 2) - jam / 2, y0, 0, s(x) + sx * (w / 2 + jam / 2) + jam / 2, y1, WALL + 0.04, trim);
}

/** Dakvlak achter de kroonlijst (loopt schuin naar achteren omhoog), plus zijwangen via de schil van fitShells. */
function dak(L, R, y0, top, col = '3a3a3d') {
  k.mat('dak').add([[L, y0 + 0.5, WALL + 0.3], [R, y0 + 0.5, WALL + 0.3], [R, top, WALL - 1.0], [L, top, WALL - 1.0], [L, y0 + 0.5, -3.5], [R, y0 + 0.5, -3.5]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
}

// ── Astraat 3 (BAG 0014100010920866, 5,1 m, 13,2 m hoog): rode baksteen met crème banden en strekken, vier lagen met
//    rondboogvensters op de bovenste, siergevel met nisjes; pui: donkere baksteen, wit kozijn, zwart zonnescherm.
//    Mapillary 751828622167428 (2020), 2896650907154252 + 1843194132834571 (2024, steiger op nr. 1). OSM: Moustache Barbershop. ──
const g3 = gevel('0014100010920866', [-507.4, 302.4], [-502.3, 302.5]);
{
  k.node('a3-voor');
  const W = g3.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '5e2a21', band: 'cfc7ae', pier: '3a2420', frame: 'ece8dc', glass: '2c3338', black: '1c1c1e' };
  const PUI = 3.7, FL = [[4.25, 6.35], [7.0, 9.1], [9.75, 11.85]], CB = 12.55, AX = [1.3, 3.8], WW = 1.0;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: FL.flatMap(([a, b]) => AX.map((x) => rect(s(x) - WW / 2, a, s(x) + WW / 2, b))) });
  FL.forEach(([a, b], i) => {
    for (const x of AX) raam(s, x, a, b, WW, { trim: C.band, frame: C.frame, cols: 2, transom: b - 0.55, lintel: 0.22, jam: 0.1 });
    k.mat('natuursteen').block(L, a - 0.55, 0, R, a - 0.4, WALL + 0.04, C.band); // doorlopende crème band onder de vensters
  });
  // geveltop: crème kroonlijst en een siervlak met drie blinde nissen
  k.mat('natuursteen').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.28, 0.2], [0.42, 0.3]]), C.band);
  k.mat('baksteen').block(L, CB + 0.3, 0, R, CB + 0.75, WALL + 0.02, '5a281f');
  for (const x of [1.0, 2.55, 4.1]) k.mat('natuursteen').block(s(x) - 0.25, CB + 0.4, 0, s(x) + 0.25, CB + 0.68, WALL + 0.05, C.band);
  dak(L, R, CB + 0.75, 14.2);
  // pui: donkere baksteen pijlers, wit etalagekozijn links, witte deur met kantelicht rechts, zwart zonnescherm
  k.mat('baksteen').block(L, 0, 0, R, PUI, WALL + 0.06, C.pier);
  k.mat('pleister').block(L, PUI - 0.5, 0, R, PUI, WALL + 0.12, C.frame);
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.09, '2b2b2d');
  k.mat('schrijnwerk');
  k.pane(s(1.4), 0.5, 3.1, 2.1, { z: WALL, colour: C.frame, glass: '3a4247', frame: 0.07, cols: 3, transom: 2.5 });
  k.pane(s(3.8), 0.1, 3.1, 1.0, { z: WALL, colour: C.frame, glass: '2a3034', frame: 0.07, panel: 0.95, panelColour: C.frame, transom: 2.5, cols: 1 });
  // zwart zonnescherm (doek) schuin over de pui
  k.mat('schrijnwerk').add([[L + 0.2, 3.15, WALL], [R - 0.2, 3.15, WALL], [R - 0.2, 2.55, WALL + 0.95], [L + 0.2, 2.55, WALL + 0.95]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.black);
  k.block(L + 0.2, 2.45, WALL + 0.95, R - 0.2, 2.6, WALL + 0.98, C.black);
  merkUithang(k, 'Moustache', { x: s(0.15), y: 3.3, z: WALL + 0.02, w: 0.65, h: 0.7, d: 0.05, uit: 0.04, tekst: 'MOUSTACHE\nBARBERSHOP', fg: '1c1c1e', bg: 'f4f2ea', font: 'playfair', frac: 0.42 });
}

// ── Astraat 5 (BAG 0014100010920865, 6,4 m, 13,4 m hoog): donkerbruine baksteen met witte vensters (drie lagen, twee
//    schuiframen met open bovenlicht), witte pui met geribde pilasters, twee etalages en een deur (Groninger Kaasboetiek),
//    gele zonneschermen zoals op de foto's van 2020/2024. Mapillary 751828622167428, 2896650907154252, 1843194132834571. ──
const g5 = gevel('0014100010920865', [-513.8, 302.4], [-507.4, 302.4]);
{
  k.node('a5-voor');
  const W = g5.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '47281f', band: 'd6d0bc', frame: 'f0ece0', glass: '2c3338', white: 'ece9de', plint: '2a2a2c', yellow: 'd9a91c' };
  const PUI = 4.1, FL = [[4.75, 7.0], [7.75, 10.0], [10.75, 12.55]], CB = 13.1, AX = [1.6, 4.8], WW = 1.2;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: FL.flatMap(([a, b]) => AX.map((x) => rect(s(x) - WW / 2, a, s(x) + WW / 2, b))) });
  for (const [a, b] of FL) for (const x of AX) raam(s, x, a, b, WW, { trim: C.band, frame: C.frame, cols: 2, transom: b - 0.6, lintel: 0.24, jam: 0.1 });
  k.mat('natuursteen').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.28, 0.2], [0.42, 0.3]]), C.band);
  dak(L, R, CB, 14.6, '3a3a3d');
  // pui: witte pui met fries (opschrift), geribde pilasters, twee etalages met gele stroken, deur links van het midden
  k.mat('pleister');
  k.block(L, 3.45, 0, R, PUI, WALL + 0.16, C.white); // fries
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.1, 0.06], [0.22, 0.12]]), C.white);
  const pil = [[0.0, 0.35], [2.75, 3.1], [4.05, 4.4], [6.05, 6.4]];
  for (const [a, b] of pil) k.block(s(a), 0.7, 0, s(b), 3.45, WALL + 0.14, C.white);
  for (const [a, b] of pil) for (let y = 0.9; y < 3.4; y += 0.28) k.block(s(a) + 0.03, y, WALL + 0.14, s(b) - 0.03, y + 0.04, WALL + 0.17, 'd4d0c2'); // ribbels
  k.mat('natuursteen').block(L, 0, 0, R, 0.75, WALL + 0.11, C.plint);
  k.mat('schrijnwerk');
  k.pane(s(1.55), 0.8, 3.4, 2.4, { z: WALL, colour: C.frame, glass: '3b444a', frame: 0.07, cols: 2, transom: 2.7 });
  k.pane(s(3.4), 0.1, 3.4, 0.95, { z: WALL, colour: '8a5a2e', glass: '2a3034', frame: 0.07, panel: 1.0, panelColour: '8a5a2e', transom: 2.7 });
  k.pane(s(5.2), 0.8, 3.4, 1.7, { z: WALL, colour: C.frame, glass: '3b444a', frame: 0.07, cols: 2, transom: 2.7 });
  // gele luifelstroken boven de etalages (2020/2024: gele banieren met huislogo)
  for (const [a, b] of [[0.45, 2.7], [4.5, 6.0]]) k.mat('schrijnwerk').block(s(a), 3.0, WALL, s(b), 3.4, WALL + 0.14, C.yellow);
  // naam: 'Groninger' links, 'Kaasboetiek' rechts van de deur (dunne donkere schreefletters op de witte fries)
  merkBord(k, 'Groninger', { x: s(1.55), y: 3.5, z: WALL + 0.16, w: 1.9, h: 0.5, tekst: 'Groninger', bord: false, fg: '2a2a2c', font: 'playfair', depth: 0.02, frac: 0.8 });
  merkBord(k, 'Kaasboetiek', { x: s(5.2), y: 3.5, z: WALL + 0.16, w: 1.9, h: 0.5, tekst: 'Kaasboetiek', bord: false, fg: '2a2a2c', font: 'playfair', depth: 0.02, frac: 0.8 });
}

// ── Astraat 4 (BAG 0014100010949245, 5,7 m, 11,1 m hoog; gemeentelijk monument): crème stuc, twee lagen met
//    hoge schuiframen en stenen omlijsting, kroonlijst; pui: zwart glas met zwarte fries (salon Shampoo).
//    Mapillary 467047351040547, 983970849006458 (2020), 2818816421664198. OSM: Shampoo (kapper). ──
const g4 = gevel('0014100010949245', [-505.5, 311.8], [-511.2, 311.4]);
{
  k.node('a4-voor');
  const W = g4.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'dcd3b8', trim: 'ece6d2', frame: 'f0ece0', glass: '2c3338', black: '1d1f21' };
  const PUI = 4.0, FL = [[4.65, 7.1], [7.75, 10.0]], CB = 10.45, AX = [1.45, 4.25], WW = 1.15;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: FL.flatMap(([a, b]) => AX.map((x) => rect(s(x) - WW / 2, a, s(x) + WW / 2, b))) });
  for (const [a, b] of FL) for (const x of AX) raam(s, x, a, b, WW, { trim: C.trim, frame: C.frame, cols: 2, rows: 2, transom: b - 0.6, lintel: 0.26, jam: 0.14, mat: 'pleister' });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, CB, prof([[0.12, 0.1], [0.3, 0.2], [0.5, 0.3], [0.62, 0.34]]), C.trim);
  dak(L, R, CB + 0.34, 12.2, '3a3a3d');
  // pui: zwart, hoog etalageglas in vier vakken, brede zwarte fries met naam
  k.mat('ijzer');
  k.block(L, 0, 0, R, PUI, WALL + 0.05, C.black);
  k.block(L, 3.15, WALL + 0.05, R, PUI, WALL + 0.14, C.black);
  k.mat('schrijnwerk');
  k.pane(s(1.5), 0.35, 3.1, 2.4, { z: WALL, colour: C.black, glass: '4a565c', frame: 0.07, cols: 2, transom: 2.6 });
  k.pane(s(4.0), 0.35, 3.1, 2.4, { z: WALL, colour: C.black, glass: '4a565c', frame: 0.07, cols: 2, transom: 2.6 });
  merkBord(k, 'Shampoo', { x: s(W / 2), y: 3.25, z: WALL + 0.14, w: 3.4, h: 0.62, tekst: 'SHAMPOO', bord: false, fg: 'ececec', font: 'archivo', depth: 0.02, frac: 0.8 });
}

// ── Astraat 6 (BAG 0014100010927952, 4,4 m, 10,1 m hoog; gemeentelijk monument): crème stuc, twee lagen met witte
//    schuiframen; pui: okergeel met drie rondbogen (twee etalages en de deur), fries met 'Mr. Dam', uithangbord
//    'Mr. Dam Bánh Mì' (wit, blauw/rood). Mapillary 2818816421664198, 791045021599404, 467047351040547. OSM: Mr. Dam. ──
const g6 = gevel('0014100010927952', [-511.2, 311.4], [-515.6, 311.1]);
{
  k.node('a6-voor');
  const W = g6.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { wall: 'dcd5be', trim: 'ece6d2', frame: 'f0ece0', glass: '2c3338', ochre: 'b78442', ochre2: 'a67536' };
  const PUI = 4.1, FL = [[4.8, 7.1], [7.8, 9.35]], CB = 9.75, AX = [1.1, 3.3], WW = 1.0;
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes: FL.flatMap(([a, b]) => AX.map((x) => rect(s(x) - WW / 2, a, s(x) + WW / 2, b))) });
  for (const [a, b] of FL) for (const x of AX) raam(s, x, a, b, WW, { trim: C.trim, frame: C.frame, cols: 2, transom: b - 0.5, lintel: 0.24, jam: 0.12, mat: 'pleister' });
  k.mat('pleister').ledge(L - 0.05, R + 0.05, CB, prof([[0.12, 0.1], [0.3, 0.2], [0.5, 0.3]]), C.trim);
  dak(L, R, CB + 0.3, 11.1, '3a3a3d');
  // pui: okerkleurig pleister met drie bogen (breed - smal - breed), brede fries
  const arcs = [[0.7, 1.15], [2.2, 0.95], [3.55, 1.05]]; // [midden s, breedte]
  k.mat('pleister').slab(rect(L, 0, R, 3.45), 0, WALL + 0.12, C.ochre, { holes: arcs.map(([x, w]) => [[s(x) - w / 2, 0.45], [s(x) + w / 2, 0.45], ...k.roundTop(s(x), 2.55, w, { rise: 0.55 }).reverse()]) });
  k.mat('pleister').block(L, 3.45, 0, R, PUI, WALL + 0.16, C.ochre2);
  k.ledge(L - 0.03, R + 0.03, PUI, prof([[0.1, 0.06], [0.22, 0.12]]), C.ochre);
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.13, '3a3a3c');
  k.mat('schrijnwerk');
  for (const [x, w] of arcs) k.pane(s(x), 0.45, 2.55, w - 0.1, { z: WALL, colour: '3a2a1c', glass: '2a3034', frame: 0.06, cols: 1, transom: 2.0, arched: 0.5 });
  merkBord(k, 'Mr. Dam', { x: s(W / 2), y: 3.55, z: WALL + 0.16, w: 2.6, h: 0.5, tekst: 'Mr. Dam', bord: false, fg: 'f1ead7', font: 'playfair', depth: 0.02, frac: 0.8 });
  merkUithang(k, 'Mr. Dam', { x: s(W - 0.15), y: 4.15, z: WALL + 0.02, w: 0.85, h: 1.0, d: 0.06, uit: 0.06, tekst: 'Mr. Dam\nBánh Mì', fg: '2a3a8c', bg: 'f4f2ea', font: 'playfair', frac: 0.38 });
}

// ── Astraat 8 (BAG 0014100010918025, 4,8 m, 9,0 m hoog): donkerbruine baksteen met witte schuiframen, twee lagen;
//    pui: wit kozijn met brede zwarte fries (De Stijlmeester; 2020 'Shoelia & ...' op de fries erboven, OSM: De Stijlmeester).
//    Mapillary 791045021599404, 204215651518884 (2020). Bovenlagen vooral schuin gezien: deels geschat. ──
const g8 = gevel('0014100010918025', [-515.6, 311.1], [-520.3, 311.9]);
{
  k.node('a8-voor');
  const W = g8.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const C = { brick: '4a2c24', band: 'd0cab6', frame: 'f0ece0', glass: '2c3338', black: '1c1d1f', white: 'ece9de' };
  const PUI = 3.6, FL = [[4.2, 6.2], [6.85, 8.2]], CB = 8.55, AX = [1.3, 3.5], WW = 1.1;
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: FL.flatMap(([a, b]) => AX.map((x) => rect(s(x) - WW / 2, a, s(x) + WW / 2, b))) });
  for (const [a, b] of FL) for (const x of AX) raam(s, x, a, b, WW, { trim: C.band, frame: C.frame, cols: 2, transom: b - 0.55, lintel: 0.22, jam: 0.1 });
  k.mat('natuursteen').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.1], [0.26, 0.2], [0.4, 0.28]]), C.band);
  dak(L, R, CB + 0.28, 10.2, '3a3a3d');
  // pui: wit kozijn met pilasters, zwarte fries, etalage en deur
  k.mat('pleister');
  k.block(L, 3.0, 0, R, PUI, WALL + 0.14, C.black);
  for (const [a, b] of [[0.0, 0.3], [3.0, 3.25], [W - 0.3, W]]) k.block(s(a), 0.5, 0, s(b), 3.0, WALL + 0.12, C.white);
  k.mat('natuursteen').block(L, 0, 0, R, 0.55, WALL + 0.1, '2a2a2c');
  k.mat('schrijnwerk');
  k.pane(s(1.6), 0.6, 2.95, 2.5, { z: WALL, colour: C.white, glass: '3b444a', frame: 0.07, cols: 2, transom: 2.4 });
  k.pane(s(3.9), 0.1, 2.95, 1.0, { z: WALL, colour: C.white, glass: '2a3034', frame: 0.07, panel: 1.0, panelColour: C.white, transom: 2.4 });
  merkBord(k, 'De Stijlmeester', { x: s(W / 2), y: 3.05, z: WALL + 0.14, w: 3.9, h: 0.5, tekst: 'DE STIJLMEESTER', bord: false, fg: 'f1f1ee', font: 'archivo', depth: 0.02, frac: 0.7 });
}

save('astraat-1', k, [
  { knoop: 'a3-voor', bag: '0014100010920866', gevel: g3 },
  { knoop: 'a5-voor', bag: '0014100010920865', gevel: g5 },
  { knoop: 'a4-voor', bag: '0014100010949245', gevel: g4 },
  { knoop: 'a6-voor', bag: '0014100010927952', gevel: g6 },
  { knoop: 'a8-voor', bag: '0014100010918025', gevel: g8 },
], { bron: 'docs/panden/astraat-1.md', append: true });
for (const [n, g] of Object.entries({ g3, g5, g4, g6, g8 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(2)).join(','));
