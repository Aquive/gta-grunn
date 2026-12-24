// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Stadhuis Groningen (Jacob Otten Husly, 1793–1810), Grote Markt 1. Bakken: node scripts/bake/stadhuis.mjs
// → public/models/stadhuis.glb + public/models/placements.json. Bronnen en maten: docs/panden/stadhuis.md.
//
// Anders dan de pleinwandpanden staat hier geen BAG-schil achter: het Stadhuis is een landmark (OSM-footprint) en het
// model is het hele gebouw. Eén knoop `stadhuis`, geplaatst op de oostgevel (Grote Markt); assen: x rechts gezien
// vanaf de markt (= noord, 0 = midden van de gevel), y omhoog vanaf de markt, z naar de markt (0 = gevellijn van de
// footprint, het gebouw loopt tot z = −D). Met dit model geladen wijken buildStadhuis (landmarks.js) en het oude
// bordes-botsvlak (world.js); de footprint zelf (incl. bordes en trappen) is het botsvlak.
import fs from 'node:fs';
import path from 'node:path';
import { createKit, steppedProfile, rectProfile, curveProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { bagPand, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

export const STADHUIS_ID = '2392'; // landmark 'stadhuis' in public/city.json (OSM)
const k = createKit();
const playfair = await loadBakeFont('playfair');

// kleuren uit Commons 120739916 (2022, frontaal, bewolkt) en 195990932 (2026, avondzon), Mapillary 2020
const C = {
  brick: '42271e', stone: 'ad9f88', stoneShade: '9a8c76', stoneDark: '7f7462', stoneLight: 'b8aa92', porch: '9a8d78', cap: '8a7f6c',
  base: '7b7166', baseDark: '665d54', joint: '5e5850', frame: 'ebe8df', glass: '263036', door: '2c4436',
  slate: '3d3d40', flat: '48484a', lead: '34363a', iron: '1e1f22', gold: 'b8954a', clock: 'f2efe4', chimney: '7a5446',
  lamp: 'ffd27a',
};

// ───────── plaatsing: oostgevel = footprintzijde (37,6; 74,8) → (51,7; 110,4), 38,3 m ─────────
const fp = bagPand(STADHUIS_ID).footprint;
const near = (p) => fp.reduce((b, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? q : b));
const cornerN = near([37.6, 74.8]), cornerS = near([51.7, 110.4]);
const pl = edgePlacement(cornerN, cornerS, fp);
const W = pl.breedte; // 38,29
const D = 30.8; // diepte (footprint: noord- en zuidgevel 30,8 m)
// geen BAG-schil: het model staat precies op de gevellijn (geen 12 cm naar voren zoals pandData.gevel)
const sideN = Math.sign((cornerN[0] - pl.anker[0]) * pl.rechts[0] + (cornerN[1] - pl.anker[1]) * pl.rechts[1]); // +1: noord = rechts

// ───────── maten (m), uit Commons 120739916 rechtgezet: 36,3 px/m op de gevelbreedte ─────────
const Y = {
  foot: -0.6, // fundering onder maaiveld (Waagplein ligt iets anders)
  water: 4.45, // bovenkant hardstenen souterrain (waterlijst 4,45–4,77)
  bordes: 3.94, // vloer bordes (balustradevoet)
  pil: 4.77, // voet pilasters
  w1: [5.3, 8.76], // bel-etage ramen
  panel: [9.7, 10.8], // festoenpanelen
  w2: [11.5, 14.2], // bovenramen
  cap: [14.3, 15.8], // kapitelen vleugels
  arch: [15.8, 16.25], frieze: [16.25, 17.0], cor: [17.0, 18.2], // hoofdgestel vleugels
  eave: 18.3, top: 23.2, // dak: rand en plat bovenvlak
  col: [4.8, 17.4], // zuilen portiek (voet t/m kapiteel)
  pent: [17.4, 19.9], apex: 23.0, // hoofdgestel portiek, topgevel (fronton)
};
const WALL = 0.4; // muurdikte (dagkanten)
const BAY = 3.72; // traveebreedte vleugels en zijgevels (h.o.h. pilasters)
const RISE = 6.0; // horizontale diepte van de dakschilden (luchtfoto PDOK: plat middendeel)
const colX = [-7.15, -2.38, 2.38, 7.15]; // zuilen portiek (h.o.h. 4,77 m)
const colZ = 4.05, PORT = 4.95; // zuilas en voorkant portiek/bordes (footprint 4,95 m uit de gevel)

// ───────── hulpfuncties: één gevel in lokale assen (x langs, z naar buiten, muurvlak z = 0) ─────────
function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }

/** Hardstenen souterrain met rustica-voegen, waterlijst; `holes` = kelderramen [[x, y0, y1, w]]. */
function basement(x0, x1, { cellar = [], top = Y.water, z = 0.15 } = {}) {
  k.mat('natuursteen');
  const holes = cellar.map(([x, y0, y1, w]) => rect(x - w / 2, y0, x + w / 2, y1));
  k.slab(rect(x0, Y.foot, x1, top), -WALL, z, C.base, { holes });
  for (let y = 0.62; y < top - 0.3; y += 0.62) k.block(x0, y - 0.025, z, x1, y + 0.025, z + 0.004, C.joint, { skip: ['back', 'bottom', 'top', 'left', 'right'] });
  for (const [x, y0, y1, w] of cellar) {
    k.pane(x, y0, y1, w, { cols: 2, rows: 2, colour: C.frame, frame: 0.08, z: -0.15 });
    k.mat('natuursteen').block(x - w / 2 - 0.06, y0 - 0.1, -0.05, x + w / 2 + 0.06, y0, z + 0.06, C.baseDark);
  }
  // waterlijst (hardsteen): afgeschuinde band 4,45–4,77
  k.ledge(x0, x1, top, steppedProfile([[z + 0.12, 0.1], [z + 0.08, 0.1], [z + 0.03, 0.12]]), C.baseDark, { ends: false });
}

/** Composiet-/korinthisch pilasterkapiteel (vlak): blok met voluten en dekplaat. */
function pilasterCap(x, w, y0, y1, z0) {
  k.mat('natuursteen');
  const h = y1 - y0;
  k.block(x - w / 2, y0, z0, x + w / 2 + 0.0, y0 + h * 0.72, z0 + 0.14, C.cap); // klok met bladeren
  for (const t of [0.05, 0.36]) { // twee bladkransen: losse acanthusbladeren
    for (let i = 0; i < 4; i++) { const xx = x - w / 2 + 0.05 + (i + (t > 0.1 ? 0.5 : 0)) * (w - 0.1) / 4.5; k.block(xx, y0 + h * t, z0 + 0.14, xx + w / 5.2, y0 + h * t + h * 0.3, z0 + 0.27, C.cap, { skip: ['back'] }); }
  }
  for (const s of [-1, 1]) k.rod([x + s * (w / 2 + 0.02), y0 + h * 0.7, z0 + 0.06], [x + s * (w / 2 + 0.02), y0 + h * 0.7, z0 + 0.3], 0.16, C.cap, { n: 8 }); // voluten
  k.block(x - w / 2 - 0.16, y0 + h * 0.82, z0, x + w / 2 + 0.16, y1, z0 + 0.34, C.stoneShade); // dekplaat (abacus)
}

/** Pilaster (vlak, zandsteen) met basement en kapiteel; z0 = muurvlak. */
function pilaster(x, w, y0, capY, z0 = 0, d = 0.25) {
  k.mat('natuursteen');
  k.block(x - w / 2 - 0.08, y0, z0, x + w / 2 + 0.08, y0 + 0.38, z0 + d + 0.08, C.stoneShade); // basement
  k.block(x - w / 2, y0 + 0.38, z0, x + w / 2, capY[0], z0 + d, C.stone);
  pilasterCap(x, w, capY[0], capY[1], z0 + d - 0.12);
}

/** Raam met stenen lekdorpel; `head` = rechte kap erboven. */
function windowAt(x, [y0, y1], w, { cols = 2, rows = 3, head = false, surround = false } = {}) {
  k.pane(x, y0, y1, w, { cols, rows, colour: C.frame, frame: 0.09, z: -0.14, depth: 0.08, glass: C.glass });
  k.mat('natuursteen').block(x - w / 2 - 0.12, y0 - 0.14, -0.1, x + w / 2 + 0.12, y0, 0.12, C.stoneShade); // lekdorpel
  if (surround) {
    for (const s of [-1, 1]) k.block(x + s * (w / 2 + 0.08) - 0.08, y0, 0, x + s * (w / 2 + 0.08) + 0.08, y1 + 0.1, 0.06, C.stoneLight);
    k.block(x - w / 2 - 0.16, y1, 0, x + w / 2 + 0.16, y1 + 0.16, 0.07, C.stoneLight);
  }
  if (head) {
    k.block(x - w / 2 - 0.2, y1 + 0.25, 0, x + w / 2 + 0.2, y1 + 0.45, 0.1, C.stoneShade);
    k.ledge(x - w / 2 - 0.3, x + w / 2 + 0.3, y1 + 0.45, steppedProfile([[0.14, 0.05], [0.2, 0.06]]), C.stone);
  }
}

/** Festoenpaneel: verdiept stenen veld met een hangende guirlande en twee rozetten. */
function festoon(x, [y0, y1], w) {
  k.mat('natuursteen');
  k.block(x - w / 2, y0, 0, x + w / 2, y1, 0.05, C.stoneShade);
  k.block(x - w / 2 + 0.08, y0 + 0.08, 0.05, x + w / 2 - 0.08, y1 - 0.08, 0.055, C.stoneDark, { skip: ['back'] });
  const yc = (y0 + y1) / 2;
  k.at({ x, y: yc + 0.22, roll: Math.PI }, () => k.arch(0, 0, w * 0.62, 0.26, 0.1, 0.05, 0.11, C.stoneLight, { n: 8 })); // guirlande
  for (const s of [-1, 1]) k.rod([x + s * w * 0.33, yc + 0.18, 0.05], [x + s * w * 0.33, yc + 0.18, 0.12], 0.08, C.stoneLight, { n: 6 });
}

/**
 * Vleugel-/zijgevel van `x0` tot `x1` met pilasters op `pils` (x) en traveeën `bays` [{x, stone, cellar}].
 * Muur in baksteen, `stone` = travee met zandstenen gevelvlak (middenrisaliet zijgevels).
 */
function bayWall(pils, bays, { capY = Y.cap, cellar = false, pilW = 1.2, skip = [], bext = 0 } = {}) {
  const x0 = pils[0] - pilW / 2, x1 = pils[pils.length - 1] + pilW / 2;
  // muurvlakken per kleur, met gaten voor de ramen
  const runs = [];
  for (const b of bays) {
    const last = runs[runs.length - 1];
    if (last && last.stone === b.stone) last.bays.push(b); else runs.push({ stone: b.stone, bays: [b] });
  }
  for (const r of runs) {
    const a = Math.max(x0, r.bays[0].x - BAY / 2), b = Math.min(x1, r.bays[r.bays.length - 1].x + BAY / 2);
    const holes = r.bays.flatMap((bb) => [rect(bb.x - 0.75, Y.w1[0], bb.x + 0.75, Y.w1[1]), rect(bb.x - 0.75, Y.w2[0], bb.x + 0.75, Y.w2[1])]);
    k.mat(r.stone ? 'natuursteen' : 'baksteen').slab(rect(r === runs[0] ? x0 : a, Y.water + 0.3, r === runs[runs.length - 1] ? x1 : b, Y.arch[0]), -WALL, 0, r.stone ? C.stone : C.brick, { holes });
  }
  for (const b of bays) {
    windowAt(b.x, Y.w1, 1.5, { rows: 3, surround: b.stone });
    windowAt(b.x, Y.w2, 1.5, { rows: 2, surround: b.stone });
    festoon(b.x, Y.panel, 1.65);
  }
  for (const x of pils) if (!skip.includes(x)) pilaster(x, pilW, Y.pil, capY);
  basement(x0 - bext, x1 + bext, { cellar: cellar ? bays.map((b) => [b.x, 1.4, 3.1, 1.1]) : [] });
}

/** Hoofdgestel (architraaf, fries, kroonlijst met tandlijst) langs x0..x1 op het muurvlak z = 0. */
function entablature(x0, x1, { dentils = true, ext = 0 } = {}) {
  k.mat('natuursteen');
  const e1 = ext ? 0.47 : 0;
  k.block(x0 - e1, Y.arch[0], -0.05, x1 + e1, Y.arch[1], 0.42, C.stone);
  k.ledge(x0 - e1, x1 + e1, Y.arch[1] - 0.08, rectProfile(0.47, 0.08), C.stoneShade, { ends: false });
  k.block(x0 - e1, Y.frieze[0], -0.05, x1 + e1, Y.frieze[1], 0.38, C.stoneLight);
  const xa = x0 - ext, xb = x1 + ext;
  k.ledge(xa, xb, Y.cor[0], steppedProfile([[0.44, 0.1], [0.52, 0.1], [0.58, 0.12]]), C.stone, { ends: false });
  if (dentils) for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.36) k.block(x, Y.cor[0] + 0.32, 0.4, x + 0.18, Y.cor[0] + 0.52, 0.66, C.stone, { skip: ['back', 'top'] });
  else k.ledge(xa, xb, Y.cor[0] + 0.32, rectProfile(0.66, 0.2), C.stoneShade, { ends: false });
  k.ledge(xa, xb, Y.cor[0] + 0.52, steppedProfile([[0.7, 0.08], [0.86, 0.22], [0.95, 0.18], [0.98, 0.2]]), C.stone, { ends: false });
}

