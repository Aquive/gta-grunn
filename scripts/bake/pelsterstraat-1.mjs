// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Pelsterstraat, plak 1: oostwand (even nrs) vlak ten zuiden van de Vismarkt, BAG 0014100010958877: nr 2 (zes traveeën,
// rode baksteen, schilddak), een smal zwart bekleed pand met Etos op de begane grond, nr 4 (RCE 18656, hoekpand met
// stoep, hek en kelder) en de zwarte zijgevel van nr 4 langs het steegje. Zie docs/panden/pelsterstraat-1.md.
// Niet gebakken (geen bruikbare foto): Pelsterstraat 1-1, 5-7 (westwand) en 8-10 (oostwand zuidelijk).
// Vismarkt 20 (0014100010933687) en 0014100010919561 (Vismarkt 18) zijn al gebakken in vismarkt-12-24 / vismarkt-33-41.
// Bakken: node scripts/bake/pelsterstraat-1.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';
import { gevel, save, bagPand } from './pandData.mjs';
import { edgePlacement } from '../../src/lib/panden.js';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0) naar de nok (y1, z = -diep), met zijwangen. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
/** Deel van een gevellijn (s0..s1 vanaf de linkerhoek) met dezelfde uitstek als `g`. */
const sub = (g, bag, s0, s1) => {
  const L = g.breedte, e = [(g.rechtsHoek[0] - g.links[0]) / L, (g.rechtsHoek[1] - g.links[1]) / L];
  const P = (s) => [g.links[0] + e[0] * s, g.links[1] + e[1] * s];
  const pl = edgePlacement(P(s0), P(s1), bagPand(bag).footprint);
  const anker = [+(pl.anker[0] + pl.normaal[0] * g.uit).toFixed(3), +(pl.anker[1] + pl.normaal[1] * g.uit).toFixed(3)];
  return { ...pl, anker, uit: g.uit, links: P(s0), rechtsHoek: P(s1) };
};

const BAG = '0014100010958877';
// gevellijn aan de Pelsterstraat: noordhoek (links gezien vanaf de straat) → zuidhoek (rechts), 19,2 m
const gP = gevel(BAG, [-23.4, 247.3], [-15.3, 264.7]);
const B2 = 11.8, BE = 2.4; // breedte nr 2 en het smalle Etos-pand; nr 4 = rest
const g2 = sub(gP, BAG, 0, B2), gE = sub(gP, BAG, B2, B2 + BE), g4 = sub(gP, BAG, B2 + BE, gP.breedte);
// zijgevel van nr 4 langs het steegje (west → oost, gezien vanaf het zuiden)
const gS = gevel(BAG, [-15.3, 264.7], [7.1, 255.1]);
const gZ = sub(gS, BAG, 0, 9.0);

