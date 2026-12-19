// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 5 (voetgangersdeel tussen de Gelkingestraat-gangen en de Kleine Pelsterstraat).
// Oostwand van noord naar zuid: 56 (wit eclectisch pleister, vier assen, arcadefries en donkere kroonlijst), 58 (Art
// Deco, gemêleerde baksteen met oranjerode kozijnen, gefacetteerde erker en getrapte top) en 60 (Neo-Barok: donkere
// paarsbruine baksteen met gele omlijstingen en kuiven, geel hoofdgestel met consoles, zwart granieten pui).
// Westwand van zuid naar noord: 63 (1915, rode baksteen met witte banden: alleen op een foto uit 2004, geschat),
// 61 (1963, lichtgrijze marmerplaten met raamstroken: alleen de rand van de foto's van 59, geschat) en 59 (crème
// pleister met olijfgroene vensterpanelen, kroonlijst op modillons, schilddak, roodbruin granieten pui; de BAG-gevel
// omvat ook de gangdeur aan de noordkant).
// Strookknopen in de BAG-gaten 56|58 (0,22 m) en 58|60 (0,14 m).
// BAG-indeling gecontroleerd (docs/panden/herestraat-5.md): huisnummers "56" en "59" op de puien (Commons 2014),
// frontale Commons-foto's met de buren aan de randen, OSM-winkels en de foto uit 2004.
// Opschriften: echte namen in huisstijl zoals op de foto's (ONLY, Schaap + Citroen met de verticale Rolex-kast, Blokker),
// via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-5.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordhoek; westwand: zuidhoek).
// Maten: de foto's zijn met de camerapose-solver (scratchpad/herestraat-5/solve2.mjs) op de BAG-breedte
// gerectificeerd; hoogtes ± 0,3 m.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkVerticaal } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Smal BAG-gat (< 0,3 m): de hoeken liggen schuin ten opzichte van de straat, dus de richting van de buurgevel
 *  overnemen; breedte = het gat langs de gevel, anker in het midden, 0,12 m naar buiten. */
const gapStrip = (a, b, ref) => {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, off = 0.12;
  const breedte = +Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1]).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
/** Segmentboog-gat (onderkant y0, kämpfer y1, pijl rise). */
const seg = (x, w, y0, y1, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse().slice(1, -1)];
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass: '22282b', cols, frame: 0.06, ...(transom != null ? { transom, top: { cols } } : {}) });

// ════════════════════════════ oostwand ════════════════════════════