/** Smeedijzeren lantaarn aan een arm (bordes, naast de deur). */
function lantern(x, y, z, { arm = 0.35 } = {}) {
  const prev = k.material;
  k.mat('ijzer');
  k.rod([x, y + 0.5, z], [x, y + 0.5, z + arm], 0.02, C.iron, { n: 6 });
  k.turned(x, y + 0.48, z + arm, [[0, 0.17], [0.14, 0.12], [0.26, 0.03], [0.36, 0.01]], C.iron, { n: 6 });
  k.turned(x, y, z + arm, [[0, 0.03], [0.06, 0.1], [0.08, 0.12]], C.iron, { n: 6 });
  k.mat('neon').turned(x, y + 0.08, z + arm, [[0, 0.11], [0.4, 0.16]], C.lamp, { n: 6 });
  k.mat(prev);
}

/** Balustrade (hardsteen) van xa tot xb op hoogte y0, op lijn z. */
function balustrade(xa, xb, y0, z, { h = 0.83, step = 0.27 } = {}) {
  k.mat('natuursteen');
  k.block(xa, y0, z - 0.2, xb, y0 + 0.14, z + 0.2, C.base);
  const n = Math.max(1, Math.round((xb - xa) / step));
  for (let i = 0; i < n; i++) {
    const x = xa + (xb - xa) * (i + 0.5) / n;
    k.turned(x, y0 + 0.14, z, [[0, 0.07], [0.12, 0.11], [0.3, 0.07], [0.45, 0.05], [0.52, 0.07], [0.55, 0.06]], C.base, { n: 6 });
  }
  k.block(xa, y0 + 0.69, z - 0.22, xb, y0 + h, z + 0.22, C.base);
}

