// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Groninger Museum (1994; Alessandro Mendini met Philippe Starck, Michele de Lucchi en Coop Himmelb(l)au), in het
// Verbindingskanaal. Bakken: node scripts/bake/groninger-museum.mjs → public/models/groninger-museum.glb + placements.json.
// Bronnen en maten: docs/panden/groninger-museum.md.
//
// Landmark-footprint 'museum' (OSM). Het model volgt dezelfde indeling als de handgemaakte versie in
// src/landmarks-south.js (museum(); die blijft de botsing (museumSolids), de vrije passage en het water bepalen):
// lokaal frame op de georiënteerde bbox van de footprint, u west → oost (139,5 m), v noord → zuid (46,8 m).
// Modelassen: x = u, z = v (de "straatkant" is de zuidkant, naar het Hoofdstation), y = 0 op straatpeil.
import fs from 'node:fs';
import path from 'node:path';
import { createKit, polygonNormal } from './kit.mjs';
import { save } from './pandData.mjs';
import { unpackCity } from '../../src/lib/cityPack.js';
import { bearingFromNormal } from '../../src/lib/panden.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const city = unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
const rings = city.buildings.filter((b) => b.landmark === 'museum');
if (!rings.length) throw new Error('landmark museum niet in public/city.json');
const lm = rings.reduce((a, b) => (bboxArea(b.footprint) > bboxArea(a.footprint) ? b : a));
function bboxArea(r) { const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)); }

// ───────── frame: zelfde als frame(largest(rings), 'east') in src/landmarks-south.js ─────────
function orientedBox(ring) { // = src/geometry.js orientedBox(ring, { longest: true })
  let best = 0, theta = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const dx = ring[i + 1][0] - ring[i][0], dz = ring[i + 1][1] - ring[i][1], len = Math.hypot(dx, dz);
    if (len > best) { best = len; theta = Math.atan2(dz, dx); }
  }
  const c = Math.cos(theta), s = Math.sin(theta);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const [x, z] of ring) { const u = x * c + z * s, v = -x * s + z * c; minU = Math.min(minU, u); maxU = Math.max(maxU, u); minV = Math.min(minV, v); maxV = Math.max(maxV, v); }
  const cu = (minU + maxU) / 2, cv = (minV + maxV) / 2;
  const box = { theta, cx: cu * c - cv * s, cz: cu * s + cv * c, length: maxU - minU, width: maxV - minV };
  if (box.width > box.length) { box.theta += Math.PI / 2; [box.length, box.width] = [box.width, box.length]; }
  return box;
}
const ob = orientedBox(lm.footprint);
let theta = ob.theta;
if (Math.cos(theta) < 0) theta += Math.PI; // 'east': lokale +x naar het oosten
const REF = { L: 139.5, W: 46.8 };
const su = ob.length / REF.L, sv = ob.width / REF.W;
// lokale +x → (cos θ, sin θ), lokale +z (= v) → (−sin θ, cos θ): de normaal van de "voorkant" (+z) wijst naar het zuiden
const normaal = [-Math.sin(theta), Math.cos(theta)];
const gevel = { anker: [Math.round(ob.cx * 1000) / 1000, Math.round(ob.cz * 1000) / 1000], richting: bearingFromNormal(normaal), breedte: Math.round(ob.length * 1000) / 1000 };

const k = createKit();
const WATER_Y = -2.1; // wanden lopen door tot in het kanaal (WATER = -2)

