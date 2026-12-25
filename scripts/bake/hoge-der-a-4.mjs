// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoge der A, plak 4 (de wand langs de Aa, noord (links) → zuid (rechts) gezien vanaf de kade):
// 14 (donkere baksteen, bordes met gesmeed hek, witte lijsten, zware kroonlijst), 13 (olijfgrijs stuc, vier lagen, dakkapel),
// 12 (neorenaissance 1870: baksteen en wit stuc met frontons en consoles), 11 en 10 (wederopbouwblokken: baksteen,
// stenen onderbouw), de gang 10|9 (stalen trap) en 9 (rode baksteen, hoog schilddak, bordes met zeven treden).
// Zie docs/panden/hoge-der-a-4.md. Bakken: node scripts/bake/hoge-der-a-4.mjs.
// Assen per knoop: x rechts gezien vanaf de kade (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
// Maten: uit de foto's gerectificeerd (perspectieftransformatie op de gevelhoeken, 100 px/m) of op de gevelbreedte
// geschaald (frontale foto's); zie de doc voor gezien vs geschat. Kleuren = de kleur overdag op de foto (geen compensatie).
import { createKit, steppedProfile, polygonNormal } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const WALL = 0.14;
// Blokken die op de muurplaat beginnen (z = 0) starten vóór op het muurvlak en laten hun achterkant weg: geen
// coplanaire dubbele vlakken met de plaat (z-fighting-bewaker). Blokken vanaf de grond (y = 0) blijven ongewijzigd.
{
  const raw = k.block.bind(k);
  k.block = (x0, y0, z0, x1, y1, z1, col, opts) => (z0 === 0 && y0 > 0.001 && z1 > WALL
    ? raw(x0, y0, WALL, x1, y1, z1, col, { ...opts, skip: [...(opts?.skip ?? []), 'back'] })
    : raw(x0, y0, z0, x1, y1, z1, col, opts));
}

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
  k.pane(x, w.y0, w.y1 - rise, ww, { colour: w.frame ?? C.sash, glass: C.glass, cols: w.cols ?? 2, rows: w.rows ?? 1, transom: w.tr ?? null, rail: w.rail ?? null, frame: w.fr ?? 0.07, arched: rise, lean: true });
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

const WHITE = 'f1efe8', SILL = 'b4b1a8'; void WHITE; void SILL;
/** Bordes met trap als één massief profiel (geen overlappende blokken): bordes op hoogte `hi`, `steps` treden naar de straat. */
function treden(x0, x1, hi, { depth = 1.0, steps = 5, tread = 0.3, col = '8c8a86' } = {}) {
  k.mat('natuursteen');
  const q = (pts, out) => {
    const n = polygonNormal(pts);
    k.add(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [...pts].reverse() : pts, [pts.map((_, i) => i)], col);
  };
  const r = hi / (steps + 1), z0 = WALL;
  const zs = [z0, z0 + depth], ys = [hi];
  for (let i = 1; i <= steps; i++) { zs.push(zs[i] + tread); ys.push(hi - i * r); }
  // kolommen (zijvlakken) en bovenvlakken: kolom 0 = bordes, kolom i = tree i
  for (let i = 0; i <= steps; i++) {
    const za = zs[i], zb = zs[i + 1], y = ys[i];
    q([[x0, 0, za], [x0, 0, zb], [x0, y, zb], [x0, y, za]], [-1, 0, 0]);
    q([[x1, 0, za], [x1, 0, zb], [x1, y, zb], [x1, y, za]], [1, 0, 0]);
    q([[x0, y, za], [x1, y, za], [x1, y, zb], [x0, y, zb]], [0, 1, 0]);
    const yNext = i === steps ? 0 : ys[i + 1]; // stootbord vooraan kolom i: van de volgende tree (of de grond) tot y
    q([[x0, yNext, zb], [x1, yNext, zb], [x1, y, zb], [x0, y, zb]], [0, 0, 1]);
  }
}


