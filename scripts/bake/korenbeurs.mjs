// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Korenbeurs Groningen (1865, neoclassicistisch, Vismarkt/Akerkhof). Bakken: node scripts/bake/korenbeurs.mjs
// → public/models/korenbeurs.glb + regel in public/models/placements.json. Bronnen en maten: docs/panden/korenbeurs.md.
//
// Landmark-footprint 101 (OSM): het model is het hele gebouw (portiekblok + lagere hal met afgeronde achterkant),
// net als het Stadhuis zonder BAG-schil. Assen: x rechts gezien vanaf de Vismarkt, y omhoog (0 = stoep), z naar de
// straat; z = 0 is de voorkant van de hoekpijlers/zuilen (footprint-gevellijn), het gebouw loopt tot z = −D.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { bagPand, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

export const KORENBEURS_ID = '101'; // landmark 'korenbeurs' in public/city.json
const k = createKit();
const playfair = await loadBakeFont('playfair');

// kleuren uit Commons (Michielverbeek 2015-03-22 zonlicht; JoachimKohler-HB 2015-09-29 avond)
const C = {
  brick: '85452f', brickLight: '8f4f3a', stone: 'd6ccb2', stoneShade: 'b8ac90', white: 'e9e4d6', plinth: '5d5e5f',
  frame: '2a312f', glass: '28343a', door: '25382d', bronze: '4a463b', lead: '62676a', leadDark: '4f5456', chimney: '7f4634', letters: '3b403e',
};

// ───────── plaatsing: voorgevel = korte oostzijde van de footprint (Vismarkt) ─────────
const fp = bagPand(KORENBEURS_ID).footprint;
const near = (p) => fp.reduce((b, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? q : b));
const cornerN = near([-186.1, 275.1]), cornerS = near([-176.4, 296.6]);
const pl = edgePlacement(cornerN, cornerS, fp);
// de footprint van het portiekblok loopt van x = −11,75 tot 13,25 t.o.v. het midden van de gevelhoeken: het anker schuift naar het
// werkelijke midden (0,75 m), zodat het model symmetrisch om x = 0 staat. `breedte` = kroonlijst tot kroonlijst (loader-controle ± 1 m).
const SHIFT = 0.75;
pl.anker = [pl.anker[0] + pl.rechts[0] * SHIFT, pl.anker[1] + pl.rechts[1] * SHIFT];
const W = pl.breedte;
pl.breedte = 26.2;
const toM = (p) => { const dx = p[0] - pl.anker[0], dz = p[1] - pl.anker[1]; return [dx * pl.rechts[0] + dz * pl.rechts[1], dx * pl.normaal[0] + dz * pl.normaal[1]]; };

// ───────── maten (m): Commons 2015-03-22 (frontaal, 58,2 px/m op de gevelbreedte 23,6 m) ─────────
const Y = {
  foot: -0.6, base: 0.4, // plint (granietbank) en zuilvoet
  w0: [0.74, 3.92], w1: [5.12, 7.6], // ramen begane grond / verdieping
  colTop: 7.65, capTop: 8.8, // schacht tot kapiteel, onderkant hoofdgestel
  frieze: [9.3, 10.15], dent: [10.15, 10.6], cor: 10.6, eave: 11.0, apex: 13.45,
  hall: 5.8, // hal: muurkruin (Commons 2016-08-28: ± 5,8 m)
};
const HW = 12.5, CX = 0, SX = HW / 11.8; // pijlerbuitenkant ±12,5 m om x = 0,75 (footprint voorblok, na de ankerverschuiving); foto-maten × SX
const DF = 12.8; // diepte portiekblok: footprint-sprong op 11,7–12,5 m, achterpijler op de flank (Commons 2016)
const FZ = -0.95; // muurvlak vleugels t.o.v. de pijlervoorkant
const RZ = -3.4; // achterwand van de portiek (loggia)
const COLZ = -0.5, COLX = [-4.35, -1.45, 1.45, 4.35].map((x) => x * SX);
const WINX = [-8.95, -6.43, 6.43, 8.95].map((x) => x * SX);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ───────── omtrek in modelcoördinaten: voorkant vlak, flanken en afgeronde achterkant uit de footprint ─────────
function simplifyRing(ring, tol) {
  const dseg = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz; const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
  const rec = (pts) => { // open lijn
    let im = -1, dm = tol;
    for (let i = 1; i < pts.length - 1; i++) { const d = dseg(pts[i], pts[0], pts[pts.length - 1]); if (d > dm) { dm = d; im = i; } }
    if (im < 0) return [pts[0], pts[pts.length - 1]];
    return [...rec(pts.slice(0, im + 1)).slice(0, -1), ...rec(pts.slice(im))];
  };
  let i0 = 0, j0 = 0, dmax = -1;
  for (let i = 0; i < ring.length; i++) for (let j = i + 1; j < ring.length; j++) { const d = Math.hypot(ring[i][0] - ring[j][0], ring[i][1] - ring[j][1]); if (d > dmax) { dmax = d; i0 = i; j0 = j; } }
  const a = ring.slice(i0, j0 + 1), b = [...ring.slice(j0), ...ring.slice(0, i0 + 1)];
  return [...rec(a).slice(0, -1), ...rec(b).slice(0, -1)];
}
let ring = fp.map(toM).map(([x, z]) => [x, z > -0.3 ? 0 : z]);
ring = ring.filter((p, i) => Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]) > 0.05);
ring = simplifyRing(ring, 0.3);
{ // kloksgewijs (x rechts, z naar voren: naar buiten = (−tz, tx))
  let A = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
  if (A > 0) ring.reverse();
}
const D = -Math.min(...ring.map((p) => p[1]));
const edges = ring.map((a, i) => ({ a, b: ring[(i + 1) % ring.length] }));
const frame = (a, b) => { const tx = b[0] - a[0], tz = b[1] - a[1], len = Math.hypot(tx, tz); return { x: a[0], z: a[1], yaw: Math.atan2(-tz / len, tx / len), len, t: [tx / len, tz / len] }; };

