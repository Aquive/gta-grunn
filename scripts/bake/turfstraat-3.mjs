// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfstraat, plak 3: nr. 14 en 16 (even kant, gevels naar het oosten) en Turfsingel 45 (hoek, gevel naar de singel).
// Niet gebakken (geen bruikbare frontale foto): nr. 11, 13/15 en BAG 0014100010958703, zie docs/panden/turfstraat-3.md.
// Bakken: node scripts/bake/turfstraat-3.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const dak = (L, R, CB, top, col) => k.mat('dak').add([[L, CB + 0.4, WALL + 0.3], [R, CB + 0.4, WALL + 0.3], [R, top, WALL - 1.5], [L, top, WALL - 1.5], [L, CB + 0.4, -4], [R, CB + 0.4, -4]],
  [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
function raam(x, y0, y1, w, { frame, glass = '2c353a', trim = null, cols = 2, tr = 0.45, sill = null }) {
  k.mat('schrijnwerk').pane(x, y0, y1, w, { colour: frame, glass, cols, transom: y1 - tr, frame: 0.07 });
  if (trim) { k.mat('pleister'); k.block(x - w / 2 - 0.12, y1, 0, x + w / 2 + 0.12, y1 + 0.16, WALL + 0.06, trim); }
  if (sill) { k.mat('natuursteen'); k.block(x - w / 2 - 0.1, y0 - 0.1, 0, x + w / 2 + 0.1, y0, WALL + 0.1, sill); }
}
const nodes = [];
const CREME = 'fff4c9', DAK = '917b78', KOZ = 'e6e0cc', GLAS = '2c353a'; // crème en dak: Mapillary 5531550653582649 (zon, geklemd = geschat)

// ── Turfstraat 14 (BAG 0014100010927620, 1850, 6,5 m): lage crème rij met pannendak, ramen met crème kozijnen. Gezien: Mapillary 5531550653582649, 2621962758112127 (schuin). Geschat: asverdeling, deur. ──
const g14 = gevel('0014100010927620', [212.4, -203.4], [216.7, -211.4]);
{
  k.node('t14-voor');
  const W = g14.breedte, L = -W / 2, s = (v) => L + v, R = W / 2, CB = 3.7;
  const AX = [1.1, 3.2, 5.4, 7.5];
  k.mat('pleister').slab(rect(L, 0, R, CB), 0, WALL, CREME, { holes: [rect(s(1.9) - 0.5, 0, s(1.9) + 0.5, 2.3), ...[3.6, 5.8, 7.8].map((x) => rect(s(x) - 0.55, 0.8, s(x) + 0.55, 2.7))] });
  k.mat('schrijnwerk').pane(s(1.9), 0, 2.3, 1.0, { colour: KOZ, glass: '2a2a2a', frame: 0.1, panel: 1.5, panelColour: KOZ, transom: 1.9 });
  for (const x of [3.6, 5.8, 7.8]) raam(s(x), 0.8, 2.7, 1.1, { frame: KOZ, glass: GLAS, cols: 2, tr: 0.5, sill: KOZ });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.08], [0.25, 0.2]]), CREME);
  dak(L, R, CB + 0.25, 6.4, DAK);
  nodes.push(['t14-voor', '0014100010927620', g14]);
}

// ── Turfstraat 16 (BAG 0014100010934614, 1850, 6,7 m): crème rij, rode deur aan de noordkant (links van de straat gezien), drie ramen, pannendak. Gezien: Mapillary 2621962758112127 (deur), 968776330553828 (zijde). Geschat: ramen, deurkleur. ──
const g16 = gevel('0014100010934614', [216.7, -211.4], [221.1, -219.5]);
{
  k.node('t16-voor');
  const W = g16.breedte, L = -W / 2, s = (v) => L + v, R = W / 2, CB = 3.7;
  k.mat('pleister').slab(rect(L, 0, R, CB), 0, WALL, CREME, { holes: [rect(s(1.0) - 0.5, 0, s(1.0) + 0.5, 2.4), ...[3.0, 5.2, 7.4].map((x) => rect(s(x) - 0.55, 0.8, s(x) + 0.55, 2.7))] });
  k.mat('schrijnwerk').pane(s(1.0), 0, 2.4, 1.0, { colour: '9c1f2c', glass: '3a2b2c', frame: 0.1, panel: 1.6, panelColour: '9c1f2c', transom: 2.0 });
  for (const x of [3.0, 5.2, 7.4]) raam(s(x), 0.8, 2.7, 1.1, { frame: KOZ, glass: GLAS, cols: 2, tr: 0.5, sill: KOZ });
  k.mat('pleister').ledge(L - 0.04, R + 0.04, CB, prof([[0.1, 0.08], [0.25, 0.2]]), CREME);
  dak(L, R, CB + 0.25, 6.4, DAK);
  nodes.push(['t16-voor', '0014100010934614', g16]);
}