// Venster-helper in "foto-assen": x vanaf de linkerhoek, y = Y(y_foto)
const win = (x0, x1, y0, y1, o = {}) => ({ x0, x1, y0, y1, ...o });
/** Gemeenschappelijke gevelmuur: muurplaat met gaten, vensters met omlijsting. Geeft { s, L, R, W }. */
function muur(g, naam, { mat = 'baksteen', colour, y0 = 0, top, wins, extraHoles = [], C }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.mat(mat).slab(rect(L, y0, R, top), 0, WALL, colour, { holes: [...wins.map((w) => holeOf(s, w)), ...extraHoles.map((h) => h(s))] });
  for (const w of wins) dress(s, w, C);
  return { s, L, R, W };
}

// ── Hoge der A 14 (BAG 0014100010909323; rijksmonument 18520): donkere baksteen, bel-étage op een arduinen onderbouw met
//    kelderramen, bordes met vijf treden en gesmeed hek, ingang links met witte omlijsting, hoge schuiframen met
//    baksteen-strekken, zware witte kroonlijst. Gezien: Commons 11783520 (CWKramer, okt. 2010), met vier hoeken
//    gerectificeerd; de bovenrand van de foto kapt de kroonlijst af, die is geschat. ──
const g14 = gevel('0014100010909323', [-459.5, 192.2], [-457.2, 199.0]);
{
  const PL = 1.3, Y = (y) => +(PL + 0.9 * y).toFixed(3);
  const C = { brick: '6f4f45', lint: '7b5648', white: 'eeeae0', sash: '1f2326', glass: '2a3033', sill: 'b9b6ac' };
  const COLS = [[0.55, 2.1], [2.85, 4.35], [5.05, 6.5]];
  const wins = [
    win(2.85, 4.35, Y(0.25), Y(3.6), { cols: 2, rows: 3, tr: Y(2.65) }),
    win(5.05, 6.5, Y(0.25), Y(3.6), { cols: 2, rows: 3, tr: Y(2.65) }),
    ...COLS.map(([a, b]) => win(a, b, Y(4.85), Y(7.85), { cols: 2, rows: 3, tr: Y(6.85) })),
    win(0.65, 2.25, Y(8.85), Y(9.8), { cols: 2 }),
    win(2.9, 4.45, Y(8.85), Y(9.8), { cols: 2 }),
    win(5.0, 6.4, Y(8.85), Y(9.8), { cols: 2 }),
  ];
  const CORN = Y(10.15);
  const door = (s) => archHole(s(0.75), PL, s(1.95), Y(3.9), 0.6);
  const { s, L, R } = muur(g14, 'hda14-voor', { colour: C.brick, y0: PL, top: CORN, wins, extraHoles: [door], C });
  // onderbouw: arduin met kelderramen
  k.mat('natuursteen').block(L, 0, 0, R, PL, WALL + 0.02, '8c8a86');
  for (const [a, b] of [[2.95, 4.15], [5.1, 6.3]]) k.mat('schrijnwerk').pane(s((a + b) / 2), 0.2, 1.0, b - a, { z: WALL + 0.022, colour: 'e8e4d6', glass: '3a2c22', cols: 2, frame: 0.06, lean: true });
  // ingang: witte omlijsting met pilasters, kap op consoles, boograam, houten deur in de nis
  k.mat('pleister');
  k.block(s(0.35), PL, 0, s(0.75), Y(4.4), WALL + 0.05, C.white);
  k.block(s(1.95), PL, 0, s(2.35), Y(4.4), WALL + 0.05, C.white);
  k.block(s(0.75), Y(2.75), 0, s(1.95), Y(3.0), WALL + 0.05, C.white);
  for (const x of [0.5, 2.2]) k.block(s(x) - 0.1, Y(4.35), WALL, s(x) + 0.1, Y(4.9), WALL + 0.12, C.white);
  k.block(s(0.1), Y(4.9), 0, s(2.6), Y(5.1), WALL + 0.14, C.white);
  k.mat('schrijnwerk').pane(s(1.35), PL, PL + 2.25, 0.9, { z: WALL - 0.12, colour: '8a5a33', glass: '3a2e22', panel: PL + 1.8, panelColour: '8a5a33', cols: 1, frame: 0.05, lean: true });
  k.pane(s(1.35), Y(3.0), Y(3.85), 1.2, { z: WALL - 0.02, colour: C.white, glass: '2c3438', arched: 0.55, frame: 0.05, lean: true });
  // bordes met vijf treden en gesmeed hek
  treden(s(0.45), s(2.25), PL, { depth: 1.3, steps: 5, tread: 0.28, col: '8f8d88' });
  k.mat('ijzer');
  for (const x of [0.42, 2.28]) k.block(s(x) - 0.02, PL, WALL + 0.05, s(x) + 0.02, PL + 0.95, WALL + 1.35, '202326', { skip: ['top'] });
  railing(s(0.42), s(2.28), PL + 0.95, WALL + 1.35, 0.05, '202326', 0.2);
  // kroonlijst en dak
  const topC = cornice(L, R, CORN, { C, h: 0.7, over: 0.15, dent: 0.3, crown: [[0.15, 0.1], [0.3, 0.12], [0.5, 0.14]], dentH: 0.2 });
  hipRoof(L + 0.1, R - 0.1, topC + 0.05, topC + 2.0, L + 1.6, R - 1.6, 2.0, 6.0, '45474c', { uit: 0.5 });
}

