// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Herestraat, plak 3 (tussen plak 2 en de Gedempte Zuiderdiep).
// Westwand van zuid naar noord: 93 (crème pleister, vier assen boogvensters met kuiven, kroonlijst, wit beklede
// dakopbouw met hoge ramen) en het eclectische hoekpand in donker leigrijs: 91 (BAG 0014100010948919, drie assen) en de
// hoek zelf, Herestraat 89 (BAG 0014100010941736, niet in de plaklijst maar hetzelfde pand: smalle Herestraatgevel,
// afgeschuinde hoek met balkon en torentje, gevel aan de Gedempte Zuiderdiep tot de nis).
// Oostwand van zuid naar noord: 86 (donkerbruine baksteen, drie assen, zwarte pui), 84 (bruine baksteen, drie assen,
// witte kroonlijst, grijze plaatband, schoorsteen) en 82 (smal donkerrood, okerkleurige omlijstingen met
// stucornament, kroonlijst op consoles, dakkapel met oeil-de-boeuf).
// BAG-indeling gecontroleerd (docs/panden/herestraat-3.md): frontale Commons-foto's van 82 en 84 (met de buren 82 en
// 86 in beeld), OSM-winkel van 86 op de dashcam, en de overlay van de hoekfoto (Commons 2014) op de BAG-blokken.
// Opschriften: geen zaaknamen leesbaar op de bronfoto's (het bord op het torentje is een blauw vlak met rode band).
// Bakken: node scripts/bake/herestraat-3.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten. s = afstand vanaf de
// linkerhoek gezien vanaf de straat (westwand: noordhoek; oostwand: zuidhoek).
// Hoogtes uit de 3D BAG (gevelrand): 93 13,3 (opbouw 16,6); 91 13,7; 89 13,0; 86 10,4; 84 9,6 (schoorsteen 11,1);
// 82 11,8 (kap 13,5).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
/** Dak achter een gevel: van de gootlijn (y0, z = WALL+uit) naar de nok (y1, z = -diep). */
const roofBack = (x0, x1, y0, y1, diep, col, { uit = 0.3 } = {}) =>
  k.mat('dak').add([[x0, y0, WALL + uit], [x1, y0, WALL + uit], [x1, y1, -diep], [x0, y1, -diep], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [0, 3, 4], [1, 5, 2]], col);

// ════════════════════════════ eclectisch hoekpand 89/91 (donker leigrijs) ════════════════════════════
// Gemeten op de hoekfoto (Commons 2014, afgeschuinde hoek bijna frontaal, ~65 px/m): pui tot 4,4 m, mauve
// hoofdgestel 4,4–5,05, eerste verdieping 5,6–8,3, band 8,6–8,95, tweede verdieping 9,3–11,5, fries 11,6–12,5,
// crème kroonlijst tot 13,2 m. Pilasters met lichte kapitelen tussen de traveeën.
const D = { body: '3b4650', pil: '434f5a', trim: '8a716c', frieze: '9a8080', cornice: 'd9d2c4', cap: 'c9c0b2', frame: '2d3a35', glass: '263034', pui: '33373c', puiFrame: '2a2d31', roof: '2f3236' };
const PUI = 4.4, ENT = [4.4, 5.05], F1 = [5.6, 8.3], BAND = [8.6, 8.95], F2 = [9.3, 11.5], FRIEZE = [11.6, 12.5], TOP = 13.2;