// ═══════════════ Pelsterstraat 2 (BAG 0014100010958877, noordelijk deel): zes traveeën rode baksteen met witte schuiframen, ronde
//   ontlastingsboogjes, forse witte kroonlijst, donker pannen schilddak met dakramen. Begane grond: vijf hoge vensters en de
//   deur met witte omlijsting en trap in de vierde travee. Gezien: Commons 'Groningen Pelsterstraat 2.JPG' (CWKramer, 2010).
//   RCE 18655: negentiende-eeuws pand met zes traveeën, roedenverdeling, omlijste deur. ═══
const C2 = { brick: '6f4439', arch: '7c5042', frame: 'f2efe6', sill: '5a5f66', cornice: 'efece3', glass: '2b3338', door: '1f2b2c', roof: '3a3d45', plinth: '2f3944', step: '8d8a84' };
{
  k.node('pe2-voor');
  const W = g2.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AX = [1.0, 2.96, 4.92, 6.88, 8.84, 10.8]; // axen vanaf links
  const G = [1.15, 4.35], F1 = [5.35, 7.95], EAVE = 8.65, WW = 1.2;
  const holes = [];
  for (let i = 0; i < 6; i++) { if (i !== 3) holes.push(rect(s(AX[i] - WW / 2), G[0], s(AX[i] + WW / 2), G[1])); holes.push(rect(s(AX[i] - WW / 2), F1[0], s(AX[i] + WW / 2), F1[1])); }
  holes.push(rect(s(AX[3] - 0.5), 0.5, s(AX[3] + 0.5), 3.3));
  k.mat('baksteen').slab(rect(L, 0.45, R, EAVE), 0, WALL, C2.brick, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.45, WALL + 0.04, C2.plinth);
  for (let i = 0; i < 6; i++) {
    const x = s(AX[i]);
    if (i !== 3) {
      k.pane(x, G[0], G[1], WW, { colour: C2.frame, glass: C2.glass, cols: 2, rows: 4, transom: 2.8, frame: 0.07, bar: 0.03 });
      k.mat('natuursteen').block(x - WW / 2 - 0.08, G[0] - 0.06, 0, x + WW / 2 + 0.08, G[0] + 0.02, WALL + 0.1, C2.sill);
      k.mat('baksteen').arch(x, G[1] + 0.02, WW + 0.3, 0.12, 0.2, WALL, WALL + 0.03, C2.arch);
    }
    k.pane(x, F1[0], F1[1], WW, { colour: C2.frame, glass: C2.glass, cols: 2, rows: 4, transom: 6.6, frame: 0.07, bar: 0.03 });
    k.mat('natuursteen').block(x - WW / 2 - 0.08, F1[0] - 0.06, 0, x + WW / 2 + 0.08, F1[0] + 0.02, WALL + 0.1, C2.sill);
    k.mat('baksteen').arch(x, F1[1] + 0.02, WW + 0.3, 0.12, 0.2, WALL, WALL + 0.03, C2.arch);
  }
  // deur met witte omlijsting (pilasters, kalf), bovenlicht met glas-in-lood, drie treden
  const dx = s(AX[3]);
  k.pane(dx, 0.5, 3.3, 0.9, { z: WALL - 0.1, colour: C2.door, glass: '4a5a50', panel: 2.1, panelColour: C2.door, transom: 2.35, frame: 0.07, cols: 2, rows: 1 });
  k.mat('pleister').block(dx - 0.78, 0.5, 0, dx - 0.5, 3.45, WALL + 0.1, C2.frame).block(dx + 0.5, 0.5, 0, dx + 0.78, 3.45, WALL + 0.1, C2.frame).block(dx - 0.85, 3.3, 0, dx + 0.85, 3.6, WALL + 0.16, C2.frame);
  k.mat('natuursteen').block(dx - 1.0, 0, 0, dx + 1.0, 0.16, WALL + 0.9, C2.step).block(dx - 0.9, 0.16, 0, dx + 0.9, 0.32, WALL + 0.6, C2.step).block(dx - 0.82, 0.32, 0, dx + 0.82, 0.5, WALL + 0.3, C2.step);
  // kroonlijst
  k.mat('pleister').ledge(L - 0.1, R + 0.1, EAVE, prof([[0.12, 0.2], [0.4, 0.22], [0.62, 0.3]]), C2.cornice, { ends: true });
  roofBack(L, R, EAVE + 0.74, 12.2, 6.0, C2.roof, { uit: 0.55 });
}

// ═══════════════ Smal pand tussen nr 2 en nr 4 (BAG zelfde pand, adres 2-1/2a-2c): zwart (geteerd/leien) bovenpui met één
//   raam, wit kastvormig balkon boven de winkel, begane grond Etos met witte pui en glazen deur. Gezien: Commons
//   'Groningen Pelsterstraat 4.JPG' (CWKramer, 2010), links; breedte geschat. ═══
const CE = { slate: '26282c', frame: 'f2efe6', white: 'd2d0c8', glass: '2b3338', band: '8c9096', roof: '3a3d45' };
{
  k.node('pe-etos-voor');
  const W = gE.breedte, L = -W / 2, R = W / 2, EAVE = 7.4;
  k.mat('pleister').slab(rect(L, 3.2, R, EAVE), 0, WALL, CE.slate, { holes: [rect(-0.55, 5.4, 0.55, 7.0)] });
  k.pane(0, 5.4, 7.0, 1.1, { colour: CE.frame, glass: CE.glass, cols: 2, rows: 3, frame: 0.07, bar: 0.03 });
  k.mat('pleister').block(L, 3.3, 0, R, 4.7, WALL + 0.2, CE.white); // wit kastvormig uitbouwtje boven de winkel
  k.mat('pleister').block(L, 0, 0, R, 3.2, WALL, CE.white);
  k.pane(0, 0.2, 3.1, W - 0.3, { z: WALL - 0.06, colour: CE.frame, glass: CE.glass, cols: 2, rows: 1, transom: 2.5, frame: 0.06 });
  k.mat('pleister').block(L, 3.0, WALL, R, 3.25, WALL + 0.14, CE.band);
  merkBord(k, 'Etos', { x: 0, y: 3.4, z: WALL + 0.21, w: 1.7, h: 0.5, tekst: 'etos', bord: false, depth: 0.03 });
  k.mat('pleister').ledge(L, R, EAVE, prof([[0.06, 0.1], [0.16, 0.1]]), CE.white, { ends: true });
  roofBack(L, R, EAVE + 0.3, 9.4, 5.0, CE.roof, { uit: 0.2 });
}

