// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Praediniussingel, plak 1 (docs/panden/praediniussingel-1.md):
//  · Praediniussingel 53 (BAG 0014100010927639): hoekhuis (twee lagen onder mansardedak) met drie gevelvlakken: noord (Museumstraat-kant),
//    afgeschuinde hoek met balkon en topgevel met voluten, en de smalle westgevel; donkerbruine baksteen met crème banden en omlijstingen;
//  · Praediniussingel 51, 49, 47, 45 (BAG 0014100010946347, 920527, 955933, 906536): rij hoge herenhuizen (± 1895-1900), gevel op het westen,
//    begane grond crème steen (51) of baksteen, twee verdiepingen donkerbruine baksteen met witte omlijstingen, zware witte kroonlijst, mansardedak.
// Bakken: node scripts/bake/praediniussingel-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: Mapillary 158746189880076 en 231633499203606 (nr. 53, 2022-12-29), 574876980739141, 2655517884589803, 238195674949648 (rij 51-45)
// op de BAG-breedte geschaald; de rij is zeer schuin gezien, dus de indeling per travee is geschat (zie de doc).
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

/** Mansardedak achter de kroonlijst: steil onderstuk (y0 → y1 op diepte d1), flauwer bovenstuk (→ y2 op diepte d2). ≥ 2 m diep (fitShells). */
function mansard(L, R, y0, y1, y2, col, { d1 = 1.1, d2 = 3.4, uit = 0.3 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add(
    [[L, y0, f], [R, y0, f], [R, y1, -d1], [L, y1, -d1], [L, y2, -d2], [R, y2, -d2], [L, y0, -d2 - 0.2], [R, y0, -d2 - 0.2]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4, 6], [1, 7, 5, 2], [6, 4, 5, 7]], col);
}

/** Venster met kozijn en crème omlijsting: dorpel met twee consoles, stijlen en een (segment)boogstrek of rechte latei met sluitsteen. */
function raam(xc, y0, y1, w, o) {
  const { C, kop = 'boog', cols = 1, rows = 2, transom = y1 - 0.55, trim = 0.1, kozijn = C.wit } = o;
  k.pane(xc, y0, y1, w, { z: WALL - 0.1, colour: kozijn, glass: C.glas, cols, rows, transom, top: { cols: Math.max(1, cols), rows: 1 }, frame: 0.065, bar: 0.03 });
  k.mat('pleister');
  k.block(xc - w / 2 - 0.1, y0 - 0.13, WALL - 0.01, xc + w / 2 + 0.1, y0, WALL + 0.1, C.crem); // dorpel
  k.block(xc - w / 2 - trim, y0, WALL - 0.01, xc - w / 2, y1, WALL + 0.045, C.crem); // stijlen
  k.block(xc + w / 2, y0, WALL - 0.01, xc + w / 2 + trim, y1, WALL + 0.045, C.crem);
  if (kop === 'boog') {
    k.arch(xc, y1, w + 2 * trim, 0.2, 0.14, WALL - 0.01, WALL + 0.09, C.crem);
  } else if (kop === 'latei') {
    k.block(xc - w / 2 - trim - 0.04, y1, WALL - 0.01, xc + w / 2 + trim + 0.04, y1 + 0.2, WALL + 0.11, C.crem);
  }
}

// ═══════════════ Praediniussingel 53: hoekhuis ═══════════════
// Foto 2022-12-29 (158746189880076, 231633499203606): donkerbruine baksteen (rood-bruin, in de regen bijna zwart), crème banden en
// omlijstingen, twee bouwlagen onder een zwart mansardedak, geveltop met voluten op de afgeschuinde hoek, smeedijzeren balkon.
const C53 = { brick: '3b2520', crem: 'b3a273', cremSchaduw: '8f8258', glas: '202a30', wit: 'cfc8ae', balk: '23272a', dak: '2a2c30', deur: '1b2530' };
const PL = 0.4, CORDON = [3.5, 3.72], F1 = [4.45, 6.85], CORN = 7.65;
const SILL0 = 0.85, HEAD0 = 3.05; // begane grond, vensterhoogte
const g53n = gevel('0014100010927639', [-431.9, 515.4], [-440, 519.8]); // links = oostelijke einde, rechts = hoek
const g53h = gevel('0014100010927639', [-440, 519.8], [-441.9, 523.5]);
const g53w = gevel('0014100010927639', [-441.9, 523.5], [-441, 526.3]);