// ── Herestraat 56 (BAG 0014100010946982; ook Gelkingestraat 45): wit gepleisterde eclectische gevel, vier assen. Pui
//    wit met twee etalages en een middeningang; eerste verdieping hoge vensters met afgeronde hoeken tussen pilasters
//    met kapitelen, stucornament erboven; tweede verdieping idem; arcadefries met kleine boogjes onder een donkere,
//    zware kroonlijst. Commons 2014 (Hardscarf, frontaal van links): gezien, gerectificeerd op de BAG-breedte. De
//    RCE-omschrijving (topgevel 1557) gaat over het achterhuis aan de Munstersegang. ──
const g56 = gevel('0014100010946982', [101.8, 340.4], [104.9, 347.3]);
{
  k.node('h56-voor');
  const W = g56.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eeeeec', trim: 'f7f7f5', orn: 'dededa', frame: '2e3236', glass: '2a3034', cornice: '3b3f42' };
  const PUI = 4.85, F1 = [5.1, 7.45], F2 = [9.35, 11.4], AX = [0.95, 2.75, 4.53, 6.32].map(s), WW = 1.3, RISE = 0.25;
  const holes = AX.flatMap((x) => [seg(x, WW, F1[0], F1[1], RISE), seg(x, WW, F2[0], F2[1], RISE)]);
  k.mat('pleister').slab(rect(L, PUI, R, 13.0), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.85, top: { cols: 2 }, frame: 0.08, arched: RISE });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 10.75, top: { cols: 2 }, frame: 0.08, arched: RISE });
    k.mat('pleister');
    for (const [y0, y1] of [F1, F2]) {
      k.arch(x, y1, WW + 0.16, RISE + 0.04, 0.12, WALL - 0.01, WALL + 0.06, C.trim);
      k.block(x - WW / 2 - 0.1, y0 - 0.12, 0, x + WW / 2 + 0.1, y0, WALL + 0.08, C.trim);
      // stucornament boven het venster
      k.block(x - 0.35, y1 + RISE + 0.12, WALL - 0.01, x + 0.35, y1 + RISE + 0.45, WALL + 0.05, C.orn);
      k.block(x - 0.12, y1 + RISE + 0.45, WALL - 0.01, x + 0.12, y1 + RISE + 0.6, WALL + 0.05, C.orn);
    }
  }
  // pilasters tussen de assen (met kapiteel op kämpferhoogte)
  k.mat('pleister');
  for (const v of [0.05, 1.85, 3.64, 5.42, 7.2]) {
    const x0 = s(v) - 0.12, x1 = Math.min(R, s(v) + 0.24);
    k.block(Math.max(L, x0), PUI + 0.2, 0, x1, 8.8, WALL + 0.07, C.trim);
    k.block(Math.max(L, x0 - 0.04), F1[1] - 0.25, 0, Math.min(R, x1 + 0.04), F1[1] - 0.05, WALL + 0.12, C.orn);
    k.block(Math.max(L, x0), 9.15, 0, x1, 12.3, WALL + 0.06, C.trim);
  }
  // lijsten: boven de pui, tussen de verdiepingen
  k.block(L, PUI, 0, R, PUI + 0.2, WALL + 0.14, C.trim);
  k.ledge(L, R, 8.85, prof([[0.06, 0.1], [0.16, 0.12]]), C.trim, { ends: false });
  // arcadefries: band met kleine boogjes
  k.block(L, 12.35, 0, R, 12.45, WALL + 0.08, C.trim);
  for (let i = 0; i < 16; i++) {
    const x = L + 0.24 + i * ((W - 0.48) / 15);
    k.arch(x, 12.7, 0.3, 0.12, 0.05, WALL - 0.01, WALL + 0.05, C.orn, { n: 6 });
    k.block(x - 0.04, 12.45, WALL - 0.01, x + 0.04, 12.7, WALL + 0.05, C.orn);
  }
  // donkere kroonlijst
  k.mat('natuursteen').block(L, 12.95, -0.2, R, 13.25, WALL + 0.1, C.cornice);
  k.ledge(L, R, 13.25, prof([[0.15, 0.15], [0.35, 0.25], [0.5, 0.15]]), C.cornice, { ends: true });
  roofBack(L, R, 13.8, 14.4, 2.5, '4a4c50', { uit: 0.2 });
  // pui: wit met twee etalages en een ingang in het midden; witte letters
  k.mat('pleister');
  k.block(L, 3.3, 0, R, PUI, WALL + 0.12, C.trim);
  for (const [a, b] of [[0, 0.5], [2.35, 2.75], [4.65, 5.05], [7.0, W]]) k.block(s(a), 0, 0, s(b), 3.3, WALL + 0.12, C.trim);
  k.mat('natuursteen').block(L, 0, 0, R, 0.25, WALL + 0.14, '8a8c8e');
  shopGlass(s(0.5), s(2.35), 0.25, 3.3, 'd9d9d6', { cols: 2 });
  shopGlass(s(2.75), s(4.65), 0.02, 3.3, 'd9d9d6', { cols: 2, transom: 2.5 });
  shopGlass(s(5.05), s(7.0), 0.25, 3.3, 'd9d9d6', { cols: 2 });
  // ONLY: losse witte blokletters (Commons 2014)
  merkBord(k, 'ONLY', { x: s(3.8), y: 3.42, z: WALL + 0.12, w: 2.4, h: 0.62, bord: false, fg: 'f4f4f2', depth: 0.06 });
}

// ── Strook in het BAG-gat 56|58 (0,22 m): gevelrand van 56 (wit pleister) tot de kroonlijst. ──
const gS1 = gapStrip([104.9, 347.3], [105.1, 347.4], g56);
{
  k.node('h56-strook');
  const W = gS1.breedte, L = -W / 2, R = W / 2;
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, 13.0, WALL, 'eeeeec');
  k.mat('natuursteen').block(L - 0.02, 12.95, -0.2, R + 0.02, 13.4, WALL + 0.1, '3b3f42');
}

