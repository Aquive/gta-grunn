// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kwinkenplein, plak 1 (docs/panden/kwinkenplein-1.md):
//  · BAG 0014100010937257 (Kwinkenplein 1-73, Bommen Berend): woonblok 1963 met balkons, zuidgevel in drie delen
//    (west 12 m, versprongen middenstuk 4,5 m, oost 28,5 m), Mapillary 2020-06 (991902621579928, 2628975457400063);
//  · BAG 0014100010920496 (Kwinkenplein 4, Pasfoto Shop): bakstenen kopgevel 1958, noordzijde (Mapillary 2794590874204944).
// Bakken: node scripts/bake/kwinkenplein-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadBakeFont } from './ttf.mjs';

const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken): kozijn + roeden + glas; grote ruiten, bogen en deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 3.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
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
const sans = await loadBakeFont('archivoBlack');

// ── Kleuren (hex = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25) ) ──
const C = {
  brickA: '8f7651', cream: 'aaa388', creamD: '8d866f', frame: 'b4b0a0', glass: '1f2a30', steel: '2a2d30', roof: '555a5c',
  brickB: '773b2b', plinthB: '2b211e', green: '1d6b34', dark: '24262a', awn: '1f7f78',
};
const wA = gevel('0014100010937257', [30.6, -37.4], [41.8, -41.6]);   // west
const mA = gevel('0014100010937257', [42, -41.1], [46.2, -42.6]);     // versprongen midden (0,55 m vóór de rest)
const eA = gevel('0014100010937257', [46.1, -43.2], [72.8, -53.2]);   // oost
const gB = gevel('0014100010920496', [53.6, -16.6], [61.7, -19.5]);   // Kwinkenplein 4, noordgevel