/** Donkere bovengevel tussen x0 en x1 met vensters op `axes` (x-midden, breedte), pilasters op `pils`. */
function darkUpper(x0, x1, axes, pils, { pediment = [], niche = [], balcony = null } = {}) {
  const holes = [];
  for (const [x, w] of axes) { holes.push(rect(x - w / 2, F1[0], x + w / 2, F1[1]), rect(x - w / 2, F2[0], x + w / 2, F2[1])); }
  for (const [x, w] of niche) holes.push(rect(x - w / 2, F2[0], x + w / 2, F2[1]));
  k.mat('pleister').slab(rect(x0, PUI, x1, TOP - 0.7), 0, WALL, D.body, { holes });
  for (const [x, w] of [...axes, ...niche.map(([x, w]) => [x, w, true])]) {
    const isNiche = axes.every(([ax]) => ax !== x);
    for (const [y0, y1] of isNiche ? [F2] : [F1, F2]) {
      k.pane(x, y0, y1, w, { colour: D.frame, glass: D.glass, cols: 2, transom: y1 - 0.6, top: { cols: 2 }, frame: 0.07 });
      // donkere omlijsting met lichte lekdorpel en kuif
      k.mat('pleister');
      for (const [xa, xb] of [[x - w / 2 - 0.12, x - w / 2], [x + w / 2, x + w / 2 + 0.12]]) k.block(xa, y0, WALL - 0.01, xb, y1 + 0.1, WALL + 0.05, D.pil);
      k.block(x - w / 2 - 0.18, y1 + 0.05, WALL - 0.01, x + w / 2 + 0.18, y1 + 0.2, WALL + 0.08, D.trim);
      k.block(x - w / 2 - 0.12, y0 - 0.1, 0, x + w / 2 + 0.12, y0, WALL + 0.08, D.trim);
    }
  }
  // blinde rondboognis op de eerste verdieping (gevel Gedempte Zuiderdiep)
  for (const [x, w] of niche) {
    k.mat('pleister').block(x - w / 2, F1[0], WALL - 0.12, x + w / 2, F1[1] - w / 2, WALL - 0.1, D.pil);
    k.slab([[x - w / 2, F1[1] - w / 2], [x + w / 2, F1[1] - w / 2], ...k.roundTop(x, F1[1] - w / 2, w, { rise: w / 2 }).reverse()], WALL - 0.12, WALL - 0.1, D.pil);
    k.arch(x, F1[1] - w / 2, w + 0.02, w / 2 + 0.01, 0.1, WALL - 0.01, WALL + 0.05, D.trim);
  }
  for (const x of pediment) {
    const y = F1[1] + 0.22;
    k.mat('pleister').add([[x - 0.75, y, WALL + 0.09], [x + 0.75, y, WALL + 0.09], [x, y + 0.45, WALL + 0.09]], [[0, 1, 2]], D.trim);
    k.block(x - 0.75, y - 0.02, WALL, x + 0.75, y + 0.04, WALL + 0.1, D.trim);
  }
  // pilasters met kapiteel onder het fries
  for (const x of pils) {
    k.mat('pleister').block(x - 0.2, ENT[1], 0, x + 0.2, FRIEZE[0], WALL + 0.1, D.pil);
    k.block(x - 0.24, FRIEZE[0] - 0.35, 0, x + 0.24, FRIEZE[0], WALL + 0.16, D.cap);
    k.block(x - 0.22, FRIEZE[0], 0, x + 0.22, FRIEZE[1], WALL + 0.12, D.cap);
  }
  // banden, fries en kroonlijst
  k.mat('pleister');
  k.block(x0, BAND[0], 0, x1, BAND[1], WALL + 0.08, D.trim);
  k.block(x0, F1[0] - 0.2, 0, x1, F1[0] - 0.1, WALL + 0.04, D.trim);
  k.block(x0, TOP - 0.7, -0.1, x1, FRIEZE[1], WALL + 0.02, D.frieze);
  k.block(x0, FRIEZE[0], 0, x1, TOP - 0.7, WALL, D.frieze);
  k.ledge(x0, x1, FRIEZE[1], prof([[0.08, 0.1], [0.25, 0.12], [0.45, 0.48]]), D.cornice, { ends: false });
  // hoofdgestel boven de pui
  k.block(x0, ENT[0], 0, x1, ENT[1], WALL + 0.18, D.trim);
  k.ledge(x0, x1, ENT[1], prof([[0.22, 0.06], [0.3, 0.08]]), D.trim, { ends: false });
  if (balcony) {
    const [x, w] = balcony;
    k.mat('schrijnwerk').block(x - w / 2, F2[0] - 0.25, WALL, x + w / 2, F2[0] - 0.1, WALL + 0.75, D.cornice);
    for (const xx of [x - w / 2 + 0.15, x + w / 2 - 0.15]) k.block(xx - 0.08, F2[0] - 0.9, WALL, xx + 0.08, F2[0] - 0.25, WALL + 0.45, D.cornice);
    k.mat('ijzer').block(x - w / 2, F2[0] + 0.85, WALL + 0.62, x + w / 2, F2[0] + 0.9, WALL + 0.72, '1c1e20');
    for (let xx = x - w / 2; xx <= x + w / 2 + 1e-6; xx += w / 8) k.block(xx - 0.015, F2[0] - 0.1, WALL + 0.65, xx + 0.015, F2[0] + 0.85, WALL + 0.69, '1c1e20');
  }
}
/** Donkere pui: penanten op `pils`, etalages ertussen (deuren op `doors`). */
function darkPui(x0, x1, pils, { doors = [] } = {}) {
  k.mat('pleister');
  for (const x of pils) k.block(x - 0.25, 0, 0, x + 0.25, PUI, WALL + 0.14, D.pui);
  k.block(x0, PUI - 0.55, 0, x1, PUI, WALL + 0.1, D.pui);
  k.block(x0, 0, 0, x1, 0.35, WALL + 0.06, '2a2c30');
  const xs = [x0, ...pils, x1].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i] + (i === 0 && !pils.includes(xs[i]) ? 0.05 : 0.25), b = xs[i + 1] - (i === xs.length - 2 && !pils.includes(xs[i + 1]) ? 0.05 : 0.25);
    if (b - a < 0.3) continue;
    const door = doors.some((d) => d > a && d < b);
    k.pane((a + b) / 2, door ? 0.02 : 0.35, PUI - 0.55, b - a, { z: WALL - 0.06, colour: D.puiFrame, glass: '22282b', cols: door ? 2 : 1, transom: PUI - 1.05, frame: 0.06 });
  }
}