/** Muurstuk op de omtrek van a naar b (lokaal x langs het stuk, z naar buiten) met gaten [{x, y0, y1, w}]. */
function wall(a, b, y0, y1, colour, holes = [], z0 = -0.4) {
  const f = frame(a, b);
  k.mat('baksteen');
  k.at({ x: f.x, z: f.z, yaw: f.yaw }, () => k.slab(rect(0, y0, f.len, y1), z0, 0, colour, { holes: holes.map((h) => rect(h.x - h.w / 2, h.y0, h.x + h.w / 2, h.y1)) }));
}
/** Venster in een muurstuk (kozijn, roeden, lekdorpel, strek). */
function windowAt(x, [y0, y1], w, { cols = 2, rows = 3, z = -0.3 } = {}) {
  k.pane(x, y0, y1, w, { cols, rows, colour: C.frame, frame: 0.07, bar: 0.035, z, depth: 0.08, glass: C.glass });
  k.mat('natuursteen').block(x - w / 2 - 0.1, y0 - 0.1, z - 0.05, x + w / 2 + 0.1, y0, z + 0.3, C.stone);
  k.mat('baksteen').block(x - w / 2 - 0.12, y1, z - 0.05, x + w / 2 + 0.12, y1 + 0.28, z + 0.32, C.brickLight, { skip: ['back'] });
}
/** Punt op de omtrek van a naar b op diepte d (z = −d) → lokale x. */
const localAtDepth = (a, b, d) => { const f = frame(a, b); return f.len * ((-d) - a[1]) / (b[1] - a[1]); };
const cut = (a, b, d) => { const s = ((-d) - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * s, -d]; };

// ═════════════════════════ de knoop ═════════════════════════
k.node('korenbeurs');
const F = (p) => p; void F;