/** Gemeenschappelijke band-/lijstwerk van de drie vlakken van nr. 53 en de muur zelf. */
function vlak53(W, bays, ground, { dorm = null } = {}) {
  const L = -W / 2, R = W / 2, s = (v) => L + v;
  const holes = [
    ...ground.map(([a, b, y1]) => rect(s(a), SILL0, s(b), y1 ?? HEAD0)),
    ...bays.map((c) => rect(s(c - 0.52), F1[0], s(c + 0.52), F1[1])),
  ];
  k.mat('baksteen').slab(rect(L, PL, R, CORN), 0, WALL, C53.brick, { holes });
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, PL, WALL + 0.04, C53.crem); // plint
  k.block(L - 0.03, CORDON[0], WALL - 0.01, R + 0.03, CORDON[1], WALL + 0.07, C53.crem); // cordonband
  k.block(L - 0.03, F1[1] + 0.75, WALL - 0.01, R + 0.03, F1[1] + 0.88, WALL + 0.06, C53.crem); // band onder de fries
  k.block(L - 0.03, F1[0] - 0.14, WALL - 0.01, R + 0.03, F1[0], WALL + 0.07, C53.crem); // doorlopende dorpelband
  k.block(L - 0.03, F1[1] + 0.1, WALL - 0.01, R + 0.03, F1[1] + 0.22, WALL + 0.05, C53.crem); // lateiband
  k.block(L - 0.03, SILL0 - 0.14, WALL - 0.01, R + 0.03, SILL0, WALL + 0.07, C53.crem);
  k.block(L - 0.03, CORN - 0.2, WALL - 0.01, R + 0.03, CORN - 0.08, WALL + 0.07, C53.crem);
  for (let x = L + 0.35; x < R - 0.2; x += 0.52) k.block(x, F1[1] + 0.98, WALL - 0.01, x + 0.15, F1[1] + 1.13, WALL + 0.07, C53.crem); // ruitjes in de fries
  k.ledge(L - 0.12, R + 0.12, CORN, prof([[0.14, 0.08], [0.3, 0.12], [0.44, 0.15]]), C53.crem); // kroonlijst
  for (const c of bays) raam(s(c), F1[0], F1[1], 1.04, { C: C53, rows: 3, kozijn: C53.wit });
  return { L, R, s };
}

// — noordgevel (9,22 m, de Museumstraat-kant): vier traveeën, tweede deur is gewelfd —
{
  k.node('p53-noord');
  const W = g53n.breedte;
  const bays = [1.2, 3.4, 5.6, 7.8];
  const { L, R, s } = vlak53(W, bays, [[0.95, 2.05], [4.9, 6.0], [7.3, 8.4], [3.0, 4.2, 3.2]], {});
  // ground: kozijnen onder de cordon
  for (const [a, b] of [[0.95, 2.05], [4.9, 6.0], [7.3, 8.4]]) raam(s((a + b) / 2), SILL0, HEAD0, b - a, { C: C53, rows: 3, kozijn: C53.wit, kop: 'latei' });
  // gewelfde deur (donker) tussen de vensters
  k.mat('baksteen').block(s(3.0), 0.4, 0, s(4.2), 3.2, WALL - 0.02, C53.deur);
  k.mat('pleister').arch(s(3.6), 3.2, 1.34, 0.28, 0.14, WALL - 0.01, WALL + 0.08, C53.crem);
  k.block(s(3.0) - 0.12, 0.4, WALL - 0.01, s(3.0), 3.2, WALL + 0.06, C53.crem); k.block(s(4.2), 0.4, WALL - 0.01, s(4.2) + 0.12, 3.2, WALL + 0.06, C53.crem);
  // dak met dakkapel (drie smalle lichten, crème omlijsting)
  mansard(L, R, CORN + 0.34, 9.3, 9.95, C53.dak, { d1: 1.0 });
  k.mat('pleister').block(s(4.0), 8.45, 0.1, s(6.9), 9.9, 0.78, C53.crem);
  k.pane(s(5.45), 8.6, 9.7, 2.5, { z: 0.78, colour: C53.wit, glass: C53.glas, cols: 3, rows: 1, frame: 0.07, depth: 0.05 });
  k.mat('dak').block(s(3.95), 9.9, 0.05, s(6.95), 10.1, 0.84, C53.dak);
}

