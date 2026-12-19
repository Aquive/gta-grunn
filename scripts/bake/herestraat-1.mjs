// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 1 (zuidelijk deel met de busbaan, tussen de Gedempte Zuiderdiep en het Hereplein).
// Westwand van zuid naar noord: 111 (baksteen met tweelaagse erker en trapgeveltje), 103 (gele baksteen, jaren vijftig,
// glazen erker en vensterband), een smalle strook met de opgang van 101 (BAG-gat van 1 m) en 101 (gemeentelijk monument,
// 1903: witte art-nouveaugevel met tegeltableau en stadswapen). Oostwand van noord naar zuid: 96 (donkere baksteen met
// witte houten erker), 98 (rood-wit gestreepte baksteen, 1887) en 102 (smal, wit met erker, grijze stenen pui).
// BAG-indeling gecontroleerd met huisnummers en winkels op de beelden (zie docs/panden/herestraat-1.md): "101" naast de
// opgang links van de witte gevel (Commons 2014), de kapperszaak van 98 op de etalage (Mapillary 2018), 102 = het smalle
// pand tussen de Prinsenstraat-hoek en het grote bakstenen blok uit 1928.
// Opschriften: echte namen zoals op de foto (Satehuis in oranjegele neonschrijfletters met het Heineken-rondje), via
// scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, schijf, ster, letters } from './merk.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { inset = 0, uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1 - inset, y1, -diep], [x0 + inset, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Gevel van een BAG-gat tussen twee buren (a = linkerhoek, b = rechterhoek gezien vanaf de straat). */
const gapGevel = (a, b, ref) => {
  let pl = edgePlacement(a, b, null);
  if (pl.normaal[0] * ref.normaal[0] + pl.normaal[1] * ref.normaal[1] < 0) pl = edgePlacement(b, a, null);
  const off = 0.12;
  return { ...pl, links: a, rechtsHoek: b, anker: [+(pl.anker[0] + pl.normaal[0] * off).toFixed(3), +(pl.anker[1] + pl.normaal[1] * off).toFixed(3)], uit: off };
};
/** Horizontale banden (stucbanden in baksteen) tussen y0 en y1, onderbroken door vensters [x0, x1, wy0, wy1]. */
const bands = (L, R, y0, y1, step, h, col, wins, dz = 0.02) => {
  for (let y = y0; y + h <= y1 + 1e-6; y += step) {
    const cuts = wins.filter(([, , a, b]) => y + h > a && y < b).map(([a, b]) => [a, b]).sort((p, q) => p[0] - q[0]);
    let x = L;
    for (const [a, b] of [...cuts, [R, R]]) { if (a - x > 0.02) k.block(x, y, WALL - 0.01, Math.min(a, R), y + h, WALL + dz, col); x = Math.max(x, b); }
  }
};
/** Schuine (driezijdige) erker: voorvlak s0..s1 op z = WALL + uit, wangen onder 45° terug naar de gevel. */
const erker = (x0, x1, y0, y1, uit, col, glass, { cols = 3, transom = null, frame = 0.07, voet = 0.35, kap = 0.2, kapCol = col } = {}) => {
  const ze = WALL + uit, xa = x0 + uit, xb = x1 - uit;
  k.mat('schrijnwerk');
  k.add([[x0, y0, WALL], [x1, y0, WALL], [xb, y0, ze], [xa, y0, ze]], [[0, 3, 2, 1]], col);
  k.add([[x0, y1, WALL], [x1, y1, WALL], [xb, y1, ze], [xa, y1, ze]], [[0, 1, 2, 3]], col);
  // voet (borstwering) en kap
  k.add([[x0, y0 - voet, WALL], [xa, y0 - voet * 0.2, ze], [xb, y0 - voet * 0.2, ze], [x1, y0 - voet, WALL], [xb, y0, ze], [xa, y0, ze], [x0, y0, WALL], [x1, y0, WALL]],
    [[1, 2, 4, 5], [0, 1, 5, 6], [2, 3, 7, 4]], col);
  k.block(xa - 0.03, y1, ze - 0.05, xb + 0.03, y1 + kap, ze + 0.06, kapCol);
  k.add([[x0, y1 + kap, WALL], [xa - 0.03, y1 + kap, ze + 0.06], [xb + 0.03, y1 + kap, ze + 0.06], [x1, y1 + kap, WALL]], [[0, 1, 2, 3]], kapCol);
  k.pane((xa + xb) / 2, y0, y1, xb - xa, { z: ze - 0.06, colour: col, glass, cols, transom, frame });
  for (const [xg, xf] of [[x0, xa], [x1, xb]]) {
    k.mat('schrijnwerk').add([[xg, y0, WALL], [xf, y0, ze], [xf, y1, ze], [xg, y1, WALL]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
    const t0 = 0.18, t1 = 0.82, p = (t, y) => [xg + (xf - xg) * t, y, WALL + uit * t + 0.01];
    k.mat('glas').add([p(t0, y0 + frame), p(t1, y0 + frame), p(t1, y1 - frame), p(t0, y1 - frame)], [[0, 1, 2, 3], [3, 2, 1, 0]], glass);
  }
  k.mat('schrijnwerk');
};

// ════════════════════════════ westwand, van zuid naar noord ════════════════════════════

// ── Herestraat 111, 111a, 111b (BAG 0014100010951581, gemeentelijk monument): rode baksteen, twee zijassen met
//    vensters onder witte strekken met sluitsteen, in het midden een tweelaagse betonnen erker met balkon en daarboven
//    een trapgeveltje met rondboogdeur; witte gootlijsten met klossen, pannendaken met twee schoorstenen. Rood
//    geschilderde pui met zwarte plint, twee zijdeuren en een dubbele glazen middeningang, neon opschrift.
//    Maten: Commons "Groningen - Herestraat 111-111b.jpg" (Hardscarf 2017, frontaal en perspectiefgecorrigeerd),
//    geschaald op de BAG-breedte (8,43 m = 650 px bij 800 px breed, 77,4 px/m). ──
const g111 = gevel('0014100010951581', [161.7, 583.7], [160.2, 575.4]);
{
  k.node('h111-voor');
  const W = g111.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '583127', red: '8a2a26', plint: '262323', band: '3a3d42', white: 'ebe7dd', conc: 'b9b4a8', concD: 'a29d92', frame: '58625c', glass: '283034', iron: '1d1d1e', roof: '3b4047', neon: 'f2a23a' };
  const PUI = 3.92, E = [2.65, 5.75], EUIT = 0.6, CB = 10.45, CB2 = 10.9;
  const SW = [[0.74, 1.87], [6.37, 7.5]], F1 = [4.55, 6.6], F2 = [7.62, 9.62];
  const G = [2.33, 5.68]; // trapgeveltje
  // muurplaat met gaten (zijvensters); achter de erker gesloten
  const holes = SW.flatMap(([a, b]) => [rect(s(a), F1[0], s(b), F1[1]), rect(s(a), F2[0], s(b), F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  for (const [a, b] of SW) {
    for (const [y0, y1] of [F1, F2]) {
      k.pane(s((a + b) / 2), y0, y1, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: y0 + 0.45, top: { cols: 2 }, frame: 0.07 });
      k.mat('natuursteen').block(s(a) - 0.06, y0 - 0.1, 0, s(b) + 0.06, y0, WALL + 0.06, C.white); // lekdorpel
      k.mat('pleister');
      // witte strek met sluitsteen en hoekblokken
      k.block(s(a) - 0.12, y1, WALL - 0.01, s(a) + 0.12, y1 + 0.3, WALL + 0.025, C.white);
      k.block(s(b) - 0.12, y1, WALL - 0.01, s(b) + 0.12, y1 + 0.3, WALL + 0.025, C.white);
      k.block(s((a + b) / 2) - 0.13, y1, WALL - 0.01, s((a + b) / 2) + 0.13, y1 + 0.34, WALL + 0.03, C.white);
    }
  }
  // gootlijsten met klossen links en rechts van het trapgeveltje
  k.mat('pleister');
  for (const [a, b] of [[0.18, G[0]], [G[1], W - 0.15]]) {
    k.block(s(a), CB, 0, s(b), CB2, WALL + 0.12, C.white);
    k.ledge(s(a) - 0.05, s(b) + 0.05, CB2 - 0.08, prof([[0.32, 0.08], [0.45, 0.08]]), C.white);
    for (let x = s(a) + 0.15; x < s(b) - 0.05; x += 0.36) k.block(x - 0.05, CB - 0.12, WALL, x + 0.05, CB2 - 0.08, WALL + 0.35, C.white);
  }
  k.mat('baksteen').block(L, CB, 0, s(0.18), CB2, WALL, C.brick);
  roofBack(L, s(G[0]), CB2, 12.6, 2.6, C.roof, { uit: 0.5 });
  roofBack(s(G[1]), R, CB2, 12.6, 2.6, C.roof, { uit: 0.5 });
  // schoorstenen (op het dak)
  k.mat('baksteen').block(s(0.17), 11.6, -1.3, s(0.7), 13.0, -0.8, C.brick);
  k.block(s(6.1), 11.5, -2.2, s(7.4), 12.75, -1.6, C.brick);
  k.mat('pleister').block(s(0.12), 13.0, -1.35, s(0.75), 13.12, -0.75, C.white);
  k.block(s(6.05), 12.75, -2.25, s(7.45), 12.87, -1.55, C.white);
  // trapgeveltje boven de erker: rechthoek tot de schouders, twee treden, puntje
  const gL = s(G[0]), gR = s(G[1]), gc = (gL + gR) / 2;
  const outline = [[gL, CB], [gR, CB], [gR, 12.5], [gR - 0.4, 12.5], [gR - 0.4, 12.9], [gR - 0.65, 12.9], [gR - 0.65, 13.2], [gc, 13.5], [gL + 0.65, 13.2], [gL + 0.65, 12.9], [gL + 0.4, 12.9], [gL + 0.4, 12.5], [gL, 12.5]];
  const deur = [[s(3.49), CB], [s(4.78), CB], [s(4.78), 11.6], ...k.roundTop(s(4.135), 11.6, 1.29, { rise: 0.32, n: 8 }).slice(1, -1).reverse(), [s(3.49), 11.6]];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes: [deur] });
  k.pane(s(4.135), CB, 11.6, 1.29, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.07 });
  k.mat('glas').slab([[s(3.56), 11.6], [s(4.71), 11.6], ...k.roundTop(s(4.135), 11.6, 1.15, { rise: 0.28, n: 8 }).slice(1, -1).reverse()], WALL - 0.04, WALL - 0.035, C.glass, { sides: false });
  k.mat('pleister');
  for (const [x0, x1, y] of [[gL - 0.04, gL + 0.44, 12.5], [gR - 0.44, gR + 0.04, 12.5], [gL + 0.36, gL + 0.69, 12.9], [gR - 0.69, gR - 0.36, 12.9]]) k.block(x0, y, -0.05, x1, y + 0.08, WALL + 0.05, C.white);
  k.ledgeAlong(gL + 0.6, 13.2, gc, 13.52, prof([[0.06, 0.08]]), C.white);
  k.ledgeAlong(gc, 13.52, gR - 0.6, 13.2, prof([[0.06, 0.08]]), C.white);
  for (const dx of [-0.42, 0, 0.42]) k.block(gc + dx - 0.1, 11.95, WALL - 0.01, gc + dx + 0.1, 12.3, WALL + 0.03, C.white); // sluitstenen boog
  // balkon op de erker
  k.mat('ijzer');
  const ex0 = s(E[0]) + 0.1, ex1 = s(E[1]) - 0.1, ez = WALL + EUIT;
  k.block(ex0, 11.1, ez - 0.04, ex1, 11.15, ez, C.iron);
  for (const [xa, xb] of [[ex0, ex0 + 0.04], [ex1 - 0.04, ex1]]) k.block(xa, 11.1, WALL, xb, 11.15, ez, C.iron);
  for (let x = ex0; x <= ex1 + 1e-6; x += 0.14) k.block(x - 0.012, 10.42, ez - 0.03, x + 0.012, 11.1, ez - 0.01, C.iron);
  // tweelaagse betonnen erker
  {
    const x0 = s(E[0]), x1 = s(E[1]), u = EUIT, ze = WALL + u, xa = x0 + 0.35, xb = x1 - 0.35;
    const front = (y0, y1, col, mat) => {
      k.mat(mat);
      k.add([[x0, y0, WALL], [xa, y0, ze], [xa, y1, ze], [x0, y1, WALL]], [[0, 1, 2, 3]], col);
      k.add([[xa, y0, ze], [xb, y0, ze], [xb, y1, ze], [xa, y1, ze]], [[0, 1, 2, 3]], col);
      k.add([[xb, y0, ze], [x1, y0, WALL], [x1, y1, WALL], [xb, y1, ze]], [[0, 1, 2, 3]], col);
    };
    const lid = (y, up) => k.mat('natuursteen').add([[x0, y, WALL], [x1, y, WALL], [xb, y, ze], [xa, y, ze]], [up ? [0, 3, 2, 1] : [0, 1, 2, 3]], C.concD);
    front(PUI, 4.56, C.conc, 'natuursteen'); lid(PUI, false);
    front(6.8, 7.9, C.conc, 'natuursteen');
    front(10.0, 10.42, C.conc, 'natuursteen'); lid(10.42, true);
    for (const [y0, y1] of [[4.56, 6.8], [7.9, 10.0]]) {
      k.pane((xa + xb) / 2, y0, y1, xb - xa, { z: ze - 0.05, colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.5, top: { cols: 3 }, frame: 0.07 });
      for (const [xg, xf] of [[x0, xa], [x1, xb]]) {
        k.mat('schrijnwerk').add([[xg, y0, WALL], [xf, y0, ze], [xf, y1, ze], [xg, y1, WALL]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.frame);
        const p = (t, y) => [xg + (xf - xg) * t, y, WALL + u * t + 0.01];
        k.mat('glas').add([p(0.15, y0 + 0.08), p(0.85, y0 + 0.08), p(0.85, y1 - 0.08), p(0.15, y1 - 0.08)], [[0, 1, 2, 3], [3, 2, 1, 0]], C.glass);
      }
    }
    k.mat('baksteen').block(x0, PUI, 0, x1, 10.42, WALL - 0.02, C.brick);
  }
  // rode pui met zwarte plint, drie ingangen
  const DOORS = [[0.45, 2.2, 2.3, 1], [2.71, 5.81, 2.75, 4], [6.33, 7.95, 2.3, 1]];
  k.mat('pleister').slab(rect(L, 0, R, 3.72), 0, WALL + 0.08, C.red, { holes: DOORS.map(([a, b, top]) => rect(s(a) - 0.06, 0, s(b) + 0.06, top + 0.06)) });
  k.mat('schrijnwerk');
  let px = 0;
  for (const [a, b] of [...DOORS, [W + 0.06, W]]) { k.block(s(px), 0, WALL + 0.07, s(a) - 0.06, 1.2, WALL + 0.11, C.plint); px = b + 0.06; }
  k.block(L - 0.02, 3.72, 0, R + 0.02, PUI, WALL + 0.14, C.band);
  for (const [a, b, top, cols] of DOORS) {
    k.pane(s((a + b) / 2), 0.02, top, b - a, { z: WALL + 0.02, colour: '1e1f20', glass: C.glass, cols, transom: top - 0.45, top: { cols }, frame: 0.06, panel: cols === 1 ? 0.35 : 0.25, panelColour: '1e1f20' });
  }
  // Satehuis: neonschrijfletters, rechts het groene Heineken-rondje met rode ster (Commons, frontaal)
  merkBord(k, 'Satehuis', { x: s(4.15), y: 2.85, z: WALL + 0.14, w: 2.1, h: 0.6, bord: false, fg: C.neon, font: 'lobster', depth: 0.03 });
  k.mat('neon');
  schijf(k, s(5.6), 3.12, WALL + 0.14, 0.2, 'f4f4f0', 0.02);
  schijf(k, s(5.6), 3.12, WALL + 0.16, 0.17, '205c2e', 0.01);
  ster(k, s(5.6), 3.17, WALL + 0.17, 0.05, 'd8262f', 0.01);
}

// ── Herestraat 103 (BAG 0014100022186507, 1950): gele baksteen met een donkere winkelpui, op de eerste verdieping een
//    glazen vensterband met een schuine glazen erker aan de zuidkant, op de tweede verdieping drie reliëfs in het
//    metselwerk, op de derde een doorlopende vensterband met witte kozijnen, plat dak met een donkere overstekende
//    dakrand. Alleen schuin gezien (Mapillary 2020-06-09, dashcam): verhoudingen geschat, hoogte 12,0 m (3D BAG). ──
const g103 = gevel('0014100022186507', [156.7, 550.5], [155.5, 542.3]);
{
  k.node('h103-voor');
  const W = g103.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'b49a62', brickD: 'a68b55', black: '1e2022', frame: 'eeeeea', glass: '2a3236', eave: '2f2b28', relief: 'c4ac74' };
  const PUI = 4.2, B1 = [4.55, 7.0], B3 = [9.15, 11.25], TOP = 11.55;
  const band1 = [0.35, W - 0.35], band3 = [0.3, W - 0.3];
  k.mat('baksteen').slab(rect(L, PUI, R, TOP), 0, WALL, C.brick, { holes: [rect(s(band1[0]), B1[0], s(band1[1]), B1[1]), rect(s(band3[0]), B3[0], s(band3[1]), B3[1])] });
  // vensterband 1 met erker aan de zuidkant
  erker(s(0.45), s(3.6), B1[0] + 0.05, B1[1] - 0.05, 0.55, C.frame, C.glass, { cols: 3, transom: B1[1] - 0.6, voet: 0.3, kap: 0.15 });
  k.mat('baksteen').block(s(band1[0]), B1[0], 0, s(3.7), B1[1], WALL - 0.03, C.brickD);
  k.pane(s((3.7 + band1[1]) / 2), B1[0], B1[1], band1[1] - 3.7, { colour: C.frame, glass: C.glass, cols: 6, transom: B1[1] - 0.6, top: { cols: 6 }, frame: 0.07 });
  // vensterband 3
  k.pane(s(W / 2), B3[0], B3[1], band3[1] - band3[0], { colour: C.frame, glass: C.glass, cols: 11, transom: B3[1] - 0.55, top: { cols: 11 }, frame: 0.07 });
  k.mat('natuursteen');
  for (const [a, b, y] of [[band1[0], band1[1], B1[0]], [band3[0], band3[1], B3[0]]]) k.block(s(a) - 0.05, y - 0.1, 0, s(b) + 0.05, y, WALL + 0.06, 'd8d2c2');
  // reliëfs (ruitvormige siersteen) tussen de vensterbanden
  k.mat('baksteen');
  for (const a of [1.7, 4.15, 6.6]) k.slab([[s(a), 7.55], [s(a) + 0.38, 8.05], [s(a), 8.55], [s(a) - 0.38, 8.05]], WALL, WALL + 0.05, C.relief);
  // overstekende donkere dakrand
  k.mat('schrijnwerk').block(L - 0.02, TOP, -0.2, R + 0.02, 12.0, WALL + 0.55, C.eave);
  // donkere winkelpui
  k.block(L, 3.5, 0, R, PUI, WALL + 0.1, C.black);
  for (const [a, b] of [[0, 0.3], [2.6, 2.75], [5.5, 5.65], [W - 0.3, W]]) k.block(s(a), 0, 0, s(b), 3.5, WALL + 0.08, C.black);
  k.pane(s(1.45), 0.1, 3.5, 2.3, { z: WALL - 0.02, colour: C.black, glass: C.glass, cols: 2, transom: 2.85, top: { cols: 2 }, frame: 0.06 });
  k.pane(s(4.12), 0.02, 3.5, 2.75, { z: WALL - 0.02, colour: C.black, glass: C.glass, cols: 2, transom: 2.85, top: { cols: 2 }, frame: 0.06, panel: 0.1 });
  k.pane(s(6.97), 0.1, 3.5, 2.64, { z: WALL - 0.02, colour: C.black, glass: C.glass, cols: 2, transom: 2.85, top: { cols: 2 }, frame: 0.06 });
}