// ── Hoge der A 13 (BAG 0014100010949395; rijksmonument 18519 "gevelarchitectuur onder pleisterwerk verborgen"): olijfgrijs
//    stuc met ingekraste voegen, vier lagen, drie assen, ingang rechts met witte omlijsting, brede kroonlijst en
//    steil schilddak met dakkapel. Gezien: Commons 11617266 (Crcd, sept. 2010, frontaal, schaal op BAG-breedte). ──
const g13 = gevel('0014100010949395', [-458.3, 199.7], [-455.7, 207.6]);
{
  const C = { white: 'efece2', sash: '2a2e31', glass: '2a3034', sill: 'c9c6bb', wall: '6d675a' };
  const COLS = [[1.28, 2.73], [3.73, 5.18], [6.18, 7.63]];
  const wins = [
    ...COLS.map(([a, b]) => win(a, b, 10.2, 11.6, { cols: 2, sur: 0.1, lint: false })),
    ...COLS.map(([a, b]) => win(a, b, 7.55, 9.3, { cols: 2, rows: 2, sur: 0.1, lint: false })),
    ...COLS.map(([a, b]) => win(a, b, 4.55, 6.4, { cols: 2, rows: 2, sur: 0.1, lint: false })),
    win(1.28, 2.73, 0.6, 3.4, { cols: 2, rows: 3, tr: 2.5, sur: 0.1, lint: false }),
    win(3.73, 5.18, 0.6, 3.4, { cols: 2, rows: 3, tr: 2.5, sur: 0.1, lint: false }),
  ];
  const CORN = 12.3;
  const door = (s) => rect(s(6.46), 0, s(7.53), 3.4);
  const { s, L, R } = muur(g13, 'hda13-voor', { mat: 'pleister', colour: C.wall, top: CORN, wins, extraHoles: [door], C });
  k.mat('pleister');
  // ingang: witte omlijsting met bovenlicht en kap, zwarte deur
  k.block(s(6.05), 0, 0, s(6.46), 4.0, WALL + 0.05, C.white);
  k.block(s(7.53), 0, 0, s(7.9), 4.0, WALL + 0.05, C.white);
  k.block(s(6.46), 3.4, 0, s(7.53), 4.0, WALL + 0.05, C.white);
  k.ledge(s(5.9), s(8.05), 4.0, prof([[0.06, 0.07], [0.18, 0.1], [0.28, 0.08]]), C.white, { ends: true });
  k.mat('schrijnwerk').pane(s(7.0), 0, 3.4, 1.07, { z: WALL - 0.1, colour: '1b1f22', glass: '202a30', panel: 2.4, panelColour: '1b1f22', cols: 1, transom: 2.45, frame: 0.05, lean: true });
  // lantaarn naast de deur
  k.mat('ijzer').block(s(5.55) - 0.08, 2.3, WALL, s(5.55) + 0.08, 3.0, WALL + 0.3, '2b2e31');
  // kroonlijst met opstaande middenpartij (dakkapel)
  const topC = cornice(L, R, CORN, { C, h: 0.6, over: 0.1, dent: 0.32, crown: [[0.12, 0.09], [0.22, 0.1], [0.34, 0.12]], dentH: 0.14 });
  hipRoof(L + 0.1, R - 0.1, topC + 0.05, 16.0, s(3.5), s(4.9), 1.2, 6.5, '4a4c50', { uit: 0.45 });
  // dakkapel: wit voorstuk met venster en puntdak
  k.mat('pleister').block(s(3.55), topC, WALL, s(4.85), topC + 2.4, WALL + 0.6, C.white);
  k.mat('schrijnwerk').pane(s(4.2), topC + 0.5, topC + 2.0, 0.9, { z: WALL + 0.61, colour: 'f1eee4', glass: '262e33', cols: 2, frame: 0.06, lean: true });
  k.mat('dak').add([[s(3.45), topC + 2.4, WALL + 0.7], [s(4.95), topC + 2.4, WALL + 0.7], [s(4.2), topC + 3.3, WALL + 0.0], [s(4.2), topC + 3.3, -1.2], [s(3.45), topC + 2.4, -1.2], [s(4.95), topC + 2.4, -1.2]],
    [[0, 1, 2], [0, 2, 3, 4], [1, 5, 3, 2]], '45474c');
}

