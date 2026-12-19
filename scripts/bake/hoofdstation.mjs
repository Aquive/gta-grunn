// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoofdstation Groningen (1896, I. Gosschalk; rijksmonument 18691), Stationsplein. Bakken: node scripts/bake/hoofdstation.mjs
// → public/models/hoofdstation.glb + regel in public/models/placements.json. Bronnen en maten: docs/panden/hoofdstation.md.
//
// Landmark-footprint 'station' (OSM 6397); het model is het hele gebouw (zonder BAG-schil, zoals Stadhuis/Korenbeurs).
// Plattegrond uit BAG 0014100010938997 (3D BAG LoD0), symmetrisch om het middenpaviljoen. Stelsel in het script:
// u = langs de voorgevel naar het oosten, d = naar het plein (noorden), d = 0 = voorkant middenpaviljoen.
// Model: x = −u (rechts gezien vanaf het plein = west), z = d, y = 0 op het plein.
import { createKit, polygonNormal } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { save } from './pandData.mjs';
import { bearingFromNormal } from '../../src/lib/panden.js';

const k = createKit();
const archivo = await loadBakeFont('archivo');

// ───────── plaatsing: as langs de voorgevels (helling −0,055 op alle drie de paviljoens, BAG) ─────────
const TH = Math.atan(-0.055);
const EAST = [Math.cos(TH), Math.sin(TH)], NORTH = [EAST[1], -EAST[0]];
const O = [-161.78, 928.77]; // midden voorkant middenpaviljoen (BAG-hoeken −172,13/929,34 en −151,43/928,19)
const gevel = { anker: O, richting: bearingFromNormal(NORTH), breedte: 121.2 };

// kleuren (Commons 2012-06-19, 2015-08-03, 2018-11-28: rode baksteen met witte speklagen, grijze hardsteen onder)
const C = {
  brick: '9c4835', brickDark: '863b2b', band: 'ddd3bf', stone: 'cfc6b2', stoneDark: 'a9a294', granite: '8f8e8a',
  slate: '4a5059', slateDark: '3d424a', crest: '2c2f33', frame: '5b2a22', frameLight: 'e6e0d0', glass: '2b363d', glassDark: '1f272c',
  loggia: '5a2c22', canopy: '6f777e', canopyRed: '7c1f22', clock: '8a2a2a', gold: 'c9a640', white: 'f4f6f8', nsBlue: '1d3d8f', green: '3f5d4a',
};
const Y0 = 0;
const REAR = -21; // achterkant (perronzijde)

// ───────── hulpjes ─────────
const X = (u) => -u;
/** Blok in (u, y, d). */
const B = (u0, u1, y0, y1, d0, d1, colour, opts) => k.block(X(u0), y0, d0, X(u1), y1, d1, colour, opts);
/** Gesloten lichaam: elk vlak naar buiten gedraaid (weg van het zwaartepunt van alle punten). */
function solid(P, faces, colour) {
  const c = [0, 1, 2].map((i) => P.reduce((s, p) => s + p[i], 0) / P.length);
  k.add(P, faces.map((f) => {
    const pts = f.map((i) => P[i]), n = polygonNormal(pts), m = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
    return n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) + n[2] * (m[2] - c[2]) >= 0 ? f : [...f].reverse();
  }), colour);
}
const circle = (x, y, r, n = 16) => Array.from({ length: n }, (_, i) => [x + Math.cos((2 * Math.PI * i) / n) * r, y + Math.sin((2 * Math.PI * i) / n) * r]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const arched = (x, y0, w, spring, rise = w / 2) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, spring, w, { n: 12, rise }).reverse()];
/**
 * Gevelvlak van plattegrondpunt A naar B (u, d), naar buiten = links van A→B gezien van boven in modelcoördinaten.
 * fn(len) tekent in het lokale stelsel: x langs de gevel (0..len), y omhoog, z naar buiten (0 = gevelvlak).
 */