// ── Turfsingel 45 (BAG 0014100010906521, 1750, 6,8 m): klokgevel, blauwgrijs gepleisterd benedenhuis met vijf assen (twee ramen, deur met bovenlicht, twee ramen),
//    crèmekleurige kozijnomlijstingen, kroonlijst, crème klokgevel met twee ramen. Gezien: Commons 'Groningen Turfsingel 45.JPG' (frontaal, bewolkt). ──
const g45 = gevel('0014100010906521', [230.2, -215.4], [237.6, -210.1]);
{
  k.node('t45-voor');
  const W = g45.breedte, L = -W / 2, s = (v) => L + v, R = W / 2;
  const u = W / 9.1, AXES = [1.1, 2.85, 4.5, 6.1, 7.9].map((v) => v * u);
  const C = { low: '8b9095', plint: '5d6064', gable: 'd2d3d3', frame: 'ddd6c0', dark: '1d2a27', roof: '787b7c' };
  const CBn = 3.6;
  k.mat('pleister').slab(rect(L, 0.9, R, CBn), 0, WALL, C.low, { holes: [
    ...[0, 1, 3, 4].map((i) => rect(s(AXES[i]) - 0.55, 1.0, s(AXES[i]) + 0.55, 3.1)),
    rect(s(AXES[2]) - 0.5, 0.9, s(AXES[2]) + 0.5, 3.1)] });
  k.mat('pleister').block(L, 0, 0, R, 0.9, WALL + 0.04, C.plint);
  for (const i of [0, 1, 3, 4]) raam(s(AXES[i]), 1.0, 3.1, 1.1, { frame: C.dark, trim: C.frame, cols: 2, tr: 0.9 });
  k.mat('schrijnwerk').pane(s(AXES[2]), 0.9, 3.1, 1.0, { colour: C.dark, glass: '0e1213', frame: 0.1, panel: 2.0, panelColour: C.dark, transom: 2.4 });
  k.mat('pleister');
  k.block(s(AXES[2]) - 0.6, 0.9, 0, s(AXES[2]) - 0.5, 3.2, WALL + 0.06, C.frame);
  k.block(s(AXES[2]) + 0.5, 0.9, 0, s(AXES[2]) + 0.6, 3.2, WALL + 0.06, C.frame);
  k.block(s(AXES[2]) - 0.6, 3.1, 0, s(AXES[2]) + 0.6, 3.2, WALL + 0.06, C.frame);
  k.mat('pleister').ledge(L - 0.08, R + 0.08, CBn, prof([[0.12, 0.1], [0.3, 0.22], [0.5, 0.34]]), C.gable);
  // klokgevel boven de kroonlijst: smaller dan het huis, met twee ramen
  const gl = s(W * 0.32), gr = s(W * 0.68);
  k.mat('pleister').slab(rect(gl, CBn + 0.3, gr, 5.9), 0, WALL, C.gable, { holes: [rect(s(W * 0.4) - 0.5, 4.1, s(W * 0.4) + 0.5, 5.6 - 0.0), rect(s(W * 0.6) - 0.5, 4.1, s(W * 0.6) + 0.5, 5.6)] });
  for (const f of [0.4, 0.6]) raam(s(W * f), 4.1, 5.6, 1.0, { frame: C.dark, trim: C.frame, cols: 2, tr: 0.45 });
  k.mat('pleister').slab(rect(s(W * 0.36), 5.9, s(W * 0.64), 7.0), 0, WALL, C.gable);
  k.mat('pleister').slab(rect(s(W * 0.43), 7.0, s(W * 0.57), 8.2), 0, WALL, C.gable);
  dak(L, R, CBn + 0.3, 6.6, C.roof);
  nodes.push(['t45-voor', '0014100010906521', g45]);
}

save('turfstraat-3', k, nodes.map(([knoop, bag, gv]) => ({ knoop, bag, gevel: gv })), { bron: 'docs/panden/turfstraat-3.md', append: true });
for (const [n, , g] of nodes) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