// ── Hoge der A 12 (BAG 0014100010949392; rijksmonument 18518): neorenaissancegevel c. 1870, ondergevel van wit stuc met
//    rustica-voegen en ornamenten, bovenverdieping van baksteen tussen witte hoeklisenen met drie vensters onder frontons
//    (glas-in-lood bovenlichten), consoles onder de kroonlijst, schilddak. Staat ~2 m vóór de gevellijn van 13.
//    Gezien: Commons 11624811 (CWKramer, 2010, schuin) en 11617266 (frontaal, linker twee assen), 23554358 (1965). ──
const g12 = gevel('0014100010949392', [-457.6, 208.1], [-456.8, 214.7]);
{
  const C = { brick: '6b4639', lint: '7a5244', white: 'ece8dc', sash: '1d2124', glass: '2a3236', sill: 'e0dccf' };
  const AX = [1.95, 3.95, 5.75]; // assen (midden)
  const wins = [
    ...AX.map((c) => win(c - 0.6, c + 0.6, 5.95, 8.6, { cols: 2, rows: 3, tr: 7.9, sur: 0.0, lint: false, sill: false })),
    win(AX[1] - 0.7, AX[1] + 0.7, 0.85, 4.0, { cols: 2, rows: 3, tr: 3.25, sur: 0.0, lint: false, sill: false }),
    win(AX[2] - 0.7, AX[2] + 0.7, 0.85, 4.0, { cols: 2, rows: 3, tr: 3.25, sur: 0.0, lint: false, sill: false }),
  ];
  const CORN = 10.4;
  const door = (s) => rect(s(AX[0] - 0.68), 0.15, s(AX[0] + 0.68), 4.15);
  const { s, L, R } = muur(g12, 'hda12-voor', { mat: 'baksteen', colour: C.brick, top: CORN, wins, extraHoles: [door], C });
  // ondergevel: wit stuc met rustica (platen), arduinen plint
  k.mat('pleister').block(L, 0.5, 0, R, 5.3, WALL + 0.04, C.white);
  for (let y = 0.9; y < 5.3; y += 0.4) k.block(L, y, WALL + 0.04, R, y + 0.025, WALL + 0.055, 'cfcbbe');
  k.mat('natuursteen').block(L - 0.05, 0, 0, R + 0.05, 0.5, WALL + 0.1, '8f8e8a');
  // gaten in de witte ondergevel voor deur en ruiten: de vensters liggen vóór het stuc
  k.mat('schrijnwerk');
  for (const c of AX.slice(1)) {
    k.pane(s(c), 0.85, 4.0, 1.4, { z: WALL + 0.06, colour: C.white, glass: '26302f', cols: 2, rows: 3, transom: 3.25, frame: 0.09, lean: true });
  }
  k.pane(s(AX[0]), 0.15, 4.15, 1.36, { z: WALL + 0.0, colour: 'ecebe6', glass: '2d3a3a', cols: 1, transom: 3.0, frame: 0.07, panel: 2.95, panelColour: '8b4a25', lean: true });
  // houten deur vóór het stuc
  k.mat('schrijnwerk').block(s(AX[0] - 0.55), 0.15, WALL + 0.05, s(AX[0] + 0.55), 2.95, WALL + 0.09, '8b4a25');
  // balustradepanelen en lijst tussen onder- en bovenverdieping
  k.mat('pleister');
  k.block(L - 0.05, 5.3, 0, R + 0.05, 5.55, WALL + 0.18, C.white);
  for (const c of AX) k.block(s(c) - 0.65, 5.55, WALL, s(c) + 0.65, 5.95, WALL + 0.07, C.white);
  // bovenverdieping: witte hoeklisenen, vensteromlijsting en frontons
  k.block(L, 5.55, 0, L + 0.7, CORN, WALL + 0.07, C.white);
  k.block(R - 0.35, 5.55, 0, R, CORN, WALL + 0.07, C.white);
  for (const c of AX) {
    k.block(s(c) - 0.75, 5.95, WALL, s(c) - 0.6, 9.1, WALL + 0.09, C.white);
    k.block(s(c) + 0.6, 5.95, WALL, s(c) + 0.75, 9.1, WALL + 0.09, C.white);
    k.block(s(c) - 0.75, 8.6, WALL, s(c) + 0.75, 8.8, WALL + 0.1, C.white);
    // fronton (driehoek)
    k.add([[s(c) - 0.85, 8.8, WALL + 0.12], [s(c) + 0.85, 8.8, WALL + 0.12], [s(c), 9.5, WALL + 0.05]], [[0, 1, 2], [2, 1, 0]], C.white);
  }
  // kroonlijst met consoles
  const topC = cornice(L - 0.0, R, CORN, { C, h: 0.45, over: 0.12, dent: 0.34, crown: [[0.12, 0.09], [0.25, 0.1], [0.4, 0.13]], dentH: 0.14 });
  for (let x = 0.4; x < g12.breedte - 0.2; x += 0.95) k.block(s(x) - 0.1, CORN - 0.35, WALL, s(x) + 0.1, CORN + 0.4, WALL + 0.3, C.white);
  hipRoof(L + 0.1, R - 0.1, topC + 0.05, topC + 2.6, L + 1.3, R - 1.3, 2.4, 6.0, '3b3d42', { uit: 0.5 });
}

