// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Academiegebouw Rijksuniversiteit Groningen (Broerstraat 5; 1906–1909, architect J.A.W. Vrijman, rijksmonument 485446),
// neorenaissance. Bakken: node scripts/bake/academiegebouw.mjs → public/models/academiegebouw.glb + placements.json.
// Bronnen en maten: docs/panden/academiegebouw.md.
//
// Eén knoop `academiegebouw` op de voorgevellijn van BAG 0014100010960215 (Broerstraat/Academieplein, 73,6 m):
// x = rechts gezien vanaf het plein (oost), 0 = midden van de lijn; y omhoog vanaf het plein; z naar het plein
// (0 = rechte lijn tussen de westelijke en oostelijke voorhoek; risaliet 2,15 m ervoor, vleugels ~2 m erachter).
// Het model is het hele pand: ook de achterbouw (westvleugel langs het binnenterrein, galerij noord) en het oude pand
// 0014100010927596 (1625) dat in de landmark-footprint 'academiegebouw' (OSM 4755) valt maar geen BAG-schil heeft.
// De oude hand-gebouwde landmark wijkt (b.pand3d op 4755); de BAG-schil gaat helemaal plat (`schil: { hoogte: 0 }`).
import fs from 'node:fs';
import path from 'node:path';
import { ShapeUtils, Vector2 } from 'three';
import { createKit, steppedProfile, rectProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { bagPand, save } from './pandData.mjs';
import { edgePlacement, partMatrix, applyMatrix } from '../../src/lib/panden.js';

export const BAG_ID = '0014100010960215';
export const LANDMARK_ID = '4755'; // OSM-landmark 'academiegebouw' (public/city.json)
const k = createKit();
const playfair = await loadBakeFont('playfair');

// kleuren: Commons 91970729 (2019, zon), 17987351 (2009, zon), 63559166 (2016); rood-oranje baksteen met lichte zandsteen
const C = {
  brick: '86412f', brickDark: '733628', brickRear: '7a3f30', // donker roodbruin (Commons 91970729, 2019)
  sand: 'd3c1a2', sandShade: 'bba985', sandDark: '9c8a6c', sandLight: 'e0d2b6',
  plinth: 'a29b8e', plinthDark: '858075', joint: '6e6a62',
  frame: 'e6e1d4', glass: '283035', door: '4b3020', doorDark: '35231a',
  slate: '40454c', slateDark: '343940', flat: '5a5c5e', lead: '3a3d42',
  copper: '6b9a86', copperDark: '4e7868', copperLight: '86b09d',
  iron: '1e1f22', gold: 'c9a34c', clock: '27376a', statue: 'b9ab90', loggia: '6e5e4c',
};

// ───────── plaatsing: voorgevellijn van de BAG-footprint, west (-258,8; 31,8) → oost (-192,2; 0,5) ─────────
const fp = bagPand(BAG_ID).footprint;
const near = (p) => fp.reduce((b, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? q : b));
const pl = edgePlacement(near([-258.8, 31.8]), near([-192.2, 0.5]), fp);
const W = pl.breedte; // 73,59
const XW = -W / 2, XE = W / 2;
/** wereld (x, z) → model (x, z) */
const toModel = ([x, z]) => { const dx = x - pl.anker[0], dz = z - pl.anker[1]; return [dx * pl.rechts[0] + dz * pl.rechts[1], dx * pl.normaal[0] + dz * pl.normaal[1]]; };

// ───────── maten (m) ─────────
// Hoogtes uit AHN4 (DSM − maaiveld Broerstraat NAP +6,8): vleugelnok 21–22, risalietkap 28, paviljoennok 22–23,
// torengalerij ~39, toren 58–59 (spits/windvaan dunner dan de 0,5 m-cel), achterbouw 17 / 13–15, galerij ~3.
// Indeling en verhoudingen uit Commons 24045254 (1998, verticalen recht), 63559166 (2016, risaliet frontaal),
// 17987351 (2009) en 23553182 (1981, oostkant).
const Y = {
  foot: -0.8, plinth: 1.5, // hardstenen plint; vloer bordes/loggia op 1,5 (9 treden)
  g: [2.3, 6.3], gHood: 7.05, // begane grond: kruisvenster + boogveld erboven
  string: [7.25, 7.65], // waterlijst/cordonband tussen de lagen
  u: [8.4, 12.9], uPed: [13.05, 13.95], // verdieping: kruisvenster met driehoekig fronton
  frieze: 14.1, cor: [14.6, 15.2], // fries en kroonlijst
  bal: [15.2, 16.2], // balustrade vleugels
  ridge: 21.5, ridgeZ: -8.0, back: -11.5, backY: 17.5, // vleugelkap: nok 21,5 op 8 m achter de lijn
};
const Z_WING_W = -2.14, Z_WING_E = -1.84, Z_RIS = 2.15, Z_PAV_W = 0.0, Z_PAV_E = 0.5;
const RIS = [-10.57, 9.56], RC = (RIS[0] + RIS[1]) / 2; // risaliet 20,1 m, vijf assen
const RIS_AX = [-7.8, -3.9, 0, 3.9, 7.8].map((d) => RC + d);
const PAV_W = [XW, -27.05], PAV_E = [26.94, XE];
const WING_W = [-27.05, -10.57], WING_E = [10.62, 26.94];
const AX_E = [12.66, 16.73, 20.8, 24.87]; // oostvleugel: vier assen (Commons 24045254)
const AX_W = [-12.6, -16.7, -20.8]; // westvleugel: drie assen; de vierde travee naast het paviljoen is blind
const TOWER = { x: -31.72, z: -17.72, s: 7.0 }; // footprint: vierkant ~7 × 7 m met afgeschuinde hoeken
const WALL = 0.45;

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const archHole = (x, y0, w, spring, n = 10) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, spring], ...k.roundTop(x, spring, w, { n }).slice(1, -1).reverse(), [x - w / 2, spring]];

// ───────── algemene hulpjes ─────────
function newell(pts) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return [x, y, z];
}
/** Vlak met punten; omgedraaid als de normaal niet naar `hint` wijst. */
function quad(pts, colour, hint) {
  const n = newell(pts);
  k.add(n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0 ? [...pts].reverse() : pts, [pts.map((_, i) => i)], colour);
}
/** Regelmatig prisma (n zijden, apothema a) rond (cx, cz); fase 0 = vlak naar +x. */
function prism(n, a, y0, y1, colour, { top = true, bottom = false, cx = 0, cz = 0, phase = 0 } = {}) {
  const R = a / Math.cos(Math.PI / n), P = (i, y) => { const t = phase + Math.PI / n + (2 * Math.PI * i) / n; return [cx + R * Math.cos(t), y, cz + R * Math.sin(t)]; };
  for (let i = 0; i < n; i++) { const t = phase + (2 * Math.PI * (i + 1)) / n; quad([P(i, y0), P(i + 1, y0), P(i + 1, y1), P(i, y1)], colour, [Math.cos(t), 0, Math.sin(t)]); }
  if (top) quad(Array.from({ length: n }, (_, i) => P(i, y1)), colour, [0, 1, 0]);
  if (bottom) quad(Array.from({ length: n }, (_, i) => P(i, y0)), colour, [0, -1, 0]);
}
/** Piramide/spits op (x, y, z). */
function spire(x, y, z, r, h, colour, { n = 4, phase = Math.PI / 4 } = {}) {
  const P = (i) => { const t = phase + (2 * Math.PI * i) / n; return [x + r * Math.cos(t), y, z + r * Math.sin(t)]; };
  for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); quad([a, b, [x, y + h, z]], colour, [(a[0] + b[0]) / 2 - x, 0.3, (a[2] + b[2]) / 2 - z]); }
}
/** Obelisk/pinakel van zandsteen op een sokkel (balustradepalen, geveltrappen). */
function obelisk(x, y, z, s, h, colour = C.sand) {
  k.mat('natuursteen').block(x - s / 2, y, z - s / 2, x + s / 2, y + s * 0.9, z + s / 2, colour);
  k.turned(x, y + s * 0.9, z, [[0, s * 0.42], [0.08, s * 0.5], [0.12, s * 0.3]], C.sandShade, { n: 6 });
  spire(x, y + s * 0.9 + 0.12, z, s * 0.36, h - s * 0.9 - 0.12, colour, { n: 4 });
}
/** Beeld (vereenvoudigd): sokkel, gewaad als kegel, romp, hoofd. */
function statue(x, y, z, h, colour = C.statue) {
  k.mat('natuursteen');
  k.block(x - 0.32, y, z - 0.28, x + 0.32, y + 0.25, z + 0.28, C.sandShade);
  k.turned(x, y + 0.25, z, [[0, 0.3], [h * 0.45, 0.24], [h * 0.62, 0.2], [h * 0.75, 0.17], [h * 0.8, 0.08]], colour, { n: 8 });
  k.turned(x, y + 0.25 + h * 0.8, z, [[0, 0.06], [0.04, 0.11], [0.16, 0.12], [0.24, 0.06]], colour, { n: 8 });
  k.rod([x - 0.16, y + 0.25 + h * 0.62, z + 0.05], [x - 0.3, y + 0.25 + h * 0.4, z + 0.18], 0.06, colour, { n: 5 });
}
/** Balustrade (zandsteen) van xa tot xb op y0, lijn z. */
function balustrade(xa, xb, y0, z, { h = 1.0, step = 0.3, posts = [] } = {}) {
  k.mat('natuursteen');
  k.block(xa, y0, z - 0.2, xb, y0 + 0.16, z + 0.2, C.sandShade);
  const n = Math.max(1, Math.round((xb - xa) / step));
  for (let i = 0; i < n; i++) {
    const x = xa + ((xb - xa) * (i + 0.5)) / n;
    if (posts.some((p) => Math.abs(p - x) < 0.32)) continue;
    k.turned(x, y0 + 0.16, z, [[0, 0.07], [0.3, 0.11], [0.66, 0.06]], C.sand, { n: 5 });
  }
  k.block(xa, y0 + h - 0.18, z - 0.22, xb, y0 + h, z + 0.22, C.sandShade);
  for (const p of posts) k.block(p - 0.24, y0, z - 0.24, p + 0.24, y0 + h + 0.06, z + 0.24, C.sand);
}
/** Muuranker/smeedijzeren sier (zwarte lelies tussen de vensters). */
function anchor(x, y, z = 0) {
  k.mat('ijzer');
  k.block(x - 0.035, y - 0.45, z, x + 0.035, y + 0.45, z + 0.05, C.iron);
  k.at({ x, y, z: z + 0.03, roll: Math.PI / 4 }, () => k.block(-0.22, -0.035, 0, 0.22, 0.035, 0.04, C.iron));
  k.at({ x, y, z: z + 0.03, roll: -Math.PI / 4 }, () => k.block(-0.22, -0.035, 0, 0.22, 0.035, 0.04, C.iron));
}

