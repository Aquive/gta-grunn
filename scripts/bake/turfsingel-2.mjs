// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Turfsingel, plak 2 (docs/panden/turfsingel-2.md):
//  · Turfsingel 14 (BAG 0014100010932064): baksteen met witte kroonlijst, één verdieping, lichtgrijze pui;
//  · Turfsingel 16-aa / Reitdiepskade 1 (0014100010954934): voormalig tankstation (1953), blauw-wit paviljoen met vleugeldak;
//  · de rij Turfsingel 7, 9, 11, 13, 15 (0014100010955893, 932125, 927589, 920479, 934583), noordzijde van de singel: gevels
//    kijken naar het noorden, u-as loopt van oost (links) naar west.
// Bakken: node scripts/bake/turfsingel-2.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; // zuinig: achter- en onderkant van opgelegde blokken zijn nooit zichtbaar
  k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
/** Zuinig raam (alleen zichtbare vlakken): kozijn + roeden + glas; grote ruiten (etalage), bogen en deuren gaan naar k.pane. */
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => {
  if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
  const prev = k.material;
  k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev);
  return k;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

/** Omlijsting (vier stroken) om een gat; opening blijft vrij. */
function rim(x0, y0, x1, y1, band, z1, col, sill = band) {
  k.block(x0 - band, y0 - sill, 0, x0, y1 + band, z1, col);
  k.block(x1, y0 - sill, 0, x1 + band, y1 + band, z1, col);
  k.block(x0, y1, 0, x1, y1 + band, z1, col);
  k.block(x0 - band * 0.5, y0 - sill, 0, x1 + band * 0.5, y0, z1 + 0.05, col);
}
/** Zadeldak met nok evenwijdig aan de gevel: voorvlak van de goot (y0) naar de nok (y1) op diepte `ridge`, achtervlak terug tot `diep`. */
function saddle(x0, x1, y0, y1, ridge, diep, col, { uit = 0.35 } = {}) {
  const f = WALL + uit;
  k.mat('dak').add([[x0, y0, f], [x1, y0, f], [x1, y1, -ridge], [x0, y1, -ridge], [x0, y0, -diep], [x1, y0, -diep]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], col);
}
/** Zonnescherm: schuin doek van de gevel (y1) naar de rand (y0, uit). */
function awning(x0, x1, y1, y0, uit, col, zs = WALL) {
  k.mat('schrijnwerk').add([[x0, y1, zs], [x1, y1, zs], [x1, y0, zs + uit], [x0, y0, zs + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y0 - 0.2, zs + uit - 0.03, x1, y0, zs + uit, col);
}
/** Kroonlijst over de hele breedte: stapeling van `layers` [uitsteek, hoogte] (steppedProfile telt de hoogtes op). */
const cornice = (x0, x1, y, layers, col) => k.mat('pleister').ledge(x0, x1, y, prof(layers), col, { ends: true });

// ── Kleuren (herkleur 2026-12-24: baksteen ×1,4 lineair lichter dan de oude, tegen de ~1,6×-shader gekozen waarden; hex = muurkleur overdag) ──
const C = {
  brick: '8e5339', brickDark: '452c27', white: 'dedacb', wht2: 'e6e2d4', glass: '1f2a30', roof: '2c3038',
  grey: '8d989b', greyD: '4c5457', black: '1d1f22', green: '23382c', orange: 'a8381f', slate: '2a2d32',
};

// ═══ Turfsingel 14 ═══ links = west, rechts = oost gezien vanaf de straat (u-as: a → b)
const g14 = gevel('0014100010932064', [-41.5, -350], [-32.9, -355.1]);
{
  k.node('t14-voor');
  const W = g14.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const GF = 3.55, EAVE = 7.15;            // onderkant kroonlijst (foto: pui 3,5 m, verdieping 3,6 m)
  const winU = [1.7, 5.0, 8.3];            // drie vensters, hart op de gevel
  const holes = [
    ...winU.map((c) => rect(s(c) - 0.75, 4.3, s(c) + 0.75, 6.85)),
    rect(s(0.55), 0.1, s(1.95), 2.7),       // garagedeur met verticale latten
    rect(s(2.7), 0.1, s(4.35), 3.0),        // deur + bovenlicht
    rect(s(5.05), 0.8, s(9.0), 3.0),        // etalage
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
  // pui: lichtgrijs gepleisterde pilasters en lijst (foto), borstwering van baksteen onder de etalage
  k.mat('pleister');
  for (const [a, b] of [[0, 0.45], [1.95, 2.7], [4.35, 5.05], [9.0, W]]) k.block(s(a), 0, 0, s(b), GF, WALL + 0.05, C.grey);
  k.block(L, GF - 0.45, 0, R, GF + 0.05, WALL + 0.07, C.grey);
  k.block(s(0.55), 2.7, 0, s(1.95), GF - 0.45, WALL + 0.02, C.grey);
  k.block(s(2.7), 3.0, 0, s(4.35), GF - 0.45, WALL + 0.02, C.grey);
  k.block(s(5.05), 3.0, 0, s(9.0), GF - 0.45, WALL + 0.02, C.grey);
  k.mat('baksteen').block(s(5.05), 0, 0, s(9.0), 0.8, WALL + 0.02, C.brick);
  k.block(s(2.7), 0, 0, s(4.35), 0.12, WALL + 0.02, C.brick);
  // garagedeur (latten) en deur met rood paneel + etalage
  k.mat('schrijnwerk');
  k.block(s(0.55), 0.1, WALL - 0.08, s(1.95), 2.7, WALL + 0.02, 'a9b3b6');
  for (let u = 0.7; u < 1.9; u += 0.25) k.block(s(u), 0.1, WALL + 0.02, s(u) + 0.05, 2.7, WALL + 0.045, '8d979a');
  k.pane(s(3.52), 0.1, 3.0, 1.65, { z: WALL - 0.1, colour: C.white, glass: '1a1210', panel: 2.4, panelColour: '4a1414', frame: 0.07, transom: 2.55, top: { cols: 1, rows: 1 } });
  k.pane(s(7.02), 0.8, 3.0, 3.95, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.07 });
  // luifel boven de etalage (foto: opgerolde wit-grijze markies)
  k.block(s(4.9), GF - 0.8, WALL, s(9.1), GF - 0.4, WALL + 0.35, 'c8c4b8');
  // verdieping: drie grote vensters met witte omlijsting, roeden in twee delen
  for (const c of winU) {
    k.mat('pleister'); rim(s(c) - 0.75, 4.3, s(c) + 0.75, 6.85, 0.1, WALL + 0.05, C.white, 0.14);
    k.pane(s(c), 4.3, 6.85, 1.5, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.07 });
  }
  // kroonlijst: witte fries en kroon met klossen
  cornice(L - 0.18, R + 0.18, EAVE, [[0.06, 0.5], [0.2, 0.2], [0.34, 0.12], [0.42, 0.1]], C.white);
  saddle(L - 0.1, R + 0.1, EAVE + 0.95, 10.0, 3.2, 6.5, C.roof, { uit: 0.3 });
}

// ═══ Turfsingel 16-aa / Reitdiepskade 1: tankstationpaviljoen ═══
// links = oostvlak (7,2 m, glas), rechts = noordvlak (9,3 m, deuren); de hoek met de pijler ligt bij (-30,2; -336,8)
const gPo = gevel('0014100010954934', [-26.8, -330.5], [-30.2, -336.8]);
const gPn = gevel('0014100010954934', [-30.2, -336.8], [-38.5, -332.5]);
const PV = { blue: '14307a', blueD: '0d1f55', white: 'cfd0c8', orange: 'b4541c', glass: '1a2630', frame: 'dcdad0' };
/** Eén paviljoenvlak. valleyRight: pijler en dalpunt van het vleugeldak aan de rechterkant. */
function pavilion(naam, g, { valleyRight, bays, doors = [], wins = [] }) {
  k.node(naam);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const WALLTOP = 3.2, GL0 = 0.55, GL1 = 2.35;
  const holes = [...bays.map(([a, b]) => rect(s(a), GL0, s(b), GL1)), ...wins.map(([a, b]) => rect(s(a), 0.9, s(b), 2.5)), ...doors.map(([a, b]) => rect(s(a), 0.1, s(b), 2.4))];
  k.mat('pleister').slab(rect(L, 0, R, WALLTOP), 0, WALL, PV.white, { holes });
  k.block(L, 0, 0, R, 0.55, WALL + 0.03, PV.blue);                  // blauwe plint
  // paneelband boven het glas: blauwe panelen met oranje streep onderaan
  const nP = Math.round(W / 0.78), pw = W / nP;
  for (let i = 0; i < nP; i++) {
    k.block(L + i * pw + 0.05, GL1 + 0.12, 0, L + (i + 1) * pw - 0.05, WALLTOP - 0.12, WALL + 0.03, PV.blue);
    k.block(L + i * pw + 0.05, GL1 + 0.12, WALL + 0.03, L + (i + 1) * pw - 0.05, GL1 + 0.17, WALL + 0.05, PV.orange);
  }
  for (const [a, b] of bays) {
    const n = Math.max(1, Math.round((b - a) / 1.15));
    k.pane(s((a + b) / 2), GL0, GL1, b - a, { z: WALL - 0.1, colour: PV.frame, glass: PV.glass, cols: n, rows: 2, frame: 0.06 });
  }
  for (const [a, b] of wins) k.pane(s((a + b) / 2), 0.9, 2.5, b - a, { z: WALL - 0.1, colour: PV.frame, glass: PV.glass, cols: 1, rows: 3, frame: 0.06 });
  for (const [a, b] of doors) k.pane(s((a + b) / 2), 0.1, 2.4, b - a, { z: WALL - 0.1, colour: PV.blue, glass: PV.glass, frame: 0.07, panel: 1.3, panelColour: PV.blue });
  // blauwe pijler op de hoek
  k.mat('pleister').block(valleyRight ? R - 0.5 : L, 0, -0.2, valleyRight ? R : L + 0.5, WALLTOP + 0.12, WALL + 0.12, PV.blue);
  // vleugeldak: dun dak dat van de hoek (dal, 3,3 m) naar buiten oploopt (4,2 m), 1 m overstek
  const yV = WALLTOP + 0.1, yO = WALLTOP + 1.0, ov = 1.0;
  const xv = valleyRight ? R : L, xo = valleyRight ? L - 0.05 : R + 0.05;
  k.mat('dak').add([[xv, yV, ov], [xo, yO, ov], [xo, yO, -3.4], [xv, yV, -3.4]], [[0, 1, 2, 3], [3, 2, 1, 0]], 'c9c6b8');
  k.mat('pleister').add([[xv, yV - 0.28, ov], [xo, yO - 0.28, ov], [xo, yO, ov], [xv, yV, ov]], [[0, 1, 2, 3], [3, 2, 1, 0]], PV.blueD);
}
pavilion('p-oost', gPo, { valleyRight: true, bays: [[0.35, 1.75], [1.95, 3.35], [3.55, 4.95], [5.15, 6.55]] });
pavilion('p-noord', gPn, { valleyRight: false, bays: [[0.8, 2.0]], wins: [[5.3, 6.5]], doors: [[2.5, 3.5], [3.9, 4.9]] });

// ═══ De rij Turfsingel 15, 13, 11, 9, 7 ═══ (links = oost, rechts = west; gevels naar het noorden)
const g15 = gevel('0014100010934583', [5.7, -293.6], [-0.5, -292.1]);
const g13 = gevel('0014100010920479', [-0.5, -292.1], [-4.2, -291.2]);
const g11 = gevel('0014100010927589', [-4.2, -291.2], [-8.4, -290.2]);
const g9 = gevel('0014100010932125', [-8.4, -290.2], [-14.4, -288.8]);
const g7 = gevel('0014100010955893', [-14.5, -288.7], [-21.6, -286.9]);

{ // 15: rode baksteen, oranje garagedeur, drie verdiepingen met smalle hoge vensters en grijze lateien
  k.node('t15-voor');
  const W = g15.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const F1 = 3.45, F2 = 6.9, EAVE = 10.3;
  const wU = [0.9, 3.2, 5.5];
  const holes = [
    ...wU.map((c) => rect(s(c) - 0.45, F1 + 0.55, s(c) + 0.45, F1 + 3.0)),
    ...wU.map((c) => rect(s(c) - 0.45, F2 + 0.5, s(c) + 0.45, F2 + 3.0)),
    rect(s(2.0), 0.1, s(4.45), 2.7), rect(s(0.35), 0.1, s(1.25), 2.5),
  ];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, '7a3f30', { holes });
  k.mat('natuursteen');
  for (const c of wU) for (const f of [F1, F2]) {
    k.block(s(c) - 0.6, f + 3.0, 0, s(c) + 0.6, f + 3.2, WALL + 0.05, '8a8a82'); // lateien
    k.block(s(c) - 0.55, f + 0.45, 0, s(c) + 0.55, f + 0.55, WALL + 0.09, '8a8a82'); // dorpels
  }
  k.block(s(1.85), 2.7, 0, s(4.6), 2.95, WALL + 0.06, C.white);
  k.pane(s(3.22), 0.1, 2.7, 2.45, { z: WALL - 0.1, colour: C.orange, glass: '2a1210', cols: 2, rows: 1, frame: 0.07, panel: 1.9, panelColour: C.orange });
  k.pane(s(0.8), 0.1, 2.5, 0.9, { z: WALL - 0.1, colour: C.white, glass: C.glass, frame: 0.07, panel: 1.3, panelColour: C.orange });
  for (const c of wU) for (const f of [F1, F2]) k.pane(s(c), f + 0.55, f + 3.0, 0.9, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.06 });
  cornice(L - 0.1, R + 0.1, EAVE, [[0.05, 0.3], [0.16, 0.14], [0.3, 0.1]], C.white);
  saddle(L - 0.05, R + 0.05, EAVE + 0.55, 12.4, 3.0, 6, C.roof, { uit: 0.25 });
  k.mat('baksteen').block(s(1.0), 11.0, -3.4, s(1.7), 13.2, -2.7, '6a3a2c'); // schoorsteen
}
{ // 13: smal wit gepleisterd huis, twee verdiepingen met zwart kozijn, ronde bovenlichten en sierlijst
  k.node('t13-voor');
  const W = g13.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const F1 = 3.35, F2 = 6.75, EAVE = 10.0;
  const holes = [rect(s(0.35), 0.1, s(1.2), 2.6), rect(s(1.7), 0.4, s(3.3), 3.0),
    rect(s(0.95), F1 + 0.45, s(2.85), F1 + 2.9), rect(s(0.95), F2 + 0.4, s(2.85), F2 + 2.9)];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, 'dcd8c9', { holes });
  for (let y = 0.6; y < F1 - 0.2; y += 0.55) k.block(L, y, 0, R, y + 0.05, WALL + 0.025, 'aaa698'); // geblokte begane grond
  k.block(L, F1 - 0.12, 0, R, F1 + 0.12, WALL + 0.08, C.wht2); k.block(L, F2 - 0.1, 0, R, F2 + 0.1, WALL + 0.07, C.wht2);
  k.pane(s(0.78), 0.1, 2.6, 0.85, { z: WALL - 0.1, colour: C.black, glass: C.glass, frame: 0.07, panel: 1.3, panelColour: C.black });
  k.pane(s(2.5), 0.4, 3.0, 1.6, { z: WALL - 0.1, colour: C.black, glass: C.glass, cols: 1, rows: 3, frame: 0.07 });
  for (const f of [F1, F2]) {
    k.mat('pleister'); rim(s(0.95), f + 0.45, s(2.85), f + 2.9, 0.12, WALL + 0.05, C.wht2, 0.16);
    k.pane(s(1.9), f + 0.45, f + 2.9, 1.9, { z: WALL - 0.1, colour: C.black, glass: C.glass, cols: 2, rows: 4, frame: 0.06 });
  }
  cornice(L - 0.08, R + 0.08, EAVE, [[0.06, 0.4], [0.18, 0.14], [0.3, 0.1]], C.wht2);
  saddle(L - 0.05, R + 0.05, EAVE + 0.5, 12.0, 3.0, 6, C.roof, { uit: 0.25 });
}
{ // 11: donkergrijs geschilderde baksteen, witte omlijsting van deur en etalage, drie lagen
  k.node('t11-voor');
  const W = g11.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const F1 = 3.5, F2 = 7.0, EAVE = 10.8;
  const holes = [rect(s(0.55), 0.1, s(1.75), 2.75), rect(s(2.1), 0.5, s(3.9), 2.95),
    rect(s(0.8), F1 + 0.4, s(3.4), F1 + 3.0), rect(s(1.15), F2 + 0.5, s(3.05), F2 + 3.0)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, '2d3034', { holes });
  k.mat('natuursteen').block(L, 0, 0, R, 0.45, WALL + 0.04, C.black);
  k.mat('pleister');
  k.block(s(0.3), 0, 0, s(0.55), 3.3, WALL + 0.07, C.white); k.block(s(3.9), 0, 0, s(4.15), 3.3, WALL + 0.07, C.white);
  k.block(s(1.75), 0, 0, s(2.1), 3.3, WALL + 0.07, C.white);
  k.block(s(0.3), 3.05, 0, s(4.15), 3.35, WALL + 0.09, C.white);
  k.pane(s(1.15), 0.1, 2.75, 1.2, { z: WALL - 0.1, colour: C.black, glass: C.glass, frame: 0.07, panel: 2.1, panelColour: '2a2d31', transom: 2.45, top: { cols: 1, rows: 1 } });
  k.pane(s(3.0), 0.5, 2.95, 1.8, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 2, frame: 0.07 });
  k.mat('pleister'); rim(s(0.8), F1 + 0.4, s(3.4), F1 + 3.0, 0.12, WALL + 0.06, C.white, 0.15);
  k.pane(s(2.1), F1 + 0.4, F1 + 3.0, 2.6, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 3, rows: 4, frame: 0.07, transom: F1 + 2.2, top: { cols: 3, rows: 1 } });
  k.mat('pleister'); rim(s(1.15), F2 + 0.5, s(3.05), F2 + 3.0, 0.1, WALL + 0.05, C.white, 0.12);
  k.pane(s(2.1), F2 + 0.5, F2 + 3.0, 1.9, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.06 });
  k.mat('natuursteen').arch(s(2.1), F1 + 3.2, 3.0, 0.55, 0.22, 0, WALL + 0.07, C.black); // zwarte boog boven de verdiepingsraam (foto)
  k.block(s(0.55), F2 - 0.12, 0, s(3.65), F2 + 0.1, WALL + 0.07, C.black);
  cornice(L - 0.06, R + 0.06, EAVE, [[0.06, 0.35], [0.2, 0.14], [0.32, 0.1]], C.greyD);
  saddle(L - 0.05, R + 0.05, EAVE + 0.5, 12.6, 3.0, 6, C.roof, { uit: 0.25 });
}
{ // 9: wit gepleisterd herenhuis, ruwe plint, groene deur (nr. 9) en winkelraam, hoge vensters met sierlijst
  k.node('t9-voor');
  const W = g9.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const F1 = 3.5, F2 = 7.0, EAVE = 10.6;
  const wU = [1.7, 4.4];
  const holes = [rect(s(0.7), 0.1, s(1.65), 2.55), rect(s(2.1), 0.5, s(5.6), 3.0),
    ...wU.map((c) => rect(s(c) - 0.7, F1 + 0.45, s(c) + 0.7, F1 + 3.0)), ...wU.map((c) => rect(s(c) - 0.7, F2 + 0.4, s(c) + 0.7, F2 + 2.95))];
  k.mat('pleister').slab(rect(L, 0, R, EAVE), 0, WALL, 'dedacb', { holes });
  for (let y = 0.5; y < F1 - 0.3; y += 0.5) k.block(L, y, 0, R, y + 0.05, WALL + 0.025, 'a9a597'); // ruwe plint/geblokte begane grond
  k.block(L, F1 - 0.15, 0, R, F1 + 0.15, WALL + 0.09, C.wht2); k.block(L, F2 - 0.12, 0, R, F2 + 0.12, WALL + 0.08, C.wht2);
  k.pane(s(1.18), 0.1, 2.55, 0.95, { z: WALL - 0.1, colour: C.green, glass: C.green, frame: 0.07, panel: 2.55, panelColour: C.green });
  k.pane(s(3.85), 0.5, 3.0, 3.5, { z: WALL - 0.1, colour: C.green, glass: C.glass, cols: 3, rows: 2, frame: 0.08 });
  for (const f of [F1, F2]) for (const c of wU) {
    k.mat('pleister'); rim(s(c) - 0.7, f + 0.4, s(c) + 0.7, f + 2.95, 0.14, WALL + 0.06, C.wht2, 0.18);
    k.pane(s(c), f + 0.45, f + 2.95, 1.4, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.06 });
  }
  cornice(L - 0.1, R + 0.1, EAVE, [[0.08, 0.45], [0.22, 0.16], [0.36, 0.14]], C.wht2);
  k.mat('pleister').slab([[s(1.6), EAVE + 0.45], [s(4.6), EAVE + 0.45], [s(3.1), EAVE + 1.45]], WALL, WALL + 0.14, C.wht2); // fronton (foto: sierlijke top)
  saddle(L - 0.06, R + 0.06, EAVE + 0.7, 12.8, 3.2, 6, C.roof, { uit: 0.3 });
}
{ // 7: donkerbruine baksteen, dubbele garagedeur en voordeur (zwart-groen), hoekerker met betonnen onderkant
  k.node('t7-voor');
  const W = g7.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const F1 = 3.55, F2 = 7.0, EAVE = 10.4;
  const holes = [rect(s(1.25), 0.1, s(3.5), 2.7), rect(s(4.05), 0.1, s(5.05), 2.5),
    rect(s(5.7), F2 + 0.45, s(7.0), F2 + 2.9)];
  k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, '4a2f27', { holes });
  k.pane(s(2.38), 0.1, 2.7, 2.25, { z: WALL - 0.1, colour: C.green, glass: C.green, cols: 2, rows: 1, frame: 0.06, panel: 2.7, panelColour: C.green });
  k.pane(s(4.55), 0.1, 2.5, 1.0, { z: WALL - 0.1, colour: C.green, glass: C.green, frame: 0.06, panel: 2.5, panelColour: C.green });
  k.pane(s(6.35), F2 + 0.45, F2 + 2.9, 1.3, { z: WALL - 0.1, colour: C.white, glass: C.glass, cols: 2, rows: 4, frame: 0.06 });
  // erker: bakstenen kast met grijs betonnen onderkant, voorraam en zijruiten (foto: hoekerker boven garagedeur en voordeur)
  const ex0 = s(1.0), ex1 = s(5.3), ey0 = F1 + 0.1, ey1 = F1 + 2.95, ez = 0.7;
  k.mat('baksteen').block(ex0, ey0, 0, ex1, ey1, ez, '4a2f27');
  k.mat('natuursteen').block(ex0 - 0.05, ey0 - 0.18, 0, ex1 + 0.05, ey0, ez + 0.05, '7c8286');
  k.block(ex0 - 0.05, ey1, 0, ex1 + 0.05, ey1 + 0.12, ez + 0.05, '7c8286');
  k.mat('schrijnwerk');
  k.pane(s(3.15), ey0 + 0.45, ey1 - 0.35, 3.0, { z: ez - 0.02, colour: C.white, glass: C.glass, cols: 3, rows: 3, frame: 0.07, transom: ey1 - 0.9, top: { cols: 3, rows: 1 } });
  cornice(L - 0.06, R + 0.06, EAVE, [[0.06, 0.35], [0.2, 0.14], [0.32, 0.1]], '7a7468');
  saddle(L - 0.05, R + 0.05, EAVE + 0.5, 12.4, 3.0, 6, C.roof, { uit: 0.25 });
  k.mat('baksteen').block(s(5.2), 10.8, -3.4, s(5.9), 13.0, -2.7, '3d2620'); // schoorsteen
}

const delen = [
  { knoop: 't14-voor', bag: '0014100010932064', gevel: g14 },
  { knoop: 'p-oost', bag: '0014100010954934', gevel: gPo },
  { knoop: 'p-noord', bag: '0014100010954934', gevel: gPn },
  { knoop: 't15-voor', bag: '0014100010934583', gevel: g15 },
  { knoop: 't13-voor', bag: '0014100010920479', gevel: g13 },
  { knoop: 't11-voor', bag: '0014100010927589', gevel: g11 },
  { knoop: 't9-voor', bag: '0014100010932125', gevel: g9 },
  { knoop: 't7-voor', bag: '0014100010955893', gevel: g7 },
];
save('turfsingel-2', k, delen, { bron: 'docs/panden/turfsingel-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