// ── 1. flanken en afgeronde achterkant: muren op de omtrek ──
for (const { a, b } of edges) {
  if (a[1] > -0.5 && b[1] > -0.5) continue; // voorlijn: eigen gevel hieronder
  const f = frame(a, b);
  const front = Math.min(a[1], b[1]) > -DF + 1e-6 ? 1 : (Math.max(a[1], b[1]) <= -DF + 1e-6 ? 0 : 2); // 1 = portiekblok, 0 = hal, 2 = beide
  const segs = [];
  if (front === 2) { const m = cut(a, b, DF); segs.push([a, m, a[1] > b[1]], [m, b, a[1] < b[1]]); } else segs.push([a, b, front === 1]);
  for (const [p, q, block] of segs) {
    const sf = frame(p, q);
    if (sf.len < 0.05) continue;
    const straight = sf.len > 6;
    const holes = [];
    const win = [];
    if (straight) {
      const ds = block ? [2.8, 5.9, 9.0] : [];
      if (!block) for (let d = DF + 3.4; d < D - 14; d += 4.8) ds.push(d);
      for (const d of ds) { const x = localAtDepth(p, q, d); if (x > 0.9 && x < sf.len - 0.9) win.push(x); }
    }
    for (const x of win) {
      if (block) holes.push({ x, y0: Y.w0[0], y1: Y.w0[1], w: 1.0 }, { x, y0: Y.w1[0], y1: Y.w1[1], w: 1.0 });
      else holes.push({ x, y0: 1.1, y1: 5.0, w: 1.5 });
    }
    wall(p, q, Y.foot, block ? Y.capTop : Y.hall, C.brick, holes);
    k.at({ x: sf.x, z: sf.z, yaw: sf.yaw }, () => {
      for (const x of win) {
        if (block) { windowAt(x, Y.w0, 1.0, { cols: 2, rows: 4, z: -0.3 }); windowAt(x, Y.w1, 1.0, { cols: 2, rows: 3, z: -0.3 }); }
        else windowAt(x, [1.1, 5.0], 1.5, { cols: 2, rows: 4, z: -0.3 });
      }
      if (block) { // hoofdgestel om de hoek (fries, tandlijst, kroonlijst)
        k.mat('natuursteen');
        k.block(0, Y.capTop, -0.35, sf.len, Y.frieze[1], 0.12, C.white);
        k.block(0, Y.frieze[1], -0.35, sf.len, Y.dent[1], 0.3, C.stone);
        k.ledge(0, sf.len, Y.cor, steppedProfile([[0.45, 0.12], [0.7, 0.1], [0.82, 0.18]], -0.2), C.white, { ends: false });
      } else {
        k.mat('natuursteen').ledge(0, sf.len, Y.hall - 0.05, steppedProfile([[0.18, 0.1], [0.3, 0.2]], -0.1), C.white, { ends: false });
        if (sf.len > 6) k.block(0, 0, -0.35, sf.len, 1.0, 0.06, C.plinth);
      }
    });
  }
}
// pijlers op de flanken van het portiekblok (voor- en achterhoek; Commons 2016-08-28)
for (const s of [-1, 1]) for (const d of [0.7, DF - 0.7]) {
  k.mat('natuursteen');
  k.at({ x: CX + s * HW, z: -d, yaw: s * Math.PI / 2 }, () => {
    k.block(-0.65, Y.base, -0.02, 0.65, Y.colTop, 0.32, C.stone);
    k.block(-0.7, Y.foot, -0.02, 0.7, Y.base + 0.4, 0.37, C.stoneShade);
    k.block(-0.72, Y.colTop, -0.02, 0.72, Y.capTop, 0.4, C.stone);
  });
}
// achterwand van het portiekblok boven de hal
k.mat('baksteen').block(CX - HW, Y.hall, -DF - 0.3, CX + HW, Y.capTop, -DF, C.brick);

