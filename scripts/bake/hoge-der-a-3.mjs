// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoge der A, plak 3 (de wand langs de Aa, van noord (links) naar zuid (rechts) gezien vanaf de kade):
// 21 (London, witte pakhuisgevel met hijsluifel en balkonnen), 20 (baksteen, drie assen, blokkenkroonlijst),
// strook in het BAG-gat 20|19 (zijmuur met groene deur), 19 (baksteen met bordes, schilddak met schoorsteenpijp),
// 18 (baksteen met louvre-luiken, bordes met stoeppalen, kroonlijst op consoles), strook in het BAG-gat 18|17
// (gang met rondboogpoortje), 17 (gepleisterd, grijze rustica-onderbouw, fronton-vensters, hoge kroonlijst),
// 16 (Batavia: vijf assen, hoekpand met de zijgevel aan de Brugstraat-kant, hoog schilddak met twee schoorstenen).
// Zie docs/panden/hoge-der-a-3.md. Bakken: node scripts/bake/hoge-der-a-3.mjs.
// Assen per knoop: x rechts gezien vanaf de kade (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
// Maten: uit de foto's gerectificeerd met een perspectieftransformatie op de vier gevelhoeken (100 px/m), horizontaal op
// de BAG-breedte, verticaal op een deurhoogte/BAG-nok; zie de doc voor gezien vs geschat.
import { createKit, steppedProfile } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const archHole = (x0, y0, x1, y1, rise) => {
  const n = 6, pts = [[x0, y0], [x1, y0]];
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, x = x0 + (x1 - x0) * t, u = (2 * (x - x0)) / (x1 - x0) - 1;
    pts.push([x, y1 + rise * (1 - u * u)]);
  }
  return pts;
};
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Schilddak achter een gevel: voorvlak van de goot (y0, z = uit) naar een kortere nok (y1, z = -zr), zijvlakken terug tot -diep. */
const hipRoof = (x0, x1, y0, y1, xr0, xr1, zr, diep, col, { uit = 0.4 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [xr1, y1, -zr], [xr0, y1, -zr], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Smal BAG-gat: richting van de buurgevel, breedte = het gat langs de gevel, anker in het midden. */
const gapStrip = (a, b, ref) => {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, off = 0.12;
  const breedte = +Math.max(0.2, Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1])).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
/** Schuine band langs een gevelrand (dakrand van een puntgevel). */
const verge = (x0, y0, x1, y1, dik, col, z1 = WALL + 0.07) => k.slab([[x0, y0], [x1, y1], [x1, y1 - dik], [x0, y0 - dik]], 0, z1, col);
/** Horizontale voegen in gestucte vlakken (ondiepe groeven). */
const grooves = (x0, x1, y0, y1, step, col, cut = []) => {
  for (let y = y0 + step; y < y1 - 0.05; y += step) {
    let segs = [[x0, x1]];
    for (const [a, b, ya, yb] of cut) if (y > ya - 0.02 && y < yb + 0.02) segs = segs.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b), q]]);
    for (const [p, q] of segs) if (q - p > 0.05) k.block(p, y, WALL, q, y + 0.025, WALL + 0.008, col);
  }
};
/** Louvre-luik (open, plat tegen de muur): kader + schuine lamellen. */
const shutter = (x0, x1, y0, y1, col = 'e4dfcc', slat = 'c9c3ac') => {
  k.mat('schrijnwerk').block(x0, y0, WALL, x1, y1, WALL + 0.045, col);
  for (let y = y0 + 0.12; y < y1 - 0.08; y += 0.15) k.block(x0 + 0.04, y, WALL + 0.045, x1 - 0.04, y + 0.045, WALL + 0.075, slat, { skip: ['back', 'bottom'] });
};
/** Gat in de muurplaat voor een venster (rechthoek of boog; y1 = bovenkant inclusief boog). */
const holeOf = (s, w) => (w.arch ? archHole(s(w.x0), w.y0, s(w.x1), w.y1 - w.arch, w.arch) : rect(s(w.x0), w.y0, s(w.x1), w.y1));
/** Venster met kozijn, witte omlijsting, dorpel en (bak)stenen strek. */
function dress(s, w, C) {
  const x = s((w.x0 + w.x1) / 2), ww = w.x1 - w.x0, rise = w.arch ?? 0;
  k.pane(x, w.y0, w.y1 - rise, ww, { colour: w.frame ?? C.sash, glass: C.glass, cols: w.cols ?? 2, rows: w.rows ?? 1, transom: w.tr ?? null, rail: w.rail ?? null, frame: w.fr ?? 0.07, arched: rise });
  const sur = w.sur ?? 0.1;
  if (sur > 0 && !rise) {
    k.mat('pleister');
    k.block(s(w.x0) - sur, w.y0, 0, s(w.x0), w.y1 + 0.04, WALL + 0.04, C.white);
    k.block(s(w.x1), w.y0, 0, s(w.x1) + sur, w.y1 + 0.04, WALL + 0.04, C.white);
    k.block(s(w.x0) - sur, w.y1, 0, s(w.x1) + sur, w.y1 + 0.04 + sur * 0.8, WALL + 0.045, C.white);
  }
  if (w.sill !== false) k.mat('natuursteen').block(s(w.x0) - 0.1, w.y0 - 0.1, 0, s(w.x1) + 0.1, w.y0, WALL + 0.09, C.sill);
  if (w.lint !== false && C.lint) k.mat('baksteen').arch(x, w.y1 + (rise ? 0.02 : 0.13), ww + 0.5, 0, 0.3, 0, WALL + 0.03, C.lint);
}
/** Blokkenkroonlijst: fascia, tandlijst en kroonlijst; y0 = onderkant, over = uitstek links/rechts. */
function cornice(L, R, y0, { C, h = 0.55, over = 0.1, dent = 0.3, crown = [[0.12, 0.09], [0.26, 0.1], [0.4, 0.12]], dentH = 0.16 }) {
  k.mat('pleister');
  k.block(L - over, y0, 0, R + over, y0 + h, WALL + 0.06, C.white);
  for (let x = L - over + 0.06; x < R + over - 0.12; x += dent) k.block(x, y0 + h, WALL + 0.04, x + dent * 0.5, y0 + h + dentH, WALL + 0.2, C.white, { skip: ['back', 'bottom'] });
  k.ledge(L - over, R + over, y0 + h + dentH, prof(crown), C.white, { ends: true });
  return y0 + h + dentH + crown.reduce((a, [, hh]) => a + hh, 0);
}
/** Bordes met trap: stenen blokken (voorwand) vóór de gevellijn. */
function stoop(x0, x1, hi, { depth = 1.05, steps = 5, tread = 0.3, col = '8c8a86', side = 'front' } = {}) {
  k.mat('natuursteen');
  k.block(x0, 0, WALL, x1, hi, WALL + depth, col);
  const riser = hi / (steps + 1);
  for (let i = 1; i <= steps; i++) k.block(x0 - 0.04, 0, WALL + depth, x1 + 0.04, hi - i * riser, WALL + depth + i * tread, col);
}
/** Stoeppaal (natuursteen) vóór een bordes. */
const post = (x, z, col = '8c8a86', h = 0.95) => { k.mat('natuursteen').block(x - 0.12, 0, z - 0.12, x + 0.12, h, z + 0.12, col); k.turned(x, h, z, [[0, 0.1], [0.06, 0.07], [0.1, 0.0]], col, { n: 8 }); };
/** Gesmeed hek: bovenregel en stijlen langs x0→x1 op hoogte y (z vast). */
const railing = (x0, x1, y, z, h = 0.9, col = '23262a', gap = 0.16) => {
  k.mat('ijzer').block(x0, y + h - 0.03, z - 0.02, x1, y + h, z + 0.02, col);
  for (let x = x0; x <= x1 + 0.001; x += gap) k.block(x - 0.012, y, z - 0.012, x + 0.012, y + h, z + 0.012, col, { skip: ['top', 'bottom'] });
};
/** Schoorsteen: bakstenen schacht met een metalen afdekplaat. */
const chimney = (x0, x1, y0, y1, zc, brick, cap = '8a8e92') => {
  k.mat('baksteen').block(x0, y0, zc - 0.45, x1, y1, zc + 0.45, brick);
  k.mat('ijzer').block(x0 - 0.18, y1, zc - 0.65, x1 + 0.18, y1 + 0.08, zc + 0.65, cap);
};

