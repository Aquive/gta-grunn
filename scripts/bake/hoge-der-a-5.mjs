// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoge der A, plak 5 (het zuidelijke eind van de wand langs de Aa, noord (links) → zuid (rechts) gezien vanaf de kade):
// 8 (baksteen met consoles op de kroonlijst, bordes, gang met boogopening), 7 (crème stuc met lisenen en dakkapel),
// 6 (pakhuis Eem: baksteen met crème kozijnen, hijsluiken en klokgevel), 2 (Café De Sigaar), 1a-1d (gebandeerde
// geglazuurde baksteen, 1909) en de hoek met de Brugstraat (Hooge der A-bordje, galerijzuil, The Society Shop).
// Zie docs/panden/hoge-der-a-5.md. Bakken: node scripts/bake/hoge-der-a-5.mjs.
// Assen per knoop: x rechts gezien vanaf de kade (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de linkerhoek.
// Maten: 8 en 6 met een perspectieftransformatie op de gevelhoeken gerectificeerd (100 px/m), 7 frontaal op de
// BAG-breedte geschaald, 2/1a/hoek uit RCE-foto's 1960-1974 en Mapillary 2020 (schuin): grotendeels geschat.
// Kleuren = de kleur overdag op de foto (geen compensatie voor de shader).
import { createKit, steppedProfile, polygonNormal } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();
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



// Venster-helper in "foto-assen": x vanaf de linkerhoek
const win = (x0, x1, y0, y1, o = {}) => ({ x0, x1, y0, y1, ...o });
/** Gemeenschappelijke gevelmuur: muurplaat met gaten, vensters met omlijsting. Geeft { s, L, R, W }. */
function muur(g, naam, { mat = 'baksteen', colour, y0 = 0, top, wins, extraHoles = [], C }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  k.mat(mat).slab(rect(L, y0, R, top), 0, WALL, colour, { holes: [...wins.map((w) => holeOf(s, w)), ...extraHoles.map((h) => h(s))] });
  for (const w of wins) dress(s, w, C);
  return { s, L, R, W };
}

