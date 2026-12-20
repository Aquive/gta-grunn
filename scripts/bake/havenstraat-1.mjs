// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Havenstraat, plak 1 (docs/panden/havenstraat-1.md):
//  · Havenstraat 3 (BAG 0014100010921081, 1915): zwart geglazuurde baksteen, wit stuc, segmentbogen, gebogen kroonlijst (Commons Wutsje 2010);
//  · Noorderhaven 35 / Havenstraat 2 (BAG 0014100010916579, 1665): grijs geschilderd hoekhuis, oostgevel met dakkapel en noordgevel met topgevel
//    (Mapillary 2020-03-19/06-08, RCE 1980);
//  · Noorderhaven 31 / Havenstraat 1-1 (BAG 0014100010907091, 1936): donkerbruine baksteen, kadegevel en westgevel met vijf boogvensters (Mapillary 2020, RCE 1980).
// Niet gebakken: Havenstraat 1/1a (0014100010914035) en Havenstraat 4 (0014100010959117): geen herkenbare foto (zie het pandendoc).
// Bakken: node scripts/bake/havenstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

/** Dakvlakken (zadel): voorvlak vanaf de goot (y0, uit) naar de nok (y1) op diepte `ridge`, achtervlak tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, uit = 0.3) {
  const f = WALL + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
/** Venster met witte dagkant: kozijn en dorpel. */
function win(cx, y0, y1, w, { cols = 2, rows = 2, white = 'e9e6dc', sash = white, glass = '263034', arched = 0, top = null, transom = null } = {}) {
  k.pane(cx, y0, y1, w, { z: WALL - 0.1, colour: sash, glass, cols, rows, frame: 0.06, arched, top, transom });
}