// ═══════════════ Pelsterstraat 4 (BAG zelfde pand, RCE 18656): hoekpand, drie traveeën rode baksteen met witte omlijstingen en
//   ronde boogjes, drie lagen (de bovenste lager) onder witte kroonlijst en klein pannen schilddak; hoge stoep met
//   smeedijzeren hek, deur links met omlijsting, kelderramen. Gezien: Commons 'Groningen Pelsterstraat 4.JPG' (CWKramer, 2010). ═══
const C4 = { brick: '643c33', arch: '714a3d', frame: 'f2efe6', glass: '2b3338', door: '1e2a26', cornice: 'efece3', roof: '9b4a35', iron: '1d1f22', step: '8d8a84', sill: '5a5f66', plinth: '2f3944' };
{
  k.node('pe4-voor');
  const W = g4.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const AX = [W * 0.2, W * 0.5, W * 0.81], WW = 1.1;
  const G = [1.7, 4.5], F1 = [5.4, 7.5], F2 = [7.85, 8.85], EAVE = 9.3, KEL = [0.2, 1.05];
  const holes = [];
  for (const x of AX) holes.push(rect(s(x - WW / 2), F1[0], s(x + WW / 2), F1[1]), rect(s(x - WW / 2 + 0.05), F2[0], s(x + WW / 2 - 0.05), F2[1]));
  holes.push(rect(s(AX[1] - WW / 2), G[0], s(AX[1] + WW / 2), G[1]), rect(s(AX[2] - WW / 2 - 0.05), G[0], s(AX[2] + WW / 2 + 0.05), G[1]), rect(s(AX[0] - 0.45), 1.15, s(AX[0] + 0.45), 4.2));
  holes.push(rect(s(AX[1] - 0.5), KEL[0], s(AX[1] + 0.5), KEL[1]), rect(s(AX[2] - 0.5), KEL[0], s(AX[2] + 0.5), KEL[1]));
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C4.brick, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.18, WALL + 0.04, C4.plinth);
  for (const x of AX) {
    k.pane(s(x), F1[0], F1[1], WW, { colour: C4.frame, glass: C4.glass, cols: 2, rows: 3, transom: 6.45, frame: 0.07, bar: 0.03 });
    k.pane(s(x), F2[0], F2[1], WW - 0.1, { colour: C4.frame, glass: C4.glass, cols: 2, rows: 2, frame: 0.06, bar: 0.03 });
    k.mat('baksteen').arch(s(x), F1[1] + 0.02, WW + 0.3, 0.1, 0.18, WALL, WALL + 0.03, C4.arch);
  }
  k.pane(s(AX[1]), G[0], G[1], WW, { colour: C4.frame, glass: C4.glass, cols: 2, rows: 4, transom: 3.5, frame: 0.07, bar: 0.03 });
  k.pane(s(AX[2]), G[0], G[1], WW + 0.1, { colour: C4.frame, glass: C4.glass, cols: 2, rows: 4, transom: 3.5, frame: 0.07, bar: 0.03 });
  k.pane(s(AX[1]), KEL[0], KEL[1], 1.0, { colour: C4.iron, glass: C4.glass, cols: 2, rows: 2, frame: 0.05 });
  k.pane(s(AX[2]), KEL[0], KEL[1], 1.0, { colour: C4.iron, glass: C4.glass, cols: 2, rows: 2, frame: 0.05 });
  // deur met omlijsting links
  const dx = s(AX[0]);
  k.pane(dx, 1.15, 3.7, 0.85, { z: WALL - 0.1, colour: C4.door, glass: '4a5a50', panel: 2.9, panelColour: C4.door, transom: 3.2, frame: 0.06 });
  k.mat('pleister').block(dx - 0.62, 1.15, 0, dx - 0.45, 4.3, WALL + 0.1, C4.frame).block(dx + 0.45, 1.15, 0, dx + 0.62, 4.3, WALL + 0.1, C4.frame).block(dx - 0.65, 4.2, 0, dx + 0.65, 4.4, WALL + 0.14, C4.frame);
  k.mat('natuursteen').block(dx - 0.8, 0.45, 0, dx + 0.8, 0.65, WALL + 0.9, C4.step).block(dx - 0.8, 0.65, 0, dx + 0.8, 0.85, WALL + 0.65, C4.step).block(dx - 0.8, 0.85, 0, dx + 0.8, 1.1, WALL + 0.4, C4.step);
  k.mat('natuursteen').block(s(AX[1] - 0.8), 1.1, 0, R + 0.02, 1.2, WALL + 0.45, C4.step); // stoep/ bordes voor de ramen
  // smeedijzeren hek langs de stoep (staafjes + leuning)
  k.mat('ijzer');
  for (let x = s(AX[0] + 0.85); x < R; x += 0.22) k.block(x, 1.2, WALL + 0.4, x + 0.02, 2.1, WALL + 0.42, C4.iron);
  k.block(s(AX[0] + 0.85), 2.05, WALL + 0.4, R, 2.12, WALL + 0.44, C4.iron).block(s(AX[0] + 0.85), 1.2, WALL + 0.4, R, 1.26, WALL + 0.44, C4.iron);
  for (const x of AX.slice(1)) k.mat('natuursteen').block(s(x) - 0.65, G[0] - 0.06, 0, s(x) + 0.65, G[0] + 0.02, WALL + 0.1, C4.sill).block(s(x) - 0.65, F1[0] - 0.06, 0, s(x) + 0.65, F1[0] + 0.02, WALL + 0.1, C4.sill);
  k.mat('pleister').ledge(L - 0.12, R + 0.12, EAVE, prof([[0.1, 0.2], [0.35, 0.22], [0.55, 0.35]]), C4.cornice, { ends: true });
  roofBack(L, R, EAVE + 0.62, 11.3, 5.5, C4.roof, { uit: 0.5 });
}

