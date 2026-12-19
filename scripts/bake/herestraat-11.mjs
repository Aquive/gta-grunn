// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 11 (noordelijk deel, vlak bij de Grote Markt).
// Westwand van zuid naar noord: 15 (eclectische pleistergevel, twee assen, mansarde met dakkapel), 13 (vroeg-17e-eeuwse
// baksteengevel met natuurstenen speklagen, ontlastingsbogen, muurankers en een afgeknotte top; rijksmonument) en 11
// (witgeschilderde baksteen, drie assen, kroonlijst). Oostwand van noord naar zuid: 12 (eclectische pleistergevel met
// okerkleurige omlijstingen en vergulde kuiven, drie bouwlagen boven een stenen pui), een strook in het BAG-gat 12|14
// en 14 (donkere baksteen met witte erkers over twee lagen; grotendeels geschat).
// Zie docs/panden/herestraat-11.md.
// Opschriften: echte namen in huisstijl (The Body Shop, pieces en free record shop.nl zoals op de foto's van 2014;
// GrandOptical en VILA volgens OSM), via scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-11.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek).
// Maten: de Commons-foto's van 2014 (Hardscarf) zijn verticaal perspectiefgecorrigeerd en met vier gevelhoeken
// gerectificeerd; horizontaal op de BAG-breedte, verticaal met een factor uit de 3D BAG (13: top = nok 13,8 m → 0,93;
// 15: plat dak 12,8 m → 0,915; 12: pui-bovenkant 5,0 m, geen eenduidig 3D-BAG-anker). Zie de doc.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Smal BAG-gat (< 0,4 m): richting van de buurgevel, breedte = het gat langs de gevel, anker in het midden. */
const gapStrip = (a, b, ref) => {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, off = 0.12;
  const breedte = +Math.max(0.2, Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1])).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06, glass = '22282b' } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: { cols } } : {}) });
/** Muuranker: verticale staaf met een krul boven en onder (zwart ijzer). */
const anchor = (x, y0, y1) => {
  k.mat('ijzer');
  k.block(x - 0.025, y0, WALL, x + 0.025, y1, WALL + 0.035, '1e1e1e');
  for (const y of [y0, y1]) k.block(x - 0.09, y - 0.02, WALL, x + 0.09, y + 0.02, WALL + 0.03, '1e1e1e');
  k.block(x - 0.06, (y0 + y1) / 2 - 0.02, WALL, x + 0.06, (y0 + y1) / 2 + 0.02, WALL + 0.03, '1e1e1e');
};