function face(A, B2, fn) {
  const ax = X(A[0]), az = A[1], bx = X(B2[0]), bz = B2[1];
  const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
  k.at({ x: ax, z: az, yaw: Math.atan2(-dz, dx) }, () => fn(len));
}
/** Bakstenen muur met speklagen (witte natuursteenbanden) en gaten. */
function brickWall(len, y0, y1, holes = [], { bands = true, colour = C.brick, step = 1.05 } = {}) {
  k.mat('baksteen').slab(rect(0, y0, len, y1), -0.5, 0, colour, { holes });
  if (!bands) return;
  k.mat('natuursteen');
  for (let y = y0 + 0.9; y < y1 - 0.4; y += step) {
    // banden lopen niet door de gaten: knip ze in stukken
    const cuts = holes.map((h) => { const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; })
      .filter(([, , a, b]) => y + 0.16 > a && y < b).sort((p, q) => p[0] - q[0]);
    let x = 0;
    for (const [a, b] of cuts) { if (a - x > 0.05) k.block(x, y, -0.02, a, y + 0.16, 0.02, C.band); x = Math.max(x, b); }
    if (len - x > 0.05) k.block(x, y, -0.02, len, y + 0.16, 0.02, C.band);
  }
}
/** Mansardedak (afgeknot schild) op rechthoek u0..u1 × d0..d1 van yE tot yT, bovenvlak `inset` m terug, met kuif. */
function mansard(u0, u1, d0, d1, yE, yT, inset, { crest = true, colour = C.slate } = {}) {
  const [xa, xb] = [Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1))], [za, zb] = [Math.min(d0, d1), Math.max(d0, d1)];
  const P = [[xa, yE, za], [xb, yE, za], [xb, yE, zb], [xa, yE, zb], [xa + inset, yT, za + inset], [xb - inset, yT, za + inset], [xb - inset, yT, zb - inset], [xa + inset, yT, zb - inset]];
  k.mat('dak'); solid(P, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], colour);
  if (!crest) return;
  k.mat('ijzer'); // smeedijzeren kuif op de nok
  const top = [[xa + inset, za + inset], [xb - inset, za + inset], [xb - inset, zb - inset], [xa + inset, zb - inset]];
  for (let i = 0; i < 4; i++) {
    const [p, q] = [top[i], top[(i + 1) % 4]];
    k.rod([p[0], yT + 0.75, p[1]], [q[0], yT + 0.75, q[1]], 0.035, C.crest, { n: 5, caps: false });
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let t = 0; t <= L; t += 1.2) { const f = t / L; k.rod([p[0] + (q[0] - p[0]) * f, yT, p[1] + (q[1] - p[1]) * f], [p[0] + (q[0] - p[0]) * f, yT + 0.8, p[1] + (q[1] - p[1]) * f], 0.025, C.crest, { n: 4, caps: false }); }
  }
}
/** Dakkapel op een voordakvlak (u, d = voet op de dakrand, y = voethoogte), naar het plein gericht, met puntdakje. */
function dormer(u, d, y, { w = 1.3, h = 1.7, spire = 1.3 } = {}) {
  k.mat('dak').block(X(u) - w / 2, y, d - 1.6, X(u) + w / 2, y + h, d - 0.4, C.slateDark);
  k.at({ x: X(u), z: d - 0.38 }, () => k.pane(0, y + 0.2, y + h - 0.25, w - 0.45, { cols: 1, rows: 2, colour: C.frameLight, frame: 0.06, z: 0, depth: 0.05, glass: C.glass }));
  k.mat('dak'); solid([[X(u) - w / 2 - 0.08, y + h, d - 0.35], [X(u) + w / 2 + 0.08, y + h, d - 0.35], [X(u), y + h + spire, d - 1.0], [X(u) - w / 2 - 0.08, y + h, d - 1.7], [X(u) + w / 2 + 0.08, y + h, d - 1.7]],
    [[1, 0, 2], [0, 3, 2], [4, 1, 2], [3, 4, 2], [0, 1, 4, 3]], C.slate);
}
/** Pinakel/torentje met bol (natuursteen) op (u, d) vanaf y. */
function pinnacle(u, d, y, h = 2.2, r = 0.3) {
  k.mat('natuursteen').turned(X(u), y, d, [[0, r * 1.25], [0.25, r * 1.25], [0.3, r], [h * 0.7, r * 0.8], [h * 0.75, r * 1.05], [h * 0.8, r * 0.5], [h * 0.92, r * 0.75], [h, 0.04]], C.stone, { n: 8 });
}
/** Rondboogvenster met maaswerk (glas + stenen omlijsting) in een gevel (lokaal): x, onderkant y0, kampfer spring, breedte w. */
function archWindow(x, y0, spring, w, { cols = 3, rows = 3, surround = true } = {}) {
  k.pane(x, y0, spring, w, { cols, rows, colour: C.frame, frame: 0.09, bar: 0.05, z: -0.28, depth: 0.08, glass: C.glass, arched: w / 2 - 0.09 });
  if (!surround) return;
  k.mat('natuursteen').arch(x, spring, w, w / 2, 0.35, -0.05, 0.08, C.stone, { n: 14 });
  k.block(x - w / 2 - 0.15, y0 - 0.2, -0.05, x + w / 2 + 0.15, y0, 0.18, C.stone);
}

k.node('hoofdstation');