// kleuren uit de Commons-foto's (zie doc): pastel, niet verzadigd
const C = {
  brick: '7a3b30', brickDark: '64302a', plinth: 'a8a49b', concrete: 'd9d6cf',
  silver: 'c6cacf', silverJoint: '8d9399', vase: 'e9e9e6',
  gold: 'c9a41e', goldJoint: '9c7d12', pinnacle: '2f56a8',
  lilac: 'c4aab5', lilacBand: 'a88f9c', mint: 'bdd5c3', mintDot: '3aa3a0', aqua: '86b8b7', aquaDark: '5f9796',
  turq: '4fb2ab', blue: '2b5cb0', green: '3d9a5c',
  frame: 'e8ece9', glass: '2a3a44', glassDark: '1d262c',
  mosaic: ['e7893a', '2f6fb8', '3aa3a0', 'f2efe6', 'e8c34a', '7aa7d6', 'd9573a'],
  coopWhite: 'ecebe6', coopGrey: '9ea4a8', coopSteel: '5d6870', coopRed: 'c23a2c', coopBlack: '23272a',
  flag: '2f8f4e',
};

// ───────── hulpjes in lokale meters (u, v) ─────────
const X = (u) => u * su, Z = (v) => v * sv;
/** As-uitgelijnd blok u0..u1, v0..v1, y0..y1. */
const blk = (u0, u1, v0, v1, y0, y1, colour, opts) => k.block(X(u0), y0, Z(v0), X(u1), y1, Z(v1), colour, opts);
/** Euler 'XYZ' zoals three.js (Rx·Ry·Rz) om het punt c. */
function rotXYZ(p, [rx, ry, rz]) {
  let [x, y, z] = p;
  let c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(rx); s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c];
  return [x, y, z];
}
/** Prisma: profiel [[a, y], ...] (convex) in het a-y-vlak, `depth` diep langs z, gedraaid en verschoven (zoals een three-mesh). */
function prism(pts, depth, pos, rot, colour) {
  const n = pts.length, P = [];
  for (const zz of [-depth / 2, depth / 2]) for (const [a, y] of pts) P.push(rotXYZ([a, y, zz], rot).map((v, i) => v + pos[i]));
  const back = [...Array(n).keys()].reverse(), front = [...Array(n).keys()].map((i) => i + n);
  const faces = [back, front];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; faces.push([i, j, j + n, i + n]); }
  // draairichting: profiel tegen de klok in → voorkant naar +z
  let A = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
  k.add(P, A > 0 ? faces : faces.map((f) => [...f].reverse()), colour);
}
/** Doos w × h × d met midden-onder (u, y, v), gedraaid (rx, ry, rz) om het midden, zoals tilt() in landmarks-south.js. */
const tilt = (w, h, d, colour, u, y, v, rx, ry, rz) => prism([[-w * su / 2, -h / 2], [w * su / 2, -h / 2], [w * su / 2, h / 2], [-w * su / 2, h / 2]], d * sv, [X(u), y + h / 2, Z(v)], [rx, ry, rz], colour);
/** Wig zoals wedge() in landmarks-south.js: profiel [u, y] (u geschaald), diepte langs v. */
const wedge = (colour, pts, depth, u, y, v, rx, ry, rz) => prism(pts.map(([a, b]) => [a * su, b]), depth * sv, [X(u), y, Z(v)], [rx, ry, rz], colour);
/** Vlak vierhoek met de normaal naar `want` (draairichting wordt zo nodig omgekeerd). */
function quad(pts, want, colour) {
  const n = polygonNormal(pts);
  k.add(pts, [n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]], colour);
}
/** Venster met kozijn in een gevel langs u op v = vf (naar +z als dir = 1, naar −z als dir = −1). */
function windowU(u, vf, dir, y0, y1, w, { cols = 3, rows = 2 } = {}) {
  k.at({ x: X(u), z: Z(vf), yaw: dir > 0 ? 0 : Math.PI }, () => k.pane(0, y0, y1, w, { cols, rows, colour: C.frame, frame: 0.1, bar: 0.05, z: 0.03, depth: 0.1, glass: C.glass }));
}

k.node('museum');