// ── Herestraat 15 (BAG 0014100010941703; gemeentelijk monument, eclectisch): crèmewit gepleisterde gevel met
//    horizontale voegen, twee assen met geprofileerde omlijstingen, consoles en een kuif boven elk venster;
//    kroonlijst op consoles, leien mansarde met een witte dakkapel. Donkergroene pui met witte letters THE BODY SHOP.
//    Commons 2014 frontaal (perspectiefgecorrigeerd) en 2010 (rand): gezien. Bovenkant mansarde = 3D BAG 12,8 m. ──
const g15 = gevel('0014100010941703', [26.9, 203.8], [25.3, 200.6]);
{
  k.node('h15-voor');
  const W = g15.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'ebe6da', trim: 'f1eee6', orn: 'd9d4c8', frame: 'f3f1ec', glass: '2a3034', green: '1d3b2d', slate: '4b4f55', grey: '6d7175' };
  // maten (128,5 px/m horizontaal, 140,5 px/m verticaal): pui tot 4,93 (glas tot 3,84); vensters 1e 5,15–7,45
  // (tussendorpel 6,8), 2e 8,35–10,62; assen 0,53–1,56 en 2,24–3,24; kroonlijst 11,45–11,85; mansarde tot 12,85.
  const PUI = 4.93, F1 = [5.15, 7.45], F2 = [8.35, 10.62], CORN = 11.45, TOP = 11.85, ROOF = 12.85;
  const AX = [[0.53, 1.56], [2.24, 3.24]];
  const holes = AX.flatMap(([a, b]) => [rect(s(a), F1[0], s(b), F1[1]), rect(s(a), F2[0], s(b), F2[1])]);
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.wall, { holes });
  // horizontale voegen in het pleisterwerk
  for (let y = PUI + 0.45; y < CORN - 0.2; y += 0.42) k.block(L, y, WALL, R, y + 0.015, WALL + 0.005, 'd6d0c3');
  for (const [a, b] of AX) {
    const x = s((a + b) / 2), w = b - a;
    k.pane(x, F1[0], F1[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 6.8, top: { cols: 2 }, frame: 0.07 });
    k.pane(x, F2[0], F2[1], w, { colour: C.frame, glass: C.glass, cols: 2, transom: 10.0, top: { cols: 2 }, frame: 0.07 });
    k.mat('pleister');
    for (const F of [F1, F2]) {
      // geprofileerde omlijsting, consoles naast de bovendorpel, kuif erboven, lekdorpel
      k.block(s(a) - 0.12, F[0], WALL - 0.01, s(a), F[1] + 0.12, WALL + 0.06, C.trim);
      k.block(s(b), F[0], WALL - 0.01, s(b) + 0.12, F[1] + 0.12, WALL + 0.06, C.trim);
      k.block(s(a) - 0.12, F[1], WALL - 0.01, s(b) + 0.12, F[1] + 0.12, WALL + 0.06, C.trim);
      k.block(s(a) - 0.2, F[1] - 0.45, WALL + 0.02, s(a) - 0.1, F[1] + 0.05, WALL + 0.1, C.orn);
      k.block(s(b) + 0.1, F[1] - 0.45, WALL + 0.02, s(b) + 0.2, F[1] + 0.05, WALL + 0.1, C.orn);
      k.block(x - 0.18, F[1] + 0.12, WALL, x + 0.18, F[1] + 0.42, WALL + 0.1, C.orn);
      k.block(x - 0.1, F[1] + 0.42, WALL, x + 0.1, F[1] + 0.5, WALL + 0.08, C.orn);
      k.block(s(a) - 0.16, F[0] - 0.09, 0, s(b) + 0.16, F[0], WALL + 0.08, C.trim);
    }
  }
  // kroonlijst met consoles aan de uiteinden
  k.ledge(L, R, CORN - 0.25, prof([[0.03, 0.06], [0.06, 0.12]]), C.trim, { ends: true });
  k.ledge(L - 0.04, R + 0.04, CORN, prof([[0.05, 0.08], [0.14, 0.2], [0.28, 0.4]]), C.trim, { ends: true });
  for (const v of [0.12, W - 0.12]) k.block(s(v) - 0.1, CORN - 0.95, WALL, s(v) + 0.1, CORN, WALL + 0.22, C.orn);
  // leien mansarde (steil) met witte dakkapel
  k.mat('dak').add([[L, TOP, WALL + 0.25], [R, TOP, WALL + 0.25], [R, ROOF, -0.9], [L, ROOF, -0.9]], [[0, 1, 2, 3]], C.slate);
  roofBack(L, R, ROOF, ROOF + 0.05, 4.0, C.slate, { uit: -1.0 });
  const DX = [0.97, 2.1], DY = [11.65, 13.2];
  k.mat('pleister');
  k.block(s(DX[0]), DY[0], -0.6, s(DX[1]), DY[1] - 0.3, WALL + 0.1, C.trim);
  k.slab([[s(DX[0]) - 0.1, DY[1] - 0.3], [s(DX[1]) + 0.1, DY[1] - 0.3], [s((DX[0] + DX[1]) / 2), DY[1] + 0.05]], -0.6, WALL + 0.15, C.trim);
  k.pane(s((DX[0] + DX[1]) / 2), 11.8, 12.65, 0.72, { colour: C.frame, glass: C.glass, cols: 2, transom: 12.35, top: { cols: 2 }, frame: 0.06, z: WALL + 0.06 });
  // groene pui: penanten, fascia met witte letters, glas met de deur rechts van het midden
  k.mat('steenplaat');
  k.block(L, 0, 0, s(0.35), PUI, WALL + 0.14, C.green);
  k.block(s(W - 0.33), 0, 0, R, PUI, WALL + 0.14, C.green);
  k.block(L, 3.84, 0, R, PUI, WALL + 0.14, C.green);
  k.block(s(W - 0.2), 0, WALL + 0.14, R + 0.04, 0.6, WALL + 0.2, C.grey);
  merkBord(k, 'The Body Shop', { x: 0, y: 4.02, z: WALL + 0.14, w: 2.6, h: 0.38, tekst: 'THE BODY SHOP.', bord: false, fg: 'eef2ee', font: 'archivoBlack', depth: 0.04 });
  shopGlass(s(0.35), s(1.9), 0, 3.84, '2c3a33', { cols: 1, frame: 0.05 });
  shopGlass(s(1.9), s(2.9), 0, 3.84, '2c3a33', { cols: 1, transom: 2.5, frame: 0.05 });
  shopGlass(s(2.9), s(W - 0.33), 0, 3.84, '2c3a33', { cols: 1, frame: 0.05 });
}

