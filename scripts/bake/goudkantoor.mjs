// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Goudkantoor, Waagplein 1 (1635, maniërisme; RCE 18467). Bakken: node scripts/bake/goudkantoor.mjs
// → public/models/goudkantoor.glb + public/models/placements.json. Bronnen en maten: docs/panden/goudkantoor.md.
// Vier gevels als knopen (BAG-schil blijft erachter staan); het dak (leien, nok over de lengte) zit in de knoop van de
// voorgevel en volgt de scheve footprint (zijgevels staan 83° op de voorgevel).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog vanaf de stoep, z naar buiten.
import { createKit, steppedProfile, rectProfile, polygonNormal } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, bagPand, save } from './pandData.mjs';

const ID = '0014100010938867';
const k = createKit();
const archivo = await loadBakeFont('archivo');

// kleuren: Commons 44235857 (2015, bewolkt), 54637739 (2015, zon), 121323155 (2022, detail)
const C = {
  brick: '62301f', bandLight: 'c4ab78', band: 'b39a6c', bandShade: '927a52', shell: 'cdbd98', frame: '6e4a24', glass: '2a302e', lead: '6a6c62',
  shutter: '7c2620', iron: '1d2430', gold: 'c9a24a', blue: '274a8c', slate: '3a3e46', stone: 'c7ab78', door: '4a2a1c',
};
const WALL = 0.14; // metselwerk voor de schil
const EAVE = 11.5; // bovenkant goot/kroonlijst (= voet van de topgevels); ramen en lijsten uit Commons 44235857 (47,2 px/m breed, 49,5 px/m hoog)
const RIDGE = 17.4; // nok (3D BAG 17,3)
const G = { w1: [1.62, 5.55], t1: 3.33, sh1: 5.6, band: [6.5, 6.8], sc: 6.8, w2: [6.97, 10.0], t2: 8.38, sh2: 10.08, cor: [11.05, 11.5] };

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Baksteen met zandstenen speklagen (om de 0,62 m), gaten voor ramen. */
function brickWall(outline, holes, { y0 = 0, y1 = EAVE, x0, x1 } = {}) {
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  k.mat('natuursteen');
  const bh = 0.19; // speklaag: drie lagen zandsteen (Commons 121323155)
  for (let y = y0 + 0.75; y < y1 - 0.2; y += 0.62) {
    // band in stukken tussen de gaten (alleen waar geen raam zit)
    const cuts = holes.map((h) => { const ys = h.map((p) => p[1]), xs = h.map((p) => p[0]); return { a: Math.min(...xs), b: Math.max(...xs), lo: Math.min(...ys), hi: Math.max(...ys) }; })
      .filter((c) => y + bh > c.lo && y < c.hi).sort((p, q) => p.a - q.a);
    let x = x0;
    for (const c of cuts) { if (c.a - x > 0.05) k.block(x, y, WALL, c.a, y + bh, WALL + 0.012, C.bandLight, { skip: ['back', 'bottom', 'top'] }); x = Math.max(x, c.b); }
    if (x1 - x > 0.05) k.block(x, y, WALL, x1, y + bh, WALL + 0.012, C.bandLight, { skip: ['back', 'bottom', 'top'] });
  }
}