// ═════ West: De Lucchi (baksteen, getaluden wanden) + Starck (zilveren trommel met vazen) ═════
{
  const u0 = -69.4, u1 = -38.1, v0 = -15.6, v1 = 15.7, top = 6.5, inset = 1.1;
  k.mat('natuursteen');
  blk(u0 - 0.15, u1 + 0.15, v0 - 0.15, v1 + 0.15, WATER_Y, 0.25, C.plinth); // betonnen voet op de waterlijn
  // getaluden baksteenwanden: onder op de bbox, boven 1,1 m terug (Commons 2015-03-22 positie2, 2014-06-14)
  k.mat('baksteen');
  const b0 = [[X(u0), Z(v0)], [X(u1), Z(v0)], [X(u1), Z(v1)], [X(u0), Z(v1)]];
  const b1 = [[X(u0 + inset), Z(v0 + inset)], [X(u1 - inset), Z(v0 + inset)], [X(u1 - inset), Z(v1 - inset)], [X(u0 + inset), Z(v1 - inset)]];
  const P = [...b0.map(([x, z]) => [x, 0.25, z]), ...b1.map(([x, z]) => [x, top, z])];
  k.add(P, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], C.brick);
  // dakrand (beton) en de glazen band onder de trommel
  k.mat('natuursteen');
  for (const [a, b, c, d] of [[u0 + inset, u1 - inset, v0 + inset, v0 + inset + 0.3], [u0 + inset, u1 - inset, v1 - inset - 0.3, v1 - inset], [u0 + inset, u0 + inset + 0.3, v0 + inset, v1 - inset], [u1 - inset - 0.3, u1 - inset, v0 + inset, v1 - inset]]) blk(a, b, c, d, top, top + 1.0, C.concrete);
  // deur in het midden van de noordwand (Commons 2014-06-14) en twee trappen langs de wand naar het dak
  k.mat('schrijnwerk');
  blk(-55.1, -52.3, v0 - 0.12, v0 + 0.3, 0.25, 2.6, C.glassDark);
  k.mat('natuursteen');
  for (const s of [-1, 1]) { // trap: van het steigertje (midden) schuin omhoog naar de dakhoeken
    const ua = -53.7 + s * 2.2, ub = -53.7 + s * 13.5;
    const pts = [[X(ua), 0.3, Z(v0 - 0.2)], [X(ub), top + 0.9, Z(v0 - 0.2)], [X(ub), top + 0.9, Z(v0 - 1.9)], [X(ua), 0.3, Z(v0 - 1.9)]];
    const under = pts.map(([x, y, z]) => [x, y - 0.45, z]);
    k.add([...pts, ...under], s > 0 ? [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [3, 2, 6, 7], [1, 5, 6, 2]] : [[3, 2, 1, 0], [4, 5, 6, 7], [1, 5, 4, 0], [7, 6, 2, 3], [2, 6, 5, 1]], C.concrete);
    k.mat('ijzer');
    for (const vz of [v0 - 0.25, v0 - 1.85]) {
      k.rod([X(ua), 1.4, Z(vz)], [X(ub), top + 2.0, Z(vz)], 0.04, C.silver, { n: 6 });
      for (let t = 0; t <= 1.001; t += 0.25) { const uu = ua + (ub - ua) * t, yy = 0.3 + (top + 0.6) * t; k.rod([X(uu), yy, Z(vz)], [X(uu), yy + 1.1, Z(vz)], 0.03, C.silver, { n: 6 }); }
    }
    k.mat('natuursteen');
  }
  blk(-56.5, -50.9, v0 - 4.5, v0 - 0.2, -0.1, 0.3, C.concrete); // steiger/bordes voor de deur
  // Starck: zilveren aluminium trommel (panelen met voegen), rij witte vazen bovenaan, glazen band eronder
  const uc = -53.7, R = 14.3 * Math.min(su, sv), y0 = 7.4, y1 = 16.6;
  k.mat('glas');
  k.turned(X(uc), 6.5, 0, [[0, R - 0.8], [0.9, R - 0.8]], C.glassDark, { n: 48 });
  k.mat('ijzer');
  k.turned(X(uc), y0, 0, [[0, R], [y1 - y0, R]], C.silver, { n: 64 });
  k.turned(X(uc), y0 + 4.5, 0, [[0, R + 0.04], [0.06, R + 0.04]], C.silverJoint, { n: 64 }); // horizontale voeg
  const N = 40;
  for (let i = 0; i < N; i++) { // verticale voegen tussen de panelen (≈ 2,2 m)
    const a = (i / N) * Math.PI * 2, x = X(uc) + Math.cos(a) * (R + 0.02), z = Math.sin(a) * (R + 0.02);
    k.box(x, (y0 + y1) / 2, z, 0.06, y1 - y0, 0.05, C.silverJoint, { yaw: -a });
  }
  k.mat('pleister');
  for (let i = 0; i < N; i++) { // vazen (half uit de wand), midden in elk paneel, bovenste paneelrij
    const a = ((i + 0.5) / N) * Math.PI * 2, x = X(uc) + Math.cos(a) * (R + 0.02), z = Math.sin(a) * (R + 0.02);
    k.turned(x, y0 + 6.0, z, [[0, 0.22], [0.75, 0.3], [1.0, 0.16], [1.35, 0.2]], C.vase, { n: 8 });
  }
  // het kleurige windvaan-beeld op het dak (Gouwenaar 2008): paal, bol, gele en grijze vlakken
  k.mat('ijzer');
  k.rod([X(uc) + 3, y1, -2], [X(uc) + 3, y1 + 5.2, -2], 0.08, 'dcdcd8');
  k.turned(X(uc) + 3, y1 + 5.2, -2, [[0, 0.1], [0.25, 0.42], [0.6, 0.48], [0.95, 0.42], [1.2, 0.1]], '6fb3a8', { n: 10 });
  k.mat('pleister');
  prism([[0, 0], [-1.9, 2.4], [-0.6, 3.4], [0, 3.6]], 0.05, [X(uc) + 3, y1 + 1.6, -2], [0, 0.4, 0], C.gold);
  prism([[0, 0.3], [-1.5, 2.8], [0, 2.6]], 0.05, [X(uc) + 3, y1 + 1.7, -1.95], [0, 0.9, 0], 'a9a3ad');
  prism([[0, 0], [0.6, 1.8], [0, 3.4]], 0.05, [X(uc) + 3.05, y1 + 1.6, -2], [0, -0.3, 0], 'bfe0c8');
}