// ── 2. voorgevel: vleugels met ramen, portiek (loggia) met drie ramen, deur en nissen ──
k.at({ x: CX }, () => {
  // vleugels: muur achter de pijlers en zuilen
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -HW : COLX[3], xb = s < 0 ? COLX[0] : HW;
    const holes = [];
    for (const x of WINX) if (x * s > 0) holes.push(rect(x - 0.65, Y.w0[0], x + 0.65, Y.w0[1]), rect(x - 0.65, Y.w1[0], x + 0.65, Y.w1[1]));
    k.mat('baksteen').slab(rect(xa, Y.foot, xb, Y.capTop), FZ - 0.4, FZ, C.brick, { holes });
    for (const x of WINX) if (x * s > 0) { windowAt(x, Y.w0, 1.3, { rows: 4, z: FZ - 0.3 }); windowAt(x, Y.w1, 1.3, { rows: 3, z: FZ - 0.3 }); }
  }
  // loggia: achterwand met drie ramen en deur, zijwanden
  const doorW = 1.9;
  k.mat('baksteen').slab(rect(-COLX[3], Y.foot, COLX[3], Y.capTop), RZ - 0.4, RZ, C.brick, { holes: [...[-2.85 * SX, 0, 2.85 * SX].map((x) => rect(x - 0.65, Y.w1[0], x + 0.65, Y.w1[1])), rect(-doorW / 2, Y.base, doorW / 2, 3.95)] });
  for (const x of [-2.85 * SX, 0, 2.85 * SX]) windowAt(x, Y.w1, 1.3, { rows: 3, z: RZ - 0.3 });
  k.pane(0, Y.base, 3.95, doorW, { z: RZ - 0.3, colour: C.door, frame: 0.12, bar: 0.05, cols: 2, rows: 3, panel: 2.2, panelColour: C.door, glass: C.glass, depth: 0.1 });
  k.mat('natuursteen').block(-doorW / 2 - 0.2, 3.95, RZ - 0.05, doorW / 2 + 0.2, 4.2, RZ + 0.2, C.stone);
  for (const s of [-1, 1]) k.mat('baksteen').block(s * COLX[3] - 0.15, Y.foot, RZ, s * COLX[3] + 0.15, Y.capTop, FZ, C.brick);
  // nissen met beelden (Commons: Mercurius-/Ceres-nissen naast de deur)
  for (const s of [-1, 1]) {
    const nx = s * 2.75 * SX;
    k.mat('natuursteen');
    const arc = k.roundTop(nx, 3.2, 0.95, { rise: 0.5, n: 8 });
    k.slab([[nx - 0.475, 1.35], [nx + 0.475, 1.35], ...arc.slice().reverse()], RZ, RZ + 0.05, 'c9bda1', { sides: false });
    k.at({ x: nx, y: 1.4, z: RZ + 0.45, yaw: 0 }, () => statue(1.75));
  }
});
/** Staand beeld (brons), ± 1,8 m hoog, vlak in een nis. */
function statue(h) {
  k.mat('ijzer');
  k.at({ scale: h / 1.8 }, () => {
    k.turned(0, 0, 0, [[0, 0.3], [0.1, 0.32], [0.2, 0.26]], C.stoneShade, { n: 8 }); // voetstuk
    k.turned(0, 0.2, 0, [[0, 0.16], [0.7, 0.2], [1.0, 0.2], [1.25, 0.24], [1.45, 0.16], [1.55, 0.08]], C.bronze, { n: 8 });
    k.turned(0, 1.5, 0, [[0, 0.08], [0.12, 0.12], [0.26, 0.1], [0.32, 0.0]], C.bronze, { n: 8 });
    k.rod([-0.26, 1.3, 0], [-0.34, 0.85, 0.05], 0.045, C.bronze, { n: 5 });
    k.rod([0.26, 1.3, 0], [0.4, 0.95, 0.08], 0.045, C.bronze, { n: 5 });
  });
}