// ═══════════════ 1. middenpaviljoen (u ±10,4, voorkant d = 0) ═══════════════
{
  const UL = -10.37, UR = 10.37, EAVE = 15.0;
  // romp tot de perronzijde
  B(UL, UR, 0, EAVE, REAR, -0.5, C.brick);
  // voorgevel: hardstenen onderbouw (0–4,6 m, grijs, Commons 2018), baksteen met speklagen, roosvenster, twee zijramen
  face([UR, 0], [UL, 0], (L) => {
    const mid = L / 2;
    k.mat('natuursteen').slab(rect(0, Y0, L, 4.6), -0.5, 0.06, C.granite, { holes: [rect(mid - 4.2, 0, mid + 4.2, 4.0)] });
    k.mat('schrijnwerk').block(mid - 4.2, 0, -0.5, mid + 4.2, 4.0, -0.45, C.glassDark); // entreehal achter de luifel
    for (const x of [mid - 2.8, mid, mid + 2.8]) k.pane(x, 0.05, 3.6, 2.3, { cols: 2, rows: 2, colour: C.canopyRed, frame: 0.08, z: -0.4, depth: 0.06, glass: C.glass, transom: 2.6 });
    const rose = [[mid - 3.6, 6.4], [mid + 3.6, 6.4], ...k.roundTop(mid, 8.2, 7.2, { n: 18, rise: 3.6 }).reverse()];
    const side = (x) => rect(x - 0.95, 7.0, x + 0.95, 11.0);
    brickWall(L, 4.6, EAVE - 0.6, [rose, side(mid - 6.6), side(mid + 6.6)]);
    // roosvenster (Commons 2012-06-19: waaiervormig maaswerk in de boog, kampfer ~8 m)
    k.mat('glas').slab([[mid - 3.45, 6.45], [mid + 3.45, 6.45], ...k.roundTop(mid, 8.2, 6.9, { n: 18, rise: 3.45 }).reverse()], -0.36, -0.34, C.glass, { sides: false });
    k.mat('natuursteen');
    k.arch(mid, 8.2, 7.2, 3.6, 0.55, -0.1, 0.1, C.stone, { n: 20 });
    k.block(mid - 3.8, 6.1, -0.1, mid + 3.8, 6.45, 0.2, C.stone);
    for (let i = 0; i <= 8; i++) { // spaken
      const a = Math.PI * (i / 8);
      k.rod([mid, 8.2, -0.3], [mid + Math.cos(a) * 3.45, 8.2 + Math.sin(a) * 3.45, -0.3], 0.07, C.stone, { n: 5 });
    }
    k.slab(circle(mid, 8.2, 0.85, 14), -0.36, -0.22, C.stone); // naaf
    k.block(mid - 3.45, 7.4, -0.32, mid + 3.45, 7.5, -0.28, C.stone); // kampferregel
    for (const x of [mid - 1.15, mid + 1.15]) k.block(x - 0.05, 6.45, -0.32, x + 0.05, 8.2, -0.28, C.stone);
    // zijramen met kruisvensters
    for (const x of [mid - 6.6, mid + 6.6]) {
      k.pane(x, 7.0, 11.0, 1.9, { cols: 2, rows: 4, colour: C.frame, frame: 0.08, z: -0.3, depth: 0.07, glass: C.glass, transom: 9.6 });
      k.mat('natuursteen').block(x - 1.15, 6.8, -0.05, x + 1.15, 7.0, 0.16, C.stone);
      k.block(x - 1.2, 11.0, -0.05, x + 1.2, 11.5, 0.12, C.stone);
      k.ledgeAlong(x - 1.25, 11.5, x, 12.3, [[0, 0], [0.15, 0], [0.15, 0.18], [0, 0.18]], C.stone); // frontonnetje
      k.ledgeAlong(x, 12.3, x + 1.25, 11.5, [[0, 0], [0.15, 0], [0.15, 0.18], [0, 0.18]], C.stone);
    }
    // hoekpilasters in natuursteen-blokken, gevelsteen "ANNO 1895" en hoofdgestel
    k.mat('natuursteen');
    for (const x of [0.6, L - 0.6]) for (let y = 4.6; y < EAVE - 0.6; y += 0.9) k.block(x - (y % 1.8 < 0.9 ? 0.6 : 0.45), y, -0.02, x + (y % 1.8 < 0.9 ? 0.6 : 0.45), y + 0.45, 0.1, C.stone);
    k.block(mid - 1.5, 12.0, -0.02, mid + 1.5, 12.8, 0.08, C.band);
    k.sign('ANNO 1895', mid, 12.18, 0.08, { font: archivo, size: 0.42, depth: 0.03, colour: '6b5f4f', width: 2.6 });
    k.ledge(-0.15, L + 0.15, EAVE - 0.6, [[0, 0], [0.25, 0], [0.4, 0.25], [0.45, 0.6], [0, 0.6]], C.stone);
    // ornamentband onder de kroonlijst (blinde nisjes)
    for (let x = 1.6; x < L - 1.4; x += 1.1) k.block(x - 0.3, EAVE - 1.6, -0.04, x + 0.3, EAVE - 0.8, 0.04, 'c9b79a');
  });
  // zijkanten boven de schouders zichtbaar (12–15 m)
  for (const [A, B2] of [[[UL, 0], [UL, REAR]], [[UR, REAR], [UR, 0]]]) face(A, B2, (L) => brickWall(L, 11.5, EAVE - 0.6, []));
  // mansarde met dakkapellen en kuif
  mansard(UL, UR, REAR - 0.3, 0.3, EAVE, 21.0, 3.2);
  for (const u of [-6.2, 6.2]) dormer(u, -0.8, EAVE + 1.0, { w: 1.4, h: 2.0, spire: 1.6 });
  // klokgevel (dakkapel met trapgevel, klok en windvaan; Commons 2012-06-19, 2018-11-28)
  face([3.6, 0.15], [-3.6, 0.15], (L) => {
    const m = L / 2;
    const out = [[0, EAVE - 0.6], [L, EAVE - 0.6], [L, 18.2], [L - 0.7, 18.2], [L - 0.7, 20.6], [L - 1.6, 21.4], [L - 1.6, 22.8], [m + 1.0, 22.8], [m + 1.0, 24.4], [m - 1.0, 24.4], [m - 1.0, 22.8], [1.6, 22.8], [1.6, 21.4], [0.7, 20.6], [0.7, 18.2], [0, 18.2]];
    k.mat('baksteen').slab(out, -3.2, 0, C.brick, { holes: [circle(m, 19.6, 1.3, 24)] });
    k.mat('natuursteen');
    for (const [y, a] of [[16.4, -0.1], [18.2, -0.1], [20.4, 0.6], [22.8, 1.5]]) k.block(a, y, -0.02, L - a, y + 0.22, 0.12, C.band); // banden volgen de trapgevel
    k.ledge(0.6, L - 0.6, 15.0, [[0, 0], [0.3, 0], [0.3, 0.5], [0, 0.5]], C.stone);
    k.block(m - 1.9, 15.6, -0.03, m + 1.9, 16.3, 0.08, 'c9b79a'); // gebeeldhouwde fries
    // klok: donkerrode wijzerplaat met gouden cijferring (Commons 2018)
    k.mat('schrijnwerk').slab(circle(m, 19.6, 1.3, 24), -0.2, -0.12, C.clock);
    k.mat('ijzer');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.block(m + Math.cos(a) * 1.05 - 0.06, 19.6 + Math.sin(a) * 1.05 - 0.06, -0.12, m + Math.cos(a) * 1.05 + 0.06, 19.6 + Math.sin(a) * 1.05 + 0.06, -0.06, C.gold); }
    k.rod([m, 19.6, -0.08], [m + 0.55, 20.15, -0.08], 0.04, C.gold, { n: 4 });
    k.rod([m, 19.6, -0.08], [m - 0.1, 18.85, -0.08], 0.04, C.gold, { n: 4 });
    for (const x of [0.35, L - 0.35]) pinnacleLocal(x, 18.2, 1.8);
    pinnacleLocal(m, 24.4, 1.6);
    // windvaan met gevleugeld wiel (NS-embleem)
    k.mat('ijzer').rod([m, 26.0, -1.0], [m, 27.6, -1.0], 0.05, C.crest, { n: 5 });
    k.slab(circle(m, 27.0, 0.55, 12), -1.03, -0.97, C.crest, { holes: [circle(m, 27.0, 0.42, 12)] });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; k.rod([m - Math.cos(a) * 0.45, 27.0 - Math.sin(a) * 0.45, -1.0], [m + Math.cos(a) * 0.45, 27.0 + Math.sin(a) * 0.45, -1.0], 0.025, C.crest, { n: 4 }); }
  });
  function pinnacleLocal(x, y, h) { k.mat('natuursteen').turned(x, y, -0.3, [[0, 0.35], [0.3, 0.35], [0.35, 0.28], [h * 0.7, 0.22], [h * 0.75, 0.32], [h * 0.85, 0.15], [h, 0.03]], C.stone, { n: 8 }); }
  // hoektorentjes van het middenpaviljoen
  for (const u of [UL + 0.5, UR - 0.5]) pinnacle(u, -0.5, EAVE, 2.4, 0.4);
  // luifel met "Groningen" (staal, rood geschilderde kolommen; Commons 2012/2018)
  {
    const u0 = -9.8, u1 = 9.8, d0 = 0, d1 = 6.0, yb = 4.6, yt = 6.3;
    k.mat('ijzer');
    k.add([[X(u0), yt, d0], [X(u1), yt, d0], [X(u1), yb, d1], [X(u0), yb, d1]], [[3, 2, 1, 0]], C.canopy);
    k.add([[X(u0), yt - 0.06, d0], [X(u1), yt - 0.06, d0], [X(u1), yb - 0.06, d1], [X(u0), yb - 0.06, d1]], [[0, 1, 2, 3]], '4b5156');
    for (let u = u0; u <= u1 + 0.01; u += 1.2) k.block(X(u) - 0.03, yb, d0, X(u) + 0.03, yt + 0.03, d1, '5c646a'); // felsnaden
    k.block(X(u0), yb - 0.55, d1 - 0.08, X(u1), yb, d1 + 0.05, C.canopyRed); // rode lijst
    for (const u of [u0 + 0.3, -3.3, 3.3, u1 - 0.3]) k.rod([X(u), 0, d1 - 0.3], [X(u), yb, d1 - 0.3], 0.13, C.canopyRed, { n: 8 });
    for (const u of [u0 + 0.3, u1 - 0.3]) k.add([[X(u), yb - 0.5, d0 + 0.2], [X(u), yt, d0 + 0.2], [X(u), yb, d1]], [[0, 1, 2], [2, 1, 0]], C.canopyRed);
    // opschrift op het dakvlak (Commons 2018: wit NS-logo en "Groningen" met donkerblauwe rand)
    const slope = Math.atan2(yt - yb, d1 - d0);
    // letters liggen op het schuine vlak: eigen stelsel via rotatie om x (rod/sign kennen geen pitch): teken in een staande
    // plaat net vóór de luifelrand (zo lezen ze van het plein, zoals op de foto's)
    k.mat('neon');
    k.sign('Groningen', X(-2.6), yb + 0.62, d1 - 0.9, { font: archivo, size: 1.05, depth: 0.06, colour: C.white, width: 8.5 });
    // NS-logo: twee pijlen in een langwerpig vak (wit)
    for (const s of [-1, 1]) {
      k.block(X(5.9) - 1.0, yb + 0.95 + s * 0.22, d1 - 0.92, X(5.9) + 1.0, yb + 1.08 + s * 0.22, d1 - 0.84, C.white);
      k.add([[X(5.9) + s * 1.0, yb + 0.85 + s * 0.22, d1 - 0.84], [X(5.9) + s * 1.0, yb + 1.18 + s * 0.22, d1 - 0.84], [X(5.9) + s * 1.35, yb + 1.015 + s * 0.22, d1 - 0.84]], [s > 0 ? [0, 2, 1] : [0, 1, 2]], C.white);
    }
    void slope;
  }
}