// ── Herestraat 13 (BAG 0014100010906544, ook Vismarkt 6a-1; rijksmonument 18497): vroeg-17e-eeuwse rode
//    baksteengevel met lichte natuurstenen speklagen, ontlastingsbogen met siersteentjes boven de vensters,
//    muurankers, drie kruisvensters (crème kozijnen) op de verdieping, één venster in de top; afgeknotte top met een
//    witte gelijst afgedekte kop. Hoge pui met houten omlijsting en donkere glazen fascia met 'pieces ACCESSORIES'.
//    Commons 2014 (schuin, verticaal gecorrigeerd; gerectificeerd) en 2010: gezien. ──
const g13 = gevel('0014100010906544', [25.3, 200.6], [23.0, 195.5]);
{
  k.node('h13-voor');
  const W = g13.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '763a2c', band: 'cfc6b2', frame: 'e8dcb6', glass: '2a3034', white: 'eeede7', wood: '35261c', dark: '141618', steel: '9aa0a3' }; // ronde 2: baksteen donkerder/bruiner, fascia zwarter
  // maten (rectificatie × 0,93): pui tot 5,63 (fascia 3,44–5,35); vensters 6,16–8,81 (tussendorpel 7,8);
  // ontlastingsbogen tot 9,35; speklaag 9,72–9,95; topvenster 9,86–12,1 (tussendorpel 11,2); schouder links 11,6,
  // rechts 11,25 (schuin oplopend tot 12,6); witte kop 12,6–13,15, afdekking tot 13,7.
  const PUI = 5.63, F1 = [6.16, 8.81], T1 = 7.8, FT = [9.86, 12.1];
  const AX = [[0.35, 1.62], [2.2, 3.43], [3.97, 5.2]], TX = [2.33, 3.6];
  const outline = [[L, PUI], [R, PUI], [R, 11.25], [s(5.0), 12.6], [s(0.75), 12.6], [s(0.6), 12.6], [s(0.6), 11.6], [L, 11.6]];
  const holes = [...AX.map(([a, b]) => rect(s(a), F1[0], s(b), F1[1])), rect(s(TX[0]), FT[0], s(TX[1]), FT[1])];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes });
  for (const [a, b] of AX) k.pane(s((a + b) / 2), F1[0], F1[1], b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: T1, top: { cols: 2 }, frame: 0.08 });
  k.pane(s((TX[0] + TX[1]) / 2), FT[0], FT[1], TX[1] - TX[0], { colour: C.frame, glass: C.glass, cols: 2, transom: 11.2, top: { cols: 2 }, frame: 0.08 });
  // natuurstenen speklagen (licht, iets voor het metselwerk), lekdorpels
  k.mat('natuursteen');
  // [y0, y1, van, tot, vensters die de band onderbreekt]
  const BANDS = [[5.95, 6.08, 0, W, []], [7.75, 7.85, 0, W, AX], [9.72, 9.95, 0, W, []], [10.6, 10.7, 0.6, W - 0.3, [TX]], [11.45, 11.55, 0.6, W - 0.15, [TX]]];
  for (const [y0, y1, p0, q0, cut] of BANDS) {
    let segs = [[p0, q0]];
    for (const [a, b] of cut) segs = segs.flatMap(([p, q]) => [[p, Math.min(q, a - 0.02)], [Math.max(p, b + 0.02), q]]);
    for (const [p, q] of segs) if (q - p > 0.05) k.block(s(p), y0, WALL, s(q), y1, WALL + 0.015, C.band);
  }
  for (const [a, b] of AX) {
    k.block(s(a) - 0.06, F1[0] - 0.08, 0, s(b) + 0.06, F1[0], WALL + 0.05, C.band);
    // ontlastingsboog met siersteentjes
    k.mat('baksteen').arch(s((a + b) / 2), F1[1] + 0.05, b - a + 0.2, 0.45, 0.14, WALL, WALL + 0.02, '7a3c2e', { n: 8 });
    k.mat('natuursteen');
    for (let i = 0; i <= 4; i++) { const t = -1 + (2 * i) / 4, xx = s((a + b) / 2) + t * ((b - a) / 2 + 0.05), yy = F1[1] + 0.12 + 0.42 * Math.sqrt(Math.max(0, 1 - t * t)); k.block(xx - 0.06, yy - 0.06, WALL, xx + 0.06, yy + 0.06, WALL + 0.025, C.band); }
  }
  k.block(s(TX[0]) - 0.06, FT[0] - 0.08, 0, s(TX[1]) + 0.06, FT[0], WALL + 0.05, C.band);
  // blinde ontlastingsbogen naast het topvenster
  k.mat('baksteen');
  for (const c of [1.45, 4.4]) k.arch(s(c), 10.75, 0.85, 0.35, 0.12, WALL, WALL + 0.02, '7a3c2e', { n: 6 });
  // muurankers
  for (const v of [0.2, 1.95, 3.7, 5.35]) anchor(s(v), 8.4, 9.4);
  for (const v of [1.2, 3.95]) anchor(s(v), 11.4, 12.35);
  // witte kop (fries) met kroonlijst en afdekking
  k.mat('pleister');
  k.block(s(0.75), 12.6, 0, s(5.0), 13.15, WALL + 0.06, C.white);
  k.ledge(s(0.7), s(5.05), 12.6, prof([[0.04, 0.05], [0.08, 0.1]]), C.white, { ends: true });
  k.ledge(s(0.65), s(5.1), 13.15, prof([[0.05, 0.08], [0.12, 0.18], [0.22, 0.32]]), C.white, { ends: true });
  k.block(s(0.75), 13.47, -0.3, s(5.0), 13.7, WALL + 0.1, C.white);
  k.mat('dak');
  k.slab([[s(5.0), 12.6], [R, 11.25], [R, 11.42], [s(5.0), 12.77]], -0.3, WALL + 0.06, 'd8d6cf');
  k.block(L, 11.6, -0.3, s(0.6), 11.72, WALL + 0.06, 'd8d6cf');
  roofBack(s(0.75), s(5.0), 13.47, 13.8, 6.0, '50504c', { uit: -0.3 });
  // pui: bakstenen penanten, houten omlijsting, donkere glazen fascia, terugliggend glas met de ingang in het midden
  k.mat('baksteen');
  k.block(L, 0, 0, s(0.2), PUI, WALL, C.brick);
  k.block(s(5.4), 0, 0, R, PUI, WALL, C.brick);
  k.mat('schrijnwerk');
  k.block(s(0.2), 0, 0, s(0.38), PUI, WALL + 0.06, C.wood);
  k.block(s(5.22), 0, 0, s(5.4), PUI, WALL + 0.06, C.wood);
  k.block(s(0.2), PUI - 0.28, 0, s(5.4), PUI, WALL + 0.08, C.wood);
  k.mat('ijzer');
  k.block(s(0.12), 0, WALL + 0.06, s(0.2), PUI + 0.05, WALL + 0.1, C.steel);
  k.block(s(5.4), 0, WALL + 0.06, s(5.48), PUI + 0.05, WALL + 0.1, C.steel);
  k.block(s(0.12), PUI, WALL + 0.06, s(5.48), PUI + 0.06, WALL + 0.12, C.steel);
  // ronde 3: donkere glazen fascia als vlakke plaat (als glas toonde de kamer-shader er een bruine ruimte achter)
  k.mat('steenplaat').block(s(0.38), 3.44, WALL - 0.06, s(5.22), PUI - 0.28, WALL - 0.02, C.dark);
  merkBord(k, 'Pieces', { x: s(2.85), y: 4.1, z: WALL - 0.02, w: 1.6, h: 0.32, tekst: 'pieces', bord: false, fg: 'f2f2ee', font: 'varela', depth: 0.03 });
  k.mat('neon');
  letters(k, 'ACCESSORIES', s(2.85), 3.98, WALL - 0.02, 0.8, 0.07, { font: 'archivo', colour: 'f2f2ee', depth: 0.01 });
  shopGlass(s(0.38), s(2.0), 0, 3.44, '2e3134', { cols: 1, frame: 0.05 });
  shopGlass(s(2.0), s(3.4), 0, 3.44, '2e3134', { cols: 2, frame: 0.05, z: WALL - 0.3 });
  shopGlass(s(3.4), s(5.22), 0, 3.44, '2e3134', { cols: 1, frame: 0.05 });
}