// ── Herestraat 91, 91a–c (BAG 0014100010948919): drie assen tussen pilasters; op de eerste verdieping een klein
//    driehoekig fronton boven het middelste venster. Hoekfoto (schuin) en dashcam 2020: maten geschat op de
//    verdiepingshoogtes van de hoek. ──
const g91 = gevel('0014100010948919', [147.1, 496.3], [148.4, 502.2]);
{
  k.node('h91-voor');
  const W = g91.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const ax = [1.3, 3.02, 4.74].map((v) => [s(v), 0.95]);
  darkUpper(L, R, ax, [s(0.15), s(W - 0.15)], { pediment: [s(3.02)] });
  darkPui(L, R, [s(0.15), s(W - 0.15)], { doors: [s(1.0)] });
  // dakopbouw (donker, teruggezet)
  k.mat('dak').block(s(0.4), TOP, -3.0, s(W - 1.0), 15.6, -1.8, D.roof);
}

// ── Herestraat 89 (BAG 0014100010941736): het hoekdeel van hetzelfde pand. Herestraatgevel (2,8 m, één as),
//    afgeschuinde hoek met groot venster en balkon op consoles, wit torentje met groene deur en een blauw-rood
//    bord als vlak (geen tekst), en de gevel aan de Gedempte Zuiderdiep tot en met de blinde nis. ──
const g89h = gevel('0014100010941736', [146.4, 493.6], [147.2, 496.3]);
// De BAG-hoek heeft uitstekende stukjes (pilasters, cm's tot 0,6 m): gevel() zou het model tot 1 m naar buiten
// schuiven. Op een vaste afstand gezet; pushShell duwt de schilhoekpunten die nog voor het model liggen terug.
const vast = (g, off) => ({ ...g, anker: [+(g.anker[0] - g.normaal[0] * (g.uit - off)).toFixed(3), +(g.anker[1] - g.normaal[1] * (g.uit - off)).toFixed(3)], uit: off });
const g89c = vast(gevel('0014100010941736', [145.6, 492.6], [146.4, 493.6]), 0.55);
const g89z = vast(gevel('0014100010941736', [137.3, 495.1], [145.6, 492.6]), 0.62);
{
  k.node('h89-voor');
  const W = g89h.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  darkUpper(L, R, [[s(1.4), 0.95]], [s(W - 0.15)]);
  darkPui(L, R, [s(W - 0.15)], { doors: [] });
  k.mat('dak').block(L, TOP, -2.0, R + 1.0, 16.0, -0.8, D.roof);
}
{
  k.node('h89-hoek');
  const W = g89c.breedte, L = -W / 2, R = W / 2;
  darkUpper(L, R, [[0, Math.min(1.0, W - 0.3)]], [], { balcony: [0, W + 0.2] });
  darkPui(L, R, [], { doors: [0] });
  // wangen die de aansluiting op de twee buurknopen dichten (de BAG-hoek steekt hier tot 0,6 m uit)
  k.mat('pleister');
  for (const [a, b] of [[L - 0.45, L + 0.12], [R - 0.12, R + 0.45]]) k.block(a, 0, -0.7, b, FRIEZE[0], WALL + 0.12, D.pil);
  k.mat('pleister').block(L - 0.4, TOP - 0.7, -1.4, R + 0.4, TOP, 0, D.frieze); // dicht achter de afgeschuinde kroonlijst
  // torentje op de hoek
  k.mat('pleister').block(-0.75, TOP, -1.6, 0.75, 16.4, -0.1, 'e9e7e1');
  k.block(-0.85, 16.4, -1.7, 0.85, 16.6, 0.0, 'dcd9d1');
  k.pane(0, TOP + 0.3, 15.9, 0.7, { z: -0.08, colour: '2f4a3a', glass: '2d4436', cols: 2, frame: 0.08 });
  k.mat('schrijnwerk').block(-0.75, 16.6, -1.0, 0.75, 17.3, -0.8, '1f4fa0');
  k.block(-0.65, 16.75, -0.79, 0.65, 17.05, -0.77, 'c8322e');
}
{
  k.node('h89-zuiderdiep');
  const W = g89z.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  // gezien vanaf de Gedempte Zuiderdiep ligt de hoek links (s = 0): hoekvenster, blinde nis, twee vensters (de rij
  // loopt in 0014100010937348 door, plak Gedempte Zuiderdiep)
  const pil = [s(0.15), s(2.9), s(5.5), s(W - 0.2)];
  darkUpper(L, R, [[s(1.5), 0.95], [s(6.45), 0.95], [s(7.75), 0.95]], pil, { niche: [[s(4.2), 0.95]] });
  darkPui(L, R, pil, { doors: [s(1.5)] });
  k.mat('dak').block(s(2.5), TOP, -3.5, s(W - 1.5), 15.9, -1.2, D.roof);
}