// ═══════════════ 2. schouders (u ±10,4 … ±16,7, voorkant d = −3) ═══════════════
for (const s of [-1, 1]) {
  const ua = s * 10.37, ub = s * 16.74, D = -2.95, EAVE = 12.2;
  const [u0, u1] = [Math.min(ua, ub), Math.max(ua, ub)];
  B(u0, u1, 0, EAVE, REAR, D - 0.5, C.brick);
  face([u1, D], [u0, D], (L) => {
    k.mat('natuursteen').slab(rect(0, 0, L, 1.1), -0.5, 0.06, C.granite);
    const xs = [L * 0.2, L * 0.5, L * 0.8];
    brickWall(L, 1.1, EAVE - 0.5, xs.map((x) => arched(x, 1.6, 1.3, 5.6, 0.65)).concat(xs.map((x) => rect(x - 0.45, 7.2, x + 0.45, 8.6))));
    for (const x of xs) { archWindow(x, 1.6, 5.6, 1.3, { cols: 2, rows: 4 }); k.pane(x, 7.2, 8.6, 0.9, { cols: 1, rows: 2, colour: C.frame, frame: 0.06, z: -0.28, depth: 0.06, glass: C.glass }); }
    // rozetvensters erboven (Commons 2018: drie ronde vensters met stervormig maaswerk)
    k.mat('natuursteen');
    for (const x of xs) {
      k.slab(circle(x, 9.4, 0.62, 16), -0.05, 0.1, C.stone, { holes: [circle(x, 9.4, 0.45, 16)] });
      k.mat('glas').slab(circle(x, 9.4, 0.46, 16), -0.2, -0.18, C.glass, { sides: false });
      k.mat('natuursteen');
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; k.rod([x - Math.cos(a) * 0.45, 9.4 - Math.sin(a) * 0.45, -0.12], [x + Math.cos(a) * 0.45, 9.4 + Math.sin(a) * 0.45, -0.12], 0.04, C.stone, { n: 4 }); }
    }
    k.ledge(-0.1, L + 0.1, EAVE - 0.5, [[0, 0], [0.3, 0], [0.38, 0.25], [0.4, 0.5], [0, 0.5]], C.stone);
    k.ledge(0, L, 6.6, [[0, 0], [0.12, 0], [0.12, 0.25], [0, 0.25]], C.stone);
  });
  // zijwang naar de arcade (zichtbaar van schuin)
  face(s < 0 ? [ub, D] : [ub, -8.6], s < 0 ? [ub, -8.6] : [ub, D], (L) => brickWall(L, 0, EAVE - 0.5, []));
  mansard(u0, u1, REAR, D + 0.3, EAVE, 15.6, 2.0);
  dormer((ua + ub) / 2, D - 0.6, EAVE + 0.8, { w: 1.2, h: 1.6, spire: 1.2 });
  pinnacle(ub, D - 0.3, EAVE, 2.0, 0.32);
}