// ── Herestraat 58 (BAG 0014100010918581, gemeentelijk monument, Art Deco; ook Gelkingestraat 45): gemêleerde
//    baksteen (grijs, beige en rood), oranjerode kozijnen. Gefacetteerde erker op de eerste verdieping met een
//    luifelrand en een raamstrook erboven, een tweede raamstrook met golvende onderrand, een staand baksteenvlak met
//    sierstuk in de top en schouders links en rechts. Pui: grijs graniet met donkere banden. Commons 2014 (Hardscarf)
//    en 2010 (Gouwenaar): gezien, gerectificeerd op de BAG-breedte. ──
const g58 = gevel('0014100010918581', [105.1, 347.4], [108.1, 354.4]);
{
  k.node('h58-voor');
  const W = g58.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '857671', brickL: 'a2988a', red: 'c4563d', redD: 'a8462f', glass: '2c3337', granite: 'a7a9a9', band: '4b4f53', dark: '35383b', cope: 'd9dad8' };
  const PUI = 4.45, B0 = 1.5, B1 = 6.25; // erker en raamstroken tussen s = 1,5 en 6,25
  const S1 = [7.45, 8.1], S2 = [10.1, 10.6];
  // baksteen tot de schouders (12,65), middenvlak tot 13,0 met een flauwe top tot 13,4
  k.mat('baksteen').slab([[L, PUI + 0.5], [R, PUI + 0.5], [R, 12.65], [s(6.4), 12.65], [s(6.4), 13.0], [s(4.0), 13.4], [s(1.45), 13.0], [s(1.45), 12.65], [L, 12.65]], 0, WALL, C.brick,
    { holes: [rect(s(B0), S1[0], s(B1), S1[1]), rect(s(B0 + 0.05), S2[0], s(B1 - 0.05), S2[1])] });
  // lichter staand metselwerk in het middenvlak boven de tweede raamstrook
  k.block(s(1.45), 10.9, WALL - 0.01, s(6.4), 12.95, WALL + 0.01, C.brickL);
  // afdekking
  k.mat('natuursteen');
  k.block(L, 12.65, -0.1, s(1.45), 12.75, WALL + 0.04, C.cope);
  k.block(s(6.4), 12.65, -0.1, R, 12.75, WALL + 0.04, C.cope);
  k.mat('natuursteen').add([[s(1.4), 13.0, WALL + 0.04], [s(4.0), 13.42, WALL + 0.04], [s(4.0), 13.52, WALL + 0.04], [s(1.4), 13.1, WALL + 0.04]], [[0, 1, 2, 3]], C.cope);
  k.add([[s(4.0), 13.42, WALL + 0.04], [s(6.45), 13.0, WALL + 0.04], [s(6.45), 13.1, WALL + 0.04], [s(4.0), 13.52, WALL + 0.04]], [[0, 1, 2, 3]], C.cope);
  // sierstuk in de top (oranjerood) en een staand siermotief onder de bovenste raamstrook
  k.mat('pleister').block(s(3.55), 12.0, WALL - 0.01, s(4.4), 12.3, WALL + 0.06, C.red);
  k.mat('baksteen').block(s(3.85), 8.9, WALL - 0.01, s(4.15), 9.9, WALL + 0.07, 'c9bfae');
  // bovenste raamstrook met golvende onderrand
  for (let i = 0; i < 6; i++) {
    const w = (B1 - B0 - 0.1) / 6, x = s(B0 + 0.05) + w * (i + 0.5);
    k.pane(x, S2[0], S2[1], w, { colour: C.red, glass: C.glass, frame: 0.06 });
  }
  k.mat('pleister').block(s(B0 - 0.05), S2[0] - 0.18, 0, s(B1 + 0.05), S2[0], WALL + 0.08, C.red);
  k.block(s(B0 - 0.05), S2[1], 0, s(B1 + 0.05), S2[1] + 0.08, WALL + 0.05, C.red);
  // raamstrook boven de erker
  for (let i = 0; i < 6; i++) {
    const w = (B1 - B0) / 6, x = s(B0) + w * (i + 0.5);
    k.pane(x, S1[0], S1[1], w, { colour: C.red, glass: C.glass, frame: 0.07 });
  }
  // gefacetteerde erker (drie vlakken: midden recht, flanken schuin) met luifelrand
  {
    const y0 = 5.05, y1 = 7.2, d = 0.55, xa = s(B0), xb = s(2.95), xc = s(4.8), xd = s(B1);
    const zf = WALL + d, z0 = WALL;
    k.mat('schrijnwerk');
    // borstwering en bovenrand (rood)
    const faces = [[xa, z0 + 0.1, xb, zf], [xb, zf, xc, zf], [xc, zf, xd, z0 + 0.1]];
    for (const [ax, az, bx, bz] of faces) {
      k.add([[ax, y0, az], [bx, y0, bz], [bx, y0 + 0.2, bz], [ax, y0 + 0.2, az]], [[0, 1, 2, 3]], C.redD);
      k.mat('glas').add([[ax, y0 + 0.2, az - 0.03], [bx, y0 + 0.2, bz - 0.03], [bx, y1 - 0.1, bz - 0.03], [ax, y1 - 0.1, az - 0.03]], [[0, 1, 2, 3]], C.glass);
      k.mat('schrijnwerk');
      const n = 2;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        k.block(x - 0.05, y0, z - 0.06, x + 0.05, y1, z + 0.01, C.red);
      }
      k.add([[ax, y1 - 0.12, az + 0.01], [bx, y1 - 0.12, bz + 0.01], [bx, y1, bz + 0.01], [ax, y1, az + 0.01]], [[0, 1, 2, 3]], C.red);
    }
    // bodem en luifel
    k.add([[xa, y0, z0], [xd, y0, z0], [xc, y0, zf], [xb, y0, zf]], [[3, 2, 1, 0]], C.redD);
    k.add([[xa - 0.1, y1 + 0.18, z0], [xd + 0.1, y1 + 0.18, z0], [xc + 0.08, y1 + 0.12, zf + 0.15], [xb - 0.08, y1 + 0.12, zf + 0.15]], [[0, 1, 2, 3]], C.red);
    k.add([[xa - 0.1, y1, z0], [xb - 0.08, y1, zf + 0.15], [xc + 0.08, y1, zf + 0.15], [xd + 0.1, y1, z0]], [[0, 1, 2, 3]], C.redD);
    k.add([[xb - 0.08, y1, zf + 0.15], [xb - 0.08, y1 + 0.12, zf + 0.15], [xc + 0.08, y1 + 0.12, zf + 0.15], [xc + 0.08, y1, zf + 0.15]], [[0, 1, 2, 3]], C.redD);
  }
  // pui: grijs graniet met donkere banden, donkere lijst met een dunne rode rand erboven
  k.mat('schrijnwerk').block(L, PUI, 0, R, PUI + 0.5, WALL + 0.2, C.dark);
  k.mat('pleister').block(L, PUI + 0.5, 0, R, PUI + 0.56, WALL + 0.12, C.red);
  k.mat('steenplaat');
  for (const [a, b] of [[0, 0.8], [6.85, W]]) {
    k.block(s(a), 0, 0, s(b), PUI, WALL + 0.1, C.granite);
    for (let y = 0.25; y < PUI - 0.1; y += 0.32) k.block(s(a), y, WALL + 0.1, s(b), y + 0.08, WALL + 0.11, C.band);
  }
  k.block(s(0.8), 3.7, 0, s(6.85), PUI, WALL + 0.1, C.granite);
  for (let y = 3.85; y < PUI - 0.05; y += 0.3) k.block(s(0.8), y, WALL + 0.1, s(6.85), y + 0.07, WALL + 0.11, C.band);
  shopGlass(s(0.8), s(2.55), 0.05, 3.7, '6d7276', { cols: 1 });
  shopGlass(s(2.55), s(5.05), 0.02, 3.7, '6d7276', { cols: 2, transom: 3.0 });
  shopGlass(s(5.05), s(6.85), 0.05, 3.7, '6d7276', { cols: 1 });
}