// ── Herestraat 93, 93a–c (BAG 0014100010927663): crème pleistergevel, vier assen boogvensters met een
//    ornamentkuif, twee vensterrijen, kroonlijst op consoles; daarboven een teruggezette, wit beklede opbouw met
//    hoge dubbele ramen (3D BAG 16,6 m). Donkere horecapui. Hoekfoto (schuin): geschat. ──
const g93 = gevel('0014100010927663', [148.4, 502.2], [150.0, 510.0]);
{
  k.node('h93-voor');
  const W = g93.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { wall: 'd6cdbb', trim: 'e6dfd0', orn: 'c9bea8', frame: 'efece4', glass: '2a3034', pui: '2b2d30', box: 'e4e8ea', boxD: 'b9c2c7' };
  const P = 4.3, R1 = [5.3, 7.7], R2 = [8.6, 11.0], CB = 12.3, CT = 12.95;
  const AX = [1.0, 3.0, 5.0, 7.0].map((v) => s(v * (W / 8))), WW = 1.15, RISE = 0.3;
  const holes = [];
  for (const x of AX) for (const [y0, y1] of [R1, R2]) holes.push([[x - WW / 2, y0], [x + WW / 2, y0], ...k.roundTop(x, y1 - RISE, WW, { rise: RISE }).reverse()]);
  k.mat('pleister').slab(rect(L, P, R, CB), 0, WALL, C.wall, { holes });
  for (const x of AX) for (const [y0, y1] of [R1, R2]) {
    k.pane(x, y0, y1 - RISE, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - RISE - 0.45, frame: 0.07, arched: RISE });
    k.mat('pleister');
    k.arch(x, y1 - RISE, WW + 0.02, RISE + 0.01, 0.14, WALL - 0.01, WALL + 0.06, C.trim);
    k.block(x - 0.16, y1 - 0.02, WALL, x + 0.16, y1 + 0.35, WALL + 0.1, C.orn); // kuif
    k.block(x - WW / 2 - 0.08, y0 - 0.12, 0, x + WW / 2 + 0.08, y0, WALL + 0.08, C.trim);
    for (const xx of [x - WW / 2 - 0.1, x + WW / 2]) k.block(xx, y0, WALL - 0.01, xx + 0.1, y1 - RISE, WALL + 0.04, C.trim);
  }
  k.mat('pleister');
  k.block(L, R1[0] - 0.45, 0, R, R1[0] - 0.3, WALL + 0.06, C.trim);
  k.block(L, R2[0] - 0.45, 0, R, R2[0] - 0.3, WALL + 0.06, C.trim);
  // kroonlijst op consoles
  for (let i = 0; i <= 8; i++) k.block(s(0.2 + i * (W - 0.4) / 8) - 0.08, CB - 0.35, WALL, s(0.2 + i * (W - 0.4) / 8) + 0.08, CB, WALL + 0.3, C.orn);
  k.block(L, CB - 0.4, 0, R, CB, WALL + 0.02, C.trim);
  k.ledge(L, R, CB, prof([[0.1, 0.15], [0.2, 0.25], [0.4, 0.25]]), C.trim, { ends: false });
  k.mat('dak').block(L, CT, -1.0, R, CT + 0.05, WALL + 0.3, '55585c');
  // wit beklede opbouw met hoge ramen (teruggezet)
  const bz = -1.0;
  k.mat('steenplaat').block(s(0.4), CT, bz - 6, s(W - 0.3), 16.6, bz, C.box);
  for (const [a, b] of [[0.7, 1.7], [1.85, 2.85]]) k.pane(s((a + b) / 2), CT + 0.3, 16.2, b - a, { z: bz + 0.01, colour: 'f4f4f2', glass: '3a4a55', cols: 1, transom: 14.8, frame: 0.1 });
  k.mat('schrijnwerk').block(s(0.35), 16.6, bz - 6, s(W - 0.25), 16.7, bz + 0.05, C.boxD);
  // donkere pui
  k.mat('schrijnwerk');
  k.block(L, P - 0.7, 0, R, P, WALL + 0.12, C.pui);
  for (const x of [s(0.15), s(W - 0.15)]) k.mat('pleister').block(x - 0.18, 0, 0, x + 0.18, P, WALL + 0.12, C.wall);
  k.mat('schrijnwerk').pane(s(W / 2), 0.02, P - 0.7, W - 0.6, { z: WALL - 0.05, colour: C.pui, glass: '22282b', cols: 4, transom: P - 1.4, frame: 0.06 });
}

