// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Vismarkt 34 (Van Gend & Loos), 36, 38 en 40 (halsgevel 1723, hoek Haddingestraat). Bakken: node scripts/bake/vismarkt-34-40.mjs.
// Bronnen en maten: docs/panden/vismarkt-34-40.md. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, gableOutline, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkUithang, merkBord } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const C = { frame: '2a2e30', iron: '25282a', stone: 'b8a98a', stoneDark: '8f8468', cream: 'e9e2cf', white: 'efe9dc', black: '1b1c1f' };

/** Spitsboog (gelijkzijdig): punten van linker- naar rechteraanzet over de top; w = overspanning, ys = aanzethoogte. */
function pointedArc(x, ys, w, n = 7) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI / 3) * (i / n); pts.push([x + w / 2 + w * Math.cos(a), ys + w * Math.sin(a)]); }
  for (let i = 1; i <= n; i++) { const a = Math.PI / 3 - (Math.PI / 3) * (i / n); pts.push([x - w / 2 + w * Math.cos(a), ys + w * Math.sin(a)]); }
  return pts;
}
const pointedHole = (x, y0, ys, w) => [[x - w / 2, y0], [x + w / 2, y0], ...pointedArc(x, ys, w).reverse()];
const roundHole = (x, y0, ys, w) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, ys, w).reverse()];
const disc = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]);

/** Raamomlijsting met rechte latei: stijlen, dorpel, latei (zoals surround in vismarkt-42-50). */
function surround(x, y0, y1, w, colour, { side = 0.1, lintel = 0.14, sill = 0.08, d = 0.08 } = {}) {
  k.mat('natuursteen');
  k.block(x - w / 2 - side, y0 - sill, 0, x - w / 2, y1 + lintel, WALL + d, colour);
  k.block(x + w / 2, y0 - sill, 0, x + w / 2 + side, y1 + lintel, WALL + d, colour);
  k.block(x - w / 2 - side, y1, 0, x + w / 2 + side, y1 + lintel, WALL + d + 0.03, colour);
  k.block(x - w / 2 - side - 0.03, y0 - sill, 0, x + w / 2 + side + 0.03, y0, WALL + d + 0.06, colour);
}
/** Omlijsting met ronde boog: stijlen tot de aanzet plus boogband. */
function roundSurround(x, y0, ys, w, colour, { side = 0.12, band = 0.13, d = 0.07 } = {}) {
  k.mat('natuursteen');
  k.block(x - w / 2 - side, y0 - 0.08, 0, x - w / 2, ys, WALL + d, colour);
  k.block(x + w / 2, y0 - 0.08, 0, x + w / 2 + side, ys, WALL + d, colour);
  k.block(x - w / 2 - side - 0.03, y0 - 0.08, 0, x + w / 2 + side + 0.03, y0, WALL + d + 0.05, colour);
  k.arch(x, ys, w + 2 * side, (w + 2 * side) / 2, band + side, 0, WALL + d, colour);
}
/** Boogring (spits) om een opening: band tussen binnen- en buitenboog, boven de aanzet. */
function pointedRing(x, ys, w, band, z1, colour) {
  const inner = pointedArc(x, ys, w), outer = pointedArc(x, ys, w + 2 * band);
  k.slab([...inner, ...outer.reverse()], 0, z1, colour);
}
/** Horizontale banden (speklagen) over de breedte, onderbroken bij ramen: spans = [[x0, x1, y0, y1], ...] waar niets mag staan. */
function bands(x0, x1, ys, h, z1, colour, spans) {
  k.mat('natuursteen');
  for (const y of ys) {
    let segs = [[x0, x1]];
    for (const [a, b, c, d] of spans) {
      if (y + h <= c || y >= d) continue;
      segs = segs.flatMap(([s, e]) => (b <= s || a >= e ? [[s, e]] : [[s, Math.min(e, a)], [Math.max(s, b), e]].filter(([p, q]) => q - p > 0.05)));
    }
    for (const [s, e] of segs) k.block(s, y, 0, e, y + h, z1, colour);
  }
}
/** Kwaderstenen aan de hoeken (om en om): x-randen, van y0 tot y1. */
function quoins(W, y0, y1, step, colour, wide = 0.34) {
  k.mat('natuursteen');
  let i = 0;
  for (let y = y0; y + step * 0.55 <= y1; y += step, i++) {
    const w = i % 2 ? wide : wide * 0.65;
    k.block(-W / 2, y, 0, -W / 2 + w, y + step * 0.55, WALL + 0.03, colour);
    k.block(W / 2 - w, y, 0, W / 2, y + step * 0.55, WALL + 0.03, colour);
  }
}
/** Dekstenen op de treden van een trapgevel (horizontale rand in de omtrek, behalve de aanzet). */
function stepCaps(outline, y0, colour, thick = 0.1, over = 0.05, z = WALL + 0.07) {
  k.mat('natuursteen');
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    if (Math.abs(a[1] - b[1]) < 1e-6 && a[1] > y0 + 0.05) k.block(Math.min(a[0], b[0]) - over, a[1] - 0.01, 0, Math.max(a[0], b[0]) + over, a[1] + thick, z, colour);
  }
}