// ── Strook in het BAG-gat 58|60 (0,14 m): donkere naad tussen de baksteen van 58 en 60. ──
const gS2 = gapStrip([108.1, 354.4], [108.2, 354.5], g58);
{
  k.node('h58-strook');
  const W = gS2.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L - 0.02, 4.45, 0, R + 0.02, 11.6, WALL, '5f4c49');
  k.mat('steenplaat').block(L - 0.02, 0, 0, R + 0.02, 4.45, WALL + 0.08, '2a2b2d');
}

// ── Herestraat 60 (BAG 0014100010918582, gemeentelijk monument, Neo-Barok; ook Gelkingestraat 45b): donkere
//    paarsbruine baksteen, drie assen. Eerste verdieping rondboogvensters in gele omlijstingen met pilasters en
//    kuiven; tweede verdieping rechte vensters met grijze lekdorpels; geel hoofdgestel met consoleparen en kroonlijst.
//    Pui zwart graniet met beige zonneschermen en groene letters. Commons 2014 (Hardscarf): gezien; de onderkant van
//    de foto is afgesneden, de schaal komt van de lekdorpel (4,95 m) op de foto van 58. ──
const g60 = gevel('0014100010918582', [108.2, 354.5], [111.4, 361.7]);
{
  k.node('h60-voor');
  const W = g60.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '574443', yel: 'd8b56d', yelL: 'e6cf98', frame: '2f3438', glass: '2a3034', sill: '8d8f90', black: '1f2123', awning: 'cfc3b2' };
  const PUI = 4.7, F1 = [4.98, 6.8], F2 = [8.15, 10.05], AX = [1.5, 3.72, 5.97].map(s), W1 = 1.15, W2 = 1.22;
  const holes = AX.flatMap((x) => [seg(x, W1, F1[0], F1[1], W1 / 2 * 0.6), rect(x - W2 / 2, F2[0], x + W2 / 2, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, 10.05), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], W1, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, frame: 0.07, arched: W1 / 2 * 0.6 });
    k.pane(x, F2[0], F2[1], W2, { colour: C.frame, glass: C.glass, cols: 2, rows: 3, transom: 9.55, top: { cols: 2 }, frame: 0.07 });
    k.mat('natuursteen').block(x - W2 / 2 - 0.12, F2[0] - 0.12, 0, x + W2 / 2 + 0.12, F2[0], WALL + 0.07, C.sill);
    // gele omlijsting: pilasters, kapitelen, boog en kuif
    k.mat('pleister');
    for (const [a, b] of [[x - W1 / 2 - 0.24, x - W1 / 2 - 0.02], [x + W1 / 2 + 0.02, x + W1 / 2 + 0.24]]) {
      k.block(a, F1[0], 0, b, 6.85, WALL + 0.1, C.yel);
      k.block(a - 0.03, 6.85, 0, b + 0.03, 7.05, WALL + 0.14, C.yelL);
    }
    k.arch(x, F1[1], W1 + 0.1, W1 / 2 * 0.6 + 0.05, 0.14, WALL - 0.01, WALL + 0.08, C.yel);
    k.block(x - 0.95, 7.05, 0, x + 0.95, 7.2, WALL + 0.12, C.yel);
    k.slab([[x - 0.75, 7.2], [x + 0.75, 7.2], [x + 0.5, 7.5], [x + 0.2, 7.85], [x - 0.2, 7.85], [x - 0.5, 7.5]], WALL - 0.01, WALL + 0.1, C.yelL);
    k.block(x - 0.22, 7.25, WALL + 0.1, x + 0.22, 7.75, WALL + 0.16, C.yel);
  }
  // gele lekdorpellijst met consoleblokken boven de pui
  k.mat('pleister');
  k.block(L, PUI, 0, R, PUI + 0.22, WALL + 0.16, C.yel);
  for (const v of [0.0, 2.6, 4.9, 7.2]) k.block(s(v), PUI - 0.05, 0, Math.min(R, s(v + 0.65)), PUI + 0.32, WALL + 0.22, C.yel);
  // hoofdgestel: lisenen, fries, consoleparen en kroonlijst
  k.block(L, 10.05, 0, R, 10.5, WALL + 0.06, C.yel);
  for (const v of [0.05, 2.4, 4.6, 6.8]) {
    k.block(s(v), 10.0, 0, Math.min(R, s(v + 0.72)), 10.5, WALL + 0.1, C.yelL);
    for (const d of [0.1, 0.48]) k.block(s(v + d), 10.5, 0, s(v + d + 0.14), 10.95, WALL + 0.24, C.yelL);
  }
  k.block(L, 10.5, 0, R, 10.95, WALL + 0.04, C.yel);
  k.ledge(L, R, 10.95, prof([[0.12, 0.15], [0.3, 0.2], [0.45, 0.25]]), C.yelL, { ends: true });
  roofBack(L, R, 11.5, 11.9, 2.0, '4d4f52', { uit: 0.1 });
  // pui: zwart graniet, beige zonneschermen, groene letters, vitrines en een diepe ingang
  k.mat('steenplaat');
  k.block(L, 3.4, 0, R, PUI, WALL + 0.12, C.black);
  for (const [a, b] of [[0, 0.65], [2.5, 2.6], [5.15, 5.25], [7.1, W]]) k.block(s(a), 0, 0, s(b), 3.4, WALL + 0.12, C.black);
  shopGlass(s(0.65), s(2.5), 0.6, 2.25, '161718', { cols: 2 });
  shopGlass(s(5.25), s(7.1), 0.6, 2.25, '161718', { cols: 2 });
  k.block(s(0.65), 0, 0, s(2.5), 0.6, WALL + 0.06, C.black);
  k.block(s(5.25), 0, 0, s(7.1), 0.6, WALL + 0.06, C.black);
  k.block(s(0.65), 2.25, 0, s(2.5), 3.4, WALL + 0.06, C.black);
  k.block(s(5.25), 2.25, 0, s(7.1), 3.4, WALL + 0.06, C.black);
  shopGlass(s(2.6), s(5.15), 0.02, 3.0, '2a2b2d', { cols: 2, z: WALL - 0.08 });
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.25, 2.7], [2.7, 5.15], [5.15, W]]) {
    const x0 = s(a), x1 = Math.min(R, s(b));
    k.add([[x0, 3.3, WALL + 0.12], [x1, 3.3, WALL + 0.12], [x1, 2.75, WALL + 1.1], [x0, 2.75, WALL + 1.1]], [[0, 1, 2, 3]], C.awning);
    k.add([[x0, 2.75, WALL + 1.1], [x1, 2.75, WALL + 1.1], [x1, 2.6, WALL + 1.12], [x0, 2.6, WALL + 1.12]], [[0, 1, 2, 3]], C.awning);
  }
  // SCHAAP + CITROEN in groene lichtletters op het zwarte graniet; links de verticale gele Rolex-kast (Commons 2014)
  merkBord(k, 'Schaap en Citroen', { x: s(3.9), y: 3.78, z: WALL + 0.12, w: 3.2, h: 0.3, tekst: 'SCHAAP+CITROEN', bord: false, depth: 0.02 });
  merkVerticaal(k, 'Rolex', { x: s(0.3), y: PUI + 0.55, z: WALL, w: 0.3, h: 1.9, bg: 'e3b23c', fg: '1f5a3a', font: 'playfair' });
}