// ── 3. onderbouw: plint, granietbanken en trap ──
k.at({ x: CX }, () => {
  k.mat('natuursteen');
  k.block(-HW, Y.foot, -1.1, HW, Y.base, 0.0, C.plinth);
  for (const s of [-1, 1]) k.block(s * 4.9, Y.foot, -0.2, s * (HW + 0.2), 0.75, 0.9, C.plinth);
  for (let i = 0; i < 3; i++) k.block(-4.9, Y.foot, -1.1, 4.9, 0.13 * (i + 1), 0.9 - 0.45 * i, C.plinth);
  // zuilen (korinthisch), hoekpijlers
  for (const x of COLX) {
    k.turned(x, Y.base, COLZ, [[0, 0.64], [0.12, 0.64], [0.14, 0.54], [0.3, 0.54], [0.36, 0.5]], C.stoneShade, { n: 14 });
    k.turned(x, Y.base + 0.36, COLZ, [[0, 0.5], [3.4, 0.47], [6.8, 0.43], [Y.colTop - Y.base - 0.36, 0.42]], C.stone, { n: 16 });
    capital(x, COLZ, 0.43, 1.0);
  }
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -HW : HW - 1.35, x1 = s < 0 ? -HW + 1.35 : HW;
    k.block(x0 - 0.06, Y.base, -1.05, x1 + 0.06, Y.base + 0.4, 0.05, C.stoneShade);
    k.block(x0, Y.base + 0.4, -1.0, x1, Y.colTop, 0, C.stone);
    capital((x0 + x1) / 2, -0.5, 0.62, 1.0, true);
  }
});
/** Korinthisch kapiteel: bel met acanthusblokken en abacus. */
function capital(x, z, r, scale, pier = false) {
  k.mat('natuursteen');
  k.turned(x, Y.colTop, z, [[0, r], [0.45, r + 0.1], [0.9, r + 0.26], [1.05, r + 0.3]], C.stone, { n: 12 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.block(x + Math.cos(a) * (r + 0.1) - 0.12, Y.colTop + 0.08, z + Math.sin(a) * (r + 0.1) - 0.12, x + Math.cos(a) * (r + 0.1) + 0.12, Y.colTop + 0.7, z + Math.sin(a) * (r + 0.1) + 0.12, C.stoneShade); }
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.rod([x + dx * (r + 0.32), Y.colTop + 1.0, z + dz * (r + 0.1)], [x + dx * (r + 0.32), Y.colTop + 1.0, z + dz * (r + 0.28)], 0.12, C.stoneShade, { n: 5 });
  const hw = pier ? 0.78 : r + 0.45;
  k.block(x - hw, Y.colTop + 1.0, z - (pier ? 0.55 : hw), x + hw, Y.capTop, z + (pier ? 0.5 : hw), C.stone);
  void scale;
}

// ── 4. hoofdgestel, letters, fronton, Mercurius ──
k.at({ x: CX }, () => {
  k.mat('natuursteen');
  const ex = HW;
  k.block(-ex, Y.capTop, RZ, ex, Y.frieze[0], -0.05, C.stone); // architraaf (met plafond van de loggia)
  k.block(-ex, Y.frieze[0], -1.2, ex, Y.frieze[1], -0.1, C.white); // fries
  k.mat('ijzer').sign('DE KORENBEURS', 0, 9.53, -0.1, { font: playfair, fit: 5.3, depth: 0.03, colour: C.letters, tracking: 0.12 });
  k.mat('natuursteen');
  for (let x = -ex + 0.15; x < ex - 0.1; x += 0.34) k.block(x, Y.dent[0], -0.2, x + 0.17, Y.dent[1], 0.3, C.stone, { skip: ['back', 'top'] }); // tandlijst
  k.block(-ex, Y.dent[0], -1.2, ex, Y.dent[1], -0.15, C.stoneShade);
  const cor = steppedProfile([[0.45, 0.12], [0.7, 0.1], [0.82, 0.18]], -0.2);
  k.ledge(-ex - 0.82, ex + 0.82, Y.cor, cor, C.white, { ends: true });
  // fronton over de middelste drie traveeën
  const fx = 5.7, base = Y.eave, apex = Y.apex - 0.45;
  k.slab([[-fx, base], [fx, base], [0, apex]], -1.2, -0.45, C.white);
  const rake = steppedProfile([[0.18, 0.1], [0.45, 0.1], [0.7, 0.18]], -0.5);
  k.ledgeAlong(-fx - 0.2, base - 0.05, 0, apex, rake, C.white);
  k.ledgeAlong(0, apex, fx + 0.2, base - 0.05, rake, C.white);
  for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12; for (const s of [-1, 1]) k.block(s * fx * (1 - t) - 0.07 + s * 0.2 * (1 - t), base + (apex - base) * t - 0.2, -0.45, s * fx * (1 - t) + 0.07, base + (apex - base) * t - 0.04, -0.2, C.stone, { skip: ['back'] }); }
  // klok in het timpaan
  k.rod([0, 11.55, -0.46], [0, 11.55, -0.38], 0.62, C.stoneShade, { n: 20 });
  k.rod([0, 11.55, -0.38], [0, 11.55, -0.34], 0.52, 'dfe0d2', { n: 20 });
  k.mat('ijzer');
  k.block(-0.025, 11.55, -0.34, 0.025, 11.95, -0.31, C.frame);
  k.block(0, 11.52, -0.34, 0.3, 11.58, -0.31, C.frame);
  // Mercurius op de bol (Commons: tot ± 15,5 m)
  k.mat('ijzer');
  k.turned(0, Y.apex - 0.1, -0.9, [[0, 0], [0.1, 0.25], [0.38, 0.38], [0.74, 0.25], [0.84, 0]], C.bronze, { n: 10 });
  k.at({ x: 0, y: Y.apex + 0.7, z: -0.9, scale: 1.0 }, () => {
    k.turned(0, 0, 0, [[0, 0.08], [0.8, 0.12], [0.95, 0.13], [1.15, 0.2], [1.3, 0.2], [1.38, 0.08]], C.bronze, { n: 8 });
    k.turned(0, 1.35, 0, [[0, 0.07], [0.12, 0.11], [0.24, 0.1], [0.3, 0.02]], C.bronze, { n: 8 });
    k.rod([-0.15, 1.25, 0], [-0.55, 1.0, 0.1], 0.04, C.bronze, { n: 5 });
    k.rod([0.15, 1.25, 0], [0.45, 1.1, 0.1], 0.04, C.bronze, { n: 5 });
    k.rod([-0.55, 0.3, 0.1], [-0.55, 1.6, 0.1], 0.02, C.bronze, { n: 4 }); // caduceus
  });
});