// ───────── vensters ─────────
/** Kruisvenster begane grond met boogveld (zandsteen) erboven en omlijsting. */
function groundWindow(x, w = 2.0) {
  const [y0, y1] = Y.g;
  k.pane(x, y0, y1, w, { cols: 2, rows: 2, transom: y1 - 1.25, top: { cols: 2, rows: 1 }, colour: C.frame, frame: 0.1, z: -0.16, depth: 0.09, glass: C.glass });
  k.mat('natuursteen');
  k.block(x - w / 2 - 0.15, y0 - 0.16, -0.12, x + w / 2 + 0.15, y0, 0.14, C.sandShade); // lekdorpel
  for (const s of [-1, 1]) k.block(x + s * (w / 2 + 0.09) - 0.09, y0, 0, x + s * (w / 2 + 0.09) + 0.09, y1, 0.08, C.sand); // neggekant
  k.block(x - w / 2 - 0.18, y1, 0, x + w / 2 + 0.18, y1 + 0.18, 0.1, C.sand); // latei
  // boogveld (timpaan) met rondboog-omlijsting
  k.slab([[x - w / 2, y1 + 0.18], [x + w / 2, y1 + 0.18], ...k.roundTop(x, y1 + 0.18, w, { rise: Y.gHood - y1 - 0.25, n: 10 }).slice(1, -1).reverse()], -0.06, 0.02, C.sandLight, { sides: false });
  k.at({ y: y1 + 0.18 }, () => k.arch(x, 0, w + 0.1, Y.gHood - y1 - 0.2, 0.2, 0, 0.14, C.sand, { n: 10 }));
  k.block(x - 0.14, Y.gHood - 0.12, 0, x + 0.14, Y.gHood + 0.18, 0.18, C.sandShade); // sluitsteen
}
/** Kruisvenster verdieping met driehoekig fronton. */
function upperWindow(x, w = 2.0, { y = Y.u, ped = true, z0 = 0 } = {}) {
  const [y0, y1] = y;
  k.at({ z: z0 }, () => {
    k.pane(x, y0, y1, w, { cols: 2, rows: 2, transom: y1 - 1.3, top: { cols: 2, rows: 1 }, colour: C.frame, frame: 0.1, z: -0.16, depth: 0.09, glass: C.glass });
    k.mat('natuursteen');
    k.block(x - w / 2 - 0.15, y0 - 0.16, -0.12, x + w / 2 + 0.15, y0, 0.14, C.sandShade);
    for (const s of [-1, 1]) k.block(x + s * (w / 2 + 0.09) - 0.09, y0, 0, x + s * (w / 2 + 0.09) + 0.09, y1, 0.08, C.sand);
    k.block(x - w / 2 - 0.2, y1, 0, x + w / 2 + 0.2, y1 + 0.16, 0.12, C.sand);
    if (ped) {
      const yp = y1 + 0.16, hp = 0.8, hw = w / 2 + 0.32;
      k.slab([[x - hw, yp], [x + hw, yp], [x, yp + hp]], 0, 0.06, C.sandLight);
      k.ledgeAlong(x - hw - 0.05, yp, x, yp + hp + 0.05, rectProfile(0.16, 0.12), C.sand);
      k.ledgeAlong(x, yp + hp + 0.05, x + hw + 0.05, yp, rectProfile(0.16, 0.12), C.sand);
      k.block(x - hw - 0.05, yp - 0.02, 0, x + hw + 0.05, yp + 0.1, 0.16, C.sand);
    }
  });
}
/** Zandstenen speklagen in een muurvlak, onderbroken door gaten (holes = rechthoeken [x0, y0, x1, y1]). */
function bands(x0, x1, ys, holes, { z = 0, th = 0.16, colour = C.sand, mat = 'natuursteen' } = {}) {
  k.mat(mat);
  for (const y of ys) {
    const cuts = holes.filter((h) => h[1] < y + th && h[3] > y).map((h) => [h[0] - 0.2, h[2] + 0.2]).sort((a, b) => a[0] - b[0]);
    let a = x0;
    for (const [c0, c1] of cuts) { if (c0 > a + 0.05) k.block(a, y, z - 0.01, Math.min(c0, x1), y + th, z + 0.015, colour, { skip: ['back', 'bottom'] }); a = Math.max(a, c1); }
    if (x1 > a + 0.05) k.block(a, y, z - 0.01, x1, y + th, z + 0.015, colour, { skip: ['back', 'bottom'] });
  }
}
/** Plint (hardsteen) met kelderraampjes. */
function plinth(x0, x1, cellars = [], { top = Y.plinth, z = 0.12 } = {}) {
  k.mat('natuursteen');
  k.block(x0, Y.foot, -WALL, x1, top, z, C.plinth, { skip: ['back'] });
  k.ledge(x0, x1, top - 0.02, steppedProfile([[z + 0.06, 0.1], [z + 0.02, 0.12]]), C.plinthDark, { ends: false });
  for (const x of cellars) {
    k.block(x - 0.55, 0.35, z, x + 0.55, 1.05, z + 0.01, C.glass, { skip: ['back'] });
    k.mat('ijzer');
    for (let i = -2; i <= 2; i++) k.block(x + i * 0.2 - 0.015, 0.35, z + 0.01, x + i * 0.2 + 0.015, 1.05, z + 0.04, C.iron, { skip: ['back'] });
    k.mat('natuursteen');
  }
}
/** Kroonlijst met fries langs x0..x1 (muurvlak z = 0). */
function cornice(x0, x1, y = Y.cor[0], { ext = 0.1 } = {}) {
  k.mat('natuursteen');
  k.block(x0, Y.frieze, -0.05, x1, y, 0.1, C.sand);
  k.ledge(x0 - ext, x1 + ext, y, steppedProfile([[0.16, 0.12], [0.28, 0.14], [0.4, 0.12], [0.48, 0.2]]), C.sand, { ends: true });
  for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.9) k.block(x, Y.frieze + 0.08, 0.1, x + 0.24, y - 0.02, 0.2, C.sandShade, { skip: ['back', 'top'] }); // consoles in het fries
}

// ───────── voorgevel per deel (lokaal: muurvlak z = 0) ─────────
/** Vleugel: muur met gaten, vensters, speklagen, plint, kroonlijst, balustrade. */
function wing(x0, x1, axes, { blank = [] } = {}) {
  const w = 2.0;
  const holes = [];
  for (const x of axes) {
    holes.push([x - w / 2, Y.g[0], x + w / 2, Y.g[1] + 0.18], [x - w / 2, Y.u[0], x + w / 2, Y.u[1]]);
  }
  const outline = rect(x0, Y.plinth - 0.05, x1, Y.cor[0]);
  const H = holes.map(([a, b, c, d]) => rect(a, b, c, d));
  k.mat('baksteen').slab(outline, -WALL, 0, C.brick, { holes: H });
  for (const x of axes) { groundWindow(x, w); upperWindow(x, w); }
  bands(x0, x1, [2.05, 3.35, 4.65, 5.95, 8.15, 9.6, 11.05, 12.5, 13.75], holes.map((h) => [h[0], h[1], h[2], h[3] + 0.3]));
  k.mat('natuursteen').ledge(x0, x1, Y.string[0], steppedProfile([[0.1, 0.12], [0.18, 0.16], [0.12, 0.12]]), C.sand, { ends: false });
  plinth(x0, x1, axes);
  cornice(x0, x1);
  // ijzeren lelies tussen de vensters op beide lagen
  const all = [...axes, ...blank].sort((a, b) => a - b);
  for (let i = 0; i + 1 < all.length; i++) { const xm = (all[i] + all[i + 1]) / 2; anchor(xm, 5.5, 0.02); anchor(xm, 11.6, 0.02); }
  for (const x of blank) { anchor(x, 4.6, 0.02); anchor(x, 10.7, 0.02); }
  // balustrade met palen + obelisken op de assen-grenzen
  const posts = [x0 + 0.3, ...all.slice(0, -1).map((a, i) => (a + all[i + 1]) / 2), x1 - 0.3];
  balustrade(x0, x1, Y.bal[0], 0.0, { posts });
  for (const p of posts) obelisk(p, Y.bal[1] + 0.06, 0, 0.38, 1.5);
}