// — afgeschuinde hoek (4,16 m): balkon, groot venster, topgevel met voluten —
{
  k.node('p53-hoek');
  const W = g53h.breedte;
  const L = -W / 2, R = W / 2;
  k.mat('baksteen').slab(rect(L, PL, R, CORN), 0, WALL, C53.brick, { holes: [rect(-0.85, SILL0, 0.85, 3.05), rect(-0.62, F1[0] - 0.1, 0.62, F1[1] + 0.2)].map((h) => h) });
  k.mat('pleister').block(L - 0.02, 0, 0, R + 0.02, PL, WALL + 0.04, C53.crem);
  k.block(L - 0.03, CORN - 0.2, WALL - 0.01, R + 0.03, CORN - 0.08, WALL + 0.07, C53.crem);
  k.block(L - 0.03, F1[1] + 0.75, WALL - 0.01, R + 0.03, F1[1] + 0.88, WALL + 0.06, C53.crem);
  for (let x = L + 0.3; x < R - 0.2; x += 0.52) k.block(x, F1[1] + 0.98, WALL - 0.01, x + 0.15, F1[1] + 1.13, WALL + 0.07, C53.crem);
  k.ledge(L - 0.12, R + 0.12, CORN, prof([[0.14, 0.08], [0.3, 0.12], [0.44, 0.15]]), C53.crem);
  // begane grond: tweeling (twee ruiten met middenstijl), balkonplaat erboven
  k.pane(-0.4, SILL0, HEAD0, 0.8, { z: WALL - 0.1, colour: C53.wit, glass: C53.glas, cols: 1, rows: 3, transom: HEAD0 - 0.6, frame: 0.065, bar: 0.03 });
  k.pane(0.4, SILL0, HEAD0, 0.8, { z: WALL - 0.1, colour: C53.wit, glass: C53.glas, cols: 1, rows: 3, transom: HEAD0 - 0.6, frame: 0.065, bar: 0.03 });
  k.mat('pleister');
  k.block(-0.9 - 0.12, SILL0 - 0.12, WALL - 0.01, 0.9 + 0.12, SILL0, WALL + 0.09, C53.crem);
  k.block(-0.9 - 0.1, SILL0, WALL - 0.01, -0.9, HEAD0, WALL + 0.05, C53.crem); k.block(0.9, SILL0, WALL - 0.01, 0.9 + 0.1, HEAD0, WALL + 0.05, C53.crem);
  k.block(-0.9 - 0.12, HEAD0, WALL - 0.01, 0.9 + 0.12, HEAD0 + 0.2, WALL + 0.1, C53.crem);
  k.block(L - 0.03, CORDON[0] - 0.05, WALL - 0.01, R + 0.03, CORDON[1], WALL + 0.07, C53.crem);
  k.block(-1.2, CORDON[1] - 0.02, WALL - 0.01, 1.2, CORDON[1] + 0.12, WALL + 0.62, C53.crem); // balkonplaat (consoles ontbreken)
  // smeedijzeren hek
  k.mat('ijzer');
  k.block(-1.2, CORDON[1] + 0.1, WALL + 0.56, 1.2, CORDON[1] + 0.2, WALL + 0.6, C53.balk);
  k.block(-1.2, CORDON[1] + 1.0, WALL + 0.56, 1.2, CORDON[1] + 1.08, WALL + 0.6, C53.balk);
  k.block(-1.2, CORDON[1] + 0.1, WALL + 0.0, -1.16, CORDON[1] + 1.08, WALL + 0.6, C53.balk); k.block(1.16, CORDON[1] + 0.1, WALL + 0.0, 1.2, CORDON[1] + 1.08, WALL + 0.6, C53.balk);
  for (let x = -1.15; x < 1.2; x += 0.11) k.block(x, CORDON[1] + 0.2, WALL + 0.57, x + 0.025, CORDON[1] + 1.0, WALL + 0.59, C53.balk);
  // venster eerste verdieping (met rijk bovenstuk, deur naar het balkon)
  k.pane(0, F1[0] - 0.1, F1[1] + 0.2, 1.24, { z: WALL - 0.1, colour: C53.wit, glass: C53.glas, cols: 2, rows: 3, transom: F1[1] - 0.45, top: { cols: 2, rows: 1 }, frame: 0.07, bar: 0.03 });
  k.mat('pleister');
  k.block(-0.62 - 0.12, F1[0] - 0.1, WALL - 0.01, -0.62, F1[1] + 0.2, WALL + 0.05, C53.crem); k.block(0.62, F1[0] - 0.1, WALL - 0.01, 0.74, F1[1] + 0.2, WALL + 0.05, C53.crem);
  k.arch(0, F1[1] + 0.2, 1.5, 0.3, 0.16, WALL - 0.01, WALL + 0.1, C53.crem);
  k.block(-0.12, F1[1] + 0.5, WALL - 0.01, 0.12, F1[1] + 0.8, WALL + 0.12, C53.crem);
  // topgevel: bakstenen kern met venster, crème voluten
  const G0 = CORN + 0.14, GT = CORN + 2.55;
  k.mat('baksteen').slab(rect(-0.95, G0, 0.95, GT), 0, WALL, C53.brick, { holes: [rect(-0.5, G0 + 0.55, 0.5, G0 + 1.85)] });
  k.mat('pleister');
  k.pane(0, G0 + 0.55, G0 + 1.85, 1.0, { z: WALL - 0.1, colour: C53.wit, glass: C53.glas, cols: 1, rows: 2, frame: 0.06, bar: 0.03 });
  k.block(-0.58, G0 + 0.45, WALL - 0.01, 0.58, G0 + 0.55, WALL + 0.09, C53.crem);
  k.block(-1.0, GT, WALL - 0.02, 1.0, GT + 0.14, WALL + 0.14, C53.crem); // afdekker
  for (const sx of [-1, 1]) {
    // volute: opgaande rolvorm links/rechts van de kern
    const pts = [[0.95, G0], [1.95, G0], [1.95, G0 + 0.45], [1.75, G0 + 0.8], [1.35, G0 + 1.05], [1.18, G0 + 1.45], [1.2, G0 + 1.95], [1.0, GT - 0.1], [0.95, GT - 0.1]].map(([x, y]) => [sx * x, y]);
    k.slab(sx > 0 ? pts : pts.reverse(), WALL - 0.02, WALL + 0.14, C53.crem);
  }
  k.block(-0.04, GT + 0.14, WALL - 0.02, 0.04, GT + 0.8, WALL + 0.06, C53.crem); // pinakel
  mansard(L, R, CORN + 0.34, 9.3, 9.95, C53.dak, { d1: 1.0 });
}