// ════════════════════════════ oostwand, van zuid naar noord ════════════════════════════

// ── Herestraat 86, 86a–d (BAG 0014100010916347): donkerbruine baksteen, drie assen, twee vensterrijen met witte
//    kozijnen en geel glas-in-lood in de bovenlichten, een siermetselband tussen de verdiepingen; zwarte pui met
//    zwarte reclameband. Commons 2017 (rechterrand), Mapillary 2018 en dashcam 2020 (schuin): verhoudingen geschat;
//    3D BAG 10,4 m. ──
const g86 = gevel('0014100010916347', [163.7, 503.8], [162.5, 497.8]);
{
  k.node('h86-voor');
  const W = g86.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '4b2a22', band: '5d3a2e', frame: 'efede6', glass: '2a3034', lead: 'a08a4a', pui: '17181a', cap: '2a2624' };
  const P = 4.0, R1 = [4.45, 6.6], R2 = [7.45, 9.5], TOPY = 10.4;
  const AX = [1.05, 3.06, 5.07].map(s), WW = 1.25;
  const holes = AX.flatMap((x) => [rect(x - WW / 2, R1[0], x + WW / 2, R1[1]), rect(x - WW / 2, R2[0], x + WW / 2, R2[1])]);
  k.mat('baksteen').slab(rect(L, P, R, TOPY - 0.3), 0, WALL, C.brick, { holes });
  for (const x of AX) for (const [y0, y1] of [R1, R2]) {
    k.pane(x, y0, y1, WW, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.5, top: { cols: 3 }, frame: 0.08 });
    k.mat('glas').add([[x - WW / 2 + 0.08, y1 - 0.46, 0.045], [x + WW / 2 - 0.08, y1 - 0.46, 0.045], [x + WW / 2 - 0.08, y1 - 0.08, 0.045], [x - WW / 2 + 0.08, y1 - 0.08, 0.045]], [[0, 1, 2, 3]], C.lead);
    k.mat('baksteen').arch(x, y1, WW + 0.1, 0.12, 0.2, WALL - 0.01, WALL + 0.03, C.band);
    k.mat('natuursteen').block(x - WW / 2 - 0.05, y0 - 0.1, 0, x + WW / 2 + 0.05, y0, WALL + 0.06, 'b9b4aa');
  }
  k.mat('baksteen').block(L, 6.85, 0, R, 7.3, WALL + 0.03, C.band); // siermetselband
  k.mat('natuursteen').block(L - 0.02, TOPY - 0.3, -0.1, R + 0.02, TOPY, WALL + 0.12, C.cap);
  // zwarte pui
  k.mat('schrijnwerk');
  k.block(L, P - 1.0, 0, R, P, WALL + 0.15, C.pui);
  for (const x of [s(0.2), s(W - 0.2)]) k.block(x - 0.2, 0, 0, x + 0.2, P, WALL + 0.12, C.pui);
  k.pane(s(W / 2), 0.02, P - 1.0, W - 0.8, { z: WALL - 0.04, colour: C.pui, glass: '22282b', cols: 3, frame: 0.06 });
}