// ── Havenstraat 3 ──
// Foto (Commons 20100904, perspectiefgecorrigeerd): 148,3 px/m op de gevelbreedte (890 px = 6,0 m), maaiveld y = 1915 px.
const C3 = { brick: '181a20', white: 'e9e6dc', black: '15161a', door: '14161a', glass: '2a3438', garage: 'dcdcd6', sash: '1f2c2b' };
const g3 = gevel('0014100010921081', [-532.6, -130.6], [-529.7, -125.3]);
{
  k.node('h3-voor');
  const W = g3.breedte, L = -W / 2, R = W / 2, s = (v) => L + v * (W / 6.0);
  const WX = [1.05, 2.76, 4.62], WW = [1.1, 1.15, 1.2]; // vensterassen en -breedtes (foto)
  const SILL1 = 4.65, TOP1 = 6.65, SILL2 = 7.75, TOP2 = 9.0, ARC = 0.3;
  const topY = (x) => 9.5 + 1.0 * (1 - ((x - 3.0) / 3.0) ** 2); // bovenrand van de wand: segmentboog 9,5 → 10,5 m
  const arcTop = [];
  for (let i = 0; i <= 12; i++) { const x = (6.0 * i) / 12; arcTop.push([s(x), topY(x)]); }
  const hole = (cx, w, y0, y1) => { const a = k.roundTop(cx, y1, w, { rise: ARC, n: 8 }).reverse(); return [[cx - w / 2, y0], [cx + w / 2, y0], ...a]; };
  const holes = [
    rect(s(0.57), 0.0, s(1.35), 3.3), rect(s(2.53), 0.0, s(5.33), 3.38),
    ...WX.map((x, i) => hole(s(x), WW[i], SILL1, TOP1)),
    ...WX.map((x, i) => hole(s(x), WW[i], SILL2, TOP2)),
  ];
  k.mat('baksteen').slab([[L, 0], [R, 0], ...arcTop.reverse()], 0, WALL, C3.brick, { holes });
  // zwarte balk boven de begane grond (gezien: zwart geschilderd hout/steen, y 3,3–4,45)
  k.mat('schrijnwerk').block(L - 0.01, 3.3, WALL - 0.01, R + 0.01, 4.4, WALL + 0.05, C3.black);
  // witte waterlijst (4,4–4,55) en tussenlijst op 6,0–6,15 over de volle breedte; dorpels onder de bovenvensters (7,6–7,75)
  k.mat('pleister');
  k.block(L - 0.02, 4.4, WALL - 0.01, R + 0.02, 4.56, WALL + 0.07, C3.white);
  k.block(L - 0.02, 6.0, WALL - 0.01, R + 0.02, 6.14, WALL + 0.05, C3.white);
  k.block(L - 0.02, 7.6, WALL - 0.01, R + 0.02, 7.76, WALL + 0.07, C3.white);
  // ramen: wit kozijn, donkergroene roeden; benedenvensters met tussenregel op 6,0
  for (const [i, x] of WX.entries()) {
    win(s(x), SILL1, TOP1, WW[i], { cols: 2, rows: 2, glass: C3.glass, sash: C3.sash, arched: ARC, transom: 6.07, top: { cols: 2, rows: 1 } });
    win(s(x), SILL2, TOP2, WW[i], { cols: 2, rows: 2, glass: '8f9496', sash: C3.sash, arched: ARC });
  }
  // witte dagkanten (stijlen) langs alle zes de vensters, zoals op de foto
  k.mat('pleister');
  for (const [i, x] of WX.entries()) for (const [y0, y1] of [[SILL1, TOP1 + 0.1], [SILL2, TOP2 + 0.1]]) for (const sd of [-1, 1]) {
    k.block(s(x) + sd * (WW[i] / 2 + 0.03) - 0.06, y0, WALL - 0.01, s(x) + sd * (WW[i] / 2 + 0.03) + 0.06, y1, WALL + 0.05, C3.white);
  }
  // ontlastingsbogen met drie witte sluitstenen boven elk venster (foto: wiggen, midden hoger)
  for (const [lev, top] of [[0, TOP1], [1, TOP2]]) for (const [i, x] of WX.entries()) {
    const cx = s(x), w = WW[i] / 2;
    k.mat('pleister');
    k.box(cx, top + ARC + 0.2, WALL + 0.03, 0.22, 0.38, 0.1, C3.white);
    for (const sd of [-1, 1]) k.box(cx + sd * (w - 0.04), top + 0.12, WALL + 0.03, 0.2, 0.34, 0.1, C3.white, { roll: sd * -0.5 });
    void lev;
  }
  // voordeur met bovenlicht, wit kozijn (nr. 3)
  k.pane(s(0.96), 0.0, 3.3, 0.78, { z: WALL - 0.1, colour: C3.white, glass: C3.glass, cols: 1, rows: 1, frame: 0.07, transom: 2.55, top: { cols: 1, rows: 1 }, panel: 2.5, panelColour: C3.door });
  // garagedeur: wit, horizontale ribbels
  k.pane(s(3.93), 0.0, 3.38, 2.8, { z: WALL - 0.12, colour: C3.garage, glass: C3.garage, cols: 1, rows: 1, frame: 0.05, panel: 3.3, panelColour: C3.garage });
  for (let y = 0.35; y < 3.3; y += 0.34) k.block(s(2.6), y, WALL - 0.06, s(5.26), y + 0.018, WALL - 0.02, 'a9a9a4');
  // gebogen kroonlijst: acht stukken langs de boog, wit
  k.mat('pleister');
  const seg = 12;
  for (let i = 0; i < seg; i++) {
    const xa = (6.0 * i) / seg, xb = (6.0 * (i + 1)) / seg;
    k.ledgeAlong(s(xa) - (i ? 0.01 : 0.14), topY(xa) - 0.12, s(xb) + (i < seg - 1 ? 0.01 : 0.14), topY(xb) - 0.12, prof([[0.08, 0.08], [0.18, 0.1], [0.26, 0.08], [0.22, 0.16]]), C3.white);
  }
}