// — westgevel (2,94 m): één travee —
{
  k.node('p53-west');
  const W = g53w.breedte;
  const { L, R, s } = vlak53(W, [W / 2], [[0.6, 1.7, 3.05]], {});
  raam(s(1.15), SILL0, HEAD0, 1.1, { C: C53, rows: 3, kozijn: C53.wit, kop: 'latei' });
  mansard(L, R, CORN + 0.34, 9.3, 9.95, C53.dak, { d1: 1.0 });
}

// ═══════════════ Praediniussingel 51-45: de rij ═══════════════
const CR = { brick: '3e2823', brickD: '34211d', crem: 'c4bfab', stone: 'b8af92', stoneD: '9d947a', wit: 'cdc8b6', glas: '202a30', dak: '2c2e32', deur: '1e2a24' };

/**
 * Herenhuis uit de rij. o: eave (kroonlijst), top (nok mansarde), steen (begane grond in natuursteen), deurLinks, balkon, kleur.
 * Opbouw: begane grond 0–GF, twee verdiepingen met drie traveeën, witte fries + zware kroonlijst, mansarde met dakkapel.
 */
function rijhuis(naam, g, o) {
  k.node(naam);
  const { eave, top, steen = false, deurLinks = true, GF = 3.7, balkon = false, dormer = true } = o;
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const ww = 1.0, c = [W * 0.17, W * 0.5, W * 0.83];
  const f1 = [GF + 0.75, GF + 3.0], f2 = [GF + 4.0, GF + 6.2];
  const FR = eave - 1.05; // onderkant fries
  // ground: deur + twee vensters
  const dX = deurLinks ? c[0] : c[2];
  const wX = deurLinks ? [c[1], c[2]] : [c[0], c[1]];
  const groundHoles = [rect(s(dX) - 0.55, 0.45, s(dX) + 0.55, 3.0), ...wX.map((x) => rect(s(x) - 0.6, 0.9, s(x) + 0.6, 3.0))];
  const upperHoles = [...c.map((x) => rect(s(x) - ww / 2, f1[0], s(x) + ww / 2, f1[1])), ...c.map((x) => rect(s(x) - ww / 2, f2[0], s(x) + ww / 2, f2[1]))];
  if (steen) {
    k.mat('natuursteen').slab(rect(L, 0, R, GF), 0, WALL, CR.stone, { holes: groundHoles });
    for (let y = 0.6; y < GF - 0.1; y += 0.62) k.block(L, y, WALL - 0.01, R, y + 0.035, WALL + 0.03, CR.stoneD); // rustiek: voegen
    k.block(L - 0.02, 0, WALL - 0.01, R + 0.02, 0.5, WALL + 0.06, CR.stoneD); // plint
  } else {
    k.mat('baksteen').slab(rect(L, 0, R, GF), 0, WALL, CR.brickD, { holes: groundHoles });
    k.mat('natuursteen').block(L - 0.02, 0, WALL - 0.01, R + 0.02, 0.5, WALL + 0.06, CR.stoneD);
  }
  k.mat('baksteen').slab(rect(L, GF, R, eave), 0, WALL, CR.brick, { holes: upperHoles });
  // ground: deur en vensters
  k.pane(s(dX), 0.45, 3.0, 1.1, { z: WALL - 0.05, colour: CR.deur, glass: '141a1e', cols: 1, rows: 1, transom: 2.2, frame: 0.09, panel: 1.35, panelColour: '253228' });
  for (const x of wX) k.pane(s(x), 0.9, 3.0, 1.2, { z: WALL - 0.1, colour: CR.wit, glass: CR.glas, cols: 2, rows: 3, transom: 2.4, top: { cols: 2, rows: 1 }, frame: 0.07, bar: 0.03 });
  k.mat('pleister');
  for (const x of wX) { k.block(s(x) - 0.75, 0.78, WALL - 0.01, s(x) + 0.75, 0.9, WALL + 0.1, CR.crem); k.block(s(x) - 0.7, 3.0, WALL - 0.01, s(x) + 0.7, 3.18, WALL + 0.09, CR.crem); }
  k.block(s(dX) - 0.7, 3.0, WALL - 0.01, s(dX) + 0.7, 3.22, WALL + 0.1, CR.crem); // bovenlichtlijst
  for (const sx of [-1, 1]) k.block(s(dX) + sx * 0.55 - (sx > 0 ? 0 : 0.14), 0.45, WALL - 0.01, s(dX) + sx * 0.55 + (sx > 0 ? 0.14 : 0), 3.0, WALL + 0.07, CR.crem);
  k.mat('natuursteen'); // stoep: twee treden
  k.block(s(dX) - 0.85, 0, WALL - 0.01, s(dX) + 0.85, 0.2, WALL + 0.55, CR.stoneD); k.block(s(dX) - 0.7, 0.2, WALL - 0.01, s(dX) + 0.7, 0.4, WALL + 0.3, CR.stoneD);
  // cordon (waterlijst) op verdiepingshoogte
  k.mat('pleister').block(L - 0.04, GF - 0.12, WALL - 0.01, R + 0.04, GF + 0.12, WALL + 0.09, CR.crem);
  // verdiepingen: omlijste vensters (1e boog, 2e latei)
  for (const x of c) {
    raam(s(x), f1[0], f1[1], ww, { C: { ...CR, glas: CR.glas }, kozijn: CR.wit, kop: 'boog', rows: 3, trim: 0.09 });
    raam(s(x), f2[0], f2[1], ww, { C: CR, kozijn: CR.wit, kop: 'boog', rows: 3, trim: 0.09 });
  }
  k.mat('pleister');
  if (balkon) {
    const bx = c[1];
    k.block(s(bx) - 1.0, f1[0] - 0.5, WALL - 0.01, s(bx) + 1.0, f1[0] - 0.32, WALL + 0.6, CR.crem);
    k.mat('ijzer'); k.block(s(bx) - 1.0, f1[0] - 0.32, WALL + 0.56, s(bx) + 1.0, f1[0] + 0.5, WALL + 0.6, '22272a');
    k.mat('pleister');
  }
  // fries en kroonlijst
  k.block(L - 0.03, FR - 0.12, WALL - 0.01, R + 0.03, FR + 0.0, WALL + 0.07, CR.crem);
  k.block(L - 0.01, FR, WALL - 0.02, R + 0.01, eave - 0.2, WALL + 0.02, CR.wit);
  for (let x = L + 0.3; x < R - 0.2; x += 0.7) k.block(x, eave - 0.52, WALL - 0.01, x + 0.16, eave - 0.2, WALL + 0.12, CR.crem); // klossen
  k.ledge(L - 0.14, R + 0.14, eave, prof([[0.16, 0.1], [0.34, 0.14], [0.52, 0.18]]), CR.wit);
  mansard(L, R, eave + 0.42, eave + 1.65, top, CR.dak, { d1: 1.0 });
  if (dormer) {
    const dw = 1.9, dy0 = eave + 0.65;
    k.mat('pleister').block(s(c[1]) - dw / 2 - 0.12, dy0 - 0.05, 0.0, s(c[1]) + dw / 2 + 0.12, dy0 + 1.55, 0.55, CR.crem);
    k.pane(s(c[1]), dy0 + 0.1, dy0 + 1.4, dw, { z: 0.55, colour: CR.wit, glass: CR.glas, cols: 2, rows: 1, frame: 0.06, depth: 0.05 });
    k.mat('dak').block(s(c[1]) - dw / 2 - 0.16, dy0 + 1.55, -0.05, s(c[1]) + dw / 2 + 0.16, dy0 + 1.72, 0.62, CR.dak);
  }
}