/** Dakkapel met koperen uivormige kap (vleugeldaken). */
function dormer(x, yb, z) {
  k.mat('dak');
  const w = 1.25, h = 1.5, d = 1.2;
  k.mat('baksteen').block(x - w / 2, yb, z - d, x + w / 2, yb + h, z, C.sandLight, { skip: ['bottom'] });
  k.pane(x, yb + 0.12, yb + h - 0.15, 0.85, { cols: 2, rows: 2, colour: C.frame, frame: 0.08, z: z + 0.01, depth: 0.05, glass: C.glass });
  k.mat('schrijnwerk').turned(x, yb + h, z - d / 2, [[0, 0.78], [0.12, 0.8], [0.45, 0.68], [0.8, 0.42], [1.05, 0.16], [1.25, 0.05]], C.copper, { n: 8 });
  k.mat('ijzer').rod([x, yb + h + 1.2, z - d / 2], [x, yb + h + 1.9, z - d / 2], 0.03, C.iron, { n: 4 });
}

/** Zadeldak langs x (vleugels): profiel voor (eave), nok, achter; kopse kanten als bakstenen topgevels. */
function wingRoof(x0, x1, zEave, yEave, { dormers = [] } = {}) {
  const P = [[zEave, yEave], [Y.ridgeZ, Y.ridge], [Y.back, Y.backY]];
  k.mat('dak');
  quad([[x0, P[0][1], P[0][0]], [x1, P[0][1], P[0][0]], [x1, P[1][1], P[1][0]], [x0, P[1][1], P[1][0]]], C.slate, [0, 1, 1]);
  quad([[x0, P[1][1], P[1][0]], [x1, P[1][1], P[1][0]], [x1, P[2][1], P[2][0]], [x0, P[2][1], P[2][0]]], C.slate, [0, 1, -1]);
  k.mat('ijzer').block(x0, Y.ridge - 0.06, Y.ridgeZ - 0.12, x1, Y.ridge + 0.1, Y.ridgeZ + 0.12, C.lead); // nokvorst lood
  k.mat('baksteen');
  for (const [x, s] of [[x0, -1], [x1, 1]]) quad([[x, yEave - 0.2, zEave], [x, Y.ridge, Y.ridgeZ], [x, Y.backY, Y.back], [x, yEave - 0.2, Y.back]], C.brickRear, [s, 0, 0]);
  const t = (y) => zEave + ((y - yEave) / (Y.ridge - yEave)) * (Y.ridgeZ - zEave); // z op hoogte y van het voorschild
  for (const x of dormers) dormer(x, yEave + 0.5, t(yEave + 0.5) + 0.05);
}

/** Achtergevel/zijgevel als eenvoudige bakstenen wand met vensters (lokaal muurvlak z = 0). */
function plainWall(x0, x1, y0, y1, rows, { step = 3.6, w = 1.5, h = 2.4, colour = C.brickRear, bandYs = [] } = {}) {
  const n = Math.max(0, Math.floor((x1 - x0 - 0.6) / step));
  const xs = Array.from({ length: n }, (_, i) => x0 + (x1 - x0) / 2 + (i - (n - 1) / 2) * step);
  const holes = [];
  for (const y of rows) for (const x of xs) holes.push(rect(x - w / 2, y, x + w / 2, y + h));
  k.mat('baksteen').slab(rect(x0, y0, x1, y1), -WALL, 0, colour, { holes });
  for (const y of rows) for (const x of xs) {
    k.pane(x, y, y + h, w, { cols: 2, rows: 3, colour: C.frame, frame: 0.08, z: -0.14, depth: 0.07, glass: C.glass });
    k.mat('natuursteen').block(x - w / 2 - 0.1, y - 0.12, -0.1, x + w / 2 + 0.1, y, 0.1, C.sandShade);
  }
  if (bandYs.length) bands(x0, x1, bandYs, holes.map((r) => [r[0][0], r[0][1], r[1][0], r[2][1]]));
}

