// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Ubbo Emmiusstraat, plak 1 (docs/panden/ubbo-emmiusstraat-1.md): de hoek Gedempte Zuiderdiep / Ubbo Emmiusstraat, gezien vanaf de Zuiderdiep:
//  · Subway-paviljoen (Gedempte Zuiderdiep 90, BAG 0014100010954504): glazen paviljoen met stalen frame en Subway-letters, noord- en westgevel;
//  · Pathé (Gedempte Zuiderdiep 78 e.o., BAG 0014100010923256): gezwaaide crèmekleurige muur boven een glazen foyer, bakstenen toren;
//  · Coehoornsingel 51 (BAG 0014100010948891, rijksmonument 485594): Zuiderdiepgevel en afgeschuinde hoek, gele baksteen, zwart dakschild.
// Bakken: node scripts/bake/ubbo-emmiusstraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: Mapillary 2025-12-29 (1689830089054385, 1621232258999684, 1453446569609675, 1700578544684549, 2184031759068989, 1438526517677747,
// 1299078602044001, 1583359016740030) en 2020-07-19; geschaald op de BAG-breedtes.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { loadMerkFonts, letters, merkVerticaal } from './merk.mjs';
import { ovaal } from './merk.mjs';

const k = createKit();
await loadMerkFonts();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);
const lerp = (a, b, t) => a + (b - a) * t;

// ═══════════════ Subway-paviljoen (Gedempte Zuiderdiep 90) ═══════════════
// Foto 2025-12-29: glazen hoekpaviljoen van drie lagen met donkergrijs stalen frame (kolommen elke ~1,25 m), donkere bakstenen plint,
// groene entreedoos (Subway; in 2020 geel) met stalen luifelrand, boven het dak een open stalen portaal met het opschrift SUBWAY.
const CS = { glas: '4a626b', staal: '565d62', staalL: '6a7176', plint: '2b2522', groen: '0d7a3c', geel: 'ffc600', crem: 'cfc5a4', baksteen: '4a3a32', dakrand: '34383b' };
const gSN = gevel('0014100010954504', [-63.7, 562.9], [-56.2, 563.3]);
const gSW = gevel('0014100010954504', [-62, 580], [-63.7, 562.9]);
const FLOOR = [[3.7, 6.5], [6.95, 9.55]]; // glasvelden eerste en tweede verdieping
const ROOF = 9.9;

/** Glasgevel van het paviljoen: kolommen elke ~1,25 m, twee verdiepingen boven een begane grond. */
function glasvelden(x0, x1, { ground = true, skip = [] } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / 1.25)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const xc = x0 + w * (i + 0.5);
    if (skip.some(([a, b]) => xc > a && xc < b)) continue;
    if (ground) k.pane(xc, 0.62, 3.35, w, { z: WALL - 0.1, colour: CS.staal, glass: CS.glas, frame: 0.06, depth: 0.08, bar: 0.03, transom: 2.55, cols: 1, top: { cols: 1, rows: 1 } });
    for (const [a, b] of FLOOR) k.pane(xc, a, b, w, { z: WALL - 0.1, colour: CS.staal, glass: CS.glas, frame: 0.06, depth: 0.08, bar: 0.03, transom: a + (b - a) * 0.62, cols: 1, top: { cols: 1, rows: 1 } });
  }
}
function banden(x0, x1) {
  k.mat('ijzer');
  for (const [a, b] of [[3.35, 3.7], [6.5, 6.95], [9.55, ROOF]]) k.block(x0, a, WALL - 0.12, x1, b, WALL + 0.05, CS.staal);
  k.block(x0 - 0.02, ROOF, WALL - 0.14, x1 + 0.02, ROOF + 0.18, WALL + 0.12, CS.dakrand);
}