// ── Hoge der A 8 (BAG 0014100010949390; rijksmonument 18516): rode baksteen, drie assen, hoge bel-étage-ramen en een
//    bordes met vier treden en twee gesmede hekken, deur met snijwerk en bovenlicht, op de kroonlijst vier gesneden
//    consoles. Rechts het 1 m brede gangetje tussen 8 en 7 (BAG zit erin): bakstenen muur met een boogopening boven
//    en een groene deur. Gezien: Commons 11624724 (2010, schuin omhoog), met vier hoeken gerectificeerd. ──
const g8 = gevel('0014100010949390', [-450.6, 240.4], [-449.5, 247.5]);
{
  const ST = 1.2, SILLY = 1.95, Y = (y) => +(SILLY + 0.95 * y).toFixed(3);
  const C = { brick: '8a5f50', lint: '9a6b5a', white: 'f1eee6', sash: '233028', glass: '2a2f33', sill: 'cfcbbf' };
  const AX = [[0.75, 1.85], [2.5, 3.7], [4.4, 5.55]];
  const wins = [
    win(0.75, 1.85, Y(-0.05), Y(3.25), { cols: 2, rows: 3, tr: Y(2.1), sur: 0.1, lint: true }),
    win(2.5, 3.7, Y(-0.05), Y(3.25), { cols: 2, rows: 3, tr: Y(2.1), sur: 0.1, lint: true }),
    ...AX.map(([a, b]) => win(a, b, Y(4.0), Y(6.4), { cols: 2, rows: 3, tr: Y(5.3), sur: 0.1, lint: true })),
    ...AX.map(([a, b]) => win(a, b, Y(7.1), Y(8.0), { cols: 2, rows: 1, sur: 0.09, lint: false })),
  ];
  const CORN = Y(8.55);
  const door = (s) => rect(s(4.5), ST, s(5.45), Y(3.2));
  const gang = (s) => null;
  void gang;
  // muur over de hele BAG-breedte (huis + gang); gang = vlak rechts
  const { s, L, R, W } = muur(g8, 'hda8-voor', { colour: C.brick, y0: 0, top: CORN, wins, extraHoles: [door], C });
  // kelderramen
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.4, 1.35], [2.55, 3.5]]) k.pane(s((a + b) / 2), 0.3, 1.05, b - a, { z: WALL + 0.01, colour: 'f1eee6', glass: '2d2a26', cols: 2, rows: 2, frame: 0.06, lean: true });
  // deur met snijwerk en bovenlicht; witte omlijsting
  k.pane(s(4.975), ST, Y(2.05), 0.95, { z: WALL - 0.1, colour: 'a8642b', glass: '2d2a28', panel: Y(2.0), panelColour: 'a8642b', cols: 1, transom: Y(2.05), frame: 0.05, lean: true });
  k.pane(s(4.975), Y(2.05), Y(3.2), 0.95, { z: WALL - 0.1, colour: 'f1eee6', glass: '2a2f33', cols: 1, frame: 0.05, lean: true });
  k.mat('pleister');
  k.block(s(4.3), ST, 0, s(4.5), Y(3.45), WALL + 0.05, C.white);
  k.block(s(5.45), ST, 0, s(5.65), Y(3.45), WALL + 0.05, C.white);
  k.block(s(4.3), Y(3.2), 0, s(5.65), Y(3.45), WALL + 0.05, C.white);
  treden(s(4.3), s(5.65), ST, { depth: 0.9, steps: 4, tread: 0.3, col: '8a8883' });
  k.mat('ijzer');
  for (const x of [4.25, 5.7]) k.block(s(x) - 0.02, ST, WALL + 0.05, s(x) + 0.02, ST + 0.95, WALL + 1.4, '1f2224', { skip: ['top'] });
  // kroonlijst met vier consoles
  const topC = cornice(L, s(6.2) + 0.05, CORN, { C, h: 0.5, over: 0.12, dent: 0.34, crown: [[0.12, 0.09], [0.24, 0.1], [0.4, 0.12]], dentH: 0.14 });
  for (const x of [0.5, 2.1, 4.1, 5.7]) k.mat('pleister').block(s(x) - 0.13, CORN - 0.4, WALL, s(x) + 0.13, CORN + 0.05, WALL + 0.32, C.white);
  hipRoof(L + 0.1, s(6.2), topC + 0.05, topC + 2.0, L + 1.5, s(4.7), 2.0, 6.0, '3d3f44', { uit: 0.5 });
  // gang rechts (x 6,2 → einde): donkere boogopening boven, groene deur beneden, zinken afdekstrook
  k.mat('schrijnwerk').slab(archHole(s(6.3), Y(3.6), s(7.05), Y(5.6), 0.35), WALL, WALL + 0.03, '1d1a17', { sides: false });
  k.mat('ijzer').block(s(6.2), Y(2.7), WALL, s(W), Y(2.85), WALL + 0.06, '9a9fa4');
  k.mat('schrijnwerk').pane(s(6.72), 0.0, 2.35, 0.75, { z: WALL + 0.01, colour: '2c4a3d', glass: '2c4a3d', panel: 2.3, panelColour: '2c4a3d', cols: 1, frame: 0.05, lean: true });
}

