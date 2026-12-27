// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Butjesstraat, plak 2: het Amsterdamse-Schoolhoekpand Oude Boteringestraat 47 / Butjesstraat 12 (BAG 0014100010927600, 1930-er jaren,
// gemeentelijk monument): afgeronde hoektoren met kromme ramen, ribbons van natuursteen, zwarte tegelplint. Zie docs/panden/butjesstraat-2.md.
// Bakken: node scripts/bake/butjesstraat-2.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Twee knopen: bs12-west (Oude Boteringestraat, 4 m, + de afgeronde hoek) en bs12-noord (Butjesstraat, 19,2 m).
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';
import { rect, roofBack, WALL } from './huisKit.mjs';

const k = createKit();

// Kleuren. Baksteen: fotogemiddelde van de bewolkte Commons-foto (Hardscarf, 2017-02-12) met witbalans op een wit kozijn in het
// licht van de muur: `fotokleur.mjs 56999386.jpg 1325,960,125,200 860,880,300,220 --wb 1486,1290,12,220` → #8f5949 / #8d584b (geschat: bewolkt).
const KLEUR = {
  brick: '8e5948', plint: '181a1e', wit: 'e6e3da', band: 'a7a59f', canopy: 'dcd9d1', glass: '212a30', deur: '6a3320',
  dak: '5b5d60', staal: '2b2c30', kop: '8a8984',
};

const ID = '0014100010927600';
const gW = gevel(ID, [-178.7, -87.9], [-176.9, -84.3]); // Oude Boteringestraat (west), 4,0 m: links = hoek met de Butjesstraat
const gN = gevel(ID, [-178.7, -87.9], [-161.4, -96.3]); // Butjesstraat (noord), 19,2 m: links = oostelijk eind, rechts = de hoek
let gH = null;
const RC = 1.85;       // straal van de afgeronde hoek (m)
const UIT = 0.12 + WALL; // gevelvlak ligt zoveel buiten de BAG-lijn (gevel() schuift 12 cm op, plaat 14 cm dik)
const EAVE = 10.0;
// verdiepingen (gezien op de foto, ± 0,2 m): kozijnen 4,12–5,62 en 7,07–8,57, natuursteenbanden op sponning en latei, luifel op 2,55–2,8
const FLOORS = [[4.12, 5.62], [7.07, 8.57]];
const LW = -gW.breedte / 2, RW = gW.breedte / 2;
const XS = LW - UIT + RC;                 // west-plaat begint waar de ronding eindigt
const XCX = LW - UIT + RC;                // x van het middelpunt van de ronding (westframe)
const ZC = WALL - RC;                     // z van het middelpunt

// ── boog (kwartcirkel) in het westframe: t = 0 aan het westvlak, t = π/2 aan het noordvlak ──
const P = (t, r, y) => [XCX - r * Math.sin(t), y, ZC + r * Math.cos(t)];
/** Verticale strook langs de ronding op straal RC+off, van y0 tot y1 (en t0..t1). */
function arcStrip(mat, y0, y1, off, col, { t0 = 0, t1 = Math.PI / 2, n = 10 } = {}) {
  const pts = [], faces = [];
  for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; pts.push(P(t, RC + off, y0), P(t, RC + off, y1)); }
  for (let i = 0; i < n; i++) { const a = 2 * i, b = 2 * i + 2; faces.push([b, a, a + 1, b + 1]); } // t loopt naar links: bovenzijde rechts→links is met de klok mee, dus b,a,a+1,b+1 = tegen de klok in van buiten
  k.mat(mat).add(pts, faces, col);
}
/** Ring (luifel/band/rand): buitenvlak op RC+off1, bovenvlak en onderzijde tussen RC+off0 en RC+off1. */
function arcBand(mat, y0, y1, off0, off1, col, { n = 10 } = {}) {
  arcStrip(mat, y0, y1, off1, col, { n });
  const top = [], bot = [], ft = [], fb = [];
  for (let i = 0; i <= n; i++) { const t = ((Math.PI / 2) * i) / n; top.push(P(t, RC + off0, y1), P(t, RC + off1, y1)); bot.push(P(t, RC + off0, y0), P(t, RC + off1, y0)); }
  for (let i = 0; i < n; i++) { const a = 2 * i, b = 2 * i + 2; ft.push([a, a + 1, b + 1, b]); fb.push([b, b + 1, a + 1, a]); }
  k.mat(mat).add(top, ft, col); k.mat(mat).add(bot, fb, col);
}
/** Kromme ruit: donker glas met witte stijlen en boven-/onderregel. */
function arcRaam(y0, y1, off = 0.03, { stijlen = [0.12, 0.5, 0.8, 1.08, 1.45], col = KLEUR.wit, glass = KLEUR.glass, t0 = 0.1, t1 = Math.PI / 2 - 0.1 } = {}) {
  arcStrip('glas', y0 + 0.07, y1 - 0.07, off, glass, { t0, t1, n: 8 });
  arcStrip('schrijnwerk', y0, y0 + 0.07, off + 0.03, col, { t0, t1, n: 8 });
  arcStrip('schrijnwerk', y1 - 0.07, y1, off + 0.03, col, { t0, t1, n: 8 });
  for (const t of stijlen) arcStrip('schrijnwerk', y0, y1, off + 0.03, col, { t0: t - 0.03, t1: t + 0.03, n: 1 });
}