// ═══════════════ Zijgevel nr 4 langs het steegje: zwart geteerde baksteen (gezien: hoge zwarte zijmuur met ijzeren poort en schoorsteen)
//   met enkele witte vensters boven en een schoorsteen. Gezien: Commons 'Groningen Pelsterstraat 4.JPG', rechts. Indeling geschat. ═══
{
  k.node('pe4-zij');
  const W = gZ.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 8.6;
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, '25262a', { holes: [rect(s(1.4), 5.0, s(2.5), 7.2), rect(s(4.4), 5.0, s(5.5), 7.2), rect(s(7.0), 5.0, s(8.1), 7.2)] });
  for (const x of [1.95, 4.95, 7.55]) k.pane(s(x), 5.0, 7.2, 1.1, { colour: 'f2efe6', glass: '2b3338', cols: 2, rows: 3, frame: 0.07, bar: 0.03 });
  k.mat('ijzer').block(s(2.0), 0, 0.02, s(3.4), 3.3, 0.06, '1d1f22'); // poort
  k.mat('pleister').ledge(L, R, EAVE, prof([[0.08, 0.12], [0.3, 0.14]]), 'efece3', { ends: true });
  roofBack(L, R, EAVE + 0.26, 11.0, 5.0, '3a3d45', { uit: 0.3 });
}

save('pelsterstraat-1', k, [
  { knoop: 'pe2-voor', bag: BAG, gevel: g2 },
  { knoop: 'pe-etos-voor', bag: BAG, gevel: gE },
  { knoop: 'pe4-voor', bag: BAG, gevel: g4 },
  { knoop: 'pe4-zij', bag: BAG, gevel: gZ },
], { bron: 'docs/panden/pelsterstraat-1.md', append: true });
for (const [n, g] of Object.entries({ gP, g2, gE, g4, gZ })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2));