// ═════ Gang naar de passage, turquoise trappentoren, luchtbrug over het fietspad ═════
k.mat('pleister');
blk(-37.9, -24.5, -1.6, 1.6, WATER_Y, 4.2, C.green);
k.mat('glas'); blk(-38.0, -24.4, -1.7, 1.7, 2.0, 3.1, C.glassDark);
k.mat('pleister');
k.turned(X(-22.8), WATER_Y, 0, [[0, 2.7], [12.1, 2.7]], C.turq, { n: 24 });
k.turned(X(-22.8), 10, 0, [[0, 2.9], [0.5, 2.9]], C.aquaDark, { n: 24 });
blk(-22, -12, -4.6, 4.6, 5.6, 9.4, C.blue);
k.mat('glas'); blk(-22.1, -11.9, -4.7, 4.7, 6.6, 8.0, C.glassDark);
k.mat('pleister'); blk(-22, -12, -4.8, 4.8, 9.4, 9.8, C.green);

// ═════ Westvleugels naast de passage (lila, Commons 2015-08-03) ═════
for (const [v0, v1, band] of [[-23.0, -10.6, C.lilacBand], [10.7, 23.0, C.lilacBand]]) {
  k.mat('pleister');
  blk(-27.6, -19.8, v0, v1, WATER_Y, 2.4, C.aqua); // blauwgroene voet op het water
  blk(-27.6, -19.8, v0, v1, 2.4, 7, C.lilac);
  blk(-27.8, -19.6, v0 - 0.2, v1 + 0.2, 7, 7.6, band);
  const vf = v0 < 0 ? v0 : v1, dir = v0 < 0 ? -1 : 1;
  for (const u of [-25.9, -21.5]) windowU(u, vf, dir, 3.4, 5.6, 1.6, { cols: 2, rows: 2 });
}