// ── 5. daken: portiekblok (plat leien schilddak), schoorstenen, hal met lantaarn ──
{
  k.mat('dak');
  const o = 0.3, e = Y.eave, t = 12.0, ex = HW + o, cx = CX;
  const P = [[cx - ex, e, 0.2], [cx + ex, e, 0.2], [cx + ex, e, -DF - 0.3], [cx - ex, e, -DF - 0.3]];
  const Q = [[cx - ex + 4.5, t, -3.5], [cx + ex - 4.5, t, -3.5], [cx + ex - 4.5, t, -DF + 2.5], [cx - ex + 4.5, t, -DF + 2.5]];
  k.add([...P, ...Q], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], C.lead);
  k.add(Q, [[0, 1, 2, 3]], C.leadDark);
  for (const x of [CX - 5.6, CX + 5.1]) {
    k.mat('baksteen').block(x - 0.55, 11.5, -3.6, x + 0.55, 12.9, -2.5, C.chimney);
    k.mat('natuursteen').block(x - 0.7, 12.9, -3.75, x + 0.7, 13.05, -2.35, C.stoneShade);
  }
  // hal: plat dak met glazen lantaarn (Commons 2016: glazen bovenstuk rond de hal)
  const hall = clipBehind(ring, -DF - 0.5);
  const inner = inset(hall, 1.1);
  k.mat('dak');
  k.add(hall.map(([x, z]) => [x, Y.hall + 0.7, z]), [hall.map((_, i) => i).reverse()], C.leadDark); // let op: kloksgewijs → omkeren voor normaal omhoog
  const top = 9.8;
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i], b = inner[(i + 1) % inner.length], f = frame(a, b);
    if (f.len < 0.05) continue;
    k.mat('glas').at({ x: f.x, z: f.z, yaw: f.yaw }, () => {
      const n = Math.max(1, Math.round(f.len / 1.3));
      for (let j = 0; j < n; j++) k.add([[f.len * j / n + 0.04, Y.hall + 0.75, 0], [f.len * (j + 1) / n - 0.04, Y.hall + 0.75, 0], [f.len * (j + 1) / n - 0.04, top - 0.1, 0], [f.len * j / n + 0.04, top - 0.1, 0]], [[0, 1, 2, 3]], C.glass);
      k.mat('schrijnwerk');
      for (let j = 0; j <= n; j++) k.block(f.len * j / n - 0.04, Y.hall + 0.7, -0.04, f.len * j / n + 0.04, top, 0.06, C.white);
      k.block(0, top - 0.12, -0.05, f.len, top + 0.12, 0.1, C.white);
      k.block(0, 8.45, -0.04, f.len, 8.55, 0.05, C.white);
    });
  }
  k.mat('dak').add(inner.map(([x, z]) => [x, top + 0.1, z]), [inner.map((_, i) => i).reverse()], C.lead);
}
/** Convexe omtrek afknippen tot z ≤ zc (Sutherland–Hodgman). */
function clipBehind(poly, zc) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ain = a[1] <= zc, bin = b[1] <= zc;
    if (ain) out.push(a);
    if (ain !== bin) { const s = (zc - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * s, zc]); }
  }
  return out;
}
/** Omtrek (kloksgewijs) d m naar binnen (verstek per hoek). */
function inset(poly, d) {
  return poly.map((p, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
    const n1 = (() => { const t = [p[0] - a[0], p[1] - a[1]], l = Math.hypot(...t) || 1; return [t[1] / l, -t[0] / l]; })(); // naar binnen
    const n2 = (() => { const t = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...t) || 1; return [t[1] / l, -t[0] / l]; })();
    const dot = n1[0] * n2[0] + n1[1] * n2[1], m = d / (1 + dot);
    return [p[0] + (n1[0] + n2[0]) * m, p[1] + (n1[1] + n2[1]) * m];
  });
}

const res = save('korenbeurs', k, [{ knoop: 'korenbeurs', bag: KORENBEURS_ID, gevel: pl }], { bron: 'docs/panden/korenbeurs.md' });
console.log(`gevel ${W.toFixed(2)} m, diepte ${D.toFixed(1)} m, richting ${pl.richting}°, anker ${pl.anker}; omtrek ${ring.length} hoekpunten`);
void res;
if (process.env.DEBUG_RING) console.log(JSON.stringify(ring.map((p) => p.map((v) => +v.toFixed(2)))));