// ── Hoge der A 7 (BAG 0014100010956482; rijksmonument 18515, "De Drie Vlasblommen"): crème gestuct, vier lagen met
//    vier lisenen, drie assen, ingang links met bovenlicht en omlijsting, festoenen tussen de verdiepingen, rechte kroonlijst,
//    steil schilddak met dakkapel. Gezien: Commons 11617488 (Crcd, sept. 2010, frontaal). ──
const g7 = gevel('0014100010956482', [-449.5, 248.4], [-448.6, 254.7]);
{
  const C = { white: 'dad3c1', sash: '27322d', glass: '2a3236', sill: '6b7279', pil: 'e0dac9' };
  const COLS = [[0.6, 1.87], [2.6, 3.82], [4.5, 5.7]];
  const wins = [
    ...COLS.map(([a, b]) => win(a, b, 9.46, 11.25, { cols: 2, rows: 2, sur: 0.0, lint: false })),
    ...COLS.map(([a, b]) => win(a, b, 5.67, 8.28, { cols: 2, rows: 3, tr: 7.35, sur: 0.0, lint: false })),
    win(2.65, 4.0, 1.17, 4.15, { cols: 2, rows: 3, tr: 3.3, sur: 0.0, lint: false }),
    win(4.5, 5.84, 1.17, 4.15, { cols: 2, rows: 3, tr: 3.3, sur: 0.0, lint: false }),
  ];
  const CORN = 11.7;
  const door = (s) => rect(s(0.67), 0.8, s(1.93), 4.3);
  const { s, L, R } = muur(g7, 'hda7-voor', { mat: 'pleister', colour: C.white, y0: 0, top: CORN, wins, extraHoles: [door], C });
  k.mat('pleister');
  // lisenen met kapitelen
  for (const [a, b] of [[0.0, 0.5], [2.0, 2.5], [3.9, 4.4], [5.9, 6.4]]) { k.block(s(a), 4.95, WALL, s(b), 11.55, WALL + 0.09, C.pil); k.block(s(a) - 0.03, 11.35, WALL, s(b) + 0.03, 11.6, WALL + 0.13, C.pil); }
  // band tussen de verdiepingen en festoenen
  k.block(L, 4.7, WALL, R, 5.1, WALL + 0.1, C.pil);
  k.block(L, 8.4, WALL, R, 8.8, WALL + 0.06, C.pil);
  k.mat('natuursteen');
  for (const c of COLS.map(([a, b]) => (a + b) / 2)) k.block(s(c) - 0.45, 8.5, WALL + 0.06, s(c) + 0.45, 8.7, WALL + 0.09, 'cfc9b6');
  // sleutelstuk en vensterdorpels
  k.mat('natuursteen');
  for (const [a, b, y] of [...COLS.map(([a, b]) => [a, b, 5.5]), ...COLS.map(([a, b]) => [a, b, 9.3]), [2.65, 4.0, 1.0], [4.5, 5.84, 1.0]]) k.block(s(a) - 0.08, y, 0, s(b) + 0.08, y + 0.16, WALL + 0.1, C.sill);
  // ingang: omlijsting met bovenlicht, donkergroene deur
  k.mat('pleister');
  k.block(s(0.2), 0, 0, s(0.67), 4.95, WALL + 0.07, C.pil);
  k.block(s(1.93), 0, 0, s(2.4), 4.95, WALL + 0.07, C.pil);
  k.block(s(0.67), 4.3, 0, s(1.93), 4.95, WALL + 0.07, C.pil);
  k.mat('schrijnwerk').pane(s(1.3), 0.8, 3.3, 1.26, { z: WALL - 0.1, colour: '1f2d27', glass: '1f2d27', panel: 3.2, panelColour: '1f2d27', cols: 1, frame: 0.05, lean: true });
  k.pane(s(1.3), 3.3, 4.3, 1.26, { z: WALL - 0.1, colour: '1f2d27', glass: '2b3a36', cols: 4, rows: 2, frame: 0.04, lean: true });
  // stoep: lage stenen rand met hek
  k.mat('natuursteen').block(L, 0, WALL, R, 0.8, WALL + 0.35, '8a8c8f');
  railing(L, R, 0.8, WALL + 0.34, 0.75, '202428', 0.18);
  // kroonlijst, dak en dakkapel
  const topC = cornice(L, R, CORN, { C: { white: C.pil }, h: 0.7, over: 0.1, dent: 0.34, crown: [[0.1, 0.08], [0.2, 0.1], [0.3, 0.1]], dentH: 0.1 });
  hipRoof(L + 0.1, R - 0.1, topC + 0.05, 16.1, s(3.0), s(3.4), 0.9, 5.5, '3d3b40', { uit: 0.45 });
  k.mat('pleister').block(s(2.55), topC, WALL, s(3.85), topC + 1.6, WALL + 0.5, C.pil);
  k.mat('schrijnwerk').pane(s(3.2), topC + 0.3, topC + 1.4, 0.9, { z: WALL + 0.51, colour: 'e8e3d2', glass: '262e33', cols: 2, frame: 0.05, lean: true });
  k.mat('dak').add([[s(2.45), topC + 1.6, WALL + 0.6], [s(3.95), topC + 1.6, WALL + 0.6], [s(3.2), topC + 2.4, WALL + 0.1], [s(3.2), topC + 2.4, -1.0], [s(2.45), topC + 1.6, -1.0], [s(3.95), topC + 1.6, -1.0]],
    [[0, 1, 2], [0, 2, 3, 4], [1, 5, 3, 2]], '3d3b40');
}