/** Topgevel met gekrulde schouders (neorenaissance): omtrek van links-onder tegen de klok in. */
function scrollGable(xc, half, y0, top, { steps = 2, capRise = 1.0 } = {}) {
  const right = [[xc + half, y0]];
  const levels = steps === 3 ? [1, 0.72, 0.46, 0.26] : [1, 0.62, 0.3];
  const dy = (top - capRise - y0) / steps;
  for (let i = 0; i < steps; i++) {
    const ha = half * levels[i], hb = half * levels[i + 1], ya = y0 + i * dy + dy * 0.45, yb = y0 + (i + 1) * dy;
    right.push([xc + ha, ya]);
    for (let j = 1; j <= 5; j++) { const t = (j / 5) * (Math.PI / 2); right.push([xc + hb + (ha - hb) * Math.cos(t), ya + (yb - ya) * Math.sin(t)]); }
  }
  const hl = half * levels[steps], yc = top - capRise;
  for (let j = 0; j <= 8; j++) { const t = (j / 8) * Math.PI; right.push([xc + hl * Math.cos(t), yc + capRise * Math.sin(t)]); }
  const left = right.slice(0, -9).map(([x, y]) => [2 * xc - x, y]).reverse();
  return { outline: [...right, ...left], shoulders: right.filter((_, i) => i > 0 && (i - 1) % 6 === 0).slice(0, steps), levels };
}
/** Rijke topgevel: muur (baksteen met speklagen), lijsten langs de rand, obelisken op de schouders, bekroning. */
function gable(xc, half, y0, top, { windows = [], niches = [], crest = 'obelisk', steps = 2, cartouche = null, z = 0 } = {}) {
  const g = scrollGable(xc, half, y0, top, { steps });
  const holes = windows.map(([x, a, b, w]) => rect(x - w / 2, a, x + w / 2, b));
  k.at({ z }, () => {
    k.mat('baksteen').slab(g.outline, -WALL, 0, C.brick, { holes });
    const wh = windows.map(([x, a, b, w]) => [x - w / 2, a, x + w / 2, b]);
    for (let y = y0 + 0.9; y < top - 1.4; y += 1.3) { // band alleen binnen de omtrek op die hoogte
      const xs = [];
      for (let i = 0; i < g.outline.length; i++) {
        const a = g.outline[i], b = g.outline[(i + 1) % g.outline.length];
        for (const yy of [y + 0.02, y + 0.14]) if ((a[1] - yy) * (b[1] - yy) < 0) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      const l = xs.filter((x) => x < xc), r = xs.filter((x) => x > xc);
      if (l.length && r.length) bands(Math.max(...l) + 0.06, Math.min(...r) - 0.06, [y], wh);
    }
    // zandstenen rand: band langs de omtrek (dun extrudé)
    k.mat('natuursteen');
    const o = g.outline;
    for (let i = 0; i < o.length - 1; i++) {
      const a = o[i], b = o[i + 1];
      if (Math.abs(a[1] - y0) < 1e-3 && Math.abs(b[1] - y0) < 1e-3) continue;
      k.ledgeAlong(a[0], a[1], b[0], b[1], [[0, -0.22], [0.14, -0.22], [0.14, 0.04], [0, 0.04]], C.sand);
    }
    for (const [x, a, b, w] of windows) {
      k.pane(x, a, b, w, { cols: w > 1.8 ? 3 : 2, rows: 3, transom: b - (b - a) * 0.32, colour: C.frame, frame: 0.09, z: -0.16, depth: 0.08, glass: C.glass });
      k.mat('natuursteen');
      for (const s of [-1, 1]) k.block(x + s * (w / 2 + 0.12) - 0.12, a - 0.1, 0, x + s * (w / 2 + 0.12) + 0.12, b + 0.05, 0.12, C.sand); // pilastertjes
      k.block(x - w / 2 - 0.3, a - 0.2, -0.1, x + w / 2 + 0.3, a, 0.16, C.sandShade);
      k.block(x - w / 2 - 0.3, b, 0, x + w / 2 + 0.3, b + 0.22, 0.16, C.sand);
      k.slab([[x - w / 2 - 0.25, b + 0.22], [x + w / 2 + 0.25, b + 0.22], [x, b + 0.75]], 0, 0.1, C.sandLight);
    }
    for (const [x, a] of niches) { // nis met beeld
      k.mat('natuursteen').slab(archHole(x, a - 0.15, 1.1, a + 1.6, 8), 0.0, 0.08, C.sandShade, { holes: [archHole(x, a, 0.8, a + 1.55, 8).reverse()] });
      k.block(x - 0.4, a, -0.15, x + 0.4, a + 1.55, 0.0, C.sandDark);
      statue(x, a, 0.05, 1.75);
    }
    if (cartouche) { // wapen/reliëf: ovaal schild met krullen (vereenvoudigd)
      const [x, y, s] = cartouche;
      k.mat('natuursteen').slab(Array.from({ length: 14 }, (_, i) => [x + 0.75 * s * Math.cos((i * Math.PI) / 7), y + s * Math.sin((i * Math.PI) / 7)]), 0, 0.16, C.sandLight);
      k.slab(Array.from({ length: 12 }, (_, i) => [x + 0.45 * s * Math.cos((i * Math.PI) / 6), y + 0.62 * s * Math.sin((i * Math.PI) / 6)]), 0.16, 0.24, C.sandShade);
      for (const sx of [-1, 1]) { k.rod([x + sx * 0.85 * s, y - 0.3 * s, 0.1], [x + sx * 1.15 * s, y + 0.4 * s, 0.1], 0.12 * s, C.sand, { n: 6 }); }
    }
    // schouders: voluten en obelisken
    for (const [x, y] of g.shoulders) for (const s of [1, -1]) {
      const xx = s > 0 ? x : 2 * xc - x;
      k.mat('natuursteen').rod([xx, y - 0.1, -0.1], [xx, y - 0.1, 0.3], 0.28, C.sand, { n: 8 });
      obelisk(xx, y + 0.04, 0.05, 0.34, 1.4);
    }
    // bekroning
    if (crest === 'statue') { k.mat('natuursteen').block(xc - 0.5, top - 0.05, -0.3, xc + 0.5, top + 0.4, 0.3, C.sandShade); statue(xc, top + 0.4, 0, 1.9); }
    else obelisk(xc, top - 0.05, 0, 0.5, 2.0);
  });
  return g;
}

// ═════════════════════════ de knoop ═════════════════════════
k.node('academiegebouw');

// ── westvleugel en oostvleugel (voorgevel teruggelegen) ──
k.at({ z: Z_WING_W }, () => wing(WING_W[0], WING_W[1], AX_W, { blank: [-24.9] }));
k.at({ z: Z_WING_E }, () => wing(WING_E[0], WING_E[1], AX_E));
wingRoof(WING_W[0], WING_W[1], Z_WING_W - 0.45, Y.cor[1] - 0.1, { dormers: AX_W });
wingRoof(WING_E[0], WING_E[1], Z_WING_E - 0.45, Y.cor[1] - 0.1, { dormers: AX_E });
// achterwand van de voorbouw boven de lagere achterbouw (oost: 13,5 m)
k.at({ x: 0, z: Y.back, yaw: Math.PI }, () => plainWall(-WING_E[1], -RIS[1], 0, Y.backY - 0.2, [9.6], { step: 4.07 }));

// ── middenrisaliet ──
{
  const [x0, x1] = RIS, zf = Z_RIS;
  const span = 2.8, spring = 4.55, crown = spring + span / 2; // arcade
  const UP = [8.55, 14.05], uw = 2.3;
  k.at({ z: zf }, () => {
    // onderbouw: arcade (loggia) in zandsteen met banden, vijf rondbogen
    const arcHoles = RIS_AX.map((x) => archHole(x, Y.plinth, span, spring).reverse());
    k.mat('natuursteen').slab(rect(x0, Y.plinth - 0.05, x1, 7.0), -0.6, 0, C.sand, { holes: arcHoles });
    bands(x0, x1, Array.from({ length: 6 }, (_, i) => Y.plinth + 0.45 + i * 0.9), RIS_AX.map((x) => [x - span / 2 - 0.05, Y.plinth, x + span / 2 + 0.05, crown + 0.3]), { th: 0.45, colour: C.brick, mat: 'baksteen' }); // gebande pijlers (rood/zandsteen)
    // boogomlijsting met sluitsteen, kapitelen op de pijlers
    k.mat('natuursteen');
    for (const x of RIS_AX) {
      k.at({ y: spring }, () => k.arch(x, 0, span + 0.04, span / 2 + 0.02, 0.32, 0.0, 0.18, C.sandLight, { n: 12 }));
      k.block(x - 0.22, crown + 0.15, 0, x + 0.22, crown + 0.6, 0.26, C.sandShade);
      for (const s of [-1, 1]) k.block(x + s * (span / 2 + 0.25) - 0.32, spring - 0.28, 0, x + s * (span / 2 + 0.25) + 0.32, spring, 0.22, C.sandShade);
    }
    plinth(x0, x1, [], { top: Y.plinth });
    // loggia achter de bogen: vloer, achterwand met drie deuren, plafond
    k.mat('natuursteen').block(x0 + 0.3, Y.plinth - 0.3, -3.0, x1 - 0.3, Y.plinth, -0.6, C.plinth, { skip: ['bottom'] });
    k.block(x0 + 0.3, 6.25, -3.0, x1 - 0.3, 6.45, -0.6, C.loggia, { skip: ['top'] });
    const doorHoles = RIS_AX.slice(1, 4).map((x) => archHole(x, Y.plinth, 1.9, 4.6, 8).reverse());
    k.mat('baksteen').slab(rect(x0 + 0.3, Y.plinth, x1 - 0.3, 6.45), -3.4, -3.0, C.brickDark, { holes: doorHoles });
    // zijwanden van de loggia: door de buitenste bogen keek je anders tegen de achterkant van de risalietflank (weg)
    k.block(x0 + 0.15, Y.plinth, -3.4, x0 + 0.3, 6.45, -0.6, C.brickDark, { skip: ['bottom', 'top'] });
    k.block(x1 - 0.3, Y.plinth, -3.4, x1 - 0.15, 6.45, -0.6, C.brickDark, { skip: ['bottom', 'top'] });
    for (const x of RIS_AX.slice(1, 4)) {
      k.mat('schrijnwerk').block(x - 0.95, Y.plinth, -3.32, x - 0.02, 4.3, -3.24, C.door);
      k.block(x + 0.02, Y.plinth, -3.32, x + 0.95, 4.3, -3.24, C.door);
      for (const s of [-1, 1]) for (const [a, b] of [[1.9, 2.9], [3.1, 4.1]]) k.block(x + s * 0.2, a, -3.24, x + s * 0.8, b, -3.21, C.doorDark);
      k.mat('glas').slab([[x - 0.95, 4.35], [x + 0.95, 4.35], ...k.roundTop(x, 4.6, 1.9, { n: 8 }).slice(1, -1).reverse(), [x - 0.95, 4.6]], -3.32, -3.3, C.glass, { sides: false });
      k.mat('natuursteen').block(x - 0.95, 4.3, -3.3, x + 0.95, 4.4, -3.2, C.sand);
    }
    for (const x of [RIS_AX[0], RIS_AX[4]]) { // buitenste bogen: balustrade op het bordes
      k.mat('natuursteen');
      for (let i = 0; i < 7; i++) k.turned(x - span / 2 + 0.25 + (i * (span - 0.5)) / 6, Y.plinth, -0.3, [[0, 0.07], [0.3, 0.1], [0.6, 0.06]], C.sand, { n: 5 });
      k.block(x - span / 2, Y.plinth + 0.6, -0.5, x + span / 2, Y.plinth + 0.75, -0.1, C.sandShade);
    }
    // bovenbouw: baksteen met speklagen, vijf hoge vensters met rondboogkap; middenas: balkondeur onder het venster
    const holes = RIS_AX.map((x, i) => (i === 2 ? rect(x - uw / 2, 10.6, x + uw / 2, UP[1]) : rect(x - uw / 2, UP[0], x + uw / 2, UP[1])));
    holes.push(archHole(RIS_AX[2], 8.1, 1.3, 9.55, 8));
    k.mat('baksteen').slab(rect(x0, 7.0, x1, 15.3), -WALL, 0, C.brick, { holes });
    bands(x0, x1, [7.75, 9.15, 10.55, 11.95, 13.35, 14.55], holes.map((h) => [Math.min(...h.map((p) => p[0])), Math.min(...h.map((p) => p[1])), Math.max(...h.map((p) => p[0])), Math.max(...h.map((p) => p[1])) + 0.5]));
    k.mat('natuursteen').ledge(x0, x1, 7.0, steppedProfile([[0.18, 0.14], [0.26, 0.16], [0.14, 0.12]]), C.sand, { ends: true });
    RIS_AX.forEach((x, i) => {
      const a = i === 2 ? 10.6 : UP[0];
      k.pane(x, a, UP[1], uw, { cols: 3, rows: 3, transom: UP[1] - 1.4, top: { cols: 3, rows: 1 }, colour: C.frame, frame: 0.11, z: -0.17, depth: 0.09, glass: C.glass });
      k.mat('natuursteen');
      for (const s of [-1, 1]) k.block(x + s * (uw / 2 + 0.1) - 0.1, a, 0, x + s * (uw / 2 + 0.1) + 0.1, UP[1], 0.1, C.sand);
      k.block(x - uw / 2 - 0.18, a - 0.16, -0.12, x + uw / 2 + 0.18, a, 0.14, C.sandShade);
      k.at({ y: UP[1] }, () => k.arch(x, 0, uw + 0.25, 0.55, 0.22, 0, 0.16, C.sand, { n: 10 })); // boogkap
      k.slab([[x - uw / 2, UP[1]], [x + uw / 2, UP[1]], ...k.roundTop(x, UP[1], uw, { rise: 0.5, n: 10 }).slice(1, -1).reverse()], -0.08, 0.02, C.sandLight, { sides: false });
      k.block(x - 0.15, UP[1] + 0.45, 0, x + 0.15, UP[1] + 0.9, 0.2, C.sandShade);
    });
    // balkondeur met cartouche-omlijsting
    k.pane(RIS_AX[2], 8.1, 9.55, 1.3, { cols: 2, rows: 2, arched: 0.65, colour: C.frame, frame: 0.08, z: -0.16, glass: C.glass });
    k.mat('natuursteen').at({ y: 9.55 }, () => k.arch(RIS_AX[2], 0, 1.5, 0.75, 0.2, 0, 0.14, C.sand, { n: 8 }));
    k.slab([[RIS_AX[2] - 1.1, 10.25], [RIS_AX[2] + 1.1, 10.25], [RIS_AX[2] + 0.7, 10.55], [RIS_AX[2] - 0.7, 10.55]], 0, 0.2, C.sandShade);
    // balkon boven de middelste drie bogen: plaat op consoles, rijk bewerkte borstwering
    const bx0 = RIS_AX[1] - 2.3, bx1 = RIS_AX[3] + 2.3;
    k.block(bx0, 7.05, 0, bx1, 7.45, 1.05, C.sandShade);
    for (const x of [RIS_AX[1] - 1.6, RIS_AX[1], RIS_AX[2] - 1.3, RIS_AX[2] + 1.3, RIS_AX[3], RIS_AX[3] + 1.6]) k.block(x - 0.18, 6.35, 0, x + 0.18, 7.05, 0.85, C.sand);
    k.block(bx0, 7.45, 0.75, bx1, 8.5, 1.05, C.sandDark); // borstwering
    for (let x = bx0 + 0.6; x < bx1 - 0.4; x += 1.3) { k.slab(Array.from({ length: 10 }, (_, i) => [x + 0.35 * Math.cos((i * Math.PI) / 5), 7.97 + 0.32 * Math.sin((i * Math.PI) / 5)]), 1.05, 1.12, C.sandShade); }
    for (const x of [bx0, bx1]) k.block(x - 0.15, 7.45, 0.7, x + 0.15, 8.7, 1.1, C.sand);
    k.block(bx0 - 0.1, 8.5, 0.7, bx1 + 0.1, 8.62, 1.12, C.sand);
    // kroonlijst en balustrades naast de topgevel
    k.mat('natuursteen').block(x0, 14.75, -0.05, x1, 15.3, 0.12, C.sand);
    k.ledge(x0 - 0.15, x1 + 0.15, 15.3, steppedProfile([[0.18, 0.12], [0.32, 0.14], [0.45, 0.14], [0.55, 0.22]]), C.sand);
  });
  // topgevel boven de middelste drie assen, met beelden, wapen en ACADEMIA
  const gy0 = 15.85, gTop = 26.7, gHalf = 4.55;
  const g = gable(RC, gHalf, gy0, gTop, {
    z: zf,
    steps: 3,
    windows: [[RC, 17.3, 19.6, 2.5], [RC, 20.6, 22.2, 1.3]],
    niches: [[RC - 2.75, 19.0], [RC + 2.75, 19.0]],
    cartouche: [RC, 24.0, 0.9],
    crest: 'statue',
  });
  void g;
  k.at({ z: zf }, () => {
    k.mat('natuursteen').block(RC - 1.9, 16.0, 0, RC + 1.9, 16.75, 0.16, C.sandLight);
    k.mat('ijzer');
    k.sign('ACADEMIA', RC, 16.17, 0.16, { font: playfair, size: 0.55, depth: 0.03, colour: C.gold, fit: 3.2 });
    balustrade(x0, RC - gHalf, 15.85, -0.25, { posts: [x0 + 0.3, RC - gHalf - 0.3] });
    balustrade(RC + gHalf, x1, 15.85, -0.25, { posts: [RC + gHalf + 0.3, x1 - 0.3] });
    for (const x of [x0 + 0.3, x1 - 0.3]) obelisk(x, 16.9, -0.25, 0.42, 1.8);
  });
  // risalietkap: steil schilddak, nok 28 (AHN) van voor naar achter
  {
    const e = 15.85, rz0 = -1.0, rz1 = -6.5, top = 28.0;
    const A = [x0 - 0.1, e, zf - 0.6], B = [x1 + 0.1, e, zf - 0.6], Cc = [x1 + 0.1, e, Y.back], D = [x0 - 0.1, e, Y.back];
    const R0 = [RC, top, rz0], R1 = [RC, top, rz1];
    k.mat('dak');
    quad([A, B, R0], C.slate, [0, 1, 1]);
    quad([B, Cc, R1, R0], C.slate, [1, 1, 0]);
    quad([Cc, D, R1], C.slate, [0, 1, -1]);
    quad([D, A, R0, R1], C.slate, [-1, 1, 0]);
    k.mat('ijzer').block(RC - 0.1, top - 0.1, rz1, RC + 0.1, top + 0.12, rz0, C.lead);
    k.rod([RC, top, rz1], [RC, top + 2.2, rz1], 0.05, C.iron, { n: 4 });
  }
  // ronde hoektoren met koperen ui aan de oostzijde van de risaliet (op een kraag boven de arcade)
  {
    const tx = 10.1, tz = 0.15, r = 0.95;
    k.mat('natuursteen').turned(tx, 10.9, tz, [[0, 0.2], [0.6, 0.6], [1.2, r + 0.1], [1.45, r + 0.1]], C.sand, { n: 12 });
    k.mat('baksteen').turned(tx, 12.35, tz, [[0, r], [5.05, r]], C.brick, { n: 12 });
    k.mat('natuursteen');
    for (const y of [13.4, 14.5]) k.turned(tx, y, tz, [[0, r + 0.03], [0.16, r + 0.03]], C.sand, { n: 12 });
    k.turned(tx, 15.1, tz, [[0, r + 0.05], [0.25, r + 0.25], [0.55, r + 0.3], [0.7, r + 0.1]], C.sand, { n: 12 });
    k.mat('baksteen').turned(tx, 15.8, tz, [[0, r * 0.9], [1.8, r * 0.9]], C.brick, { n: 12 });
    for (let i = 0; i < 4; i++) { const t = Math.PI / 4 + (i * Math.PI) / 2; k.mat('glas').block(tx + Math.cos(t) * (r * 0.9 + 0.01) - 0.2, 16.2, tz + Math.sin(t) * (r * 0.9 + 0.01) - 0.2, tx + Math.cos(t) * (r * 0.9 + 0.01) + 0.2, 17.2, tz + Math.sin(t) * (r * 0.9 + 0.01) + 0.2, C.glass); }
    k.mat('schrijnwerk').turned(tx, 17.6, tz, [[0, 0], [0, r * 1.0], [0.3, r * 1.1], [0.9, r * 1.05], [1.5, r * 0.6], [1.9, 0.25], [2.2, 0.32], [2.5, 0.16], [2.75, 0.04]], C.copper, { n: 12 });
    k.mat('ijzer').rod([tx, 20.3, tz], [tx, 22.4, tz], 0.04, C.iron, { n: 4 });
  }
}

// ── trap (bordes) voor de drie middelste bogen: 9 treden van 1,5 m ──
const STAIR = { x0: RIS_AX[1] - 1.75, x1: RIS_AX[3] + 1.75, z0: Z_RIS, z1: Z_RIS + 3.4, n: 9 };
{
  k.mat('natuursteen');
  const { x0, x1, z0, z1, n } = STAIR, rise = Y.plinth / n, run = (z1 - z0) / n;
  // per trede een eigen strook (niet genest) die 0,1 m in de trapwangen steekt: geen kopse kanten coplanair in de wang
  for (let i = 0; i < n; i++) k.block(x0 - 0.1, Y.foot, z0 + run * i, x1 + 0.1, Y.plinth - i * rise, z0 + run * (i + 1), i % 2 ? C.plinth : C.plinthDark, { skip: ['bottom', 'back'] });
  for (const x of [x0 - 0.45, x1]) { // trapwangen met lantaarnpalen
    k.block(x, Y.foot, z0, x + 0.45, Y.plinth + 0.55, z1 - 0.4, C.plinth, { skip: ['bottom'] });
    k.mat('ijzer').rod([x + 0.22, Y.plinth + 0.55, z1 - 0.7], [x + 0.22, Y.plinth + 3.6, z1 - 0.7], 0.06, C.iron, { n: 6 });
    k.turned(x + 0.22, Y.plinth + 3.6, z1 - 0.7, [[0, 0.16], [0.45, 0.2], [0.6, 0.08], [0.7, 0.02]], C.iron, { n: 6 });
    k.mat('neon').turned(x + 0.22, Y.plinth + 3.62, z1 - 0.7, [[0, 0.13], [0.4, 0.17]], 'ffd27a', { n: 6 });
    k.mat('natuursteen');
  }
}

// ── paviljoens aan de uiteinden ──
/** Paviljoen x0..x1 met voorvlak op zf, diepte tot -14.18; topgevel naar voren, zadeldak van voor naar achter. */
function pavilion(x0, x1, zf, { side, bay }) {
  const xc = (x0 + x1) / 2, zb = -14.18, eave = Y.cor[1] - 0.05;
  k.at({ z: zf }, () => {
    // flanken naast de erker/uitbouw
    const bw = bay.w;
    const holes = [];
    for (const x of [x0 + (xc - bw / 2 - x0) / 2, x1 - (x1 - xc - bw / 2) / 2]) holes.push(rect(x - 0.55, Y.g[0] + 0.4, x + 0.55, Y.g[1]), rect(x - 0.55, Y.u[0] + 0.4, x + 0.55, Y.u[1]));
    if (bay.kind === 'oriel') holes.push(rect(xc - 1.0, Y.g[0], xc + 1.0, Y.g[1]));
    k.mat('baksteen').slab(rect(x0, Y.plinth - 0.05, x1, eave), -WALL, 0, C.brick, { holes });
    const hb = holes.map((h) => [h[0][0], h[0][1], h[1][0], h[2][1] + 0.3]);
    if (bay.kind === 'tower') hb.push([xc - bw / 2, -1, xc + bw / 2, 99]);
    bands(x0, x1, [2.05, 3.35, 4.65, 5.95, 8.15, 9.6, 11.05, 12.5, 13.75], hb);
    k.mat('natuursteen').ledge(x0, x1, Y.string[0], steppedProfile([[0.1, 0.12], [0.18, 0.16], [0.12, 0.12]]), C.sand, { ends: true });
    for (const h of holes.slice(0, 4)) {
      const x = (h[0][0] + h[1][0]) / 2, y0 = h[0][1], y1 = h[2][1];
      k.pane(x, y0, y1, 1.1, { cols: 1, rows: 3, colour: C.frame, frame: 0.08, z: -0.15, glass: C.glass });
      k.mat('natuursteen').block(x - 0.68, y0 - 0.14, -0.1, x + 0.68, y0, 0.12, C.sandShade);
      k.block(x - 0.7, y1, 0, x + 0.7, y1 + 0.2, 0.12, C.sand);
    }
    // hoekblokken (zandsteen) aan de buitenhoeken
    k.mat('natuursteen');
    // om de hoek heen (0,5 m langs de zijgevel), anders tekenen de dunne zijvlakjes een gestippelde lijn op de hoek
    for (const [x, xe] of [[x0 - 0.03, x0 + 0.5], [x1 - 0.5, x1 + 0.03]]) for (let y = Y.plinth; y < eave - 0.3; y += 0.9) k.block(x, y, -0.5, xe, y + 0.45, 0.03, C.sand, { skip: ['back', 'bottom'] });
    plinth(x0, x1, []);
    cornice(x0, x1);
    if (bay.kind === 'oriel') groundWindow(xc, 2.0);
  });
  // uitbouw: west = veelhoekige erker van de grond tot de kroonlijst met koperen koepel; oost = erker op consoles
  {
    const bw = bay.w, bd = bay.d, y0 = bay.kind === 'tower' ? Y.foot : 7.0, y1 = bay.kind === 'tower' ? 13.9 : 15.0;
    const pts = [[xc - bw / 2, zf], [xc - bw / 2 + bd * 0.55, zf + bd], [xc + bw / 2 - bd * 0.55, zf + bd], [xc + bw / 2, zf]];
    for (let i = 0; i < 3; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; // naar buiten (rechtsom gezien van boven)
      const out = (nx * 0 + nz * 1 > 0 || i !== 1) ? 1 : 1;
      void out;
      k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(-nx, -nz) }, () => {
        const ww = Math.min(1.3, L - 0.7);
        const rows = bay.kind === 'tower' ? [[Y.g[0], Y.g[1]], [Y.u[0], Y.u[1]]] : [[Y.u[0], Y.u[1]], [13.4, 14.6]];
        const holes = rows.map(([a0, a1]) => rect(-ww / 2, a0, ww / 2, a1));
        k.mat('natuursteen').slab(rect(-L / 2 - 0.02, Math.max(y0, Y.plinth), L / 2 + 0.02, y1), -0.35, 0, C.sand, { holes });
        // speklagen vanaf de voet van de erker (oost: 7 m), niet zwevend eronder
        for (let y = Math.max(y0, Y.plinth) + 0.45; y < y1 - 0.3; y += 0.9) if (!rows.some(([a0, a1]) => y + 0.45 > a0 && y < a1)) k.mat('baksteen').block(-L / 2, y, 0, L / 2, y + 0.45, 0.012, C.brick, { skip: ['back', 'top', 'bottom'] });
        for (const [a0, a1] of rows) k.pane(0, a0, a1, ww, { cols: 2, rows: 3, transom: a1 - (a1 - a0) * 0.3, colour: C.frame, frame: 0.08, z: -0.12, glass: C.glass });
        if (bay.kind === 'tower') k.mat('natuursteen').block(-L / 2 - 0.02, Y.foot, -0.35, L / 2 + 0.02, Y.plinth, 0.08, C.plinth);
      });
    }
    const ring = pts.map(([x, z]) => [x, z]);
    const cap = (y, t, colour) => { // horizontale plaat over de erkervorm
      const p = ring.map(([x, z]) => [x, y, z]), q = ring.map(([x, z]) => [x, y + t, z]);
      k.mat('natuursteen');
      quad(q, colour, [0, 1, 0]); quad(p, colour, [0, -1, 0]);
      for (let i = 0; i < 3; i++) quad([p[i], p[i + 1], q[i + 1], q[i]], colour, [ (ring[i][0] + ring[i + 1][0]) / 2 - xc, 0, (ring[i][1] + ring[i + 1][1]) / 2 - zf]);
    };
    if (bay.kind === 'oriel') { // kraagstenen onder de erker
      k.mat('natuursteen').turned(xc, 6.0, zf + 0.3, [[0, 0.3], [0.6, 1.2], [1.0, 1.8]], C.sand, { n: 10 });
      cap(6.95, 0.15, C.sandShade);
    }
    cap(y1, 0.35, C.sand);
    // koepel/kap
    k.mat('schrijnwerk');
  // [0, 0] eerst = dichte onderkant: de koepel steekt ~0,6 m buiten de erkerkap uit en was van opzij/onder een open,
  // dunne schaal (turned heeft geen bodem)
  if (bay.kind === 'tower') k.turned(xc, y1 + 0.35, zf + 0.6, [[0, 0], [0, 2.3], [0.5, 2.15], [1.2, 1.6], [1.8, 0.8], [2.1, 0.3], [2.4, 0.15], [2.7, 0.03]], C.copper, { n: 10 });
    else {
      const A = [xc - bw / 2, y1 + 0.35, zf], B = [xc - bw / 2 + bd * 0.55, y1 + 0.35, zf + bd + 0.15], Cc = [xc + bw / 2 - bd * 0.55, y1 + 0.35, zf + bd + 0.15], D = [xc + bw / 2, y1 + 0.35, zf], T = [xc, y1 + 1.6, zf];
      quad([A, B, T], C.copper, [-1, 1, 1]); quad([B, Cc, T], C.copper, [0, 1, 1]); quad([Cc, D, T], C.copper, [1, 1, 1]);
    }
  }
  // zijgevel (buitenkant) en achterkant
  const sx = side === 'w' ? x0 : x1;
  k.at({ x: sx, z: (zf + zb) / 2, yaw: side === 'w' ? -Math.PI / 2 : Math.PI / 2 }, () => {
    const L = zf - zb;
    // muurplaat een muurdikte korter aan beide einden: de kopse kanten liggen dan in de voor- en achtermuur i.p.v.
    // coplanair in hun buitenvlak (z-fighting = gestippelde verticale streep op de hoek)
    plainWall(-L / 2 + WALL, L / 2 - WALL, Y.foot, eave, [Y.g[0] + 0.3, Y.u[0] + 0.3], { step: 4.4, w: 1.4, h: 3.6, colour: C.brick, bandYs: [2.05, 4.65, 8.15, 11.05, 13.75] });
    k.at({ z: 0 }, () => { plinth(-L / 2, L / 2, []); cornice(-L / 2, L / 2); });
  });
  k.at({ x: xc, z: zb, yaw: Math.PI }, () => plainWall(-(x1 - x0) / 2, (x1 - x0) / 2, Y.foot, eave, [Y.u[0]], { step: 3.6 }));
  // binnenflank (naar de vleugel): boven de vleugelkap zichtbaar
  const ix = side === 'w' ? x1 : x0;
  // loopt door tot de voorgevel: het stuk tussen de teruggelegen vleugel en de paviljoenvoorgevel (2 m) ontbrak, daar
  // keek je in het holle paviljoen (dunne zwarte stippellijnen in de hoek); tussen voor- en achtermuur, niet erin
  k.at({ x: ix, z: (zf + zb) / 2, yaw: side === 'w' ? Math.PI / 2 : -Math.PI / 2 }, () => k.mat('baksteen').slab(rect(-(zf - zb) / 2 + WALL, Y.foot, (zf - zb) / 2 - WALL, eave), -WALL, 0, C.brick));
  // topgevel voor, kap van voor naar achter (nok 22,2), achter een eenvoudige topgevel
  const half = (x1 - x0) / 2 - 0.05, gTop = side === 'w' ? 24.2 : 24.8;
  gable(xc, half, eave, gTop, {
    z: zf,
    steps: 2,
    windows: [[xc, eave + 1.1, eave + 3.6, side === 'w' ? 1.9 : 2.1]],
    niches: side === 'e' ? [[xc, eave + 4.6]] : [],
    cartouche: side === 'w' ? [xc, eave + 4.9, 0.7] : null,
    crest: side === 'e' ? 'obelisk' : 'obelisk',
  });
  const ridge = 22.2, rz0 = zf - 0.4;
  k.mat('dak');
  quad([[x0 - 0.15, eave, rz0], [x0 - 0.15, eave, zb - 0.15], [xc, ridge, zb - 0.15], [xc, ridge, rz0]], C.slate, [-1, 1, 0]);
  quad([[x1 + 0.15, eave, rz0], [x1 + 0.15, eave, zb - 0.15], [xc, ridge, zb - 0.15], [xc, ridge, rz0]], C.slate, [1, 1, 0]);
  k.mat('baksteen');
  quad([[x0, eave, zb], [x1, eave, zb], [xc, ridge, zb]], C.brickRear, [0, 0, -1]);
  k.mat('ijzer').block(xc - 0.1, ridge - 0.08, zb - 0.15, xc + 0.1, ridge + 0.1, rz0, C.lead);
}
pavilion(PAV_W[0], PAV_W[1], Z_PAV_W, { side: 'w', bay: { kind: 'tower', w: 4.65, d: 2.28 } });
pavilion(PAV_E[0], PAV_E[1], Z_PAV_E, { side: 'e', bay: { kind: 'oriel', w: 4.45, d: 2.37 } });
// oostzijgevel van het voorgebouw tot de achterbouw loopt door tot -14,18 (paviljoen); westelijke binnenhoek met de toren