// ════════════════════════════ westwand ════════════════════════════

// ── Herestraat 59 (BAG 0014100010948960, gemeentelijk monument): crème gepleisterde lijstgevel, drie assen met
//    olijfgroene verticale panelen om de vensters, wit stucornament tussen de vensters, kroonlijst op modillons,
//    rood pannen schilddak erachter. Pui: roodbruin gepolijst graniet, grijze luifelkast, oranje bordkast met BLOKKER,
//    witte fascia; verticaal BLOKKER-lichtbord op de gevel. Aan de noordkant (s 7,75–9,4) een donkere gangdeur in de BAG-gevel. Commons
//    2014 (Hardscarf, huisnummer "59" op de pui): gezien, gerectificeerd op de BAG-breedte. ──
const g59 = gevel('0014100010948960', [90.6, 347.6], [86.9, 339.0]);
{
  k.node('h59-voor');
  const W = g59.breedte, L = -W / 2, s = (v) => L + v, FW = 7.75, R = s(FW);
  const C = { wall: 'e5e0cf', olive: '7a7547', orn: 'f2efe4', frame: 'f2f1ec', glass: '2a3034', granite: '7a4943', grey: '7d878d', white: 'e9eaea', orange: 'e4572a', door: '2e3134' };
  const PUI = 4.7, F1 = [5.1, 6.8], F2 = [7.45, 8.35], AX = [1.7, 3.6, 5.55].map(s), WW = 1.15, RISE = 0.18, CB = 8.85, CT = 9.6;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), seg(x, WW, F2[0], F2[1], RISE)]);
  k.mat('pleister').slab(rect(L, PUI, R, CB), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    // olijfgroen paneel om beide vensters met een boog over het bovenste
    k.mat('pleister').slab([[x - 0.75, F1[0] - 0.05], [x + 0.75, F1[0] - 0.05], ...k.roundTop(x, F2[1] + 0.05, 1.5, { rise: RISE + 0.12 }).reverse().slice(1, -1)], WALL - 0.005, WALL + 0.015, C.olive,
      { holes: [rect(x - WW / 2 - 0.08, F1[0], x + WW / 2 + 0.08, F1[1] + 0.08), seg(x, WW + 0.16, F2[0] - 0.08, F2[1], RISE + 0.06)] });
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.25, top: { cols: 2 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08, arched: RISE });
    k.mat('pleister').block(x - WW / 2 - 0.1, F1[0] - 0.12, 0, x + WW / 2 + 0.1, F1[0], WALL + 0.07, C.orn);
    k.block(x - 0.45, 7.0, WALL + 0.015, x + 0.45, 7.25, WALL + 0.04, C.orn);
    // hekjes voor de vensters
    k.mat('ijzer').block(x - WW / 2 + 0.05, 5.35, WALL + 0.05, x + WW / 2 - 0.05, 5.38, WALL + 0.08, 'd8d8d4');
  }
  // kroonlijst met modillons
  k.mat('pleister');
  k.block(L, CB - 0.3, 0, R, CB, WALL + 0.05, C.orn);
  for (let i = 0; i < 5; i++) { const x = L + 0.35 + i * ((FW - 0.7) / 4); k.block(x - 0.15, CB, 0, x + 0.15, CB + 0.3, WALL + 0.3, C.orn); }
  k.block(L, CB, 0, R, CB + 0.3, WALL + 0.06, C.wall);
  k.ledge(L, R, CB + 0.3, prof([[0.15, 0.12], [0.4, 0.18], [0.5, 0.15]]), C.orn, { ends: true });
  // schilddak (rood) achter de lijst
  k.mat('dak').add([[L + 0.6, CT, -0.2], [R - 0.6, CT, -0.2], [R - 2.6, 11.9, -2.4], [L + 2.6, 11.9, -2.4]], [[0, 1, 2, 3]], '8a4a3a');
  // pui: granieten penanten en band, witte fascia, grijze luifelkast, oranje bordkast
  k.mat('steenplaat');
  k.block(L, 3.55, 0, R, PUI, WALL + 0.12, C.granite);
  k.block(L, 0, 0, s(0.5), 3.55, WALL + 0.12, C.granite);
  k.block(R - 0.45, 0, 0, R, 3.55, WALL + 0.12, C.granite);
  k.mat('pleister').block(s(0.5), 2.75, 0, R - 0.45, 3.55, WALL + 0.06, C.white);
  k.mat('schrijnwerk').block(s(0.55), 2.3, WALL + 0.06, s(5.1), 2.75, WALL + 0.9, C.grey);
  k.block(s(5.1), 2.15, WALL + 0.06, R - 0.15, 2.75, WALL + 0.9, C.orange);
  // BLOKKER: witte blokletters op de oranje bordkast, plus het verticale lichtbord links op de gevel (Commons 2014)
  merkBord(k, 'Blokker', { x: (s(5.1) + R - 0.15) / 2, y: 2.2, z: WALL + 0.9, w: R - 0.15 - s(5.1), h: 0.5, tekst: 'BLOKKER', bord: false, frac: 0.8, depth: 0.02 });
  merkVerticaal(k, 'Blokker', { x: L + 0.3, y: 5.0, z: WALL, w: 0.36, h: 3.9, tekst: 'BLOKKER' });
  shopGlass(s(0.7), s(4.3), 0.1, 2.25, 'b9bdbf', { cols: 3 });
  shopGlass(s(4.3), R - 0.45, 0.02, 2.25, '8d9295', { cols: 2 });
  // gangdeur aan de noordkant (in de BAG-gevel), donker metaal
  k.mat('ijzer').block(R, 0, 0, s(W), 3.2, WALL - 0.02, C.door);
  k.mat('baksteen').block(R, 3.2, 0, s(W), CB, WALL - 0.04, '4d3d36');
}