// ── Vismarkt 34 (1911-12, Van Gend & Loos expeditiekantoor; RCE 486664): baksteen met zandstenen speklagen, trapgevel; BAG 8,9 m, goot 13,4 m ──
const g34 = gevel('0014100010923287', [-81.4, 253.9], [-74.2, 248.6]);
{
  k.node('vm34-voor');
  const W = g34.breedte, X = (u) => u - W / 2;
  const BRICK = '8a523f', BAND = 'c9b088', GATE = 10.95, TOP = 15.9;
  const wins = [];
  const holes = [];
  const add = (u, y0, y1, w, o = {}) => { holes.push(o.round ? roundHole(X(u), y0, y1, w) : rect(X(u) - w / 2, y0, X(u) + w / 2, y1)); wins.push({ u, y0, y1, w, o }); };
  // eerste laag: deur links (hardhouten, zandstenen omlijsting) en winkelpui met luifel (assen geschat uit Commons 2010)
  add(1.2, 0.05, 2.7, 1.0);
  add(3.9, 0.45, 3.35, 1.5); add(5.55, 0.45, 3.35, 1.5); add(7.2, 0.45, 3.35, 1.4);
  // tweede en derde laag (assen uit één schuine foto: ± 0,3 m), vierde laag onder het dakschild
  for (const u of [3.7, 5.35, 7.05]) { add(u, 4.7, 7.4, 1.1); add(u, 7.9, 10.0, 1.1, { round: true }); }
  add(1.15, 4.7, 7.4, 0.9); add(1.15, 7.9, 10.0, 0.9, { round: true });
  // muurplaat met trapgevel
  const wall = rect(-W / 2, 0, W / 2, GATE);
  k.mat('baksteen').slab(wall, 0, WALL, BRICK, { holes });
  const gable = gableOutline('trap', { x0: -W / 2, x1: W / 2, y0: GATE, top: TOP, neck: 0.8, steps: 5 });
  k.mat('baksteen').slab(gable, 0, WALL, BRICK, { holes: [rect(-0.85, 11.6, -0.1, 13.1), rect(0.1, 11.6, 0.85, 13.1)] });
  // ramen
  k.pane(X(1.2), 0.05, 2.7, 1.0, { colour: '9b4b2c', panel: 1.7, panelColour: '9b4b2c', frame: 0.09 });
  for (const [u, w] of [[3.9, 1.5], [5.55, 1.5], [7.2, 1.4]]) k.pane(X(u), 0.45, 3.35, w, { colour: 'e3d9b5', cols: 2, rows: 2, transom: 2.7, top: { cols: 2, rows: 1 }, frame: 0.07 });
  for (const w of wins) {
    if (w.y0 < 1) continue;
    if (w.o.round) k.pane(X(w.u), w.y0, w.y1, w.w, { colour: C.white, glass: '2b3438', cols: 2, rows: 3, arched: (w.w - 0.12) / 2, frame: 0.06 });
    else k.pane(X(w.u), w.y0, w.y1, w.w, { colour: C.white, cols: 2, rows: 3, frame: 0.06 });
  }
  for (const dx of [-0.475, 0.475]) { k.pane(dx, 11.6, 13.1, 0.75, { colour: C.white, cols: 1, rows: 3, frame: 0.05 }); surround(dx, 11.6, 13.1, 0.75, BAND, { side: 0.08, lintel: 0.1 }); }
  // speklagen tussen de ramen (zandsteen, om de ± 0,42 m) en omlijstingen
  const spans = wins.filter((w) => w.y0 > 1).map((w) => [X(w.u) - w.w / 2 - 0.2, X(w.u) + w.w / 2 + 0.2, w.y0 - 0.1, w.y1 + (w.o.round ? w.w / 2 + 0.3 : 0.3)]);
  const ys = []; for (let y = 4.65; y < GATE - 0.1; y += 0.42) ys.push(y);
  bands(-W / 2, W / 2, ys, 0.11, WALL + 0.025, BAND, spans);
  for (const w of wins) {
    if (w.y0 < 1) continue;
    if (w.o.round) roundSurround(X(w.u), w.y0, w.y1, w.w, BAND); else surround(X(w.u), w.y0, w.y1, w.w, BAND);
  }
  // gevel: deur en pui
  surround(X(1.2), 0.05, 2.7, 1.0, BAND, { side: 0.16, lintel: 0.22 });
  k.mat('natuursteen').block(X(1.2) - 0.5, 2.9, 0, X(1.2) + 0.5, 3.9, WALL + 0.06, BAND); // bovenlicht-veld
  k.pane(X(1.2), 3.0, 3.7, 0.8, { colour: C.white, cols: 3, rows: 1, frame: 0.05 });
  k.mat('natuursteen').block(X(2.35) - 0.0, 0, 0, X(2.75), 3.9, WALL + 0.07, C.stone); // pijler
  k.block(W / 2 - 0.5, 0, 0, W / 2, 3.9, WALL + 0.07, C.stone);
  k.block(-W / 2, 0, 0, W / 2, 0.4, WALL + 0.05, C.stoneDark); // plint
  // fries met firmanaam (groen-grijze steen, vergulde letters; naam gelezen op Commons 2010)
  k.mat('natuursteen').block(X(2.75), 3.6, 0, W / 2 - 0.5, 4.3, WALL + 0.08, '9ea08a');
  k.sign('VAN GEND & LOOS - H. COLIGNON & Co', X(5.45), 3.75, WALL + 0.08, { font: archivo, fit: 5.0, size: 0.3, depth: 0.02, colour: 'd7c27a', curveSegments: 1 });
  // luifel boven de pui (licht, schuin)
  k.mat('schrijnwerk').ledge(X(2.4), W / 2 - 0.3, 3.5, [[0.1, 0], [1.0, -0.35], [1.0, -0.28], [0.1, 0.1]], 'e6e0c0');
  // waterlijsten en dakrand
  k.mat('natuursteen');
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, 4.3, steppedProfile([[0.14, 0.1], [0.2, 0.12]]), BAND);
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, 7.55, steppedProfile([[0.1, 0.1], [0.14, 0.1]]), BAND);
    k.ledge(-W / 2 - 0.04, W / 2 + 0.04, GATE - 0.1, steppedProfile([[0.18, 0.12], [0.3, 0.12]]), BAND);
  stepCaps(gable, GATE, BAND);
  // Basarz (deli, OSM 2025): rode vlag op een korte stok boven de luifel, wit klein opschrift (Mapillary 808809846732521, 2020-06-20)
  k.at({ x: X(7.0), yaw: 0.7 }, () => merkUithang(k, 'Basarz', { x: 0, y: 3.85, z: WALL, w: 0.8, h: 0.55, d: 0.02, uit: 0.06, tekst: 'basarz', bg: 'e24a3c', fg: 'f6f1ea', font: 'archivoBlack', frac: 0.42 }));
  // boogvelden boven de ronde ramen van de derde laag: ruitmotief (twee blokjes) overgeslagen
}

