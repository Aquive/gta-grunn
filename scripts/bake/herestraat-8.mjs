// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 8 (voetgangersdeel tussen Grote Markt-kant en Hoogstraatje).
// Westwand van noord naar zuid: 39 (rode baksteen, drie assen, houten winkelpui tussen hardstenen penanten),
// 41 (smal, twee bouwlagen hoge witte glasgevel, daarboven rood gepleisterd met een breed raam en een topgeveltje) en
// 43 (donkere baksteen, twee hoge vensters met witte stucomlijsting en rococo-kuif, hardstenen pui), plus een strook
// in het BAG-gat 43|45. Oostwand: 36 (baksteen, drie assen, zwarte pui; alleen schuin gezien, grotendeels geschat).
// Niet gebakken (geen bruikbare recente foto): 45 en 47. Zie docs/panden/herestraat-8.md.
// Opschriften: echte namen in huisstijl zoals op de foto's (Foot Locker, Specsavers, Sidestep, Chasin'), via
// scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-8.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: zuidhoek; oostwand: noordhoek).
// Maten: camerapose met de solver op de frontale foto van 39-41-43 (2019, scratchpad/herestraat-8/s36f.json, rms 3 px)
// en terugprojectie op de BAG-gevellijn; 41 daarnaast gerectificeerd op het witte kader (7,47 m). ± 0,3 m.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, letters, ovaal } from './merk.mjs';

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
  const breedte = +Math.abs((b[0] - a[0]) * ref.rechts[0] + (b[1] - a[1]) * ref.rechts[1]).toFixed(3);
  return { anker: [+(mx + ref.normaal[0] * off).toFixed(3), +(mz + ref.normaal[1] * off).toFixed(3)], richting: ref.richting, breedte, normaal: ref.normaal, rechts: ref.rechts, links: a, rechtsHoek: b, uit: off };
};
/** Glazen winkelpui tussen x0 en x1 (kozijn in `col`). */
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06 } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass: '22282b', cols, frame, ...(transom != null ? { transom, top: { cols } } : {}) });