// — noordgevel (7,51 m, Zuiderdiep-kant): glas, groene entreedoos in het midden —
{
  k.node('s90-noord');
  const W = gSN.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').block(L, 0, 0, R, 0.62, WALL + 0.03, CS.plint);
  k.mat('glas');
  k.mat('schrijnwerk');
  const BX0 = -0.9, BX1 = 1.8, BD = 1.0; // entreedoos x-bereik en uitsprong
  glasvelden(L, R, { skip: [[BX0 - 0.1, BX1 + 0.1]] });
  // bovenlagen boven de doos: doorlopend glas
  for (const [a, b] of FLOOR) for (const [x0, x1] of [[BX0, BX1]]) {
    const n = 2, w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) k.pane(x0 + w * (i + 0.5), a, b, w, { z: WALL - 0.1, colour: CS.staal, glass: CS.glas, frame: 0.06, depth: 0.08, bar: 0.03, transom: a + (b - a) * 0.62, cols: 1, top: { cols: 1, rows: 1 } });
  }
  banden(L, R);
  // entreedoos: groen, uitspringend, stalen luifelrand, glazen deur met stalen kozijn
  k.mat('pleister');
  k.block(BX0, 0.0, WALL - 0.1, BX1, 3.45, WALL - 0.02 + 0.05, CS.groen); // achterplaat
  k.block(BX0, 0.0, WALL, BX1, 3.3, WALL + BD, CS.groen); // volume (zijkanten + voorvlak)
  k.mat('ijzer').block(BX0 - 0.08, 3.3, WALL - 0.02, BX1 + 0.08, 3.5, WALL + BD + 0.1, CS.staalL); // luifelrand
  k.mat('schrijnwerk');
  k.pane((BX0 + BX1) / 2, 0.1, 2.5, 1.5, { z: WALL + BD + 0.0, colour: 'c8a64a', glass: '2e3b3d', frame: 0.06, depth: 0.06, bar: 0.03, cols: 2, panel: 0.9, panelColour: 'c8a64a' });
  // opschrift boven de deur (geel op groen) en op het dak (open stalen portaal + letters)
  k.mat('neon');
  letters(k, 'SUBWAY', (BX0 + BX1) / 2, 2.95, WALL + BD + 0.0, 1.9, 0.3, { font: 'archivoBlack', colour: CS.geel, depth: 0.03 });
  // stalen portaal boven het dak, aan de westhoek (rechts): kolom door de glasgevel, ligger en schoren
  k.mat('ijzer');
  const zc = WALL + 0.35;
  k.rod([R - 0.1, 0.0, zc], [R - 0.1, 13.0, zc], 0.06, CS.staal);
  k.rod([R - 0.1, 13.0, zc], [L + 1.8, 13.0, zc], 0.05, CS.staal);
  k.rod([L + 1.8, 13.0, zc], [L + 1.8, ROOF + 0.18, zc], 0.04, CS.staal);
  k.rod([R - 0.1, 11.4, zc], [L + 1.8, 13.0, zc], 0.03, CS.staal);
  k.rod([R - 0.1, 13.0, zc], [R - 0.1, 13.0, zc - 3.0], 0.05, CS.staal);
  // SUBWAY-letters op het dak (SUB geel, WAY groen), licht schuin
  k.mat('neon');
  const lw = 3.0, lh = 1.25, ly = ROOF + 0.18 + 0.2 + lh / 2, lx = R - 0.2 - lw / 2 - 0.3;
  const wSub = letters(k, 'SUB', lx - lw * 0.26, ly, zc + 0.02, lw * 0.5, lh, { font: 'archivoBlack', colour: CS.geel, depth: 0.12, slant: 0.18, align: 'center' });
  letters(k, 'WAY', lx + lw * 0.26, ly + 0.08, zc + 0.02, lw * 0.5, lh, { font: 'archivoBlack', colour: '16a34a', depth: 0.12, slant: 0.18, align: 'center' });
  // verticale groene vlag met SUBWAY aan de oosthoek (naast de buren)
  k.mat('schrijnwerk');
  merkVerticaal(k, 'Subway', { x: R - 0.0, y: 4.2, z: WALL + 0.1, w: 0.5, h: 2.4, tekst: 'SUBWAY', fg: CS.geel, bg: CS.groen, font: 'archivoBlack', d: 0.08, frac: 0.78 });
}