// ═════════════════════════ de knoop: hele gebouw ═════════════════════════
k.node('stadhuis');
const wingPils = [18.55, 14.83, 11.11].map((x) => [x, -x]); // pilasters vleugels (x, gespiegeld)
const wingWin = [16.69, 12.97, 9.25];

// ── oostgevel (Grote Markt): twee vleugels van drie traveeën ──
k.mirror(0, (s) => {
  // s = +1 rechts (noord), −1 links; teken in x > 0 en spiegel
  bayWall([7.15, 11.11, 14.83, 18.55], wingWin.map((x) => ({ x, stone: false })).reverse(), { skip: [7.15], bext: 0.15 });
  entablature(7.15, W / 2, { ext: 0.98 });
});
void wingPils;

// ── middendeel achter de portiek: zandsteen, drie traveeën, deur in het midden ──
{
  const x0 = -7.15, x1 = 7.15;
  const holes = [rect(-5.52, Y.w1[0], -4.02, Y.w1[1]), rect(4.02, Y.w1[0], 5.52, Y.w1[1]), ...[-4.77, 0, 4.77].map((x) => rect(x - 0.78, Y.w2[0], x + 0.78, Y.w2[1]))];
  // deur met rondboog
  const door = [[-1.0, Y.bordes], [1.0, Y.bordes], [1.0, 8.6], ...k.roundTop(0, 8.6, 2.0, { n: 10, rise: 1.0 }).slice(1, -1).reverse(), [-1.0, 8.6]];
  holes.push(door.map(([x, y]) => [x, y]).reverse());
  k.mat('natuursteen').slab(rect(x0, Y.bordes - 0.3, x1, Y.arch[0]), -WALL, 0, C.porch, { holes }); // in de schaduw van de portiek
  for (const x of [-4.77, 4.77]) windowAt(x, Y.w1, 1.5, { rows: 3, surround: true, head: true });
  for (const x of [-4.77, 0, 4.77]) windowAt(x, Y.w2, 1.56, { rows: 2, surround: true });
  for (const x of [-4.77, 4.77]) festoon(x, [9.75, 10.6], 1.7);
  // deur: groene dubbele paneeldeur met bovenlicht, stenen omlijsting met sluitsteen, adelaar erboven
  k.mat('schrijnwerk');
  k.block(-0.95, Y.bordes, -0.2, -0.02, 8.4, -0.12, C.door);
  k.block(0.02, Y.bordes, -0.2, 0.95, 8.4, -0.12, C.door);
  for (const s of [-1, 1]) for (const [a, b] of [[4.3, 6.1], [6.4, 8.1]]) k.block(s * 0.2, a, -0.12, s * 0.8, b, -0.09, '24392d');
  k.mat('glas').slab(k.roundTop(0, 8.45, 1.9, { n: 10, rise: 0.95 }).concat([[-0.95, 8.45]]), -0.2, -0.18, C.glass, { sides: false });
  k.mat('natuursteen');
  k.at({ y: 8.6 }, () => k.arch(0, 0, 2.3, 1.15, 0.28, 0, 0.12, C.stoneLight, { n: 12 }));
  for (const s of [-1, 1]) k.block(s * 1.0, Y.bordes, 0, s * 1.3, 8.6, 0.12, C.stoneLight);
  k.block(-0.18, 9.62, 0, 0.18, 10.0, 0.2, C.stoneShade); // sluitsteen
  // adelaar/ornament boven de deur (Commons 120739916): vlak reliëf met gespreide vleugels
  k.slab([[-1.1, 10.2], [-0.4, 10.05], [0, 9.9], [0.4, 10.05], [1.1, 10.2], [0.7, 10.65], [0.25, 10.5], [0, 10.85], [-0.25, 10.5], [-0.7, 10.65]], 0.0, 0.1, C.stoneLight);
  for (const x of [-7.15, -2.38, 2.38, 7.15]) pilaster(x, 1.25, Y.pil, [15.8, 17.4], 0, 0.2); // pilasters achter de zuilen (hoge orde)
  // fries en architraaf achter de portiek (doorlopend van de vleugels)
  k.block(x0, Y.arch[0], -0.05, x1, Y.col[1], 0.32, C.stone);
  for (const s of [-1, 1]) lantern(s * 5.6, 7.6, 0.0, { arm: 0.3 });
}