const WHITE = 'f1efe8', SILL = 'b4b1a8';

// ── Hoge der A 21 (BAG 0014100010917806; rijksmonument 18526, "Pakhuis London"): witgeschilderde baksteengevel met
//    puntgevel (nok 11,6 m), in het midden een diepe sleuf met drie groene balkons en een hijsluifel, links en
//    rechts boogvensters (twee lagen) en kleine vensters (eerste verdieping), begane grond met een raam links, de
//    deur met naamplaat LONDON en een tweede groene deur. Gezien: Commons 28203681 (HenkvD 2013, van rechts, met vier
//    hoeken gerectificeerd), 62117846 (2016, frontaal) en 11112440 (Wutsje 2010). ──
const g21 = gevel('0014100010917806', [-487.4, 137.4], [-483.7, 143]);
{
  k.node('hda21-voor');
  const W = g21.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ebe7dc', white: WHITE, sash: '1d2a2c', glass: '262d30', door: '1f3d33', green: '2d4a3e', sill: 'cfcbbf', iron: '25282b', pipe: '787d83' };
  const SH = 8.0, TOP = 11.55; // schouders (waar de puntgevel begint) en nok
  const wins = [
    { x0: 0.95, x1: 1.65, y0: 3.0, y1: 4.15, cols: 2, tr: 3.65, sur: 0.09, lint: false },
    { x0: 4.4, x1: 5.15, y0: 3.0, y1: 4.2, cols: 2, tr: 3.65, sur: 0.09, lint: false },
    { x0: 1.05, x1: 1.62, y0: 5.0, y1: 6.0, arch: 0.28, cols: 1, lint: false, sill: false },
    { x0: 4.4, x1: 5.0, y0: 5.15, y1: 6.15, arch: 0.28, cols: 1, lint: false, sill: false },
    { x0: 1.05, x1: 1.62, y0: 7.1, y1: 8.05, arch: 0.28, cols: 1, lint: false, sill: false },
    { x0: 4.4, x1: 5.0, y0: 7.35, y1: 8.35, arch: 0.28, cols: 1, lint: false, sill: false },
    { x0: 0.65, x1: 1.72, y0: 0.85, y1: 2.2, cols: 3, rows: 2, tr: 1.95, sur: 0.1, lint: false },
  ];
  const doors = [rect(s(2.6), 0, s(3.5), 2.05), rect(s(4.75), 0, s(5.7), 2.0)];
  const outline = [[L, 0], [R, 0], [R, SH], [0.05, TOP], [L, SH]];
  k.mat('pleister').slab(outline, 0, WALL, C.wall, { holes: [...wins.map((w) => holeOf(s, w)), ...doors] });
  for (const w of wins) dress(s, w, C);
  // deuren: donkergroen met kleine ruitjes; omlijsting wit, naamplaat LONDON boven de linker
  k.pane(s(3.05), 0, 2.05, 0.9, { z: WALL - 0.08, colour: C.door, glass: '1c2b27', panel: 1.5, panelColour: C.door, cols: 2, transom: 1.55, frame: 0.06 });
  k.pane(s(5.225), 0, 2.0, 0.95, { z: WALL - 0.08, colour: C.door, glass: C.door, panel: 1.95, panelColour: C.door, cols: 1, frame: 0.05 });
  k.mat('pleister');
  for (const [a, b, top] of [[2.6, 3.5, 2.05], [4.75, 5.7, 2.0]]) {
    k.block(s(a) - 0.1, 0, 0, s(a), top + 0.1, WALL + 0.04, C.white);
    k.block(s(b), 0, 0, s(b) + 0.1, top + 0.1, WALL + 0.04, C.white);
    k.block(s(a) - 0.1, top, 0, s(b) + 0.1, top + 0.1, WALL + 0.045, C.white);
  }
  k.block(s(2.05), 2.12, WALL, s(3.55), 2.4, WALL + 0.05, 'f4f2ea');
  k.mat('schrijnwerk').sign('LONDON', s(2.8), 2.2, WALL + 0.052, { font: archivo, fit: 0.95, size: 0.17, depth: 0.012, colour: '15181a', curveSegments: 1 });
  // sleuf: achterwand, drie groene balkonborstweringen en vensters in de achterwand
  // (een echte sleuf dieper dan ~8 cm zou de BAG-schil tonen: daarom vlak met de gevel, balkons uitkragend)
  k.mat('pleister').block(s(2.35), 2.4, WALL, s(3.6), 8.6, WALL + 0.012, '8f918d');
  k.mat('schrijnwerk');
  for (const [y0, y1] of [[2.4, 3.1], [4.3, 5.35], [6.5, 7.55]]) k.block(s(2.38), y0, WALL, s(3.57), y1, WALL + 0.3, C.green);
  for (const [y0, y1] of [[3.2, 3.85], [5.45, 5.95], [7.65, 8.05]]) k.pane(s(3.2), y0, y1, 0.8, { z: WALL + 0.02, colour: C.sash, glass: '20282b', cols: 2, frame: 0.05 });
  // hijsluifel boven de sleuf: groen schuin dak met twee schoren
  k.add([[s(1.1), 10.55, WALL + 0.02], [s(3.45), 10.55, WALL + 0.02], [s(3.45), 9.65, WALL + 1.1], [s(1.1), 9.65, WALL + 1.1]], [[0, 1, 2, 3], [0, 3, 2, 1]], C.green);
  k.block(s(1.1), 9.55, WALL + 0.95, s(3.45), 9.7, WALL + 1.12, C.green);
  for (const x of [1.3, 3.2]) k.rod([s(x), 9.0, WALL + 0.02], [s(x), 9.7, WALL + 1.0], 0.04, '1f3a30', { n: 6 });
  // muurankers en regenpijpen
  k.mat('ijzer');
  for (const [x, y] of [[2.0, 4.8], [2.0, 6.9], [4.8, 4.5], [5.0, 8.6], [1.2, 9.2], [5.6, 6.4], [1.3, 2.95], [5.45, 2.95]]) k.block(s(x) - 0.1, y, WALL, s(x) + 0.1, y + 0.05, WALL + 0.025, C.iron);
  for (const [x, top] of [[0.06, 7.2], [6.37, 7.2]]) {
    k.rod([s(x) + 0.09, 0.05, WALL + 0.08], [s(x) + 0.09, top, WALL + 0.08], 0.05, C.pipe, { n: 6 });
    k.block(s(x) - 0.05, top, WALL, s(x) + 0.28, top + 0.38, WALL + 0.26, C.pipe);
  }
  // puntgevel: dakrand en kopstuk
  verge(L, SH, 0.05, TOP, 0.14, 'cfcbc0', WALL + 0.06);
  verge(0.05, TOP, R, SH, 0.14, 'cfcbc0', WALL + 0.06);
  k.mat('natuursteen').block(-0.45, TOP - 0.45, 0, 0.55, TOP + 0.3, WALL + 0.1, 'e3dfd2');
  roofBack(0.05, R, TOP - 0.05, SH - 0.05, 7.0, 'a65a3c', { uit: 0.0 });
}