// ── Hoge der A 11 (BAG 0014100010935115, voorgevel 8,1 m): wederopbouwblok van baksteen op een lichte natuurstenen
//    onderbouw, drie lagen vensters (met zonneschermen) en een kleine bovenrij, witte kroonlijst. Grotendeels geschat uit
//    Commons 23554346 (1974, schuin), 11624811 (2010, rechterrand) en de BAG-footprint; hoogte gelijk aan 10. ──
const g11 = gevel('0014100010935115', [-456.6, 214.9], [-454.8, 222.8]);
// de ingang tussen 11 en 10 (BAG-uitsprong 2,3 m): boogdeur in witte omlijsting met bordes
const g11i = gevel('0014100010935115', [-453.3, 224.8], [-453.9, 222.6]);
const C1011 = { white: 'ebe8de', sash: '25292c', glass: '2a3034', sill: 'cfcbbf', lint: '6f4f43', stone: 'b3afa5' };
const CORN1011 = 12.6;
function huis1011(g, naam, { brick, ax, doorAt = null }) {
  const C = { ...C1011, brick };
  const wins = [
    ...ax.map((c) => win(c - 0.65, c + 0.65, 10.7, 11.9, { cols: 2, sur: 0.08, lint: false })),
    ...ax.map((c) => win(c - 0.65, c + 0.65, 7.3, 9.6, { cols: 2, rows: 3, tr: 8.8, sur: 0.08, lint: false })),
    ...ax.map((c) => win(c - 0.65, c + 0.65, 4.25, 6.55, { cols: 2, rows: 3, tr: 5.8, sur: 0.08, lint: false })),
  ];
  const { s, L, R } = muur(g, naam, { colour: brick, y0: 3.55, top: CORN1011, wins, C });
  k.mat('natuursteen').block(L, 0, 0, R, 3.55, WALL + 0.03, C.stone);
  // winkelpui/portaal in de onderbouw
  k.mat('schrijnwerk');
  if (doorAt != null) k.pane(s(doorAt), 0.1, 2.9, 1.3, { z: WALL + 0.04, colour: '2b2f31', glass: '262e33', cols: 1, transom: 2.5, frame: 0.07, lean: true });
  for (const c of ax.filter((c) => c !== doorAt)) k.pane(s(c), 0.9, 3.2, 1.5, { z: WALL + 0.04, colour: '2b2f31', glass: '262e33', cols: 2, rows: 2, transom: 2.5, frame: 0.07, lean: true });
  const topC = cornice(L, R, CORN1011, { C, h: 0.7, over: 0.1, dent: 0.4, crown: [[0.15, 0.1], [0.3, 0.1]], dentH: 0.12 });
  hipRoof(L + 0.1, R - 0.1, topC + 0.05, topC + 2.2, L + 1.8, R - 1.8, 2.2, 6.0, '45474c', { uit: 0.5 });
  return { s, L, R };
}
huis1011(g11, 'hda11-voor', { brick: '7a5446', ax: [1.55, 4.05, 6.5], doorAt: 6.5 });
{
  k.node('hda11-ingang');
  const W = g11i.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.mat('baksteen').slab(rect(L, 3.55, R, CORN1011), 0, WALL, '7a5446', { holes: [archHole(s(0.45), 0, s(1.65), 3.0, 0.5)] });
  k.mat('natuursteen').block(L, 0, 0, R, 3.55, WALL + 0.03, C1011.stone);
  k.mat('pleister');
  k.block(s(0.2), 0, 0, s(0.45), 4.0, WALL + 0.06, C1011.white);
  k.block(s(1.65), 0, 0, s(1.9), 4.0, WALL + 0.06, C1011.white);
  k.block(s(0.2), 3.6, 0, s(1.9), 4.0, WALL + 0.06, C1011.white);
  k.mat('schrijnwerk').pane(s(1.05), 0, 3.0, 1.2, { z: WALL - 0.1, colour: '1f2326', glass: '2a3034', arched: 0.5, panel: 2.0, panelColour: '1f2326', cols: 1, frame: 0.05, lean: true });
  treden(s(0.2), s(1.9), 0.9, { depth: 0.9, steps: 4, tread: 0.28, col: '9a978f' });
  cornice(L, R, CORN1011, { C: C1011, h: 0.7, over: 0.05, dent: 0.4, crown: [[0.15, 0.1], [0.3, 0.1]], dentH: 0.12 });
}

