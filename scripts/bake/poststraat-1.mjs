// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Poststraat, plak 1 (docs/panden/poststraat-1.md): hoek Oude Boteringestraat / Poststraat.
//  · Oude Boteringestraat 10 / Poststraat 5 (BAG 0014100010923202, Kruidenier Wolters): witgeschilderd hoekpand, OB-gevel + Poststraatgevel;
//  · Oude Boteringestraat 8 (BAG 0014100010934600, Pho Saigon): witte pui met bakstenen verdiepingen, OB-gevel + Poststraatgevel;
//  · Oude Boteringestraat 18 (BAG 0014100010916148, Rölinggebouw 1992): bakstenen kopgevel van de noordvleugel + de vleugelgevel.
// Poststraat 9, 11 (zelfde BAG als het Rölinggebouw) en Oude Boteringestraat 12/Poststraat 7: geen bruikbare foto → niet gebakken.
// Bakken: node scripts/bake/poststraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadBakeFont } from './ttf.mjs';
import { merkUithang, loadMerkFonts } from './merk.mjs';

const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken): kozijn + roeden + glas; grote ruiten (etalage), bogen en deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
  const prev = k.material;
  k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev);
  return k;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
await loadMerkFonts();
const serif = await loadBakeFont('playfair');
const sans = await loadBakeFont('archivo');