// ── Herestraat 84, 84a (BAG 0014100010927693): bruine baksteen, drie assen, twee vensterrijen met witte
//    kozijnen onder segmentbogen, witte kroonlijst met fries, schoorsteen op een klein pannendak; grijze
//    natuurstenen plaatband boven een witte luifel en een glazen pui tussen grijze penanten. Commons 2017 frontaal
//    (113 px/m op de BAG-breedte): gezien. De BAG-gevel heeft een inham van 0,7 m achter het zuidelijke deel; de
//    gevel staat op de rechte lijn. ──
const g84 = gevel('0014100010927693', [162.5, 497.8], [161.2, 492.3]);
{
  k.node('h84-voor');
  const W = g84.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '5f4639', arch: '544034', white: 'eeece6', frame: 'f2f0ea', glass: '2a3034', plate: '8e9398', stone: '7f8387', alu: 'b8bcbf', tile: '6b4535', chim: '8a4a35' };
  const AX = [[0.44, 1.68], [2.24, 3.45], [4.04, 5.24]].map(([a, b]) => [s(a * W / 5.65), s(b * W / 5.65)]);
  const R1 = [4.16, 6.37], R2 = [7.0, 7.9], CB = 8.5, CT = 9.55;
  const holes = AX.flatMap(([a, b]) => [rect(a, R1[0], b, R1[1]), rect(a, R2[0], b, R2[1])]);
  k.mat('baksteen').slab(rect(L, 4.07, R, CB), 0, WALL, C.brick, { holes });
  for (const [a, b] of AX) for (const [y0, y1] of [R1, R2]) {
    k.pane((a + b) / 2, y0, y1, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - (y1 - y0 > 1.5 ? 0.55 : 0.3), top: { cols: 2 }, frame: 0.08 });
    k.mat('baksteen').arch((a + b) / 2, y1 + 0.02, b - a + 0.15, 0.12, 0.25, WALL - 0.01, WALL + 0.02, C.arch);
  }
  // witte kroonlijst met fries
  k.mat('pleister');
  k.block(L, CB, 0, R, 9.05, WALL + 0.06, C.white);
  k.ledge(L, R, CB, prof([[0.1, 0.05]]), C.white, { ends: false });
  k.ledge(L - 0.1, R + 0.1, 9.05, prof([[0.12, 0.1], [0.3, 0.15], [0.42, 0.25]]), C.white);
  // pannendakje met schoorsteen
  k.mat('dak').add([[s(1.5), CT, -0.7], [s(4.2), CT, -0.7], [s(3.3), 10.6, -2.0], [s(2.4), 10.6, -2.0]], [[0, 1, 2, 3]], C.tile);
  k.mat('baksteen').block(s(2.45), CT, -1.5, s(3.3), 11.45, -0.85, C.chim);
  k.mat('natuursteen').block(s(2.3), 11.45, -1.65, s(3.45), 11.6, -0.7, '2f3133');
  // grijze plaatband, witte luifel, pui
  k.mat('natuursteen');
  k.block(L, 3.23, 0, R, 4.07, WALL + 0.12, C.plate);
  for (let i = 1; i < 6; i++) k.block(s(i * W / 6) - 0.01, 3.25, WALL + 0.12, s(i * W / 6) + 0.01, 4.05, WALL + 0.13, '6f7478');
  for (const [a, b] of [[0, 0.62], [W - 0.4, W]]) k.block(s(a), 0, 0, s(b), 3.23, WALL + 0.1, C.stone);
  k.mat('pleister').block(s(0.6), 2.74, WALL, s(W - 0.45), 3.23, WALL + 0.45, C.white);
  k.mat('schrijnwerk').pane(s((0.62 + W - 0.4) / 2), 0.02, 2.74, W - 1.02, { z: WALL - 0.03, colour: C.alu, glass: '22282b', cols: 4, frame: 0.06 });
}