// ── Herestraat 61 (BAG 0014100010955990, 1963): lichtgrijze, geaderde marmerplaten met liggende raamstroken; de
//    borstweringen van de vensters met ronde ringen. Lingeriewinkel met zwarte pui. Alleen de noordrand op de foto's
//    van 59 (Commons 2014) en klein op de foto uit 2004: grotendeels geschat (assen, hoogtes). ──
const g61 = gevel('0014100010955990', [93.7, 354.4], [90.6, 347.6]);
{
  k.node('h61-voor');
  const W = g61.breedte, L = -W / 2, R = W / 2;
  const C = { panel: 'c9cbcb', panelD: 'b0b2b3', frame: '585c60', glass: '2b3238', black: '1d1f21', ring: 'd3d5d6', pink: 'e8c9cf' };
  const PUI = 4.2, TOP = 9.9, ROWS = [[4.75, 6.25], [6.85, 8.35]];
  k.mat('steenplaat').slab(rect(L, PUI, R, TOP), 0, WALL, C.panel, { holes: ROWS.map(([y0, y1]) => rect(L + 0.6, y0, R - 0.6, y1)) });
  for (const [y0, y1] of ROWS) {
    k.pane(0, y0, y1, W - 1.2, { colour: C.frame, glass: C.glass, cols: 4, panel: y0 + 0.55, panelColour: C.frame, frame: 0.06 });
    // ringen in de borstwering
    k.mat('ijzer');
    for (let i = 0; i < 8; i++) {
      const x = L + 0.9 + i * ((W - 1.8) / 7);
      k.arch(x, y0 + 0.3, 0.42, 0.2, 0.04, WALL - 0.02, WALL + 0.0, C.ring, { n: 8 });
    }
    k.mat('steenplaat').block(L + 0.5, y0 - 0.1, 0, R - 0.5, y0, WALL + 0.05, C.panelD);
  }
  // plaatvoegen
  k.mat('steenplaat');
  for (const v of [-W / 4, 0, W / 4]) k.block(v - 0.01, 8.5, WALL, v + 0.01, TOP, WALL + 0.005, C.panelD);
  k.mat('ijzer').block(L, TOP, -0.1, R, TOP + 0.12, WALL + 0.04, '9a9c9e');
  // pui: zwart met etalages, roze accent in de etalage
  k.mat('steenplaat');
  k.block(L, 3.4, 0, R, PUI, WALL + 0.1, C.black);
  k.block(L, 0, 0, L + 0.3, 3.4, WALL + 0.1, C.black);
  k.block(R - 0.3, 0, 0, R, 3.4, WALL + 0.1, C.black);
  shopGlass(L + 0.3, R - 0.3, 0.02, 3.4, '1d1f21', { cols: 3, transom: 2.7 });
  k.mat('schrijnwerk').block(L + 0.5, 3.55, WALL + 0.1, L + 2.6, 4.0, WALL + 0.14, C.pink);
}