const g51 = gevel('0014100010946347', [-441, 526.3], [-439.4, 532.6]);
const g49 = gevel('0014100010920527', [-439.4, 532.6], [-437.8, 538.7]);
const g47 = gevel('0014100010955933', [-437.8, 538.7], [-436.3, 544.2]);
const g45 = gevel('0014100010906536', [-436.3, 544.2], [-434.8, 550.1]);
rijhuis('p51-voor', g51, { eave: 12.0, top: 13.9, steen: true, deurLinks: true });
rijhuis('p49-voor', g49, { eave: 12.0, top: 13.9, deurLinks: false, balkon: true });
rijhuis('p47-voor', g47, { eave: 11.3, top: 13.0, deurLinks: true });
rijhuis('p45-voor', g45, { eave: 11.1, top: 12.8, deurLinks: false });

const delen = [
  { knoop: 'p53-noord', bag: '0014100010927639', gevel: g53n },
  { knoop: 'p53-hoek', bag: '0014100010927639', gevel: g53h },
  { knoop: 'p53-west', bag: '0014100010927639', gevel: g53w },
  { knoop: 'p51-voor', bag: '0014100010946347', gevel: g51 },
  { knoop: 'p49-voor', bag: '0014100010920527', gevel: g49 },
  { knoop: 'p47-voor', bag: '0014100010955933', gevel: g47 },
  { knoop: 'p45-voor', bag: '0014100010906536', gevel: g45 },
];
save('praediniussingel-1', k, delen, { bron: 'docs/panden/praediniussingel-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