// ── bordes: souterrain met drie rondboogdeuren, balustrade tussen de zuilsokkels, twee trappen langs de gevel ──
{
  k.mat('natuursteen');
  const bx = 7.85; // halve breedte bordes (tot buiten de hoekzuilen)
  const doors = [-4.77, 0, 4.77].map((x) => [[x - 0.85, 0], [x + 0.85, 0], [x + 0.85, 2.2], ...k.roundTop(x, 2.2, 1.7, { n: 10, rise: 0.85 }).slice(1, -1).reverse(), [x - 0.85, 2.2]].reverse());
  k.at({ z: PORT }, () => k.slab(rect(-bx, Y.foot, bx, Y.bordes), -PORT, 0, C.base, { holes: doors }));
  k.block(-bx, Y.bordes, 0, bx, Y.bordes + 0.02, PORT, C.baseDark, { skip: ['bottom'] }); // vloer
  for (let y = 0.62; y < Y.bordes - 0.3; y += 0.62) k.block(-bx, y - 0.025, PORT, bx, y + 0.025, PORT + 0.004, C.joint, { skip: ['back', 'bottom', 'top', 'left', 'right'] });
  for (const x of [-4.77, 0, 4.77]) {
    k.at({ x, y: 2.2, z: PORT }, () => k.arch(0, 0, 1.9, 0.95, 0.22, 0, 0.06, C.baseDark, { n: 10 }));
    k.mat('schrijnwerk').block(x - 0.85, 0, PORT - 0.3, x + 0.85, 3.05, PORT - 0.25, '2a2622');
    k.mat('natuursteen');
  }
  // sokkels onder de zuilen, balustrade ertussen en aan de zijkanten
  for (const x of colX) k.block(x - 0.9, Y.bordes, colZ - 0.9, x + 0.9, Y.col[0], colZ + 0.9, C.base);
  for (let i = 0; i < 3; i++) balustrade(colX[i] + 0.9, colX[i + 1] - 0.9, Y.bordes, colZ);
  // lantaarns aan de voorkant van de sokkels (Commons 120739916)
  for (const x of colX) lantern(x, 2.85, PORT, { arm: 0.15 });
  // trappen: 22 treden van 17,9 cm langs de gevel, voet bij |x| = 13,8, bovenaan het bordes (|x| = 7,85)
  k.mirror(0, () => {
    // footprint: treden tot |x| = 13,45 (s = 5,69 m vanaf de hoek), ronde sokkel ⌀ 1,1 m op (12,75; 3,5) aan de voet van de trapwang
    const n = 22, xTop = bx, xFoot = 13.45, run = (xFoot - xTop) / n, rise = Y.bordes / n, tz = 2.8, xn = 12.75;
    for (let i = 0; i < n; i++) {
      const xa = xTop + i * run, ya = Y.bordes - i * rise;
      k.block(xa, Y.foot, 0.15, xa + run, ya, tz, i % 2 ? C.base : '7f766b', { skip: ['back', 'bottom'] });
    }
    // trapwang (borstwering) met schuine afdekking, ronde sokkel met lantaarn aan de voet
    const wall = [[xTop, Y.foot], [xn, Y.foot], [xn, 1.25], [xTop + 0.6, Y.bordes + 0.95], [xTop, Y.bordes + 0.95]];
    k.at({ z: tz }, () => k.slab(wall, 0, 0.42, C.base));
    // ledgeAlong legt het profiel links van de looprichting (lokaal +y): van boven naar beneden lopen, anders hangt de
    // afdekking in de trapwang en ligt zijn onderkant precies op de schuine bovenkant (z-fighting, F8 2026-12-20)
    k.at({ z: tz - 0.02 }, () => k.ledgeAlong(xTop + 0.6, Y.bordes + 0.95, xn, 1.25, rectProfile(0.46, 0.1), C.baseDark));
    k.block(xTop, Y.bordes + 0.95, tz - 0.02, xTop + 0.6, Y.bordes + 1.05, tz + 0.44, C.baseDark, { skip: ['bottom'] }); // vlakke afdekking bovenaan
    k.turned(xn, Y.foot, 3.48, [[0, 0.55], [1.55, 0.55], [1.6, 0.6], [1.75, 0.6], [1.8, 0.45], [1.95, 0.4]], C.base, { n: 12 }); // ronde sokkel (footprint)
    lantern(xn, 1.95, 3.48, { arm: 0.0 });
  });
}