// ═══════════════ 3. arcadevleugels (u ±16,7 … ±40,4, voorkant d = −8,6) ═══════════════
for (const s of [-1, 1]) {
  const ua = s * 16.74, ub = s * 40.4, D = -8.6, EAVE = 10.0, LOG = 3.0;
  const [u0, u1] = [Math.min(ua, ub), Math.max(ua, ub)];
  B(u0, u1, 0, EAVE, REAR, D - LOG, C.brick); // romp achter de loggia
  // loggia-achterwand met deuren en vensters (donker, Commons 2015)
  face([u1, D - LOG], [u0, D - LOG], (L) => {
    k.mat('baksteen').slab(rect(0, 0, L, 7), -0.3, 0, C.loggia);
    for (let x = 2.3; x < L - 1; x += 4.65) k.pane(x, 0.1, 4.6, 2.4, { cols: 2, rows: 3, colour: C.frame, frame: 0.08, z: 0.02, depth: 0.06, glass: C.glassDark, transom: 3.3 });
  });
  k.mat('natuursteen').block(X(u0), -0.02, D - LOG, X(u1), 0.06, D, 'b8b2a6'); // loggiavloer
  // arcade: 5 rondbogen van 3,6 m op pijlers met speklagen
  face([u1, D], [u0, D], (L) => {
    const n = 5, pier = (L - n * 3.6) / (n + 1);
    const holes = [];
    for (let i = 0; i < n; i++) { const x = pier + 1.8 + i * (3.6 + pier); holes.push(arched(x, 0, 3.6, 4.6, 1.8)); }
    k.mat('baksteen').slab(rect(0, 0, L, EAVE - 1.2), -LOG, 0, C.brick, { holes });
    k.mat('natuursteen');
    for (let i = 0; i < n; i++) {
      const x = pier + 1.8 + i * (3.6 + pier);
      k.arch(x, 4.6, 3.6, 1.8, 0.45, -0.05, 0.1, C.stone, { n: 14 });
      for (let j = 0; j < 7; j++) { const a = Math.PI * (0.08 + 0.84 * j / 6); k.block(x + Math.cos(a) * 2.05 - 0.14, 4.6 + Math.sin(a) * 2.05 - 0.14, 0.05, x + Math.cos(a) * 2.05 + 0.14, 4.6 + Math.sin(a) * 2.05 + 0.14, 0.14, C.brickDark); }
    }
    for (let i = 0; i <= n; i++) { // pijlers: hardstenen voet en kapiteel, speklagen
      const x = i * (3.6 + pier) + pier / 2;
      k.block(x - pier / 2 - 0.05, 0, -0.1, x + pier / 2 + 0.05, 1.0, 0.12, C.granite);
      k.block(x - pier / 2 - 0.08, 4.35, -0.1, x + pier / 2 + 0.08, 4.65, 0.15, C.stone);
      for (let y = 1.4; y < 4.3; y += 0.95) k.block(x - pier / 2, y, -0.02, x + pier / 2, y + 0.16, 0.03, C.band);
    }
    // fries met tegelvakken en balustrade (Commons 2015-08-03)
    k.ledge(-0.05, L + 0.05, 6.8, [[0, 0], [0.12, 0], [0.12, 0.3], [0, 0.3]], C.stone);
    for (let x = 0.9; x < L - 0.6; x += 1.5) k.block(x - 0.45, 7.3, -0.02, x + 0.45, 8.1, 0.04, x % 3 < 1.5 ? 'c8b48f' : '6e7f6a');
    k.ledge(-0.1, L + 0.1, EAVE - 1.4, [[0, 0], [0.3, 0], [0.35, 0.2], [0, 0.2]], C.stone);
    k.block(0, EAVE - 1.2, -0.1, L, EAVE - 1.0, 0.25, C.stone);
    for (let x = 0.3; x < L; x += 0.42) k.turned(x, EAVE - 1.0, 0.05, [[0, 0.07], [0.15, 0.12], [0.45, 0.06], [0.65, 0.07]], C.stone, { n: 6 });
    k.block(0, EAVE - 0.35, -0.1, L, EAVE - 0.2, 0.25, C.stone);
    for (let i = 0; i <= n; i++) pinnacleLocal2(i * (3.6 + pier) + pier / 2, EAVE - 0.2);
  });
  function pinnacleLocal2(x, y) { k.mat('natuursteen').turned(x, y, 0.05, [[0, 0.2], [0.2, 0.2], [0.9, 0.14], [1.0, 0.22], [1.15, 0.08], [1.4, 0.02]], C.stone, { n: 6 }); }
  mansard(u0, u1, REAR, D + 0.1, EAVE - 0.6, 14.0, 3.4);
  for (let u = u0 + 2.4; u < u1 - 1.5; u += 4.7) dormer(u, D - 0.9, EAVE + 0.4, { w: 1.1, h: 1.4, spire: 1.1 });
}