// ═══════════ West: Oude Boteringestraat 47 (winkelpui van de makelaar, W-gevel van de toren) ═══════════
{
  k.node('bs12-west');
  const x1 = 0.75;                              // einde van de glazen pui
  const holes = [
    rect(XS + 0.02, 0.7, x1, 2.55),             // pui
    rect(0.8, 0.0, 1.35, 2.5),                  // deur
    ...FLOORS.map(([a, b]) => rect(0.75, a, 1.67, b)), // kozijnen naast de toren
  ];
  k.mat('baksteen').slab(rect(XS, 0, RW, EAVE), 0, WALL, KLEUR.brick, { holes });
  // ronde toren (baksteen met kromme ruiten): boven de luifel
  arcStrip('baksteen', 2.8, EAVE, 0, KLEUR.brick);
  // zwarte tegelplint en pier
  k.mat('natuursteen').block(XS, 0, WALL - 0.02, x1, 0.7, WALL + 0.03, KLEUR.plint);
  k.block(1.45, 0, WALL - 0.02, RW, 2.55, WALL + 0.03, KLEUR.plint);
  arcStrip('natuursteen', 0, 0.7, 0.03, KLEUR.plint);
  // pui: glas met dunne stijlen (rond de hoek en vlak)
  k.pane((XS + 0.02 + x1) / 2, 0.7, 2.55, x1 - XS - 0.02, { z: WALL - 0.08, colour: KLEUR.staal, glass: KLEUR.glass, cols: 2, rows: 1, frame: 0.05, depth: 0.07 });
  arcRaam(0.7, 2.55, -0.04, { col: KLEUR.staal, stijlen: [0.12, 0.7, 1.35, 1.45] });
  // deur (donker hout) in een nis
  k.pane(1.075, 0.0, 2.5, 0.55, { z: WALL - 0.1, colour: KLEUR.deur, glass: '2a1810', panel: 1.0, frame: 0.05, depth: 0.06 });
  // luifel (witte betonplaat, rond de hoek)
  k.mat('natuursteen').block(XS, 2.55, WALL, RW, 2.8, WALL + 0.45, KLEUR.canopy);
  arcBand('natuursteen', 2.55, 2.8, 0, 0.45, KLEUR.canopy);
  // kozijnen op de verdiepingen: platte ramen naast de toren en kromme ramen in de toren
  for (const [a, b] of FLOORS) {
    k.pane(1.21, a, b, 0.92, { z: WALL - 0.06, colour: KLEUR.wit, glass: KLEUR.glass, cols: 1, rows: 2, transom: b - 0.5, frame: 0.07, bar: 0.03 });
    arcRaam(a, b);
  }
  // natuursteenbanden onder en boven elk kozijn (vlak en rond de toren)
  for (const [a, b] of FLOORS) for (const [y0, y1] of [[a - 0.14, a - 0.02], [b + 0.02, b + 0.16]]) {
    k.mat('natuursteen').block(XS, y0, WALL - 0.02, RW, y1, WALL + 0.05, KLEUR.band);
    arcBand('natuursteen', y0, y1, 0, 0.05, KLEUR.band, { n: 8 });
  }
  // dakrand
  k.mat('natuursteen').block(XS, EAVE - 0.12, WALL - 0.02, RW, EAVE + 0.04, WALL + 0.07, KLEUR.kop);
  arcBand('natuursteen', EAVE - 0.12, EAVE + 0.04, 0, 0.07, KLEUR.kop);
  // regenpijp bij de buurman
  k.mat('ijzer').block(RW - 0.18, 0, WALL, RW - 0.11, EAVE - 0.1, WALL + 0.07, '9b9a96');
}

