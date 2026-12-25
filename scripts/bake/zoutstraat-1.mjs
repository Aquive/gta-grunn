// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Zoutstraat, plak 1 (docs/panden/zoutstraat-1.md). Van de zes spec-panden heeft alleen BAG 0014100010916574
// (Zoutstraat 1 / Noorderhaven 41, hoek) een bruikbare foto, en dan alleen van de Noorderhavengevel:
//  · nh41w-voor = BAG 0014100010916574, westelijke helft van Noorderhaven 41 (twee boogvensters, Mapillary 2020 schuin);
//  · nh41-voor  = BAG 0014100010916575, Noorderhaven 41/41a/41b met trapgevel-achtige topgevel (Commons Peter Millenaar 2016, frontaal).
// Bakken: node scripts/bake/zoutstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Gat met rondboogkop: rechthoek tot de aanzet y1, daarboven de boog (rechts → links, zodat de contour niet kruist). */
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { n: 8, rise }).reverse()];

// ── Kleuren (hex = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25) ) ──
// Foto's: donkerpaarsbruine baksteen (~#58382f), wit stuc/kunststeen (~#e6e2d8), rode deuren, donkerrode nok/dakpan.
const C = { brick: '4a2d26', brickPat: '684230', white: 'bdb9aa', frame: 'cfcab8', glass: '2a3438', door: '5e1b1f', slate: '2b2f36', tile: '945e38', shell: 'c3bfb0' };

// BAG-gevels: links = west gezien vanaf de Noorderhaven (straat staat in het zuiden).
const wGev = gevel('0014100010916574', [-560.7, -90.1], [-556.1, -92.6]);
const oGev = gevel('0014100010916575', [-556.1, -92.6], [-551.9, -94.7]);

/** Breed boogvenster zuinig: onder de aanzet twee smalle ruiten (de shader tekent bij ruiten > 1,25 m een etalage), erboven een waaiervormig bovenlicht. */
function archWin(x, y0, y1, w, rise, o = {}) {
  const { z = WALL - 0.1, colour = C.frame, glass = C.glass, cols = 2, rows = 6, frame = 0.055 } = o;
  k.mat('schrijnwerk');
  for (const s of [-1, 1]) k.pane(x + s * w / 4, y0, y1, w / 2 + 0.01, { z, colour, glass, cols: Math.max(1, cols / 2), rows, frame, bar: 0.03 });
  const gx0 = x - w / 2 + frame, gx1 = x + w / 2 - frame;
  k.mat('glas').slab([[gx0, y1], [gx1, y1], ...k.roundTop(x, y1, gx1 - gx0, { n: 8, rise }).reverse()], z - 0.005, z, glass, { sides: false });
  k.mat('schrijnwerk').arch(x, y1, w, rise, frame, z - 0.02, z + 0.07, colour, { n: 8 });
  for (let i = -1; i <= 1; i++) k.rod([x, y1, z + 0.03], [x + i * (w / 2 - frame) * 0.8, y1 + rise * (1 - Math.abs(i) * 0.25), z + 0.03], 0.03, colour, { n: 4, caps: false });
}

/** Wit boogvenster met strekbaan en sluitsteen (consoles) boven een aanzet y1. */
function archFrame(x, y1, w, rise, band = 0.13) {
  k.mat('pleister');
  k.arch(x, y1 + 0.0, w + 2 * band, rise + band * 0.4, band, 0, WALL + 0.045, C.white, { n: 8 });
  k.block(x - 0.11, y1 + rise + band * 0.4 - 0.02, 0, x + 0.11, y1 + rise + band + 0.3, WALL + 0.085, C.white); // sluitsteen (console)
}

