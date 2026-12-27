// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westersingel, plak 4. Oneven kant = oostkant (gevels kijken naar het westen; links = noord). Alleen nr. 19 gebakken
// (enige bruikbare frontale foto); 18, 20, 21, 23, 25 niet (alleen grazende Mapillary-beelden). Zie docs/panden/westersingel-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Westersingel 19/19a (BAG 0014100010913934, 9,8 m, BAG h 11,26; 1888): rode baksteen met witte speklagen, drie lagen met vier assen, op de eerste verdieping rondboogramen met oranje-gouden boogvelden en witte archivolt,
//    op de tweede rechthoekige ramen, begane grond twee boogramen (Woonkrant) en twee dubbele deuren (19, 19a) met bovenlicht, witte kroonlijst, middenrisaliet met dakkapel en voluten.
//    Kleur gemeten: Commons '20110327 Westersingel 19 Groningen NL.jpg' (2011-03-27, CC BY-SA 3.0, zonnig, gevel in de zon), --zon zonder wb (wit is overbelicht):
//    baksteen vakken 1246,1380,110,110 → #7f6c6e; 1240,2665,120,80 → #87726e; 1625,1195,75,100 → #74696c (gemiddelde #7f6d6d); vak 1240,2410,125,85 viel af (7 % overbelicht);
//    deur vak 1420,2650,40,100 → #282d30; plint vak 1250,2800,100,60 → #637089; boogveld vak 1385,1660,60,25 → #97664e (overbelicht: geschat);
//    wit (speklagen, lijsten) overbelicht → #e9e6dc geschat; kozijnverf #3d4a44 en dak #3a3d46 geschat (vak raakte glas/lucht).
//    Maten: 77,2 px/m op halve foto (gevel 757 px = 9,8 m BAG); hoogtes uit de foto (kroonlijst 12,5 m; BAG-hoogte is de nokmaat).
const g19 = gevel('0014100010913934', [-622, 254.2], [-618.3, 263.3]);
const BRK = '7f6d6d', WIT = 'e9e6dc', KOZ = '3d4a44', DEUR = '282d30', PLINT = '637089', BOOG = '97664e', DAK = '3a3d46';
const BAYS = [1.54, 3.74, 5.88, 8.08], WB = 1.23;
huis(k, {
  knoop: 'ws19-voor', W: g19.breedte, mat: 'baksteen', col: BRK, eave: 12.45, winCol: KOZ, glass: '1d2328',
  rows: [
    { y0: 0.75, y1: 3.3, cols: [BAYS[0], BAYS[1]], w: WB, arch: 0.45, rows: 4, sill: false, paneO: { colour: KOZ, glass: '4a5258', cols: 1, arched: 0.45 } },
    { y0: 0.05, y1: 3.3, cols: [BAYS[2], BAYS[3]], w: WB, arch: 0.45, rows: 3, sill: false, paneO: { colour: DEUR, glass: '2f3639', cols: 2, arched: 0.45, panel: 2.4, panelColour: DEUR } },
    { y0: 4.7, y1: 7.35, cols: BAYS, w: WB, rows: 5, sillCol: WIT, paneO: { colour: KOZ, cols: 2 } },
    { y0: 8.9, y1: 11.0, cols: BAYS, w: WB, rows: 4, sillCol: WIT, paneO: { colour: KOZ, cols: 2 } },
  ],
  cornice: { y: 12.45, col: WIT, big: 1.4 },
  roof: { y0: 12.9, y1: 15.2, diep: 9, col: DAK, uit: 0.3 },
  extra: (c) => {
    const { L, R, s } = c;
    // plint
    k.mat('natuursteen').block(L + 0.005, 0, 0, R - 0.005, 0.71, WALL + 0.05, PLINT);
    // witte speklagen alleen op de penanten (tussen de ramen)
    const piers = [[0, 0.93], [2.16, 3.13], [4.37, 5.27], [6.5, 7.47], [8.7, g19.breedte]];
    k.mat('natuursteen');
    for (const y of [1.55, 2.4, 3.2, 5.45, 6.4, 7.4, 8.95, 10.1, 11.05]) for (const [a, b] of piers) k.block(s(a), y, 0, s(b), y + 0.2, WALL + 0.04, WIT);
    // boogvelden en archivolt op de eerste verdieping
    for (const x of BAYS) {
      const ring = k.roundTop(s(x), 7.35, WB + 0.5, { rise: 0.9, n: 8 }), inner = k.roundTop(s(x), 7.35, WB, { rise: 0.62, n: 8 });
      k.slab([[s(x) - WB / 2 - 0.25, 7.35], [s(x) + WB / 2 + 0.25, 7.35], ...ring.slice().reverse()], 0, WALL + 0.05, WIT);
      k.slab([[s(x) - WB / 2, 7.35], [s(x) + WB / 2, 7.35], ...inner.slice().reverse()], 0, WALL + 0.07, BOOG);
    }
    // stenen band met panelen boven de begane grond en onder de kroonlijst
    k.block(L - 0.03, 3.95, 0, R + 0.03, 4.55, WALL + 0.1, WIT);
    k.block(L - 0.06, 4.55, 0, R + 0.06, 4.72, WALL + 0.2, WIT);
    k.block(L - 0.03, 8.55, 0, R + 0.03, 8.9, WALL + 0.12, WIT);
    k.block(L - 0.03, 12.0, 0, R + 0.03, 12.45, WALL + 0.1, WIT);
    // dakkapel in het midden: wangen (wit), baksteen, raam, kroonlijstje en voluten
    const m = s(4.85);
    k.mat('baksteen').block(m - 1.35, 12.9, 0, m + 1.35, 15.4, WALL + 0.02, BRK);
    k.mat('natuursteen');
    for (const sd of [-1, 1]) {
      k.block(m + sd * 1.25 - 0.22, 12.9, 0, m + sd * 1.25 + 0.22, 15.4, WALL + 0.1, WIT);
      k.slab([[m + sd * 1.47, 12.9], [m + sd * 1.97, 12.9], [m + sd * 1.47, 14.3]], 0, WALL + 0.06, WIT); // volutes (vereenvoudigd)
    }
    k.block(m - 1.65, 15.4, 0, m + 1.65, 15.95, WALL + 0.25, WIT);
    k.pane(m, 13.35, 14.8, 1.0, { z: WALL - 0.02, colour: KOZ, glass: '1d2328', cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
    roofBack(k, m - 1.3, m + 1.3, 15.4, 16.0, 6, DAK, { uit: 0.1 });
  },
});

const delen = [{ knoop: 'ws19-voor', bag: '0014100010913934', gevel: g19 }];
save('westersingel-4', k, delen, { bron: 'docs/panden/westersingel-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
