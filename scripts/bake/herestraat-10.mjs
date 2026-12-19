// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 10 (oostwand tussen Herestraat 26 en het noordelijke deel richting Grote Markt).
// Oostwand van noord naar zuid: 18 (bruine baksteen, rondboogvensters in paren, witte hoofdlijst, glazen pui),
// 20 (voormalig café-restaurant 1904–05, art nouveau: crèmekleurig geglazuurd metselwerk met bruine accenten,
// witte pleisterband met een brede, oplopende vensterpartij, erker, topgevel met pinakel), 22 (bruine baksteen met
// lichte pleisterpilasters, hoge vensters, kroonlijst, natuurstenen pui), een strook in het BAG-gat 22|24 en 24
// (leigrijze pui, bovenbouw geschat). Zie docs/panden/herestraat-10.md.
// Opschriften: echte namen in huisstijl zoals op de foto's (WE, Etos met swoosh, ONLY & SONS, Superdry), via
// scripts/bake/merk.mjs.
// Bakken: node scripts/bake/herestraat-10.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (oostwand: noordhoek).
// Maten: de frontale foto van 20 (Commons 2014) is horizontaal op de BAG-breedte geschaald (85,6 px/m op 1000 px
// breed); verticaal is hij door de perspectiefcorrectie ~1,26× uitgerekt. De verticale schaal (108 px/m) komt uit
// de hoofdlijst van 18 op de 3D-BAG-hoogte 12,4 m; daarmee wordt de deur van 20 2,24 m hoog. Zie de doc.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, merkBord, merkUithang, swoosh } from './merk.mjs';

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
const shopGlass = (x0, x1, y0, y1, col, { cols = 3, z = WALL - 0.04, transom = null, frame = 0.06, glass = '22282b' } = {}) =>
  k.pane((x0 + x1) / 2, y0, y1, x1 - x0, { z, colour: col, glass, cols, frame, ...(transom != null ? { transom, top: { cols } } : {}) });
/** Prisma tussen twee plattegronden (lijsten [x,z], zelfde aantal punten, van links naar rechts langs de voorkant). */
const loft = (top, yTop, bot, yBot, col) => {
  const n = top.length, pts = [...top.map(([x, z]) => [x, yTop, z]), ...bot.map(([x, z]) => [x, yBot, z])];
  const faces = [];
  for (let i = 0; i < n - 1; i++) faces.push([n + i, n + i + 1, i + 1, i]);
  faces.push([...Array(n).keys()].reverse(), [...Array(n).keys()].map((i) => n + i));
  k.add(pts, faces, col);
};
/** Halve ellips in plattegrond: middelpunt cx, halve breedte a, uitsprong b (vanaf z0), n segmenten. */
const halfEllipse = (cx, a, b, z0, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI - (Math.PI * i) / n; return [cx + a * Math.cos(t), z0 + b * Math.sin(t)]; });