// ── toren (achter het westpaviljoen): bakstenen schacht tot de galerij op 39 m, achtkantige uurwerkgeleding,
//    koperen klokvormige kap, open lantaarn, ui en spits met windvaan (top ~61 m) ──
{
  const { x: tx, z: tz, s } = TOWER, h = s / 2;
  const top = 38.4;
  for (const [yaw, nx, nz] of [[0, 0, 1], [Math.PI / 2, 1, 0], [Math.PI, 0, -1], [-Math.PI / 2, -1, 0]]) {
    k.at({ x: tx + nx * h, z: tz + nz * h, yaw }, () => {
      const low = [[0, 2.6, 5.4, 1.3], [0, 8.8, 12.0, 1.3], [0, 15.0, 18.2, 1.3]]; // schachtvensters (geschat)
      const holes = [rect(-1.75, 30.0, -0.45, 33.6), rect(0.45, 30.0, 1.75, 33.6), rect(-0.6, 25.0, 0.6, 27.0), ...low.map(([x, a, b, w]) => rect(x - w / 2, a, x + w / 2, b))];
      const e = nx ? 0.5 : 0; // oost/west een muurdikte korter: kopse kanten in de noord/zuidmuur, niet coplanair ernaast
      k.mat('baksteen').slab(rect(-h + e, 0, h - e, top), -0.5, 0, C.brick, { holes });
      for (const [x, a, b, w] of [[-1.1, 30.0, 33.6, 1.3], [1.1, 30.0, 33.6, 1.3], [0, 25.0, 27.0, 1.2], ...low]) {
        k.pane(x, a, b, w, { cols: 2, rows: 3, colour: C.frame, frame: 0.08, z: -0.18, glass: C.glass });
        k.mat('natuursteen').block(x - w / 2 - 0.12, a - 0.14, -0.1, x + w / 2 + 0.12, a, 0.12, C.sandShade);
        k.block(x - w / 2 - 0.15, b, 0, x + w / 2 + 0.15, b + 0.18, 0.12, C.sand);
      }
      k.mat('natuursteen').slab([[-1.95, 33.78], [1.95, 33.78], [0, 34.7]], 0, 0.08, C.sandLight); // fronton boven het vensterpaar
      bands(-h, h, [22.0, 23.3, 24.4, 28.0, 29.3, 34.9, 36.2], holes.map((r) => [r[0][0], r[0][1], r[1][0], r[2][1] + 1.2]));
      for (const x of [-h, h - 0.55]) for (let y = 20.5; y < top - 0.4; y += 1.0) k.block(x, y, -0.01, x + 0.55, y + 0.5, 0.04, C.sand, { skip: ['back', 'bottom'] }); // hoekblokken
      k.ledge(-h, h, 28.6, steppedProfile([[0.12, 0.14], [0.2, 0.14]]), C.sand, { ends: false });
      k.ledge(-h - 0.05, h + 0.05, 37.5, steppedProfile([[0.15, 0.2], [0.35, 0.25], [0.5, 0.45]]), C.sand, { ends: false });
      anchor(0, 21.6, 0.02);
    });
  }
  k.mat('natuursteen').block(tx - h - 0.5, top, tz - h - 0.5, tx + h + 0.5, top + 0.3, tz + h + 0.5, C.sandShade); // galerijvloer
  // galerij: donkere (ijzeren) balustrade rondom, pinakels op de hoeken
  k.mat('ijzer');
  for (const [yaw, nx, nz] of [[0, 0, 1], [Math.PI / 2, 1, 0], [Math.PI, 0, -1], [-Math.PI / 2, -1, 0]]) {
    k.at({ x: tx + nx * (h + 0.4), z: tz + nz * (h + 0.4), yaw }, () => {
      const L = s + 0.8, n = 14, holes = [];
      for (let j = 0; j < n; j++) holes.push(rect(-L / 2 + (L * j) / n + 0.08, top + 0.45, -L / 2 + (L * (j + 1)) / n - 0.08, top + 1.0));
      k.slab(rect(-L / 2, top + 0.3, L / 2, top + 1.2), -0.06, 0.06, C.lead, { holes, back: true });
    });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) obelisk(tx + sx * (h + 0.35), top + 0.3, tz + sz * (h + 0.35), 0.4, 2.6, C.sand);
  // achtkantige uurwerkgeleding (leien/donker geschilderd), wijzerplaten op de vier hoofdzijden, oculi op de diagonalen
  const a8 = 2.75, y8 = [top + 0.3, 44.4];
  k.mat('dak');
  prism(8, a8, y8[0], y8[1], C.slateDark, { cx: tx, cz: tz, top: false });
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4, nx = Math.sin(t), nz = Math.cos(t);
    k.at({ x: tx + nx * a8, z: tz + nz * a8, yaw: t }, () => {
      if (i % 2 === 0) {
        k.mat('ijzer').rod([0, 41.9, 0], [0, 41.9, 0.06], 0.88, C.gold, { n: 16 });
        k.rod([0, 41.9, 0.06], [0, 41.9, 0.09], 0.78, C.clock, { n: 16 });
        k.at({ y: 41.9, roll: 0.5 }, () => k.block(-0.04, 0, 0.09, 0.04, 0.6, 0.12, C.gold));
        k.at({ y: 41.9, roll: -1.9 }, () => k.block(-0.05, 0, 0.09, 0.05, 0.42, 0.12, C.gold));
        k.mat('natuursteen').slab([[-1.0, 43.2], [1.0, 43.2], [0, 43.9]], 0, 0.1, C.sandLight);
      } else {
        k.mat('natuursteen').rod([0, 41.9, 0], [0, 41.9, 0.08], 0.42, C.sandLight, { n: 10 });
        k.mat('glas').rod([0, 41.9, 0.08], [0, 41.9, 0.09], 0.25, C.glass, { n: 10 });
      }
    });
  }
  for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + (i * Math.PI) / 4, R = a8 / Math.cos(Math.PI / 8); obelisk(tx + Math.sin(t) * R, y8[1] - 0.2, tz + Math.cos(t) * R, 0.24, 1.3, C.sandShade); }
  // koperen klokvormige kap, lantaarn, ui, spits
  k.mat('schrijnwerk');
  k.turned(tx, y8[1], tz, [[0, 0], [0, a8 + 0.25], [0.35, a8 + 0.1], [0.9, a8 - 0.4], [1.5, 2.2], [2.1, 1.9], [2.6, 1.6], [3.0, 1.55]], C.copper, { n: 8 });
  const yl = y8[1] + 3.0, yl1 = yl + 3.6, al = 1.55;
  prism(8, al * 0.6, yl, yl1, C.iron, { cx: tx, cz: tz, top: false }); // klokkenkooi in de schaduw
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4, side8 = 2 * al * Math.tan(Math.PI / 8);
    k.at({ x: tx + Math.sin(t) * al, z: tz + Math.cos(t) * al, yaw: t }, () => {
      k.slab(rect(-side8 / 2 - 0.01, yl, side8 / 2 + 0.01, yl1), -0.1, 0, C.copperDark, { holes: [archHole(0, yl + 0.5, side8 - 0.36, yl1 - 0.75, 6).reverse()], back: true });
      k.block(-side8 / 2, yl, 0, -side8 / 2 + 0.16, yl1, 0.1, C.copperLight);
    });
  }
  k.turned(tx, yl1, tz, [[0, 0], [0, al + 0.2], [0.3, al + 0.25], [0.6, al], [1.4, 1.55], [2.3, 1.45], [3.1, 0.85], [3.6, 0.35], [3.9, 0.3]], C.copper, { n: 10 });
  const yo = yl1 + 3.9;
  k.turned(tx, yo, tz, [[0, 0.32], [0.6, 0.32], [0.7, 0.55], [1.05, 0.6], [1.45, 0.35], [1.7, 0.12], [2.0, 0.08]], C.copper, { n: 10 });
  k.mat('ijzer').rod([tx, yo + 2.0, tz], [tx, yo + 4.6, tz], 0.06, C.iron, { n: 5 });
  k.turned(tx, yo + 2.6, tz, [[0, 0.0], [0.12, 0.14], [0.24, 0.0]], C.gold, { n: 8 });
  k.block(tx - 0.02, yo + 3.6, tz - 0.6, tx + 0.02, yo + 4.0, tz + 0.05, C.gold); // windvaan
}

