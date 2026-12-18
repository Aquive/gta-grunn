// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt 47: de rode halsgevel uit 1669 met oeil-de-boeuf. Bakken: node scripts/bake/grote-markt-47.mjs
// → public/models/grote-markt-47.glb + public/models/placements.json. Bronnen en maten: docs/panden/grote-markt-47.md.
// Assen: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog vanaf de stoep, z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');

const C = { red: 'bf3c3c', white: 'ece3c6', whiteShade: 'cfc6a8', green: '2c6a50', stripeWhite: 'ece8dc', iron: '1c1c1c', glass: '1d2326', plint: '3a3a38', lamp: 'ffd27a' };
const WALL = 0.12;

// ───────────────────────── Grote Markt 47 ─────────────────────────
// BAG 0014100010906543, gevel 3,89 m. Maten uit Commons 63502891 (2016, 86 px/m op de gevelbreedte; stoep = 0):
// wand tot 7,85 m, hals 1,5 m breed tot 9,45 m, fronton met jaartal 1669 tot 10,2 m, ramen 4,0–6,1 m, dakraam 6,4–7,8 m.
const g47 = gevel('0014100010906543', [44.5, 151.9], [41, 153.6]);
{
  k.node('gm47-voor');
  const W = g47.breedte, X = (u) => u - W / 2, c = W / 2;
  const SH = 8.05, BASE = 3.95; // schouder en onderkant gevelmuur (bovenkant pui)
  const win = [c - 0.86, c + 0.86], wy = [4.15, 6.25], ww = 1.12;
  const aty = [6.6, 7.95], aw = 0.95;
  const holes = win.map((u) => rect(X(u - ww / 2), wy[0], X(u + ww / 2), wy[1]));
  holes.push(rect(X(c - aw / 2), aty[0], X(c + aw / 2), aty[1]));
  // rode wand met raamgaten
  k.mat('natuursteen').slab(rect(X(0), BASE, X(W), SH), 0, WALL, C.red, { holes });
  // ramen: witte omlijsting, twee schuiframen met roede, luifel (groen-wit gestreept zonnescherm)
  const awning = (xc, w, y0, y1, out) => { // y1 = ophangpunt aan de muur, y0 = voorrand (lager), schort van 0,16 m eronder
    const n = Math.round(w / 0.115);
    k.mat('schrijnwerk');
    for (let i = 0; i < n; i++) {
      const xa = xc - w / 2 + (i * w) / n, xb = xc - w / 2 + ((i + 1) * w) / n, col = i % 2 ? C.stripeWhite : C.green;
      k.add([[xa, y0, WALL + out], [xb, y0, WALL + out], [xb, y1, WALL + 0.02], [xa, y1, WALL + 0.02]], [[0, 1, 2, 3]], col);
      k.add([[xa, y0 - 0.16, WALL + out], [xb, y0 - 0.16, WALL + out], [xb, y0, WALL + out], [xa, y0, WALL + out]], [[0, 1, 2, 3]], col);
    }
    k.add([[xc - w / 2, y0, WALL + out], [xc - w / 2, y1, WALL + 0.02], [xc - w / 2, y0, WALL + 0.02]], [[0, 1, 2]], C.green);
    k.add([[xc + w / 2, y0, WALL + out], [xc + w / 2, y0, WALL + 0.02], [xc + w / 2, y1, WALL + 0.02]], [[0, 1, 2]], C.green);
  };
  for (const u of win) {
    const x = X(u);
    k.pane(x, wy[0], wy[1], ww, { cols: 2, rows: 2, rail: 5.2, colour: C.white, frame: 0.09, glass: '2b2623' });
    k.mat('natuursteen');
    k.block(x - ww / 2 - 0.17, wy[0] - 0.12, 0, x + ww / 2 + 0.17, wy[0], WALL + 0.06, C.white); // dorpel
    k.block(x - ww / 2 - 0.17, wy[0], 0, x - ww / 2, wy[1] + 0.1, WALL + 0.025, C.white); // omlijsting
    k.block(x + ww / 2, wy[0], 0, x + ww / 2 + 0.17, wy[1] + 0.1, WALL + 0.025, C.white);
    k.block(x - ww / 2 - 0.17, wy[1], 0, x + ww / 2 + 0.17, wy[1] + 0.1, WALL + 0.025, C.white);
    awning(x, ww + 0.06, 5.7, 6.3, 0.42);
  }
  // dakraam: omlijsting, raam, luifel
  {
    const x = X(c);
    k.pane(x, aty[0], aty[1], aw, { cols: 2, rows: 2, colour: C.white, frame: 0.08, glass: '2b2623' });
    k.mat('natuursteen');
    k.block(x - aw / 2 - 0.1, aty[0] - 0.08, 0, x + aw / 2 + 0.1, aty[0], WALL + 0.05, C.white);
    k.block(x - aw / 2 - 0.1, aty[0], 0, x - aw / 2, aty[1] + 0.08, WALL + 0.025, C.white);
    k.block(x + aw / 2, aty[0], 0, x + aw / 2 + 0.1, aty[1] + 0.08, WALL + 0.025, C.white);
    k.block(x - aw / 2 - 0.1, aty[1], 0, x + aw / 2 + 0.1, aty[1] + 0.08, WALL + 0.025, C.white);
    awning(x, aw + 0.05, 7.4, 7.95, 0.4);
  }
  // witte bandlijsten op vensterhoogte (rollaag) en schouderlijst
  k.mat('natuursteen');
  k.block(X(0.04), 7.0, 0, X(c - aw / 2 - 0.1), 7.08, WALL + 0.025, C.white);
  k.block(X(c + aw / 2 + 0.1), 7.0, 0, X(W - 0.04), 7.08, WALL + 0.025, C.white);
  k.ledge(X(-0.03), X(W + 0.03), SH - 0.14, steppedProfile([[0.1, 0.07], [0.18, 0.09]]), C.white);
  // hals met fronton: rode hals, witte kroonlijst, driehoekig fronton met jaartal
  const neck = 1.5, NT = 9.8;
  k.slab(rect(X(c - neck / 2), SH, X(c + neck / 2), NT), 0, WALL, C.red);
  k.block(X(c - neck / 2 - 0.08), NT, 0, X(c + neck / 2 + 0.08), NT + 0.14, WALL + 0.1, C.white);
  k.slab([[X(c - 0.82), NT + 0.14], [X(c + 0.82), NT + 0.14], [X(c), 10.8]], 0, WALL + 0.06, C.white);
  k.slab([[X(c - 0.6), NT + 0.2], [X(c + 0.6), NT + 0.2], [X(c), 10.6]].reverse(), WALL + 0.06, WALL + 0.075, C.red);
  k.sign('1669', X(c), NT + 0.27, WALL + 0.075, { font: archivo, fit: 0.5, depth: 0.008, colour: C.whiteShade });
  // oeil-de-boeuf met witte krans, festoen erboven
  k.slab(ellipse(X(c), 8.6, 0.38, 0.3, 16), WALL, WALL + 0.04, C.white);
  k.slab(ellipse(X(c), 8.6, 0.27, 0.2, 14), WALL + 0.04, WALL + 0.045, C.glass);
  {
    let prev = null;
    for (let i = 0; i <= 8; i++) { const t = i / 8, q = [X(c - 0.62 + 1.24 * t), 9.3 - 0.2 * Math.sin(Math.PI * t), WALL + 0.04]; if (prev) k.rod(prev, q, 0.025, C.white, { n: 5 }); prev = q; }
    for (const t of [0.12, 0.88]) k.block(X(c - 0.62 + 1.24 * t) - 0.02, 8.95, WALL + 0.02, X(c - 0.62 + 1.24 * t) + 0.02, 9.3, WALL + 0.05, C.white);
  }
  // klauwstukken: witte vullingen met voluut en kern
  for (const side of [-1, 1]) {
    const xn = c + side * (neck / 2), xe = c + side * (W / 2 - 0.02), pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([X(xe + (xn - xe) * (1 - Math.cos((t * Math.PI) / 2))), SH + 1.45 * Math.sin((t * Math.PI) / 2)]); }
    k.slab([[X(xn), SH], ...pts.reverse()], 0, WALL + 0.02, C.white);
    const vx = c + side * (W / 2 - 0.6), vy = SH + 0.6;
    k.rod([X(vx), vy, 0.05], [X(vx), vy, WALL + 0.08], 0.5, C.white, { n: 16 });
    let prev = null;
    for (let i = 0; i <= 24; i++) {
      const a = side * i * 0.45, r = 0.4 - i * 0.013, q = [X(vx) + r * Math.cos(a), vy + r * Math.sin(a), WALL + 0.1];
      if (prev) k.rod(prev, q, 0.022, 'bdb7a8', { n: 5 });
      prev = q;
    }
  }
  // pui: witte houten pui met pilasters, twee kolommen, deur in het midden, entablement en wandlantaarns
  k.mat('schrijnwerk');
  k.block(X(0), -0.4, 0, X(W), 0.4, 0.16, C.plint);
  k.block(X(0), 0.4, 0, X(W), BASE - 0.5, 0.06, '3b3027'); // donkere achterwand: zonder dit schijnt de BAG-schil door het glas
  const pil = 0.24, col = 0.1, door = 0.95, bay = (W - 2 * pil - 2 * col - door) / 2;
  const u1 = pil, u2 = u1 + bay, u3 = u2 + col, u4 = u3 + door, u5 = u4 + col, u6 = u5 + bay;
  for (const [a, b] of [[0, pil], [u2, u3], [u4, u5], [u6, W]]) k.block(X(a), 0.4, 0, X(b), BASE - 0.5, 0.17, C.white);
  for (const [a, b] of [[u1, u2], [u5, u6]]) {
    k.block(X(a), 0.4, 0, X(b), 0.8, 0.09, C.white);
    k.pane(X((a + b) / 2), 0.8, BASE - 0.5, b - a, { cols: 2, rows: 1, transom: BASE - 1.1, top: { cols: 2, rows: 1 }, colour: C.white, frame: 0.06, glass: '3b2f25', z: 0.02 });
  }
  k.pane(X(c), 0.4, BASE - 0.5, door, { cols: 2, rows: 1, transom: BASE - 1.1, top: { cols: 2, rows: 1 }, colour: C.white, frame: 0.07, glass: '3b2f25', z: 0.02 });
  k.mat('natuursteen');
  for (let i = 0; i < 3; i++) k.block(X(c - door / 2 - 0.1), -0.1, 0, X(c + door / 2 + 0.1), 0.13 * (3 - i), 0.16 + (i + 1) * 0.18, '6a6965'); // drie treden
  k.mat('schrijnwerk');
  k.block(X(0), BASE - 0.5, 0, X(W), BASE, 0.17, C.white); // fries
  k.ledge(X(-0.06), X(W + 0.06), BASE, steppedProfile([[0.22, 0.05], [0.3, 0.06]]), C.white);
  for (const u of [0.11, W - 0.11]) {
    k.mat('ijzer');
    k.rod([X(u), 3.35, 0.17], [X(u), 3.35, 0.42], 0.015, C.iron);
    k.block(X(u) - 0.07, 3.02, 0.36, X(u) + 0.07, 3.38, 0.5, C.iron);
    k.mat('neon').block(X(u) - 0.05, 3.05, 0.38, X(u) + 0.05, 3.34, 0.48, C.lamp);
  }
}

save('grote-markt-47', k, [{ knoop: 'gm47-voor', bag: '0014100010906543', gevel: g47 }], { bron: 'docs/panden/grote-markt-47.md' });

function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
function ellipse(x, y, rx, ry, n) { return Array.from({ length: n }, (_, i) => [x + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]); }