// ── Hoge der A 20 (BAG 0014100010924806; rijksmonument 18525): rode baksteengevel, drie assen, kelder + twee
//    lage en een hoge verdieping, witte omlijstingen met baksteen-strekken, deur met witte omlijsting en kap links,
//    blokkenkroonlijst met hijsbalk, schoorsteen. Gezien: Commons 28203675 (HenkvD 2013, gerectificeerd), 11112437. ──
const g20 = gevel('0014100010924806', [-483.7, 143], [-479.1, 150.8]);
{
  k.node('hda20-voor');
  const W = g20.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '613f36', lint: '7a4e42', white: WHITE, sash: '23402f', glass: '25302f', door: '1c3a2c', sill: SILL };
  const COL = [[0.95, 2.45], [3.5, 5.0], [6.2, 7.75]];
  const wins = [
    ...COL.map(([a, b]) => ({ x0: a, x1: b, y0: 8.1, y1: 9.35, cols: 3, rows: 2 })),
    ...COL.map(([a, b]) => ({ x0: a, x1: b, y0: 5.4, y1: 7.35, cols: 3, rows: 2, tr: 6.55 })),
    { x0: 0.95, x1: 2.45, y0: 3.2, y1: 4.65, cols: 3, rows: 2 },
    ...COL.slice(1).map(([a, b]) => ({ x0: a, x1: b, y0: 1.95, y1: 4.6, cols: 3, rows: 3, tr: 3.85 })),
    ...COL.slice(1).map(([a, b]) => ({ x0: a, x1: b, y0: 0.15, y1: 1.25, cols: 3, rows: 2, lint: false })),
  ];
  const door = rect(s(1.1), 0, s(2.1), 2.6);
  const CORN = 9.95;
  k.mat('baksteen').slab(rect(L, 0, R, CORN), 0, WALL, C.brick, { holes: [...wins.map((w) => holeOf(s, w)), door] });
  for (const w of wins) dress(s, w, C);
  // deur met witte omlijsting en kap
  k.pane(s(1.6), 0, 2.6, 1.0, { z: WALL - 0.08, colour: C.door, glass: '1a2a24', panel: 2.45, panelColour: C.door, cols: 2, frame: 0.05 });
  k.mat('pleister');
  k.block(s(0.62), 0, 0, s(1.1), 2.75, WALL + 0.05, C.white);
  k.block(s(2.1), 0, 0, s(2.5), 2.75, WALL + 0.05, C.white);
  k.block(s(0.62), 2.6, 0, s(2.5), 2.78, WALL + 0.05, C.white);
  k.ledge(s(0.35), s(2.75), 2.78, prof([[0.06, 0.07], [0.2, 0.1], [0.3, 0.08]]), C.white, { ends: true });
  // fascia + blokkenkroonlijst + hijsbalk
  const topC = cornice(L, R, CORN, { C, h: 0.5, over: 0.35, dent: 0.33, crown: [[0.15, 0.1], [0.3, 0.1], [0.5, 0.14]] });
  k.mat('schrijnwerk').block(s(4.3), CORN + 0.5, WALL + 0.1, s(4.7), CORN + 1.0, WALL + 0.9, '3a2e24');
  roofBack(L, R, topC + 0.3, 12.1, 5.0, '3b3d42', { uit: 0.35 });
  chimney(s(3.9), s(5.2), 11.6, 13.1, -1.3, '6d3b2f');
}
// strook in het BAG-gat 20|19: zijmuur van 19 (baksteen) met een groene deur
const g19 = gevel('0014100010946128', [-478.1, 151.1], [-474.9, 156.1]);
const gS20 = gapStrip([-479.1, 150.8], [-478.1, 151.1], g19);
{
  k.node('hda20-strook');
  const W = gS20.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L - 0.02, 0, 0, R + 0.02, 6.8, WALL, '563a31');
  k.mat('schrijnwerk').block(L + 0.12, 0.1, WALL, R - 0.1, 2.1, WALL + 0.03, '1f3d33');
}