// ── Hoge der A 6 (BAG 0014100010956483; rijksmonument 18514, pakhuis Eem): bakstenen pakhuisgevel met crème omlijste
//    kozijnen, twee grote bel-étage-ramen en de ingang rechts onder een kap met het opschrift EEM, boven drie
//    kleine vensters met roeden, in het midden twee hoge hijsluiken, klokgevel met hijsdakkapel. Gezien: Commons
//    11624639 (2010, schuin omhoog), met vier hoeken gerectificeerd. ──
const g6 = gevel('0014100010956483', [-448.4, 254.9], [-447.8, 262.1]);
{
  const SILLY = 1.3, Y = (y) => +(SILLY + 0.95 * y).toFixed(3);
  const C = { brick: '82584a', lint: '8e6252', white: 'ebe4b4', sash: '25282a', glass: '262b2e', sill: '4d5864', cream: 'ebe4b4' };
  const wins = [
    win(1.1, 2.6, Y(0.15), Y(3.05), { cols: 3, rows: 4, sur: 0.12, lint: false, sill: false }),
    win(3.4, 4.85, Y(0.15), Y(3.1), { cols: 3, rows: 4, sur: 0.12, lint: false, sill: false }),
    win(1.1, 2.6, Y(3.55), Y(5.35), { cols: 3, rows: 3, sur: 0.12, lint: true }),
    win(3.35, 4.8, Y(3.55), Y(5.4), { cols: 3, rows: 3, sur: 0.12, lint: true }),
    win(5.45, 6.95, Y(3.6), Y(5.4), { cols: 3, rows: 3, sur: 0.12, lint: true }),
    win(1.15, 1.65, Y(6.4), Y(7.3), { arch: 0.25, cols: 2, sur: 0.0, lint: true }),
    win(2.1, 2.6, Y(6.4), Y(7.3), { arch: 0.25, cols: 2, sur: 0.0, lint: true }),
    win(5.15, 5.65, Y(6.35), Y(7.35), { arch: 0.25, cols: 2, sur: 0.0, lint: true }),
    win(6.15, 6.65, Y(6.35), Y(7.35), { arch: 0.25, cols: 2, sur: 0.0, lint: true }),
    win(2.15, 2.6, Y(8.5), Y(9.3), { arch: 0.22, cols: 2, sur: 0.0, lint: true }),
    win(5.15, 5.6, Y(8.5), Y(9.3), { arch: 0.22, cols: 2, sur: 0.0, lint: true }),
  ];
  const CORN = Y(9.6);
  const door = (s) => rect(s(5.55), Y(-0.55), s(6.7), Y(3.1));
  const { s, L, R } = muur(g6, 'hda6-voor', { colour: C.brick, y0: 0, top: CORN, wins, extraHoles: [door], C });
  // kelderraam en kelderingang
  k.mat('schrijnwerk').pane(s(2.2), 0.2, 0.95, 1.3, { z: WALL + 0.01, colour: C.cream, glass: '2c2a26', cols: 2, frame: 0.06, lean: true });
  // hijsluiken (twee, donkergrijs met crème kozijn)
  k.mat('schrijnwerk');
  for (const [y0, y1] of [[5.65, 7.45], [7.65, 9.45]]) {
    k.block(s(3.2), Y(y0), WALL, s(4.3), Y(y1), WALL + 0.05, C.cream);
    k.block(s(3.3), Y(y0) + 0.08, WALL + 0.05, s(4.2), Y(y1) - 0.08, WALL + 0.08, '4a4d52');
    k.block(s(3.74), Y(y0) + 0.08, WALL + 0.08, s(3.76), Y(y1) - 0.08, WALL + 0.09, '2e3033');
  }
  // ingang rechts: crème omlijsting met kap (opschrift EEM), zwarte deur met bovenlicht
  k.pane(s(6.125), Y(-0.55), Y(2.0), 1.05, { z: WALL - 0.1, colour: '1e2022', glass: '202428', panel: Y(1.9), panelColour: '1e2022', cols: 1, transom: Y(2.0), frame: 0.05, lean: true });
  k.pane(s(6.125), Y(2.0), Y(3.1), 1.05, { z: WALL - 0.1, colour: C.cream, glass: '2a2c2f', cols: 1, frame: 0.05, lean: true });
  k.mat('pleister');
  k.block(s(5.3), Y(-0.55), 0, s(5.55), Y(3.15), WALL + 0.06, C.cream);
  k.block(s(6.7), Y(-0.55), 0, s(6.95), Y(3.15), WALL + 0.06, C.cream);
  k.ledge(s(5.2), s(7.05), Y(3.1), prof([[0.06, 0.08], [0.2, 0.1], [0.32, 0.1]]), C.cream, { ends: true });
  k.mat('schrijnwerk').sign('EEM', s(6.125), Y(3.2), WALL + 0.07, { font: archivo, fit: 0.5, size: 0.14, depth: 0.012, colour: '3a3a30', curveSegments: 1 });
  treden(s(5.35), s(6.95), Y(-0.55), { depth: 0.8, steps: 2, tread: 0.3, col: '8a8883' });
  k.mat('ijzer');
  for (const x of [5.3, 7.0]) k.block(s(x) - 0.02, Y(-0.55), WALL + 0.05, s(x) + 0.02, Y(-0.55) + 0.9, WALL + 1.1, '1f2224', { skip: ['top'] });
  // klokgevel: crème kroonlijst met middenpartij en hijsdakkapel
  const topC = cornice(L, R, CORN, { C: { white: C.cream }, h: 0.65, over: 0.12, dent: 0.4, crown: [[0.12, 0.08], [0.22, 0.1]], dentH: 0.1 });
  k.mat('pleister').block(s(3.0), CORN, WALL, s(4.5), CORN + 1.0, WALL + 0.1, C.cream);
  k.mat('schrijnwerk').block(s(3.3), CORN + 1.0, WALL, s(4.2), CORN + 1.9, WALL + 0.9, C.cream);
  k.mat('dak').add([[s(3.2), CORN + 1.9, WALL + 1.0], [s(4.3), CORN + 1.9, WALL + 1.0], [s(3.75), CORN + 2.5, WALL + 0.2], [s(3.75), CORN + 2.5, -1.0], [s(3.2), CORN + 1.9, -1.0], [s(4.3), CORN + 1.9, -1.0]],
    [[0, 1, 2], [0, 2, 3, 4], [1, 5, 3, 2]], '4a5058');
  roofBack(L + 0.2, R - 0.2, topC + 0.05, topC + 1.8, 5.0, '474a50', { uit: 0.4 });
}