/** Kruiskozijn: zandstenen omlijsting, roeden in lood (boven), luiken (onder), schelp erboven. */
function crossWindow(x, [y0, y1], w, transom, { shell: sh = true, shutters = true, shellY = null } = {}) {
  k.pane(x, y0, y1, w, { cols: 2, rows: 4, transom, top: { cols: 2, rows: 3 }, colour: C.frame, frame: 0.1, z: 0.05, glass: C.glass, bar: 0.05 });
  k.mat('natuursteen');
  for (const s of [-1, 1]) k.block(x + s * (w / 2 + 0.07) - 0.07, y0 - 0.05, WALL, x + s * (w / 2 + 0.07) + 0.07, y1, WALL + 0.04, C.band); // neggekanten
  k.block(x - w / 2 - 0.16, y0 - 0.14, 0, x + w / 2 + 0.16, y0, WALL + 0.08, C.bandShade); // lekdorpel
  k.block(x - w / 2 - 0.14, y1, WALL, x + w / 2 + 0.14, y1 + 0.12, WALL + 0.05, C.band); // latei
  if (shutters) {
    k.mat('schrijnwerk');
    for (const s of [-1, 1]) { // luiken open tegen de muur naast het onderlicht
      const xa = x + s * (w / 2 + 0.16), xb = x + s * (w / 2 + 0.16 + w / 2 - 0.05);
      const zz = WALL + 0.04 + (s > 0 ? 0.012 : 0); // buurluiken overlappen: niet in hetzelfde vlak
      k.block(Math.min(xa, xb), y0 + 0.05, zz, Math.max(xa, xb), transom - 0.05, zz + 0.04, C.shutter);
      k.block(Math.min(xa, xb) + 0.06, (y0 + transom) / 2 - 0.03, zz + 0.04, Math.max(xa, xb) - 0.06, (y0 + transom) / 2 + 0.03, zz + 0.05, 'a0453a');
    }
  }
  if (sh) shell(x, shellY ?? y1 + 0.12, w * 0.5);
}

/** Schelp (waaier) in een halfrond boogveld: zandstenen boog, schelp met ribben. */
function shell(x, y, r) {
  k.mat('natuursteen');
  k.arch(x, y, 2 * r + 0.06, r + 0.03, 0.1, WALL, WALL + 0.06, C.band, { n: 10 });
  const pts = [[x - r, y], [x + r, y], ...k.roundTop(x, y, 2 * r, { n: 10 }).reverse().slice(1, -1)];
  k.slab(pts, WALL, WALL + 0.04, C.shell);
  for (let i = 1; i < 8; i++) { const a = (Math.PI * i) / 8; k.rod([x, y + 0.06, WALL + 0.04], [x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92, WALL + 0.05], 0.025, 'c9b386', { n: 4, caps: false }); }
}

/** Siermuuranker (zwart smeedwerk met vergulde knoppen). */
function anchorOrn(x, y, s = 1) {
  k.mat('ijzer');
  k.slab([[x, y - 0.42 * s], [x + 0.12 * s, y - 0.1 * s], [x + 0.3 * s, y], [x + 0.12 * s, y + 0.1 * s], [x, y + 0.42 * s], [x - 0.12 * s, y + 0.1 * s], [x - 0.3 * s, y], [x - 0.12 * s, y - 0.1 * s]], WALL, WALL + 0.04, C.iron);
  for (const [dx, dy] of [[0, 0.32], [0, -0.32], [0.22, 0], [-0.22, 0]]) k.block(x + (dx - 0.04) * s, y + (dy - 0.04) * s, WALL + 0.04, x + (dx + 0.04) * s, y + (dy + 0.04) * s, WALL + 0.07, C.gold, { skip: ['back'] });
}

/** Voluut (klauwstuk) als zandstenen plaat met krul: van (xa, ya) breed onderaan naar (xb, yb) tegen de gevel. */
function volute(xa, ya, xb, yb, { side = 1, d = WALL + 0.1 } = {}) {
  k.mat('natuursteen');
  // hol klauwstuk: de rand buigt naar de binnenhoek (xb, ya), dikker onderaan; open krul onder en boven
  const pts = [[xb, ya], [xb, yb]];
  const w0 = 0.34; // dikte van de band
  for (let i = 0; i <= 10; i++) { const t = i / 10, a = (t * Math.PI) / 2; pts.push([xb + (xa - xb) * (1 - Math.cos(a)), yb - (yb - ya) * Math.sin(a)]); }
  const outer = pts.slice(2), inner = outer.map(([x, y], i) => { const t = i / 10; return [x + (xb - x) * 0, y + w0 * (1 - t * 0.4)]; });
  void inner;
  k.slab(side > 0 ? pts.reverse() : pts, 0, d, C.band);
  const r = Math.min(0.36, Math.abs(xa - xb) * 0.2);
  k.rod([xa + side * r * 0.4, ya + r + 0.05, 0], [xa + side * r * 0.4, ya + r + 0.05, d + 0.08], r, C.bandShade, { n: 10 }); // krul onderaan
  k.rod([xa + side * r * 0.4, ya + r + 0.05, d + 0.08], [xa + side * r * 0.4, ya + r + 0.05, d + 0.1], r * 0.55, '3a2a1a', { n: 8, caps: true }); // oog
  k.rod([xb + side * r * 0.5, yb - r * 0.8, 0], [xb + side * r * 0.5, yb - r * 0.8, d + 0.06], r * 0.75, C.bandShade, { n: 8 }); // krul boven
  for (let i = 1; i < 4; i++) { const t = i / 4, a = (t * Math.PI) / 2; const x = xb + (xa - xb) * (1 - Math.cos(a)), y = yb - (yb - ya) * Math.sin(a); anchorDot(x - side * 0.25, y - 0.25, d); } // bladknoppen
}