// — westgevel (17,18 m, Ubbo Emmiusstraat-kant): eerste 7,5 m glas (hoekpaviljoen), daarna crème gevel (geschat) —
{
  k.node('s90-west');
  const W = gSW.breedte, L = -W / 2, R = W / 2;
  const X1 = L + 7.5;
  k.mat('baksteen').block(L, 0, 0, R, 0.62, WALL + 0.03, CS.plint);
  glasvelden(L, X1);
  banden(L, X1);
  // rest: crème stuc met donkere plint, deur en twee ramen (geschat)
  k.mat('pleister').slab(rect(X1, 0.62, R, ROOF), 0, WALL, CS.crem, { holes: [rect(X1 + 1.2, 1.0, X1 + 3.2, 2.9), rect(X1 + 5.0, 1.0, X1 + 7.0, 2.9), rect(X1 + 1.2, 4.6, X1 + 3.2, 6.4), rect(X1 + 5.0, 4.6, X1 + 7.0, 6.4)] });
  for (const [a, b] of [[X1 + 1.2, X1 + 3.2], [X1 + 5.0, X1 + 7.0]]) {
    k.pane((a + b) / 2, 1.0, 2.9, b - a, { z: WALL - 0.1, colour: CS.staal, glass: CS.glas, frame: 0.07, cols: 2, transom: 2.3 });
    k.pane((a + b) / 2, 4.6, 6.4, b - a, { z: WALL - 0.1, colour: CS.staal, glass: CS.glas, frame: 0.07, cols: 2 });
  }
  k.mat('pleister').block(X1, ROOF, WALL - 0.14, R, ROOF + 0.18, WALL + 0.12, CS.dakrand);
}

// ═══════════════ Pathé (Gedempte Zuiderdiep 78): gezwaaide muur, glazen foyer, bakstenen toren ═══════════════
// Foto 2025-12-29 (1700578544684549, 2184031759068989, 1689830089054385): crèmekleurige gestucte muur die van oost (laag) naar west (hoog) omhoog zwaait,
// met onder de dakrand een band glasbouwsteenvensters en een donkere dakrand; eronder de glazen foyer met donkerrode ronde kolommen;
// westelijk de bakstenen toren (18 m) met kleine vierkante vensters. Pathé-logo: gele ovaal met PATHÉ! en haan.
const CP = { crem: 'd8c98c', rand: '3a2d28', steen: '75604e', glas: '2a3a40', staal: '3d4347', kolom: '5a2a28', plint: '2d2623', blok: '8a958f', geel: 'f0b323' };
const gP1 = gevel('0014100010923256', [-29.7, 563.9], [-15.6, 561.3]);
const gP2 = gevel('0014100010923256', [-15.6, 561.3], [-2.7, 557.3]);
const gTN1 = gevel('0014100010923256', [-40.4, 565.4], [-34.8, 565.2]);
const gTN2 = gevel('0014100010923256', [-34.9, 564.3], [-29.7, 563.9]);
const gTW = gevel('0014100010923256', [-41.1, 564.5], [-40.2, 573.6]);
// de muur als geheel: u = 0 (oost, laag) … 1 (west, hoog); totale lengte ≈ de som van de twee segmenten
const WL = gP1.breedte + gP2.breedte;
const topAt = (u) => 11.2 + 5.1 * u ** 1.4;
const botAt = (u) => 4.7 + 5.0 * u ** 1.4;

