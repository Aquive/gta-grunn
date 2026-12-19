// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt 42 (Café Hooghoudt, rijksmonument 18474). Bakken: node scripts/bake/grote-markt-42.mjs
// → public/models/grote-markt-42.glb + public/models/placements.json. Bronnen en maten: docs/panden/grote-markt-42.md.
// Assen: x rechts gezien vanaf de straat (0 = midden van de BAG-gevel), y omhoog vanaf de stoep, z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
const playfair = await loadBakeFont('playfair');
// Commons 11624410: RESTAURANT in vette witte schreefkapitalen (Clarendon-achtig: Alfa Slab), zoals Café Hooghoudt eronder; Dommelsch in rode
// gotische letters (geen blackletter-font: Playfair als benadering, geschat)
const slabFont = await loadBakeFont('alfaslab');

const C = {
  brick: 'a5503e', brickLight: 'b86a52', cream: 'ece6d0', white: 'f1efe8', stone: 'c8b58e', stoneDark: '8f8470', coping: 'b9b0a0',
  green: '2a5a45', stripeWhite: 'e9e5d6', orange: 'b8832e', iron: '1c1c1c', glass: '1d2326', dark: '24201d', gold: 'c9a24a', red: 'c0392b', lamp: 'ffd27a',
};
const WALL = 0.14;