// ═══ BAG 0014100010916575: Noorderhaven 41 / 41a / 41b (frontaal, Commons 2016) ═══
{
  k.node('nh41-voor');
  const W = oGev.breedte, L = -W / 2, R = W / 2;
  // maten uit de foto (179 px/m op de BAG-breedte 4,7 m): x = (px − 800)/179, y = (1610 − py)/179
  const EAVE = 7.45, APEX = 11.55;
  const door1 = -1.85, win = -0.22, door2 = 1.65;           // ingang 41, boogvenster, ingang 41b
  const up = [-1.65, -0.21, 1.31];                           // drie vensters op de verdieping
  const gw = -0.2;                                           // venster in de topgevel
  const holes = [
    archHole(door1, 0.1, 2.85, 0.95, 0.42),
    archHole(win, 0.78, 2.9, 1.12, 0.38),
    archHole(door2, 0.1, 2.85, 0.95, 0.42),
    ...up.map((c, i) => rect(c - (i === 2 ? 0.52 : 0.48), 4.4, c + (i === 2 ? 0.52 : 0.48), 6.6)),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  // polychrome plint (ruitvormige tegels, ochre/bruin) onder het venster en op de pijlers
  k.mat('baksteen');
  k.block(L, 0.3, 0, R, 0.62, WALL + 0.02, C.brickPat);
  // witte speklagen op de pijlers (alleen tussen de openingen)
  k.mat('pleister');
  for (const [a, b] of [[door1 + 0.475, win - 0.56], [win + 0.56, door2 - 0.475], [door2 + 0.475, R]])
    for (const y of [0.9, 1.7, 2.55]) k.block(a, y, 0, b, y + 0.17, WALL + 0.045, C.white);
  // witte omlijsting van de bogen
  archFrame(door1, 2.85, 0.95, 0.42, 0.1);
  archFrame(win, 2.9, 1.12, 0.38, 0.1);
  archFrame(door2, 2.85, 0.95, 0.42, 0.1);
  k.mat('pleister');
  k.block(win - 0.7, 0.72, 0, win + 0.7, 0.8, WALL + 0.07, C.white); // dorpel van het boogvenster
  k.block(door2 - 0.62, 0, 0, door2 - 0.5, 2.85, WALL + 0.05, C.white); // pilasters om ingang 41b
  k.block(door2 + 0.5, 0, 0, door2 + 0.62, 2.85, WALL + 0.05, C.white);
  // ingangen en boogvenster
  k.mat('schrijnwerk');
  for (const [x, wd] of [[door1, 0.95], [door2, 0.95]])
    k.pane(x, 0.1, 2.85, wd, { z: WALL - 0.1, colour: C.door, glass: '8f9a9a', panel: 1.15, cols: 2, rows: 3, frame: 0.07, arched: 0.42 });
  archWin(win, 0.78, 2.9, 1.12, 0.38, { cols: 2, rows: 6 });
  // verdieping: kunststeen kordon en dorpelband, bovenlichten, hoofdlijsten met tegelveld
  k.mat('pleister');
  k.ledge(L - 0.03, R + 0.03, 3.8, prof([[0.05, 0.08], [0.1, 0.1]]), C.white);          // waterlijst boven de begane grond
  k.block(L - 0.04, 4.3, 0, R + 0.04, 4.42, WALL + 0.07, C.white);                         // doorlopende dorpelband
  for (let i = 0; i < 3; i++) {
    const c = up[i], hw = i === 2 ? 0.52 : 0.48;
    k.block(c - hw - 0.1, 6.6, 0, c + hw + 0.1, 6.8, WALL + 0.07, C.white);             // hoofdlijst
    k.block(c - hw - 0.06, 6.8, 0, c - hw + 0.06, 7.05, WALL + 0.07, C.white);           // consoles
    k.block(c + hw - 0.06, 6.8, 0, c + hw + 0.06, 7.05, WALL + 0.07, C.white);
    k.mat('baksteen').block(c - hw, 6.84, 0, c + hw, 7.1, WALL + 0.02, C.tile);           // gekleurd tegelveld in de ontlastingsboog
    k.mat('pleister');
    k.mat('schrijnwerk').pane(c, 4.42, 6.4, hw * 2, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: 5.75, frame: 0.05 });
    k.mat('pleister');
  }
  // goot- en kroonlijst
  k.ledge(L - 0.12, R + 0.12, EAVE - 0.35, prof([[0.1, 0.1], [0.22, 0.12], [0.34, 0.14]]), C.white);
  // topgevel (stucrand met kruin, venster met schelpkap)
  const cx = 0.03;
  const gHoles = [rect(gw - 0.43, 7.85, gw + 0.43, 8.85)];
  k.mat('baksteen').slab([[L + 0.02, EAVE], [R - 0.02, EAVE], [cx, APEX]], 0, WALL, C.brick, { holes: gHoles });
  k.mat('pleister');
  k.rod([L, EAVE, WALL + 0.06], [cx, APEX, WALL + 0.06], 0.13, C.white, { n: 4, caps: false });
  k.rod([R, EAVE, WALL + 0.06], [cx, APEX, WALL + 0.06], 0.13, C.white, { n: 4, caps: false });
  k.block(cx - 0.12, APEX - 0.1, 0, cx + 0.12, APEX + 0.2, WALL + 0.08, C.white);     // kruin
  // witte band in de topgevel (links en rechts van het venster)
  const half = (y) => ((APEX - y) / (APEX - EAVE)) * (R - L) / 2 - 0.12;
  k.block(cx - half(9.45), 9.45, 0, cx + half(9.45), 9.56, WALL + 0.05, C.white);
  k.block(gw - 0.53, 7.7, 0, gw + 0.53, 7.86, WALL + 0.07, C.white);                    // dorpel
  k.block(gw - 0.53, 7.86, 0, gw - 0.43, 8.95, WALL + 0.07, C.white);
  k.block(gw + 0.43, 7.86, 0, gw + 0.53, 8.95, WALL + 0.07, C.white);
  k.block(gw - 0.6, 8.85, 0, gw + 0.6, 9.0, WALL + 0.09, C.white);
  k.slab([[gw - 0.5, 9.0], [gw + 0.5, 9.0], ...k.roundTop(gw, 9.0, 1.0, { n: 7, rise: 0.36 }).reverse()], 0, WALL + 0.07, C.shell); // schelp
  k.mat('schrijnwerk').pane(gw, 7.86, 8.85, 0.86, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.05 });
  // dak: twee vlakken vanaf de topgevelranden naar achteren (nok loodrecht op de gevel)
  const D = 10.2, f = WALL + 0.12, Lr = L - 0.12, Rr = R + 0.12, ye = EAVE - 0.1;
  const pl = [[Lr, ye, f], [Lr, ye, -D], [cx, APEX - 0.05, -D], [cx, APEX - 0.05, f]];
  k.mat('dak').add(pl, [[0, 3, 2, 1], [0, 1, 2, 3]], C.slate);
  const pr = [[Rr, ye, f], [Rr, ye, -D], [cx, APEX - 0.05, -D], [cx, APEX - 0.05, f]];
  k.mat('dak').add(pr, [[0, 1, 2, 3], [0, 3, 2, 1]], C.slate);
}