// ── Vismarkt 36 (gemeentelijk monument 1903): rode baksteen met witte banden, spitsboogarcade, rondboogramen; BAG 7,3 m, goot 15,8 m ──
const g36 = gevel('0014100010946352', [-87.9, 257.2], [-81.4, 253.9]);
{
  k.node('vm36-voor');
  const W = g36.breedte, X = (u) => u - W / 2;
  const BRICK = '9a4e3d', BAND = 'efe8d8', TOP = 13.0;
  const AX = [1.25, 3.55, 5.85];
  const holes = [];
  for (const u of AX) holes.push(pointedHole(X(u), 0.4, 2.0, 1.9));
  for (const u of AX) { holes.push(roundHole(X(u), 5.05, 7.7, 1.5)); holes.push(roundHole(X(u), 9.4, 11.4, 1.3)); }
  k.mat('baksteen').slab(rect(-W / 2, 0, W / 2, TOP), 0, WALL, BRICK, { holes });
  // spitsbogen: donker glas met ijzeren spijlen, witte boogring
  for (const u of AX) {
    k.mat('glas').slab(pointedHole(X(u), 0.4, 2.0, 1.9), -0.02, 0.03, '1d2224', { sides: false });
    k.mat('ijzer');
    for (let i = -4; i <= 4; i++) { const dx = i * 0.21, yt = 2.0 + Math.sqrt(1.9 * 1.9 - (Math.abs(dx) + 0.95) ** 2) - 0.03; k.rod([X(u) + dx, 0.4, 0.07], [X(u) + dx, yt, 0.07], 0.012, C.iron, { n: 4, caps: false }); }
    k.rod([X(u) - 0.95, 1.5, 0.07], [X(u) + 0.95, 1.5, 0.07], 0.012, C.iron, { n: 4, caps: false });
    k.mat('natuursteen');
    pointedRing(X(u), 2.0, 1.9, 0.2, WALL + 0.06, BAND);
    k.block(X(u) - 0.95 - 0.2, 0.2, 0, X(u) - 0.95, 2.0, WALL + 0.06, BAND);
    k.block(X(u) + 0.95, 0.2, 0, X(u) + 0.95 + 0.2, 2.0, WALL + 0.06, BAND);
    k.block(X(u) - 1.15, 0, 0, X(u) + 1.15, 0.4, WALL + 0.08, '8a8478');
  }
  // rondboogramen (hoog, met tussenregel en bovenlicht)
  for (const u of AX) {
    k.pane(X(u), 5.05, 7.7, 1.5, { colour: C.white, cols: 2, rows: 3, transom: 6.4, top: { cols: 2, rows: 2 }, arched: 0.69, frame: 0.07 });
    roundSurround(X(u), 5.05, 7.7, 1.5, BAND, { side: 0.14, band: 0.16 });
    k.pane(X(u), 9.4, 11.4, 1.3, { colour: C.white, cols: 2, rows: 2, transom: 10.4, top: { cols: 2, rows: 2 }, arched: 0.58, frame: 0.07 });
    roundSurround(X(u), 9.4, 11.4, 1.3, BAND, { side: 0.14, band: 0.16 });
  }
  quoins(W, 5.0, 12.4, 0.62, BAND);
  // Slijterij Groningen (OSM 2020-03; Mapillary 808809846732521, 2020-06-20): zwart bord met witte hoofdletters in de eerste spitsboog,
  // twee zwarte vlaggen (witte fles + opschrift) op stokken boven de bogen; rode Basarz-vlag (naam van de buurman op 34) bij de linkerpijler
  merkBord(k, 'Slijterij Groningen', { x: X(AX[0]), y: 1.75, z: 0.03, w: 1.15, h: 0.62, tekst: 'SLIJTERIJ\nGRONINGEN', bg: '151515', fg: 'f2efe6', font: 'archivo', bordDiepte: 0.04, depth: 0.012, frac: 0.8 });
  for (const u of [AX[0] + 1.15, AX[1] + 1.15]) k.at({ x: X(u), yaw: 0.7 }, () => merkUithang(k, 'Slijterij Groningen', { x: 0, y: 3.0, z: WALL, w: 0.8, h: 0.6, d: 0.02, uit: 0.06, tekst: 'SLIJTERIJ\nGRONINGEN', bg: '151515', fg: 'f2efe6', font: 'archivo', frac: 0.3 }));
  k.at({ x: X(0.15), yaw: 0.7 }, () => merkUithang(k, 'Basarz', { x: 0, y: 3.1, z: WALL, w: 0.8, h: 0.6, d: 0.02, uit: 0.06, tekst: 'basarz', bg: 'e24a3c', fg: 'f6f1ea', font: 'archivoBlack', frac: 0.42 }));
  k.mat('natuursteen');
  // waterlijst boven de arcade, tussenband en kroonlijst
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, 4.45, steppedProfile([[0.12, 0.12], [0.2, 0.14], [0.26, 0.1]]), BAND);
  k.ledge(-W / 2, W / 2, 8.6, steppedProfile([[0.06, 0.08], [0.1, 0.1]]), BAND);
  k.ledge(-W / 2, W / 2, 12.2, steppedProfile([[0.12, 0.1], [0.2, 0.12], [0.3, 0.14], [0.45, 0.2], [0.5, 0.1]]), BAND);
  // tandlijst onder de kroonlijst
  for (let x = -W / 2 + 0.15; x < W / 2 - 0.1; x += 0.3) k.block(x, 11.98, 0, x + 0.14, 12.2, WALL + 0.12, BAND);
}

