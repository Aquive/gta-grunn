// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Grote Markt, plak 1 (hoekpanden): hier alleen Oosterstraat 1 (Dönerix). Rest: zie docs/panden/grote-markt-1.md.
// Bakken: node scripts/bake/grote-markt-1.mjs. Assen: x rechts gezien vanaf de straat, y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// ── Oosterstraat 1 (BAG 0014100010909218, Oosterstraatgevel 6,2 m, BAG h 14,12; gem. monument): crème pleistergevel, twee verdiepingen
//    met drie donkere ramen (bovenlichten), halfronde lisenen, dakkapel over de breedte, pui Dönerix. Het pand ligt achter de hoek
//    Grote Markt 34a (Snackbar 't Hoek, gm-west): alleen de Oosterstraatzijde is gevel; de 7,5 m-zijde is de muur met 34a.
//    Maten uit Commons 'Oosterstraat 1-1f.jpg' (frontaal; eerst op 7,5 m = 99,5 px/m opgemeten, nu met F = breedte/7,5 herschaald
//    naar de echte 6,2 m: dan ligt de kroonlijst op ~11,6 m, net boven die van buurpand Oosterstraat 3 (10,3 m), zoals op de foto).
//    Kleur: zelfde foto (lage zon, zelfde gevelvlak als Oosterstraat 3, dat ook met --zon is gemeten), vak 1040,790,600,70 --zon → #c2b4b2.
const g1 = gevel('0014100010909218', [164.7, 130.4], [162.3, 124.7]);
const F = g1.breedte / 7.5, m = (v) => v * F;
const MUUR = 'c2b4b2', KOZ = '1f2124';
const win = (y0, y1) => ({ y0: m(y0), y1: m(y1), cols: [1.55, 3.75, 5.95].map(m), w: m(1.7), rows: 1, paneO: { colour: KOZ, transom: m(y1 - 0.36 * (y1 - y0)), top: { cols: 2 }, rail: m(y0 + 0.22 * (y1 - y0)) } });
huis(k, {
  knoop: 'o1-voor', W: g1.breedte, mat: 'pleister', col: MUUR, eave: m(14.0), winCol: KOZ, glass: '3a4650', puiH: m(4.85),
  rows: [win(6.19, 8.43), win(10.03, 11.98)],
  roof: { y0: m(14.0), y1: m(15.9), diep: 7, col: '4a4a4e', uit: 0.15 },
  extra: (c) => {
    k.mat('pleister');
    for (const x of [2.65, 4.85]) for (const [y0, y1] of [[10.0, 12.2], [6.2, 8.5]]) k.block(c.s(m(x)) - 0.11, m(y0), WALL, c.s(m(x)) + 0.11, m(y1), WALL + 0.08, MUUR); // lisenen
    k.block(c.s(m(1.4)), m(14.0), 0, c.s(m(6.1)), m(15.75), WALL + 0.04, MUUR); // dakkapel
    for (const x of [2.1, 4.35]) k.pane(c.s(m(x)), m(14.15), m(15.4), m(2.1), { z: WALL + 0.03, colour: KOZ, glass: '3a4650', cols: 2, rows: 1, frame: 0.07 });
    // pui: wandstroken links/rechts, zwarte plint, glazen pui met donkere fascia
    k.block(c.L + 0.01, 0, 0, c.s(m(0.62)), m(4.85), WALL, MUUR);
    k.block(c.s(m(6.85)), 0, 0, c.R - 0.01, m(4.85), WALL, MUUR);
    k.mat('natuursteen').block(c.s(m(0.55)), 0, 0, c.s(m(6.9)), 0.45, WALL + 0.05, '1b1c1e');
    k.mat('schrijnwerk').block(c.s(m(0.55)), m(3.45), 0, c.s(m(6.9)), m(4.85), WALL + 0.06, '1b1c1e');
    k.pane(c.s(m(2.9)), 0.45, m(3.45), m(4.7), { z: WALL - 0.02, colour: '2a2c2e', glass: '2b3438', cols: 3, rows: 1, frame: 0.07 });
    k.pane(c.s(m(6.2)), 0.45, m(3.3), m(1.1), { z: WALL - 0.02, colour: '2a2c2e', glass: '2b3438', cols: 1, rows: 1, frame: 0.07 });
    merkBord(k, 'Dönerix', { x: c.s(m(3.7)), y: m(4.15), z: WALL + 0.07, w: 2.5, h: 0.45, tekst: 'Dönerix', bord: false, fg: 'efece4', font: 'archivo', depth: 0.03 });
  },
});

const delen = [{ knoop: 'o1-voor', bag: '0014100010909218', gevel: g1 }];
save('grote-markt-1', k, delen, { bron: 'docs/panden/grote-markt-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