// ── Herestraat 18 (BAG 0014100010920544; in 2014 en 2019 kledingwinkel, de noordbuur van 20 op beide foto's):
//    bruine baksteen, twee verdiepingen met hoge rondboogvensters (wit kozijn) in paren, witte hoofdgestel en
//    kroonlijst; moderne glaspui met lichtgrijze kozijnen, lichtblauwe fascia en lichte natuurstenen penanten.
//    Het zuidelijke venster­paar gezien (rand van de foto van 20, 2014; schuin op 2019); de rest geschat (zelfde ritme
//    over de BAG-breedte 11,19 m). Hoofdlijst 12,43 m = 3D BAG. ──
const g18 = gevel('0014100010920544', [40.5, 208.2], [45.9, 218.0]);
{
  k.node('h18-voor');
  const W = g18.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6a4134', frame: 'eeeee8', glass: '2a3034', stuc: 'e9e7e0', stone: 'c8c3b8', blue: 'a9c4c9', grey: 'b9bcbc' };
  // maten (108 px/m verticaal): pui tot 3,9; fascia 2,98–3,72; ramen 1e 5,99–8,44 (rondboog), 2e 8,72–10,8;
  // hoofdgestel 11,0–12,0, kroonlijst tot 12,43. Zuidelijk paar op 0,88 en 1,99 m uit de zuidhoek, breedte 0,93
  const PUI = 3.9, F1 = [5.99, 8.44], F2 = [8.75, 10.75], ENT = 11.0, TOP = 12.43, WW = 0.93;
  const pairs = [1.35, 4.15, 6.95, 9.75];
  const AX = pairs.flatMap((c) => [c - 0.55, c + 0.55]).map(s);
  const holes = AX.flatMap((x) => [[...k.roundTop(x, F1[1] - WW / 2, WW, { n: 8 }), [x + WW / 2, F1[0]], [x - WW / 2, F1[0]]].reverse(), [...k.roundTop(x, F2[1] - WW / 2, WW, { n: 8 }), [x + WW / 2, F2[0]], [x - WW / 2, F2[0]]].reverse()]);
  k.mat('baksteen').slab(rect(L, PUI, R, ENT), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    for (const F of [F1, F2]) {
      k.pane(x, F[0], F[1] - WW / 2, WW, { colour: C.frame, glass: C.glass, cols: 2, rail: (F[0] + F[1]) / 2 - 0.2, frame: 0.07, arched: WW / 2 - 0.07 });
      k.mat('schrijnwerk').arch(x, F[1] - WW / 2, WW, WW / 2, 0.07, WALL - 0.02, WALL + 0.02, C.frame, { n: 8 });
      k.mat('natuursteen').block(x - WW / 2 - 0.05, F[0] - 0.08, 0, x + WW / 2 + 0.05, F[0], WALL + 0.05, C.stuc);
      k.mat('baksteen').arch(x, F[1] - WW / 2, WW + 0.02, WW / 2 + 0.01, 0.12, WALL, WALL + 0.03, '5a362b', { n: 8 });
    }
  }
  // witte hoofdgestel met kroonlijst
  k.mat('pleister').block(L, ENT, 0, R, TOP - 0.35, WALL + 0.06, C.stuc);
  k.ledge(L, R, ENT + 0.05, prof([[0.03, 0.05], [0.07, 0.12]]), C.stuc, { ends: true });
  k.ledge(L - 0.05, R + 0.05, TOP - 0.35, prof([[0.06, 0.08], [0.15, 0.2], [0.3, 0.35]]), C.stuc, { ends: true });
  roofBack(L, R, TOP, TOP + 1.6, 3.5, '4a4441', { uit: 0.1 });
  // glazen pui met lichtblauwe fascia, lichte penanten aan beide uiteinden
  k.mat('natuursteen');
  k.block(L, 0, 0, s(0.5), PUI, WALL + 0.12, C.stone);
  k.block(s(W - 1.1), 0, 0, R, PUI, WALL + 0.12, C.stone);
  for (const y of [0.9, 1.8, 2.7]) for (const [a, b] of [[0, 0.5], [W - 1.1, W]]) k.block(s(a), y, WALL + 0.12, s(b), y + 0.012, WALL + 0.13, 'b5b0a5');
  k.mat('steenplaat').block(s(0.5), 2.98, 0, s(W - 1.1), PUI, WALL + 0.1, C.blue);
  // WE: donkere blokletters op de lichtblauwe fascia (Commons 2019)
  merkBord(k, 'WE', { x: s(W / 2 - 0.3), y: 3.05, z: WALL + 0.1, w: 1.0, h: 0.5, bord: false, fg: '3a3c3e', font: 'archivoBlack', depth: 0.04 });
  shopGlass(s(0.5), s(3.6), 0.0, 2.98, C.grey, { cols: 2, frame: 0.06 });
  shopGlass(s(3.6), s(6.6), 0.0, 2.98, C.grey, { cols: 2, frame: 0.06 });
  shopGlass(s(6.6), s(W - 1.1), 0.0, 2.98, C.grey, { cols: 2, frame: 0.06 });
}