// ── Noorderhaven 35 (oostgevel naar de Havenstraat, noordgevel/topgevel naar de kade) ──
const C35 = { grey: '5c5e60', quoin: '74767a', white: 'e9e6dc', roof: '2b2d32', brick: '6a2a1f', dark: '1a1a1d', door: '1d2a28', glass: '2a3438' };
const g35o = gevel('0014100010916579', [-537, -113.3], [-532.3, -104.9]);
{
  k.node('n35-oost');
  const W = g35o.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 3.45, WIN = [[1.7, 2.8], [4.0, 5.1], [6.3, 7.4]]; // vensters (foto Mapillary 567145580917131: drie traveeën naast de hoekblokken)
  const holes = WIN.map(([a, b]) => rect(s(a), 0.85, s(b), 2.75));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C35.grey, { holes });
  // hoekblokken (gezien: ruwe, lichte blokken op de hoek bij de topgevel)
  k.mat('natuursteen');
  for (let y = 0.2, i = 0; y < EAVE - 0.35; y += 0.42, i++) k.block(L - 0.02, y, WALL - 0.01, L + (i % 2 ? 0.55 : 0.8), y + 0.36, WALL + 0.05, C35.quoin);
  for (const [a, b] of WIN) {
    k.mat('pleister'); k.block(s(a) - 0.1, 0.72, WALL - 0.01, s(b) + 0.1, 0.86, WALL + 0.08, C35.white);
    win((s(a) + s(b)) / 2, 0.85, 2.75, b - a, { cols: 2, rows: 3, white: C35.white, sash: C35.white, glass: C35.glass });
    k.mat('pleister').block(s(a) - 0.1, 2.75, WALL - 0.01, s(b) + 0.1, 2.9, WALL + 0.05, C35.white);
  }
  // kroonlijst (wit, geprofileerd)
  k.mat('pleister').ledge(L - 0.04, R + 0.04, EAVE - 0.3, prof([[0.1, 0.07], [0.22, 0.08], [0.34, 0.1], [0.3, 0.08]]), C35.white);
  // dakkapel boven het middenvenster: rode baksteen, wit fronton (foto: dakkapel met zware lijst en driehoekig fronton)
  const dm = s(4.55), dw = 3.0, d0 = dm - dw / 2, d1 = dm + dw / 2, DZ = 0.0;
  k.mat('baksteen').slab(rect(d0, EAVE, d1, 5.15), DZ, DZ + 0.2, C35.brick, { holes: [rect(dm - 0.55, 3.75, dm + 0.55, 4.95)] });
  k.pane(dm, 3.75, 4.95, 1.1, { z: DZ + 0.05, colour: C35.white, glass: '3a3a38', cols: 2, rows: 2, frame: 0.07 });
  k.mat('pleister').slab([[d0 - 0.15, 5.15], [d1 + 0.15, 5.15], [dm, 6.0]], DZ - 0.02, DZ + 0.3, C35.white);
  k.slab([[d0 + 0.2, 5.3], [d1 - 0.2, 5.3], [dm, 5.85]], DZ + 0.3, DZ + 0.32, 'd8d4c8');
  // dak: donkere pannen, nok 5,8 m (BAG), 2,8 m achter de gevel
  saddle(L - 0.05, R + 0.05, EAVE + 0.05, 5.8, 2.8, 4.5, C35.roof, 0.3);
}
const g35n = gevel('0014100010916579', [-538.5, -101.7], [-532.3, -104.9]);
{
  k.node('n35-kade');
  const W = g35n.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 3.45, TOP = 6.1;
  // topgevel: rechte wand tot de goot, daarboven een driehoek met de nok (6,1 m) als spits
  const win1 = [2.1, 3.4], win2 = [4.3, 5.6], door = [0.55, 1.5], slit = [3.2, 3.9];
  const holes = [rect(s(door[0]), 0.0, s(door[1]), 2.55), rect(s(win1[0]), 0.9, s(win1[1]), 2.9), rect(s(win2[0]), 0.9, s(win2[1]), 2.9)];
  k.mat('baksteen').slab([[L, 0], [R, 0], [R, EAVE], [(L + R) / 2 + 0.25, TOP - 0.3], [(L + R) / 2 - 0.25, TOP - 0.3], [L, EAVE]], 0, WALL, C35.grey, { holes: [...holes, rect(s(slit[0]) + 0.05, 4.2, s(slit[0]) + 0.3, 5.2)] });
  k.mat('natuursteen');
  for (let y = 0.2, i = 0; y < EAVE - 0.35; y += 0.42, i++) {
    k.block(L - 0.02, y, WALL - 0.01, L + (i % 2 ? 0.4 : 0.6), y + 0.36, WALL + 0.05, C35.quoin);
    k.block(R + 0.02, y, WALL - 0.01, R - (i % 2 ? 0.6 : 0.4), y + 0.36, WALL + 0.05, C35.quoin);
  }
  win((s(win1[0]) + s(win1[1])) / 2, 0.9, 2.9, win1[1] - win1[0], { cols: 2, rows: 3, glass: C35.glass });
  win((s(win2[0]) + s(win2[1])) / 2, 0.9, 2.9, win2[1] - win2[0], { cols: 2, rows: 3, glass: C35.glass });
  k.pane(s((door[0] + door[1]) / 2), 0.0, 2.55, door[1] - door[0], { z: WALL - 0.1, colour: C35.white, glass: C35.glass, cols: 1, rows: 1, frame: 0.1, transom: 2.0, top: { cols: 1, rows: 1 }, panel: 1.95, panelColour: C35.door });
  k.mat('pleister');
  for (const [a, b] of [win1, win2]) { k.block(s(a) - 0.1, 0.78, WALL - 0.01, s(b) + 0.1, 0.9, WALL + 0.08, C35.white); k.block(s(a) - 0.1, 2.9, WALL - 0.01, s(b) + 0.1, 3.04, WALL + 0.05, C35.white); }
  k.block(s(door[0]) - 0.1, 2.55, WALL - 0.01, s(door[1]) + 0.1, 2.7, WALL + 0.06, C35.white);
  // lijst op de goot en langs de schuine zijden; stenen pinakels op de hoeken en een spits met windvaan
  k.ledge(L - 0.06, R + 0.06, EAVE - 0.22, prof([[0.1, 0.06], [0.2, 0.08], [0.3, 0.08]]), C35.white);
  for (const sd of [-1, 1]) {
    const xe = sd < 0 ? L : R;
    k.ledgeAlong(xe, EAVE, (L + R) / 2 + sd * 0.25, TOP - 0.3, prof([[0.06, 0.1], [0.12, 0.08]]), C35.white);
    k.mat('natuursteen').turned(xe + sd * 0.0, EAVE, WALL + 0.12, [[0, 0.2], [0.5, 0.2], [0.55, 0.28], [0.9, 0.28], [1.0, 0.14], [1.15, 0.05]], C35.quoin);
  }
  k.mat('ijzer').rod([(L + R) / 2, TOP - 0.3, -0.05], [(L + R) / 2, TOP + 0.9, -0.05], 0.03, '2a2c30', { n: 5 });
  // dakvlak naar achteren (schil volgt het dak): nok 5,8 m op 3,3 m diepte
  saddle(L - 0.05, R + 0.05, EAVE + 0.05, 5.8, 3.5, 5, C35.roof, 0.0);
}