// ── Hoge der A 19 (BAG 0014100010946128; rijksmonument 18524): donkere baksteen, drie assen, vier lagen (kelder,
//    bel-étage met deur en bordes, verdieping, lage verdieping), witte omlijstingen, blokkenkroonlijst, hoog
//    pannen schilddak met een stalen pijp. Gezien: Commons 28203674 (HenkvD 2013, gerectificeerd), 11783547. ──
{
  k.node('hda19-voor');
  const W = g19.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '583c34', lint: '6f4a3f', white: WHITE, sash: '263a2f', glass: '262e30', door: 'a5612b', sill: SILL };
  // hoogtes uit de gerectificeerde foto, in de vergelijking ronde 1 ~4 % te hoog: Y() schaalt ze (0,96 · y − 0,1)
  const Y = (y) => (y < 0.3 ? y : +(y * 0.96 - 0.1).toFixed(3));
  const COL = [[0.68, 1.75], [2.3, 3.42], [3.97, 5.1]];
  const CORN = Y(9.6);
  const wins = [
    ...COL.map(([a, b]) => ({ x0: a, x1: b, y0: 7.85, y1: 9.1, cols: 2, rows: 2 })),
    ...COL.map(([a, b]) => ({ x0: a, x1: b, y0: 5.0, y1: 7.1, cols: 2, rows: 3, tr: 6.15 })),
    ...COL.slice(1).map(([a, b]) => ({ x0: a, x1: b, y0: 1.6, y1: 4.25, cols: 2, rows: 3, tr: 3.5 })),
    { x0: 0.68, x1: 1.75, y0: 3.4, y1: 4.25, cols: 2, rows: 2, sill: false, lint: true },
    { x0: 2.35, x1: 3.45, y0: 0.05, y1: 1.0, cols: 2, rows: 2, lint: false },
  ].map((w) => ({ ...w, y0: Y(w.y0), y1: Y(w.y1), ...(w.tr != null ? { tr: Y(w.tr) } : {}) }));
  const door = rect(s(0.8), Y(1.5), s(1.75), Y(3.3));
  const kelderDeur = rect(s(3.97), 0, s(5.1), Y(1.0));
  k.mat('baksteen').slab(rect(L, 0, R, CORN), 0, WALL, C.brick, { holes: [...wins.map((w) => holeOf(s, w)), door, kelderDeur] });
  for (const w of wins) dress(s, w, C);
  k.pane(s(1.275), Y(1.5), Y(3.3), 0.95, { z: WALL - 0.08, colour: C.door, glass: '2a2623', panel: Y(3.2), panelColour: C.door, cols: 2, frame: 0.05 });
  k.pane(s(4.535), 0.0, Y(1.0), 1.13, { z: WALL - 0.06, colour: '1c2a24', glass: '202a2b', panel: Y(0.95), panelColour: '1f2c27', frame: 0.05 });
  k.mat('pleister');
  k.block(s(0.55), Y(1.5), 0, s(0.8), Y(4.25), WALL + 0.05, C.white);
  k.block(s(1.75), Y(1.5), 0, s(1.95), Y(4.25), WALL + 0.05, C.white);
  k.block(s(0.55), Y(3.3), 0, s(1.95), Y(3.4), WALL + 0.05, C.white);
  k.block(s(0.4), Y(1.4), 0, s(2.05), Y(1.5), WALL + 0.07, C.white);
  k.mat('natuursteen').block(s(3.87), Y(0.9), 0, s(5.2), Y(1.02), WALL + 0.08, SILL);
  // bordes met trap en hekken; stoeppalen
  stoop(s(0.2), s(2.0), Y(1.5), { depth: 0.95, steps: 5, tread: 0.3 });
  k.mat('ijzer');
  for (const x of [s(0.18), s(2.02)]) k.block(x - 0.02, Y(1.5), WALL + 0.05, x + 0.02, Y(1.5) + 0.9, WALL + 0.95, '23262a', { skip: ['top'] });
  post(s(0.1), WALL + 2.45); post(s(2.1), WALL + 2.45);
  // kroonlijst en schilddak (pannen, korte nok) met stalen pijp
  const topC = cornice(L, R, CORN, { C, h: 0.6, over: 0.3, dent: 0.3, crown: [[0.15, 0.1], [0.32, 0.1], [0.5, 0.14]] });
  hipRoof(L + 0.1, R - 0.1, topC + 0.05, topC + 1.45, s(1.2), s(4.6), 1.6, 4.5, '34363b', { uit: 0.45 });
  k.mat('ijzer').block(s(4.45), topC + 1.4, -1.7, s(4.65), topC + 2.2, -1.5, '9aa0a6');
}