// ── Herestraat 39 (BAG 0014100010917798; OSM: schoenenwinkel; huisnummer via de winkelsite): rode baksteen, drie
//    assen. Eerste verdieping drie rechthoekige vensters in diepe neggen met lichtgrijze dagkanten, tweede verdieping
//    hogere vensters met een segmentboog; eenvoudige lichte gootlijst. Winkelpui: hardstenen penanten (tot 3,2 m),
//    houten (mahonie) kozijn met bovenlicht en een donkere latei, rode losse letters Foot Locker op de baksteen en
//    een wit uithangbord. Commons 2018 en 2019 (frontaal en schuin): gezien; maten met de solver. ──
const g39 = gevel('0014100010917798', [56.4, 267.7], [54.4, 263.0]);
{
  k.node('h39-voor');
  const W = g39.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '96473a', reveal: 'c9cbc8', frame: 'f1efe8', glass: '2a3034', stone: '4f5356', wood: '5e2f1b', lintel: '2e2f31', red: 'e2232d', cornice: 'e9e7df' };
  // maten (solver, ± 0,3): pui 0–4,55 (opening s 0,66–4,49); penanten 0–3,2; letters 4,6–5,06; ramen 1e 5,16–6,74
  // (assen 1,09 / 2,45 / 3,86, breed 1,12); ramen 2e 7,46–9,3 (segmentboog, geschat); goot ~9,75 (BAG 10,0)
  const PUI = 4.55, F1 = [5.16, 6.74], F2 = [7.46, 9.3], RISE2 = 0.4, GOOT = 9.75; // ronde 2: rondere kop (foto 2018)
  const AX = [1.09, 2.45, 3.86].map(s), WW = 1.12;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]),
    [[x - WW / 2, F2[0]], [x + WW / 2, F2[0]], ...k.roundTop(x, F2[1] - RISE2, WW, { rise: RISE2 }).reverse()]]);
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    // eerste verdieping: diepe neg met lichte dagkanten, raam ver naar binnen
    k.mat('natuursteen');
    k.block(x - WW / 2, F1[0], -0.12, x - WW / 2 + 0.06, F1[1], WALL, C.reveal);
    k.block(x + WW / 2 - 0.06, F1[0], -0.12, x + WW / 2, F1[1], WALL, C.reveal);
    k.block(x - WW / 2, F1[1] - 0.06, -0.12, x + WW / 2, F1[1], WALL, C.reveal);
    k.block(x - WW / 2 - 0.02, F1[0] - 0.08, -0.12, x + WW / 2 + 0.02, F1[0], WALL + 0.05, C.reveal);
    k.pane(x, F1[0], F1[1] - 0.06, WW - 0.12, { z: -0.1, colour: C.reveal, glass: C.glass, cols: 1, frame: 0.05 });
    // tweede verdieping: wit kozijn met bovenlicht onder een segmentboog, rollaag erboven
    k.pane(x, F2[0], F2[1] - RISE2, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F2[1] - RISE2 - 0.45, frame: 0.07, arched: RISE2 });
    k.mat('baksteen').arch(x, F2[1] - RISE2, WW + 0.02, RISE2 + 0.01, 0.12, WALL - 0.01, WALL + 0.02, '86392d');
    k.mat('natuursteen').block(x - WW / 2 - 0.05, F2[0] - 0.08, 0, x + WW / 2 + 0.05, F2[0], WALL + 0.06, C.reveal);
  }
  // gootlijst (licht, eenvoudig profiel) en pannendak
  k.mat('schrijnwerk').ledge(L, R, GOOT, prof([[0.08, 0.1], [0.22, 0.2], [0.3, 0.3]]), C.cornice, { ends: true });
  roofBack(L, R, GOOT + 0.3, GOOT + 2.6, 3.8, '4a4441', { uit: 0.25 });
  // pui: hardstenen penanten, baksteen erboven tot de latei, houten kozijn
  k.mat('steenplaat');
  k.block(L, 0, 0, s(0.66), 3.2, WALL + 0.08, C.stone);
  k.block(s(4.49), 0, 0, R, 3.2, WALL + 0.08, C.stone);
  k.mat('baksteen');
  k.block(L, 3.2, 0, s(0.66), PUI, WALL, C.brick);
  k.block(s(4.49), 3.2, 0, R, PUI, WALL, C.brick);
  k.mat('schrijnwerk').block(s(0.66), 4.3, 0, s(4.49), PUI, WALL + 0.06, C.lintel);
  // lichtgrijze omlijsting van de pui-opening
  k.mat('natuursteen');
  k.block(s(0.66), 0, WALL - 0.02, s(0.76), 4.3, WALL + 0.04, C.reveal);
  k.block(s(4.39), 0, WALL - 0.02, s(4.49), 4.3, WALL + 0.04, C.reveal);
  // houten winkelpui: ruit links, dubbele deur, ruit rechts; bovenlicht over de hele breedte
  k.mat('schrijnwerk');
  k.block(s(0.76), 0, WALL - 0.12, s(4.39), 0.12, WALL - 0.02, C.wood);
  shopGlass(s(0.76), s(1.6), 0.12, 4.3, C.wood, { cols: 1, transom: 2.95, frame: 0.07, z: WALL - 0.1 });
  shopGlass(s(1.6), s(3.0), 0.0, 4.3, C.wood, { cols: 2, transom: 2.95, frame: 0.07, z: WALL - 0.1 });
  shopGlass(s(3.0), s(4.39), 0.12, 4.3, C.wood, { cols: 1, transom: 2.95, frame: 0.07, z: WALL - 0.1 });
  // rode losse letters Foot Locker op de baksteen, wit uithangbord met rode letters aan de noordkant (Commons 2019)
  merkBord(k, 'Foot Locker', { x: s(2.55), y: 4.45, z: WALL, w: 3.2, h: 0.5, bord: false, fg: C.red, font: 'archivoBlack', depth: 0.06 });
  merkUithang(k, 'Foot Locker', { x: s(4.77), y: 5.1, z: WALL, w: 0.8, h: 0.7, d: 0.06, uit: 0.1, bg: 'efefec', fg: 'd8262f', font: 'archivoBlack', frac: 0.3 });
}