// ── Vismarkt 38 (Marktkantoor): smal baksteenpand, twee witte vensterparen, witte fries, donker pannendak; BAG 3,9 m, goot 10,4 m ──
const g38 = gevel('0014100010948905', [-91.3, 259.1], [-87.9, 257.2]);
{
  k.node('vm38-voor');
  const W = g38.breedte, X = (u) => u - W / 2;
  const BRICK = '84503c', TOP = 9.3;
  const holes = [];
  const AX = [1.05, 2.85];
  for (const u of AX) for (const [y0, y1] of [[4.0, 5.9], [6.85, 8.6]]) holes.push(rect(X(u) - 0.65, y0, X(u) + 0.65, y1));
  holes.push(rect(-W / 2 + 0.12, 0.35, -W / 2 + 2.3, 3.0)); // etalage links
  holes.push(rect(-W / 2 + 2.45, 0.05, W / 2 - 0.12, 3.0)); // deur rechts
  k.mat('baksteen').slab(rect(-W / 2, 0, W / 2, TOP), 0, WALL, BRICK, { holes });
  for (const u of AX) for (const [y0, y1] of [[4.0, 5.9], [6.85, 8.6]]) {
    k.pane(X(u), y0, y1, 1.3, { colour: 'ece9e0', cols: 2, rows: 3, frame: 0.06 });
    surround(X(u), y0, y1, 1.3, 'ece9e0', { side: 0.04, lintel: 0.1, sill: 0.04, d: 0.05 });
  }
  // brede rollagen boven de ramen (donkerder baksteen)
  k.mat('baksteen');
  for (const u of AX) for (const y1 of [5.9, 8.6]) k.block(X(u) - 0.75, y1 + 0.1, 0, X(u) + 0.75, y1 + 0.3, WALL + 0.02, '7a4636');
  // pui: witte kozijnen, glas, deur; fries met merknaam (iRepair, 2020)
  k.pane(-W / 2 + 1.2 + 0.0, 0.35, 3.0, 2.18, { colour: 'f2f2ee', cols: 2, rows: 2, transom: 2.4, top: { cols: 2, rows: 1 }, frame: 0.07 });
  k.pane(-W / 2 + 2.45 + (W / 2 - 0.12 - (-W / 2 + 2.45)) / 2, 0.05, 3.0, W / 2 - 0.12 - (-W / 2 + 2.45), { colour: 'f2f2ee', cols: 1, rows: 3, panel: 0.9, panelColour: 'c3382e', frame: 0.07 });
  k.mat('natuursteen').block(-W / 2, 3.05, 0, W / 2, 3.7, WALL + 0.1, 'f2f2ee');
  k.block(-W / 2, 0, 0, W / 2, 0.35, WALL + 0.04, '5a5650');
  // Mapillary 198100488808675 (2020): rode vette ronde letters iRepair op de witte fries; haaks bord links: rood vlak
  // met wit 'iRepair' boven een wit vlak met donkerblauw 'CALLSHOP'
  k.mat('neon'); letters(k, 'iRepair', -W / 2 + 1.75, 3.38, WALL + 0.1, 2.3, 0.42, { font: 'archivoBlack', colour: 'e03a2f', depth: 0.03 });
  merkUithang(k, 'iRepair', { x: -W / 2 + 0.2, y: 3.5, z: WALL + 0.1, w: 0.75, h: 0.22, d: 0.07, uit: 0.04, bg: 'd8262f', fg: 'f4f4f0', font: 'archivoBlack', frac: 0.62 });
  merkUithang(k, 'Callshop', { x: -W / 2 + 0.2, y: 3.26, z: WALL + 0.1, w: 0.75, h: 0.24, d: 0.07, uit: 0.04, tekst: 'CALLSHOP', bg: 'f2f2ee', fg: '1f2a5c', font: 'archivo', frac: 0.62 });
  // fries en dakrand
  k.mat('natuursteen');
  k.block(-W / 2 - 0.02, 8.75, 0, W / 2 + 0.02, 9.3, WALL + 0.06, 'efede6');
  k.mat('dak').ledge(-W / 2 - 0.05, W / 2 + 0.05, 9.25, steppedProfile([[0.3, 0.1], [0.5, 0.08]]), '2c2a28');
  k.mat('natuursteen').ledge(-W / 2 - 0.02, W / 2 + 0.02, 3.7, steppedProfile([[0.18, 0.08], [0.3, 0.06]]), 'e8e6df');
}