// ───────────────────────── Grote Markt 42 ─────────────────────────
// BAG 0014100010923282 (monument 18474, bouwjaar 1850), gevel 7,25 m. Maten uit Commons 11624410 (Rjacobs, 2010-09-24,
// niet rechtgezet: rechtgezet met de randen van de gevel, ≈ 65–79 px/m). Rode baksteen, 3 vensterbreedtes boven een
// café-pui met twee luifels en een stenen portaal met cartouche (NL) rechts; klokgevel met voluten en dakvenster.
const g42 = gevel('0014100010923282', [66.5, 139.6], [73, 136.4]);
{
  k.node('gm42-voor');
  const W = g42.breedte, X = (u) => u - W / 2, c = W / 2, s = W / 7.25;
  const SH = 12.3; // schouder van de klokgevel (voluten)
  const cx = [1.4, 3.625, 5.85].map((u) => u * s);
  const g = { x0: [0.88, 3.38], x1: [2.32, 4.82], y0: 0.45, y1: 2.55 };
  const f1 = { y0: 5.5, y1: 7.8, w: 1.25 }, f2 = { y0: 9.5, y1: 11.2, w: 1.2 }, att = { y0: 11.9, y1: 13.2, w: 1.5, u: 3.55 };
  const doorU = [5.95, 6.7];
  const holes = [];
  for (let i = 0; i < 2; i++) holes.push(rect(X(g.x0[i] * s), g.y0, X(g.x1[i] * s), g.y1));
  holes.push(rect(X(doorU[0] * s), 0.5, X(doorU[1] * s), 2.6));
  for (const u of cx) for (const f of [f1, f2]) holes.push(rect(X(u - f.w / 2), f.y0, X(u + f.w / 2), f.y1));
  // baksteenmuur vanaf de plint, met alle raam- en deurgaten
  k.mat('baksteen').slab(rect(X(0), 0.45, X(W), SH), 0, WALL, C.brick, { holes });
  // klokgevel met dakvenster
  const gw = gableOutline('klok', { x0: X(0.05), x1: X(W - 0.05), y0: SH, top: 16.6, neck: 2.0, waist: 1.7, cap: 0.5 });
  const aw = [rect(X(att.u * s - att.w / 2), att.y0, X(att.u * s + att.w / 2), att.y1)][0];
  k.slab(gw, 0, WALL, C.brick, { holes: [aw] });
  k.mat('schrijnwerk').block(X(att.u * s - att.w / 2 - 0.05), att.y0 - 0.05, 0, X(att.u * s + att.w / 2 + 0.05), att.y1 + 0.05, 0.02, '2a2622'); // donkere achterwand van het dakvenster
  k.mat('natuursteen');
  // stenen plint en deklijst op de klokgevel
  k.block(X(0), -0.4, 0, X(W), 0.45, WALL + 0.06, C.stoneDark);
  k.ledge(X(-0.04), X(W + 0.04), SH, steppedProfile([[0.08, 0.1], [0.14, 0.1]]), C.coping);
  // voluten op de schouders
  for (const side of [-1, 1]) {
    const vx = c + side * (W / 2 - 0.35), vy = SH + 0.45;
    k.rod([X(vx), vy, 0.05], [X(vx), vy, WALL + 0.1], 0.6, C.coping, { n: 14 });
    let prev = null;
    for (let i = 0; i <= 20; i++) {
      const a = side * i * 0.5, r = 0.3 - i * 0.012, q = [X(vx) + r * Math.cos(a), vy + r * Math.sin(a), WALL + 0.12];
      if (prev) k.rod(prev, q, 0.02, '8f877a', { n: 5 });
      prev = q;
    }
  }
  // schildje: ramen met witte omlijsting en kruisroeden
  const frame = (x, y0, y1, w, fw = 0.1) => {
    k.mat('natuursteen');
    k.block(x - w / 2 - fw, y0 - 0.1, 0, x + w / 2 + fw, y0, WALL + 0.07, C.white);
    k.block(x - w / 2 - fw, y0, 0, x - w / 2, y1 + fw, WALL + 0.025, C.white);
    k.block(x + w / 2, y0, 0, x + w / 2 + fw, y1 + fw, WALL + 0.025, C.white);
    k.block(x - w / 2 - fw, y1, 0, x + w / 2 + fw, y1 + fw, WALL + 0.025, C.white);
  };
  for (const u of cx) {
    const x = X(u);
    k.pane(x, f1.y0, f1.y1, f1.w, { cols: 2, rows: 3, transom: f1.y1 - 0.75, top: { cols: 2, rows: 1 }, colour: '23211f', frame: 0.06, glass: '2a2622' });
    frame(x, f1.y0, f1.y1, f1.w, 0.12);
    k.pane(x, f2.y0, f2.y1, f2.w, { cols: 2, rows: 2, colour: '2a2c2e', frame: 0.06, glass: '2b3a46' });
    frame(x, f2.y0, f2.y1, f2.w, 0.11);
  }
  { const x = X(att.u * s); k.pane(x, att.y0, att.y1, att.w, { cols: 2, rows: 2, colour: '2a2c2e', frame: 0.06, glass: '2b3a46', z: 0.04 }); frame(x, att.y0, att.y1, att.w, 0.14); }
  // luifels (schuin, schort eronder): eerste verdieping oranje-olijf, begane grond groen
  const awning = (xc, w, yTop, yFront, out, col, col2) => {
    const n = Math.round(w / 0.13);
    k.mat('schrijnwerk');
    for (let i = 0; i < n; i++) {
      const xa = xc - w / 2 + (i * w) / n, xb = xc - w / 2 + ((i + 1) * w) / n, cc = i % 2 ? col2 : col;
      k.add([[xa, yFront, WALL + out], [xb, yFront, WALL + out], [xb, yTop, WALL + 0.02], [xa, yTop, WALL + 0.02]], [[0, 1, 2, 3]], cc);
      k.add([[xa, yFront - 0.2, WALL + out], [xb, yFront - 0.2, WALL + out], [xb, yFront, WALL + out], [xa, yFront, WALL + out]], [[0, 1, 2, 3]], cc);
    }
    for (const sx of [-1, 1]) {
      const x = xc + sx * (w / 2);
      k.add(sx < 0 ? [[x, yFront, WALL + out], [x, yTop, WALL + 0.02], [x, yFront, WALL + 0.02]] : [[x, yFront, WALL + out], [x, yFront, WALL + 0.02], [x, yTop, WALL + 0.02]], [[0, 1, 2]], col);
    }
  };
  for (const u of cx) awning(X(u), f1.w + 0.3, 8.8, 7.55, 0.5, C.orange, 'd8b268');
  awning(X(1.45 * s), 1.95 * s, 4.3, 3.2, 0.55, C.green, C.stripeWhite);
  awning(X(4.1 * s), 2.0 * s, 4.3, 3.2, 0.55, C.green, C.stripeWhite);
  // begane grond: ramen, portaal, deur
  for (let i = 0; i < 2; i++) {
    const x = X(((g.x0[i] + g.x1[i]) / 2) * s), w = (g.x1[i] - g.x0[i]) * s;
    k.pane(x, g.y0, g.y1, w, { cols: 2, rows: 3, colour: '1f2a24', frame: 0.07, glass: '2a2622', z: 0.04 });
    frame(x, g.y0, g.y1, w, 0.11);
  }
  k.pane(X(((doorU[0] + doorU[1]) / 2) * s), 0.5, 2.6, (doorU[1] - doorU[0]) * s, { cols: 1, rows: 1, transom: 1.9, top: { cols: 2, rows: 1 }, panel: 1.2, panelColour: '2a2d27', colour: '2a2d27', frame: 0.07, glass: '1f1d1b', z: 0.04 });
  k.mat('natuursteen');
  { // stenen portaal rondom de deur en cartouche met monogram NL erboven
    const pu0 = 5.55 * s, pu1 = W - 0.05;
    k.block(X(pu0), 0.45, 0, X(doorU[0] * s), 2.9, WALL + 0.09, C.stone);
    k.block(X(doorU[1] * s), 0.45, 0, X(pu1), 2.9, WALL + 0.09, C.stone);
    k.block(X(pu0), 2.6, 0, X(pu1), 2.95, WALL + 0.13, C.stone);
    k.ledge(X(pu0 - 0.05), X(pu1 + 0.03), 2.95, steppedProfile([[0.12, 0.07], [0.2, 0.1]]), C.stone);
    const mx = X(6.3 * s);
    k.slab(ellipse(mx, 3.7, 0.7, 0.7, 20), WALL, WALL + 0.07, C.stone);
    k.slab(ellipse(mx, 3.7, 0.52, 0.52, 18), WALL + 0.07, WALL + 0.09, '3a2a1e');
    k.sign('NL', mx, 3.55, WALL + 0.09, { font: playfair, fit: 0.55, size: 0.5, depth: 0.015, colour: C.gold });
    for (const sx of [-1, 1]) k.slab(ellipse(mx + sx * 0.62, 3.2, 0.22, 0.3, 10), WALL, WALL + 0.06, C.stone);
    // drie treden
    for (let i = 0; i < 2; i++) k.block(X(doorU[0] * s - 0.15), -0.1, 0, X(doorU[1] * s + 0.15), 0.18 * (2 - i), 0.18 + (i + 1) * 0.25, C.stoneDark);
  }
  // letters: Dommelsch Bier (rood), RESTAURANT (wit), Café Hooghoudt (crème)
  k.mat('natuursteen');
  k.sign('Dommelsch Bier', X(3.3 * s) + 0.03, 11.52, WALL + 0.0, { font: playfair, fit: 4.2 * s, size: 0.62, depth: 0.03, curveSegments: 1, colour: 'f0e6d2' }); // lichte schaduwrand
  k.sign('Dommelsch Bier', X(3.3 * s), 11.55, WALL + 0.03, { font: playfair, fit: 4.2 * s, size: 0.62, depth: 0.03, curveSegments: 1, colour: C.red });
  k.sign('RESTAURANT', X(3.4 * s), 8.95, WALL + 0.0, { font: slabFont, fit: 4.3 * s, size: 0.62, depth: 0.04, curveSegments: 1, colour: C.white });
  k.sign('Café Hooghoudt', X(2.65 * s), 4.55, WALL + 0.0, { font: playfair, fit: 5.0 * s, size: 0.8, depth: 0.04, curveSegments: 1, colour: C.cream });
  // wandlantaarn naast de deur
  k.mat('ijzer');
  k.rod([X(5.45 * s), 2.9, 0.15], [X(5.45 * s), 2.9, 0.45], 0.015, C.iron);
  k.block(X(5.45 * s) - 0.07, 2.58, 0.38, X(5.45 * s) + 0.07, 2.94, 0.52, C.iron);
  k.mat('neon').block(X(5.45 * s) - 0.05, 2.61, 0.4, X(5.45 * s) + 0.05, 2.9, 0.5, C.lamp);
}

save('grote-markt-42', k, [{ knoop: 'gm42-voor', bag: '0014100010923282', gevel: g42 }], { bron: 'docs/panden/grote-markt-42.md' });

function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
function ellipse(x, y, rx, ry, n) { return Array.from({ length: n }, (_, i) => [x + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]); }