// ── Herestraat 41 (BAG 0014100010953159; 3D BAG 4,0 m geldt voor het achterhuis): smalle gevel met een wit kader
//    over twee bouwlagen (glas met twee stijlen, een witte regel op 3,75–4,0 m en een band met opschriften), daarboven
//    rood gepleisterd met een breed tweeruits raam en een topgeveltje met donkere windveren en bakgoten. In 2019 een
//    opticien (Specsavers: groen ovaal bord, 'Audiciens' en 'Opticiens' op de zijbanden), nu een andere winkel. Commons
//    2019 (frontaal, gerectificeerd op het kader; tweede foto als controle): gezien. ──
const g41 = gevel('0014100010953159', [58.3, 272.0], [56.4, 267.7]);
{
  k.node('h41-voor');
  const W = g41.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { red: '8d4743', redD: '7a3b38', white: 'eeeeea', glass: '2b3337', grey: '55595c', dark: '35383b', band: 'c4c8c8' };
  // maten (rectificatie r41.png, 100 px/m): kader 0–7,47 (stijlen 0,3 breed, bovenregel 7,05–7,47); glas boven
  // 4,0–7,0 met stijlen op s 1,15–1,35 en 3,3–3,5; regel 3,75–4,0; opschriftband 3,0–3,75; deurpartij s 1,35–3,3
  // (rolluikkast 2,5–3,0); bovengevel 7,47–10,45, raam s 1,35–3,35 × 8,35–10,25; top ~11,6 (rand van de foto)
  const FT = 7.47, EAVE = 10.45, TOP = 11.6;
  // rode bovengevel met raamgat en topgeveltje
  k.mat('pleister').slab([[L, FT], [R, FT], [R, EAVE], [s(W / 2), TOP], [L, EAVE]], 0, WALL, C.red, { holes: [rect(s(1.35), 8.35, s(3.35), 10.25)] });
  k.pane(s(2.35), 8.35, 10.25, 2.0, { colour: '2a2c2e', glass: '3a4246', cols: 2, frame: 0.08 });
  k.mat('ijzer').block(s(1.4), 8.42, WALL + 0.02, s(3.3), 8.46, WALL + 0.06, '2a2c2e');
  // loodslab boven het kader, bakgoten en windveren
  k.mat('ijzer').block(L, FT, 0, R, FT + 0.12, WALL + 0.1, C.dark);
  k.mat('schrijnwerk');
  k.block(L - 0.05, EAVE - 0.05, 0, s(0.95), EAVE + 0.12, WALL + 0.35, C.dark);
  k.block(s(3.75), EAVE - 0.05, 0, R + 0.05, EAVE + 0.12, WALL + 0.35, C.dark);
  k.ledgeAlong(s(0.9), EAVE + 0.08, s(W / 2), TOP + 0.05, prof([[0.05, 0.18], [0.12, 0.2]]), C.dark);
  k.ledgeAlong(s(W / 2), TOP + 0.05, s(3.8), EAVE + 0.08, prof([[0.05, 0.18], [0.12, 0.2]]), C.dark);
  roofBack(L, R, EAVE + 0.05, TOP, 4.0, '3b3d40', { uit: 0.1 });
  // wit kader (stijlen, bovenregel), achterliggend glas met stijlen
  k.mat('pleister');
  k.block(L, 0.35, 0, s(0.3), FT, WALL + 0.1, C.white);
  k.block(s(4.4), 0.35, 0, R, FT, WALL + 0.1, C.white);
  k.block(s(0.3), 7.0, 0, s(4.4), FT, WALL + 0.1, C.white);
  k.block(s(0.3), 3.75, WALL - 0.02, s(4.4), 4.0, WALL + 0.06, C.white);
  for (const [a, b] of [[1.15, 1.35], [3.3, 3.5]]) k.block(s(a), 0.0, WALL - 0.02, s(b), 7.0, WALL + 0.05, C.white);
  k.mat('steenplaat');
  k.block(L, 0, 0, s(0.3), 0.35, WALL + 0.1, C.grey);
  k.block(s(4.4), 0, 0, R, 0.35, WALL + 0.1, C.grey);
  k.block(s(3.5), 0, WALL - 0.08, s(4.4), 0.35, WALL + 0.02, C.grey);
  k.block(s(0.3), 0, WALL - 0.08, s(1.15), 0.12, WALL + 0.02, C.grey);
  // glas: boven (vide), opschriftband (mat), etalages en deurpartij
  k.mat('glas');
  for (const [a, b] of [[0.3, 1.15], [1.35, 3.3], [3.5, 4.4]]) k.block(s(a), 4.0, WALL - 0.08, s(b), 7.0, WALL - 0.05, '3b4448');
  k.mat('schrijnwerk');
  for (const [a, b] of [[0.3, 1.15], [3.5, 4.4]]) k.block(s(a), 3.0, WALL - 0.07, s(b), 3.75, WALL - 0.04, C.band);
  k.block(s(1.35), 2.5, WALL - 0.07, s(3.3), 3.75, WALL - 0.04, C.band);
  // Specsavers: groen ovaal met witte letters midden op de band, grijze letters op de zijbanden (Commons 2019)
  ovaal(k, s(2.33), 3.12, WALL - 0.04, 0.95, 0.3, '00843d', 0.06);
  k.mat('neon');
  letters(k, 'Specsavers', s(2.33), 3.12, WALL + 0.02, 1.45, 0.24, { font: 'varela', colour: 'ffffff', depth: 0.02 });
  letters(k, 'Audiciens', s(0.72), 3.38, WALL - 0.04, 0.7, 0.13, { font: 'archivo', colour: 'f2f2f0', depth: 0.01 });
  letters(k, 'Opticiens', s(3.95), 3.38, WALL - 0.04, 0.75, 0.13, { font: 'archivo', colour: 'f2f2f0', depth: 0.01 });
  shopGlass(s(0.3), s(1.15), 0.12, 3.0, 'e5e5e2', { cols: 1, z: WALL - 0.08, frame: 0.04 });
  shopGlass(s(3.5), s(4.4), 0.35, 3.0, 'e5e5e2', { cols: 1, z: WALL - 0.08, frame: 0.04 });
  shopGlass(s(1.35), s(3.3), 0.0, 2.5, 'cfd1d0', { cols: 2, z: WALL - 0.08, frame: 0.05 });
}