// ── Hoge der A 18 (BAG 0014100010932121; rijksmonument 18523): rode baksteen, drie assen, bordes met zeven treden
//    en stoeppalen, deur met omlijsting en kap, crème louvre-luiken, kroonlijst met consoles, schoorsteen. Gezien:
//    Commons 28203676 (HenkvD 2013, gerectificeerd), 11112431. ──
const g18 = gevel('0014100010932121', [-474.3, 156.1], [-471.6, 162.2]);
{
  k.node('hda18-voor');
  const W = g18.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '633d33', lint: '7c4c3e', white: 'f3f0e6', sash: '1e262e', glass: '232a31', door: 'a8672f', sill: SILL, shut: 'e4dfcc' };
  const CORN = 9.55;
  const wins = [
    { x0: 0.65, x1: 1.95, y0: 8.2, y1: 9.05, cols: 2, rows: 2, sur: 0.09 },
    { x0: 2.65, x1: 4.0, y0: 8.2, y1: 9.05, cols: 2, rows: 2, sur: 0.09 },
    { x0: 4.65, x1: 5.95, y0: 8.2, y1: 9.05, cols: 2, rows: 2, sur: 0.09 },
    { x0: 0.7, x1: 1.95, y0: 5.25, y1: 7.6, cols: 2, rows: 3, tr: 6.5, sur: 0.09 },
    { x0: 2.8, x1: 3.95, y0: 5.25, y1: 7.6, cols: 2, rows: 3, tr: 6.5, sur: 0.09 },
    { x0: 4.8, x1: 5.9, y0: 5.25, y1: 7.6, cols: 2, rows: 3, tr: 6.5, sur: 0.09 },
    { x0: 2.8, x1: 3.95, y0: 2.15, y1: 4.5, cols: 2, rows: 3, tr: 3.5, sur: 0.09 },
    { x0: 4.8, x1: 5.9, y0: 2.15, y1: 4.5, cols: 2, rows: 3, tr: 3.5, sur: 0.09 },
    { x0: 2.8, x1: 4.05, y0: 0.0, y1: 1.25, cols: 2, rows: 2, sur: 0.09, lint: true },
    { x0: 4.7, x1: 5.95, y0: 0.1, y1: 1.15, cols: 2, rows: 2, sur: 0.09 },
    { x0: 0.75, x1: 1.85, y0: 3.75, y1: 4.35, cols: 3, rows: 1, sur: 0.0, sill: false, lint: false, fr: 0.05 },
  ];
  const door = rect(s(0.75), 1.45, s(1.85), 3.65);
  k.mat('baksteen').slab(rect(L, 0, R, CORN), 0, WALL, C.brick, { holes: [...wins.map((w) => holeOf(s, w)), door] });
  for (const w of wins) dress(s, w, C);
  k.pane(s(1.3), 1.45, 3.65, 1.1, { z: WALL - 0.08, colour: C.door, glass: '2a2623', panel: 3.6, panelColour: C.door, cols: 2, frame: 0.06 });
  k.mat('pleister');
  k.block(s(0.5), 1.45, 0, s(0.75), 4.85, WALL + 0.06, C.white);
  k.block(s(1.85), 1.45, 0, s(2.05), 4.85, WALL + 0.06, C.white);
  k.block(s(0.5), 4.35, 0, s(2.05), 4.5, WALL + 0.06, C.white);
  k.ledge(s(0.25), s(2.3), 4.85, prof([[0.08, 0.07], [0.25, 0.12], [0.36, 0.1]]), C.white, { ends: true });
  // crème luiken (open): tweede verdieping vier, eerste verdieping drie
  for (const [a, b] of [[0.08, 0.68], [2.0, 2.75], [4.0, 4.75], [6.05, 6.7]]) shutter(s(a), s(b), 5.15, 7.7, C.shut);
  for (const [a, b] of [[2.5, 2.8], [4.0, 4.75], [6.05, 6.7]]) shutter(s(a), s(b), 2.1, 4.6, C.shut);
  // bordes met trap, stoeppalen en kettingpalen
  stoop(s(0.2), s(2.3), 1.45, { depth: 0.9, steps: 6, tread: 0.3 });
  for (const [x, z] of [[0.1, 1.2], [2.4, 1.2], [0.1, 2.4], [2.4, 2.4]]) post(s(x), WALL + z);
  // kroonlijst op consoles
  const topC = cornice(L, R, CORN, { C, h: 0.75, over: 0.3, dent: 0.55, crown: [[0.14, 0.1], [0.3, 0.1], [0.5, 0.14]], dentH: 0.22 });
  k.mat('pleister');
  for (const x of [-0.12, R - L - 0.1]) k.block(s(x), CORN - 0.2, 0, s(x + 0.34), CORN + 1.0, WALL + 0.22, C.white);
  roofBack(L + 0.3, R - 0.3, topC + 0.1, 11.8, 4.5, '34363b', { uit: 0.45 });
  chimney(s(3.0), s(3.7), 11.0, 12.6, -1.3, '7a463a');
}
// strook in het BAG-gat 18|17: gangmuur met rondboogpoortje
const g17 = gevel('0014100010921045', [-471.2, 163.1], [-467.9, 170.7]);
const gS18 = gapStrip([-471.6, 162.2], [-471.2, 163.1], g17);
{
  k.node('hda18-strook');
  const W = gS18.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').slab(rect(L - 0.02, 0, R + 0.02, 8.7), 0, WALL, '633d33', { holes: [archHole(-0.3, 0, 0.3, 2.2, 0.3)] });
  k.block(-0.3, 0, -0.8, 0.3, 2.5, -0.7, '1c1c1e');
  k.mat('natuursteen').block(L - 0.04, 8.7, 0, R + 0.04, 8.85, WALL + 0.08, SILL);
}

