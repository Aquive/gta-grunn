// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Oude Ebbingestraat, plak 1 (noordeinde bij de Spilsluizen). Gebakken: 84/84a (westwand, hoek Zaal: donkere baksteen,
// houten pui, erker; Commons 2017), 87 (oostwand, Nightshop, gele erkers; Mapillary 2020) en 85 (oostwand, wit
// zonnescherm, baksteen met trapgevel; Mapillary 2020). 89, 82 en 78/80 hebben geen bruikbaar beeld: niet gebakken.
// Zie docs/panden/oude-ebbingestraat-1.md. Bakken: node scripts/bake/oude-ebbingestraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (84: zuidhoek; 87 en 85: noordhoek).
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Schuin doek (zonnescherm) van (y0, z0) naar (y1, z1), dubbelzijdig. */
const doek = (x0, x1, y0, z0, y1, z1, col) => k.add([[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
const win = (x, w, y0, y1) => rect(x - w / 2, y0, x + w / 2, y1);

// Kleuren: baksteen donkerder gekozen dan de foto lijkt (de shader maakt vertexkleur ~1,6× lichter).
const C = { brick: '4c2a1f', brickD: '3c2018', white: 'efeee8', glass: '2a3035', wood: '9a5426', granite: '1c1c1e', cream: 'e4dcc6' };

// ── Oude Ebbingestraat 84, 84a (BAG 0014100010930265, gemeentelijk monument 1915, 3D BAG 11,5 m): hoekcomplex met 86
//    (Zaal). Donkerbruine baksteen in kleine formaat, drie lagen; boven twee paar witte ramen en een tweelaagse erker op
//    wit betonnen console, een enkel raam en de deur aan de zuidkant; beneden zwart granieten plint, houten etalages met
//    kleine ruitjes erboven, baksteenpijlers. ZAAL-bord grijsblauw. Commons 56999650 (2017-02-12): maten uit pixelverhoudingen
//    (tweede verdieping 7,4–9,2 m, kroonlijst 10,2 m); indeling gezien, hoogtes geschat. ──
const g84 = gevel('0014100010930265', [-65.2, -255.4], [-69.4, -262.5]);
{
  k.node('oe84-voor');
  const W = g84.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 8.2);
  const PUI = 3.65, F1 = [4.4, 6.1], F2 = [7.4, 9.2], TOP = 10.2;
  const pairs = [[5.6, 0.85], [6.6, 0.85], [3.45, 0.7], [4.25, 0.7], [0.85, 0.7]];
  const holes = [];
  for (const [x, w] of pairs) for (const f of [F1, F2]) holes.push(win(s(x), w, f[0], f[1]));
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick, { holes });
  for (const [x, w] of pairs) for (const f of [F1, F2]) {
    k.pane(s(x), f[0], f[1], w, { colour: C.white, glass: C.glass, cols: 2, transom: f[1] - 0.45, top: { cols: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(s(x) - w / 2 - 0.05, f[0] - 0.07, 0, s(x) + w / 2 + 0.05, f[0], WALL + 0.06, 'c9c4b8');
  }
  // erker (s 1,3–2,7) over twee verdiepingen: baksteenkast met witte beglazing, betonnen console eronder
  const b0 = s(1.3), b1 = s(2.7), bz = WALL + 0.5;
  k.mat('baksteen').block(b0, 4.1, 0, b1, 9.35, bz, C.brick);
  k.mat('natuursteen').block(b0 - 0.1, 3.95, 0, b1 + 0.1, 4.12, bz + 0.12, 'e4e2da');
  k.block(b0 - 0.1, 9.3, 0, b1 + 0.1, 9.45, bz + 0.1, 'e4e2da');
  for (const f of [[4.5, 6.3], [7.5, 9.1]]) {
    k.pane((b0 + b1) / 2, f[0], f[1], b1 - b0 - 0.2, { z: bz + 0.01, colour: C.white, glass: C.glass, cols: 3, transom: f[1] - 0.4, top: { cols: 3 }, frame: 0.06 });
  }
  // kroonrand: baksteen opstaand boven de lijst, witte afdekker
  k.mat('baksteen').block(L, TOP, 0, R, TOP + 0.35, WALL + 0.04, C.brickD);
  k.mat('natuursteen').block(L - 0.04, TOP + 0.35, 0, R + 0.04, TOP + 0.45, WALL + 0.1, 'e4e2da');
  // pui: zwart granieten plint, houten etalages (kleine ruitjes erboven), baksteenpijlers, witte deur
  k.mat('natuursteen').block(L, 0, 0, R, 0.55, WALL + 0.06, C.granite);
  k.mat('baksteen');
  const open = [[0.15, 0.7], [0.8, 3.3], [3.8, 4.6], [5.0, 6.0], [6.2, 7.5]];
  const pil = [[0, 0.15], [0.7, 0.8], [3.3, 3.8], [4.6, 5.0], [6.0, 6.2], [7.5, 8.2]];
  for (const [a, b] of pil) k.block(s(a), 0.55, 0, s(b), PUI, WALL + 0.02, C.brick);
  k.block(L, 3.45, 0, R, PUI, WALL + 0.04, C.brickD);
  k.mat('schrijnwerk');
  for (const [a, b] of open.slice(1)) {
    const x = s((a + b) / 2), w = (b - a) * (W / 8.2);
    k.pane(x, 0.55, 3.45, w, { z: WALL - 0.04, colour: C.wood, glass: '32383b', frame: 0.08, cols: Math.max(1, Math.round(w / 1.3)), transom: 2.85, top: { cols: Math.max(2, Math.round(w / 0.5)) } });
  }
  k.pane(s(0.425), 0.0, 3.1, 0.55 * (W / 8.2), { z: WALL - 0.04, colour: C.white, glass: '2c2a28', frame: 0.07, panel: 1.0, panelColour: C.white });
  // ZAAL leatherwear: grijsblauw bord
  merkBord(k, 'Zaal Leatherwear', { x: s(5.5), y: 2.85, z: WALL + 0.06, w: 1.1, h: 0.62, tekst: 'ZAAL', bord: true, bg: '6a7b90', fg: 'f2f2f0', font: 'archivoBlack', frac: 0.7 });
  merkBord(k, 'Zaal Leatherwear', { x: s(5.5), y: 3.12, z: WALL + 0.06, w: 0.95, h: 0.13, tekst: 'LEATHERWEAR', bord: false, fg: 'f2f2f0', font: 'archivo', depth: 0.01, frac: 0.8 });
}

// ── Oude Ebbingestraat 87, 87a, 87b (BAG 0014100010927593, 1979, 3D BAG 12,1 m): bruine naoorlogse baksteen, vier lagen.
//    Beneden een glazen deurpartij met NIGHTSHOP in grijze letters op de donkere fries; boven links witte staande ramen,
//    rechts twee op elkaar gestapelde erkers met gele kasten. Mapillary 949961365776804 (2020-06-09, dashcam, schuin):
//    indeling gezien; bovenste laag en dak geschat. ──
const g87 = gevel('0014100010927593', [-54.5, -259.5], [-52.4, -254.4]);
{
  k.node('oe87-voor');
  const W = g87.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 5.5);
  const PUI = 3.9, FL = [[4.6, 6.4], [7.3, 9.1], [10.0, 11.8]], TOP = 12.06;
  const left = [[0.45, 0.85], [1.55, 0.7]];
  const holes = [];
  for (const [x, w] of left) for (const f of FL) holes.push(win(s(x), w, f[0], f[1]));
  for (const x of [3.1, 4.3]) holes.push(win(s(x), 0.9, FL[2][0], FL[2][1]));
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick, { holes });
  for (const [x, w] of left) for (const f of FL) {
    k.pane(s(x), f[0], f[1], w, { colour: C.white, glass: C.glass, cols: 1, transom: f[1] - 0.45, frame: 0.07 });
  }
  for (const x of [3.1, 4.3]) k.pane(s(x), FL[2][0], FL[2][1], 0.9, { colour: C.white, glass: C.glass, cols: 1, transom: FL[2][1] - 0.45, frame: 0.07 });
  // twee erkers (s 2,5–4,9): gele onderkant en borstwering, witte beglazing met drie lichten
  const e0 = s(2.5), e1 = s(4.9), ez = WALL + 0.55, YEL = '9a8d2a';
  for (const f of [FL[0], FL[1]]) {
    k.mat('baksteen').block(e0, f[0] - 0.45, 0, e1, f[0] + 0.05, ez, YEL);
    k.block(e0, f[0] + 0.05, 0, e0 + 0.06, f[1], ez, C.brickD);
    k.block(e1 - 0.06, f[0] + 0.05, 0, e1, f[1], ez, C.brickD);
    k.block(e0, f[1], 0, e1, f[1] + 0.12, ez, 'd6d2c2');
    k.pane((e0 + e1) / 2, f[0] + 0.05, f[1], e1 - e0 - 0.12, { z: ez - 0.06, colour: C.white, glass: C.glass, cols: 3, transom: f[1] - 0.45, top: { cols: 3 }, frame: 0.06 });
  }
  k.mat('natuursteen').block(L - 0.03, TOP, 0, R + 0.03, TOP + 0.1, WALL + 0.08, 'd8d4c6');
  // pui: baksteenpijlers, glazen deurpartij met witte kozijnen, donkere fries met NIGHTSHOP
  k.mat('baksteen');
  k.block(L, 0, 0, s(1.0), PUI, WALL + 0.02, C.brick);
  k.block(s(4.2), 0, 0, R, PUI, WALL + 0.02, C.brick);
  k.block(s(1.0), 3.45, 0, s(4.2), PUI, WALL + 0.04, C.brickD);
  k.mat('schrijnwerk');
  k.pane(s(1.55), 0.02, 3.4, 1.1, { z: WALL - 0.04, colour: C.white, glass: '24282b', frame: 0.07, panel: 0.9, panelColour: '222222' });
  k.pane(s(2.65), 0.02, 3.4, 1.1, { z: WALL - 0.04, colour: C.white, glass: '24282b', frame: 0.07, cols: 1 });
  k.pane(s(3.6), 0.02, 3.4, 0.9, { z: WALL - 0.04, colour: C.white, glass: '24282b', frame: 0.07, cols: 1 });
  merkBord(k, 'Nightshop', { x: s(2.6), y: 3.45, z: WALL + 0.05, w: 2.3, h: 0.4, tekst: 'NIGHTSHOP', bord: false, fg: 'c9cbcf', font: 'archivo', depth: 0.03, frac: 0.7 });
  // klein oranje reclamebord links
  k.mat('schrijnwerk').block(s(0.35), 3.05, WALL, s(0.75), 3.4, WALL + 0.08, 'e0701e');
  k.block(s(0.37), 3.07, WALL + 0.08, s(0.55), 3.38, WALL + 0.1, 'f0eee8');
}

// ── Oude Ebbingestraat 85, 85a, 85b (BAG 0014100010934588, 3D BAG 4,5 m maar op de foto drie lagen, ~9,4 m): bruine
//    baksteen, twee lagen witte ramen onder een witte kroonlijst met baksteen puntgevel; beneden een lage winkelpui met
//    breed wit zonnescherm. Mapillary 949961365776804 (2020-06-09). Hoogtes uit de foto geschat. ──
const g85 = gevel('0014100010934588', [-52.4, -254.4], [-50.5, -248.8]);
{
  k.node('oe85-voor');
  const W = g85.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 5.9);
  const PUI = 3.0, F1 = [3.5, 5.2], F2 = [5.7, 7.1], CB = 7.45;
  const f1 = [[0.9, 0.75, F1], [2.9, 1.5, [3.8, 5.2]], [4.9, 0.6, F1]];
  const f2 = [1.65, 2.9, 4.2, 5.2].map((x) => [x, 0.7, F2]);
  const holes = [...f1, ...f2].map(([x, w, f]) => win(s(x), w, f[0], f[1]));
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  for (const [x, w, f] of [...f1, ...f2]) {
    k.pane(s(x), f[0], f[1], w, { colour: C.white, glass: C.glass, cols: w > 1 ? 3 : 1, transom: f[1] - 0.4, top: { cols: w > 1 ? 3 : 1 }, frame: 0.07 });
    k.mat('natuursteen').block(s(x) - w / 2 - 0.05, f[0] - 0.07, 0, s(x) + w / 2 + 0.05, f[0], WALL + 0.06, 'd8d4c6');
  }
  // witte kroonlijst, puntgevel in baksteen erboven (schoorsteen geschat)
  k.mat('pleister').ledge(L - 0.08, R + 0.08, CB, prof([[0.15, 0.08], [0.3, 0.2]]), 'ece9de');
  k.mat('baksteen').slab([[L + 0.2, CB + 0.2], [R - 0.2, CB + 0.2], [(L + R) / 2 + 0.3, CB + 1.9], [(L + R) / 2 - 0.3, CB + 1.9]], 0, WALL, C.brick);
  k.block((L + R) / 2 - 0.25, CB + 1.9, 0, (L + R) / 2 + 0.25, CB + 2.5, WALL + 0.0, C.brickD);
  // pui: donkere deur links, etalage met wit kozijn, grijze rechterpijler, wit zonnescherm
  k.mat('baksteen').block(L, 0, 0, R, PUI, WALL + 0.02, '3a3a3c');
  k.mat('schrijnwerk');
  k.pane(s(0.75), 0.02, 2.5, 0.9, { z: WALL - 0.04, colour: '2e2f32', glass: '222222', frame: 0.07, panel: 2.5, panelColour: '2e2f32' });
  k.pane(s(3.0), 0.5, 2.55, 3.1, { z: WALL - 0.04, colour: C.white, glass: '33393c', frame: 0.07, cols: 1, transom: 2.1 });
  k.block(s(1.4), 0, WALL - 0.04, s(4.55), 0.5, WALL + 0.04, 'd8d6cc');
  k.mat('pleister').block(L, 2.55, WALL, R, 3.15, WALL + 0.25, 'f0eee8');
  doek(s(0.3), s(5.6), 2.5, WALL + 0.25, 2.1, WALL + 1.15, 'ece9e0');
  doek(s(0.3), s(5.6), 2.5, WALL + 0.25, 2.5, WALL + 1.15, 'ece9e0');
}

save('oude-ebbingestraat-1', k, [
  { knoop: 'oe84-voor', bag: '0014100010930265', gevel: g84 },
  { knoop: 'oe87-voor', bag: '0014100010927593', gevel: g87 },
  { knoop: 'oe85-voor', bag: '0014100010934588', gevel: g85 },
], { bron: 'docs/panden/oude-ebbingestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g84, g87, g85 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