// ── Herestraat 43 (BAG 0014100010960313; OSM: juwelier): donkere baksteen, twee hoge vensters met een witte
//    gestucte omlijsting (getoogde kop, rococo-kuif); hardstenen pui (grote grijze platen) met een glazen pui en
//    het rode logo en de rode letters SIDESTEP (2019). Eerste verdieping en pui gezien (Commons 2019, frontaal en schuin), de
//    tweede verdieping en de goot zijn geschat (BAG 9,0 m; de randen van de foto's tonen nog een venster erboven). ──
const g43 = gevel('0014100010960313', [60.2, 275.9], [58.3, 272.0]);
{
  k.node('h43-voor');
  const W = g43.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6e3a31', stone: '8d9091', stoneD: '7c7f80', frame: 'f2f0ea', stuc: 'ecebe6', glass: '2a3034', red: 'd2242a', cornice: 'e6e4dc' };
  // maten (solver): pui-steen 0–4,45, letters 3,5–3,9, glas 0–3,4; ramen 1e s 0,17–1,72 en 2,27–3,79, 4,7–7,45
  // (getoogd), kuif tot ~7,65; 2e verdieping 7,95–9,35 (geschat), goot ~9,8
  const PUI = 4.45, F1 = [4.7, 7.45], RISE = 0.35, F2 = [7.95, 9.35], GOOT = 9.8;
  const AX = [0.95, 3.03].map(s), WW = 1.5, W2 = 1.2;
  const holes = AX.flatMap((x) => [[[x - WW / 2, F1[0]], [x + WW / 2, F1[0]], ...k.roundTop(x, F1[1] - RISE, WW, { rise: RISE }).reverse()],
    rect(x - W2 / 2, F2[0], x + W2 / 2, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1] - RISE, WW - 0.16, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - RISE - 0.55, top: { cols: 2 }, frame: 0.08, arched: RISE });
    k.pane(x, F2[0], F2[1], W2, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08 });
    k.mat('pleister');
    // stucomlijsting: stijlen, getoogde kop, lekdorpel en kuif
    for (const xx of [x - WW / 2 - 0.12, x + WW / 2 - 0.04]) k.block(xx, F1[0], WALL - 0.01, xx + 0.16, F1[1] - RISE, WALL + 0.07, C.stuc);
    k.arch(x, F1[1] - RISE, WW + 0.1, RISE + 0.03, 0.15, WALL - 0.01, WALL + 0.08, C.stuc);
    k.block(x - WW / 2 - 0.15, F1[0] - 0.1, 0, x + WW / 2 + 0.15, F1[0], WALL + 0.1, C.stuc);
    k.block(x - 0.22, F1[1] - 0.05, WALL + 0.02, x + 0.22, F1[1] + 0.22, WALL + 0.12, C.stuc);
    k.turned(x, F1[1] + 0.18, WALL + 0.1, [[0, 0.1], [0.12, 0.16], [0.25, 0.08], [0.32, 0.02]], C.stuc, { n: 6 });
    k.block(x - W2 / 2 - 0.08, F2[0] - 0.1, 0, x + W2 / 2 + 0.08, F2[0], WALL + 0.07, C.stuc);
  }
  k.mat('schrijnwerk').ledge(L, R, GOOT, prof([[0.08, 0.1], [0.2, 0.18], [0.28, 0.28]]), C.cornice, { ends: true });
  roofBack(L, R, GOOT + 0.28, GOOT + 2.2, 3.5, '4a4441', { uit: 0.2 });
  // hardstenen pui: platen met voegen, glazen pui met deur, losse letters
  k.mat('steenplaat');
  k.block(L, 3.4, 0, R, PUI, WALL + 0.1, C.stone);
  k.block(L, 0, 0, s(0.3), 3.4, WALL + 0.1, C.stone);
  k.block(s(3.95), 0, 0, R, 3.4, WALL + 0.1, C.stone);
  for (const y of [1.1, 2.25, 3.95]) k.block(L, y, WALL + 0.1, R, y + 0.015, WALL + 0.115, C.stoneD);
  shopGlass(s(0.3), s(3.95), 0.0, 3.4, '3a3c3e', { cols: 3, transom: 2.75, frame: 0.05 });
  // SIDESTEP: rood ovaal logo met witte S, rode blokletters (Commons 2019)
  k.mat('neon');
  ovaal(k, s(0.75), 3.75, WALL + 0.1, 0.4, 0.2, 'd8262f', 0.04);
  letters(k, 'S', s(0.75), 3.75, WALL + 0.14, 0.4, 0.26, { font: 'archivoBlack', colour: 'ffffff', slant: 0.2, depth: 0.01 });
  merkBord(k, 'Sidestep', { x: s(2.55), y: 3.55, z: WALL + 0.1, w: 2.5, h: 0.4, tekst: 'SIDESTEP', bord: false, fg: C.red, font: 'archivoBlack', depth: 0.05 });
}

