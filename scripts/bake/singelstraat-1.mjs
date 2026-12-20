// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Singelstraat, plak 1 (docs/panden/singelstraat-1.md): het Provinciehuis (Martinikerkhof 12 + Sint Jansstraat 2a-2m, 1915),
// het moderne Provinciehuis (1995), Martinikerkhof 14 en 20 en Singelstraat 2, 4, 6.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. Bakken: node scripts/bake/singelstraat-1.mjs
import { createKit, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const F = 0.14; // muurdikte: voorvlak van de gevel
{ const b0 = k.block; k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }

/** gevel() met vaste uitsteek 12 cm (de automatische uitsteek rekent mis op niet-convexe footprints, zie poststraat-1). */
function gv(id, a, b) {
  const g = gevel(id, a, b), off = 0.12;
  const base = [g.anker[0] - g.normaal[0] * g.uit, g.anker[1] - g.normaal[1] * g.uit];
  return { ...g, anker: [base[0] + g.normaal[0] * off, base[1] + g.normaal[1] * off], uit: off };
}
const quad = (m, x0, y0, x1, y1, z, c) => k.mat(m).add([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[0, 1, 2, 3]], c);
const C = {
  brick: '4e2318', brickD: '3f1d15', brickM: '56281c', stone: '6e6757', plinth: '6a6354', cream: '8a7f68', slate: '2e333c',
  glass: '1f2a30', white: 'cfcab8', shG: '16241c', shW: 'bdbdb2', wood: '3d1c14', tile: '6a2f22', steel: '8c9298', gl2: '3b4d55', plaster: '8f8670',
};
/** Zuinig venster: steenomlijsting (plaat), glasvlak, roeden, optioneel luiken (zwart-groen met wit blad). */
function win(x, y0, y1, w, { sur = C.stone, surr = 0.06, glass = C.glass, bars = 1, sh = false, mat = 'natuursteen', bc = C.white } = {}) {
  const z = F;
  k.mat(mat).block(x - w / 2 - surr, y0 - 0.12, z, x + w / 2 + surr, y1 + surr, z + 0.06, sur);
  quad('glas', x - w / 2, y0, x + w / 2, y1, z + 0.07, glass);
  if (bars) { quad('schrijnwerk', x - 0.02, y0, x + 0.02, y1, z + 0.075, bc); quad('schrijnwerk', x - w / 2, y0 + (y1 - y0) * 0.64 - 0.02, x + w / 2, y0 + (y1 - y0) * 0.64 + 0.02, z + 0.075, bc); }
  if (bars > 1) { quad('schrijnwerk', x - w / 2, y0 + (y1 - y0) * 0.3 - 0.02, x + w / 2, y0 + (y1 - y0) * 0.3 + 0.02, z + 0.075, bc); }
  if (sh) {
    const sw = w / 2 * 0.92;
    for (const [a, b] of [[x - w / 2 - surr - sw, x - w / 2 - surr], [x + w / 2 + surr, x + w / 2 + surr + sw]]) {
      quad('schrijnwerk', a, y0 - 0.05, b, y1 + 0.05, z + 0.09, C.shG);
      quad('schrijnwerk', a + 0.07, y0 + 0.1, b - 0.07, y1 - 0.1, z + 0.095, C.shW);
    }
  }
}
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.35 } = {}) {
  const f = F + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
/** Dakkapel op het dakvlak (saddle): t = positie op het vlak 0..1. */
function dormer(x, y0, y1, ridge, t, col = C.slate, uit = 0.35) {
  const f = F + uit, zd = f - t * (f + ridge), yd = y0 + t * (y1 - y0);
  k.mat('dak').block(x - 0.5, yd, zd - 0.2, x + 0.5, yd + 1.3, zd + 0.7, col);
  k.mat('dak').add([[x - 0.56, yd + 1.3, zd + 0.7], [x + 0.56, yd + 1.3, zd + 0.7], [x, yd + 1.95, zd + 0.5]], [[0, 1, 2]], col);
  quad('schrijnwerk', x - 0.32, yd + 0.2, x + 0.32, yd + 1.1, zd + 0.71, C.white);
  quad('glas', x - 0.24, yd + 0.28, x + 0.24, yd + 1.05, zd + 0.715, C.glass);
}
const band = (L, R, y, h, col = C.cream, d = 0.06) => k.mat('natuursteen').block(L - 0.03, y, F, R + 0.03, y + h, F + d, col);
const wallBlock = (L, R, y0, y1, col, mat = 'baksteen') => k.mat(mat).block(L, y0, 0, R, y1, F, col);
/** Trapgevel (3 treden) in baksteen met stenen rand, boven y0. */
function trap(cx, w, y0, top, steps = 3, col = C.brick) {
  const o = gableOutline('trap', { x0: cx - w / 2, x1: cx + w / 2, y0, top, neck: w * 0.22, steps });
  k.mat('baksteen').slab(o, 0, F, col);
  k.mat('natuursteen').block(cx - w * 0.11 - 0.05, top, 0, cx + w * 0.11 + 0.05, top + 0.35, F + 0.05, C.stone);
  k.mat('natuursteen').rod([cx, top + 0.3, F * 0.5], [cx, top + 1.7, F * 0.5], 0.07, C.stone, { n: 4, caps: false });
}
/** Rij vensters in drie lagen. rows = [[y0,y1,schutters]], xs = middens. */
function windows(xs, rows, w, o = {}) { for (const [y0, y1, sh] of rows) for (const x of xs) win(x, y0, y1, w, { ...o, sh }); }
const axes = (L, n, gap, off = 0) => Array.from({ length: n }, (_, i) => L + off + (i + 0.5) * gap);

const delen = [];
const part = (knoop, bag, g) => { k.node(knoop); delen.push({ knoop, bag, gevel: g }); return g; };
const MK12 = '0014100010909149', SJ = '0014100010958700', PH = '0014100010927623';

// ── Provinciehuis Martinikerkhof 12: zuidgevel met toren (Sint Jansstraat-hoek) ──
{
  const g = part('mk12-zuid', MK12, gv(MK12, [214.8, -15.7], [224.2, -14.9]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 13.2;
  wallBlock(L, R, 0, EAVE, C.brick);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 2.4, F + 0.08, C.plinth);
  windows([L + 5.3, L + 7.9], [[2.9, 5.7, false], [6.5, 9.4, false], [10.2, 12.5, false]], 1.45, { bars: 2, surr: 0.12 });
  win(R - 0.65, 2.9, 5.7, 0.8, { bars: 1 });
  for (const y of [5.9, 9.8]) band(L, R, y, 0.2);
  k.mat('natuursteen').block(L - 0.1, EAVE - 0.2, 0, R + 0.1, EAVE + 0.25, F + 0.3, C.cream);
  saddle(L - 0.1, R + 0.1, EAVE + 0.2, 17.5, 6.5, 9, C.slate, { uit: 0.35 });
  for (const x of [L + 3, R - 2.2]) dormer(x, EAVE + 0.2, 17.5, 6.5, 0.4);
  // ronde toren op de zuidwesthoek: baksteen met natuurstenen ringen, achtkant, leien kap, ui en spits
  const tx = L + 2.5, tz = 0.1;
  k.mat('baksteen').turned(tx, 0, tz, [[0, 2.3], [14.2, 2.3]], C.brick, { n: 16 });
  k.mat('natuursteen'); for (const y of [2.6, 5.4, 8.2, 11.0, 13.8]) k.turned(tx, y, tz, [[0, 2.34], [0.16, 2.34]], C.cream, { n: 16 });
  k.mat('baksteen').turned(tx, 14.2, tz, [[0, 2.3], [5.6, 2.1]], C.brick, { n: 8 });
  for (const a of [0.3, 1.9, 3.5, 5.0]) { /* vensters in het bovenste deel */ }
  k.mat('glas'); for (const [y, ang] of [[16.0, -0.5], [16.0, 0.5], [6.0, 0.2], [11.5, 0.3]]) {
    const r = y > 14 ? 2.1 : 2.3, cx = tx + r * Math.sin(ang), cz = tz + r * Math.cos(ang);
    k.at({ x: cx, y, z: cz, yaw: ang }, () => { k.block(-0.3, 0, 0, 0.3, 1.2, 0.05, C.glass); });
  }
  k.mat('dak').turned(tx, 19.8, tz, [[0, 2.7], [0.35, 2.7], [1.9, 1.5], [2.4, 1.3]], C.slate, { n: 8 });
  k.turned(tx, 22.2, tz, [[0, 1.0], [0.5, 1.15], [1.1, 0.95], [1.7, 0.4], [2.3, 0.7], [3.1, 0.9], [4.2, 0.4], [4.6, 0.12], [6.2, 0.03]], C.slate, { n: 8 });
  // portaal Sint Jansstraat (rondboog) rechts: zandsteen rand
  k.mat('natuursteen').arch(R - 1.9, 3.3, 3.2, 1.2, 0.3, 0, F + 0.1, C.stone);
}
// ── west: erkerblok (hoek, trapgevel), dan de lange vleugel ──
{
  const g = part('mk12-w0', MK12, gv(MK12, [215.4, -23.7], [214.8, -15.7]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 9.2;
  wallBlock(L, R, 0, EAVE, C.brickM);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 1.5, F + 0.08, C.plinth);
  band(L, R, 3.0, 0.22); band(L, R, 6.4, 0.22);
  // erker (natuursteen met glas), bovenop twee verdiepingen
  k.mat('natuursteen').block(-1.9, 3.3, F, 1.9, 8.2, F + 1.0, C.stone);
  for (const [y0, y1] of [[3.9, 5.6], [6.7, 8.0]]) for (const x of [-1.2, 0, 1.2]) quad('glas', x - 0.5, y0, x + 0.5, y1, F + 1.01, C.glass);
  windows([L + 0.9, R - 0.9], [[1.8, 3.4, true], [4.4, 6.0, true], [7.0, 8.4, false]], 0.9, { bars: 1 });
  trap(0, W - 0.6, EAVE, 15.2, 3);
  saddle(L - 0.1, R + 0.1, EAVE + 0.1, 15, 4, 8, C.slate);
}
{
  const g = part('mk12-w2', MK12, gv(MK12, [217.8, -41.7], [216.4, -23.6]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 12.6;
  wallBlock(L, R, 0, EAVE, C.brick);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 2.5, F + 0.08, C.plinth);
  const xs = axes(L, 8, W / 8);
  windows(xs, [[3.0, 5.4, true], [6.2, 8.6, true], [9.4, 11.6, false]], 1.05, { bars: 1 });
  for (const y of [5.6, 8.8]) band(L, R, y, 0.18);
  k.mat('natuursteen').block(L - 0.1, EAVE - 0.2, 0, R + 0.1, EAVE + 0.22, F + 0.3, C.cream);
  saddle(L - 0.1, R + 0.1, EAVE + 0.2, 17.4, 6.5, 9, C.slate);
  for (const x of [L + 2, L + 6.5, L + 11, L + 15.5]) dormer(x, EAVE + 0.2, 17.4, 6.5, 0.35);
}
{
  const g = part('mk12-w6', MK12, gv(MK12, [219.5, -62.4], [218.2, -45.4]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 12.6;
  wallBlock(L, R, 0, EAVE, C.brick);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 2.5, F + 0.08, C.plinth);
  const xs = axes(L, 8, W / 8);
  windows(xs, [[3.0, 5.4, true], [6.2, 8.6, true], [9.4, 11.6, false]], 1.05, { bars: 1 });
  for (const y of [5.6, 8.8]) band(L, R, y, 0.18);
  k.mat('natuursteen').block(L - 0.1, EAVE - 0.2, 0, R + 0.1, EAVE + 0.22, F + 0.3, C.cream);
  saddle(L - 0.1, R + 0.1, EAVE + 0.2, 17.4, 6.5, 9, C.slate);
  for (const x of [L + 2, L + 6.5, L + 11, L + 15]) dormer(x, EAVE + 0.2, 17.4, 6.5, 0.35);
}
{
  const g = part('mk12-w8', MK12, gv(MK12, [219.3, -70.4], [218.6, -62.5]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 12.6;
  wallBlock(L, R, 0, EAVE, C.brick);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 2.5, F + 0.08, C.plinth);
  windows([-2.2, 0, 2.2], [[3.0, 5.4, true], [6.2, 8.6, true], [9.4, 11.6, false]], 1.0, { bars: 1 });
  for (const y of [5.6, 8.8, 12.0]) band(L, R, y, 0.18);
  trap(0, W - 0.5, EAVE, 20.2, 3);
  win(0, 13.6, 15.4, 0.9, { bars: 1 }); win(0, 16.6, 17.8, 0.7, { bars: 1 });
  saddle(L - 0.1, R + 0.1, EAVE + 0.2, 17.0, 5, 8, C.slate);
}
{
  const g = part('mk12-w10', MK12, gv(MK12, [220.5, -81], [219.8, -70.4]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 8.2;
  wallBlock(L, R, 0, EAVE, C.brickM);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 1.4, F + 0.1, C.plinth);
  band(L, R, 4.2, 0.22); band(L, R, EAVE - 0.3, 0.3);
  windows([L + 1.5, L + 3.7, L + 5.9], [[1.9, 3.9, true], [5.0, 6.9, true]], 1.2, { bars: 2, sur: C.stone });
  win(R - 1.1, 1.9, 3.9, 0.9, { bars: 1, sh: true });
  k.mat('schrijnwerk').arch(R - 2.5, 1.4, 1.0, 0.35, 0.0, F + 0.05, F + 0.1, C.wood);
  k.mat('schrijnwerk').block(R - 3.0, 0, F, R - 2.0, 1.4, F + 0.06, C.wood);
  k.mat('natuursteen').arch(R - 2.5, 1.4, 1.2, 0.45, 0.2, F, F + 0.14, C.stone);
  trap(L + 3.7, 4.8, EAVE, 13.2, 2);
  saddle(L - 0.1, R + 0.1, EAVE + 0.1, 11.8, 4.4, 7, C.slate);
  for (const x of [L + 8.4]) dormer(x, EAVE + 0.1, 11.8, 4.4, 0.4);
}
// ── Provinciehuis oostmuur aan de steeg ──
{
  const g = part('mk12-oost', MK12, gv(MK12, [257, -55.7], [236.9, -91.6]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 13.0;
  wallBlock(L, R, 0, EAVE, C.brickD);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 1.0, F + 0.06, C.plinth);
  const n = Math.round(W / 3.4), xs = axes(L, n, W / n);
  windows(xs, [[2.6, 5.9, false], [7.4, 10.8, false]], 1.05, { bars: 1, surr: 0.14, sur: C.stone });
  band(L, R, 6.4, 0.16); band(L, R, EAVE - 0.3, 0.3);
  saddle(L - 0.1, R + 0.1, EAVE + 0.1, 17.0, 6, 9, C.slate);
}
// ── Sint Jansstraat 2a-2m: zuidgevel met pijlergalerij ──
{
  const g = part('sj-zuid', SJ, gv(SJ, [228, -12.2], [274.1, -24.4]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 17.6;
  const N = Math.round(W / 3.85), pw = W / N;
  wallBlock(L, R, 5.2, EAVE, C.brick);
  wallBlock(L, R, 0, 5.2, C.brickD); // achterwand galerij op de gevellijn
  // pijlers en bogen
  for (let i = 0; i <= N; i++) k.mat('natuursteen').turned(L + i * pw, 0, 0.9, [[0, 0.36], [0.2, 0.34], [4.2, 0.3], [4.4, 0.4]], C.stone, { n: 8 });
  for (let i = 0; i < N; i++) k.mat('natuursteen').arch(L + (i + 0.5) * pw, 4.4, pw - 0.6, 0.8, 0.4, 0.5, 1.3, C.stone);
  k.mat('natuursteen').block(L, 5.0, 0, R, 5.5, 1.4, C.stone);
  k.mat('glas'); for (let i = 0; i < N; i++) quad('glas', L + (i + 0.5) * pw - 1.1, 0.5, L + (i + 0.5) * pw + 1.1, 3.9, F + 0.02, C.glass);
  const xs = axes(L, N, pw);
  windows(xs, [[6.6, 8.7, false], [10.2, 12.3, false], [13.8, 15.9, false]], 1.35, { bars: 2, surr: 0.08 });
  for (const y of [9.5, 13.1]) band(L, R, y, 0.2, C.stone, 0.1);
  k.mat('natuursteen').block(L - 0.1, EAVE - 0.3, 0, R + 0.1, EAVE + 0.3, F + 0.4, C.cream);
  saddle(L - 0.1, R + 0.1, EAVE + 0.3, 21.2, 5.5, 9, C.slate);
}
{
  const g = part('sj-oost', SJ, gv(SJ, [274.1, -24.4], [266.4, -39.4]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 18.0;
  wallBlock(L, R, 0, EAVE, C.brick);
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 2.8, F + 0.1, C.plinth);
  const n = 6, xs = axes(L, n, W / n);
  windows(xs, [[3.4, 6.2, false], [7.2, 10.0, false], [11.0, 13.8, false], [14.8, 17.0, false]], 1.45, { bars: 2, surr: 0.16, sur: C.white, mat: 'pleister' });
  band(L, R, EAVE - 0.3, 0.3);
  saddle(L - 0.1, R + 0.1, EAVE + 0.3, 21.0, 5, 9, C.slate);
}
// ── Provinciehuis 1995: glasgevel aan de steeg (zuidwestzijde, twee stukken) ──
function glazen(name, a, b, H = 17.6) {
  const g = part(name, PH, gv(PH, a, b));
  const W = g.breedte, L = -W / 2, R = W / 2;
  wallBlock(L, R, 0, 4.6, '5c2a20');
  k.mat('glas');
  quad('glas', L, 4.6, R, H, F + 0.1, C.gl2);
  quad('glas', L + 0.3, 1.2, R - 0.3, 3.7, F + 0.03, C.glass);
  const n = Math.round(W / 2.9);
  for (let i = 0; i <= n; i++) k.mat('ijzer').block(L + (i * (W - 0.12)) / n, 4.6, F, L + (i * (W - 0.12)) / n + 0.12, H, F + 0.28, C.steel);
  for (const y of [4.6, 7.8, 11.0, 14.2, H - 0.12]) k.mat('ijzer').block(L, y, F, R, y + 0.12, F + 0.22, C.steel);
  k.mat('ijzer').block(L, H, 0, R, H + 0.5, F + 0.3, C.steel);
}
glazen('ph-sw1', [242.4, -96.6], [281.6, -31.9]);
glazen('ph-sw2', [214.9, -138.5], [242.1, -96.3]);
// ── Martinikerkhof 20 ──
{
  const MK20 = '0014100010909157';
  const g = part('mk20-voor', MK20, gv(MK20, [197.4, -133.6], [201.3, -128.1]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 10.0;
  wallBlock(L, R, 0, EAVE, '5a3022');
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 0.5, F + 0.05, C.plinth);
  windows([-1.55], [[0.9, 3.4, false], [4.2, 6.7, false], [7.5, 9.5, false]], 1.7, { bars: 2, sur: C.white, mat: 'pleister', surr: 0.07 });
  windows([1.55], [[4.2, 6.7, false], [7.5, 9.5, false]], 1.7, { bars: 2, sur: C.white, mat: 'pleister', surr: 0.07 });
  k.mat('schrijnwerk').block(0.75, 0, F, 2.35, 2.4, F + 0.07, '1f3a34');
  k.mat('pleister').block(L - 0.08, EAVE - 0.35, 0, R + 0.08, EAVE + 0.1, F + 0.3, C.white);
  saddle(L - 0.08, R + 0.08, EAVE + 0.1, 13.1, 3.0, 6, C.slate, { uit: 0.3 });
  dormer(0, EAVE + 0.1, 13.1, 3.0, 0.3);
}
// ── Martinikerkhof 14 ──
{
  const MK14 = '0014100010906520';
  const g = part('mk14-voor', MK14, gv(MK14, [217.8, -101.2], [221.9, -94.1]));
  const W = g.breedte, L = -W / 2, R = W / 2, EAVE = 5.6;
  wallBlock(L, R, 0, EAVE, '5b2d22');
  k.mat('natuursteen').block(L - 0.03, 0, 0, R + 0.03, 0.5, F + 0.05, C.plinth);
  k.mat('schrijnwerk').block(L + 1.2, 0, F, L + 2.4, 2.4, F + 0.07, '1f3a34');
  win(L + 4.6, 0.9, 2.6, 1.3, { bars: 2, sur: C.white, mat: 'pleister' });
  windows([L + 1.8, L + 4.6, L + 7.0], [[3.4, 5.0, false]], 1.1, { bars: 2, sur: C.white, mat: 'pleister' });
  saddle(L - 0.05, R + 0.05, EAVE + 0.05, 8.3, 3.4, 6.5, C.tile, { uit: 0.3 });
}
// ── Singelstraat 2, 4, 6 (1995-98) ──
const SS = [['0014100010941677', [201.5, -163.5], [204, -159.5], 'ss2-voor'], ['0014100010913471', [204, -159.5], [206.6, -155.3], 'ss4-voor'], ['0014100010913470', [206.6, -155.3], [209.2, -151.2], 'ss6-voor']];
for (const [id, a, b, nm] of SS) {
  const g = part(nm, id, gv(id, a, b));
  const W = g.breedte, L = -W / 2, R = W / 2, H = 10.8;
  wallBlock(L, R, 0, 3.6, '5a2a22');
  wallBlock(L, R, 3.6, H, '8e866f', 'pleister');
  k.mat('baksteen').block(L, 3.4, F, R, 3.9, F + 0.05, '5a2a22');
  windows([-1.1, 1.1], [[1.0, 2.7, false]], 1.0, { bars: 1, sur: '30343a', surr: 0.05 });
  windows([-1.1, 1.1], [[4.5, 6.3, false], [7.7, 9.5, false]], 1.1, { bars: 1, sur: '30343a', surr: 0.05, mat: 'schrijnwerk' });
  k.mat('ijzer').rod([L + 0.3, 0.2, F + 0.9], [L + 2.3, 3.5, F + 0.9], 0.05, C.steel, { n: 4, caps: false });
  k.rod([L + 0.3, 1.1, F + 0.9], [L + 2.3, 4.4, F + 0.9], 0.03, C.steel, { n: 4, caps: false });
  k.block(L, H, 0, R, H + 0.4, F + 0.1, C.steel);
}

save('singelstraat-1', k, delen, { bron: 'docs/panden/singelstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