// ── Herestraat 11 (BAG 0014100010927653; gemeentelijk monument): witgeschilderde baksteen, drie assen met eenvoudige
//    vensters in een pleisteromlijsting, witte kroonlijst met fries, leien dak (3D BAG goot 12,15, nok 14,4).
//    Pui: witte pleisterbalk met fascia, antraciet kozijnen, glas links en rechts, deur in het midden, letters
//    GrandOptical (OSM). Linkerdeel gezien (rand van de foto van 13, 2014; 2019 en 2023 schuin), rechterdeel geschat. ──
const g11 = gevel('0014100010927653', [23.0, 195.5], [20.9, 191.3]);
{
  k.node('h11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eeece6', trim: 'f4f3ef', frame: 'f2f2ee', glass: '2a3034', anth: '3c4044', grey: '8c8f90', slate: '4a4e52' };
  // maten (rectificatie van de foto van 13, × 0,93): glas tot 3,16; witte fascia 3,16–4,14, grijze lijst 4,2;
  // vensters 1e 4,5–6,8, 2e 7,15–9,0, 3e 9,5–11,1 (alleen de middelste as, met hekje); kroonlijst 11,45–12,45
  const PUI = 4.25, CORN = 11.45, TOP = 12.45;
  const AX = [0.75, 2.05, 3.35], WW = 0.68;
  const FL = [[4.5, 6.8], [7.15, 9.0]], F3 = [9.5, 11.1];
  const holes = [...AX.flatMap((c) => FL.map(([a, b]) => rect(s(c - WW / 2), a, s(c + WW / 2), b))), rect(s(AX[1] - WW / 2), F3[0], s(AX[1] + WW / 2), F3[1])];
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.wall, { holes });
  const win = (c, a, b) => {
    k.pane(s(c), a, b, WW, { colour: C.frame, glass: C.glass, cols: 1, rail: (a + b) / 2 + 0.1, frame: 0.07 });
    k.mat('pleister');
    k.block(s(c - WW / 2) - 0.1, a, WALL - 0.01, s(c - WW / 2), b + 0.1, WALL + 0.05, C.trim);
    k.block(s(c + WW / 2), a, WALL - 0.01, s(c + WW / 2) + 0.1, b + 0.1, WALL + 0.05, C.trim);
    k.block(s(c - WW / 2) - 0.1, b, WALL - 0.01, s(c + WW / 2) + 0.1, b + 0.12, WALL + 0.07, C.trim);
    k.block(s(c - WW / 2) - 0.13, a - 0.07, 0, s(c + WW / 2) + 0.13, a, WALL + 0.07, C.trim);
  };
  for (const c of AX) for (const [a, b] of FL) win(c, a, b);
  win(AX[1], F3[0], F3[1]);
  k.mat('ijzer');
  k.block(s(AX[1] - 0.38), F3[0] + 0.85, WALL + 0.06, s(AX[1] + 0.38), F3[0] + 0.89, WALL + 0.1, '1f1f1f');
  for (let v = -0.36; v <= 0.37; v += 0.12) k.block(s(AX[1] + v) - 0.01, F3[0], WALL + 0.06, s(AX[1] + v) + 0.01, F3[0] + 0.87, WALL + 0.09, '1f1f1f');
  // smalle pleisterlisenen aan de randen, kroonlijst met fries
  k.mat('pleister');
  k.block(L, PUI, 0, s(0.22), CORN, WALL + 0.04, C.trim);
  k.block(s(W - 0.22), PUI, 0, R, CORN, WALL + 0.04, C.trim);
  k.block(L, CORN, 0, R, TOP - 0.3, WALL + 0.05, C.trim);
  k.ledge(L, R, CORN + 0.45, prof([[0.03, 0.04], [0.06, 0.08]]), C.trim, { ends: true });
  k.ledge(L - 0.04, R + 0.04, TOP - 0.3, prof([[0.05, 0.08], [0.13, 0.18], [0.26, 0.3]]), C.trim, { ends: true });
  roofBack(L, R, TOP, 14.4, 4.5, C.slate, { uit: 0.2 });
  // pui (ronde 2: materiaal weer pleister na roofBack)
  k.mat('pleister');
  k.block(L, 3.16, 0, R, PUI - 0.08, WALL + 0.12, C.trim);
  k.block(L - 0.02, PUI - 0.1, 0, R + 0.02, PUI, WALL + 0.18, C.grey);
  k.block(L, 0, 0, s(0.3), 3.16, WALL + 0.12, C.trim);
  k.block(s(W - 0.55), 0, 0, R, 3.16, WALL + 0.12, C.trim);
  k.mat('steenplaat').block(s(1.4), 3.45, WALL + 0.12, s(2.2), 3.95, WALL + 0.16, '1e2124');
  merkBord(k, 'GrandOptical', { x: s(3.4), y: 3.45, z: WALL + 0.12, w: 2.0, h: 0.42, bord: false, depth: 0.03 });
  shopGlass(s(0.3), s(1.5), 0, 3.16, C.anth, { cols: 1, frame: 0.08 });
  shopGlass(s(1.5), s(2.85), 0, 3.16, C.anth, { cols: 2, frame: 0.08, z: WALL - 0.35, transom: 2.4 });
  shopGlass(s(2.85), s(W - 0.55), 0, 3.16, C.anth, { cols: 1, frame: 0.08 });
}