// ── Hoge der A 17 (BAG 0014100010921045; rijksmonument 18522): gepleisterde gevel (19e eeuw), grijze rustica-
//    onderbouw met leeuwenkoppen, crème bovenbouw met vensters onder frontons, louvre-luiken, zware kroonlijst met
//    consoles; bordes met gesmeed hek en lantaarn. Gezien: Commons 11401491 (Wutsje 2010, frontaal), 28203671. ──
{
  k.node('hda17-voor');
  const W = g17.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { plinth: '686e73', cream: 'd5cba9', white: 'ece6d2', dark: '4a4f54', sash: '4a3f36', glass: '252c30', door: '24332f', shut: 'e8e2cc', sill: SILL };
  const COLX = [[1.45, 2.75], [3.75, 5.05], [6.05, 7.35]];
  const wins = [
    { x0: 1.5, x1: 2.7, y0: 2.55, y1: 4.95, cols: 3, rows: 4, tr: 3.8 },
    { x0: 3.8, x1: 5.0, y0: 2.55, y1: 4.95, cols: 3, rows: 4, tr: 3.8 },
    ...COLX.map(([a, b]) => ({ x0: a, x1: b, y0: 6.5, y1: 8.55, cols: 3, rows: 3, tr: 7.55 })),
    ...COLX.map(([a, b]) => ({ x0: a, x1: b, y0: 9.8, y1: 10.45, cols: 3, rows: 1 })),
    { x0: 1.4, x1: 2.8, y0: 0.2, y1: 1.4, cols: 2, rows: 1, sur: 0, lint: false, sill: false },
    { x0: 3.7, x1: 4.6, y0: 0.15, y1: 1.4, cols: 2, rows: 1, sur: 0, lint: false, sill: false },
  ];
  const door = rect(s(6.15), 1.8, s(7.65), 4.4);
  const lowerWins = wins.filter((w) => w.y1 <= 5.0), upperWins = wins.filter((w) => w.y0 >= 6.0);
  k.mat('pleister').slab(rect(L, 0, R, 5.45), 0, WALL, C.plinth, { holes: [...lowerWins.map((w) => holeOf(s, w)), door] });
  k.slab(rect(L, 5.45, R, 10.5), 0, WALL, C.cream, { holes: upperWins.map((w) => holeOf(s, w)) });
  // rustica: horizontale voegen in de onderbouw
  grooves(L, R, 0.1, 5.4, 0.45, '575d62', [...lowerWins.map((w) => [s(w.x0) - 0.15, s(w.x1) + 0.15, w.y0 - 0.1, w.y1 + 0.1]), [s(6.0), s(7.8), 1.7, 4.5]]);
  // ramen: onderbouw (donkere omlijsting), bovenbouw (crème omlijsting met fronton)
  for (const w of lowerWins) {
    const lo = w.y0 > 1;
    dress(s, { ...w, sur: lo ? 0.18 : 0 }, { ...C, white: C.cream, lint: null });
  }
  for (const w of upperWins) dress(s, { ...w, sur: w.y0 > 9 ? 0.0 : 0.16 }, { ...C, white: C.white, lint: null });
  // deur met bovenlicht
  k.pane(s(6.9), 1.8, 4.4, 1.5, { z: WALL - 0.08, colour: C.door, glass: '1c2625', panel: 3.9, panelColour: C.door, cols: 2, transom: 4.0, frame: 0.07 });
  k.mat('pleister').block(s(6.0), 1.8, 0, s(6.15), 5.0, WALL + 0.08, C.cream);
  k.block(s(7.65), 1.8, 0, s(7.8), 5.0, WALL + 0.08, C.cream);
  k.block(s(6.0), 4.4, 0, s(7.8), 4.5, WALL + 0.08, C.cream);
  // kelderdeuren (crème louvre) onder de eerste verdieping
  for (const [a, b] of [[1.4, 2.8], [3.7, 4.6]]) k.mat('schrijnwerk').block(s(a), 0.2, WALL, s(b), 1.4, WALL + 0.03, C.shut);
  // donkere lijst tussen onder- en bovenbouw (met uitstek) en de bandrand
  k.mat('pleister').ledge(L - 0.05, R + 0.05, 5.45, prof([[0.1, 0.08], [0.25, 0.14], [0.3, 0.18]]), C.dark, { ends: true });
  k.block(L, 5.85, 0, R, 6.5, WALL + 0.07, C.cream);
  k.ledge(L - 0.04, R + 0.04, 6.35, prof([[0.1, 0.08], [0.2, 0.1]]), C.white, { ends: true });
  // frontons boven de eerste-verdiepingsvensters
  for (const [a, b] of COLX) {
    const x0 = s(a) - 0.3, x1 = s(b) + 0.3, xc = (x0 + x1) / 2;
    k.mat('pleister');
    k.block(x0, 8.65, 0, x1, 8.78, WALL + 0.1, C.white);
    k.slab([[x0, 8.78], [x1, 8.78], [xc, 9.55]], 0, WALL + 0.08, C.white);
    k.slab([[x0 + 0.18, 8.88], [x1 - 0.18, 8.88], [xc, 9.35]], WALL + 0.08, WALL + 0.12, C.cream);
  }
  // louvre-luiken: eerste verdieping en begane grond
  for (const [a, b] of [[1.05, 1.42], [2.78, 3.12], [3.4, 3.78], [5.02, 5.4], [5.7, 6.04], [7.38, 7.78]]) shutter(s(a), s(b), 6.45, 8.65, C.shut);
  for (const [a, b] of [[1.1, 1.48], [2.72, 3.1], [3.4, 3.78], [5.0, 5.38]]) shutter(s(a), s(b), 2.5, 5.0, C.shut);
  for (const [a, b] of [[1.35, 1.7], [2.2, 2.55]]) shutter(s(a), s(b), 9.75, 10.5, C.shut);
  // kroonlijst op consoles, frieze met lijstwerk
  k.mat('pleister');
  k.ledge(L - 0.05, R + 0.05, 10.5, prof([[0.1, 0.1], [0.2, 0.3], [0.4, 0.16], [0.5, 0.12]]), C.white, { ends: true });
  k.block(L - 0.1, 11.0, 0, R + 0.1, 11.6, WALL + 0.3, C.white);
  for (const v of [0.4, 2.1, 4.15, 6.2, 7.9]) k.block(s(v) - 0.17, 10.4, WALL, s(v) + 0.17, 11.0, WALL + 0.34, C.white);
  k.ledge(L - 0.2, R + 0.2, 11.6, prof([[0.35, 0.08], [0.6, 0.1], [0.75, 0.12]]), C.white, { ends: true });
  roofBack(L - 0.1, R + 0.1, 11.9, 12.7, 4.5, '34363b', { uit: 0.7 });
  k.mat('ijzer').block(s(4.0), 12.3, -1.5, s(4.2), 13.0, -1.3, 'a7acb0');
  // bordes (gebogen trap benaderd) met hek, lantaarn
  k.mat('natuursteen');
  k.block(s(5.6), 0, WALL, R, 1.8, WALL + 1.1, 'a8a8a2');
  for (let i = 1; i <= 5; i++) k.block(s(5.6 - i * 0.25), 0, WALL, s(5.6 - (i - 1) * 0.25), 1.8 - i * 0.3, WALL + 0.95 - i * 0.05, 'a8a8a2');
  railing(s(4.4), s(5.6), 0.5, WALL + 1.0, 1.0, '1f2326', 0.18);
  railing(s(5.6), s(7.9), 1.8, WALL + 1.08, 0.95, '1f2326', 0.18);
  k.mat('ijzer').block(s(5.55), 4.3, WALL, s(5.7), 5.2, WALL + 0.2, '3b6a60'); // lantaarn (patina)
  // grote leeuwenkopjes op de onderbouw (blokjes)
  k.mat('natuursteen');
  for (const v of [1.6, 3.9, 6.0]) k.block(s(v), 5.0, WALL, s(v) + 0.3, 5.3, WALL + 0.1, '555a5f');
}

