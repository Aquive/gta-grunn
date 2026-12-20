// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Butjesstraat, plak 1: Oude Ebbingestraat 52 (trapgevel 1900, hoek Butjesstraat) met zijgevel, en het fabriekspand
// Insulinde (Butjesstraat 2-4g). Zie docs/panden/butjesstraat-1.md.
// Bakken: node scripts/bake/butjesstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile, gableOutline } from './kit.mjs';
import { loadMerkFonts, merkBord, letters } from './merk.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dakvlak achter de gevel (lessenaar): van de dakgoot (y0, vlak vóór de muur) naar de nok (y1) op `diep` achter de muur. */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);
const archHole = (x, y0, y1, w, rise) => [[x - w / 2, y0], [x + w / 2, y0], ...k.roundTop(x, y1, w, { rise }).reverse()];

// ═══════════════ Oude Ebbingestraat 52 (BAG 0014100010927595, rijksmonument 18642, 1900, G. Nijhuis): neorenaissancegevel met
//   trapgevel, rode baksteen met gele speklagen en gele omlijstingen; schelpnissen boven de vensters, beelden van de twee Johannessen.
//   Gezien: Commons LG-Groningen- 182 en 183 (Effeietsanders, 2013-09-08, CC BY-SA 3.0 nl). Hoogtes uit de foto (± 0,3 m). ═══
const gO = gevel('0014100010927595', [-35.9, -156.5], [-38.2, -161.7]); // oostgevel (Oude Ebbingestraat), gezien vanaf de straat
const gZ = gevel('0014100010927595', [-50.7, -151.6], [-35.9, -156.5]); // zuidgevel (Butjesstraat), 15,6 m
const C52 = { brick: '8a3a2b', yellow: 'a88e55', white: 'dcd8cc', plint: '3a3b3d', navy: '102a63', red: 'c4192b', roof: '4d4d52', stucco: 'a88a4a', glass: '27333a', frame: 'e4e0d4', door: '4a2e1c' };
{
  k.node('oe52-voor');
  const W = gO.breedte, L = -W / 2, R = W / 2;
  const EAVE = 8.5, XA = [-1.75, 0, 1.75];
  // verdiepingen: begane grond wit (stuc) tot 5,2 m; eerste verdieping 5,5-7,8 m met schelpbogen; tweede verdieping 8,9-10,5 m
  const holes1 = XA.map((x) => rect(x - 0.58, 5.5, x + 0.58, 7.7));
  k.mat('baksteen').slab(rect(L, 5.2, R, EAVE), 0, WALL, C52.brick, { holes: holes1 });
  // gele speklagen (horizontale banden) over de baksteenplaat tussen de vensters
  for (let y = 5.45; y < EAVE - 0.1; y += 0.5) {
    k.mat('natuursteen').block(L, y, WALL - 0.01, R, y + 0.1, WALL + 0.02, C52.yellow);
  }
  // topgevel (trapgevel): rode baksteen, dezelfde gele speklagen
  const top = gableOutline('trap', { x0: L, x1: R, y0: EAVE, top: 12.2, neck: 1.0, steps: 3 });
  k.mat('baksteen').slab(top, 0, WALL, C52.brick, { holes: [rect(-0.45, 9.0, 0.45, 10.9)] });
  for (let y = 8.75; y < 11.4; y += 0.5) {
    const half = W / 2 - Math.min(3, Math.floor((y - EAVE) / 0.925)) * 0.78 - 0.1;
    k.mat('natuursteen').block(-half, y, WALL - 0.01, half, y + 0.1, WALL + 0.02, C52.yellow);
  }
  // vensters: eerste verdieping (hoge schuiframen, 6 ruiten), tweede verdieping (één venster in de top)
  for (const x of XA) {
    k.pane(x, 5.5, 7.7, 1.16, { colour: C52.frame, glass: C52.glass, cols: 2, rows: 3, transom: 6.9, frame: 0.07, bar: 0.03 });
    k.mat('natuursteen').block(x - 0.82, 5.5, WALL - 0.01, x - 0.58, 7.7, WALL + 0.05, C52.yellow); // gele omlijsting
    k.block(x + 0.58, 5.5, WALL - 0.01, x + 0.82, 7.7, WALL + 0.05, C52.yellow);
    k.block(x - 0.82, 7.7, WALL - 0.01, x + 0.82, 7.95, WALL + 0.06, C52.yellow);
    k.block(x - 0.7, 5.34, 0, x + 0.7, 5.5, WALL + 0.1, '8c8a86'); // dorpel
    // schelpnis boven het venster: halve schijf met waaier
    k.mat('natuursteen').slab(archHole(x, 8.0, 8.0, 1.5, 0.52), WALL - 0.01, WALL + 0.05, C52.yellow);
    for (let i = -3; i <= 3; i++) k.block(x + i * 0.19 - 0.02, 8.04, WALL + 0.04, x + i * 0.19 + 0.02, 8.38 - Math.abs(i) * 0.06, WALL + 0.07, C52.brick);
    // smeedijzeren muuranker tussen de vensters
  }
  for (const x of [-0.875, 0.875]) k.mat('ijzer').block(x - 0.04, 6.0, WALL, x + 0.04, 7.0, WALL + 0.07, '25262a');
  k.mat('schrijnwerk');
  k.pane(0, 9.0, 10.9, 0.9, { colour: C52.frame, glass: C52.glass, cols: 2, rows: 3, transom: 10.2, frame: 0.07, bar: 0.03 });
  // beeldnissen in de top met de twee Johannessen
  for (const x of [-1.25, 1.25]) {
    k.mat('natuursteen').slab(archHole(x, 9.0, 9.35, 0.55, 0.28), WALL - 0.01, WALL + 0.05, C52.yellow);
    k.mat('natuursteen').block(x - 0.07, 9.05, WALL + 0.04, x + 0.07, 9.85, WALL + 0.12, 'e3dcc8');
  }
  // kroonlijst (gele band met klauwstuk-consoles) en pinakel
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.05, 0.1], [0.14, 0.16], [0.24, 0.2]]), C52.yellow, { ends: true });
  k.block(-0.18, 12.2, WALL - 0.04, 0.18, 12.9, WALL + 0.06, C52.yellow);
  k.block(-0.08, 12.9, WALL - 0.02, 0.08, 13.3, WALL + 0.04, C52.yellow);
  // begane grond: witte stuc-pui met Handyman (2013; geen latere foto van de zaak)
  k.mat('pleister').slab(rect(L, 0, R, 5.2), 0, WALL, C52.white, { holes: [rect(L + 0.95, 0.5, R - 0.65, 3.0), rect(R - 0.55, 0.5, R - 0.05, 2.9)] });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.06, '5a5b5d'); // plint
  k.pane((L + 0.95 + R - 0.65) / 2, 0.5, 3.0, W - 1.6 - 0.0, { z: WALL - 0.08, colour: C52.frame, glass: '3b4d58', cols: 4, rows: 1, frame: 0.05, bar: 0.04 });
  k.pane(R - 0.3, 0.5, 2.9, 0.5, { z: WALL - 0.08, colour: C52.door, glass: '2b2018', panel: 1.8, frame: 0.06 });
  // fascia: wit bord met HANDYMAN (marineblauw) en rood paneel met witte tekst, blauwe onderband
  k.mat('pleister').block(L + 0.8, 3.0, WALL - 0.02, R - 0.1, 3.85, WALL + 0.12, 'efece6');
  merkBord(k, 'Handyman', { x: (L + 0.8 + R - 0.1) / 2 + 0.3, y: 3.15, z: WALL + 0.12, w: W - 2.4, h: 0.55, tekst: 'HANDYMAN', fg: C52.navy, font: 'archivoBlack', bord: false, frac: 0.8, depth: 0.03 });
  // logo: twee handen als blauwe vierkantjes in een witte tegel (vereenvoudigd)
  k.mat('neon').block(L + 0.95, 3.2, WALL + 0.12, L + 1.35, 3.62, WALL + 0.16, C52.red);
  k.block(L + 1.03, 3.28, WALL + 0.16, L + 1.27, 3.54, WALL + 0.19, 'efece6');
  k.mat('schrijnwerk').block(L + 0.8, 2.3, WALL - 0.02, R - 0.1, 3.0, WALL + 0.1, C52.red);
  merkBord(k, 'Handyman', { x: (L + 0.8 + R - 0.1) / 2, y: 2.4, z: WALL + 0.1, w: W - 1.7, h: 0.5, tekst: 'GRATIS PRINTER PAPIER', fg: 'f4f1ea', font: 'archivoBlack', bord: false, frac: 0.55, depth: 0.02 });
  k.mat('schrijnwerk').block(L + 0.95, 0.5, WALL - 0.03, R - 0.65, 0.95, WALL + 0.08, C52.navy);
  // pilasters en consoles op de hoek (links)
  k.mat('pleister').block(L - 0.04, 0.5, 0, L + 0.34, 5.2, WALL + 0.12, C52.white);
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, 5.2, prof([[0.04, 0.08], [0.12, 0.14], [0.2, 0.18]]), C52.yellow, { ends: true });
  // dak achter de trapgevel: zadeldak met de nok loodrecht op de gevel; twee vlakken die de schil laten volgen
  k.mat('dak');
  k.add([[L, EAVE, -0.0], [R, EAVE, -0.0], [R, EAVE + 1.2, -3.0], [L, EAVE + 1.2, -3.0]], [[0, 1, 2, 3]], C52.roof);
}
{
  k.node('oe52-zuid');
  const W = gZ.breedte, L = -W / 2, R = W / 2, s = (v) => L + v; // x = 0 midden; links = west, rechts = oost (gevel van het gebouw met de trapgevel)
  const EAVE = 8.3;
  // zijgevel (Butjesstraat): geel gestuct, twee verdiepingen met smalle schuiframen, begane grond wit met etalageruiten; geschat
  const AX = []; for (let x = 1.2; x < W - 2.2; x += 1.95) AX.push(x);
  const holes = [];
  for (const x of AX) holes.push(rect(s(x - 0.5), 4.6, s(x + 0.5), 6.7), rect(s(x - 0.45), 7.0, s(x + 0.45), 8.0));
  k.mat('pleister').slab(rect(L, 3.8, R, EAVE), 0, WALL, C52.stucco, { holes });
  for (const x of AX) {
    k.pane(s(x), 4.6, 6.7, 1.0, { colour: C52.frame, glass: C52.glass, cols: 2, rows: 3, transom: 6.0, frame: 0.07, bar: 0.03 });
    k.pane(s(x), 7.0, 8.0, 0.9, { colour: C52.frame, glass: C52.glass, cols: 2, rows: 2, frame: 0.06, bar: 0.03 });
    k.mat('pleister').block(s(x) - 0.6, 4.5, 0, s(x) + 0.6, 4.6, WALL + 0.06, C52.frame);
  }
  const gh = [rect(R - 3.2, 0.5, R - 0.4, 3.3), rect(R - 5.0, 0.5, R - 3.7, 3.3), rect(s(2.4), 0.5, s(3.5), 3.3), rect(s(0.5), 0.5, s(1.7), 3.3)];
  k.mat('pleister').slab(rect(L, 0, R, 3.8), 0, WALL, C52.white, { holes: gh });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.5, WALL + 0.05, '5a5b5d');
  for (const h of gh) {
    const cx = (h[0][0] + h[1][0]) / 2, w = h[1][0] - h[0][0];
    k.pane(cx, 0.5, 3.3, w - 0.1, { z: WALL - 0.08, colour: '3a3b3d', glass: '3b4d58', cols: Math.max(1, Math.round(w / 1.2)), rows: 1, transom: 2.7, frame: 0.06, bar: 0.04 });
  }
  k.mat('pleister').ledge(L - 0.05, R + 0.05, 3.8, prof([[0.04, 0.1], [0.12, 0.15]]), C52.white, { ends: true });
  k.mat('natuursteen').ledge(L - 0.05, R + 0.05, EAVE, prof([[0.06, 0.1], [0.2, 0.16], [0.36, 0.2]]), C52.frame, { ends: true });
  roofBack(L, R, EAVE + 0.3, 12.0, 6.5, C52.roof, { uit: 0.35 });
}