// ── Herestraat 20 (BAG 0014100010958774; gemeentelijk monument, voormalig café-restaurant, art nouveau):
//    crèmekleurig geglazuurd metselwerk met bruine accentstenen en bruine natuurstenen lateien; een witte
//    pleisterband met een brede vensterpartij (onder drie ramen met vitrage, erboven kleine glas-in-loodruitjes
//    onder een naar rechts oplopende boog); halfronde erker met witte console en hekje; topgevel met leien
//    afdekking, pinakel en een pijler aan de zuidkant; links een plat dakterras met hek. Pui (2014/2019): grijze
//    tegelbekleding, links een etalage, rechts de ingang in een uitspringend blok. Commons 2014 frontaal en 2010
//    (bovenbouw, PD): gezien. Verticale maten ± 0,3 m (schaal, zie boven). ──
const g20 = gevel('0014100010958774', [45.9, 218.0], [48.9, 224.4]);
{
  k.node('h20-voor');
  const W = g20.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: 'e3d8c0', acc: '9a7b57', lint: '9b8564', white: 'eef0ef', frame: '5a2621', glass: '2a3034', curtain: 'b9b4a8', lead: '3f4a52', grey: '70757b', greyL: 'cdc8bd', slate: '4d5357', iron: 'd8dadb' };
  const PUI = 5.23;
  // vensterpartij in de pleisterband: onder 5,55, tussendorpel 7,89, boog naar rechts oplopend tot 8,95
  const BAND = [0.45, 6.55], SILL = 5.55, TR = 7.89;
  const arc = [[0.45, 7.89], [1.0, 8.12], [1.58, 8.3], [2.39, 8.54], [3.19, 8.77], [4.03, 8.91], [4.8, 8.95], [6.55, 8.95]];
  const topAt = (v) => { for (let i = 1; i < arc.length; i++) if (v <= arc[i][0]) { const [a, ya] = arc[i - 1], [b, yb] = arc[i]; return ya + ((yb - ya) * (v - a)) / (b - a); } return arc.at(-1)[1]; };
  const bandHole = [[s(BAND[0]), SILL], [s(BAND[1]), SILL], ...arc.slice().reverse().map(([v, y]) => [s(v), y])];
  // witte pleisterband (5,23 tot 8,95 links / 10,7 rechts, onder de erker oplopend)
  const whiteTop = [[0, 8.95], [1.93, 9.37], [4.15, 10.2], [W, 10.71]];
  k.mat('pleister').slab([[L, PUI], [R, PUI], ...whiteTop.slice().reverse().map(([v, y]) => [s(v), y])], 0, WALL, C.white, { holes: [bandHole] });
  // boogvormige omlijsting boven de vensterpartij en een lekdorpel
  k.slab([...arc.map(([v, y]) => [s(v), y]), ...arc.slice().reverse().map(([v, y]) => [s(v), y + 0.18])], WALL, WALL + 0.06, 'f5f6f5');
  k.block(s(0.3), PUI + 0.1, 0, s(6.7), SILL, WALL + 0.1, C.white);
  // glas: onder vitrage, boven glas-in-lood
  k.mat('glas').slab([[s(BAND[0]), SILL], [s(BAND[1]), SILL], [s(BAND[1]), TR], [s(BAND[0]), TR]], WALL - 0.07, WALL - 0.06, C.curtain, { sides: false });
  k.slab([[s(BAND[0]), TR], [s(BAND[1]), TR], ...arc.slice().reverse().map(([v, y]) => [s(v), y])], WALL - 0.07, WALL - 0.06, C.lead, { sides: false });
  k.mat('schrijnwerk');
  for (const v of [0.45, 1.87, 4.47, 6.55]) k.block(s(v) - 0.06, SILL, WALL - 0.08, s(v) + 0.06, topAt(v), WALL - 0.01, C.frame);
  k.block(s(BAND[0]), SILL, WALL - 0.08, s(BAND[1]), SILL + 0.1, WALL - 0.01, C.frame);
  k.block(s(BAND[0]), TR - 0.06, WALL - 0.08, s(BAND[1]), TR + 0.06, WALL - 0.01, C.frame);
  for (const v of [1.11, 1.93, 2.75, 3.56, 4.56, 5.55]) k.block(s(v) - 0.04, TR, WALL - 0.08, s(v) + 0.04, topAt(v), WALL - 0.02, C.frame);
  for (let y = TR + 0.3; y < 8.95; y += 0.3) { const v0 = arc.find(([, yy]) => yy >= y)?.[0] ?? 6.55; k.block(s(Math.max(0.45, v0)), y - 0.012, WALL - 0.065, s(6.55), y + 0.012, WALL - 0.04, C.frame); }
  for (let v = 0.75; v < 6.5; v += 0.27) { const t = topAt(v); if (t > TR + 0.1) k.block(s(v) - 0.01, TR, WALL - 0.065, s(v) + 0.01, t, WALL - 0.04, C.frame); }
  // geglazuurd metselwerk met topgevel; vensters links (9,14–10,57) en rechts (10,25–12,0)
  const LW = [0.7, 1.64, 9.14, 10.57], RW = [4.9, 6.13, 10.25, 12.0];
  const outline = [...whiteTop.map(([v, y]) => [s(v), y]), [s(W), 15.25], [s(6.3), 15.25], [s(6.3), 14.65], [s(5.0), 14.97], [s(3.95), 14.97], [s(3.7), 14.46], [s(3.15), 13.6], [s(2.6), 12.9], [s(2.6), 12.15], [L, 12.15]];
  k.mat('baksteen').slab(outline, 0, WALL, C.brick, { holes: [LW, RW].map(([a, b, y0, y1]) => rect(s(a), y0, s(b), y1)) });
  for (const [a, b, y0, y1] of [LW, RW]) {
    k.pane(s((a + b) / 2), y0, y1, b - a, { colour: C.frame, glass: C.glass, cols: 1, transom: y1 - 0.45, top: { cols: 3 }, frame: 0.07 });
    k.mat('natuursteen').block(s(a) - 0.1, y1 + 0.08, 0, s(b) + 0.1, y1 + 0.55, WALL + 0.05, C.lint); // latei met reliëf
    k.block(s(a) - 0.05, y0 - 0.08, 0, s(b) + 0.05, y0, WALL + 0.05, C.lint);
    k.block(s(a) - 0.12, y0, 0, s(a) - 0.02, y1, WALL + 0.02, C.acc);
    k.block(s(b) + 0.02, y0, 0, s(b) + 0.12, y1, WALL + 0.02, C.acc);
  }
  // bruine accentstenen (verspreid, zoals op de foto)
  k.mat('baksteen');
  for (const [v, y] of [[0.3, 9.6], [0.3, 10.9], [2.1, 10.3], [2.25, 11.6], [4.45, 11.2], [4.4, 12.6], [6.6, 11.4], [6.55, 12.9], [6.6, 14.2], [3.1, 12.7], [4.25, 13.9], [5.6, 13.0], [0.6, 11.8], [1.7, 11.85]]) k.block(s(v) - 0.12, y - 0.06, WALL, s(v) + 0.12, y + 0.06, WALL + 0.015, C.acc);
  // leien afdekking langs de topgevel, pinakel, pijlers
  k.mat('dak');
  const slope = [[2.6, 12.9], [3.15, 13.6], [3.7, 14.46], [3.95, 14.97]];
  for (let i = 1; i < slope.length; i++) { const [a, ya] = slope[i - 1], [b, yb] = slope[i]; k.slab([[s(a), ya], [s(b), yb], [s(b), yb + 0.2], [s(a), ya + 0.2]], -0.3, WALL + 0.08, C.slate); }
  k.slab([[s(5.0), 14.97], [s(6.3), 14.65], [s(6.3), 14.85], [s(5.0), 15.17]], -0.3, WALL + 0.08, C.slate);
  k.mat('natuursteen');
  k.block(s(3.95), 14.97, 0, s(5.0), 15.2, WALL + 0.1, C.slate);
  k.block(s(4.15), 15.2, 0, s(4.8), 15.55, WALL + 0.08, '5d6266');
  k.block(s(4.3), 15.55, 0, s(4.65), 15.76, WALL + 0.06, '5d6266');
  k.block(s(6.3), 15.25, 0, s(W), 15.4, WALL + 0.06, '5d6266');
  k.mat('baksteen').block(L + 0.47 - W / 2 + W / 2, 12.15, 0, s(0.93), 12.6, WALL + 0.04, C.brick);
  k.mat('natuursteen').block(s(0.42), 12.6, 0, s(0.98), 12.75, WALL + 0.08, '5d6266');
  // hek op het dakterras links
  k.mat('ijzer');
  k.block(s(0.95), 12.95, WALL - 0.05, s(2.6), 12.99, WALL - 0.01, C.iron);
  for (let v = 1.0; v < 2.6; v += 0.4) { k.block(s(v), 12.15, WALL - 0.05, s(v) + 0.03, 12.95, WALL - 0.02, C.iron); k.rod([s(v), 12.2, WALL - 0.03], [s(v + 0.38), 12.93, WALL - 0.03], 0.012, C.iron, { n: 4 }); }
  // erker: witte console (8,95–10,2), halfrond venstervlak (10,2–12,15), kroonlijst en hekje
  const EX = s(3.04), EA = 1.11, EB = 0.62;
  k.mat('pleister');
  // ronde 2: console breder en ronder (foto: halfronde schotel, onderkant ~1,5 m breed)
  loft(halfEllipse(EX, EA + 0.04, EB + 0.04, WALL), 10.2, halfEllipse(EX, EA - 0.1, EB - 0.1, WALL), 9.7, 'e9ebea');
  loft(halfEllipse(EX, EA - 0.1, EB - 0.1, WALL), 9.7, halfEllipse(EX, 0.75, 0.3, WALL), 8.95, 'e3e5e4');
  loft(halfEllipse(EX, EA + 0.1, EB + 0.1, WALL), 12.8, halfEllipse(EX, EA + 0.02, EB + 0.02, WALL), 12.6, 'eef0ef');
  k.mat('baksteen');
  loft(halfEllipse(EX, EA, EB, WALL), 10.5, halfEllipse(EX, EA, EB, WALL), 10.2, C.brick);
  loft(halfEllipse(EX, EA, EB, WALL), 12.6, halfEllipse(EX, EA, EB, WALL), 12.15, C.brick);
  // vensters in de erker: vier vlakken op de boog, bruine stijlen ertussen
  const ring = halfEllipse(EX, EA - 0.02, EB - 0.02, WALL, 4);
  for (let i = 0; i < 4; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[i + 1];
    k.mat('glas').add([[x0, 10.5, z0], [x1, 10.5, z1], [x1, 12.15, z1], [x0, 12.15, z0]], [[0, 1, 2, 3]], C.glass);
    k.mat('schrijnwerk').block(x0 - 0.05, 10.5, z0 - 0.05, x0 + 0.05, 12.15, z0 + 0.05, C.frame);
    k.block(Math.min(x0, x1), 11.6, Math.min(z0, z1), Math.max(x0, x1), 11.66, Math.max(z0, z1) + 0.03, C.frame);
  }
  k.mat('natuursteen').block(ring[4][0] - 0.05, 10.5, ring[4][1] - 0.05, ring[4][0] + 0.05, 12.15, ring[4][1] + 0.05, C.lint);
  k.mat('ijzer');
  const rail = halfEllipse(EX, EA + 0.05, EB + 0.05, WALL, 6);
  for (let i = 0; i < rail.length; i++) {
    const [x, z] = rail[i];
    k.rod([x, 12.8, z], [x, 13.4, z], 0.015, C.iron, { n: 4 });
    if (i) k.rod([rail[i - 1][0], 13.4, rail[i - 1][1]], [x, 13.4, z], 0.015, C.iron, { n: 4 });
  }
  roofBack(L, R, 12.2, 14.6, 4.0, C.slate, { uit: -0.2 });
  // pui (stand 2019, ronde 3): grijze platen boven een brede etalage links, rechts een licht natuurstenen
  // portaal over de volle puihoogte met de ingang (deur s 4,55–5,95). In 2014 zat de ingang verder naar links in
  // een grijs betegeld blok (s 3,97–5,43).
  k.mat('steenplaat');
  k.block(L, 2.52, 0, s(4.2), PUI, WALL + 0.1, C.grey);
  k.block(L, 0, 0, s(0.05), 2.52, WALL + 0.1, C.grey);
  k.mat('natuursteen');
  k.block(s(4.2), 0, 0, s(4.55), PUI, WALL + 0.16, C.greyL);
  k.block(s(5.95), 0, 0, R, PUI, WALL + 0.16, C.greyL);
  k.block(s(4.55), 2.6, 0, s(5.95), PUI, WALL + 0.16, C.greyL);
  for (const y of [1.1, 2.2, 3.3, 4.4]) for (const [a, b] of [[4.2, 4.55], [5.95, W]]) k.block(s(a), y, WALL + 0.16, s(b), y + 0.012, WALL + 0.17, 'b7b2a7');
  k.block(s(4.2), 3.7, WALL + 0.16, s(5.95), 3.712, WALL + 0.17, 'b7b2a7');
  // Etos (2019): donkerblauw woordmerk met swoosh op het natuurstenen portaal, wit uithangbord links ervan
  merkBord(k, 'Etos', { x: s(5.25), y: 3.85, z: WALL + 0.16, w: 1.3, h: 0.55, bord: false, depth: 0.04, slant: 0.12 });
  k.mat('neon');
  swoosh(k, s(5.3), 3.62, WALL + 0.16, 1.25, '262a5c', { t: 0.03 });
  merkUithang(k, 'Etos', { x: s(4.0), y: 2.75, z: WALL + 0.1, w: 0.55, h: 0.45, d: 0.06, uit: 0.08, frac: 0.55 });
  shopGlass(s(0.05), s(4.2), 0.12, 2.52, '3a3d40', { cols: 2, frame: 0.05 });
  shopGlass(s(4.55), s(5.95), 0.0, 2.6, '3a3d40', { cols: 2, frame: 0.05, z: WALL + 0.06 });
}