/** Eén segment van de muur: u0 (oostelijk einde, links gezien vanaf de straat) … u1 (westelijk einde, rechts). */
function muur(naam, g, u0, u1, { logo = false } = {}) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const U = (x) => lerp(u0, u1, (x - L) / W);
  const top = (x) => topAt(U(x)), bot = (x) => botAt(U(x));
  const xs = Array.from({ length: 7 }, (_, i) => L + (W * i) / 6);
  const outline = [...xs.map((x) => [x, bot(x)]), ...xs.slice().reverse().map((x) => [x, top(x)])];
  // glasbouwsteenvensters in een band onder de dakrand
  const holes = [], panes = [];
  const n = Math.round(W / 2.0), pw = 1.15;
  for (let i = 0; i < n; i++) {
    const xc = L + (W * (i + 0.5)) / n, t = top(xc);
    holes.push(rect(xc - pw / 2, t - 1.75, xc + pw / 2, t - 0.95));
    panes.push([xc, t - 1.75, t - 0.95]);
  }
  k.mat('pleister').slab(outline, 0, WALL, CP.crem, { holes });
  for (const [xc, y0, y1] of panes) k.pane(xc, y0, y1, pw, { z: WALL - 0.1, colour: CP.blok, glass: CP.blok, frame: 0.05, depth: 0.06, bar: 0.04, cols: 4, rows: 2 });
  // donkere dakrand langs de bovenkant (schuin)
  k.mat('ijzer');
  for (let i = 0; i < xs.length - 1; i++) k.ledgeAlong(xs[i], top(xs[i]), xs[i + 1], top(xs[i + 1]), prof([[0.4, 0.25], [0.9, 0.7]]), CP.rand);
  // onderrand van de muur: lijst
  for (let i = 0; i < xs.length - 1; i++) k.ledgeAlong(xs[i], bot(xs[i]) - 0.2, xs[i + 1], bot(xs[i + 1]) - 0.2, prof([[0.12, 0.2]]), CP.rand);
  // foyer: glazen velden onder de muur, stap voor stap met de zwaai mee
  k.mat('baksteen').block(L, 0, 0, R, 0.55, WALL + 0.03, CP.plint);
  const m = Math.max(2, Math.round(W / 1.45)), w = W / m;
  for (let i = 0; i < m; i++) {
    const xc = L + w * (i + 0.5), yb = bot(xc + w / 2 > R ? xc : xc) - 0.2;
    k.pane(xc, 0.55, Math.min(yb, bot(xc - w / 2) - 0.2), w, { z: WALL - 0.1, colour: CP.staal, glass: CP.glas, frame: 0.06, depth: 0.08, bar: 0.03, transom: 3.4, cols: 1, top: { cols: 1, rows: 1 } });
  }
  // donkerrode ronde kolommen vóór de foyer
  k.mat('natuursteen');
  const kol = Math.max(2, Math.round(W / 4.8));
  for (let i = 0; i < kol; i++) {
    const xc = L + (W * (i + 0.5)) / kol, h = bot(xc) - 0.1;
    k.turned(xc, 0, WALL + 0.55, [[0, 0.33], [0.15, 0.3], [h - 0.15, 0.3], [h, 0.34]], CP.kolom, { n: 12 });
  }
  if (logo) {
    // gele ovaal met PATHÉ! en haan (vereenvoudigd), op de muur
    const xc = logo.x, yc = (top(xc) + bot(xc)) / 2 + 0.2;
    k.mat('neon');
    ovaal(k, xc, yc, WALL + 0.02, 1.7, 1.0, CP.geel, 0.04);
    letters(k, 'PATHÉ', xc - 0.15, yc + 0.12, WALL + 0.06, 2.6, 0.62, { font: 'archivoBlack', colour: 'e6e6e2', depth: 0.05, slant: 0.12 });
    letters(k, '!', xc + 1.2, yc + 0.18, WALL + 0.06, 0.4, 0.62, { font: 'archivoBlack', colour: '2a2a2a', depth: 0.05 });
    // haan: zwart silhouet (lichaam, staart, kam)
    k.slab([[xc - 1.15, yc - 0.85], [xc - 0.7, yc - 0.45], [xc - 0.55, yc - 0.12], [xc - 0.72, yc - 0.1], [xc - 0.92, yc - 0.35], [xc - 1.2, yc - 0.52], [xc - 1.42, yc - 0.3], [xc - 1.3, yc - 0.62]], WALL + 0.02, WALL + 0.07, '1c1c1e');
  }
}
muur('pathe-2', gP2, 0, gP2.breedte / WL);
muur('pathe-1', gP1, gP2.breedte / WL, 1, { logo: { x: 4.3, y: 0 } });

// logo-y: midden van de muur bij het logo (tweede ronde: afstemmen op de foto)