// ── Hoge der A 2 (BAG 0014100010907033, Café De Sigaar): drie assen, donkere baksteen met witte vensteromlijstingen
//    met sleutelstuk (RCE-foto's 1960–1974: toen kapper E. Hofstede), brede café-pui, schilddak. Hoogte en bovenverdieping
//    volgen de BAG (12,9 m); verder GESCHAT uit de 1960-foto (geen recent beeld). ──
const g2 = gevel('0014100010907033', [-447.5, 284.2], [-448.1, 290.3]);
{
  const C = { brick: '5d4137', lint: '70503f', white: 'e9e5d8', sash: '1f2326', glass: '2a3034', sill: 'cfcbbf' };
  const AXN = [1.0, 3.07, 5.13];
  const wins = [
    ...AXN.map((c) => win(c - 0.6, c + 0.6, 9.0, 10.4, { cols: 2, sur: 0.12, lint: false, sill: false })),
    ...AXN.map((c) => win(c - 0.62, c + 0.62, 6.0, 8.0, { cols: 2, rows: 3, tr: 7.2, sur: 0.12, lint: false })),
    ...AXN.map((c) => win(c - 0.62, c + 0.62, 3.9, 5.5, { cols: 2, rows: 3, tr: 4.8, sur: 0.12, lint: false })),
  ];
  const CORN = 11.0;
  const { s, L, R } = muur(g2, 'hda2-voor', { colour: C.brick, y0: 3.3, top: CORN, wins, C });
  // sleutelstukken boven de vensters
  k.mat('pleister');
  for (const c of AXN) { k.block(s(c) - 0.12, 5.6, WALL, s(c) + 0.12, 5.85, WALL + 0.1, C.white); k.block(s(c) - 0.12, 8.1, WALL, s(c) + 0.12, 8.35, WALL + 0.1, C.white); }
  // café-pui: donkere houten pui met grote ruiten en deur
  k.mat('schrijnwerk').block(L, 0, 0, R, 3.3, WALL + 0.03, '2b2a28');
  for (const c of [1.0, 5.13]) k.pane(s(c), 0.7, 3.0, 1.5, { z: WALL + 0.035, colour: '3a3835', glass: '3a3631', cols: 2, rows: 2, transom: 2.5, frame: 0.07, lean: true });
  k.pane(s(3.07), 0.0, 2.9, 1.2, { z: WALL + 0.035, colour: '3a3835', glass: '2b2e30', cols: 1, transom: 2.5, panel: 1.0, panelColour: '3a3835', frame: 0.07, lean: true });
  merkBord(k, 'Café De Sigaar', { x: 0, y: 3.35, z: WALL + 0.03, w: g2.breedte - 0.6, h: 0.55, tekst: 'CAFÉ DE SIGAAR', bg: '1d2421', fg: 'd9b45c', font: 'playfair', frac: 0.62 });
  const topC = cornice(L, R, CORN, { C, h: 0.55, over: 0.1, dent: 0.34, crown: [[0.12, 0.09], [0.24, 0.1], [0.36, 0.12]], dentH: 0.12 });
  hipRoof(L + 0.1, R - 0.1, topC + 0.05, topC + 1.9, L + 1.3, R - 1.3, 1.8, 6.5, '3d3f44', { uit: 0.5 });
}

