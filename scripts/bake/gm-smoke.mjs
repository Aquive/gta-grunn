// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt, wand met de wederopbouw: het blok met Smoke/Fujiyama (BAG 0014100010924962), vier gevels.
// Bakken: node scripts/bake/gm-smoke.mjs → public/models/gm-smoke.glb + placements.json. Bronnen: docs/panden/gm-smoke.md.
// Assen per gevel: x rechts gezien vanaf de straat, y omhoog vanaf de stoep, z naar buiten (0 = BAG-gevellijn).
import { createKit } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, schijfUithang } from './merk.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');
await loadMerkFonts();
const BAG = '0014100010924962';
// kleuren uit Mapillary 1381227725565374 / 377230850277205 (2020): grijsbeige baksteen, witte balkonbanden, groen-grijs marmer, zwarte tegels
const C = { brick: 'a99f8d', band: 'e8e6df', bandShade: 'cfccc4', marble: '4a5b53', tile: '16191b', dark: '23282b', frame: 'ecebe6', glass: '55707f', iron: '1d1f20', roof: '55575a', stone: '8d9792', gold: 'c9a85a' };
const E = 0.2; // gevels lopen iets door voorbij de BAG-hoeken: de schil prikt anders door op de buitenhoeken
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

const GH = 4.3, FL = 3.1, NF = 4, ROOF = GH + NF * FL; // 16,7 m (BAG-hoogte 17,9 m inclusief dakrand/installatie)

/** Eén gevel: arcade met marmeren zuilen, vier verdiepingen baksteen met witte banden, dakrand. */
function face(name, g, { tileEnd = null, balcony = false, signs = false } = {}) {
  k.node(name);
  const W = g.breedte, X = (u) => u - W / 2;
  // bovenbouw: baksteen met raamgaten per travee
  const NB = Math.max(1, Math.round(W / 3.0)), bw = W / NB;
  const holes = [];
  for (let f = 0; f < NF; f++) for (let b = 0; b < NB; b++) {
    const cx = (b + 0.5) * bw, hw = Math.min(2.4, bw - 0.6), y0 = GH + f * FL + 0.8;
    holes.push(rect(X(cx - hw / 2), y0, X(cx + hw / 2), y0 + 1.6));
  }
  k.mat('baksteen').slab(rect(X(-E), GH - 0.3, X(W + E), ROOF), 0, 0.14, C.brick, { holes });
  for (let f = 0; f < NF; f++) for (let b = 0; b < NB; b++) {
    const cx = (b + 0.5) * bw, hw = Math.min(2.4, bw - 0.6), y0 = GH + f * FL + 0.8;
    k.pane(X(cx), y0, y0 + 1.6, hw, { cols: 2, rows: 2, rail: y0 + 0.95, colour: C.frame, frame: 0.06, bar: 0.03, z: 0.05, glass: C.glass });
    k.mat('natuursteen').block(X(cx - hw / 2 - 0.04), y0 - 0.06, 0, X(cx + hw / 2 + 0.04), y0, 0.2, C.bandShade); // dorpel
  }
  // witte balkonbanden op elke vloer, met onderrand
  k.mat('natuursteen');
  for (let f = 0; f <= NF; f++) {
    const y = GH + f * FL, over = f === 0 ? 0.55 : 0.38;
    k.block(X(-E), y - 0.28, 0, X(W + E), y + 0.22, over, C.band);
    k.block(X(-E), y - 0.34, 0, X(W + E), y - 0.28, over - 0.08, C.bandShade);
  }
  k.block(X(-E), ROOF - 0.05, -0.02, X(W + E), ROOF + 0.95, 0.5, C.band); // dakrand
  k.mat('dak').block(X(0), ROOF + 0.9, 0.1, X(W), ROOF + 0.95, 0.5, C.roof);
  // balkons met witte borstwering en ijzeren leuning (foto 377230850277205: vanaf 2e verdieping)
  if (balcony) for (let f = 1; f < NF; f++) {
    const y = GH + f * FL, x0 = X(W * 0.15), x1 = X(W * 0.85);
    k.mat('natuursteen').block(x0, y - 0.28, 0, x1, y + 0.22, 1.1, C.band);
    k.block(x0, y + 0.22, 1.02, x1, y + 0.85, 1.1, C.band);
    k.mat('ijzer').block(x0, y + 0.85, 1.0, x1, y + 0.9, 1.1, C.iron);
  }
  // begane grond: donkere pui, marmeren borstwering, ronde marmeren zuilen (arcade)
  const NP = Math.max(1, Math.round(W / 3.3)), ps = W / NP;
  k.mat('natuursteen').block(X(-E), 0, 0, X(W + E), GH - 0.3, 0.1, C.dark);
  for (let b = 0; b < NP; b++) {
    const u0 = b * ps + 0.45, u1 = (b + 1) * ps - 0.45;
    if (u1 - u0 < 0.8) continue;
    k.pane(X((u0 + u1) / 2), 0.9, GH - 0.45, u1 - u0, { cols: Math.max(2, Math.round((u1 - u0) / 0.9)), rows: 1, transom: 2.6, top: { cols: Math.max(2, Math.round((u1 - u0) / 0.9)), rows: 1 }, colour: C.iron, frame: 0.07, bar: 0.04, z: 0.08, glass: C.dark });
    k.mat('natuursteen').block(X(u0 - 0.1), 0, 0, X(u1 + 0.1), 0.9, 0.14, C.marble);
  }
  for (let b = 0; b <= NP; b++) {
    const u = Math.min(Math.max(b * ps, 0.3), W - 0.3);
    k.mat('natuursteen').turned(X(u), 0, 0.42, [[0, 0], [0, 0.3], [0.15, 0.3], [0.15, 0.26], [GH - 0.55, 0.26], [GH - 0.55, 0.3], [GH - 0.32, 0.3], [GH - 0.32, 0]], C.marble, { n: 14 });
  }
  // hoek met zwarte tegels (Fujiyama), volle hoogte begane grond
  if (tileEnd) {
    const u0 = tileEnd === 'left' ? -E : W - Math.min(2.6, W / 2), u1 = tileEnd === 'left' ? Math.min(2.6, W / 2) : W + E;
    k.mat('natuursteen').block(X(u0), 0, 0, X(u1), GH - 0.3, 0.3, C.tile);
    if (signs) {
      // Mapillary 377230850277205 (2020): rode smalle neonletters FUJIYAMA op de zwarte tegels, Heineken-schijf haaks ernaast
      k.mat('neon');
      letters(k, 'FUJIYAMA', X(1.65), 3.3, 0.32, 1.7, 0.42, { font: 'bebas', colour: 'e8202a', depth: 0.04 });
      letters(k, 'SMOKE', X(1.65), 1.6, 0.32, 1.3, 0.3, { font: 'bebas', colour: 'f2efe8', depth: 0.03 });
      schijfUithang(k, { x: X(tileEnd === 'left' ? 0.25 : W - 0.25), y: 2.4, z: 0.3, r: 0.36 });
    }
  }
}