// ── portiek: vier korinthische zuilen, hoofdgestel met MDCCCX, fronton met klok ──
{
  k.mat('natuursteen');
  for (const x of colX) {
    k.turned(x, Y.col[0], colZ, [[0, 0.86], [0.12, 0.86], [0.12, 0.8], [0.25, 0.82], [0.4, 0.74], [0.45, 0.72]], C.stoneShade, { n: 14 }); // basis
    k.turned(x, Y.col[0] + 0.45, colZ, [[0, 0.72], [3.5, 0.72], [7.0, 0.69], [10.55, 0.62], [10.65, 0.66], [10.75, 0.62]], C.stone, { n: 16 }); // schacht met entasis
    const cy = 15.8;
    k.turned(x, cy, colZ, [[0, 0.64], [0.5, 0.72], [1.0, 0.8], [1.3, 0.86]], C.cap, { n: 12 }); // klok
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.block(x + Math.cos(a) * 0.68 - 0.13, cy + 0.08, colZ + Math.sin(a) * 0.68 - 0.13, x + Math.cos(a) * 0.68 + 0.13, cy + 0.62, colZ + Math.sin(a) * 0.68 + 0.13, C.cap); } // acanthus
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.rod([x + dx * 0.78, cy + 1.25, colZ + dz * 0.6], [x + dx * 0.78, cy + 1.25, colZ + dz * 0.8], 0.15, C.cap, { n: 6 });
    k.block(x - 1.0, cy + 1.38, colZ - 1.0, x + 1.0, Y.col[1], colZ + 1.0, C.stone); // abacus
  }
  const ex = 7.95, ez = PORT; // hoofdgestel portiek: tot de buitenkant van de hoekzuilen
  k.block(-ex, Y.col[1], 0.3, ex, 18.0, ez - 0.1, C.stone); // architraaf
  k.block(-ex, Y.col[1], ez - 0.14, ex, 17.62, ez - 0.06, C.stoneShade, { skip: ['back'] });
  k.block(-ex, 18.0, 0.3, ex, 19.2, ez, C.stoneLight); // fries
  k.mat('ijzer').sign('MDCCCX', 0, 18.28, ez, { font: playfair, fit: 5.4, depth: 0.03, colour: C.gold, tracking: 0.25 });
  k.mat('natuursteen');
  const corProf = steppedProfile([[0.08, 0.08], [0.2, 0.12], [0.3, 0.1], [0.55, 0.22], [0.65, 0.18]]);
  k.ledge(-ex - 0.65, ex + 0.65, 19.2, corProf.map(([z, y]) => [z + ez, y]), C.stone, { ends: false });
  for (let x = -ex + 0.1; x < ex - 0.1; x += 0.36) k.block(x, 19.42, ez, x + 0.18, 19.6, ez + 0.28, C.stone, { skip: ['back', 'top'] }); // tandlijst
  for (const s of [-1, 1]) { // zijkanten van het hoofdgestel, kroonlijst om de hoek
    k.at({ x: s * ex, z: ez / 2, yaw: s * Math.PI / 2 }, () => k.ledge(-ez / 2 - (s < 0 ? 0.65 : 0), ez / 2 + (s > 0 ? 0.65 : 0), 19.2, corProf, C.stone, { ends: false }));
  }
  // fronton: timpaan, schuine kroonlijsten, klok in een omlijst oculus
  const fx = ex + 0.65, base = 19.9, apex = Y.apex;
  k.slab([[-fx, base], [fx, base], [0, apex - 0.5]], 0.3, ez - 0.2, C.stoneLight);
  k.slab([[-fx + 0.4, base], [fx - 0.4, base], [0, apex - 0.75]], ez - 0.2, ez - 0.12, C.stone);
  const rake = steppedProfile([[0.12, 0.1], [0.26, 0.12], [0.38, 0.16], [0.44, 0.12]]);
  const L = Math.hypot(fx, apex - 0.5 - base);
  const rk = rake.map(([z, y]) => [z + ez - 0.3, y]);
  void L;
  k.ledgeAlong(-fx - 0.2, base - 0.09, 0, apex - 0.5, rk, C.stone);
  k.ledgeAlong(0, apex - 0.5, fx + 0.2, base - 0.09, rk, C.stone);
  const cyc = 21.35, czc = ez - 0.1;
  k.rod([0, cyc, czc - 0.1], [0, cyc, czc + 0.12], 1.02, C.stoneShade, { n: 20 }); // omlijsting
  k.rod([0, cyc, czc], [0, cyc, czc + 0.16], 0.8, C.clock, { n: 20 }); // wijzerplaat
  k.mat('ijzer');
  k.rod([0, cyc, czc + 0.17], [0, cyc, czc + 0.2], 0.72, C.gold, { n: 20, caps: false });
  k.block(-0.03, cyc, czc + 0.18, 0.03, cyc + 0.55, czc + 0.21, C.iron); // wijzers
  k.block(0, cyc - 0.025, czc + 0.18, 0.42, cyc + 0.025, czc + 0.21, C.iron);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.block(Math.cos(a) * 0.68 - 0.03, cyc + Math.sin(a) * 0.68 - 0.03, czc + 0.16, Math.cos(a) * 0.68 + 0.03, cyc + Math.sin(a) * 0.68 + 0.03, czc + 0.2, C.iron); }
  k.mat('natuursteen');
  for (const s of [-1, 1]) k.slab([[s * 1.0, 20.2], [s * 2.6, 20.05], [s * 2.2, 20.6], [s * 1.25, 21.0]], ez - 0.12, ez - 0.02, C.stoneLight); // loofwerk naast de klok
  k.slab([[-0.5, 22.25], [0.5, 22.25], [0.3, 22.75], [-0.3, 22.75]], ez - 0.12, ez, C.stoneLight); // kuif
}