// ── Herestraat 22 (BAG 0014100010948916, ook Gelkingestraat 13a; gemeentelijk monument; OSM: kledingwinkel):
//    bruine baksteen tussen lichte gepleisterde hoekpilasters over de volle hoogte, twee assen hoge vensters
//    (1e verdieping met kleinroedig bovenraam, 2e verdieping met segmentboog), houten kroonlijst op klossen;
//    lichte natuurstenen pui met penanten op een granieten plint, glazen etalages en de ingang in het midden
//    (Commons 2023). Noordelijke pilaster en as gezien (rand van de foto van 20, 2014), pui gezien (2023, schuin);
//    de zuidelijke as is gespiegeld (geschat). ──
const g22 = gevel('0014100010948916', [48.9, 224.4], [51.4, 230.0]);
{
  k.node('h22-voor');
  const W = g22.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '6b4334', pil: 'd9d2c1', stone: 'd5cebd', granite: '8a8984', frame: 'f0eee8', glass: '2a3034', black: '1d1e20', cornice: 'ece8de' };
  // maten (108 px/m): pui tot 4,74 (ronde 2: 5,0, foto 2023 met pose sO: steen tot boven 4,7); witte dorpelband 5,2–5,57; ramen 1e 5,9–10,0 (bovenraam vanaf 8,9);
  // 2e 11,13–13,54, boog tot 14,28; kroonlijst 14,0–14,9, top 15,3. Pilaster 0,7 m; as op 1,88 m, breedte 1,25
  const PUI = 5.0, F1 = [5.9, 10.0], T1 = 8.9, F2 = [11.13, 13.54], CORN = 14.4, TOP = 15.1, WW = 1.25, P = 0.7;
  const AX = [1.88, W - 1.88].map(s);
  const holes = AX.flatMap((x) => [rect(x - WW / 2, F1[0], x + WW / 2, F1[1]), rect(x - WW / 2, F2[0], x + WW / 2, F2[1])]);
  k.mat('baksteen').slab(rect(s(P), PUI, s(W - P), CORN), 0, WALL, C.brick, { holes });
  for (const x of AX) {
    k.pane(x, F1[0], F1[1], WW, { colour: C.frame, glass: C.glass, cols: 2, transom: T1, top: { cols: 3, rows: 2 }, frame: 0.08 });
    k.pane(x, F2[0], F2[1], WW, { colour: C.frame, glass: C.glass, cols: 2, rail: 12.3, frame: 0.08 });
    k.mat('baksteen').arch(x, F2[1], WW + 0.1, 0.25, 0.25, WALL, WALL + 0.03, '5c392c');
    k.arch(x, F1[1], WW + 0.1, 0.2, 0.22, WALL, WALL + 0.03, '5c392c');
    k.mat('pleister').block(x - WW / 2 - 0.08, F2[0] - 0.1, 0, x + WW / 2 + 0.08, F2[0], WALL + 0.06, C.pil);
  }
  // dorpelband boven de pui
  k.mat('pleister').block(s(P), 5.2, 0, s(W - P), 5.57, WALL + 0.05, C.pil);
  // hoekpilasters (volle hoogte), kroonlijst op klossen
  k.block(L, PUI, 0, s(P), CORN, WALL + 0.1, C.pil);
  k.block(s(W - P), PUI, 0, R, CORN, WALL + 0.1, C.pil);
  for (const y of [7.0, 9.5, 12.0]) for (const [a, b] of [[0, P], [W - P, W]]) k.block(s(a), y, WALL + 0.1, s(b), y + 0.015, WALL + 0.11, 'c4bdab');
  k.mat('schrijnwerk').block(L, CORN, 0, R, TOP - 0.3, WALL + 0.06, C.cornice);
  k.ledge(L - 0.05, R + 0.05, TOP - 0.3, prof([[0.05, 0.08], [0.1, 0.4], [0.3, 0.55]]), C.cornice, { ends: true });
  for (let i = 0; i < 7; i++) { const x = L + 0.3 + ((W - 0.6) * i) / 6; k.block(x - 0.07, CORN, WALL + 0.06, x + 0.07, TOP - 0.3, WALL + 0.38, C.cornice); }
  roofBack(L, R, TOP, TOP + 1.8, 3.5, '4a4441', { uit: 0.3 });
  // natuurstenen pui met granieten plint
  k.mat('natuursteen');
  for (const [a, b] of [[0, P], [2.9, 3.3], [4.6, 5.0], [W - P + 0.05, W]]) {
    k.block(s(a), 0.7, 0, s(b), PUI, WALL + 0.14, C.stone);
    k.block(s(a), 0, 0, s(b), 0.7, WALL + 0.15, C.granite);
    for (let y = 1.2; y < 3.7; y += 0.5) k.block(s(a), y, WALL + 0.14, s(b), y + 0.012, WALL + 0.15, 'bfb8a7');
  }
  k.block(L, 3.7, 0, R, PUI, WALL + 0.14, C.stone);
  k.block(L, 4.2, WALL + 0.14, R, 4.212, WALL + 0.15, 'bfb8a7');
  k.ledge(L - 0.03, R + 0.03, PUI - 0.1, prof([[0.16, 0.06], [0.22, 0.1]]), C.stone, { ends: true });
  k.block(s(P), 0, 0, s(2.9), 0.5, WALL + 0.06, C.granite);
  k.block(s(5.0), 0, 0, s(W - P + 0.05), 0.5, WALL + 0.06, C.granite);
  k.mat('steenplaat').block(s(3.3), 3.15, 0, s(4.6), 3.7, WALL + 0.06, C.black);
  // ONLY & SONS: witte letters op het zwarte bord (Commons 2023)
  merkBord(k, 'ONLY & SONS', { x: s(3.95), y: 3.2, z: WALL + 0.06, w: 1.25, h: 0.45, bord: false, fg: 'f4f4f0', font: 'archivo', depth: 0.03 });
  shopGlass(s(P), s(2.9), 0.5, 3.7, C.black, { cols: 1, frame: 0.06 });
  shopGlass(s(3.3), s(4.6), 0.0, 3.15, C.black, { cols: 1, frame: 0.06 });
  shopGlass(s(5.0), s(W - P + 0.05), 0.5, 3.7, C.black, { cols: 1, frame: 0.06 });
}