// ── Hoge der A 1a-1d (BAG 0014100010923375, bouwjaar 1909): smalle gebandeerde gevel van crème geglazuurde baksteen
//    met donkerder banden, twee assen, ijzeren balkonnetjes, boogvormige winkelramen beneden, dakkapel. GESCHAT uit
//    RCE-foto's 1960 (23554311/23554313: toen winkel, nu woningen) en Mapillary 2020 (schuin). ──
const g1 = gevel('0014100010923375', [-448.1, 290.5], [-449.1, 295.9]);
{
  const C = { wall: 'd8d4c6', band: 'a8a69c', white: 'f0eee6', sash: '3b2a27', glass: '2a3035', sill: 'b8b6ac', frame: '7d2b2a' };
  const AXN = [1.3, 3.9];
  const wins = [
    ...AXN.map((c) => win(c - 0.55, c + 0.55, 9.9, 11.3, { cols: 2, sur: 0.06, lint: false, frame: C.frame })),
    ...AXN.map((c) => win(c - 0.62, c + 0.62, 7.4, 9.2, { cols: 2, rows: 3, tr: 8.5, sur: 0.06, lint: false, frame: C.frame })),
    ...AXN.map((c) => win(c - 0.62, c + 0.62, 4.9, 6.7, { cols: 2, rows: 3, tr: 6.0, sur: 0.06, lint: false, frame: C.frame })),
  ];
  const CORN = 11.8;
  const { s, L, R } = muur(g1, 'hda1-voor', { mat: 'pleister', colour: C.wall, y0: 3.4, top: CORN, wins, C });
  // gebandeerde baksteen: donkere banden
  k.mat('natuursteen');
  for (let y = 3.9; y < CORN - 0.1; y += 0.9) k.block(L, y, WALL, R, y + 0.14, WALL + 0.03, C.band);
  // balkonnetjes met ijzeren hek
  k.mat('ijzer');
  for (const c of AXN) { k.block(s(c) - 0.7, 4.7, WALL, s(c) + 0.7, 4.85, WALL + 0.45, '2b2e31'); railing(s(c) - 0.7, s(c) + 0.7, 4.85, WALL + 0.45, 0.85, '2b2e31', 0.18); }
  // begane grond: gele geglazuurde tegels met boogramen
  k.mat('natuursteen').block(L, 0, 0, R, 3.4, WALL + 0.03, 'c9ad62');
  k.mat('schrijnwerk');
  for (const c of AXN) k.pane(s(c), 0.5, 2.6, 1.3, { z: WALL + 0.035, colour: C.frame, glass: '2b2f31', cols: 2, rows: 2, arched: 0.6, frame: 0.07, lean: true });
  const topC = cornice(L, R, CORN, { C: { white: 'e5e2d6' }, h: 0.45, over: 0.08, dent: 0.34, crown: [[0.1, 0.08], [0.2, 0.1]], dentH: 0.1 });
  roofBack(L + 0.1, R - 0.1, topC + 0.05, topC + 1.6, 5.0, '4a4640', { uit: 0.3 });
}

