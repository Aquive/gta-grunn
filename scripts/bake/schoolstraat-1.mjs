// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Schoolstraat, plak 1: Sint Jansstraat 13 (hoekblok 1939, twee gevels), Schoolstraat 31 (blok 1939), 13 (Ommelanderhuis,
// rijksmonument), 11 (vijf traveeën, baksteen) en 9 (gele pleistergevel). Zie docs/panden/schoolstraat-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const circle = (cx, cy, r, n = 16) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)]);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = −diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Gat met segmentboog bovenin (x0..x1, onderkant y0, rechte zijkant tot y1, pijl rise). */
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 6, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) { const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1; pts.push([x, y1 + rise * (1 - u * u)]); }
  return pts;
};

// ── Sint Jansstraat 13, Schoolstraat-gevel (BAG 0014100010941678, 17,9 m): hoek van het blok uit 1939. Rode baksteen met
//    witte kozijnen, vier lagen, witte daklijst; begane grond: zwart hardstenen plint, crème tegelband, etalage met
//    groene band en het uithangbord 'fresh talent' (groen vlak, wit woordmerk, geschat: tweede woord in wit vlak).
//    Gezien (Mapillary 2020-05-04, schuin): indeling en kleuren; geschat: aantal ramen per laag, hoogtes. ──
const C1 = { brick: '6f3a26', lint: '4a2620', white: 'e6e2d6', glass: '2a3236', black: '262628', cream: 'cfc7b0', teal: '3fb3a6', door: '16302a', slate: '3c3c40' };
const gW = gevel('0014100010941678', [288.4, -16.5], [291, -8.7]);
const gN = gevel('0014100010941678', [289.4, -18.8], [296, -21.6]);
const FL = [3.9, 7.2, 10.5, 13.8], TOPB = 17.1;
function blokVoor(g, node, { wins, ground }) {
  k.node(node);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const holes = [];
  for (const f of FL) for (const w of wins) holes.push(rect(s(w.c - w.w / 2), f + 0.5, s(w.c + w.w / 2), f + 2.2));
  const gh = ground(s, W).holes;
  k.mat('baksteen').slab(rect(L, 0.9, R, TOPB), 0, WALL, C1.brick, { holes: [...holes, ...gh] });
  k.mat('natuursteen').block(L, 0, 0, R, 0.9, WALL + 0.05, C1.black);
  for (const f of FL) for (const w of wins) {
    const x = s(w.c);
    k.pane(x, f + 0.5, f + 2.2, w.w, { colour: C1.white, glass: C1.glass, cols: w.w > 1.5 ? 3 : 2, transom: f + 1.65, top: { cols: w.w > 1.5 ? 3 : 2 }, frame: 0.07 });
    k.mat('natuursteen').block(x - w.w / 2 - 0.06, f + 0.42, 0, x + w.w / 2 + 0.06, f + 0.5, WALL + 0.07, C1.white);
    k.mat('baksteen').block(x - w.w / 2 - 0.08, f + 2.2, 0, x + w.w / 2 + 0.08, f + 2.38, WALL + 0.03, C1.lint);
  }
  ground(s, W).draw();
  k.mat('pleister');
  k.ledge(L - 0.04, R + 0.04, TOPB, prof([[0.05, 0.1], [0.15, 0.12], [0.3, 0.12]]), C1.white, { ends: true });
  k.block(L - 0.02, TOPB - 0.5, 0, R + 0.02, TOPB, WALL + 0.04, C1.white);
  roofBack(L, R, TOPB + 0.34, 17.9, 3.0, C1.slate, { uit: 0.3 });
  return { s, W, L, R };
}
// west = de gevel die op de foto's vrijwel frontaal staat (deur links, etalage rechts); noord = de lange Sint Jansstraat-gevel
// (smalle ramen, etalage met het uithangbord bij de hoek rechts).
blokVoor(gW, 'sj13-west', {
  wins: [{ c: 0.95, w: 1.1 }, { c: 2.6, w: 1.1 }, { c: 4.4, w: 1.8 }, { c: 6.4, w: 1.1 }],
  ground: (s, W) => ({
    holes: [rect(s(2.3), 1.5, s(W - 0.3), 3.7), rect(s(0.5), 0.9, s(1.6), 3.0)],
    draw() {
      k.mat('pleister').block(s(0), 0.9, 0, s(W), 1.5, WALL + 0.04, C1.cream);
      k.mat('pleister').block(s(0), 3.7, 0, s(W), 3.9, WALL + 0.04, C1.cream);
      k.pane(s((2.3 + W - 0.3) / 2), 1.5, 3.7, W - 2.6, { colour: C1.white, glass: C1.glass, cols: 4, transom: 2.15, top: { cols: 4 }, frame: 0.07 });
      k.mat('schrijnwerk').block(s(2.3), 1.5, WALL - 0.05, s(W - 0.3), 2.15, WALL + 0.0, C1.teal);
      // hoekdeur met crèmekleurige omlijsting en segmentboog
      k.mat('pleister').block(s(0.3), 0.9, 0, s(0.5), 3.4, WALL + 0.1, C1.cream);
      k.block(s(1.6), 0.9, 0, s(1.8), 3.4, WALL + 0.1, C1.cream);
      k.block(s(0.3), 3.0, 0, s(1.8), 3.4, WALL + 0.12, C1.cream);
      k.pane(s(1.05), 0.9, 3.0, 1.1, { z: WALL - 0.08, colour: C1.door, glass: '10201c', panel: 3.0, panelColour: C1.door, frame: 0.05 });
    },
  }),
});
blokVoor(gN, 'sj13-noord', {
  wins: [0.7, 2.1, 3.5, 4.9, 6.3].map((c) => ({ c, w: 0.9 })),
  ground: (s, W) => ({
    holes: [rect(s(0.3), 1.5, s(5.4), 3.7)],
    draw() {
      k.mat('pleister').block(s(0), 0.9, 0, s(W), 1.5, WALL + 0.04, C1.cream);
      k.mat('pleister').block(s(0), 3.7, 0, s(W), 3.9, WALL + 0.04, C1.cream);
      k.pane(s(2.85), 1.5, 3.7, 5.1, { colour: C1.white, glass: C1.glass, cols: 4, transom: 2.15, top: { cols: 4 }, frame: 0.07 });
      k.mat('schrijnwerk').block(s(0.3), 1.5, WALL - 0.05, s(5.4), 2.15, WALL + 0.0, C1.teal);
      // uithangbord 'fresh talent' (groen vlak, wit woordmerk) loodrecht op de gevel bij de hoek
      k.mat('schrijnwerk').block(s(5.7) - 0.04, 2.55, WALL + 0.12, s(5.7) + 0.04, 3.55, WALL + 1.12, C1.teal);
      k.mat('neon');
      for (const side of [1, -1]) k.at({ x: s(5.7) + side * 0.05, y: 0, z: WALL + 0.62, yaw: (side * Math.PI) / 2 }, () => {
        k.sign('fresh', 0, 3.1, 0, { font: archivo, size: 0.2, fit: 0.78, depth: 0.012, colour: 'f4f4ee', curveSegments: 1 });
        k.sign('talent', 0, 2.75, 0, { font: archivo, size: 0.2, fit: 0.78, depth: 0.012, colour: 'f4f4ee', curveSegments: 1 });
      });
    },
  }),
});