// ── Vismarkt 40 / Haddingestraat 2 (1723, RCE 18720): halsgevel met wit beeldhouwwerk, bordes met voluten; BAG 8,9 m, goot 13,2 m ──
const g40 = gevel('0014100010941698', [-99.3, 263], [-91.3, 259.1]);
{
  k.node('vm40-voor');
  const W = g40.breedte, X = (u) => u - W / 2;
  const BRICK = '86563f', WHITE = 'ece6d6', GATE = 13.2, TOP = 19.8;
  const AX = [1.72, 4.45, 7.25];
  const holes = [];
  holes.push(rect(X(AX[0]) - 0.52, 0.9, X(AX[0]) + 0.52, 3.4)); // deur
  holes.push(rect(X(AX[0]) - 0.52, 3.45, X(AX[0]) + 0.52, 4.7)); // waaier
  for (const [u, w] of [[AX[1], 1.4], [AX[2], 1.5]]) holes.push(rect(X(u) - w / 2, 1.56, X(u) + w / 2, 5.27));
  for (const u of AX) { holes.push(rect(X(u) - 0.75, 6.67, X(u) + 0.75, 9.47)); holes.push(rect(X(u) - 0.75, 10.8, X(u) + 0.75, 12.6)); }
  k.mat('baksteen').slab(rect(-W / 2, 0, W / 2, GATE), 0, WALL, BRICK, { holes });
  // ramen
  k.pane(X(AX[0]), 0.9, 3.4, 1.04, { colour: C.black, panel: 3.3, panelColour: C.black, frame: 0.09 });
  k.pane(X(AX[0]), 3.45, 4.7, 1.04, { colour: WHITE, glass: '3a3d40', cols: 4, rows: 2, frame: 0.05 }); // bovenlicht met houtsnijwerk
  for (const [u, w] of [[AX[1], 1.4], [AX[2], 1.5]]) k.pane(X(u), 1.56, 5.27, w, { colour: WHITE, glass: '23282b', cols: 1, rows: 2, transom: 4.55, top: { cols: 2, rows: 1 }, frame: 0.07 });
  for (const u of AX) {
    k.pane(X(u), 6.67, 9.47, 1.5, { colour: WHITE, cols: 2, rows: 3, transom: 8.45, top: { cols: 2, rows: 2 }, frame: 0.07 });
    k.pane(X(u), 10.8, 12.6, 1.5, { colour: WHITE, cols: 2, rows: 3, frame: 0.07 });
  }
  // omlijstingen (wit) en rollagen (donkerder baksteen) boven de ramen
  surround(X(AX[0]), 0.9, 3.4, 1.04, WHITE, { side: 0.18, lintel: 0.12 });
  surround(X(AX[0]), 3.45, 4.7, 1.04, WHITE, { side: 0.18, lintel: 0.14, sill: 0.05 });
  for (const [u, w] of [[AX[1], 1.4], [AX[2], 1.5]]) surround(X(u), 1.56, 5.27, w, WHITE, { side: 0.14, lintel: 0.16, sill: 0.1 });
  for (const u of AX) { surround(X(u), 6.67, 9.47, 1.5, WHITE, { side: 0.1, lintel: 0.12 }); surround(X(u), 10.8, 12.6, 1.5, WHITE, { side: 0.1, lintel: 0.12 }); }
  k.mat('baksteen');
  for (const u of AX) for (const y1 of [9.47, 12.6]) k.arch(X(u), y1 + 0.3, 1.9, 0.12, 0.22, 0, WALL + 0.02, '74402f');
  // zonneschermen boven de pui-ramen (zwart, opgerold)
  k.mat('schrijnwerk');
  for (const [u, w] of [[AX[1], 1.4], [AX[2], 1.5]]) k.ledge(X(u) - w / 2 - 0.1, X(u) + w / 2 + 0.1, 5.35, [[0.05, 0], [0.75, -0.55], [0.8, -0.48], [0.1, 0.05]], '121315');
  // waterlijst boven de pui, kroonlijst
  k.mat('natuursteen');
  k.ledge(-W / 2 - 0.03, W / 2 + 0.03, 5.5, steppedProfile([[0.08, 0.08], [0.12, 0.08]]), WHITE);
  k.ledge(-W / 2 - 0.04, W / 2 + 0.04, 13.1, steppedProfile([[0.14, 0.12], [0.26, 0.12], [0.34, 0.14]]), WHITE);
  // halsgevel: witte buitenrand met cartouche, baksteen binnenin
  const outer = gableOutline('klok', { x0: -W / 2, x1: W / 2, y0: GATE, top: TOP, neck: 4.4, waist: 3.0 });
  const inner = gableOutline('klok', { x0: -W / 2 + 0.5, x1: W / 2 - 0.5, y0: GATE, top: 17.0, neck: 3.4, waist: 2.9 });
  const gwin = rect(-0.7, 13.95, 0.7, 15.35);
  k.mat('natuursteen').slab(outer, 0, WALL + 0.04, WHITE, { holes: [gwin] });
  k.mat('baksteen').slab(inner, 0, WALL + 0.07, BRICK, { holes: [gwin] });
  k.pane(0, 13.95, 15.35, 1.4, { colour: WHITE, cols: 2, rows: 2, frame: 0.06 });
  surround(0, 13.95, 15.35, 1.4, WHITE, { side: 0.1, lintel: 0.14, d: 0.1 });
  // ronde vensters in het wit beeldhouwwerk, wapenschild eronder en voluten langs de hals
  for (const dx of [-0.32, 0.28]) { k.mat('natuursteen').slab(disc(dx, 18.1, 0.36), 0, WALL + 0.1, 'd9d2c0'); k.mat('glas').slab(disc(dx, 18.1, 0.25), 0, WALL + 0.11, '262b2e', { sides: false }); }
  k.mat('natuursteen').slab([[-0.45, 17.5], [0.45, 17.5], [0.3, 16.75], [0, 16.5], [-0.3, 16.75]], 0, WALL + 0.12, WHITE);
  for (const s of [-1, 1]) {
    k.mat('natuursteen').slab(disc(s * 1.75, 17.2, 0.28), 0, WALL + 0.11, WHITE);
    k.slab(disc(s * 2.0, 18.3, 0.22), 0, WALL + 0.11, WHITE);
    k.slab(disc(s * (W / 2 - 0.3), GATE + 0.55, 0.32), 0, WALL + 0.1, WHITE);
    k.block(s * (W / 2 - 0.3) - 0.2, GATE + 0.05, 0, s * (W / 2 - 0.3) + 0.2, GATE + 0.3, WALL + 0.1, WHITE);
  }
  // bordes met trap en voluten (zandsteen, voor de deur)
  k.mat('natuursteen');
  const dx = X(AX[0]);
  for (let i = 0; i < 4; i++) k.block(dx - 1.0, 0, 0, dx + 1.0, 0.9 - 0.22 * i, 0.86 + 0.26 * i, 'a89c7c');
  for (const s of [-1, 1]) { k.block(dx + s * 1.0 - 0.14, 0, 0, dx + s * 1.0 + 0.14, 1.25, 1.7, 'a09474'); k.block(dx + s * 1.0 - 0.17, 1.25, 0, dx + s * 1.0 + 0.17, 1.4, 1.75, 'b3a888'); }
  // naamletters (wit, losse letters) tussen pui en eerste verdieping
  k.mat('schrijnwerk').sign('YAYA', X(AX[1]) + 0.1, 5.85, WALL + 0.02, { font: archivo, size: 0.6, depth: 0.04, colour: 'f4f2ec', tracking: 0.45, curveSegments: 1 });
}