// ── Hoge der A 16 (BAG 0014100010907052; Batavia; rijksmonument 18521): hoekpand van rode baksteen met vijf assen,
//    kelder + twee verdiepingen + lage verdieping, ingang in het midden met kap, naam BATAVIA, bordes met trap van
//    links, omlopende blokkenkroonlijst onder een hoog schilddak met twee schoorstenen; zijgevel (zuid, aan de
//    Brugstraat-kant) met vier assen. Gezien: Commons 11112423 (Wutsje 2010, schuin, met vier hoeken
//    gerectificeerd). Zijgevel: alleen het geschuinde deel rechts op die foto, de rest geschat. ──
const g16 = gevel('0014100010907052', [-467.9, 170.7], [-464.2, 180.5]);
const g16z = gevel('0014100010907052', [-464.2, 180.5], [-456.6, 177.2]);
const C16 = { brick: '653f33', lint: '7e503d', white: WHITE, sash: '1f2c3e', glass: '262e36', door: '1f2f4a', sill: '9a9992' };
const wins16 = (axes, { door = null } = {}) => [
  ...axes.map((c) => ({ c, y0: 8.65, y1: 9.8, cols: 3, rows: 2, sur: 0.12 })),
  ...axes.map((c) => ({ c, y0: 5.3, y1: 7.55, cols: 3, rows: 4, tr: 6.5, sur: 0.12 })),
  ...axes.filter((c) => c !== door).map((c) => ({ c, y0: 1.85, y1: 4.15, cols: 3, rows: 4, tr: 3.1, sur: 0.12 })),
  ...axes.filter((c) => c !== door).map((c) => ({ c, y0: 0.12, y1: 1.3, cols: 3, rows: 2, sur: 0.1, lint: true })),
].map((w) => ({ ...w, x0: w.c - 0.6, x1: w.c + 0.6 }));
function body16(g, name, axes, { doorAxis = null, long = false } = {}) {
  k.node(name);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const CORN = 10.15;
  const wins = wins16(axes, { door: doorAxis });
  const holes = wins.map((w) => holeOf(s, w));
  if (doorAxis != null) holes.push(rect(s(doorAxis - 0.35), 1.5, s(doorAxis + 0.35), 3.4));
  k.mat('baksteen').slab(rect(L, 0, R, CORN), 0, WALL, C16.brick, { holes });
  for (const w of wins) dress(s, { ...w, sill: true }, { ...C16, sash: C16.sash, sill: C16.sill });
  const over = long ? 0.0 : 0.0;
  const topC = cornice(L - over, R + 0.0, CORN, { C: C16, h: 0.8, over: 0.5, dent: 0.32, crown: [[0.2, 0.08], [0.36, 0.1], [0.55, 0.12]] });
  hipRoof(L + 0.2, R - 0.2, topC + 0.05, 12.7, L + 1.5, R - 1.5, 2.0, 4.2, '35373b', { uit: 0.55 });
  return { W, L, R, s, topC };
}
{
  const { s, L, R } = body16(g16, 'hda16-voor', [1.27, 3.15, 5.1, 7.1, 9.12], { doorAxis: 5.1 });
  // ingang: deur met bovenlicht, witte omlijsting, kap, opschrift BATAVIA
  k.pane(s(5.1), 1.5, 3.4, 0.7, { z: WALL - 0.08, colour: C16.door, glass: '1a2433', panel: 2.8, panelColour: C16.door, cols: 1, transom: 3.0, frame: 0.05 });
  k.mat('pleister');
  k.block(s(4.1), 1.45, 0, s(4.5), 4.5, WALL + 0.07, WHITE);
  k.block(s(5.7), 1.45, 0, s(6.1), 4.5, WALL + 0.07, WHITE);
  k.block(s(4.1), 3.5, 0, s(6.1), 4.45, WALL + 0.06, WHITE);
  k.ledge(s(3.5), s(6.7), 4.45, prof([[0.1, 0.06], [0.3, 0.1], [0.5, 0.1]]), 'dcdad2', { ends: true });
  k.mat('schrijnwerk').sign('BATAVIA', s(5.1), 4.0, WALL + 0.07, { font: archivo, fit: 0.9, size: 0.1, depth: 0.012, colour: 'a29a86', curveSegments: 1 });
  // lantaarns naast de deur
  k.mat('ijzer');
  for (const x of [3.65, 6.55]) { k.block(s(x) - 0.12, 2.9, WALL + 0.05, s(x) + 0.12, 3.5, WALL + 0.3, '22262a'); k.block(s(x) - 0.04, 2.6, WALL, s(x) + 0.04, 2.9, WALL + 0.25, '22262a'); }
  // bordes + trap van links (loopt langs de gevel omhoog), hekken
  k.mat('natuursteen');
  k.block(s(4.0), 0, WALL, s(6.2), 1.45, WALL + 1.05, '9c9a94');
  for (let i = 1; i <= 7; i++) k.block(s(4.0 - i * 0.45), 0, WALL, s(4.0 - (i - 1) * 0.45), 1.45 - i * 0.18, WALL + 0.95, '9c9a94');
  k.block(s(0.7), 0, WALL, s(1.0), 0.5, WALL + 0.95, '9c9a94');
  railing(s(0.7), s(4.0), 0.55, WALL + 1.0, 0.95, '1f2326', 0.2);
  railing(s(4.0), s(6.2), 1.45, WALL + 1.05, 0.95, '1f2326', 0.2);
  // schoorstenen
  chimney(s(6.4), s(7.7), 11.9, 13.3, -1.6, '70402f');
  chimney(s(9.35), s(10.4), 11.9, 13.2, -1.6, '70402f');
}
{
  // zijgevel (zuid): vier assen; hoekbegin aan de westzijde (rechts gezien vanaf de straat)
  const { s } = body16(g16z, 'hda16-zij', [1.15, 3.2, 5.25, 7.3]);
  void s;
}

save('hoge-der-a-3', k, [
  { knoop: 'hda21-voor', bag: '0014100010917806', gevel: g21 },
  { knoop: 'hda20-voor', bag: '0014100010924806', gevel: g20 },
  { knoop: 'hda20-strook', bag: '0014100010946128', gevel: gS20 },
  { knoop: 'hda19-voor', bag: '0014100010946128', gevel: g19 },
  { knoop: 'hda18-voor', bag: '0014100010932121', gevel: g18 },
  { knoop: 'hda18-strook', bag: '0014100010921045', gevel: gS18 },
  { knoop: 'hda17-voor', bag: '0014100010921045', gevel: g17 },
  { knoop: 'hda16-voor', bag: '0014100010907052', gevel: g16 },
  { knoop: 'hda16-zij', bag: '0014100010907052', gevel: g16z },
], { bron: 'docs/panden/hoge-der-a-3.md', append: true });
for (const [n, g] of Object.entries({ g21, g20, gS20, g19, g18, gS18, g17, g16, g16z })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