// ── Strook tussen 103 en 101 (BAG-gat van ~1,0 m): de opgang van 101a–f. Houten voordeur met een grijs paneel erboven,
//    daarboven een terugliggende donkere nis met witte balkonplaten (Commons "Herestraat 101.jpg", 2014, links). ──
const g101 = gevel('0014100010927666', [155.4, 541.3], [154.2, 534.1]);
const gS = gapGevel([155.5, 542.3], [155.4, 541.3], g101);
{
  k.node('h101-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('pleister').block(L, 2.45, -0.02, R, 4.25, WALL, 'c9c7c1');
  k.mat('schrijnwerk').block(L, 4.25, -0.6, R, 13.7, -0.55, '2c2e30');
  for (const [y, d] of [[4.25, 0.5], [8.55, 0.15], [10.55, 0.15], [13.55, 0.15]]) k.mat('pleister').block(L, y, -0.6, R, y + 0.22, d, 'e8e6e0');
  k.mat('pleister').block(L, 4.47, -0.6, R, 5.15, -0.05, 'e8e6e0');
  k.mat('schrijnwerk').block(L, 0, -0.02, R, 2.45, WALL - 0.04, '7a4b2a');
  k.pane(0, 0.02, 2.35, W - 0.12, { z: WALL - 0.03, colour: '6c4024', glass: '2a2c2b', frame: 0.08, panel: 1.9, panelColour: '7a4b2a' });
}

// ── Herestraat 101, 101a–f (BAG 0014100010927666, gemeentelijk monument, 1903, art nouveau): wit gepleisterde gevel
//    met blauwe kozijnen, drie vensters op de eerste verdieping onder blauw-gele tegelkappen met smalle tegelstroken
//    ertussen, twee vensters op de tweede, in het midden het stadswapen en een tegeltableau (vrouw met spiegel), tandlijst
//    en mansardedak met een middenrisaliet (dakvenster) en twee hoekpijlers. Zwarte winkelpui (2020: kapsalon, paars).
//    Maten: Commons "Herestraat 101.jpg" (Hardscarf 2014, frontaal, licht van links), geschaald op de BAG-breedte
//    7,30 m; hoogtes in het midden van de gevel gemeten (perspectief) en gecontroleerd op "Herestraat 101 groningen.jpg"
//    (Arie m den toom 2008). ──
{
  k.node('h101-voor');
  const W = g101.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e8e3d9', wallD: 'd9d2c5', blue: '22406b', sash: 'efe8d0', glass: '283034', tile: '46689a', yellow: 'cfc07a', black: '1f2124', purple: '5a2a70', roof: '3b3f45', tab: 'e6d07a', pink: 'b24f6c', lila: 'b89cc9' };
  const PUI = 5.3, W1 = [[1.03, 2.5], [3.25, 4.59], [5.27, 6.62]], F1 = [5.65, 8.85], W2 = [[0.93, 2.68], [4.85, 6.5]], F2 = [9.65, 12.2], CB = 12.6, EAVE = 13.35;
  const holes = [...W1.map(([a, b]) => rect(s(a), F1[0], s(b), F1[1])), ...W2.map(([a, b]) => rect(s(a), F2[0], s(b), F2[1]))];
  k.mat('pleister').slab(rect(L, PUI, R, EAVE), 0, WALL, C.wall, { holes });
  for (const [a, b] of W1) {
    k.pane(s((a + b) / 2), F1[0], F1[1], b - a, { colour: C.blue, glass: C.glass, cols: 1, transom: 8.05, frame: 0.08 });
    k.pane(s((a + b) / 2), F1[0] + 0.08, 8.0, b - a - 0.2, { z: 0.06, colour: C.sash, glass: C.glass, cols: 1, rail: 6.9, frame: 0.04 });
    k.mat('natuursteen').block(s(a) - 0.12, F1[0] - 0.12, 0, s(b) + 0.12, F1[0], WALL + 0.08, C.wallD);
    // tegelkap boven het venster: segmentboog, blauw met gele rand
    const x = s((a + b) / 2), w = b - a + 0.3;
    k.mat('pleister').slab([[x - w / 2, F1[1]], [x + w / 2, F1[1]], [x + w / 2 - 0.05, F1[1] + 0.12], ...k.roundTop(x, F1[1] + 0.12, w - 0.1, { rise: 0.28, n: 8 }).slice(1, -1).reverse(), [x - w / 2 + 0.05, F1[1] + 0.12]], WALL, WALL + 0.03, C.yellow);
    k.slab([[x - w / 2 + 0.12, F1[1] + 0.04], [x + w / 2 - 0.12, F1[1] + 0.04], ...k.roundTop(x, F1[1] + 0.12, w - 0.3, { rise: 0.22, n: 8 }).slice(1, -1).reverse()], WALL + 0.03, WALL + 0.04, C.tile);
  }
  for (const [a, b] of W2) {
    k.pane(s((a + b) / 2), F2[0], F2[1], b - a, { colour: C.blue, glass: C.glass, cols: 2, transom: 11.45, top: { cols: 2 }, frame: 0.08 });
    k.mat('natuursteen').block(s(a) - 0.1, F2[0] - 0.12, 0, s(b) + 0.1, F2[0], WALL + 0.08, C.wallD);
  }
  k.mat('pleister');
  // smalle tegelstroken tussen de vensters van de eerste verdieping
  for (const a of [2.78, 4.95]) {
    k.block(s(a), 6.05, WALL, s(a) + 0.2, 8.55, WALL + 0.03, C.tile);
    k.block(s(a) - 0.05, 8.55, WALL, s(a) + 0.25, 8.75, WALL + 0.04, C.yellow);
    k.slab([[s(a) - 0.1, 5.75], [s(a) + 0.3, 5.75], [s(a) + 0.1, 6.05]], WALL, WALL + 0.04, C.yellow);
  }
  // zweepslaglijsten van de hoeken naar het wapen
  for (const [xa, xb] of [[s(0.55), s(3.05)], [s(6.85), s(4.75)]]) k.ledgeAlong(xa, 9.05, xb, 9.55, prof([[0.05, 0.07]]), C.wallD);
  // stadswapen (blauw-geel schild met zwarte adelaar)
  k.slab([[s(3.3), 10.3], [s(4.5), 10.3], [s(4.45), 9.7], [s(3.9), 9.3], [s(3.35), 9.7]], WALL, WALL + 0.04, C.tile);
  k.slab([[s(3.62), 10.15], [s(4.18), 10.15], [s(4.15), 9.75], [s(3.9), 9.5], [s(3.65), 9.75]], WALL + 0.04, WALL + 0.05, C.yellow);
  k.block(s(3.78), 9.65, WALL + 0.05, s(4.02), 10.05, WALL + 0.06, '1b1b1d');
  // tegeltableau
  k.block(s(3.38), 10.35, WALL, s(4.36), 12.85, WALL + 0.03, C.tile);
  k.block(s(3.46), 10.5, WALL + 0.03, s(4.28), 12.6, WALL + 0.04, C.tab);
  k.block(s(3.75), 10.6, WALL + 0.04, s(4.1), 12.1, WALL + 0.05, C.pink);
  k.block(s(3.5), 10.6, WALL + 0.04, s(3.8), 11.5, WALL + 0.05, C.lila);
  // tandlijst en goot (links en rechts van het middenrisaliet)
  k.block(L, CB, 0, R, CB + 0.1, WALL + 0.05, C.wallD);
  for (let x = s(0.7); x < s(6.9); x += 0.32) if (x < s(3.0) || x > s(4.6)) k.block(x - 0.06, CB + 0.1, WALL, x + 0.06, CB + 0.3, WALL + 0.06, C.wallD);
  for (const [a, b] of [[0.95, 3.0], [4.6, 6.15]]) {
    k.ledge(s(a), s(b), EAVE - 0.18, prof([[0.18, 0.08], [0.38, 0.1]]), C.wall);
    for (let x = s(a) + 0.2; x < s(b) - 0.1; x += 0.5) k.block(x - 0.05, EAVE - 0.42, WALL, x + 0.05, EAVE - 0.18, WALL + 0.3, C.wall);
    roofBack(s(a), s(b), EAVE, 14.95, 1.4, C.roof, { uit: 0.4 });
  }
  // hoekpijlers met kap
  for (const [a, b, top] of [[0.4, 0.9, 15.1], [6.15, 6.85, 14.55]]) {
    k.block(s(a), EAVE, -0.9, s(b), top, WALL, C.wall);
    k.block(s(a) - 0.05, top, -0.95, s(b) + 0.05, top + 0.12, WALL + 0.05, C.wallD);
    k.block(s(a) + 0.08, top + 0.12, -0.8, s(b) - 0.08, top + 0.3, WALL - 0.05, C.wall);
  }
  k.block(L, EAVE, -0.9, s(0.35), 14.0, WALL, C.wall);
  k.block(s(6.95), EAVE, -0.9, R, 13.9, WALL, C.wall);
  // middenrisaliet met dakvenster en pinakels
  {
    const x0 = s(3.0), x1 = s(4.6), xc = (x0 + x1) / 2, T = 15.55;
    k.slab(rect(x0, EAVE, x1, T), 0, WALL, C.wall, { holes: [rect(xc - 0.4, 13.45, xc + 0.4, 15.1)] });
    k.pane(xc, 13.45, 15.1, 0.8, { colour: C.blue, glass: C.glass, cols: 2, transom: 14.6, top: { cols: 2 }, frame: 0.07 });
    k.block(x0, 12.6, -1.2, x1, T, 0, C.wall);
    k.block(x0 - 0.05, T, -1.25, x1 + 0.05, T + 0.12, WALL + 0.05, C.wallD);
    for (const xp of [x0 + 0.15, x1 - 0.15]) k.block(xp - 0.16, T + 0.12, -0.2, xp + 0.16, T + 0.5, WALL, C.wall);
    k.mat('dak').block(x0 + 0.3, T + 0.12, -1.2, x1 - 0.3, T + 0.3, -0.1, C.roof);
  }
  // zwarte winkelpui met paars bord
  k.mat('schrijnwerk');
  k.block(L, 4.3, 0, R, PUI, WALL + 0.12, C.black);
  k.block(s(3.3), 4.45, WALL + 0.12, s(6.5), 5.15, WALL + 0.16, C.purple);
  for (const [a, b] of [[0, 1.25], [2.45, 2.95], [6.95, W]]) k.block(s(a), 0, 0, s(b), 4.3, WALL + 0.1, C.black);
  k.block(s(1.25), 0, -0.4, s(2.45), 4.3, -0.35, C.black); // portiek
  k.block(s(1.25), 3.3, -0.4, s(2.45), 4.3, WALL, C.black);
  k.pane(s(1.85), 0.02, 3.3, 0.95, { z: -0.3, colour: '2a2c2e', glass: C.glass, frame: 0.06 });
  k.pane(s(4.95), 0.2, 4.3, 4.0, { z: WALL - 0.03, colour: C.black, glass: C.glass, cols: 1, frame: 0.06 });
  k.block(s(2.95), 0, WALL - 0.04, s(6.95), 0.2, WALL + 0.04, C.purple);
}

// ════════════════════════════ oostwand, van noord naar zuid ════════════════════════════

// ── Herestraat 96, 96a (BAG 0014100010951582): donkerrode baksteen, op de eerste verdieping een witte schuine houten
//    erker aan de noordkant, op de tweede drie vensters, donkere goot met overstek. Zwarte pui met een schuin wit
//    luifelbord. Alleen schuin gezien (Mapillary 843163106557940, 2020-06-09): grotendeels geschat; 3D BAG 11,0 m. ──
const g96 = gevel('0014100010951582', [168.4, 530.0], [169.3, 537.0]);
{
  k.node('h96-voor');
  const W = g96.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6b3328', white: 'efede7', glass: '2a3135', black: '1d1e20', roof: '2f3134', eave: '2a2826' };
  const PUI = 4.1, F2 = [7.55, 9.65], AX2 = [1.35, 3.55, 5.75], WW = 1.05, CB = 10.5;
  const holes = [rect(s(0.85), 4.55, s(4.25), 6.95), rect(s(5.2), 4.7, s(6.3), 6.8), ...AX2.map((a) => rect(s(a) - WW / 2, F2[0], s(a) + WW / 2, F2[1]))];
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes });
  erker(s(0.85), s(4.25), 4.6, 6.95, 0.55, C.white, C.glass, { cols: 3, transom: 6.3, voet: 0.4 });
  k.mat('baksteen').block(s(0.85), 4.55, 0, s(4.25), 6.95, WALL - 0.03, C.brick);
  k.pane(s(5.75), 4.7, 6.8, 1.1, { colour: C.white, glass: C.glass, cols: 2, transom: 6.25, frame: 0.08 });
  for (const a of AX2) k.pane(s(a), F2[0], F2[1], WW, { colour: C.white, glass: C.glass, cols: 2, transom: F2[1] - 0.5, frame: 0.08 });
  k.mat('natuursteen');
  for (const [a, b, y] of [[5.2, 6.3, 4.7], ...AX2.map((a) => [a - WW / 2, a + WW / 2, F2[0]])]) k.block(s(a) - 0.05, y - 0.08, 0, s(b) + 0.05, y, WALL + 0.06, 'd8d4ca');
  // donkere goot met overstek en dak
  k.mat('schrijnwerk').block(L - 0.02, CB, -0.1, R + 0.02, CB + 0.4, WALL + 0.45, C.eave);
  roofBack(L, R, CB + 0.4, 12.6, 3.0, C.roof, { uit: 0.45 });
  // zwarte pui met schuin wit luifelbord
  k.mat('schrijnwerk');
  k.add([[L, 3.45, WALL + 0.75], [R, 3.45, WALL + 0.75], [R, PUI + 0.1, WALL + 0.05], [L, PUI + 0.1, WALL + 0.05]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.white);
  k.block(L, 3.3, 0, R, 3.45, WALL + 0.78, C.black);
  for (const [a, b] of [[0, 0.3], [3.2, 3.35], [W - 0.3, W]]) k.block(s(a), 0, 0, s(b), 3.3, WALL + 0.08, C.black);
  k.pane(s(1.75), 0.15, 3.3, 2.9, { z: WALL - 0.03, colour: C.black, glass: C.glass, cols: 2, frame: 0.06 });
  k.pane(s(4.1), 0.02, 3.3, 1.5, { z: WALL - 0.03, colour: C.black, glass: C.glass, cols: 2, frame: 0.06, panel: 0.15 });
  k.pane(s(5.83), 0.15, 3.3, 1.86, { z: WALL - 0.03, colour: C.black, glass: C.glass, cols: 1, frame: 0.06 });
  k.block(L, PUI - 0.15, 0, R, PUI + 0.1, WALL + 0.05, C.black);
}