// ═════ Midden: Mendini. Gouden toren, mintgroene paviljoens op een blauwgroene voet, entreehal ═════
{
  const tu0 = -2, tu1 = 10, tv0 = -4.6, tv1 = 3.9, TH = 30;
  k.mat('steenplaat'); // gelamineerde goudgele tegelpanelen: de steenplaat-shader tekent de voegen
  blk(tu0, tu1, tv0, tv1, 0, TH, C.gold);
  k.mat('natuursteen');
  blk(tu0 - 0.25, tu1 + 0.25, tv0 - 0.25, tv1 + 0.25, TH, TH + 0.5, C.goldJoint);
  k.mat('ijzer'); // blauwe pinakels op de hoeken en de vlaggenmast (Commons 2015-03-22)
  for (const [u, v] of [[tu0, tv0], [tu1, tv0], [tu1, tv1], [tu0, tv1]]) k.turned(X(u), TH + 0.5, Z(v), [[0, 0.22], [0.4, 0.2], [3.2, 0.02]], C.pinnacle, { n: 8 });
  k.rod([X(4), TH + 0.5, Z(-0.3)], [X(4), TH + 7, Z(-0.3)], 0.06, 'e6e6e2');
  k.mat('pleister');
  k.box(X(4) + 0.8, TH + 6.2, Z(-0.3), 1.5, 1.0, 0.03, C.flag);
  // twee paviljoens naast de toren: mintgroen pleister met turquoise tegelstipjes, blauwgroene voet met boogjes
  for (const [v0, v1, h] of [[-23.0, tv0, 10], [tv1, 23.0, 8]]) {
    k.mat('pleister');
    blk(-12.2, 15.0, v0, v1, WATER_Y, 2.6, C.aqua);
    blk(-12.2, 15.0, v0, v1, 2.6, h, C.mint);
    blk(-12.35, 15.15, v0 - 0.15, v1 + 0.15, h - 0.35, h, 'e6ede7'); // dakrand
    const vf = v0 < 0 ? v0 : v1, dir = v0 < 0 ? -1 : 1;
    for (let u = -10.5; u <= 13.6; u += 1.6) for (let y = 3.4; y < h - 0.8; y += 1.4) { // tegelstipjes
      if (Math.abs(((u + 10.5) / 1.6) % 2 - (y > 6 ? 1 : 0)) > 0.5) continue;
      blk(u, u + 0.28, vf + dir * 0.02 - (dir > 0 ? 0 : 0.04), vf + dir * 0.04 + (dir > 0 ? 0.02 : 0), y, y + 0.28, C.mintDot);
    }
    for (const u of [-7.5, -3.2, 1.1, 5.4, 9.7]) windowU(u, vf, dir, 3.4, 6.2, 2.2, { cols: 3, rows: 2 });
    // boogjes in de voet op de waterlijn (Commons 2015-03-22 positie2)
    k.mat('schrijnwerk');
    for (const u of [-10, -7, -4, -1, 2, 5, 8, 11]) k.at({ x: X(u), z: Z(vf) + dir * 0.03, yaw: dir > 0 ? 0 : Math.PI }, () => k.slab([[-0.6, -0.4], [0.6, -0.4], ...k.roundTop(0, 0.8, 1.2, { n: 8 }).reverse()], -0.02, 0.01, C.aquaDark, { sides: false }));
  }
  k.mat('pleister');
  blk(-6, 9, 8, 19, 8, 12.5, C.lilac); // opbouw op het zuidpaviljoen
  blk(-6.15, 9.15, 7.85, 19.15, 12.2, 12.5, C.lilacBand);
  blk(tu1, 16.2, tv0, tv1, WATER_Y, 6, C.mint);
  // entreehal aan de passage: turquoise, glazen pui
  blk(-12.2, tu0, tv0, tv1, 0, 7, C.turq);
  for (let s = 0; s < 4; s++) blk(-11 + s * 2.2, tu0, tv0 + 0.6, tv1 - 0.6, 7, 8 + s, s % 2 ? C.aquaDark : C.turq);
  k.mat('glas');
  for (const v of [-2.6, -0.4, 1.8]) k.at({ x: X(-12.25), z: Z(v + 0.55), yaw: -Math.PI / 2 }, () => k.pane(0, 0.2, 4.2, 2.0, { cols: 1, rows: 2, colour: C.frame, frame: 0.08, z: 0, depth: 0.08, glass: C.glass }));
}