function anchorDot(x, y, z) { k.block(x - 0.07, y - 0.07, z, x + 0.07, y + 0.07, z + 0.05, C.bandShade, { skip: ['back'] }); }

/** Pinakel/obelisk met bol. */
function obelisk(x, y, z, h, w = 0.32) {
  k.mat('natuursteen');
  k.block(x - w / 2, y, z - w / 2, x + w / 2, y + 0.22, z + w / 2, C.bandShade);
  k.turned(x, y + 0.22, z, [[0, w * 0.42], [h * 0.75, w * 0.15], [h * 0.75, w * 0.22], [h * 0.82, w * 0.28], [h * 0.92, w * 0.18], [h, 0.01]], C.band, { n: 6 });
}

/** Wapenschild in een nis (vlak reliëf): blauw-goud schild met omlijsting. */
function arms(x, y, s = 1) {
  k.mat('natuursteen');
  k.slab([[x - 0.48 * s, y - 0.55 * s], [x + 0.48 * s, y - 0.55 * s], [x + 0.55 * s, y + 0.3 * s], [x, y + 0.62 * s], [x - 0.55 * s, y + 0.3 * s]], WALL, WALL + 0.06, C.gold);
  k.mat('ijzer').slab([[x - 0.34 * s, y - 0.4 * s], [x + 0.34 * s, y - 0.4 * s], [x + 0.36 * s, y + 0.25 * s], [x, y + 0.42 * s], [x - 0.36 * s, y + 0.25 * s]], WALL + 0.06, WALL + 0.08, C.blue);
  k.slab([[x - 0.15 * s, y - 0.1 * s], [x + 0.15 * s, y - 0.1 * s], [x, y + 0.22 * s]], WALL + 0.08, WALL + 0.09, C.gold);
}

/**
 * Topgevel (voor- en achtergevel): onderste trap met één kruiskozijn tussen pilasters, voluten opzij en obelisken,
 * bovenste trap met wapennis, leeuwen op de krullen, fronton en makelaar (Commons 44235857, 54637737).
 */