/** Bakstenen toren: baksteenvlak met kleine vierkante vensters in twee rijen en donkere dakrand. */
function toren(naam, g, { rijen = [10.8, 15.0], pitch = 2.3, lijn = 0 } = {}) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2;
  const TOP = 18.1, hs = [];
  const n = Math.max(2, Math.floor((W - 1.4) / pitch) + 1), x0 = -((n - 1) * pitch) / 2;
  for (const y of rijen) for (let i = 0; i < n; i++) hs.push(rect(x0 + i * pitch - 0.25, y, x0 + i * pitch + 0.25, y + 0.5));
  k.mat('baksteen').slab(rect(L, 0, R, TOP), 0, WALL, CP.steen, { holes: hs });
  k.mat('glas');
  k.mat('schrijnwerk');
  for (const y of rijen) for (let i = 0; i < n; i++) k.pane(x0 + i * pitch, y, y + 0.5, 0.5, { z: WALL - 0.1, colour: CP.rand, glass: CP.glas, frame: 0.04, depth: 0.05 });
  k.mat('ijzer').ledge(L - 0.05, R + 0.05, TOP, prof([[0.22, 0.16], [0.42, 0.34]]), CP.rand);
}
toren('pathe-toren-noord1', gTN1, { pitch: 2.2 });
toren('pathe-toren-noord2', gTN2, { pitch: 2.3 });
toren('pathe-toren-west', gTW, { pitch: 2.4 });

