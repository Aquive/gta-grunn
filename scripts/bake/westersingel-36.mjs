// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westersingel 36 / Verlengde Visserstraat (hoekpand, BAG 0014100010942169, 12,6 m): alleen de zuidgevel aan de Verlengde Visserstraat
// (15,6 m, links = west). Bronnen en gezien/geschat: docs/panden/westersingel-36.md. Bakken: node scripts/bake/westersingel-36.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
// Kleur: Mapillary 304797904476497 (2020-05-29), baksteenvlak in de schaduw: `--schaduw --wit 1495,150,60,300` (witte hoekbanden in dezelfde schaduw,
// anker L 0,73): baksteen → #ac7d69 / #ac7c69 (te licht t.o.v. de bewolkte dashcam: verworpen); GEBRUIKT: bewolkte dashcam Mapillary 727629976180029 (2024-02-06),
// vak 1100,760,200,60 → #5c4640 (bewolkt = fotogemiddelde, dus geschat). Plint vak 1560,780,260,60 (schaduw + wit) → #b0b2b9. Rest geschat.
const BRK = '5c4640', WIT = 'efece4', PLINT = 'b0b2b9', GL = '1d2328', LEI = '2c2f36', MARKIES = '1f4a97';
const g = gevel('0014100010942169', [-711.6, 101.6], [-696.1, 99.6]);
const W = g.breedte;
const ax = [2.0, 7.0, 12.8].map((u) => u * (W / 15.6)); // drie assen (Mapillary dashcam 727629976180029, 2024-02-06, schuin: ±0,5 m)
huis(k, {
  knoop: 'ws36-voor', W, mat: 'baksteen', col: BRK, eave: 8.6, winCol: WIT, glass: GL,
  rows: [
    { y0: 1.15, y1: 3.2, cols: ax, w: 1.35, arch: 0.5, rows: 4, sill: false, paneO: { colour: WIT, glass: '3a4247', cols: 1, arched: 0.5 } },
    { y0: 4.75, y1: 7.6, cols: [ax[0], ax[2]], w: 1.25, rows: 5, sillCol: WIT, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 9.1, y1: 12.5, diep: 3.5, col: LEI, uit: 0.45 },
  extra: (c) => {
    const { L, R, s } = c;
    k.mat('natuursteen');
    k.block(L + 0.005, 0, 0, R - 0.005, 0.75, WALL + 0.05, PLINT); // plint
    // brede witte waterlijst boven de begane grond, kroonlijst met consoles
    k.block(L - 0.03, 3.75, 0, R + 0.03, 4.3, WALL + 0.12, WIT);
    k.block(L - 0.05, 8.3, 0, R + 0.05, 8.95, WALL + 0.2, WIT);
    for (let i = 0; i <= 12; i++) { const x = s(0.3 + (i * (W - 0.6)) / 12); k.block(x - 0.1, 7.85, 0, x + 0.1, 8.3, WALL + 0.22, WIT); }
    // witte hoekbanden (om en om breed/smal) aan beide hoeken
    let i = 0;
    for (let y = 0.75; y < 8.3; y += 0.62, i++) {
      const w = i % 2 ? 0.5 : 0.7;
      k.block(L - 0.02, y, 0, L + w, y + 0.6, WALL + 0.05, WIT);
      k.block(R - w, y, 0, R + 0.02, y + 0.6, WALL + 0.05, WIT);
    }
    // erker (donker, eerste verdieping, middenas) en dakkapel in de leien kap
    k.mat('schrijnwerk').block(s(ax[1]) - 1.15, 4.3, WALL, s(ax[1]) + 1.15, 7.45, WALL + 0.55, '24282c', { skip: ['back', 'bottom'] });
    k.mat('dak').block(s(ax[1]) - 0.75, 9.1, 0, s(ax[1]) + 0.75, 11.3, WALL + 0.4, LEI);
    k.pane(s(ax[1]), 9.5, 10.9, 0.7, { z: WALL + 0.36, colour: WIT, glass: GL, cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    // blauwe markiezen boven de ramen van de begane grond (schuin vlak, vier stuks) en witte lateien/omlijsting eerste verdieping
    for (const u of ax) {
      k.mat('schrijnwerk').add([[s(u - 0.78), 3.35, WALL + 0.02], [s(u + 0.78), 3.35, WALL + 0.02], [s(u + 0.78), 2.75, WALL + 0.5], [s(u - 0.78), 2.75, WALL + 0.5]], [[0, 1, 2, 3]], MARKIES);
      k.mat('natuursteen').block(s(u - 0.78), 7.6, 0, s(u + 0.78), 7.85, WALL + 0.1, WIT);
    }
  },
});
save('westersingel-36', k, [{ knoop: 'ws36-voor', bag: '0014100010942169', gevel: g }], { bron: 'docs/panden/westersingel-36.md', append: true });
console.log('breedte', W.toFixed(2), 'uit', g.uit.toFixed(2));