function gable(W, { window = true } = {}) {
  const b1 = 3.18, b2 = 1.38, t1 = 15.6, t2 = 18.9;
  const outline = [[-b1, EAVE], [b1, EAVE], [b1, t1], [b2, t1], [b2, t2], [-b2, t2], [-b2, t1], [-b1, t1]];
  const win = rect(-0.92, 11.65, 0.92, 14.5);
  brickWall(outline, window ? [win] : [], { y0: EAVE - 0.1, y1: t1, x0: -b1, x1: b1 });
  if (window) crossWindow(0, [11.65, 14.5], 1.84, 13.0, { shellY: 14.6 });
  k.mat('natuursteen');
  for (const s of [-1, 1]) {
    k.block(s * b1 - 0.22, EAVE, 0, s * b1 + 0.22, t1, WALL + 0.12, C.band); // hoekpilasters onderste trap
    volute(s * (W / 2 - 0.15), EAVE, s * b1, 14.7, { side: s });
    obelisk(s * (W / 2 - 0.35), EAVE + 0.35, WALL / 2, 1.5);
    obelisk(s * b1, t1 + 0.4, WALL / 2, 1.6);
    k.block(s * b2 - 0.18, t1 + 0.4, 0, s * b2 + 0.18, t2, WALL + 0.1, C.band); // pilasters bovenste trap
    volute(s * 2.75, t1 + 0.4, s * b2, 17.9, { side: s });
    k.turned(s * 2.4, 17.75, WALL / 2, [[0, 0.22], [0.25, 0.26], [0.5, 0.18], [0.7, 0.12], [0.75, 0.01]], C.bandShade, { n: 6 }); // leeuw (vereenvoudigd)
    // sierankers en bloemen in de onderste trap
    anchorOrn(s * 2.05, 13.2, 0.8);
  }
  // kroonlijsten van de trappen
  k.ledge(-b1 - 0.3, b1 + 0.3, t1, steppedProfile([[0.18, 0.12], [0.28, 0.14], [0.22, 0.14]]), C.band);
  k.ledge(-b2 - 0.25, b2 + 0.25, t2, steppedProfile([[0.16, 0.1], [0.24, 0.12]]), C.band);
  // wapennis met rondboog in de bovenste trap
  k.block(-0.85, 16.25, WALL, 0.85, 17.85, WALL + 0.03, C.bandShade);
  k.arch(0, 17.85, 1.7, 0.55, 0.12, WALL, WALL + 0.06, C.band, { n: 8 });
  k.slab([[-0.73, 17.85], [0.73, 17.85], ...k.roundTop(0, 17.85, 1.46, { n: 8, rise: 0.5 }).reverse().slice(1, -1)], WALL, WALL + 0.02, '9c3a2a');
  arms(0, 17.05, 0.9);
  // fronton en makelaar
  k.slab([[-1.4, t2 + 0.36], [1.4, t2 + 0.36], [0, t2 + 0.95]], 0, WALL + 0.08, C.band);
  obelisk(0, t2 + 0.9, WALL / 2, 1.3, 0.28);
  for (const s of [-1, 1]) obelisk(s * 1.25, t2 + 0.36, WALL / 2, 0.8, 0.22);
}

/** Onder- en verdieping van een gevel met assen `axes` [{x, door?}]; inscriptieband optioneel. */
function floors(W, axes, { inscription = false, wDoor = 1.27 } = {}) {
  const holes = [];
  for (const a of axes) {
    if (a.door) holes.push(rect(a.x - wDoor / 2, 0.4, a.x + wDoor / 2, 2.75));
    else holes.push(rect(a.x - a.w / 2, G.w1[0], a.x + a.w / 2, G.w1[1]));
    holes.push(rect(a.x - a.w / 2, G.w2[0], a.x + a.w / 2, G.w2[1]));
    if (!a.door) holes.push(rect(a.x - a.w * 0.35, 0.35, a.x + a.w * 0.35, 1.15)); // kelderraam
  }
  brickWall(rect(-W / 2, -0.4, W / 2, EAVE), holes, { y0: 0, x0: -W / 2, x1: W / 2 });
  for (const a of axes) {
    if (!a.door) {
      crossWindow(a.x, G.w1, a.w, G.t1, { shellY: G.sh1 });
      k.pane(a.x, 0.35, 1.15, a.w * 0.7, { cols: 3, rows: 1, colour: C.frame, frame: 0.08, z: 0.04, glass: C.glass });
      k.mat('natuursteen').arch(a.x, 1.15, a.w * 0.7 + 0.1, 0.18, 0.14, WALL, WALL + 0.04, C.band, { n: 6 });
    }
    crossWindow(a.x, G.w2, a.w, G.t2, { shellY: G.sh2 });
  }
  // speklaag-lijsten: plint, inscriptieband met lijst, kroonlijst
  k.mat('natuursteen');
  k.block(-W / 2, -0.4, 0, W / 2, 0.3, WALL + 0.06, C.bandShade);
  k.ledge(-W / 2, W / 2, G.sc, steppedProfile([[WALL + 0.06, 0.08], [WALL + 0.12, 0.09]]), C.band);
  if (inscription) {
    k.mat('ijzer').block(-2.2, G.band[0], WALL, 2.2, G.band[1], WALL + 0.03, C.blue);
    k.sign('DATE CAESARI QVAE SVNT CAESARIS ANNO DOMINI 1635', 0, G.band[0] + 0.07, WALL + 0.03, { font: archivo, fit: 4.2, depth: 0.01, colour: C.gold, curveSegments: 1 });
  }
  k.mat('natuursteen');
  k.ledge(-W / 2 - 0.1, W / 2 + 0.1, G.cor[0], steppedProfile([[WALL + 0.06, 0.1], [WALL + 0.14, 0.12], [WALL + 0.24, 0.12], [WALL + 0.3, 0.11]]), C.band);
  // sierankers tussen de ramen, op beide verdiepingen
  const xs = axes.map((a) => a.x).sort((p, q) => p - q);
  for (let i = 0; i <= xs.length; i++) {
    const x = i === 0 ? -W / 2 + 0.45 : i === xs.length ? W / 2 - 0.45 : (xs[i - 1] + xs[i]) / 2;
    anchorOrn(x, 5.7, 0.85); anchorOrn(x, 10.2, 0.85);
  }
}