// ═════ Schakel naar het oosten: gang met de blauwe ronde trommel ═════
k.mat('pleister');
blk(16.2, 37.1, -1.3, 1.6, WATER_Y, 4.5, C.green);
k.mat('glas'); blk(16.1, 37.2, -1.4, 1.7, 2.2, 3.3, C.glassDark);
k.mat('pleister');
k.turned(X(25.6), WATER_Y, 0, [[0, 5.3], [9.1, 5.3]], C.blue, { n: 36 });
k.turned(X(25.6), 7, 0, [[0, 5.55], [0.6, 5.55]], C.gold, { n: 36 });

// ═════ Oost: paviljoen met kleurig tegelmozaïek (Commons/Tuinman 2026-08-29) en Coop Himmelb(l)au erop ═════
{
  const u0 = 37.3, u1 = 69.4, v0 = -15.7, v1 = 15.9, H = 7;
  k.mat('pleister');
  blk(u0, u1, v0, v1, WATER_Y, H, C.coopWhite);
  // mozaïek: vlekjes van ~0,7 m in vijf kleuren op alle vier de wanden (vast patroon, geen toeval per bak)
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // dicht mozaïek zonder witte voegen: blokjes van 0,45 m, per rij verspringend en 1–3 blokjes breed
  const T = 0.45;
  const wallTiles = (len, place) => {
    for (let y = -0.3, row = 0; y < H - 0.9; y += T, row++) {
      for (let a = (row % 2) * T * 0.5; a < len - 0.05;) {
        const w = Math.min(T * (1 + Math.floor(rnd() * 3)), len - a);
        place(a, y, rnd() < 0.3 ? C.coopWhite : C.mosaic[Math.floor(rnd() * C.mosaic.length)], w);
        a += w;
      }
    }
  };
  const s = T;
  wallTiles(X(u1 - u0), (a, y, c, w) => quad([[X(u0) + a, y, Z(v0) - 0.02], [X(u0) + a + w, y, Z(v0) - 0.02], [X(u0) + a + w, y + s, Z(v0) - 0.02], [X(u0) + a, y + s, Z(v0) - 0.02]], [0, 0, -1], c));
  wallTiles(X(u1 - u0), (a, y, c, w) => quad([[X(u0) + a, y, Z(v1) + 0.02], [X(u0) + a + w, y, Z(v1) + 0.02], [X(u0) + a + w, y + s, Z(v1) + 0.02], [X(u0) + a, y + s, Z(v1) + 0.02]], [0, 0, 1], c));
  wallTiles(Z(v1 - v0), (a, y, c, w) => quad([[X(u1) + 0.02, y, Z(v0) + a], [X(u1) + 0.02, y, Z(v0) + a + w], [X(u1) + 0.02, y + s, Z(v0) + a + w], [X(u1) + 0.02, y + s, Z(v0) + a]], [1, 0, 0], c));
  wallTiles(Z(v1 - v0), (a, y, c, w) => quad([[X(u0) - 0.02, y, Z(v0) + a], [X(u0) - 0.02, y, Z(v0) + a + w], [X(u0) - 0.02, y + s, Z(v0) + a + w], [X(u0) - 0.02, y + s, Z(v0) + a]], [-1, 0, 0], c));
  k.mat('glas');
  blk(u0 - 0.05, u1 + 0.05, v0 - 0.05, v1 + 0.05, H - 0.9, H - 0.2, C.glassDark); // lichtstrook onder de dakrand
  // Coop Himmelb(l)au: gekantelde staalplaten, witte volumes, rode dakvlakken, zwarte glasscherf
  k.mat('ijzer');
  wedge(C.coopGrey, [[-13, 0], [13, 0], [9, 13], [-13, 7]], 18, 53, 6.8, 2, 0, 0.16, 0.05);
  wedge(C.coopSteel, [[-9, 0], [11, 0], [11, 4], [-9, 11]], 11, 59, 9, -6, 0, -0.5, 0.12);
  k.mat('pleister');
  wedge(C.coopWhite, [[0, 0], [18, 3], [18, 7], [0, 5]], 7, 49, 8.5, -11, 0, 0.22, -0.2); // uitkragend boven het water
  k.mat('ijzer');
  wedge(C.coopRed, [[-8, 0], [8, 0], [-8, 14]], 0.7, 46, 6.8, 9, 0, 0.5, 0.1);
  wedge(C.coopRed, [[0, 0], [14, 0], [14, 9]], 0.8, 55, 15, -3, 0.15, -0.4, 0.3); // schuine rode dakplaat
  wedge(C.coopSteel, [[0, 0], [10, 0], [0, 12]], 0.6, 41, 7, -2, 0, 1.0, -0.15);
  tilt(14, 0.5, 9, C.coopRed, 66, 14.2, 5, 0.3, 0.4, 0.28);
  tilt(10, 0.5, 8, C.coopSteel, 48, 16.5, -2, -0.28, -0.3, -0.22);
  k.mat('glas');
  tilt(13, 8, 0.35, C.glass, 47, 8, 12.6, 0.28, 0.3, 0.12);
  tilt(9, 7, 0.35, C.glass, 61, 9, -11.8, -0.3, -0.4, 0.15);
  tilt(0.35, 9, 7, C.glassDark, 68.2, 8, 2, 0.12, 0, -0.3);
  tilt(8, 5, 0.35, C.glass, 51, 14, 6.5, 0.5, -0.5, 0.2);
  // zwarte scherf aan de noordoostkant (Tuinman 2026: donker driehoekig vlak onder het rode dak)
  k.mat('ijzer');
  wedge(C.coopBlack, [[0, 0], [7, 6], [0, 9]], 0.4, 62, 7.2, -14.5, 0.25, 0.3, 0);
  // reling langs het dakterras
  for (let u = 39; u <= 56; u += 1.5) k.rod([X(u), 13.9, Z(13.4)], [X(u), 14.9, Z(13.4)], 0.03, C.coopRed, { n: 6 });
  k.rod([X(39), 14.9, Z(13.4)], [X(56), 14.9, Z(13.4)], 0.04, C.coopRed, { n: 6 });
}

// ───────── opslaan; y = 0 (straatpeil, zoals de handgemaakte versie: het museum staat in het water) ─────────
// breedte = de gevelmaat voor de loader (rooktest: model ≤ breedte/2 + 1 m); de Coop-platen kragen uit boven het water
{
  let maxX = 0;
  for (const n of k.build().nodes) for (const pr of n.prims) for (let i = 0; i < pr.positions.length; i += 3) maxX = Math.max(maxX, Math.abs(pr.positions[i]));
  gevel.breedte = Math.max(gevel.breedte, Math.ceil(maxX * 2));
}
save('groninger-museum', k, [{ knoop: 'museum', bag: String(lm.id), gevel }], { bron: 'docs/panden/groninger-museum.md', append: true });
{
  const file = path.join(ROOT, 'public/models/placements.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  doc.panden.find((p) => p.naam === 'groninger-museum').delen[0].y = 0;
  fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
}
console.log(`anker ${gevel.anker}, richting ${gevel.richting}°, breedte ${gevel.breedte}, su ${su.toFixed(3)} sv ${sv.toFixed(3)}`);