// ═══ BAG 0014100010916574: Zoutstraat 1 / Noorderhaven 41, westelijke gevel (Mapillary 2020, schuin; grotendeels geschat) ═══
{
  k.node('nh41w-voor');
  const W = wGev.breedte, L = -W / 2, R = W / 2;
  const EAVE = 7.55, RIDGE = 10.75;
  const cA = -1.15, cB = 1.15, ww = 1.45;                    // boogvensters op de begane grond
  const upX = [-1.2, 1.2], upW = 1.05;                        // verdiepingsvensters
  const holes = [
    archHole(cA, 0.85, 3.0, ww, 0.45), archHole(cB, 0.85, 3.0, ww, 0.45),
    ...upX.map((c) => rect(c - upW / 2, 4.5, c + upW / 2, 6.5)),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  k.block(L, 0.3, 0, R, 0.78, WALL + 0.02, C.brickPat);      // zigzag-plint (ochre/bruin), vereenvoudigd tot band
  k.mat('pleister');
  for (const [a, b] of [[L, cA - ww / 2], [cA + ww / 2, cB - ww / 2], [cB + ww / 2, R]])
    for (const y of [0.95, 1.8, 2.6]) k.block(a, y, 0, b, y + 0.17, WALL + 0.045, C.white);
  archFrame(cA, 3.0, ww, 0.45, 0.11);
  archFrame(cB, 3.0, ww, 0.45, 0.11);
  k.mat('pleister');
  for (const c of [cA, cB]) k.block(c - ww / 2 - 0.08, 0.8, 0, c + ww / 2 + 0.08, 0.9, WALL + 0.07, C.white);
  k.mat('schrijnwerk');
  for (const c of [cA, cB]) archWin(c, 0.85, 3.0, ww, 0.45, { glass: '3b4340', cols: 4, rows: 6 });
  // kordon: zware gelede kroonlijst-band onder de verdieping, daarboven de vensters met hoofdlijsten
  k.mat('pleister');
  k.ledge(L - 0.1, R + 0.1, 4.05, prof([[0.08, 0.08], [0.2, 0.1], [0.3, 0.12], [0.18, 0.1]]), C.white);
  for (const c of upX) {
    k.block(c - upW / 2 - 0.1, 6.5, 0, c + upW / 2 + 0.1, 6.72, WALL + 0.07, C.white);
    k.block(c - upW / 2 - 0.06, 6.72, 0, c - upW / 2 + 0.06, 7.0, WALL + 0.07, C.white);
    k.block(c + upW / 2 - 0.06, 6.72, 0, c + upW / 2 + 0.06, 7.0, WALL + 0.07, C.white);
    k.mat('schrijnwerk').pane(c, 4.5, 6.5, upW, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: 2, transom: 5.8, frame: 0.05 });
    k.mat('pleister');
  }
  k.mat('baksteen').block(L, 6.85, 0, R, 7.2, WALL + 0.02, C.tile); // polychroom tegelfries onder de goot (ruiten)
  k.mat('pleister');
  k.ledge(L - 0.14, R + 0.14, EAVE - 0.32, prof([[0.1, 0.1], [0.24, 0.12], [0.38, 0.14]]), C.white);
  // schilddak (nok evenwijdig aan de gevel) en schoorsteen aan de oostkant (Commons 2016, linksboven)
  const f = WALL + 0.5, ye = EAVE - 0.05, Lr = L - 0.14, Rr = R + 0.14;
  k.mat('dak').add([[Lr, ye, f], [Rr, ye, f], [Rr, RIDGE, -3.2], [Lr, RIDGE, -3.2], [Lr, ye, -6.4], [Rr, ye, -6.4]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], C.slate);
  k.mat('baksteen').block(R - 1.2, EAVE, -3.1, R - 0.7, EAVE + 1.7, -2.6, C.brick);
  k.mat('pleister').block(R - 1.26, EAVE + 1.7, -3.16, R - 0.64, EAVE + 1.85, -2.54, C.white);
}

const delen = [
  { knoop: 'nh41w-voor', bag: '0014100010916574', gevel: wGev },
  { knoop: 'nh41-voor', bag: '0014100010916575', gevel: oGev, schil: { hoogte: 7.2, helling: 0 } },
];
save('zoutstraat-1', k, delen, { bron: 'docs/panden/zoutstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