// ───────── voorgevel (NNW, naar het Waagplein/Grote Markt): drie assen, deur met wapen, topgevel ─────────
const gF = gevel(ID, [-12.1, 95], [-21.4, 99.1]);
{
  k.node('goudkantoor-voor');
  const W = gF.breedte;
  floors(W, [{ x: -2.85, w: 1.75 }, { x: 0, w: 1.75, door: true }, { x: 2.85, w: 1.75 }], { inscription: true });
  // deur: omlijsting met pilasters en hoofdgestel, wapencartouche met schelp erboven (Commons 44235857)
  k.mat('natuursteen');
  for (const s of [-1, 1]) k.block(s * 0.8 - 0.17, 0.3, WALL, s * 0.8 + 0.17, 3.0, WALL + 0.14, C.band);
  k.block(-1.05, 3.0, WALL, 1.05, 3.35, WALL + 0.16, C.bandShade);
  k.slab([[-1.0, 3.35], [1.0, 3.35], [1.1, 4.4], [0.7, 5.1], [0, 5.35], [-0.7, 5.1], [-1.1, 4.4]], WALL, WALL + 0.1, C.band); // cartouche
  arms(0, 4.3, 0.95);
  shell(0, 5.35, 0.75);
  k.mat('schrijnwerk').block(-0.6, 0.4, 0.02, 0.6, 2.75, 0.06, C.door);
  k.block(-0.5, 0.5, 0.06, -0.04, 2.6, 0.08, '5a3624'); k.block(0.04, 0.5, 0.06, 0.5, 2.6, 0.08, '5a3624');
  k.mat('natuursteen');
  for (let i = 0; i < 2; i++) k.block(-1.0, 0, WALL, 1.0, 0.2 + i * 0.2, WALL + 0.75 - i * 0.3, C.bandShade); // stoeptreden
  gable(W);
}

/**
 * Dakschild (leien) boven een zijgevel, in de assen van die gevel: goot langs de muur (iets overstek), nok van het
 * midden van de voorgevel naar het midden van de achtergevel. Zo volgt het dak de scheve footprint (83°).
 */
function roofHalf(g, frontCorner, backCorner) {
  const fp = bagPand(ID).footprint;
  const near = (q) => fp.reduce((b, p) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(b[0] - q[0], b[1] - q[1]) ? p : b));
  const loc = (p) => { const dx = p[0] - g.anker[0], dz = p[1] - g.anker[1]; return [dx * g.rechts[0] + dz * g.rechts[1], dx * g.normaal[0] + dz * g.normaal[1]]; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const fm = loc(mid(near([-21.4, 99.1]), near([-12.1, 95]))), bm = loc(mid(near([-16.4, 107.6]), near([-7.5, 102.8])));
  const fc = loc(near(frontCorner)), bc = loc(near(backCorner));
  const o = 0.3, ext = (a, b, t) => [a[0] + (a[0] - b[0]) * t, a[1] + (a[1] - b[1]) * t]; // langs de nok iets doortrekken
  const f1 = ext(fc, bc, 0.01), b1 = ext(bc, fc, 0.01), f2 = ext(fm, bm, 0.01), b2 = ext(bm, fm, 0.01);
  let pts = [[f1[0], EAVE, f1[1] + o], [b1[0], EAVE, b1[1] + o], [b2[0], RIDGE, b2[1]], [f2[0], RIDGE, f2[1]]];
  if (polygonNormal(pts)[1] < 0) pts = pts.reverse();
  k.mat('dak').add(pts, [[0, 1, 2, 3]], C.slate);
  k.block(Math.min(f2[0], b2[0]), RIDGE - 0.05, Math.min(f2[1], b2[1]) - 0.08, Math.max(f2[0], b2[0]), RIDGE + 0.1, Math.min(f2[1], b2[1]) + 0.08, '2c2f35');
}