// ── zijgevels (noord en zuid): acht traveeën, middelste vier met zandstenen gevelvlak, kelderramen ──
for (const s of [-1, 1]) {
  k.at({ x: s * W / 2, z: -D / 2, yaw: s * Math.PI / 2 }, () => {
    const L = D, pils = Array.from({ length: 9 }, (_, i) => -L / 2 + 0.6 + i * ((L - 1.2) / 8));
    const bays = Array.from({ length: 8 }, (_, i) => ({ x: (pils[i] + pils[i + 1]) / 2, stone: i >= 2 && i <= 5 }));
    bayWall(pils, bays, { cellar: true });
    entablature(-L / 2, L / 2, { dentils: false });
  });
}
// ── westgevel (Waagplein): als de oostgevel zonder portiek; midden drie traveeën in zandsteen ──
k.at({ z: -D, yaw: Math.PI }, () => {
  const pils = [-18.55, -14.83, -11.11, -7.15, -2.38, 2.38, 7.15, 11.11, 14.83, 18.55];
  const bays = [];
  for (let i = 0; i < pils.length - 1; i++) bays.push({ x: (pils[i] + pils[i + 1]) / 2, stone: i >= 3 && i <= 5 });
  bayWall(pils, bays, { cellar: true, bext: 0.15 });
  entablature(-W / 2, W / 2, { dentils: false, ext: 0.98 });
});