// ── Vismarkt 40, zijgevel aan de Haddingestraat (22 m): licht gestucte gevel met voegen, hoge begane grond, twee lagen ramen onder een lijst.
//    Bronnen: RCE 20365389 (1998, zwart-wit, schuin van voren: indeling en lijst), Mapillary 5681409018567776 (2020-06-22) en
//    968823323927909 (2020-06-20): hoekvak, YAYA-letters, zwarte plint, zonnescherm. Hoek met de Vismarkt = links (x = −W/2). ──
const g40z = gevel('0014100010941698', [-99.3, 263], [-89.2, 282.5]);
{
  k.node('vm40-zij');
  const W = g40z.breedte, X = (d) => d - W / 2; // d = afstand tot de hoek met de Vismarkt
  const STUC = 'e8e0c8', LIJST = 'f0ead8', VOEG = 'd2c9ae', TOP = 11.4, PLINT = 0.9;
  const GW = [[1.6, 1.3], [6.0, 0.9], [7.4, 0.9], [8.8, 0.9], [12.4, 0.9], [13.8, 0.9], [17.2, 0.9], [19.0, 0.9]]; // begane grond
  const FW = [1.6, 6.0, 8.8, 12.4, 15.0, 17.8, 20.6]; // eerste verdieping (alle 1,0 m)
  const G0 = 0.95, G1 = 4.1, F0 = 6.3, F1 = 9.4;
  const holes = [...GW.map(([d, w]) => rect(X(d) - w / 2, G0, X(d) + w / 2, G1)), ...FW.map((d) => rect(X(d) - 0.5, F0, X(d) + 0.5, F1)), rect(X(20.9) - 0.5, 0.05, X(20.9) + 0.5, 2.7)];
  k.mat('pleister').slab(rect(-W / 2, 0, W / 2, TOP), 0, WALL, STUC, { holes });
  /** Stucomlijsting (pleister): stijlen, dorpel, latei. */
  const omlijst = (x, y0, y1, w, { side = 0.1, lintel = 0.14, sill = 0.08 } = {}) => {
    k.mat('pleister');
    k.block(x - w / 2 - side, y0 - sill, WALL - 0.03, x - w / 2, y1 + lintel, WALL + 0.06, LIJST);
    k.block(x + w / 2, y0 - sill, WALL - 0.03, x + w / 2 + side, y1 + lintel, WALL + 0.06, LIJST);
    k.block(x - w / 2 - side, y1, WALL - 0.03, x + w / 2 + side, y1 + lintel, WALL + 0.08, LIJST);
    k.block(x - w / 2 - side - 0.03, y0 - sill, WALL - 0.03, x + w / 2 + side + 0.03, y0, WALL + 0.1, LIJST);
  };
  for (const [d, w] of GW) {
    k.pane(X(d), G0, G1, w, { colour: '2a2d2f', glass: '1f2528', cols: w > 1 ? 2 : 1, rows: 2, transom: 3.3, top: { cols: w > 1 ? 2 : 1, rows: 1 }, frame: 0.06 });
    omlijst(X(d), G0, G1, w);
  }
  for (const d of FW) {
    k.pane(X(d), F0, F1, 1.0, { colour: 'f1eee4', glass: '252c30', cols: 2, rows: 3, transom: 8.4, top: { cols: 2, rows: 2 }, frame: 0.06 });
    omlijst(X(d), F0, F1, 1.0);
  }
  k.pane(X(20.9), 0.05, 2.7, 1.0, { colour: '2a2d2f', panel: 1.7, panelColour: '2a2d2f', frame: 0.07 });
  omlijst(X(20.9), 0.05, 2.7, 1.0, { sill: 0 });
  // voegen (ashlar-lagen om de 0,62 m), onderbroken bij de ramen
  const spans = [...GW.map(([d, w]) => [X(d) - w / 2 - 0.15, X(d) + w / 2 + 0.15, G0 - 0.1, G1 + 0.3]), ...FW.map((d) => [X(d) - 0.65, X(d) + 0.65, F0 - 0.1, F1 + 0.3]), [X(20.9) - 0.7, X(20.9) + 0.7, 0, 3.0]];
  const ys = []; for (let y = PLINT + 0.3; y < TOP - 0.3; y += 0.62) ys.push(y);
  k.mat('pleister');
  for (const y of ys) {
    let segs = [[-W / 2, W / 2]];
    for (const [a, b, c, e] of spans) {
      if (y + 0.03 <= c || y >= e) continue;
      segs = segs.flatMap(([s0, e0]) => (b <= s0 || a >= e0 ? [[s0, e0]] : [[s0, Math.min(e0, a)], [Math.max(s0, b), e0]].filter(([q, r]) => r - q > 0.05)));
    }
    for (const [q, r] of segs) k.block(q, y, WALL - 0.03, r, y + 0.03, WALL + 0.006, VOEG);
  }
  // zwarte plint (graffiti-vlak in 2020), band onder de eerste verdieping en kroonlijst
  k.mat('natuursteen').block(-W / 2, 0, 0, W / 2, PLINT, WALL + 0.04, '28292b');
  k.mat('pleister');
  k.block(-W / 2 - 0.02, 5.0, WALL - 0.055, W / 2 + 0.02, 5.18, WALL + 0.05, LIJST);
  k.at({ z: -0.02 }, () => k.ledge(-W / 2 - 0.04, W / 2 + 0.04, TOP - 0.2, steppedProfile([[0.2, 0.12], [0.3, 0.12], [0.42, 0.14]]), LIJST));
  // zwarte zonneschermen: hoekraam begane grond en drie ramen eerste verdieping (Mapillary 2020; in 1998 gestreept)
  k.mat('schrijnwerk');
  for (const [d, w, y] of [[1.6, 1.3, 4.35], [1.6, 1.0, 9.55], [6.0, 1.0, 9.55], [8.8, 1.0, 9.55]]) k.ledge(X(d) - w / 2 - 0.1, X(d) + w / 2 + 0.1, y, [[0.05, 0], [0.7, -0.5], [0.75, -0.43], [0.1, 0.05]], '121315');
  // regenpijp bij de hoek en YAYA-letters (donker, ruim gespatieerd) op de witte muur
  k.mat('ijzer').rod([X(0.3), PLINT, WALL + 0.06], [X(0.3), TOP - 0.2, WALL + 0.06], 0.045, 'a9a69d', { n: 6, caps: false });
  k.mat('schrijnwerk').sign('YAYA', X(2.1), 5.45, WALL + 0.02, { font: archivo, size: 0.55, depth: 0.03, colour: '2b2b2b', tracking: 0.45, curveSegments: 1 });
}

save('vismarkt-34-40', k, [
  { knoop: 'vm34-voor', bag: '0014100010923287', gevel: g34 },
  { knoop: 'vm36-voor', bag: '0014100010946352', gevel: g36 },
  { knoop: 'vm38-voor', bag: '0014100010948905', gevel: g38 },
  { knoop: 'vm40-voor', bag: '0014100010941698', gevel: g40 },
  { knoop: 'vm40-zij', bag: '0014100010941698', gevel: g40z },
], { bron: 'docs/panden/vismarkt-34-40.md', append: true });