// ── Hoge der A 10 (BAG 0014100010911006): spiegelbeeld van 11 aan de zuidkant van de ingang; bruine baksteen op een
//    grijze stenen onderbouw met moderne deur links. Gezien: Commons 11617364 (2010, linkerdeel van de foto), 23554350
//    (1974); verder geschat. ──
const g10 = gevel('0014100010911006', [-453.7, 224.9], [-451.9, 232.4]);
huis1011(g10, 'hda10-voor', { brick: '6a4a42', ax: [1.25, 3.7, 5.9], doorAt: 1.25 });
// de gang tussen 10 en 9: donkere stalen trap en plaatwand (BAG-gat van ~1,1 m)
const g9 = gevel('0014100010951697', [-452.1, 233.5], [-450.6, 240.4]);
const gS10 = gapStrip([-451.9, 232.4], [-452.1, 233.5], g9);
{
  k.node('hda10-gang');
  const W = gS10.breedte, L = -W / 2, R = W / 2;
  k.mat('ijzer').block(L - 0.02, 0, 0, R + 0.02, 8.2, WALL, '2d3033');
  k.block(L + 0.1, 0.0, WALL, R - 0.1, 0.9, WALL + 0.9, '4a4d50');
}

// ── Hoge der A 9 (BAG 0014100010951697; rijksmonument 18517): rode baksteen met baksteen-strekken, drie assen, hoge vensters
//    op de bel-étage, ingang rechts met witte omlijsting, houten deur en bordes met zeven treden en gesmeed hek,
//    witte kroonlijst, hoog schilddak met pijp. Gezien: Commons 11617364 (Crcd, sept. 2010, frontaal). ──
{
  const C = { brick: '8a5240', lint: '9a5f4a', white: 'f0ede3', sash: '2a1e1e', glass: '2b2d33', sill: 'cfcbbf' };
  const AX = [1.57, 3.7, 5.86];
  const wins = [
    ...AX.map((c) => win(c - 0.65, c + 0.65, 8.65, 9.58, { cols: 1, sur: 0.09, lint: true })),
    ...AX.map((c) => win(c - 0.65, c + 0.65, 5.62, 8.07, { cols: 2, rows: 3, tr: 7.3, sur: 0.09, lint: true })),
    win(AX[0] - 0.65, AX[0] + 0.65, 1.86, 4.98, { cols: 2, rows: 3, tr: 4.2, sur: 0.09, lint: false }),
    win(AX[1] - 0.65, AX[1] + 0.65, 1.86, 4.98, { cols: 2, rows: 3, tr: 4.2, sur: 0.09, lint: false }),
  ];
  const CORN = 9.9, ST = 1.7;
  const door = (s) => rect(s(5.35), ST, s(6.42), 5.05);
  const { s, L, R } = muur(g9, 'hda9-voor', { colour: C.brick, y0: 0, top: CORN, wins, extraHoles: [door], C });
  // kelder: een klein venster links
  k.mat('schrijnwerk').pane(s(AX[0]), 0.45, 1.25, 1.0, { z: WALL + 0.01, colour: 'f0ede3', glass: '2a2d30', cols: 2, frame: 0.06, lean: true });
  // ingang
  k.mat('pleister');
  k.block(s(4.96), ST, 0, s(5.35), 5.55, WALL + 0.05, C.white);
  k.block(s(6.42), ST, 0, s(6.86), 5.55, WALL + 0.05, C.white);
  k.block(s(5.35), 5.05, 0, s(6.42), 5.55, WALL + 0.05, C.white);
  k.ledge(s(4.85), s(6.97), 5.55, prof([[0.05, 0.06], [0.16, 0.08]]), C.white, { ends: true });
  k.mat('schrijnwerk').pane(s(5.885), ST, 5.05, 1.07, { z: WALL - 0.08, colour: 'b0702f', glass: '2b2a2c', panel: ST + 2.0, panelColour: 'b0702f', cols: 1, transom: ST + 2.15, frame: 0.05, lean: true });
  treden(s(4.9), s(6.95), ST, { depth: 1.2, steps: 7, tread: 0.27, col: '8a8883' });
  k.mat('ijzer');
  for (const x of [4.85, 6.97]) k.block(s(x) - 0.02, ST, WALL + 0.05, s(x) + 0.02, ST + 0.95, WALL + 1.5, '1f2224', { skip: ['top'] });
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.02, '7e5340');
  // lantaarn
  k.mat('ijzer').block(s(5.1) - 0.08, 3.0, WALL, s(5.1) + 0.08, 3.6, WALL + 0.3, '25282b');
  const topC = cornice(L, R, CORN, { C, h: 0.55, over: 0.28, dent: 0.34, crown: [[0.14, 0.09], [0.28, 0.1], [0.5, 0.13]], dentH: 0.16 });
  hipRoof(L + 0.3, R - 0.3, topC + 0.05, 14.2, s(3.0), s(4.1), 1.2, 5.5, '3a3c42', { uit: 0.5 });
  k.mat('ijzer').block(s(3.45), 14.1, -1.3, s(3.65), 14.6, -1.1, '9a9ea4');
}

save('hoge-der-a-4', k, [
  { knoop: 'hda14-voor', bag: '0014100010909323', gevel: g14 },
  { knoop: 'hda13-voor', bag: '0014100010949395', gevel: g13 },
  { knoop: 'hda12-voor', bag: '0014100010949392', gevel: g12 },
  { knoop: 'hda11-voor', bag: '0014100010935115', gevel: g11 },
  { knoop: 'hda11-ingang', bag: '0014100010935115', gevel: g11i },
  { knoop: 'hda10-voor', bag: '0014100010911006', gevel: g10 },
  { knoop: 'hda10-gang', bag: '0014100010951697', gevel: gS10 },
  { knoop: 'hda9-voor', bag: '0014100010951697', gevel: g9 },
], { bron: 'docs/panden/hoge-der-a-4.md', append: true });
for (const [n, g] of Object.entries({ g14, g13, g12, g11, g11i, g10, gS10, g9 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
