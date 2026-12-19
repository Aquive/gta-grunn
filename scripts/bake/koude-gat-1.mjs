// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Koude Gat, plak 1: alleen Vismarkt 6 (BAG 0014100010909237, RCE 486633) heeft een bruikbare foto (Commons 2010, frontaal
// door het steegje). Vismarkt 2, 4, 8, 10 en Herestraat 9 hebben geen foto in Mapillary of Commons: niet gebakken.
// Vismarkt 12 (953142) staat al in vismarkt-12-24. Bakken: node scripts/bake/koude-gat-1.mjs. Zie docs/panden/koude-gat-1.md.
// Assen: x rechts gezien vanaf het steegje (0 = midden), y omhoog (0 = straat), z naar buiten. Maten uit de foto, 132 px/m
// (geschaald op de BAG-breedte 4,875 m), ± 0,2 m.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

const g6 = gevel('0014100010909237', [1.3, 194.6], [5.7, 192.5]);
const C = { wall: 'd6ccb0', yel: 'c49a24', yelHi: 'cfa72c', red: '6b1d22', glass: '2a3034', curt: 'c9663c', tile: 'a5683f', lead: '7a7d78', board: 'c79c26', base: '5c1a1f' };
{
  k.node('v6-voor');
  const W = g6.breedte, L = -W / 2, R = W / 2;
  const AX = [-1.43, 0, 1.43], WW = 1.12;
  const F1 = [3.75, 5.76], F2 = [6.5, 8.5], COR = 8.85;
  const ARCH = 0.4;
  const archHole = (x, y0, ys, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, ys, w, { rise }).reverse()];
  const holes = [];
  for (const x of [AX[0], AX[2]]) holes.push(rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1]));
  holes.push(rect(AX[1] - WW / 2, F1[0], AX[1] + WW / 2, F1[1]), archHole(AX[1], F2[0], F2[1], WW - 0.1, ARCH));
  // gevelvlak boven de pui: gestuct met schijnvoegen
  k.mat('pleister').slab(rect(L, 3.3, R, COR), 0, WALL, C.wall, { holes });
  for (let y = 3.9; y < 9.3; y += 0.45) { // schijnvoegen (smalle groeven als dunne donkere lijnen)
    if ((y > F1[0] - 0.05 && y < F1[1] + 0.05) || (y > F2[0] - 0.05 && y < F2[1] + 0.05)) continue;
    k.block(L, y, WALL - 0.002, R, y + 0.012, WALL + 0.003, 'b3ab94');
  }
  // vensters (donkerrode kozijnen, 2 kolommen, 3 rijen, oranje gordijnen erachter als donkere glaskleur)
  for (const [y0, y1] of [F1, F2]) {
    for (const x of [AX[0], AX[2]]) k.pane(x, y0, y1, WW, { colour: C.red, glass: C.curt, cols: 2, rows: 3, frame: 0.08, bar: 0.035, z: WALL - 0.08 });
  }
  k.pane(AX[1], F1[0], F1[1], WW, { colour: C.red, glass: C.glass, cols: 2, rows: 3, frame: 0.08, bar: 0.035, z: WALL - 0.08 });
  k.pane(AX[1], F2[0], F2[1], WW - 0.1, { colour: C.red, glass: C.glass, cols: 2, rows: 2, frame: 0.08, bar: 0.035, z: WALL - 0.08, arched: ARCH, transom: 7.5 });
  // gele omlijstingen (stijlen en kalf), brede lijst rond de vensters
  const sur = (x, y0, y1, w) => {
    k.mat('pleister');
    k.block(x - w / 2 - 0.17, y0 - 0.06, 0, x - w / 2, y1 + 0.1, WALL + 0.06, C.yel);
    k.block(x + w / 2, y0 - 0.06, 0, x + w / 2 + 0.17, y1 + 0.1, WALL + 0.06, C.yel);
    k.block(x - w / 2 - 0.17, y1, 0, x + w / 2 + 0.17, y1 + 0.12, WALL + 0.06, C.yel);
    k.block(x - w / 2 - 0.2, y0 - 0.08, 0, x + w / 2 + 0.2, y0, WALL + 0.09, C.yel);
  };
  for (const [y0, y1] of [F1, F2]) for (const x of [AX[0], AX[2]]) sur(x, y0, y1, WW);
  sur(AX[1], F1[0], F1[1], WW);
  { // middenvenster boven: boogomlijsting
    const x = AX[1], w = WW - 0.1, ys = F2[1];
    k.mat('pleister');
    k.block(x - w / 2 - 0.17, F2[0] - 0.06, 0, x - w / 2, ys, WALL + 0.07, C.yel);
    k.block(x + w / 2, F2[0] - 0.06, 0, x + w / 2 + 0.17, ys, WALL + 0.07, C.yel);
    const inner = k.roundTop(x, ys, w, { rise: ARCH }), outer = k.roundTop(x, ys, w + 0.34, { rise: ARCH + 0.17 });
    k.slab([...inner, ...outer.reverse()], 0, WALL + 0.07, C.yel);
    // waaier in het bovenlicht: lichte segmenten
    k.mat('glas');
    for (let i = 0; i < 7; i++) {
      const a0 = Math.PI * (i / 7), a1 = Math.PI * ((i + 0.85) / 7), r = (w - 0.16) / 2;
      k.add([[x, ys - 0.05, WALL - 0.075], [x + Math.cos(a0) * r, ys - 0.05 + Math.sin(a0) * ARCH * 0.9, WALL - 0.075], [x + Math.cos(a1) * r, ys - 0.05 + Math.sin(a1) * ARCH * 0.9, WALL - 0.075]], [[0, 1, 2]], i % 2 ? 'd9d2c0' : '8d6a5b');
    }
  }
  // balkons (gele balusters op een gele console)
  const balcony = (xc, wb, yt, yb, d) => {
    k.mat('pleister');
    k.block(xc - wb / 2, yb, 0, xc + wb / 2, yb + 0.08, WALL + d, C.yel); // vloer
    k.block(xc - wb / 2 - 0.02, yt - 0.1, WALL + d - 0.1, xc + wb / 2 + 0.02, yt, WALL + d, C.yelHi); // leuning
    k.block(xc - wb / 2, yb + 0.08, WALL + d - 0.1, xc + wb / 2, yb + 0.16, WALL + d, C.yel);
    const n = Math.round(wb / 0.2);
    for (let i = 0; i <= n; i++) k.block(xc - wb / 2 + 0.03 + ((wb - 0.14) * i) / n, yb + 0.16, WALL + d - 0.09, xc - wb / 2 + 0.09 + ((wb - 0.14) * i) / n, yt - 0.1, WALL + d - 0.03, C.yelHi);
    // console eronder
    k.block(xc - wb * 0.28, yb - 0.3, 0, xc + wb * 0.28, yb, WALL + d - 0.1, C.yel);
  };
  balcony(-0.15, 1.9, 6.95, 6.55 - 0.08 + 0.08, 0.46);
  balcony(-0.15, 1.9, 4.28, 3.78, 0.46);
  // cordonlijst boven de pui (geel), kroonlijst
  k.mat('pleister').ledge(L - 0.03, R + 0.03, 3.62, prof([[0.04, 0.08], [0.12, 0.3]]), C.yel, { ends: true });
  k.ledge(L - 0.08, R + 0.08, COR, prof([[0.08, 0.12], [0.2, 0.14], [0.3, 0.2], [0.4, 0.24]]), C.yel, { ends: true });
  // begane grond: gele pui, rood basement, winkelruit links, boogdeur midden, ruit rechts, houten plank-deur
  k.mat('schrijnwerk').slab(rect(L, 0, R, 3.3), 0, WALL - 0.02, C.yel, {
    holes: [rect(-1.78, 0.55, -0.84, 3.0), rect(0.68, 0.55, 1.26, 3.0), archHole(0, 0.0, 2.45, 1.08, 0.5)] });
  k.mat('pleister').block(L - 0.02, 3.25, 0, R + 0.02, 3.35, WALL + 0.05, C.yel);
  const shop = (x0, x1) => {
    k.pane((x0 + x1) / 2, 0.55, 3.0, x1 - x0, { z: WALL - 0.1, colour: C.yel, glass: '4d6a5e', cols: 1, rows: 2, frame: 0.07, depth: 0.1 });
    k.mat('schrijnwerk').block(x0, 0, WALL - 0.04, x1, 0.55, WALL + 0.04, C.base);
  };
  shop(-1.78, -0.84);
  shop(0.68, 1.26);
  k.mat('schrijnwerk').block(1.33, 0, WALL - 0.03, 2.16, 3.0, WALL + 0.03, C.board); // plankendeur/-paneel
  for (let x = 1.4; x < 2.1; x += 0.11) k.block(x, 0.05, WALL + 0.03, x + 0.012, 2.95, WALL + 0.045, 'a67d1e');
  { // boogdeur met waaier
    const x = 0.0, w = 1.28, ys = 2.45, rise = 0.5;
    k.mat('schrijnwerk');
    const inner = k.roundTop(x, ys, w - 0.2, { rise }), outer = k.roundTop(x, ys, w, { rise: rise + 0.1 });
    k.slab([...inner, ...outer.reverse()], WALL - 0.02, WALL + 0.1, C.yelHi);
    k.block(x - w / 2, 0, WALL - 0.02, x - w / 2 + 0.1, ys, WALL + 0.1, C.yelHi);
    k.block(x + w / 2 - 0.1, 0, WALL - 0.02, x + w / 2, ys, WALL + 0.1, C.yelHi);
    k.pane(x, 0.05, ys, w - 0.2, { z: WALL - 0.12, colour: C.red, glass: '5a6a5c', cols: 2, rows: 3, frame: 0.06, arched: rise, transom: 1.9, depth: 0.08 });
  }
  // gevelsteen met nr. 6 (klein bordje boven de deur)
  k.mat('schrijnwerk').block(-0.12, 2.55, WALL + 0.1, 0.12, 2.75, WALL + 0.13, '24262a');
  // dak: schilddak met bruin-groene pannen en een dakkapel
  const y0 = COR + 0.7, y1 = 11.25, zb = WALL + 0.2, zt = -1.75, TOP = 1.3; // dak ≥ 2 m diep: dan volgt de BAG-schil de dakhelling
  k.mat('dak');
  k.add([[L - 0.05, y0, zb], [R + 0.05, y0, zb], [TOP, y1, zt], [-TOP, y1, zt], [L, y0, -4], [R, y0, -4]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], C.tile);
  // lood langs de rand
  k.mat('ijzer').block(L - 0.06, y0 - 0.04, zb - 0.02, R + 0.06, y0 + 0.06, zb + 0.04, C.lead);
  { // dakkapel
    const x = 0, w = 1.3, yb = 10.2, yt = 11.2, zf = -0.75; // niet vóór z = -0.5: dat telt voor de schil (fitShells) als gevelplaat
    k.mat('schrijnwerk');
    k.block(x - w / 2, yb, -2.2, x + w / 2, yt, zf, C.yelHi);
    k.pane(x, yb + 0.12, yt - 0.12, w - 0.3, { z: zf - 0.01, colour: C.red, glass: C.glass, cols: 2, rows: 2, frame: 0.06, depth: 0.08 });
    k.mat('dak').add([[x - w / 2 - 0.1, yt, zf - 0.02], [x + w / 2 + 0.1, yt, zf - 0.02], [x + w / 2 + 0.1, yt + 0.3, -2.2], [x - w / 2 - 0.1, yt + 0.3, -2.2]], [[0, 1, 2, 3]], C.tile);
  }
}

save('koude-gat-1', k, [{ knoop: 'v6-voor', bag: '0014100010909237', gevel: g6 }], { bron: 'docs/panden/koude-gat-1.md', append: true });
console.log('g6', g6.breedte.toFixed(2), 'uit', g6.uit.toFixed(2));