// ── Strook in het BAG-gat 43|45 (0,28 m): donkere hardstenen penant tussen 43 en 45 (Commons 2019, rand van de foto's
//    van 43), daarboven de witte gevel van 45 (geschat). ──
const g45 = gevel('0014100010946122', [62.8, 281.7], [60.4, 276.1]);
const gS = gapStrip([60.4, 276.1], [60.2, 275.9], g45);
{
  k.node('h43-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('steenplaat').block(L - 0.02, 0, 0, R + 0.02, 4.45, WALL + 0.1, '3e4245');
  k.mat('pleister').block(L - 0.02, 4.45, 0, R + 0.02, 9.8, WALL, 'e4e2da');
}

// ── Herestraat 36 (BAG 0014100010927746; oostwand, tussen 34 en de hoek 38): baksteen, drie assen met wit
//    geschilderde kozijnen op twee verdiepingen, eenvoudige witte gootlijst; zwarte pui met een glazen etalage en
//    losse witte letters CHASIN' (OSM; zwart uithangbord met CHASIN' op de foto van 40a, 2023). Alleen schuin gezien (Commons 2023, foto's van de buren 34 en 38): grotendeels
//    geschat (BAG 9,35 m). ──
const g36 = gevel('0014100010927746', [64.5, 258.4], [66.9, 263.8]);
{
  k.node('h36-voor');
  const W = g36.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6b3b30', frame: 'f0eee6', glass: '2a3034', black: '1f2022', cornice: 'e9e7df', sill: 'd9d6cc' };
  const PUI = 5.4, F1 = [5.9, 7.55], F2 = [8.0, 9.0], GOOT = 9.35; // ronde 3: zwarte bekleding tot ~5,4 (foto 2023, naast de band van 38)
  const AX = [1.0, 2.95, 4.9].map(s), WW = 1.05;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('baksteen').slab(rect(L, PUI, R, GOOT), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: F1[1] - 0.5, top: { cols: 2 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, frame: 0.08 });
    k.mat('natuursteen');
    for (const y of [F1[0], F2[0]]) k.block(x - WW / 2 - 0.05, y - 0.08, 0, x + WW / 2 + 0.05, y, WALL + 0.06, C.sill);
    k.mat('baksteen').arch(x, F1[1], WW + 0.04, 0.0, 0.14, WALL - 0.01, WALL + 0.02, '5e3128');
  }
  k.mat('schrijnwerk').ledge(L, R, GOOT, prof([[0.08, 0.12], [0.2, 0.22], [0.3, 0.32]]), C.cornice, { ends: true });
  roofBack(L, R, GOOT + 0.3, GOOT + 2.4, 3.8, '45403d', { uit: 0.25 });
  // zwarte pui met etalage en deur, regenpijp op de grens met 38
  k.mat('steenplaat');
  k.block(L, 3.4, 0, R, PUI, WALL + 0.12, C.black);
  k.block(L, 0, 0, s(0.45), 3.4, WALL + 0.12, C.black);
  k.block(s(5.45), 0, 0, R, 3.4, WALL + 0.12, C.black);
  shopGlass(s(0.45), s(5.45), 0.0, 3.4, '2b2c2e', { cols: 3, transom: 2.8, frame: 0.05 });
  merkBord(k, "Chasin'", { x: s(2.95), y: 4.2, z: WALL + 0.12, w: 2.0, h: 0.42, tekst: "CHASIN'", bord: false, fg: 'f2f2ee', font: 'archivo', depth: 0.03 });
  k.mat('ijzer').block(R - 0.12, 0, WALL + 0.12, R - 0.04, GOOT, WALL + 0.2, '4b4e51');
}

save('herestraat-8', k, [
  { knoop: 'h39-voor', bag: '0014100010917798', gevel: g39 },
  { knoop: 'h41-voor', bag: '0014100010953159', gevel: g41 },
  { knoop: 'h43-voor', bag: '0014100010960313', gevel: g43 },
  { knoop: 'h43-strook', bag: '0014100010960313', gevel: gS },
  { knoop: 'h36-voor', bag: '0014100010927746', gevel: g36 },
], { bron: 'docs/panden/herestraat-8.md', append: true });
for (const [n, g] of Object.entries({ g39, g41, g43, gS, g36 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','), 'links', g.links.join(','));