// ── Herestraat 63 (BAG 0014100010906596, gemeentelijk monument, 1915, Eclecticisme): rode baksteen met witte
//    natuurstenen banden en blokken langs de penanten, drie assen, rondbogen op de bovenste laag, kroonlijst met een
//    opgetrokken middenstuk. Alleen schuin en klein op Commons 2004 (Fruggo): kleur en indeling gezien, maten
//    grotendeels geschat (3D BAG 10,6 m). ──
const g63 = gevel('0014100010906596', [97.1, 361.6], [93.7, 354.4]);
{
  k.node('h63-voor');
  const W = g63.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '9a4538', stone: 'e8e2d4', frame: 'f0eee6', glass: '2a3034', black: '25272a', roof: '4a4c50' };
  const PUI = 4.4, F1 = [5.1, 7.3], F2 = [8.0, 9.9], AX = [1.45, 3.98, 6.5].map(s), WW = 1.3, RISE = 0.65;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), seg(x, WW, F2[0], F2[1] - RISE, RISE)]);
  k.mat('baksteen').slab(rect(L, PUI, R, 11.0), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.7, top: { cols: 2 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1] - RISE, WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08, arched: RISE });
    k.mat('natuursteen');
    k.block(x - WW / 2 - 0.1, F1[0] - 0.14, 0, x + WW / 2 + 0.1, F1[0], WALL + 0.07, C.stone);
    k.block(x - WW / 2 - 0.1, F1[1], 0, x + WW / 2 + 0.1, F1[1] + 0.25, WALL + 0.06, C.stone);
    k.arch(x, F2[1] - RISE, WW + 0.1, RISE + 0.05, 0.18, WALL - 0.01, WALL + 0.06, C.stone);
    k.block(x - WW / 2 - 0.1, F2[0] - 0.14, 0, x + WW / 2 + 0.1, F2[0], WALL + 0.07, C.stone);
  }
  // witte banden en blokken langs de penanten (speklagen)
  k.mat('natuursteen');
  for (let y = PUI + 0.3; y < 10.6; y += 0.7) {
    for (const v of [0, 2.55, 5.1, W - 0.55]) k.block(s(v), y, 0, Math.min(R, s(v + 0.55)), y + 0.28, WALL + 0.04, C.stone);
  }
  k.block(L, 7.65, 0, R, 7.8, WALL + 0.06, C.stone);
  k.block(L, 10.4, 0, R, 10.7, WALL + 0.06, C.stone);
  k.ledge(L, R, 10.95, prof([[0.1, 0.12], [0.3, 0.18]]), C.stone, { ends: true });
  // opgetrokken middenstuk met een rond venstertje
  k.mat('baksteen').slab([[s(2.9), 11.0], [s(5.05), 11.0], [s(5.05), 11.9], [s(3.98), 12.5], [s(2.9), 11.9]], 0, WALL, C.brick, { holes: [rect(s(3.7), 11.25, s(4.26), 11.8)] });
  k.pane(s(3.98), 11.25, 11.8, 0.56, { colour: C.frame, glass: C.glass, frame: 0.05 });
  k.mat('natuursteen').block(s(2.85), 11.9, -0.05, s(5.1), 12.0, WALL + 0.06, C.stone);
  roofBack(L, R, 11.3, 12.4, 3.0, C.roof, { uit: 0.15 });
  // pui: donker met etalages
  k.mat('steenplaat');
  k.block(L, 3.6, 0, R, PUI, WALL + 0.12, C.black);
  for (const [a, b] of [[0, 0.35], [W - 0.35, W]]) k.block(s(a), 0, 0, s(b), 3.6, WALL + 0.12, C.black);
  shopGlass(s(0.35), s(W - 0.35), 0.02, 3.6, '2a2c2f', { cols: 4, transom: 2.9 });
}

save('herestraat-5', k, [
  { knoop: 'h56-voor', bag: '0014100010946982', gevel: g56 },
  { knoop: 'h56-strook', bag: '0014100010946982', gevel: gS1 },
  { knoop: 'h58-voor', bag: '0014100010918581', gevel: g58 },
  { knoop: 'h58-strook', bag: '0014100010918581', gevel: gS2 },
  { knoop: 'h60-voor', bag: '0014100010918582', gevel: g60 },
  { knoop: 'h59-voor', bag: '0014100010948960', gevel: g59 },
  { knoop: 'h61-voor', bag: '0014100010955990', gevel: g61 },
  { knoop: 'h63-voor', bag: '0014100010906596', gevel: g63 },
], { bron: 'docs/panden/herestraat-5.md', append: true });
for (const [n, g] of Object.entries({ g56, gS1, g58, gS2, g60, g59, g61, g63 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
