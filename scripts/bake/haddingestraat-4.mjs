// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Haddingestraat, plak 4. Oostwand (even, gevels kijken naar het W; links = noord): alleen nr. 14. Overig: zie docs/panden/haddingestraat-4.md.
// Bakken: node scripts/bake/haddingestraat-4.mjs.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Haddingestraat 14 (BAG 0014100010913526, 5,3 m, BAG h 10,12; 1905): rode baksteen met bakstenen boogstrekken, drie traveeën: begane grond twee boogramen en rechts een boogdeur, erboven twee lagen hoge ramen met donkere kozijnen en lichte dorpels.
//    Kleur gemeten: Mapillary 3609911965780471 (2018-09-04, zonbeschenen), vak 108,370,28,80 en 15,175,35,55 --zon --wit 10,420,55,10 (wit kozijn van nr. 12, zelfde foto en licht) → #907266 resp. #936f67 (gemiddeld #916f66); zonder wit-anker #4e4849 (foto onderbelicht). Kozijnen donker #2f3236 en lichte steen #c9c7bf: geschat.
//    Schuin gezien (±50°, vanaf het noorden); de bovenste laag en het dak zijn geschat. ──
const g14 = gevel('0014100010913526', [-60.3, 342.3], [-57.9, 347]);
const BR = '916f66', KZ = '2f3236', STEEN = 'c9c7bf';
huis(k, {
  knoop: 'h14-voor', W: g14.breedte, mat: 'baksteen', col: BR, eave: 9.4, winCol: KZ, glass: '1d2328',
  rows: [
    { y0: 0.95, y1: 3.2, cols: [0.9, 2.55], w: 1.1, arch: 0.4, rows: 4, paneO: { colour: KZ, arched: 0.4 } },
    { y0: 0.0, y1: 3.4, cols: [4.2], w: 1.1, arch: 0.4, sill: false, rows: 4, paneO: { colour: '4a3a30', arched: 0.4, panel: 2.0, panelColour: '4a3a30' } },
    { y0: 4.2, y1: 6.6, cols: [0.9, 2.65, 4.4], w: 1.0, rows: 6, paneO: { colour: KZ, cols: 2 } },
    { y0: 7.2, y1: 9.0, cols: [0.9, 2.65, 4.4], w: 1.0, rows: 5, paneO: { colour: KZ, cols: 2 } },
  ],
  cornice: { y: 9.4, col: STEEN, big: 0.8, mat: 'natuursteen' },
  roof: { y0: 9.7, y1: 10.12, diep: 8, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 0.01, 0, 0, c.R - 0.01, 0.5, WALL + 0.05, '5a5a58'); // plint
    for (const y of [3.95, 6.85]) k.block(c.L + 0.02, y, 0, c.R - 0.02, y + 0.14, WALL + 0.05, STEEN); // stenen bandjes
  },
});

const delen = [{ knoop: 'h14-voor', bag: '0014100010913526', gevel: g14 }];
save('haddingestraat-4', k, delen, { bron: 'docs/panden/haddingestraat-4.md', append: true });
console.log('h14-voor', g14.breedte.toFixed(2), 'uit', g14.uit.toFixed(2));