// ── Herestraat 12 (BAG 0014100010906535; gemeentelijk monument, eclectisch): wit gepleisterde gevel met fijne
//    blokvoegen, drie assen; op de eerste verdieping hoge vensters met korfboogkop, okerkleurige omlijsting en vergulde
//    kuif; daarboven lagere vensters en een middelste rechthoekig venster in de bovenste laag; donkergroene
//    kozijnen, grijze lijsten; okerkleurig fries onder een witte kroonlijst met consoles. Lichtgrijze stenen pui met
//    donkere puikozijnen (free record shop.nl, 2014). Commons 2014 (schuin, verticaal gecorrigeerd; gerectificeerd): gezien.
//    Huisnummers 10 en 14 op de buren. ──
const g12 = gevel('0014100010906535', [29.6, 188.5], [32.6, 193.7]);
{
  k.node('h12-voor');
  const W = g12.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'eceeed', ochre: 'c8a05a', gold: 'c9a443', frame: '1f2a28', glass: '2a3034', grey: '5f676b', stone: 'c7c9c9', dark: '262b2c', white: 'f2f2ef' };
  // maten (rectificatie, pui-bovenkant 5,0): vensters 1e 5,3–7,7 + korfboog tot 8,0, 2e 9,05–9,95 + boog tot 10,2,
  // 3e 10,6–11,0 + boog tot 11,25 (midden rechthoekig 10,55–11,35); lijsten 8,75–9,0 en 10,4–10,52; fries 11,45–11,75,
  // kroonlijst tot 12,3. Assen 1,22 / 2,92 / 4,62.
  const PUI = 5.0, AX = [1.22, 2.92, 4.62];
  const F1 = { y0: 5.3, y1: 7.7, rise: 0.3, w: 1.25 }, F2 = { y0: 9.05, y1: 9.95, rise: 0.25, w: 1.0 }, F3 = { y0: 10.6, y1: 11.0, rise: 0.25, w: 0.95 };
  const MID3 = [10.55, 11.35, 0.85];
  const hole = (c, F) => [...k.roundTop(s(c), F.y1, F.w, { n: 8, rise: F.rise }), [s(c) + F.w / 2, F.y0], [s(c) - F.w / 2, F.y0]].reverse();
  const holes = [...AX.map((c) => hole(c, F1)), ...AX.map((c) => hole(c, F2)), hole(AX[0], F3), hole(AX[2], F3), rect(s(AX[1] - MID3[2] / 2), MID3[0], s(AX[1] + MID3[2] / 2), MID3[1])];
  k.mat('pleister').slab(rect(L, PUI, R, 11.45), 0, WALL, C.wall, { holes });
  for (let y = PUI + 0.3; y < 11.3; y += 0.3) k.block(L, y, WALL, R, y + 0.012, WALL + 0.004, 'd9dcdb');
  const win = (c, F, cols, transom) => {
    k.pane(s(c), F.y0, F.y1, F.w, { colour: C.frame, glass: C.glass, cols, frame: 0.08, arched: F.rise, ...(transom ? { transom, top: { cols } } : {}) });
    k.mat('schrijnwerk').arch(s(c), F.y1, F.w, F.rise, 0.08, WALL - 0.03, WALL + 0.02, C.frame, { n: 8 });
    k.mat('pleister');
    k.arch(s(c), F.y1, F.w + 0.24, F.rise + 0.04, 0.12, WALL, WALL + 0.05, C.ochre, { n: 8 });
    k.block(s(c) - F.w / 2 - 0.12, F.y0, WALL, s(c) - F.w / 2, F.y1, WALL + 0.05, C.ochre);
    k.block(s(c) + F.w / 2, F.y0, WALL, s(c) + F.w / 2 + 0.12, F.y1, WALL + 0.05, C.ochre);
    k.block(s(c) - F.w / 2 - 0.15, F.y0 - 0.1, 0, s(c) + F.w / 2 + 0.15, F.y0, WALL + 0.07, C.grey);
    k.mat('natuursteen').block(s(c) - 0.22, F.y1 + F.rise + 0.1, WALL, s(c) + 0.22, F.y1 + F.rise + 0.32, WALL + 0.08, C.gold);
    k.block(s(c) - 0.12, F.y1 + F.rise + 0.32, WALL, s(c) + 0.12, F.y1 + F.rise + 0.4, WALL + 0.06, C.gold);
  };
  for (const c of AX) { win(c, F1, 2, 7.0); win(c, F2, 2, null); }
  win(AX[0], F3, 2, null); win(AX[2], F3, 2, null);
  k.pane(s(AX[1]), MID3[0], MID3[1], MID3[2], { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08 });
  k.mat('pleister');
  for (const d of [-1, 1]) k.block(s(AX[1] + d * (MID3[2] / 2 + 0.06)) - 0.06, MID3[0], WALL, s(AX[1] + d * (MID3[2] / 2 + 0.06)) + 0.06, MID3[1] + 0.05, WALL + 0.05, C.ochre);
  // grijze lijsten, okerkleurig fries, witte kroonlijst met consoles
  k.ledge(L, R, 8.75, prof([[0.06, 0.08], [0.12, 0.25]]), C.grey, { ends: true });
  k.ledge(L, R, 10.4, prof([[0.04, 0.05], [0.08, 0.12]]), C.grey, { ends: true });
  k.block(L, 11.45, 0, R, 11.75, WALL + 0.04, C.ochre);
  k.block(L, 11.75, 0, R, 11.95, WALL + 0.06, C.white);
  k.ledge(L - 0.05, R + 0.05, 11.95, prof([[0.06, 0.08], [0.16, 0.2], [0.32, 0.35]]), C.white, { ends: true });
  for (const v of [0.1, W - 0.1]) k.block(s(v) - 0.1, 11.2, WALL, s(v) + 0.1, 11.95, WALL + 0.3, C.white);
  roofBack(L, R, 12.3, 15.5, 6.0, '4b4c4c', { uit: 0.3 });
  // pui: lichtgrijze stenen omlijsting en fascia (4,1–5,0), donkere band, donkere kozijnen met tussendorpel
  k.mat('natuursteen');
  k.block(L, 0, 0, s(0.35), PUI, WALL + 0.14, C.stone);
  k.block(s(W - 0.4), 0, 0, R, PUI, WALL + 0.14, C.stone);
  k.block(L, 4.1, 0, R, PUI, WALL + 0.14, C.stone);
  k.ledge(L - 0.02, R + 0.02, PUI - 0.08, prof([[0.16, 0.05], [0.2, 0.08]]), '8f9496', { ends: true });
  k.mat('steenplaat').block(s(0.35), 3.6, 0, s(W - 0.4), 4.1, WALL + 0.05, C.dark);
  // Echte namen ronde 2: 'free record shop.nl' (Commons 2014) is verouderd; geen recentere foto gevonden, OSM (aug. 2026)
  // heeft hier Odido. Huisstijl uit brandStyles (donker paars, witte ronde kleine letters, pilvorm): geschat.
  merkBord(k, 'Odido', { x: s(3.4), y: 4.15, z: WALL + 0.14, w: 1.9, h: 0.42, tekst: 'odido', font: 'varela', frac: 0.7, depth: 0.03, bordDiepte: 0.04 });
  for (const [a, b] of [[0.35, 1.75], [1.75, 3.0], [3.0, 4.3], [4.3, W - 0.4]]) shopGlass(s(a), s(b), 0, 3.6, C.dark, { cols: 2, frame: 0.06, transom: 2.75 });
}