// ── Herestraat 98, 98a–c (BAG 0014100010958759, 1887): rode baksteen met witte stucbanden (zelfde ontwerp als het
//    gestreepte hoekpand aan de Prinsenstraat), drie assen met witte kozijnen onder witte strekken, witte kroonlijst.
//    Zwarte pui met grote ruiten en een donkerhouten deur met rond bovenlicht aan de zuidkant (2018/2020: kapsalon).
//    Schuin gezien (Mapillary 2018-09-04 en 2020-06-09): verhoudingen geschat; 3D BAG gevel 12,4–13,3 m. ──
const g98 = gevel('0014100010958759', [169.3, 537.0], [170.2, 543.7]);
{
  k.node('h98-voor');
  const W = g98.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '983f2d', white: 'f1efe9', glass: '2a3135', black: '1e2022', wood: '4c2c1e', roof: '34373b' };
  const PUI = 4.3, AX = [1.15, 3.38, 5.6], WW = 1.05, FL = [[4.85, 7.0], [7.7, 9.75], [10.35, 11.95]], CB = 12.4;
  const wins = AX.flatMap((a) => FL.map(([y0, y1]) => [s(a) - WW / 2, s(a) + WW / 2, y0, y1]));
  k.mat('baksteen').slab(rect(L, PUI, R, CB), 0, WALL, C.brick, { holes: wins.map(([a, b, y0, y1]) => rect(a, y0, b, y1)) });
  for (const [a, b, y0, y1] of wins) {
    k.pane((a + b) / 2, y0, y1, b - a, { colour: C.white, glass: C.glass, cols: 2, transom: y1 - 0.5, frame: 0.08 });
    k.mat('pleister').block(a - 0.1, y1, WALL - 0.01, b + 0.1, y1 + 0.25, WALL + 0.04, C.white);
    k.mat('natuursteen').block(a - 0.06, y0 - 0.1, 0, b + 0.06, y0, WALL + 0.06, C.white);
  }
  // witte stucbanden over de penanten
  k.mat('pleister');
  bands(L, R, PUI + 0.25, CB - 0.3, 0.42, 0.12, C.white, wins.map(([a, b, y0, y1]) => [a - 0.1, b + 0.1, y0 - 0.1, y1 + 0.25]));
  k.block(L, PUI, 0, R, PUI + 0.25, WALL + 0.06, C.white);
  // kroonlijst
  k.block(L, CB, 0, R, CB + 0.5, WALL + 0.06, C.white);
  k.ledge(L - 0.08, R + 0.08, CB + 0.5, prof([[0.12, 0.08], [0.3, 0.1], [0.42, 0.12]]), C.white);
  roofBack(L, R, CB + 0.8, 14.6, 2.5, C.roof, { uit: 0.3 });
  // zwarte pui
  k.mat('schrijnwerk');
  k.block(L, 3.6, 0, R, PUI, WALL + 0.12, C.black);
  for (const [a, b] of [[0, 0.25], [4.6, 4.8], [W - 0.25, W]]) k.block(s(a), 0, 0, s(b), 3.6, WALL + 0.1, C.black);
  k.pane(s(2.42), 0.2, 3.6, 4.3, { z: WALL - 0.03, colour: C.black, glass: C.glass, cols: 3, transom: 3.0, top: { cols: 3 }, frame: 0.06 });
  k.block(s(4.8), 0, -0.6, s(W - 0.25), 3.6, -0.55, C.black);
  k.pane(s(5.65), 0.02, 2.8, 1.0, { z: -0.5, colour: C.wood, glass: '2e2b29', frame: 0.08, panel: 1.0, panelColour: C.wood });
  k.mat('glas').slab([[s(5.2), 2.85], [s(6.1), 2.85], ...k.roundTop(s(5.65), 2.85, 0.9, { rise: 0.45, n: 8 }).slice(1, -1).reverse()], -0.52, -0.5, '2e2b29', { sides: false });
}