// ── binnenkant van de voorbouw: zijflanken van de risaliet boven de vleugelkappen, westflank toren-paviljoen ──
// De flank eindigt vóór in de risaliet (achter de arcade 0,6 m, elders achter de muurdikte), anders liggen de kopse
// kanten van arcade, plint en bovenmuur coplanair in de flank (z-fighting langs de hele hoek).
{
  const zc = (Z_RIS + Y.back) / 2, zA = Z_RIS - 0.6, zW = Z_RIS - WALL;
  const prof = [[Y.back, Y.foot], [zW, Y.foot], [zW, Y.plinth - 0.05], [zA, Y.plinth - 0.05], [zA, 7.0], [zW, 7.0], [zW, 15.85], [Y.back, 15.85]];
  for (const [x, s] of [[RIS[0], -1], [RIS[1], 1]]) k.at({ x, z: zc, yaw: s * Math.PI / 2 }, () => k.mat('baksteen').slab(prof.map(([z, y]) => [s < 0 ? z - zc : zc - z, y]), -WALL, 0, C.brickRear));
}

// ── achterbouw (eenvoudige massa's op de footprint, hoogtes uit AHN) ──
/** Polygoon (model x, z) extruderen tot hoogte h: bakstenen muren met vensterrijen, plat dak. */
function mass(poly, h, { rows = [], colour = C.brickRear, roof = C.flat, step = 3.4, minEdge = 3, skipEdges = [] } = {}) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const ccw = area > 0; // in (x, z): positief = met de klok mee gezien van boven (z naar het zuiden)
  for (let i = 0; i < poly.length; i++) {
    if (skipEdges.includes(i)) continue;
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-3) continue;
    let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
    if (!ccw) { nx = -nx; nz = -nz; }
    k.mat('baksteen');
    quad([[a[0], Y.foot, a[1]], [b[0], Y.foot, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], colour, [nx, 0, nz]);
    k.mat('natuursteen');
    quad([[a[0] + nx * 0.06, h - 0.35, a[1] + nz * 0.06], [b[0] + nx * 0.06, h - 0.35, b[1] + nz * 0.06], [b[0] + nx * 0.06, h, b[1] + nz * 0.06], [a[0] + nx * 0.06, h, a[1] + nz * 0.06]], C.sandShade, [nx, 0, nz]);
    if (L < minEdge) continue;
    const n = Math.max(1, Math.floor((L - 1.2) / step));
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, cx = a[0] + (b[0] - a[0]) * t, cz = a[1] + (b[1] - a[1]) * t;
      for (const y of rows) {
        k.at({ x: cx + nx * 0.03, z: cz + nz * 0.03, yaw: Math.atan2(nx, nz) }, () => {
          k.mat('glas').add([[-0.65, y, 0], [0.65, y, 0], [0.65, y + 2.1, 0], [-0.65, y + 2.1, 0]], [[0, 1, 2, 3]], C.glass);
          k.mat('natuursteen').block(-0.8, y - 0.12, 0, 0.8, y, 0.09, C.sandShade, { skip: ['back', 'bottom'] });
        });
      }
    }
  }
  const tris = ShapeUtils.triangulateShape(poly.map(([x, z]) => new Vector2(x, z)), []);
  k.mat('dak');
  for (const t of tris) quad(t.map((i) => [poly[i][0], h, poly[i][1]]), roof, [0, 1, 0]);
}