// ── Woonblok 1963: bakstenen penanten, crème borstweringen en balkons ──
const FL = { gf: 4.3, h: 3.1, n: 5 };           // begane grond 4,3 m, vijf woonlagen van 3,1 m (BAG 20,6 m met attiek)
const TOP = 20.58;
function blok(name, g, { phase = 0, ...opt } = {}) {
  k.node(name);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const P = 0.95, WW = 3.1, BB = 2.3; // penant, raamstrook, balkonstrook (periode ~7,3 m)
  const per = P + WW + P + BB;
  const np = Math.max(1, Math.round((W - P) / per));
  const sc = (W - P) / (np * per);
  // kolommen: penant, raam, penant, balkon … eindigend op een penant
  const cols = [];
  let x = L;
  for (let i = 0; i < np; i++) {
    for (const [t, w] of [['P', P], ['W', WW], ['P', P], ['B', BB]]) { cols.push({ t, x0: x, x1: x + w * sc }); x += w * sc; }
  }
  cols.push({ t: 'P', x0: x, x1: R });
  const ph = phase % 2;
  if (ph) for (const c of cols) if (c.t === 'W' || c.t === 'B') c.t = c.t === 'W' ? 'B' : 'W';
  // muurvlak crème (pleister), penanten van baksteen erover
  k.mat('pleister').slab(rect(L, FL.gf - 0.3, R, TOP - 0.55), 0, WALL, C.cream);
  k.mat('baksteen');
  for (const c of cols) if (c.t === 'P') k.block(c.x0, 0, 0, c.x1, TOP - 0.55, WALL + 0.08, C.brickA);
  // balkonstroken: bakstenen achterwand tussen de platen
  for (const c of cols) if (c.t === 'B') k.block(c.x0, FL.gf - 0.3, 0, c.x1, TOP - 0.55, WALL + 0.04, C.brickA);
  // begane grond: donkere glaspui tussen de penanten, crème fries erboven
  k.mat('pleister').block(L, FL.gf - 0.7, 0, R, FL.gf - 0.25, WALL + 0.12, C.creamD);
  for (const c of cols) {
    if (c.t === 'P') continue;
    k.mat('schrijnwerk');
    pane0((c.x0 + c.x1) / 2, 0.4, FL.gf - 0.75, c.x1 - c.x0 - 0.06, { z: WALL - 0.02, colour: C.steel, glass: C.glass, cols: 3, rows: 1, frame: 0.08 });
  }
  // verdiepingen
  for (let f = 0; f < FL.n; f++) {
    const y0 = FL.gf + f * FL.h;
    for (const c of cols) {
      const w = c.x1 - c.x0, xm = (c.x0 + c.x1) / 2;
      if (c.t === 'W') {
        k.mat('schrijnwerk');
        k.pane(xm, y0 + 0.95, y0 + 2.55, w - 0.35, { z: WALL, colour: C.frame, glass: C.glass, cols: 2, rows: 1, frame: 0.07 });
        k.mat('pleister').block(c.x0, y0 + 2.6, 0, c.x1, y0 + 2.75, WALL + 0.07, C.creamD); // lijst boven het raam
        if (opt.awning && f === 1 && c === cols.filter((q) => q.t === 'W')[opt.awning - 1]) { // groen uitvalscherm (foto 2628975457400063, geschat welk raam)
          k.mat('schrijnwerk').add([[c.x0 + 0.1, y0 + 2.6, WALL + 0.05], [c.x1 - 0.1, y0 + 2.6, WALL + 0.05], [c.x1 - 0.1, y0 + 1.7, WALL + 1.25], [c.x0 + 0.1, y0 + 1.7, WALL + 1.25]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.awn);
        }
      } else if (c.t === 'B') {
        // balkon: crème plaat met opstaande rand en stalen hek, glazen deur/raam in de bakstenen achterwand
        k.mat('pleister').block(c.x0 - 0.05, y0 - 0.2, 0, c.x1 + 0.05, y0 + 0.05, WALL + 1.25, C.cream);
        k.block(c.x0 - 0.05, y0 + 0.05, WALL + 1.1, c.x1 + 0.05, y0 + 0.95, WALL + 1.25, C.cream);
        k.mat('ijzer').block(c.x0 - 0.05, y0 + 0.95, WALL + 1.12, c.x1 + 0.05, y0 + 1.05, WALL + 1.2, C.steel);
        k.mat('schrijnwerk');
        k.pane(xm, y0 + 0.2, y0 + 2.5, w - 0.7, { z: WALL + 0.04, colour: C.frame, glass: C.glass, cols: 2, rows: 1, frame: 0.06 });
      }
    }
  }
  // attiek met dakrand
  k.mat('pleister');
  k.block(L - 0.05, TOP - 0.55, 0, R + 0.05, TOP - 0.05, WALL + 0.15, C.cream);
  k.block(L - 0.1, TOP - 0.05, 0, R + 0.1, TOP + 0.02, WALL + 0.25, C.creamD);
}
blok('k1-west', wA, { phase: 0, awning: 2 });
blok('k1-mid', mA, { phase: 0 });
blok('k1-oost', eA, { phase: 0 });

// ── Kwinkenplein 4 (Pasfoto Shop): bakstenen kopgevel ──
{
  k.node('k4-noord');
  const W = gB.breedte, L = -W / 2, R = W / 2;
  const GF = 4.6, H = 3.4, N = 3, TOPB = 16.84;
  k.mat('baksteen').slab(rect(L, GF, R, TOPB - 0.3), 0, WALL, C.brickB);
  k.block(L, 0.5, 0, R, GF, WALL, C.brickB);
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, C.plinthB);
  // één raam per verdieping, rechts van het midden
  const wx = L + 0.53 * W;
  for (let f = 0; f < N; f++) {
    const y0 = GF + f * H;
    k.mat('schrijnwerk').pane(wx, y0 + 0.8, y0 + 2.8, 1.5, { z: WALL - 0.02, colour: 'c9c6b8', glass: C.glass, cols: 1, rows: 2, frame: 0.07 });
    k.mat('natuursteen').block(wx - 0.85, y0 + 0.7, WALL - 0.02, wx + 0.85, y0 + 0.8, WALL + 0.1, 'a09c90'); // hardstenen lekdorpel
  }
  // begane grond: dubbele glasdeur links, Pasfoto-paneel (groen) in het midden
  k.mat('schrijnwerk').pane(L + 1.2, 0.5, 3.0, 1.7, { z: WALL - 0.02, colour: 'b8b6aa', glass: '2a3438', cols: 2, rows: 1, frame: 0.07 });
  k.mat('pleister').block(L + 3.0, 0.9, WALL - 0.02, L + 5.0, 3.0, WALL + 0.05, C.green);
  k.mat('neon').sign('PASFOTO', L + 4.0, 2.2, WALL + 0.05, { font: sans, size: 0.3, depth: 0.02, colour: 'f4f4ee', width: 1.7, curveSegments: 1 });
  k.mat('pleister').block(L + 2.6, 3.75, WALL - 0.02, L + 4.6, 4.4, WALL + 0.05, C.green);
  k.mat('neon').sign('PASFOTO SHOP', L + 3.6, 3.95, WALL + 0.05, { font: sans, size: 0.2, depth: 0.02, colour: 'f4f4ee', width: 1.8, curveSegments: 1 });
  k.mat('ijzer').rod([L + 0.35, 0.3, WALL + 0.08], [L + 0.35, TOPB - 0.3, WALL + 0.08], 0.05, '55575a', { n: 6, caps: false }); // regenpijp (foto: langs de oostrand)
  k.mat('pleister').block(L - 0.02, TOPB - 0.3, 0, R + 0.02, TOPB, WALL + 0.12, 'b0aa98');
}

const delen = [
  { knoop: 'k1-west', bag: '0014100010937257', gevel: wA },
  { knoop: 'k1-mid', bag: '0014100010937257', gevel: mA },
  { knoop: 'k1-oost', bag: '0014100010937257', gevel: eA },
  { knoop: 'k4-noord', bag: '0014100010920496', gevel: gB },
];
save('kwinkenplein-1', k, delen, { bron: 'docs/panden/kwinkenplein-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