// ── dak: schilddak rondom (leien) met plat middendeel (luchtfoto), dak van de portiek, schoorstenen, koepeltje ──
{
  k.mat('dak');
  const e = Y.eave, t = Y.top, o = 0.35; // dakvoet iets binnen de kroonlijstrand
  const P = [[-W / 2 - o, e, o], [W / 2 + o, e, o], [W / 2 + o, e, -D - o], [-W / 2 - o, e, -D - o]];
  const Q = [[-W / 2 + RISE, t, -RISE], [W / 2 - RISE, t, -RISE], [W / 2 - RISE, t, -D + RISE], [-W / 2 + RISE, t, -D + RISE]];
  const pts = [...P, ...Q];
  k.add(pts, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], C.slate);
  k.add(Q, [[0, 1, 2, 3]], C.flat);
  k.add(P, [[0, 1, 2, 3].reverse()], C.flat); // onderkant (van onder door de kroonlijst zichtbaar)
  // dak boven de portiek: zadeldak van het fronton tot in het hoofddak
  const fx = 8.6, ez = PORT + 0.1, apex = Y.apex - 0.45, zb = -RISE - 0.5;
  k.add([[-fx, 19.95, ez], [0, apex, ez], [0, apex, zb], [-fx, 19.95, zb]], [[0, 1, 2, 3]], C.slate);
  k.add([[fx, 19.95, ez], [0, apex, ez], [0, apex, zb], [fx, 19.95, zb]], [[0, 1, 2, 3].reverse()], C.slate);
  k.block(-0.12, apex - 0.05, zb, 0.12, apex + 0.1, ez, C.lead); // nokvorst
  // schoorstenen: twee aan de voorzijde (Commons 120739916: x ≈ ±10,9), twee aan de achterzijde
  for (const [x, z] of [[-10.9, -RISE + 0.6], [10.9, -RISE + 0.6], [-10.9, -D + RISE - 0.6], [10.9, -D + RISE - 0.6]]) {
    k.mat('baksteen').block(x - 0.78, 21.5, z - 0.55, x + 0.78, 25.0, z + 0.55, C.chimney);
    k.mat('natuursteen').block(x - 0.92, 25.0, z - 0.7, x + 0.92, 25.25, z + 0.7, C.stoneShade);
    k.mat('dak').block(x - 0.7, 25.25, z - 0.5, x + 0.7, 25.4, z + 0.5, C.lead);
  }
  // dakkapellen op de zijschilden (Mapillary 539237960545714)
  for (const s of [-1, 1]) for (const zc of [-D / 2 - 4, -D / 2 + 4]) {
    k.at({ x: s * (W / 2 - 2.0), y: e + 1.6, z: zc, yaw: s * Math.PI / 2 }, () => {
      k.mat('schrijnwerk').block(-0.75, 0, -1.2, 0.75, 1.5, 0, C.frame);
      k.pane(0, 0.1, 1.35, 1.2, { cols: 2, rows: 2, colour: C.frame, frame: 0.08, z: 0.02 });
      k.mat('dak').add([[-0.9, 1.5, 0.1], [0.9, 1.5, 0.1], [0, 2.05, 0.1], [0, 2.05, -1.3], [-0.9, 1.5, -1.3], [0.9, 1.5, -1.3]], [[0, 2, 3, 4], [1, 5, 3, 2], [0, 1, 2]], C.slate);
    });
  }
  // koepeltje met windvaan op de top van het fronton (Commons 120739916: tot ≈ 28,5 m)
  const vx = 0, vz = PORT - 0.9, vy = Y.apex - 0.35;
  k.mat('dak').turned(vx, vy, vz, [[0, 0.62], [0.35, 0.62], [0.4, 0.5], [0.75, 0.5], [0.8, 0.58], [0.9, 0.58], [1.2, 0.4], [1.4, 0.15], [1.5, 0.06]], C.lead, { n: 8 });
  k.mat('ijzer');
  k.rod([vx, vy + 1.4, vz], [vx, 28.4, vz], 0.045, C.iron, { n: 6 });
  for (const yb of [25.6, 26.4]) k.turned(vx, yb, vz, [[0, 0.02], [0.08, 0.1], [0.16, 0.02]], C.gold, { n: 6 });
  k.rod([vx - 0.55, 26.0, vz], [vx + 0.55, 26.0, vz], 0.025, C.iron, { n: 5 });
  k.rod([vx, 26.0, vz - 0.55], [vx, 26.0, vz + 0.55], 0.025, C.iron, { n: 5 });
  k.slab([[0.05, 27.1], [0.95, 27.15], [0.85, 27.45], [0.95, 27.75], [0.05, 27.7]], vz - 0.015, vz + 0.015, C.gold); // vaan
  // vlaggenmasten op het dak (Commons 120739916)
  for (const x of [-6.4, 6.4]) k.rod([x, t, -RISE - 1], [x, 29.5, -RISE - 1], 0.04, 'cfd2d4', { n: 5 });
}

const res = save('stadhuis', k, [{ knoop: 'stadhuis', bag: STADHUIS_ID, gevel: pl }], { bron: 'docs/panden/stadhuis.md' });
// botsvlak van bordes (zuilsokkels ±8,2 m, voorkant 5,0 m) en trappen met de ronde sokkels: de OSM-footprint is hier
// smaller (portiek ±7,2 m); world.js voegt dit vlak toe (lib/panden.js botsingPolygons)
{
  const file = path.resolve(import.meta.dirname, '../../public/models/placements.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const half = [[13.45, 0], [13.45, 3.25], [13.3, 4.05], [12.2, 4.05], [12.2, 3.25], [8.2, 3.25], [8.2, 5.0]];
  const ring = [...half, ...half.slice().reverse().map(([x, z]) => [-x, z])];
  doc.panden.find((p) => p.naam === 'stadhuis').delen[0].botsing = [ring];
  fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
}
console.log(`noord = ${sideN > 0 ? 'rechts (+x)' : 'links (−x)'}; gevel ${W.toFixed(2)} m, richting ${pl.richting}°, anker ${pl.anker}`);
void res; void curveProfile;