// ═══════════════ 4. hoektorens (u ±40,4 … ±45,8, voorkant d = −2,95) en eindpaviljoens (u ±45,8 … ±57,7, d = −2,4) ═══════════════
for (const s of [-1, 1]) {
  // hoektoren
  {
    const ua = s * 40.4, ub = s * 45.8, D = -2.95, EAVE = 15.5;
    const [u0, u1] = [Math.min(ua, ub), Math.max(ua, ub)];
    B(u0, u1, 0, EAVE, REAR, D - 0.5, C.brick);
    face([u1, D], [u0, D], (L) => {
      k.mat('natuursteen').slab(rect(0, 0, L, 1.1), -0.5, 0.06, C.granite);
      brickWall(L, 1.1, EAVE - 0.5, [arched(L / 2, 0, 2.4, 3.2), rect(L / 2 - 0.6, 6.0, L / 2 + 0.6, 8.8), rect(L / 2 - 0.5, 10.6, L / 2 + 0.5, 12.6)]);
      k.mat('schrijnwerk').pane(L / 2, 0.02, 3.2, 2.4, { cols: 2, rows: 2, colour: C.frame, z: -0.35, depth: 0.06, glass: C.glassDark, arched: 1.1 });
      k.pane(L / 2, 6.0, 8.8, 1.2, { cols: 2, rows: 3, colour: C.frame, z: -0.28, depth: 0.06, glass: C.glass });
      k.pane(L / 2, 10.6, 12.6, 1.0, { cols: 1, rows: 2, colour: C.frame, z: -0.28, depth: 0.06, glass: C.glass });
      k.mat('natuursteen').arch(L / 2, 3.2, 2.4, 1.2, 0.4, -0.05, 0.1, C.stone);
      k.ledge(-0.1, L + 0.1, EAVE - 0.5, [[0, 0], [0.3, 0], [0.38, 0.25], [0.4, 0.5], [0, 0.5]], C.stone);
    });
    face(s < 0 ? [ua, -8.6] : [ua, D], s < 0 ? [ua, D] : [ua, -8.6], (L) => brickWall(L, 0, EAVE - 0.5, []));
    // spits schilddak met leien
    const xc = X((u0 + u1) / 2), zc = D - 2.7, hw = (u1 - u0) / 2 + 0.2;
    k.mat('dak'); solid([[xc - hw, EAVE, zc - 2.9], [xc + hw, EAVE, zc - 2.9], [xc + hw, EAVE, zc + 2.9], [xc - hw, EAVE, zc + 2.9], [xc, EAVE + 4.2, zc]], [[4, 1, 0], [4, 2, 1], [4, 3, 2], [4, 0, 3]], C.slate);
    k.mat('ijzer').rod([xc, EAVE + 4.1, zc], [xc, EAVE + 5.6, zc], 0.05, C.crest, { n: 5 });
  }
  // eindpaviljoen
  {
    const ua = s * 45.8, ub = s * 57.7, D = -2.4, EAVE = 14.5;
    const [u0, u1] = [Math.min(ua, ub), Math.max(ua, ub)];
    B(u0, u1, 0, EAVE, REAR, D - 0.5, C.brick);
    face([u1, D], [u0, D], (L) => {
      k.mat('natuursteen').slab(rect(0, 0, L, 1.2), -0.5, 0.06, C.granite);
      const xs = [L / 2 - 3.5, L / 2, L / 2 + 3.5];
      const up = [L / 2 - 4.4, L / 2 - 2.6, L / 2 - 0.9, L / 2 + 0.9, L / 2 + 2.6, L / 2 + 4.4];
      brickWall(L, 1.2, EAVE - 0.6, [...xs.map((x) => arched(x, 1.5, 2.3, 6.1, 1.15)), ...up.map((x) => rect(x - 0.5, 8.4, x + 0.5, 11.3))]);
      for (const x of xs) archWindow(x, 1.5, 6.1, 2.3, { cols: 3, rows: 4 });
      for (const x of up) k.pane(x, 8.4, 11.3, 1.0, { cols: 2, rows: 3, colour: C.frame, frame: 0.07, z: -0.28, depth: 0.06, glass: C.glass, transom: 10.3 });
      k.mat('natuursteen');
      k.ledge(-0.1, L + 0.1, 7.8, [[0, 0], [0.15, 0], [0.15, 0.4], [0, 0.4]], C.stone);
      k.ledge(-0.15, L + 0.15, EAVE - 0.6, [[0, 0], [0.3, 0], [0.42, 0.3], [0.45, 0.6], [0, 0.6]], C.stone);
      for (const x of [0.5, L - 0.5]) for (let y = 1.2; y < EAVE - 0.6; y += 0.9) k.block(x - (y % 1.8 < 0.9 ? 0.5 : 0.38), y, -0.02, x + (y % 1.8 < 0.9 ? 0.5 : 0.38), y + 0.45, 0.1, C.stone);
      // topgeveltje met nis in het midden van het dak (Commons 2015-08-03, westpaviljoen)
      k.mat('baksteen').slab([[L / 2 - 2.2, EAVE - 0.6], [L / 2 + 2.2, EAVE - 0.6], [L / 2 + 2.2, EAVE + 2.6], [L / 2, EAVE + 4.4], [L / 2 - 2.2, EAVE + 2.6]], -1.5, 0, C.brick, { holes: [arched(L / 2, EAVE + 0.4, 1.4, EAVE + 2.0, 0.7)] });
      k.pane(L / 2, EAVE + 0.4, EAVE + 2.0, 1.4, { cols: 2, rows: 2, colour: C.frame, z: -0.3, depth: 0.05, glass: C.glass, arched: 0.62 });
      k.mat('natuursteen');
      k.ledgeAlong(L / 2 - 2.4, EAVE + 2.6, L / 2, EAVE + 4.55, [[0, 0], [0.2, 0], [0.2, 0.22], [0, 0.22]], C.stone);
      k.ledgeAlong(L / 2, EAVE + 4.55, L / 2 + 2.4, EAVE + 2.6, [[0, 0], [0.2, 0], [0.2, 0.22], [0, 0.22]], C.stone);
    });
    // buitenste zijgevel (west/oost) zichtbaar vanaf de Stationsweg/Werkmanbrug
    face(s < 0 ? [ub, D] : [ub, REAR], s < 0 ? [ub, REAR] : [ub, D], (L) => {
      const xs = []; for (let x = 2.5; x < L - 1.5; x += 3.2) xs.push(x);
      brickWall(L, 0, EAVE - 0.6, [...xs.map((x) => arched(x, 1.5, 1.5, 5.2, 0.75)), ...xs.map((x) => rect(x - 0.5, 8.4, x + 0.5, 11.3))]);
      for (const x of xs) { archWindow(x, 1.5, 5.2, 1.5, { cols: 2, rows: 3 }); k.pane(x, 8.4, 11.3, 1.0, { cols: 2, rows: 3, colour: C.frame, z: -0.28, depth: 0.06, glass: C.glass }); }
      k.mat('natuursteen').ledge(-0.1, L + 0.1, EAVE - 0.6, [[0, 0], [0.3, 0], [0.42, 0.3], [0.45, 0.6], [0, 0.6]], C.stone);
    });
    mansard(u0, u1, REAR, D + 0.3, EAVE, 20.0, 2.6);
    for (const f of [0.22, 0.78]) dormer(u0 + (u1 - u0) * f, D - 0.7, EAVE + 0.9, { w: 1.3, h: 1.8, spire: 1.4 });
    for (const u of [u0 + 0.4, u1 - 0.4]) pinnacle(u, D - 0.4, EAVE, 2.3, 0.36);
    if (s < 0) { // westpaviljoen: koepeltje met lantaarn op het dak (Commons 2015-08-03)
      const xc = X((u0 + u1) / 2), zc = (REAR + D) / 2;
      k.mat('dak').turned(xc, 20.0, zc, [[0, 2.4], [0.5, 2.4], [1.4, 2.1], [2.2, 1.4], [2.7, 0.6], [2.85, 0.25]], C.slateDark, { n: 16 });
      k.mat('ijzer').turned(xc, 22.85, zc, [[0, 0.35], [0.9, 0.35], [1.0, 0.5], [1.3, 0.1], [2.0, 0.02]], C.crest, { n: 8 });
    }
  }
}