// ───────── zijgevels (WSW en ENE): vier assen, dakkapel met twee ramen en voluten ─────────
function side(name, g, frontCorner, backCorner) {
  k.node(name);
  roofHalf(g, frontCorner, backCorner);
  const W = g.breedte, step = W * 0.195;
  floors(W, [-1.5, -0.5, 0.5, 1.5].map((i) => ({ x: i * step, w: 1.32 })), { inscription: false });
  // dakkapel (topgeveltje in het gevelvlak): twee kruisvensters, voluten, kuif met schild
  const dx = 1.75, top = 14.3;
  const holes = [-0.82, 0.82].map((x) => rect(x - 0.55, 11.75, x + 0.55, 13.75));
  brickWall(rect(-dx, EAVE - 0.05, dx, top), holes, { y0: EAVE - 0.1, y1: top, x0: -dx, x1: dx });
  for (const x of [-0.82, 0.82]) crossWindow(x, [11.75, 13.75], 1.1, 13.0, { shellY: 13.85, shutters: true });
  k.mat('natuursteen');
  k.ledge(-dx - 0.2, dx + 0.2, top, steppedProfile([[0.18, 0.1], [0.26, 0.12]]), C.band);
  for (const s of [-1, 1]) { volute(s * (dx + 1.1), EAVE, s * dx, 13.8, { side: s }); obelisk(s * dx, top + 0.22, WALL / 2, 1.0, 0.26); }
  k.slab([[-1.3, top + 0.22], [1.3, top + 0.22], [1.0, 15.0], [0, 15.5], [-1.0, 15.0]], 0, WALL + 0.06, C.band);
  arms(0, 14.85, 0.55);
  obelisk(0, 15.45, WALL / 2, 0.8, 0.22);
  // dakje van de dakkapel terug in het dak
  k.mat('dak').add([[-dx - 0.1, top, 0.1], [0, top + 1.0, 0.1], [0, top + 1.0, -3.2], [-dx - 0.1, top, -3.2]], [[0, 1, 2, 3]], C.slate);
  k.add([[dx + 0.1, top, 0.1], [0, top + 1.0, 0.1], [0, top + 1.0, -3.2], [dx + 0.1, top, -3.2]], [[0, 3, 2, 1]], C.slate);
}
const gW = gevel(ID, [-21.4, 99.1], [-16.4, 107.6]);
side('goudkantoor-west', gW, [-21.4, 99.1], [-16.4, 107.6]);
const gE = gevel(ID, [-7.5, 102.8], [-12.1, 95]);
side('goudkantoor-oost', gE, [-12.1, 95], [-7.5, 102.8]);

// ───────── achtergevel (SSE, tegen de glazen overkapping): als de voorgevel zonder deur (geschat) ─────────
const gB = gevel(ID, [-16.4, 107.6], [-7.5, 102.8]);
{
  k.node('goudkantoor-achter');
  const W = gB.breedte;
  floors(W, [{ x: -2.85, w: 1.75 }, { x: 0, w: 1.75 }, { x: 2.85, w: 1.75 }]);
  gable(W);
}

for (const n of k.build().nodes) console.log(`  ${n.name}: ${n.prims.reduce((s, p) => s + p.indices.length / 3, 0)} driehoeken`);
save('goudkantoor', k, [
  { knoop: 'goudkantoor-voor', bag: ID, gevel: gF },
  { knoop: 'goudkantoor-west', bag: ID, gevel: gW },
  { knoop: 'goudkantoor-oost', bag: ID, gevel: gE },
  { knoop: 'goudkantoor-achter', bag: ID, gevel: gB },
], { bron: 'docs/panden/goudkantoor.md' });
for (const [n, g] of [['voor', gF], ['west', gW], ['oost', gE], ['achter', gB]]) console.log(n, g.breedte.toFixed(2), 'm, richting', g.richting, 'uit', g.uit.toFixed(2));
void rectProfile;