// ── Herestraat 102 (BAG 0014100010927745): smal pand tussen de Prinsenstraat-hoek en het bakstenen blok uit 1928. Pui
//    met lichtgrijze stenen omlijsting, etalage en donkerhouten deur aan de zuidkant, donkergrijze puilijst; daarboven
//    wit pleisterwerk met een brede schuine erker en een witte overstekende goot. Alleen schuin gezien (Mapillary
//    184713526856753, 2020-06-09): geschat; 3D BAG gevel 8,7 m. ──
const g102 = gevel('0014100010927745', [173.5, 565.5], [174.4, 569.7]);
{
  k.node('h102-voor');
  const W = g102.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { white: 'eeece6', stone: 'a9aaa6', glass: '2a3135', grey: '4a4d50', wood: '5a2e22', roof: '35383c' };
  const PUI = 3.7, CB = 7.85;
  k.mat('pleister').slab(rect(L, PUI + 0.55, R, CB), 0, WALL, C.white, { holes: [rect(s(0.6), 4.85, s(3.7), 7.1)] });
  erker(s(0.6), s(3.7), 4.9, 7.1, 0.55, C.white, C.glass, { cols: 2, transom: 6.55, voet: 0.45 });
  k.mat('pleister').block(s(0.6), 4.85, 0, s(3.7), 7.1, WALL - 0.03, C.white);
  // witte overstekende goot en dak
  k.block(L - 0.02, CB, -0.1, R + 0.02, CB + 0.35, WALL + 0.5, C.white);
  roofBack(L, R, CB + 0.35, 10.2, 3.0, C.roof, { uit: 0.5 });
  // pui
  k.mat('schrijnwerk').block(L, PUI, 0, R, PUI + 0.55, WALL + 0.1, C.grey);
  k.mat('natuursteen');
  for (const [a, b] of [[0, 0.35], [2.85, 3.0], [W - 0.3, W]]) k.block(s(a), 0, 0, s(b), PUI, WALL + 0.1, C.stone);
  k.block(s(0.35), 0, 0, s(2.85), 0.45, WALL + 0.06, C.stone);
  k.block(s(0.3), PUI - 0.12, 0, s(W - 0.3), PUI, WALL + 0.1, C.stone);
  k.pane(s(1.6), 0.45, PUI - 0.12, 2.5, { z: WALL - 0.03, colour: '2c2b2a', glass: C.glass, cols: 1, transom: 2.95, frame: 0.05 });
  k.pane(s(3.5), 0.02, PUI - 0.12, 0.98, { z: WALL - 0.03, colour: C.wood, glass: '2c2a29', frame: 0.08, panel: 1.0, panelColour: C.wood, transom: 2.75 });
}

save('herestraat-1', k, [
  { knoop: 'h111-voor', bag: '0014100010951581', gevel: g111 },
  { knoop: 'h103-voor', bag: '0014100022186507', gevel: g103 },
  { knoop: 'h101-strook', bag: '0014100010927666', gevel: gS },
  { knoop: 'h101-voor', bag: '0014100010927666', gevel: g101 },
  { knoop: 'h96-voor', bag: '0014100010951582', gevel: g96 },
  { knoop: 'h98-voor', bag: '0014100010958759', gevel: g98 },
  { knoop: 'h102-voor', bag: '0014100010927745', gevel: g102 },
], { bron: 'docs/panden/herestraat-1.md', append: true });
for (const [n, g] of Object.entries({ g111, g103, gS, g101, g96, g98, g102 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