// ── Strook in het BAG-gat 22|24 (0,32 m): leigrijze kozijnstijl van de pui van 24 (2023), daarboven pleister. ──
const g24 = gevel('0014100010920545', [51.5, 230.3], [54.1, 236.2]);
const gS = gapStrip([51.4, 230.0], [51.5, 230.3], g24);
{
  k.node('h24-strook');
  const W = gS.breedte, L = -W / 2, R = W / 2;
  k.mat('steenplaat').block(L - 0.02, 0, 0, R + 0.02, 4.6, WALL + 0.12, '484c51');
  k.mat('pleister').block(L - 0.02, 4.6, 0, R + 0.02, 14.6, WALL, 'e6e0d0');
}

// ── Herestraat 24 (BAG 0014100010920545, ook Gelkingestraat 13; gemeentelijk monument, eclectisch; OSM:
//    kledingwinkel): leigrijze pui met hoge smalle glasvakken en lichtgevende oranje letters Superdry., alleen
//    schuin gezien (Commons 2023, rand van de foto's van 22). Bovenbouw geschat: gepleisterde eclectische gevel,
//    drie assen, vier bouwlagen, kroonlijst (3D BAG 15,6). ──
{
  k.node('h24-voor');
  const W = g24.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'e6e0d0', stuc: 'f0ece2', frame: 'f2f1ec', glass: '2a3034', slate: '484c51', orange: 'f07a2a' };
  const PUI = 4.6, CORN = 14.6, WW = 1.15;
  const FL = [[5.4, 7.9], [8.6, 10.8], [11.5, 13.3]];
  const AX = [1.25, 3.22, 5.2].map(s);
  const holes = AX.flatMap((x) => FL.map(([a, b]) => rect(x - WW / 2, a, x + WW / 2, b)));
  k.mat('pleister').slab(rect(L, PUI, R, CORN), 0, WALL, C.wall, { holes });
  for (const x of AX) {
    for (const [a, b] of FL) {
      k.pane(x, a, b, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: b - 0.5, top: { cols: 2 }, frame: 0.08 });
      k.mat('pleister');
      for (const xx of [x - WW / 2 - 0.12, x + WW / 2]) k.block(xx, a, WALL - 0.01, xx + 0.12, b + 0.1, WALL + 0.06, C.stuc);
      k.block(x - WW / 2 - 0.18, b + 0.05, WALL - 0.01, x + WW / 2 + 0.18, b + 0.25, WALL + 0.1, C.stuc);
      k.block(x - WW / 2 - 0.1, a - 0.08, 0, x + WW / 2 + 0.1, a, WALL + 0.08, C.stuc);
    }
  }
  k.ledge(L, R, 8.2, prof([[0.03, 0.06], [0.07, 0.12]]), C.stuc, { ends: true });
  k.ledge(L, R, 11.1, prof([[0.03, 0.06], [0.07, 0.12]]), C.stuc, { ends: true });
  k.ledge(L - 0.05, R + 0.05, CORN, prof([[0.06, 0.1], [0.15, 0.25], [0.35, 0.5], [0.45, 0.7]]), C.stuc, { ends: true });
  roofBack(L, R, CORN + 0.7, CORN + 2.2, 3.5, '45403d', { uit: 0.2 });
  // leigrijze pui
  k.mat('steenplaat');
  k.block(L, 3.7, 0, R, PUI, WALL + 0.14, C.slate);
  for (const v of [0, 1.7, 3.4, 5.1, W - 0.25]) k.block(s(v), 0, 0, s(Math.min(W, v + 0.25)), 3.7, WALL + 0.14, C.slate);
  merkBord(k, 'Superdry', { x: s(3.6), y: 3.8, z: WALL + 0.14, w: 1.8, h: 0.5, tekst: 'Superdry.', bord: false, fg: C.orange, font: 'archivoBlack', slant: 0.15, depth: 0.04 });
  for (const [a, b] of [[0.25, 1.7], [1.95, 3.4], [3.65, 5.1], [5.35, W - 0.25]]) shopGlass(s(a), s(b), 0.0, 3.7, C.slate, { cols: 1, transom: 2.9, frame: 0.05 });
}

save('herestraat-10', k, [
  { knoop: 'h18-voor', bag: '0014100010920544', gevel: g18 },
  { knoop: 'h20-voor', bag: '0014100010958774', gevel: g20 },
  { knoop: 'h22-voor', bag: '0014100010948916', gevel: g22 },
  { knoop: 'h24-strook', bag: '0014100010920545', gevel: gS },
  { knoop: 'h24-voor', bag: '0014100010920545', gevel: g24 },
], { bron: 'docs/panden/herestraat-10.md', append: true });
for (const [n, g] of Object.entries({ g18, g20, g22, gS, g24 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','), 'links', g.links.join(','));