// ═══════════════ Coehoornsingel 51 (rijksmonument 485594, S.J. Bouma 1928): Zuiderdiepgevel en hoek ═══════════════
// Foto 2025-12-29 (1438526517677747, 1299078602044001, 1583359016740030): gele handvormsteen, lage plint van bruine mondsteen die links van de
// poort tot boven de poort doorloopt, ijzeren ramen, goudkleurige kroonlijst, venstervlak van tien vensters onder een hoog gebogen
// dakschild met zwarte pan; op de hoek een brede lisene die door de kap steekt (met vlaggenstok).
const CM = { geel: '8f7138', plint: '3a2b25', dak: '24272a', goud: 'b88a2c', kozijn: '5a2826', ijzer: '2a2e31', glas: '27343a', reliëf: '6a5f50' };
const gMN = gevel('0014100010948891', [-77.2, 562.8], [-70.2, 563.4]);
const gMH = gevel('0014100010948891', [-70.2, 563.4], [-69, 567.2]);
const CORN = 8.0, REG = [4.55, 7.3];
/** Gebogen dakschild: profiel (diepte, hoogte) van de kroonlijst omhoog en terug, ≥ 2 m diep voor fitShells. */
function dakschild(L, R) {
  const P = [[0.55, CORN - 0.25], [0.25, CORN + 0.4], [-0.35, CORN + 1.6], [-1.15, CORN + 3.0], [-2.1, CORN + 4.2], [-3.4, CORN + 5.1], [-4.8, CORN + 5.25]];
  const faces = [], pts = [];
  for (const [z, y] of P) pts.push([L, y, z], [R, y, z]);
  for (let i = 0; i < P.length - 1; i++) faces.push([2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2]);
  k.mat('dak').add(pts, faces, CM.dak);
}
{
  k.node('cw51-noord');
  const W = gMN.breedte, L = -W / 2, R = W / 2;
  const POORT = [0.7, 2.9], RAAM = [-3.1, -0.6];
  const holes = [rect(RAAM[0], 1.05, RAAM[1], 3.35), ...[0, 1, 2, 3, 4, 5].map((i) => rect(L + 0.2 + i * 1.12, REG[0], L + 0.2 + i * 1.12 + 0.85, REG[1]))];
  k.mat('baksteen').slab(rect(L, 0.55, R, CORN - 0.12), 0, WALL, CM.geel, { holes });
  // bruine plint, bij de poort doorgetrokken tot boven de poort
  k.block(L, 0, 0, R, 0.55, WALL + 0.04, CM.plint);
  k.block(POORT[1], 0.55, 0, R, 3.5, WALL + 0.02, CM.plint);
  k.block(POORT[0] - 0.55, 0.55, 0, POORT[0], 3.5, WALL + 0.02, CM.plint);
  k.block(POORT[0], 3.1, 0, POORT[1], 3.5, WALL + 0.02, CM.plint);
  // ijzeren ramen links, met reliëf (syeniet) erboven
  k.mat('schrijnwerk');
  k.pane((RAAM[0] + RAAM[1]) / 2, 1.05, 3.35, RAAM[1] - RAAM[0], { z: WALL - 0.1, colour: CM.ijzer, glass: CM.glas, frame: 0.07, depth: 0.08, bar: 0.035, cols: 4, rows: 3, transom: 2.6 });
  k.mat('natuursteen').block((RAAM[0] + RAAM[1]) / 2 - 0.55, 3.55, WALL - 0.01, (RAAM[0] + RAAM[1]) / 2 + 0.55, 4.25, WALL + 0.07, CM.reliëf);
  // poort: donker ijzeren hek
  k.mat('ijzer').block(POORT[0], 0.0, WALL - 0.08, POORT[1], 3.1, WALL - 0.04, '1f2326');
  for (let x = POORT[0] + 0.1; x < POORT[1]; x += 0.16) k.block(x, 0.1, WALL - 0.02, x + 0.03, 3.0, WALL + 0.02, CM.ijzer);
  // cordon, vensterregister met roeden en goud-kleurige kroonlijst
  k.mat('baksteen').block(L, 4.2, WALL - 0.01, R, 4.35, WALL + 0.05, CM.plint);
  k.mat('schrijnwerk');
  for (let i = 0; i < 6; i++) k.pane(L + 0.2 + i * 1.12 + 0.425, REG[0], REG[1], 0.85, { z: WALL - 0.1, colour: CM.kozijn, glass: CM.glas, frame: 0.06, depth: 0.08, bar: 0.03, cols: 2, rows: 3, transom: REG[0] + 1.5 });
  k.mat('natuursteen').ledge(L - 0.1, R + 0.1, CORN - 0.12, prof([[0.18, 0.1], [0.5, 0.14], [0.62, 0.12]]), CM.goud);
  dakschild(L - 0.05, R + 0.05);
}
{
  k.node('cw51-hoek');
  const W = gMH.breedte, L = -W / 2, R = W / 2;
  k.mat('baksteen').slab(rect(L, 0.55, R, CORN + 5.2), 0, WALL, CM.geel, { holes: [rect(-0.9, 5.4, 0.9, 6.0), rect(-0.9, 6.4, 0.9, 7.0)] });
  k.block(L, 0, 0, R, 0.55, WALL + 0.04, CM.plint);
  k.block(L, 0.55, 0, R, 3.5, WALL + 0.02, CM.plint);
  k.mat('schrijnwerk');
  for (const [a, b] of [[5.4, 6.0], [6.4, 7.0]]) k.pane(0, a, b, 1.8, { z: WALL - 0.1, colour: CM.kozijn, glass: CM.glas, frame: 0.05, depth: 0.06, bar: 0.03, cols: 4 });
  k.mat('natuursteen').ledge(L - 0.1, R + 0.1, CORN - 0.12, prof([[0.18, 0.1], [0.5, 0.14], [0.62, 0.12]]), CM.goud);
  // brede hoeklisene die door de kap steekt, met vlaggenstok
  k.mat('baksteen').block(L, CORN - 0.12, 0, L + 1.2, CORN + 5.6, WALL + 0.2, CM.geel);
  k.mat('ijzer').rod([L + 0.6, CORN + 5.6, 0.1], [L + 0.6, CORN + 8.4, 0.1], 0.03, CM.goud);
}

const delen = [
  { knoop: 's90-noord', bag: '0014100010954504', gevel: gSN },
  { knoop: 's90-west', bag: '0014100010954504', gevel: gSW },
  { knoop: 'pathe-2', bag: '0014100010923256', gevel: gP2 },
  { knoop: 'pathe-1', bag: '0014100010923256', gevel: gP1 },
  { knoop: 'pathe-toren-noord1', bag: '0014100010923256', gevel: gTN1 },
  { knoop: 'pathe-toren-noord2', bag: '0014100010923256', gevel: gTN2 },
  { knoop: 'pathe-toren-west', bag: '0014100010923256', gevel: gTW },
  { knoop: 'pathe-1', bag: '0014100010958756', gevel: gP1 },
  { knoop: 'pathe-2', bag: '0014100010958756', gevel: gP2 },
  { knoop: 'pathe-toren-west', bag: '0014100010958756', gevel: gTW },
  { knoop: 'cw51-noord', bag: '0014100010948891', gevel: gMN },
  { knoop: 'cw51-hoek', bag: '0014100010948891', gevel: gMH },
];
save('ubbo-emmiusstraat-1', k, delen, { bron: 'docs/panden/ubbo-emmiusstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