// ── Herestraat 82 (BAG 0014100010920574, gemeentelijk monument): smal donkerrood pand, twee assen met okerkleurige
//    omlijstingen en stucornament (kuiven), kroonlijst op consoles, dakkapel met oeil-de-boeuf en voluten. Pui met
//    donkerrode band, wit reclamebord en glazen winkelpui. Commons 2012 frontaal (65 px/m): gezien. ──
const g82 = gevel('0014100010920574', [161.2, 492.3], [160.0, 488.0]);
{
  k.node('h82-voor');
  const W = g82.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const C = { brick: '461a18', ochre: 'c9b07a', ochreD: 'a88f5c', cream: 'e4dcc4', band: '7a3532', frame: 'efece2', glass: '2a3034', sign: 'f1f1ee', roof: '3a3d42' };
  const AX = [[0.9, 2.07], [2.77, 4.0]].map(([a, b]) => [s(a * W / 4.46), s(b * W / 4.46)]);
  const R1 = [4.45, 6.85], R2 = [7.8, 10.2], CB = 11.0, CT = 11.5; // kroonlijst op de foto 11,0–11,5 (3D BAG 11,8 is de goot achter de lijst)
  const holes = AX.flatMap(([a, b]) => [rect(a, R1[0], b, R1[1]), rect(a, R2[0], b, R2[1])]);
  k.mat('baksteen').slab(rect(L, 4.2, R, CB - 0.4), 0, WALL, C.brick, { holes });
  for (const [a, b] of AX) for (const [y0, y1] of [R1, R2]) {
    k.pane((a + b) / 2, y0, y1, b - a, { colour: C.frame, glass: C.glass, cols: 2, transom: y1 - 0.75, top: { cols: 1 }, frame: 0.08 });
    k.mat('pleister');
    for (const [xa, xb] of [[a - 0.25, a], [b, b + 0.25]]) k.block(xa, y0 - 0.05, WALL - 0.01, xb, y1 + 0.1, WALL + 0.07, C.ochre);
    k.block(a - 0.3, y1 + 0.1, WALL - 0.01, b + 0.3, y1 + 0.35, WALL + 0.1, C.ochre);
    k.add([[a - 0.3, y1 + 0.35, WALL + 0.1], [b + 0.3, y1 + 0.35, WALL + 0.1], [(a + b) / 2, y1 + 0.65, WALL + 0.1]], [[0, 1, 2]], C.ochreD); // kuif
    k.block(a - 0.3, y0 - 0.15, 0, b + 0.3, y0 - 0.03, WALL + 0.1, C.ochre);
  }
  // kroonlijst op consoles
  k.mat('pleister');
  k.block(L, CB - 0.4, 0, R, CB, WALL + 0.05, C.cream);
  for (const x of [s(0.35), s(W - 0.35)]) k.block(x - 0.12, CB - 0.75, WALL, x + 0.12, CB, WALL + 0.35, C.cream);
  k.ledge(L - 0.1, R + 0.1, CB, prof([[0.1, 0.12], [0.3, 0.15], [0.5, 0.23]]), C.cream);
  roofBack(L, R, CT, 12.6, 2.5, C.roof, { uit: 0.2 });
  // dakkapel met oeil-de-boeuf
  {
    const x0 = -0.85, x1 = 0.85, z0 = -0.8; // achter z = -0,5: telt niet mee voor het schilprofiel
    k.mat('pleister').slab([[x0, CT], [x1, CT], [x1, 12.9], [x1 - 0.2, 13.15], [0.35, 13.3], [0, 13.38], [-0.35, 13.3], [x0 + 0.2, 13.15], [x0, 12.9]], z0, z0 + 0.15, C.cream, { holes: [[[-0.28, 12.25], [0.28, 12.25], ...k.roundTop(0, 12.6, 0.56, { rise: 0.28 }).reverse(), [-0.28, 12.6]].slice(0)] });
    k.mat('glas').add([[-0.28, 12.25, z0 + 0.02], [0.28, 12.25, z0 + 0.02], [0.28, 12.75, z0 + 0.02], [-0.28, 12.75, z0 + 0.02]], [[0, 1, 2, 3]], C.glass);
    k.mat('dak').block(x0, CT, z0 - 1.2, x1, 13.2, z0, C.roof);
    for (const x of [x0 - 0.12, x1]) k.mat('pleister').block(x, CT, z0 - 0.05, x + 0.12, 12.55, z0 + 0.2, C.cream);
  }
  // pui: donkerrode band, wit bord, glazen winkelpui
  k.mat('pleister').block(L, 3.6, 0, R, 4.2, WALL + 0.08, C.band);
  k.block(L, 0, 0, s(0.3), 4.2, WALL + 0.08, C.band);
  k.block(s(W - 0.3), 0, 0, R, 4.2, WALL + 0.08, C.band);
  k.mat('schrijnwerk').block(s(0.6), 2.85, WALL + 0.08, s(W - 0.35), 3.55, WALL + 0.14, C.sign);
  k.pane(s(W / 2 + 0.12), 0.02, 2.85, W - 0.85, { z: WALL - 0.03, colour: 'e8e8e4', glass: '22282b', cols: 3, frame: 0.06 });
}

save('herestraat-3', k, [
  { knoop: 'h93-voor', bag: '0014100010927663', gevel: g93 },
  { knoop: 'h91-voor', bag: '0014100010948919', gevel: g91 },
  { knoop: 'h89-voor', bag: '0014100010941736', gevel: g89h },
  { knoop: 'h89-hoek', bag: '0014100010941736', gevel: g89c },
  { knoop: 'h89-zuiderdiep', bag: '0014100010941736', gevel: g89z },
  { knoop: 'h86-voor', bag: '0014100010916347', gevel: g86 },
  { knoop: 'h84-voor', bag: '0014100010927693', gevel: g84 },
  { knoop: 'h82-voor', bag: '0014100010920574', gevel: g82 },
], { bron: 'docs/panden/herestraat-3.md', append: true });
for (const [n, g] of Object.entries({ g93, g91, g89h, g89c, g89z, g86, g84, g82 })) console.log(n, g.breedte.toFixed(2), 'uit', g.uit.toFixed(2), 'anker', g.anker.map((v) => v.toFixed(2)).join(','), 'normaal', g.normaal.map((v) => v.toFixed(3)).join(','));