// ═══════════════ 5. achterbouw en torens aan de perronzijde ═══════════════
// westtoren (u −60,6 … −57,6, d −15,8 … −20,8): slank, met spits (3D BAG 31–32 m; Commons 2015-08-03 links)
{
  const u0 = -60.6, u1 = -57.6, d0 = -20.8, d1 = -15.8, H = 24.5;
  B(u0, u1, 0, H, d0, d1, C.brick);
  k.mat('natuursteen');
  for (let y = 1; y < H - 0.5; y += 1.05) B(u0 - 0.03, u1 + 0.03, y, y + 0.16, d0 - 0.03, d1 + 0.03, C.band);
  B(u0 - 0.25, u1 + 0.25, H - 0.5, H, d0 - 0.25, d1 + 0.25, C.stone);
  const xc = X((u0 + u1) / 2), zc = (d0 + d1) / 2;
  k.mat('dak'); solid([[X(u0) + 0.25, H, d0 - 0.25], [X(u1) - 0.25, H, d0 - 0.25], [X(u1) - 0.25, H, d1 + 0.25], [X(u0) + 0.25, H, d1 + 0.25], [xc, H + 6.5, zc]], [[4, 0, 1], [4, 1, 2], [4, 2, 3], [4, 3, 0]], C.slate);
  k.mat('ijzer').rod([xc, H + 6.4, zc], [xc, H + 8.0, zc], 0.05, C.crest, { n: 5 });
  face([u0, d1], [u0, d0], (L) => { for (const y of [6, 11, 16, 20]) k.pane(L / 2, y, y + 2.2, 0.9, { cols: 1, rows: 2, colour: C.frame, z: 0.02, depth: 0.05, glass: C.glass }); });
}
// oostelijke achterbouw (u 57,7 … 60,5, d −14 … −21)
B(57.7, 60.5, 0, 12.0, -20.9, -13.95, C.brick);
mansard(57.7, 60.5, -20.9, -13.95, 12.0, 14.8, 1.0, { crest: false });
// achtergevel (perrons): plat bakstenen vlak met speklagen en een rij vensters over de volle lengte
face([-60.6, REAR], [60.5, REAR], (L) => {
  k.mat('natuursteen');
  for (let y = 1.0; y < 9.5; y += 1.05) k.block(0, y, -0.01, L, y + 0.16, 0.03, C.band);
  for (let x = 4; x < L - 3; x += 4.2) k.pane(x, 1.0, 4.4, 1.6, { cols: 2, rows: 3, colour: C.frame, z: 0.02, depth: 0.05, glass: C.glass, arched: 0.7 });
});

// ───────── opslaan ─────────
save('hoofdstation', k, [{ knoop: 'hoofdstation', bag: '6397', gevel }], { bag: ['6397'], bron: 'docs/panden/hoofdstation.md', append: true });
console.log(`anker ${gevel.anker}, richting ${gevel.richting}°, breedte ${gevel.breedte}`);