// gevel() schuift het model naar buiten tot vóór alle footprinthoeken binnen de breedte; bij deze concave footprint
// (korte gevel 4,5 m) zijn dat 9 m. Terug naar 12 cm vóór de BAG-lijn.
function vlak(g) {
  const extra = g.uit - 0.12;
  if (extra < 0.5) return g;
  return { ...g, uit: 0.12, anker: [g.anker[0] - g.normaal[0] * extra, g.anker[1] - g.normaal[1] * extra] };
}
const g4 = vlak(gevel(BAG, [48, 30.8], [54, 28.8])); // korte zuidgevel met de zwarte hoek (Fujiyama/Smoke)
const g3 = vlak(gevel(BAG, [44.5, 21.4], [48, 30.8])); // westgevel, 10 m
const g2 = vlak(gevel(BAG, [40.3, 23], [44.5, 21.4])); // zuidgevel 4,5 m
const g1 = vlak(gevel(BAG, [40.3, 23], [33.6, 4.7])); // lange westgevel, 19,5 m
face('smoke-s', g4, { tileEnd: 'left', balcony: true, signs: true });
face('smoke-w', g3, { tileEnd: 'right' });
face('smoke-z2', g2);
face('smoke-w2', g1);

save('gm-smoke', k, [
  { knoop: 'smoke-s', bag: BAG, gevel: g4 }, { knoop: 'smoke-w', bag: BAG, gevel: g3 },
  { knoop: 'smoke-z2', bag: BAG, gevel: g2 }, { knoop: 'smoke-w2', bag: BAG, gevel: g1 },
], { bron: 'docs/panden/gm-smoke.md' });