// ── Noorderhaven 31 / Havenstraat 1-1 ── (donkerbruine baksteen 1936, witte kozijnen)
const C31 = { brick: '45201a', white: 'ece9df', glass: '1e272b', roof: '3a2c28', dark: '2e1c18', stoep: '5e5a54' };
const g31k = gevel('0014100010907091', [-521.8, -110.7], [-515.7, -113.9]);
{
  k.node('n31-kade');
  const W = g31k.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 9.6;
  // gaten: grote etalage-/woonkamerruit met roedes boven (gezien: Mapillary 3967771873314334, 220673242866366), begane grond
  // 0,6–3,0; 1e verdieping: erker links (uitbouw) en venster rechts; 2e verdieping: twee vensters
  const holes = [rect(s(2.7), 0.7, s(6.4), 3.0), rect(s(0.5), 0.2, s(1.5), 2.9), rect(s(0.6), 3.9, s(1.8), 6.0), rect(s(4.3), 3.9, s(5.5), 6.0), rect(s(0.6), 7.0, s(1.8), 8.9), rect(s(4.3), 7.0, s(5.5), 8.9)];
  k.mat('baksteen').slab(rect(L, 0.3, R, EAVE), 0, WALL, C31.brick, { holes });
  k.mat('baksteen').block(L - 0.02, 0, 0, R + 0.02, 0.35, WALL + 0.03, C31.dark);
  // begane grond: groot venster met bovenlicht in wit kozijn (6 kleine lichten), deur links
  win(s(4.55), 0.7, 3.0, 3.7, { cols: 3, rows: 2, white: C31.white, glass: C31.glass, transom: 2.35, top: { cols: 6, rows: 1 } });
  k.pane(s(1.0), 0.2, 2.9, 1.0, { z: WALL - 0.1, colour: C31.white, glass: C31.glass, cols: 1, rows: 1, frame: 0.08, transom: 2.2, top: { cols: 2, rows: 1 }, panel: 1.5, panelColour: '4a2c20' });
  // 1e en 2e verdieping: hoge witte kozijnen met dorpel
  for (const c of [1.2, 4.9]) { win(s(c), 3.9, 6.0, 1.2, { cols: 2, rows: 3, white: C31.white, glass: C31.glass }); win(s(c), 7.0, 8.9, 1.2, { cols: 2, rows: 3, white: C31.white, glass: C31.glass }); }
  k.mat('pleister');
  for (const c of [1.2, 4.9]) for (const y of [3.84, 6.94]) k.block(s(c) - 0.7, y, WALL - 0.01, s(c) + 0.7, y + 0.1, WALL + 0.1, C31.white);
  // kroonlijst en waterlijst
  k.ledge(L - 0.1, R + 0.1, EAVE - 0.35, prof([[0.1, 0.08], [0.25, 0.1], [0.4, 0.12], [0.3, 0.1]]), C31.white);
  k.block(L - 0.02, 6.5, WALL - 0.01, R + 0.02, 6.62, WALL + 0.07, C31.white);
  saddle(L - 0.05, R + 0.05, EAVE, 12.5, 3.2, 6, C31.roof, 0.42);
}
const g31w = gevel('0014100010907091', [-526.5, -119.2], [-521.8, -110.7]);
{
  k.node('n31-west');
  const W = g31w.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 9.6;
  // van rechts (hoek met de kade) naar links; foto RCE 20092229/20092301 (1980): begane grond met twee vensters en een deur,
  // 1e verdieping vijf smalle boogvensters met lood, 2e verdieping vensters en een grote erker aan de kadezijde
  const rn = (n) => W - n; // maat vanaf de kadehoek → x vanaf links
  const arcs = [1.3, 2.7, 4.1, 5.5, 6.9], ARW = 0.7;
  const holes = [
    rect(s(rn(2.5)), 0.8, s(rn(0.6)), 2.8), rect(s(rn(5.4)), 0.8, s(rn(3.5)), 2.8), rect(s(rn(8.4)), 0.8, s(rn(6.6)), 2.8), rect(s(rn(6.3)), 0.2, s(rn(5.7)), 2.8),
    ...arcs.map((n) => { const cx = s(rn(n)), a = k.roundTop(cx, 5.1, ARW, { n: 8, rise: 0.35 }).reverse(); return [[cx - ARW / 2, 3.9], [cx + ARW / 2, 3.9], ...a]; }),
    rect(s(rn(2.2)), 6.7, s(rn(0.9)), 8.8), rect(s(rn(6.0)), 6.7, s(rn(4.8)), 8.8), rect(s(rn(8.8)), 6.7, s(rn(7.6)), 8.8),
  ];
  // let op: ramen/deur kunnen elkaar niet overlappen; de deur-rect (6,3–5,7) ligt tussen de vensters 3,5–5,4 en 6,6–8,4
  holes.splice(3, 1, rect(s(rn(6.5)), 0.2, s(rn(5.55)), 2.8));
  holes[2] = rect(s(rn(9.4)), 0.8, s(rn(7.0)), 2.8);
  k.mat('baksteen').slab(rect(L, 0.3, R, EAVE), 0, WALL, C31.brick, { holes });
  k.block(L - 0.02, 0, 0, R + 0.02, 0.35, WALL + 0.03, C31.dark);
  // begane grond
  win(s(rn(1.55)), 0.8, 2.8, 1.9, { cols: 2, rows: 3, white: C31.white, glass: C31.glass });
  win(s(rn(4.45)), 0.8, 2.8, 1.9, { cols: 2, rows: 3, white: C31.white, glass: C31.glass });
  win(s(rn(8.2)), 0.8, 2.8, 2.4, { cols: 3, rows: 3, white: C31.white, glass: C31.glass });
  k.pane(s(rn(6.025)), 0.2, 2.8, 0.95, { z: WALL - 0.1, colour: '30241e', glass: '120f0e', cols: 1, rows: 1, frame: 0.08, panel: 1.9, panelColour: '30241e', transom: 2.3, top: { cols: 1, rows: 1 } });
  // boogvensters
  for (const n of arcs) { win(s(rn(n)), 3.9, 5.1, ARW, { cols: 2, rows: 2, white: C31.white, glass: '3a4a48', arched: 0.35 }); k.mat('pleister').block(s(rn(n)) - 0.4, 3.8, WALL - 0.01, s(rn(n)) + 0.4, 3.92, WALL + 0.08, C31.white); }
  // erker op de 2e verdieping aan de kadezijde: witte doos met glas, onderlijf donker
  k.mat('pleister');
  k.block(s(rn(3.2)), 6.5, WALL, s(rn(0.3)), 9.0, WALL + 0.6, C31.white);
  k.block(s(rn(3.2)), 6.3, WALL, s(rn(0.3)), 6.5, WALL + 0.63, C31.dark);
  k.mat('glas').add([[s(rn(3.0)), 6.8, WALL + 0.61], [s(rn(0.5)), 6.8, WALL + 0.61], [s(rn(0.5)), 8.7, WALL + 0.61], [s(rn(3.0)), 8.7, WALL + 0.61]], [[0, 1, 2, 3]], C31.glass);
  k.mat('schrijnwerk');
  for (const x of [0.5, 1.3, 2.1, 3.0]) k.block(s(rn(x)) - 0.04, 6.8, WALL + 0.59, s(rn(x)) + 0.04, 8.7, WALL + 0.65, C31.white);
  // vensters 2e verdieping + dorpels
  win(s(rn(5.4)), 6.7, 8.8, 1.2, { cols: 2, rows: 3, white: C31.white, glass: C31.glass });
  win(s(rn(8.2)), 6.7, 8.8, 1.2, { cols: 2, rows: 3, white: C31.white, glass: C31.glass });
  k.mat('pleister');
  for (const n of [5.4, 8.2]) k.block(s(rn(n)) - 0.7, 6.6, WALL - 0.01, s(rn(n)) + 0.7, 6.72, WALL + 0.09, C31.white);
  k.ledge(L - 0.1, R + 0.1, EAVE - 0.35, prof([[0.1, 0.08], [0.25, 0.1], [0.4, 0.12], [0.3, 0.1]]), C31.white);
  k.block(L - 0.02, 6.1, WALL - 0.01, R + 0.02, 6.2, WALL + 0.06, C31.white);
  saddle(L - 0.05, R + 0.05, EAVE, 12.5, 3.2, 6, C31.roof, 0.42);
}

const delen = [
  { knoop: 'h3-voor', bag: '0014100010921081', gevel: g3 },
  { knoop: 'n35-oost', bag: '0014100010916579', gevel: g35o },
  { knoop: 'n35-kade', bag: '0014100010916579', gevel: g35n },
  { knoop: 'n31-kade', bag: '0014100010907091', gevel: g31k },
  { knoop: 'n31-west', bag: '0014100010907091', gevel: g31w },
];
save('havenstraat-1', k, delen, { bron: 'docs/panden/havenstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
console.log(JSON.stringify(k.stats()));