// ── Schoolstraat 31 (BAG 0014100010948881, 12,9 m): zelfde blok, vier lagen (begane grond + drie), twee vensters per laag,
//    crème plint met zwarte voet, glazen pui met deur. Gezien: Mapillary 2020-05-04 (schuin, deels achter fietsen). ──
const g31 = gevel('0014100010948881', [291, -8.7], [292.5, -3.8]);
{
  k.node('s31-voor');
  const W = g31.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const F = [3.6, 6.6, 9.6], TOP = 12.3;
  const AX = [1.2, 3.9];
  const holes = F.flatMap((f) => AX.map((c) => rect(s(c - 0.55), f + 0.5, s(c + 0.55), f + 2.1)));
  holes.push(rect(s(0.3), 1.3, s(3.0), 3.3), rect(s(3.5), 0.9, s(4.6), 3.1));
  k.mat('baksteen').slab(rect(L, 0.9, R, TOP), 0, WALL, C1.brick, { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.9, WALL + 0.05, C1.black);
  k.mat('pleister').block(L, 0.9, 0, R, 1.3, WALL + 0.04, C1.cream);
  k.block(L, 3.3, 0, R, 3.6, WALL + 0.04, C1.cream);
  for (const f of F) for (const c of AX) {
    k.pane(s(c), f + 0.5, f + 2.1, 1.1, { colour: C1.white, glass: C1.glass, cols: 2, transom: f + 1.55, top: { cols: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(s(c) - 0.6, f + 0.42, 0, s(c) + 0.6, f + 0.5, WALL + 0.07, C1.white);
    k.mat('baksteen').block(s(c) - 0.63, f + 2.1, 0, s(c) + 0.63, f + 2.28, WALL + 0.03, C1.lint);
  }
  k.pane(s(1.65), 1.3, 3.3, 2.7, { colour: C1.white, glass: C1.glass, cols: 2, frame: 0.07 });
  k.pane(s(4.05), 0.9, 3.1, 1.1, { z: WALL - 0.08, colour: C1.white, glass: C1.glass, panel: 1.1, panelColour: C1.black, frame: 0.06 });
  k.mat('pleister');
  k.ledge(L - 0.04, R + 0.04, TOP, prof([[0.05, 0.1], [0.15, 0.12], [0.3, 0.12]]), C1.white, { ends: true });
  k.block(L - 0.02, TOP - 0.5, 0, R + 0.02, TOP, WALL + 0.04, C1.white);
  roofBack(L, R, TOP + 0.34, 12.9, 3.0, C1.slate, { uit: 0.3 });
}

// ── Schoolstraat 13 (BAG 0014100010954918; rijksmonument 18675: voormalig Ommelanderhuis, 1550/18e eeuw): acht traveeën
//    van roodbruine baksteen met okerkleurige omlijstingen (smalle Groninger vensters met roeden), ingang met
//    segmentboogfronton en waaierlicht, kroonlijst, zwart pannendak met dakramen; rechts de halfronde traptoren
//    (hier als plat vlak met drie ovale/ronde vensters) met koperen koepel. Gezien: Commons 2014-04-19 (Wutsje). ──
const g13 = gevel('0014100010954918', [300.9, 40.6], [303.9, 52.7]);
{
  k.node('s13-voor');
  const W = g13.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6c3828', ochre: '8a7a48', white: 'e8e6dc', glass: '2c3236', door: '1f2428', slate: '2e2e33', cu: '6d7f78', lint: '56291f' };
  const EAVES = 7.2, MAINW = 9.5;
  const UP = [4.2, 6.7], GR = [0.8, 3.1];
  const ux = Array.from({ length: 8 }, (_, i) => 0.65 + i * 1.1);
  const gx = ux.slice(0, 6);
  const holes = [];
  for (const c of ux) holes.push(rect(s(c - 0.4), UP[0], s(c + 0.4), UP[1]));
  for (const c of gx) holes.push(rect(s(c - 0.4), GR[0], s(c + 0.4), GR[1]));
  holes.push(rect(s(6.95), 0.3, s(7.95), 3.2));
  // torenvlak (s 9.5..W): ronde vensters
  k.mat('baksteen').slab(rect(L, 0, s(MAINW), EAVES), 0, WALL, C.brick, { holes });
  for (const c of ux) {
    const x = s(c);
    k.pane(x, UP[0], UP[1], 0.8, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
    k.mat('natuursteen').block(x - 0.5, UP[0] - 0.08, 0, x + 0.5, UP[0], WALL + 0.07, C.ochre);
    k.block(x - 0.46, UP[0], 0, x - 0.4, UP[1] + 0.1, WALL + 0.05, C.ochre);
    k.block(x + 0.4, UP[0], 0, x + 0.46, UP[1] + 0.1, WALL + 0.05, C.ochre);
    k.block(x - 0.46, UP[1], 0, x + 0.46, UP[1] + 0.1, WALL + 0.05, C.ochre);
    k.mat('baksteen').block(x - 0.52, UP[1] + 0.1, 0, x + 0.52, UP[1] + 0.3, WALL + 0.03, C.lint);
  }
  for (const c of gx) {
    const x = s(c);
    k.pane(x, GR[0], GR[1], 0.8, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
    k.mat('natuursteen').block(x - 0.5, GR[0] - 0.08, 0, x + 0.5, GR[0], WALL + 0.07, C.ochre);
    k.block(x - 0.46, GR[0], 0, x - 0.4, GR[1] + 0.1, WALL + 0.05, C.ochre);
    k.block(x + 0.4, GR[0], 0, x + 0.46, GR[1] + 0.1, WALL + 0.05, C.ochre);
    k.block(x - 0.46, GR[1], 0, x + 0.46, GR[1] + 0.1, WALL + 0.05, C.ochre);
    k.mat('baksteen').block(x - 0.52, GR[1] + 0.1, 0, x + 0.52, GR[1] + 0.3, WALL + 0.03, C.lint);
  }
  // ingang: pilasters, entablement met segmentboogfronton, waaierlicht, tweedelige deur
  k.mat('natuursteen');
  k.block(s(6.7), 0, 0, s(6.95), 3.4, WALL + 0.14, C.ochre);
  k.block(s(7.95), 0, 0, s(8.2), 3.4, WALL + 0.14, C.ochre);
  k.block(s(6.7), 3.2, 0, s(8.2), 3.55, WALL + 0.16, C.ochre);
  k.arch(s(7.45), 3.55, 1.5, 0.35, 0.1, WALL, WALL + 0.16, C.ochre, { n: 8 });
  k.pane(s(7.45), 0.3, 3.2, 1.0, { z: WALL - 0.08, colour: C.door, glass: '20282c', panel: 2.2, panelColour: C.door, transom: 2.5, top: { cols: 5 }, frame: 0.06 });
  k.block(s(6.9), 0, WALL, s(8.0), 0.3, WALL + 0.45, '7d7c78');
  // kroonlijst
  k.mat('pleister');
  k.ledge(L - 0.04, s(MAINW) + 0.02, EAVES, prof([[0.05, 0.08], [0.14, 0.1], [0.28, 0.12], [0.36, 0.1]]), C.ochre, { ends: true });
  k.block(L, EAVES - 0.3, 0, s(MAINW), EAVES, WALL + 0.05, C.ochre);
  roofBack(L, s(MAINW), EAVES + 0.4, 10.8, 4.2, C.slate, { uit: 0.38 });
  const yr = (z) => EAVES + 0.4 + ((10.8 - EAVES - 0.4) * (WALL + 0.38 - z)) / (WALL + 0.38 + 4.2);
  for (const c of [1.9, 4.6, 7.0]) k.mat('glas').add([[s(c) - 0.4, yr(0.1), 0.1], [s(c) + 0.4, yr(0.1), 0.1], [s(c) + 0.4, yr(-0.9), -0.9], [s(c) - 0.4, yr(-0.9), -0.9]], [[0, 1, 2, 3]], '4a3d46');
  // traptoren: halfronde uitbouw (vijf facetten, het middelste is vlak met het ronde venster), kroonlijst, koperen koepel
  const TC = s(11.0), TR = 1.45, TD = 0.9, TH = EAVES - 0.2;
  const tp = (a, y) => [TC + TR * Math.cos(a), y, WALL + TD * Math.sin(a)];
  k.mat('baksteen');
  for (let i = 0; i < 5; i++) {
    const a0 = (Math.PI * (4 - i)) / 5 + 0.0, a1 = (Math.PI * (3 - i)) / 5;
    const b0 = Math.PI - (Math.PI * i) / 5, b1 = Math.PI - (Math.PI * (i + 1)) / 5;
    k.add([tp(b0, 0), tp(b1, 0), tp(b1, TH), tp(b0, TH)], [[0, 1, 2, 3]], C.brick);
  }
  const fy = [1.8, 4.3, 6.6];
  const fz = WALL + TD * Math.sin(Math.PI / 2 - Math.PI / 10) * 0 + TD * Math.sin(Math.PI / 2 - Math.PI / 10);
  for (const cy of fy) {
    k.mat('natuursteen').slab(circle(TC, cy, 0.4), fz, fz + 0.03, C.ochre, { sides: false });
    k.mat('schrijnwerk').slab(circle(TC, cy, 0.3), fz + 0.03, fz + 0.04, C.glass, { sides: false });
    k.block(TC - 0.3, cy - 0.015, fz + 0.03, TC + 0.3, cy + 0.015, fz + 0.06, C.white);
    k.block(TC - 0.015, cy - 0.3, fz + 0.03, TC + 0.015, cy + 0.3, fz + 0.06, C.white);
  }
  k.mat('pleister');
  for (let i = 0; i < 5; i++) {
    const b0 = Math.PI - (Math.PI * i) / 5, b1 = Math.PI - (Math.PI * (i + 1)) / 5, o = 0.1;
    k.add([[TC + (TR + o) * Math.cos(b0), TH, WALL + (TD + o) * Math.sin(b0)], [TC + (TR + o) * Math.cos(b1), TH, WALL + (TD + o) * Math.sin(b1)], [TC + (TR + o) * Math.cos(b1), TH + 0.3, WALL + (TD + o) * Math.sin(b1)], [TC + (TR + o) * Math.cos(b0), TH + 0.3, WALL + (TD + o) * Math.sin(b0)]], [[0, 1, 2, 3]], C.ochre);
  }
  k.mat('ijzer');
  k.turned(TC, TH + 0.3, WALL + 0.05, [[0, 1.45], [0.35, 1.3], [0.75, 0.9], [1.05, 0.4], [1.25, 0.0]], C.cu, { n: 14 });
}

// ── Schoolstraat 11 (BAG 0014100010931880): eenvoudig pand van vijf traveeën in roodbruine baksteen; links een omlijste
//    ingang (okerkleurig, gesneden kapiteeltjes), drie vensters en een tweede deur, vier zesruitsvensters op de
//    verdieping, kroonlijst met gesneden consoles. Gezien: Commons 'Groningen Schoolstraat 9-11' (2010) en RCE 1966
//    (schuin); de breedte volgt de BAG, de assen zijn gelijk verdeeld. ──
const g11 = gevel('0014100010931880', [304.3, 54.3], [305.6, 59.6]);
{
  k.node('s11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '683626', ochre: '8a7a48', white: 'e4e2d6', glass: '2a3034', door: '1c2226', slate: '2e2e33', lint: '55281f' };
  const EAVES = 6.9, UP = [3.9, 6.15], GR = [0.9, 3.0];
  const cx = [0.68, 1.76, 2.84, 3.92, 5.0];
  const holes = [];
  for (const c of cx.slice(1)) holes.push(rect(s(c - 0.36), UP[0], s(c + 0.36), UP[1]));
  for (const c of cx.slice(1, 4)) holes.push(rect(s(c - 0.36), GR[0], s(c + 0.36), GR[1]));
  holes.push(rect(s(0.3), 0.35, s(1.05), 3.0), rect(s(4.62), 0.3, s(5.3), 3.0));
  holes.push(rect(s(0.32), UP[0], s(1.04), UP[1]));
  k.mat('baksteen').slab(rect(L, 0, R, EAVES), 0, WALL, C.brick, { holes });
  for (const c of cx) {
    const x = s(c);
    k.pane(x, UP[0], UP[1], 0.72, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
    k.mat('natuursteen').block(x - 0.46, UP[0] - 0.08, 0, x + 0.46, UP[0], WALL + 0.07, '4b4d52');
    k.mat('baksteen').block(x - 0.48, UP[1], 0, x + 0.48, UP[1] + 0.2, WALL + 0.03, C.lint);
  }
  for (const c of cx.slice(1, 4)) {
    const x = s(c);
    k.pane(x, GR[0], GR[1], 0.72, { colour: C.white, glass: C.glass, cols: 2, rows: 3, frame: 0.06 });
    k.mat('natuursteen').block(x - 0.46, GR[0] - 0.08, 0, x + 0.46, GR[0], WALL + 0.07, '4b4d52');
    k.mat('baksteen').block(x - 0.48, GR[1], 0, x + 0.48, GR[1] + 0.2, WALL + 0.03, C.lint);
  }
  // omlijste ingang links (okerkleurig): pilasters met voetstuk, hoofdgestel met kroonlijstje
  k.mat('natuursteen');
  k.block(s(0.0), 0, 0, s(0.3), 3.35, WALL + 0.13, C.ochre);
  k.block(s(1.05), 0, 0, s(1.35), 3.35, WALL + 0.13, C.ochre);
  k.block(s(-0.02), 3.0, 0, s(1.37), 3.35, WALL + 0.15, C.ochre);
  k.ledge(s(-0.06), s(1.41), 3.35, prof([[0.06, 0.06], [0.16, 0.08]]), C.ochre, { ends: true });
  k.pane(s(0.68), 0.35, 3.0, 0.75, { z: WALL - 0.08, colour: C.door, glass: '20282c', panel: 2.1, panelColour: C.door, transom: 2.5, top: { cols: 2 }, frame: 0.05 });
  k.block(s(-0.05), 0, WALL, s(1.4), 0.35, WALL + 0.4, '7d7c78');
  // tweede deur rechts
  k.pane(s(4.96), 0.3, 3.0, 0.68, { z: WALL - 0.08, colour: C.door, glass: '20282c', panel: 3.0, panelColour: C.door, frame: 0.05 });
  k.block(s(4.55), 0, 0, s(4.62), 3.1, WALL + 0.06, C.ochre);
  k.block(s(5.3), 0, 0, s(5.37), 3.1, WALL + 0.06, C.ochre);
  // kroonlijst met twee gesneden consoles
  k.mat('pleister');
  k.ledge(L - 0.04, R + 0.04, EAVES, prof([[0.05, 0.08], [0.14, 0.1], [0.28, 0.12]]), C.ochre, { ends: true });
  k.block(L, EAVES - 0.28, 0, R, EAVES, WALL + 0.05, C.ochre);
  for (const c of [0.12, 1.5]) k.block(s(c), EAVES - 0.7, WALL, s(c) + 0.14, EAVES, WALL + 0.24, C.ochre);
  roofBack(L, R, EAVES + 0.35, 9.4, 5.0, C.slate, { uit: 0.3 });
}

// ── Schoolstraat 9 (BAG 0014100010953391): gele (oker) pleistergevel, twee bouwlagen + zolder met dakkapel; links twee
//    hoge rondboogvensters boven drie rondboogvensters, rechts een smal huis met groene luiken en een witte deur.
//    Gezien alleen schuin en klein (Commons 2010, RCE 1966): vrijwel alles geschat. ──
const g9 = gevel('0014100010953391', [305.6, 59.6], [307.5, 67.2]);
{
  k.node('s9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'b09860', trim: 'e0d8c0', glass: '2a3034', shut: '2f4a3a', door: 'e8e4d8', slate: '2e2e33' };
  const EAVES = 8.0;
  const holes = [archHole(s(0.45), 4.6, s(1.45), 6.7, 0.35), archHole(s(2.3), 4.6, s(3.3), 6.7, 0.35), rect(s(4.7), 4.5, s(5.4), 6.6), rect(s(6.2), 4.4, s(7.0), 6.2),
    archHole(s(0.4), 0.8, s(1.2), 2.9, 0.3), archHole(s(1.7), 0.8, s(2.5), 2.9, 0.3), archHole(s(3.0), 0.8, s(3.8), 2.9, 0.3), rect(s(4.5), 0.2, s(5.6), 3.1), rect(s(6.2), 0.9, s(7.0), 2.9)];
  k.mat('pleister').slab(rect(L, 0, R, EAVES), 0, WALL, C.wall, { holes });
  for (const [a, b] of [[0.45, 1.45], [2.3, 3.3]]) k.pane(s((a + b) / 2), 4.6, 6.7 - 0.35, b - a, { colour: C.trim, glass: C.glass, cols: 2, rows: 2, transom: 5.9, frame: 0.06, arched: 0.35 });
  for (const [a, b] of [[0.4, 1.2], [1.7, 2.5], [3.0, 3.8]]) k.pane(s((a + b) / 2), 0.8, 2.9 - 0.3, b - a, { colour: C.trim, glass: C.glass, cols: 2, rows: 2, frame: 0.06, arched: 0.3 });
  k.pane(s(5.05), 4.5, 6.6, 0.7, { colour: C.trim, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  k.pane(s(6.6), 4.4, 6.2, 0.8, { colour: C.trim, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  k.pane(s(6.6), 0.9, 2.9, 0.8, { colour: C.trim, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
  k.pane(s(5.05), 0.2, 3.1, 1.1, { z: WALL - 0.08, colour: C.door, glass: '20282c', panel: 3.1, panelColour: C.door, frame: 0.06 });
  k.mat('schrijnwerk');
  for (const c of [4.45, 5.65]) k.block(s(c) - 0.17, 4.5, WALL, s(c) + 0.17, 6.6, WALL + 0.04, C.shut);
  k.mat('pleister');
  k.ledge(L - 0.04, R + 0.04, EAVES, prof([[0.05, 0.1], [0.15, 0.12], [0.3, 0.12]]), C.trim, { ends: true });
  roofBack(L, R, EAVES + 0.34, 10.6, 5.0, C.slate, { uit: 0.3 });
  // dakkapel
  k.mat('pleister').block(s(2.0), 8.5, 0.0, s(3.6), 10.0, WALL + 0.3, C.trim);
  k.pane(s(2.8), 8.7, 9.7, 0.9, { z: WALL + 0.28, colour: 'f0ecdc', glass: C.glass, cols: 2, frame: 0.05 });
}

save('schoolstraat-1', k, [
  { knoop: 'sj13-west', bag: '0014100010941678', gevel: gW },
  { knoop: 'sj13-noord', bag: '0014100010941678', gevel: gN },
  { knoop: 's31-voor', bag: '0014100010948881', gevel: g31 },
  { knoop: 's13-voor', bag: '0014100010954918', gevel: g13 },
  { knoop: 's11-voor', bag: '0014100010931880', gevel: g11 },
  { knoop: 's9-voor', bag: '0014100010953391', gevel: g9 },
], { bron: 'docs/panden/schoolstraat-1.md', append: true });