// ── hoek Brugstraat 29 (BAG 0014100010928104, bouwjaar 1909): gebandeerde witte geglazuurde baksteen met rode kozijnen,
//    vier lagen, geel geglazuurde begane grond met de galerijzuil op de afgeschuinde hoek, bordje HOOGE DER A, winkel
//    The Society Shop (OSM 2026; Mapillary 2020: marineblauwe vlaggen, witte letters op de ruit). Drie gevelknopen:
//    westgevel (Hoge der A, 8,8 m), afgeschuinde hoek (2,9 m) en zuidgevel (Brugstraat, 4,6 m). GESCHAT uit Mapillary
//    (1623818978405295, 479285908187541, 791585399813637; 2020-07, schuin) en RCE-foto's 1960. ──
const gH = gevel('0014100010928104', [-449.1, 295.9], [-449.8, 304.7]);
const gHc = gevel('0014100010928104', [-449.8, 304.7], [-448.0, 307.0]);
const gHs = gevel('0014100010928104', [-448.0, 307.0], [-443.4, 307.5]);
const CH = { wall: 'd9d7d0', band: '9d9b94', red: '8f2326', glass: '2a2f33', yellow: 'c9a84e', white: 'efede6', sill: 'b7b5ab' };
const HTOP = 15.0;
function hoekGevel(g, naam, axes, { shop = true, wBand = true } = {}) {
  const wins = [
    ...axes.map((c) => win(c[0], c[1], 12.2, 13.8, { cols: 2, sur: 0.05, lint: false, frame: CH.red })),
    ...axes.map((c) => win(c[0], c[1], 9.0, 11.4, { cols: 2, rows: 3, tr: 10.6, sur: 0.05, lint: false, frame: CH.red })),
    ...axes.map((c) => win(c[0], c[1], 5.8, 8.2, { cols: 2, rows: 3, tr: 7.4, sur: 0.05, lint: false, frame: CH.red })),
  ];
  const { s, L, R, W } = muur(g, naam, { mat: 'pleister', colour: CH.wall, y0: 3.7, top: HTOP, wins, C: { white: CH.white, sash: CH.red, glass: CH.glass, sill: CH.sill } });
  if (wBand) { k.mat('natuursteen'); for (let y = 4.4; y < HTOP - 0.2; y += 0.8) k.block(L, y, WALL, R, y + 0.12, WALL + 0.025, CH.band); }
  k.mat('natuursteen').block(L, 0, 0, R, 3.7, WALL + 0.03, CH.yellow);
  void shop;
  return { s, L, R, W };
}
{
  const { s, L, R, W } = hoekGevel(gH, 'hdahoek-west', [[0.7, 1.9], [3.3, 4.5], [5.8, 7.0]]);
  k.mat('schrijnwerk');
  k.pane(s(2.4), 0.5, 3.2, 3.4, { z: WALL + 0.035, colour: '5a1f1d', glass: '2b2f31', cols: 4, rows: 2, transom: 2.6, frame: 0.08, lean: true });
  k.pane(s(6.4), 0.0, 3.2, 1.6, { z: WALL + 0.035, colour: '5a1f1d', glass: '2b2f31', cols: 2, rows: 2, transom: 2.6, frame: 0.08, lean: true });
  cornice(L, R, HTOP, { C: { white: 'e7e5dc' }, h: 0.4, over: 0.08, dent: 0.34, crown: [[0.1, 0.08], [0.2, 0.1]], dentH: 0.1 });
  roofBack(L, R, HTOP + 0.75, HTOP + 2.3, 6.0, '4a4640', { uit: 0.3 });
}
{
  // afgeschuinde hoek: galerijzuil, bordje HOOGE DER A, gele tegels
  const { s, L, R, W } = hoekGevel(gHc, 'hdahoek-hoek', [[0.7, 2.2]], { wBand: true });
  k.mat('natuursteen').block(s(0.0) - 0.0, 0, WALL, s(0.35), 3.7, WALL + 0.35, 'b4727a');
  k.turned(s(W / 2), 3.1, WALL + 0.45, [[0, 0.22], [0.06, 0.2], [3.0, 0.2], [3.08, 0.26], [3.15, 0.0]], 'a85a63', { n: 14 });
  k.mat('ijzer').block(s(W / 2) - 0.25, 3.15, WALL + 0.2, s(W / 2) + 0.25, 3.5, WALL + 0.7, '8a5a60');
  k.mat('schrijnwerk').block(s(W / 2) - 0.32, 3.9, WALL, s(W / 2) + 0.32, 4.15, WALL + 0.03, '1c3a6e');
  k.mat('neon').sign('HOOGE DER A', s(W / 2), 3.97, WALL + 0.035, { font: archivo, fit: 0.56, size: 0.1, depth: 0.01, colour: 'f4f4f0', curveSegments: 1 });
  cornice(L, R, HTOP, { C: { white: 'e7e5dc' }, h: 0.4, over: 0.08, dent: 0.34, crown: [[0.1, 0.08], [0.2, 0.1]], dentH: 0.1 });
}
{
  const { s, L, R, W } = hoekGevel(gHs, 'hdahoek-zuid', [[0.6, 1.8], [2.8, 4.0]]);
  k.mat('schrijnwerk');
  k.pane(s(2.3), 0.3, 3.2, 3.6, { z: WALL + 0.035, colour: '5a1f1d', glass: '2b2f31', cols: 4, rows: 2, transom: 2.6, frame: 0.08, lean: true });
  merkBord(k, 'The Society Shop', { x: s(2.3), y: 3.25, z: WALL + 0.035, w: 3.3, h: 0.42, tekst: 'THE SOCIETY SHOP', bg: '1c2340', fg: 'e8e1cc', font: 'playfair', frac: 0.6 });
  cornice(L, R, HTOP, { C: { white: 'e7e5dc' }, h: 0.4, over: 0.08, dent: 0.34, crown: [[0.1, 0.08], [0.2, 0.1]], dentH: 0.1 });
  roofBack(L, R, HTOP + 0.75, HTOP + 2.3, 6.0, '4a4640', { uit: 0.3 });
}

save('hoge-der-a-5', k, [
  { knoop: 'hda8-voor', bag: '0014100010949390', gevel: g8 },
  { knoop: 'hda7-voor', bag: '0014100010956482', gevel: g7 },
  { knoop: 'hda6-voor', bag: '0014100010956483', gevel: g6 },
  { knoop: 'hda2-voor', bag: '0014100010907033', gevel: g2 },
  { knoop: 'hda1-voor', bag: '0014100010923375', gevel: g1 },
  { knoop: 'hdahoek-west', bag: '0014100010928104', gevel: gH },
  { knoop: 'hdahoek-hoek', bag: '0014100010928104', gevel: gHc },
  { knoop: 'hdahoek-zuid', bag: '0014100010928104', gevel: gHs },
], { bron: 'docs/panden/hoge-der-a-5.md', append: true });
for (const [n, g] of Object.entries({ g8, g7, g6, g2, g1, gH, gHc, gHs })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