// ═══════════════ Insulinde, Butjesstraat 2-4g (BAG 0014100010923189 en 0014100010937240, fabriekspand, 1915/1938): vier smalle
//   gevels van donkere baksteen met driedelige boogvensters, ruitvormige speklagen, muurankers en een tandlijst onder de
//   goot; boven de deur van nr. 2 staat INSULINDE in lichte baksteen. Gezien: Commons 'Groningen - fabriekspand Insulinde' (2016-02-19). ═══
const gA = gevel('0014100010923189', [-63.5, -142.6], [-70.8, -139.9]); // links gezien vanaf de straat = oost
const gB = gevel('0014100010937240', [-70.8, -139.9], [-77.3, -137.7]);
const CI = { brick: '4f2c22', light: '9a8456', trim: '8a7550', glass: '3d3a2c', frame: '3a2f26', roof: '4a4540', door: '2d221a', gold: 'caa45c' };
const insFront = (naam, g, bays, eave, roofTop) => {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const holes = [];
  const info = [];
  let x0 = L;
  for (const b of bays) {
    const xc = x0 + b.w / 2;
    info.push({ ...b, x0, xc });
    const bw = b.w;
    for (let i = -1; i <= 1; i++) {
      holes.push(archHole(xc + i * (bw * 0.22), 4.2, 6.6, bw * 0.15, 0.22));
      holes.push(archHole(xc + i * (bw * 0.22), 8.2, 10.4 - 0.0 + (eave > 11.2 ? 0.2 : 0), bw * 0.15, 0.22));
    }
    // begane grond
    if (b.ground === 'deur') holes.push(archHole(xc - 0.25, 0.1, 2.9, 1.15, 0.35));
    if (b.ground === 'raam') holes.push(archHole(xc, 0.9, 2.9, 1.45, 0.35));
    if (b.ground === 'poort') holes.push(archHole(xc, 0.1, 3.0, 1.9, 0.5));
    if (b.ground === 'klein') holes.push(archHole(xc, 0.1, 2.6, 0.9, 0.3));
    x0 += b.w;
  }
  k.mat('baksteen').slab(rect(L, 0, R, eave), 0, WALL, CI.brick, { holes });
  for (const b of info) {
    const { xc, w: bw } = b;
    for (let i = -1; i <= 1; i++) {
      const x = xc + i * (bw * 0.22), ww = bw * 0.15;
      for (const [y0, y1] of [[4.2, 6.6], [8.2, eave > 11.2 ? 10.6 : 10.4]]) {
        k.pane(x, y0, y1, ww, { colour: CI.frame, glass: CI.glass, cols: 1, rows: 4, frame: 0.05, bar: 0.03, arched: 0.22 });
        k.arch(x, y1, ww + 0.14, 0.22, 0.14, WALL - 0.02, WALL + 0.04, CI.light);
      }
    }
    // ruitpatroon (speklagen) boven de eerste verdieping: diagonale stenen in lichte baksteen
    const dw = bw * 0.62, cx = xc;
    for (let j = 0; j < 4; j++) {
      const y = 6.95 + j * 0.27;
      for (let i = -2; i <= 2; i++) {
        const o = (j % 2 ? 0.5 : 0) * dw / 5;
        const x = cx + i * dw / 5 + o - dw / 10;
        if (Math.abs(x - cx) > dw / 2) continue;
        k.mat('baksteen').block(x - 0.2, y, WALL - 0.01, x + 0.2, y + 0.07, WALL + 0.02, CI.light);
      }
    }
    // muuranker (kruis) en lichte bogen
    k.mat('ijzer').block(b.x0 + 0.1, 7.2, WALL, b.x0 + 0.2, 7.8, WALL + 0.06, '1b1a19');
    k.block(b.x0 + 0.05, 7.45, WALL, b.x0 + 0.25, 7.55, WALL + 0.06, '1b1a19');
    // begane grond: deur, raam, poort
    k.mat('schrijnwerk');
    if (b.ground === 'deur') {
      k.pane(xc - 0.25, 0.1, 2.9, 1.0, { z: WALL - 0.08, colour: CI.door, glass: '3f3524', panel: 2.1, frame: 0.07, arched: 0.35 });
      k.mat('baksteen'); k.arch(xc - 0.25, 2.9, 1.15 + 0.18, 0.35, 0.22, WALL - 0.02, WALL + 0.05, CI.light);
      // INSULINDE in lichte baksteenletters op de boog
      k.mat('natuursteen');
      letters(k, 'INSULINDE', xc - 0.25, 3.55, WALL + 0.02, 1.5, 0.3, { font: 'archivoBlack', colour: '8a7a52', depth: 0.05 });
    }
    if (b.ground === 'raam') {
      k.pane(xc, 0.9, 2.9, 1.45, { z: WALL - 0.08, colour: CI.frame, glass: '4a4022', cols: 2, rows: 2, transom: 2.3, frame: 0.07, bar: 0.04, arched: 0.35 });
      k.mat('baksteen'); k.arch(xc, 2.9, 1.45 + 0.18, 0.35, 0.22, WALL - 0.02, WALL + 0.05, CI.light);
      k.block(xc - 0.85, 0.82, 0, xc + 0.85, 0.9, WALL + 0.1, '8c8478');
    }
    if (b.ground === 'poort') {
      k.pane(xc, 0.1, 3.0, 1.9, { z: WALL - 0.08, colour: '1f2a22', glass: '11160f', panel: 3.0, panelColour: '1f2a22', frame: 0.08, arched: 0.5 });
      k.mat('baksteen'); k.arch(xc, 3.0, 1.9 + 0.18, 0.5, 0.24, WALL - 0.02, WALL + 0.05, CI.light);
    }
    if (b.ground === 'klein') {
      k.pane(xc, 0.1, 2.6, 0.9, { z: WALL - 0.08, colour: CI.door, glass: '3f3524', panel: 1.9, frame: 0.06, arched: 0.3 });
      k.mat('baksteen'); k.arch(xc, 2.6, 0.9 + 0.18, 0.3, 0.2, WALL - 0.02, WALL + 0.05, CI.light);
    }
  }
  // lijsten: band onder de eerste verdieping, tandlijst onder de goot
  k.mat('baksteen').ledge(L - 0.02, R + 0.02, 3.55, prof([[0.04, 0.1], [0.1, 0.14]]), CI.light, { ends: true });
  k.mat('baksteen').ledge(L - 0.02, R + 0.02, 7.85, prof([[0.04, 0.08], [0.1, 0.12]]), CI.light, { ends: true });
  k.mat('baksteen').ledge(L - 0.05, R + 0.05, eave - 0.4, prof([[0.12, 0.12], [0.26, 0.12], [0.44, 0.16]]), CI.light, { ends: true });
  roofBack(L, R, eave + 0.3, roofTop, 6.0, CI.roof, { uit: 0.5 });
  return info;
};
insFront('ins-2', gA, [{ w: 4.2, ground: 'deur' }, { w: gA.breedte - 4.2, ground: 'raam' }], 10.9, 13.0);
insFront('ins-4', gB, [{ w: gB.breedte - 3.1, ground: 'poort' }, { w: 3.1, ground: 'klein' }], 11.5, 13.4);

save('butjesstraat-1', k, [
  { knoop: 'oe52-voor', bag: '0014100010927595', gevel: gO },
  { knoop: 'oe52-zuid', bag: '0014100010927595', gevel: gZ },
  { knoop: 'ins-2', bag: '0014100010923189', gevel: gA },
  { knoop: 'ins-4', bag: '0014100010937240', gevel: gB },
], { bron: 'Commons LG-Groningen- 182/183 (2013-09-08, CC BY-SA 3.0 nl), Insulinde (2016-02-19, CC BY-SA)' });