const FP = fp.map(toModel);
const P = (i) => FP[i];
// Achterbouw in een eigen knoop (zelfde richting, oorsprong achter de voorbouw): het model reikt achter tot x ≈ ±40,
// breder dan de voorgevel; zo blijft elk deel binnen zijn eigen breedte (rooktest panden.test.js).
const AX0 = -2.4, AZ0 = Y.back, AHALF = 43.0;
k.node('academiegebouw-achter');
k.at({ x: -AX0, z: -AZ0 }, () => {
  // westvleugel + kern achter de risaliet (17 m, nok 18 in het midden van de westvleugel: plat gehouden)
  mass([[-28.23, Y.back], [5.0, Y.back], [5.0, -28.49], P(27), P(26), P(25), P(24), P(16), P(15), P(14), P(13), P(12), P(11), P(10), P(9), P(8), P(7), P(6), P(5), P(4)], 17.0, { rows: [2.4, 6.0, 9.6, 13.2], skipEdges: [0] });
  // achter de oostvleugel (13,5 m)
  mass([[5.0, Y.back], [28.03, Y.back], P(32), P(31), P(30), P(29), P(28), [5.0, -28.49]], 13.5, { rows: [2.4, 6.0, 9.6], skipEdges: [0, 7] });
  // galerij noord (laag, ~3 m)
  mass([P(16), P(17), P(18), P(19), P(20), P(21), P(22), P(23), P(24)], 3.2, { rows: [0.6], step: 3.0, roof: C.lead });
  // Oude Boteringestraat-kant van 1625 (BAG 0014100010927596, geen schil in de stadsdata): ~9,5 m (AHN 9–10)
  const OLD = [[4.59, -122.86], [5.44, -132.41], [6.42, -132.39], [6.74, -143.18], [6.97, -148.6], [5.89, -148.66], [6.05, -154.88], [7.13, -154.82], [7.3, -158.72], [12.98, -159.03], [12.4, -136.88], [12.24, -132.09], [10.95, -111.7], [-1.41, -112.2], [-1.51, -108.94], [-2.35, -97.73], [-2.78, -89.54], [-5.96, -89.82], [-5.22, -97.75], [-4.85, -104.87], [-3.96, -112.41], [-9.26, -113.13], [-8.22, -123.58]];
  mass(OLD, 9.5, { rows: [1.6, 5.4], colour: C.brickDark, step: 3.6 });
});