// ═══════════ Noord: Butjesstraat 12 en 12a (gevel langs de steeg) ═══════════
{
  k.node('bs12-noord');
  const W = gN.breedte, L = -W / 2, R = W / 2, XE = R + UIT - RC; // noord-plaat eindigt waar de ronding begint
  const X = (d) => R + UIT - d;                                   // d = afstand tot de gevelhoek langs de noordgevel
  const RAAM = [3.0, 5.4, 7.8, 10.2, 12.6, 15.0, 17.4];
  const BAR = [5.8, 8.4, 11.0, 13.6];
  const holes = [
    rect(X(3.0), 0.7, X(RC + 0.1), 2.55),                       // pui rond de hoek
    rect(X(4.1) - 0.22, 2.0, X(4.1) + 0.22, 2.5),               // luchtrooster
    ...BAR.map((d) => rect(X(d) - 0.4, 0.9, X(d) + 0.4, 2.4)),  // getraliede ramen
    ...RAAM.flatMap((d) => FLOORS.map(([a, b]) => rect(X(d) - 0.4, a, X(d) + 0.4, b))),
  ];
  k.mat('baksteen').slab(rect(L, 0, XE, EAVE), 0, WALL, KLEUR.brick, { holes });
  // plint
  k.mat('natuursteen').block(X(3.0), 0, WALL - 0.02, XE, 0.7, WALL + 0.03, KLEUR.plint);
  k.block(X(3.45), 0, WALL - 0.02, X(3.0), 2.55, WALL + 0.03, KLEUR.plint); // tegelpier
  k.pane((X(3.0) + X(RC + 0.1)) / 2, 0.7, 2.55, X(RC + 0.1) - X(3.0), { z: WALL - 0.08, colour: KLEUR.staal, glass: KLEUR.glass, cols: 1, rows: 1, frame: 0.05, depth: 0.07 });
  for (const d of BAR) k.pane(X(d), 0.9, 2.4, 0.8, { z: WALL - 0.06, colour: KLEUR.staal, glass: '14181b', cols: 5, rows: 1, frame: 0.04, bar: 0.03 });
  k.pane(X(4.1), 2.0, 2.5, 0.44, { z: WALL - 0.05, colour: KLEUR.staal, glass: '14181b', cols: 3, rows: 1, frame: 0.03, bar: 0.02 });
  // luifel langs de pui
  k.mat('natuursteen').block(X(3.0), 2.55, WALL, XE, 2.8, WALL + 0.45, KLEUR.canopy);
  // ramen en banden
  for (const d of RAAM) for (const [a, b] of FLOORS) k.pane(X(d), a, b, 0.8, { z: WALL - 0.06, colour: KLEUR.wit, glass: KLEUR.glass, cols: 1, rows: 2, transom: b - 0.5, frame: 0.06, bar: 0.03 });
  for (const [a, b] of FLOORS) for (const [y0, y1] of [[a - 0.14, a - 0.02], [b + 0.02, b + 0.16]]) k.mat('natuursteen').block(L, y0, WALL - 0.02, XE, y1, WALL + 0.05, KLEUR.band);
  k.mat('natuursteen').block(L, EAVE - 0.12, WALL - 0.02, XE, EAVE + 0.04, WALL + 0.07, KLEUR.kop);
  // plat dak (vlak achter de dakrand) en schoorsteen met steenkruis
  roofBack(k, L + 0.05, XE, EAVE - 0.05, EAVE + 0.1, 4.0, KLEUR.dak, { uit: 0.0 });
  k.mat('baksteen').block(X(3.3) - 0.4, EAVE, -1.7, X(3.3) + 0.4, 11.5, -0.9, KLEUR.brick);
  k.mat('natuursteen').block(X(3.3) - 0.5, 11.5, -1.8, X(3.3) + 0.5, 11.7, -0.8, KLEUR.kop);
  k.block(X(3.3) - 0.09, 11.7, -1.4, X(3.3) + 0.09, 12.5, -1.2, KLEUR.kop);
  k.block(X(3.3) - 0.3, 12.1, -1.4, X(3.3) + 0.3, 12.3, -1.2, KLEUR.kop);
}

// ═══════════ Hoekknoop: de afgeronde toren ligt 0,5 m binnen de BAG-hoek; deze knoop (een stukje dakrand op de diagonaal) laat
//   `fitShells`/pushShell de schilhoek achter de ronding drukken. ═══
{
  const tm = Math.PI / 4, xl = XCX - RC * Math.sin(tm), zl = ZC + RC * Math.cos(tm);
  const mid = [gW.anker[0] + gW.rechts[0] * xl + gW.normaal[0] * zl, gW.anker[1] + gW.rechts[1] * xl + gW.normaal[1] * zl];
  const nb = [gW.normaal[0] + gN.normaal[0], gW.normaal[1] + gN.normaal[1]], nl = Math.hypot(nb[0], nb[1]);
  const n = [nb[0] / nl, nb[1] / nl];
  const o = [mid[0] - n[0] * WALL, mid[1] - n[1] * WALL];
  const dx = -n[1], dz = n[0]; // b − a = (−nz, nx)
  gH = edgePlacement([o[0] - dx * 0.6, o[1] - dz * 0.6], [o[0] + dx * 0.6, o[1] + dz * 0.6]);
  gH.uit = 0;
  k.node('bs12-hoek');
  k.mat('natuursteen').block(-0.35, EAVE - 0.12, WALL - 0.02, 0.35, EAVE + 0.04, WALL + 0.07, KLEUR.kop);
}

const delen = [
  { knoop: 'bs12-west', bag: ID, gevel: gW },
  { knoop: 'bs12-noord', bag: ID, gevel: gN },
  { knoop: 'bs12-hoek', bag: ID, gevel: gH },
];
save('butjesstraat-2', k, delen, { bron: 'docs/panden/butjesstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
console.log(JSON.stringify(k.stats?.()));