/** Zadeldak met nok evenwijdig aan de gevel: voorvlak van de goot (y0) naar de nok (y1) op diepte `ridge`, achtervlak terug tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.3 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}

// ── Kleuren (hex = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25: baksteen ×1,4)) ──
const C = {
  white: 'cfcbbc', whiteWarm: 'd0ccbc', plint: '1a1a1a', glass: '1f2a30', frame: 'e6e2d4', frameDark: '23282b',
  brickOB8: '944932', brickOB18: 'af5139', roof: '2c3038', door: '1c2a24', blue: '1d3f94',
};

// ── Oude Boteringestraat 10 / Poststraat 5 (Kruidenier Wolters) ──
const wOB = gevel('0014100010923202', [-113.4, 51.2], [-110, 56.3]);     // OB-gevel (kant naar de OB, kijkrichting oost)
const wPS = gevel('0014100010923202', [-110, 56.3], [-123.5, 62.8]);     // Poststraatgevel (kijkrichting zuid)
// Hoogtes (BAG 13,6 m): winkel 4,1 · drie verdiepingen van 3,05 m (foto: hoge schuiframen met witte lijst) · kroonlijst
const WY = { shop: 4.1, f1: 7.2, f2: 10.3, eave: 13.0 };
function wolters(g, node, { bays, door }) {
  k.node(node);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const holes = [];
  for (const c of bays) for (const [y0, y1] of [[4.75, 6.75], [7.85, 9.85], [10.95, 12.55]]) holes.push(rect(c - 0.55, y0, c + 0.55, y1));
  k.mat('pleister').slab(rect(L, WY.shop, R, WY.eave), 0, WALL, C.white, { holes });
  // winkelpui: witgeschilderde pilaren, grote ruiten (zwarte plint 0,6 m zoals op de foto)
  const slots = [L + 0.45, ...bays.flatMap((c, i) => (i ? [(bays[i - 1] + c) / 2] : [])), R - 0.45];
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.6, WALL + 0.06, C.plint);
  k.mat('pleister');
  const edges = [L, ...bays.slice(0, -1).map((c, i) => (c + bays[i + 1]) / 2), R];
  for (let i = 0; i < edges.length - 1; i++) {
    const a = edges[i], b = edges[i + 1], dw = door === i;
    k.mat('pleister');
    k.block(a, 0.6, 0, a + 0.4, WY.shop, WALL + 0.05, C.white); k.block(b - 0.4, 0.6, 0, b, WY.shop, WALL + 0.05, C.white);
    k.block(a, WY.shop - 0.5, 0, b, WY.shop, WALL + 0.06, C.white);
    if (dw) {
      k.pane((a + b) / 2 - 0.1, 0.6, WY.shop - 0.55, b - a - 1.0, { z: WALL - 0.05, panel: 1.0, colour: C.frameDark, glass: C.glass, panelColour: C.door, cols: 1, frame: 0.08, depth: 0.08 });
    } else {
      k.pane((a + b) / 2, 0.85, WY.shop - 0.55, b - a - 0.8, { z: WALL - 0.1, colour: C.frame, glass: '3a3a38', cols: 1, rows: 1, frame: 0.08, depth: 0.08 });
    }
  }
  // verdiepingen: witte kozijnen, schuiframen met roede
  for (const c of bays) for (const [y0, y1] of [[4.75, 6.75], [7.85, 9.85], [10.95, 12.55]]) {
    k.pane(c, y0, y1, 1.1, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 1, rows: 2, frame: 0.07 });
    k.mat('pleister').block(c - 0.65, y0 - 0.08, WALL, c + 0.65, y0, WALL + 0.07, C.white);
  }
  // doorlopende banden en kroonlijst
  k.mat('pleister');
  for (const y of [WY.f1 - 0.15, WY.f2 - 0.15]) k.block(L - 0.02, y, 0, R + 0.02, y + 0.12, WALL + 0.04, C.white);
  k.ledge(L - 0.1, R + 0.1, WY.eave - 0.25, prof([[0.12, 0.1], [0.28, 0.12], [0.4, 0.15]]), C.white, { ends: true });
  return { W, L, R };
}
{
  const { R } = wolters(wOB, 'w10-ob', { bays: [-1.2, 1.2], door: 1 });
  void R;
}
{
  const g = wPS;
  const { L } = wolters(g, 'w5-poststraat', { bays: [-5.6, -2.8, 0, 2.8, 5.6], door: 0 });
  // blauw uithangbord Kruidenier Wolters (foto: Mapillary 823269118294338 en 299776578381400) bij de hoek
  merkUithang(k, 'Kruidenier Wolters', { x: L + 0.9, y: 3.0, z: WALL + 0.05, w: 0.95, h: 1.0, d: 0.05, uit: 0.06, tekst: 'KRUIDENIER\nWOLTERS', fg: 'f2f2ee', bg: C.blue, font: 'archivo', frac: 0.3 });
  saddle(L - 0.1, g.breedte / 2 + 0.1, WY.eave + 0.05, 14.6, 3.5, 9, C.roof, { uit: 0.4 });
}
{
  // dak boven de OB-gevel (nok loodrecht op de straat: simpel zadel evenwijdig aan de gevel, geschat)
  // (de knoop w10-ob krijgt hetzelfde type dak; zonder foto van de dakvorm)
}

// ── Oude Boteringestraat 8 (Pho Saigon) ──
const oOB = gevel('0014100010934600', [-107.6, 59.7], [-104.3, 64.6]);
const oPS = gevel('0014100010934600', [-116.6, 64.1], [-107.6, 59.7]);
function pho(g, node, { bays, cornerRight, label, whiteX }) {
  k.node(node);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const E = { shop: 4.0, wt: 6.9, f2: 9.9, eave: 12.4 };
  // witte hoek (foto Mapillary 299776578381400/823269118294338): gelijkvloers + eerste verdieping wit geschilderd, daarboven baksteen
  const wx0 = whiteX ?? L, wx1 = R; // wit tussen wx0 en wx1 op de eerste verdieping
  const F1 = [4.75, 6.4], UP = [[7.8, 9.6], [10.3, 11.9]];
  const inWhite = (c) => c >= wx0 && c <= wx1;
  const holesW = [], holesB1 = [], holesU = [];
  for (const c of bays) { (inWhite(c) ? holesW : holesB1).push(rect(c - 0.55, F1[0], c + 0.55, F1[1])); for (const [y0, y1] of UP) holesU.push(rect(c - 0.55, y0, c + 0.55, y1)); }
  k.mat('pleister').slab(rect(wx0, E.shop, wx1, E.wt), 0, WALL, C.white, { holes: holesW });
  if (wx0 > L) k.mat('baksteen').slab(rect(L, E.shop, wx0, E.wt), 0, WALL, C.brickOB8, { holes: holesB1 });
  k.mat('baksteen').slab(rect(L, E.wt, R, E.eave), 0, WALL, C.brickOB8, { holes: holesU });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.7, WALL + 0.05, C.plint);
  k.mat('pleister');
  // witgeschilderd gelijkvloers: pilaren, ruiten tussen de pilaren
  const n = Math.max(2, Math.round((W - 0.8) / 2.5));
  const step = (W - 0.9) / n;
  for (let i = 0; i <= n; i++) k.block(L + i * step, 0.7, 0, L + i * step + 0.45, E.shop, WALL + 0.07, C.white);
  k.block(L, E.shop - 0.55, 0, R, E.shop, WALL + 0.08, C.white);
  for (let i = 0; i < n; i++) {
    const a = L + i * step + 0.45, b = L + (i + 1) * step;
    k.pane((a + b) / 2, 0.95, E.shop - 0.6, b - a - 0.1, { z: WALL - 0.1, colour: C.frameDark, glass: '31342f', cols: 1, rows: 1, frame: 0.07, depth: 0.08 });
  }
  for (const c of bays) {
    k.pane(c, F1[0], F1[1], 1.1, { z: WALL - 0.1, colour: C.frameDark, glass: C.glass, cols: 1, rows: 2, frame: 0.07 });
    for (const [y0, y1] of UP) {
      k.pane(c, y0, y1, 1.1, { z: WALL - 0.1, colour: C.frameDark, glass: C.glass, cols: 1, rows: 2, frame: 0.07 });
      k.mat('pleister').block(c - 0.7, y1, WALL, c + 0.7, y1 + 0.1, WALL + 0.05, C.white);
    }
  }
  k.mat('pleister').block(wx0, E.wt - 0.12, 0, wx1, E.wt + 0.1, WALL + 0.08, C.white); // kroonlijst van het witte deel
  k.ledge(L - 0.1, R + 0.1, E.eave - 0.25, prof([[0.12, 0.1], [0.26, 0.12]]), C.white, { ends: true });
  saddle(L - 0.1, R + 0.1, E.eave + 0.05, 13.8, 3.0, 8, C.roof, { uit: 0.35 });
  if (label) {
    merkUithang(k, 'Pho Saigon', { x: cornerRight ? R - 0.9 : L + 0.9, y: 3.0, z: WALL + 0.05, w: 0.8, h: 0.8, d: 0.05, uit: 0.06, tekst: 'Pho Saigon', fg: '5b3a2a', bg: 'f4f2ea', font: 'playfair', frac: 0.3 });
  }
}
pho(oOB, 'o8-ob', { bays: [-1.3, 1.3], cornerRight: false, label: false });
pho(oPS, 'o8-poststraat', { bays: [-2.8, 0, 2.8], cornerRight: true, label: true, whiteX: 1.6 });

// ── Oude Boteringestraat 18: kopgevel noordvleugel Rölinggebouw (1992) ──
const rOB = gevel('0014100010916148', [-133.1, 16.4], [-129.9, 22.4]);
{
  k.node('r18-ob');
  const W = rOB.breedte, L = -W / 2, R = W / 2;
  const rows = [[1.15, 3.3], [4.7, 6.8], [8.2, 10.3], [11.7, 13.8], [15.2, 17.3]];
  const bays = [-2.0, 0, 2.0];
  const holes = [];
  for (const c of bays) for (const [y0, y1] of rows) holes.push(rect(c - 0.62, y0, c + 0.62, y1));
  k.mat('baksteen').slab(rect(L, 0, R, 17.8), 0, WALL, C.brickOB18, { holes });
  for (const c of bays) for (const [y0, y1] of rows) {
    k.pane(c, y0, y1, 1.24, { z: WALL - 0.08, colour: C.frameDark, glass: C.glass, cols: 2, rows: 3, frame: 0.06, bar: 0.03 });
    k.mat('natuursteen').block(c - 0.72, y0 - 0.08, WALL, c + 0.72, y0, WALL + 0.06, 'a79f90'); // vensterbank
  }
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.3, WALL + 0.04, '3a3532');
}


// ── Rölinggebouw: lange noordvleugel (vleugelgevel, 5 lagen; 4 vensters per 8,8 m; Mapillary 159271622811367, 488819605790900) ──
const rW0 = gevel('0014100010916148', [-178, 40.1], [-133.1, 16.4]);
// de BAG-voetafdruk is hier niet convex: de automatische uitstek-berekening van gevel() zou het model 13 m naar buiten schuiven; vaste 12 cm
const rW = { ...rW0, uit: 0.12, anker: [rW0.anker[0] - rW0.normaal[0] * (rW0.uit - 0.12), rW0.anker[1] - rW0.normaal[1] * (rW0.uit - 0.12)] };
{
  k.node('r18-vleugel');
  const W = rW.breedte, L = -W / 2, R = W / 2;
  const n = Math.floor((W - 4) / 2.2), x0 = -((n - 1) * 2.2) / 2;
  const rows = [[1.0, 3.1], [4.5, 6.6], [8.0, 10.1], [11.5, 13.6], [15.0, 17.1]];
  const holes = [];
  for (let i = 0; i < n; i++) for (const [y0, y1] of rows) holes.push(rect(x0 + i * 2.2 - 0.55, y0, x0 + i * 2.2 + 0.55, y1));
  k.mat('baksteen').slab(rect(L, 0, R, 17.8), 0, WALL, C.brickOB18, { holes });
  // zuinig: één donkere ruit per gat (kozijnroeden alleen op de kopgevel)
  for (let i = 0; i < n; i++) for (const [y0, y1] of rows) {
    const c = x0 + i * 2.2;
    k.mat('glas').add([[c - 0.55, y0, WALL - 0.06], [c + 0.55, y0, WALL - 0.06], [c + 0.55, y1, WALL - 0.06], [c - 0.55, y1, WALL - 0.06]], [[0, 1, 2, 3]], C.glass);
    k.mat('schrijnwerk').block(c - 0.6, y0 - 0.05, WALL - 0.02, c + 0.6, y0, WALL + 0.05, 'cfcab8'); // witte stenen dorpel/omlijsting onder het raam
  }
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.3, WALL + 0.04, '3a3532');
}

const delen = [
  { knoop: 'w10-ob', bag: '0014100010923202', gevel: wOB },
  { knoop: 'w5-poststraat', bag: '0014100010923202', gevel: wPS },
  { knoop: 'o8-ob', bag: '0014100010934600', gevel: oOB },
  { knoop: 'o8-poststraat', bag: '0014100010934600', gevel: oPS },
  { knoop: 'r18-ob', bag: '0014100010916148', gevel: rOB },
  { knoop: 'r18-vleugel', bag: '0014100010916148', gevel: rW },
];
console.log('uit', delen.map((d) => d.gevel.uit.toFixed(2)).join(' '));
console.log('breedtes', delen.map((d) => `${d.knoop} ${d.gevel.breedte.toFixed(1)}`).join(', '));
save('poststraat-1', k, delen, { bron: 'docs/panden/poststraat-1.md', append: true });