// ═════════════════════════ opslaan ═════════════════════════
const toWorld = ([x, z]) => [pl.anker[0] + pl.rechts[0] * x + pl.normaal[0] * z, pl.anker[1] + pl.rechts[1] * x + pl.normaal[1] * z];
const r3 = (v) => Math.round(v * 1000) / 1000;
const achter = { anker: toWorld([AX0, AZ0]).map(r3), richting: pl.richting, breedte: 2 * AHALF };
const delen = [
  { knoop: 'academiegebouw', bag: BAG_ID, gevel: pl, schil: { hoogte: 0, helling: 0 } },
  { knoop: 'academiegebouw-achter', bag: BAG_ID, gevel: achter, schil: false },
];
const res = save('academiegebouw', k, delen, { bag: [BAG_ID, LANDMARK_ID], bron: 'docs/panden/academiegebouw.md', append: true });
// botsvlak voor de trap (buiten de footprint); world.js voegt het toe via botsingPolygons
{
  const file = path.resolve(import.meta.dirname, '../../public/models/placements.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const e = doc.panden.find((p) => p.naam === 'academiegebouw');
  const r2 = (v) => Math.round(v * 100) / 100;
  e.delen[0].botsing = [[[STAIR.x0 - 0.45, Z_RIS - 0.05], [STAIR.x1 + 0.45, Z_RIS - 0.05], [STAIR.x1 + 0.45, STAIR.z1], [STAIR.x0 - 0.45, STAIR.z1]].map(([x, z]) => [r2(x), r2(z)])];
  fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
}
void partMatrix; void applyMatrix;
console.log(`breedte ${W.toFixed(2)} m, anker ${pl.anker}, richting ${pl.richting}`);
export default res;