// ── Strook in het BAG-gat 12|14 (0,2 m): rand van de bakstenen gevel van 14 met witte hoekblokken. ──
const g14 = gevel('0014100010934651', [32.6, 193.9], [36.7, 201.1]);
const gS = gapStrip([32.6, 193.7], [32.6, 193.9], g14);
{
  k.node('h14-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L - 0.02, 5.6, 0, R + 0.02, 13.0, WALL, '5e3328');
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 5.6, WALL + 0.1, 'a9abab');
}

// ── Herestraat 14 (BAG 0014100010934651; gemeentelijk monument, eclectisch; OSM: kledingwinkel): donkere
//    baksteen met witte hoekblokken; witte erkers over twee lagen met consoles en een overstekende kroonlijst;
//    moderne pui met een zwarte luifelbalk en een grijze natuurstenen penant links. Gezien: het noordelijke deel
//    (rand van de foto van 12, 2014). Geschat: de tweede erker (gespiegeld), de bovenste laag en de kroonlijst. ──
{
  k.node('h14-voor');
  const W = g14.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5e3328', quoin: 'e9e6dc', white: 'eeece4', frame: 'f2f1ec', glass: '2a3034', black: '1c1d1f', stone: 'a9abab', slate: '45464a' };
  const PUI = 5.6, ER = [6.2, 12.6], MID = 9.4, CORN = 13.0, TOP = 13.8;
  const ERK = [[0.9, 3.3], [W - 3.3, W - 0.9]];
  k.mat('baksteen').slab(rect(L, PUI, R, CORN), 0, WALL, C.brick, { holes: [rect(s(3.75), 10.0, s(W - 3.75), 11.9)] });
  // witte hoekblokken links en rechts
  k.mat('pleister');
  for (let y = PUI, i = 0; y < CORN - 0.2; y += 0.5, i++) for (const [a, b] of [[0, i % 2 ? 0.35 : 0.5], [W - (i % 2 ? 0.35 : 0.5), W]]) k.block(s(a), y, WALL - 0.01, s(b), y + 0.42, WALL + 0.02, C.quoin);
  // middenvenster in de bovenste laag (geschat)
  k.pane(0, 10.0, 11.9, W - 7.5, { colour: C.frame, glass: C.glass, cols: 2, transom: 11.4, top: { cols: 2 }, frame: 0.08 });
  // erkers: drie zijden (voorvlak + schuine wangen), consoles, tussenlijst en kroonlijst
  for (const [a, b] of ERK) {
    const x0 = s(a), x1 = s(b), d = 0.55, cut = 0.35, z0 = WALL, z1 = WALL + d;
    k.mat('pleister');
    // vloer- en dakplaten van de erker
    for (const [y0, y1] of [[ER[0] - 0.25, ER[0]], [MID - 0.1, MID + 0.2], [ER[1], ER[1] + 0.35]]) {
      const ov = y1 > ER[1] ? 0.15 : 0.05;
      k.add([[x0 - ov, y0, z0], [x1 + ov, y0, z0], [x1 - cut + ov, y0, z1 + ov], [x0 + cut - ov, y0, z1 + ov], [x0 - ov, y1, z0], [x1 + ov, y1, z0], [x1 - cut + ov, y1, z1 + ov], [x0 + cut - ov, y1, z1 + ov]],
        [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], C.white);
    }
    // consoles onder de erker en onder de kroonlijst
    for (const xx of [x0 + 0.25, x1 - 0.25]) {
      k.block(xx - 0.09, ER[0] - 0.9, WALL, xx + 0.09, ER[0] - 0.25, WALL + 0.4, C.white);
      k.block(xx - 0.08, ER[1] - 0.45, z1 - 0.1, xx + 0.08, ER[1], z1 + 0.15, C.white);
    }
    // ramen: voorvlak en wangen per laag
    for (const [y0, y1] of [[ER[0], MID - 0.1], [MID + 0.2, ER[1]]]) {
      const zf = z1 - 0.03;
      k.mat('glas').add([[x0 + cut + 0.08, y0 + 0.15, zf], [x1 - cut - 0.08, y0 + 0.15, zf], [x1 - cut - 0.08, y1 - 0.1, zf], [x0 + cut + 0.08, y1 - 0.1, zf]], [[0, 1, 2, 3]], C.glass);
      k.add([[x0 + 0.02, y0 + 0.15, z0 + 0.02], [x0 + cut - 0.02, y0 + 0.15, zf], [x0 + cut - 0.02, y1 - 0.1, zf], [x0 + 0.02, y1 - 0.1, z0 + 0.02]], [[0, 1, 2, 3]], C.glass);
      k.add([[x1 - cut + 0.02, y0 + 0.15, zf], [x1 - 0.02, y0 + 0.15, z0 + 0.02], [x1 - 0.02, y1 - 0.1, z0 + 0.02], [x1 - cut + 0.02, y1 - 0.1, zf]], [[0, 1, 2, 3]], C.glass);
      k.mat('schrijnwerk');
      for (const [xx, zz] of [[x0 + 0.05, z0 + 0.02], [x0 + cut, zf], [(x0 + x1) / 2, zf], [x1 - cut, zf], [x1 - 0.05, z0 + 0.02]]) k.block(xx - 0.05, y0, zz - 0.04, xx + 0.05, y1, zz + 0.04, C.frame);
      k.block(x0 + cut, y1 - 0.6, zf - 0.03, x1 - cut, y1 - 0.54, zf + 0.03, C.frame);
      k.block(x0 + cut, y0, zf - 0.04, x1 - cut, y0 + 0.15, zf + 0.04, C.frame);
    }
  }
  // kroonlijst (wit, geschat) en dak
  k.mat('pleister');
  k.block(L, CORN, 0, R, TOP - 0.35, WALL + 0.06, C.white);
  k.ledge(L - 0.05, R + 0.05, TOP - 0.35, prof([[0.06, 0.08], [0.15, 0.2], [0.3, 0.35]]), C.white, { ends: true });
  roofBack(L, R, TOP, 15.7, 5.0, C.slate, { uit: 0.2 });
  // pui: grijze penant links, zwarte luifelbalk, glas met donkere kozijnen, deur rechts van de penant
  k.mat('natuursteen');
  k.block(L, 0, 0, s(0.65), PUI, WALL + 0.12, C.stone);
  k.block(s(W - 0.4), 0, 0, R, PUI, WALL + 0.12, C.stone);
  k.mat('steenplaat');
  k.block(s(0.65), 4.6, 0, s(W - 0.4), PUI, WALL + 0.1, C.black);
  k.block(s(1.1), 4.3, WALL, s(W - 0.4), 4.75, WALL + 0.8, C.black);
  k.block(s(0.65), 3.6, 0, s(W - 0.4), 4.3, WALL + 0.04, '2a2c2e');
  merkBord(k, 'VILA', { x: s(W / 2 + 0.3), y: 3.75, z: WALL + 0.04, w: 1.4, h: 0.4, bord: false, fg: 'eeeeea', depth: 0.03 });
  shopGlass(s(0.65), s(1.75), 0, 3.6, C.black, { cols: 1, frame: 0.06, transom: 2.5 });
  shopGlass(s(1.75), s(W - 0.4), 0, 3.6, C.black, { cols: 4, frame: 0.06 });
}

save('herestraat-11', k, [
  { knoop: 'h15-voor', bag: '0014100010941703', gevel: g15 },
  { knoop: 'h13-voor', bag: '0014100010906544', gevel: g13 },
  { knoop: 'h11-voor', bag: '0014100010927653', gevel: g11 },
  { knoop: 'h12-voor', bag: '0014100010906535', gevel: g12 },
  { knoop: 'h14-strook', bag: '0014100010934651', gevel: gS },
  { knoop: 'h14-voor', bag: '0014100010934651', gevel: g14 },
], { bron: 'docs/panden/herestraat-11.md', append: true });
for (const [n, g] of Object.entries({ g15, g13, g11, g12, gS, g14 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
