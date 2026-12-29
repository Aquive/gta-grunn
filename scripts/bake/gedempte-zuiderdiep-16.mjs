// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 16: het grote blok achter nr. 37 (H&M Home / oud H&M-warenhuis, BAG 0014100010953158, 1935): alleen de zuidgevel
// (12,0 m) aan de straat, donkerrode baksteen met Griekse-meanderbanden, witte beplakte winkelruiten, boogdeur. Rest van het blok (oost- en noordzijde) niet gezien.
// Bakken: node scripts/bake/gedempte-zuiderdiep-16.mjs. Bronnen/gezien/geschat/kleuren: docs/panden/gedempte-zuiderdiep-16.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten. Links = westhoek (101,5 / 476,6).
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const GLAS = '1d2328', KOZ = 'e9e2c8', WIT = 'd9dadc';
// Kleur gemeten op Mapillary 912113339569179 (2020-06-26, zon), vakken 1680,20,130,80 / 1770,335,70,80 / 1890,230,60,60 --zon (geen wb) → #785855 / #795b55 / #765852; kozijn en meanderband geschat.
const STEEN = '785855', MEANDER = 'a98b73';

const g = gevel('0014100010953158', [101.5, 476.6], [112.7, 472.2]);
const W = g.breedte;
const wide = 1.35, nar = 0.75;
const cols = [1.6, 3.5, 5.05, 6.55, 8.0, 9.5, 10.95];
const ws = [wide, nar, wide, nar, wide, nar, wide];
// per kolom een eigen raamrij (breed/smal wisselt, zoals op de gerectificeerde foto)
const rij = (y0, y1) => cols.map((c, i) => ({ y0, y1, cols: [c], w: ws[i], rows: ws[i] > 1 ? 4 : 5, paneO: { colour: KOZ, cols: ws[i] > 1 ? 2 : 1 } }));
huis(k, {
  knoop: 'hm-zuid', W, mat: 'baksteen', col: STEEN, eave: 14.0, winCol: KOZ, glass: GLAS, puiH: 4.2,
  rows: [...rij(4.3, 5.8), ...rij(7.0, 9.6), ...cols.slice(1, 5).map((c) => ({ y0: 10.9, y1: 12.0, cols: [c], w: 0.9, rows: 3 }))],
  roof: { y0: 14.1, y1: 16.0, diep: 6, col: '4c4f55', uit: 0.2 },
  extra: (c) => {
    const WIN = (x, w) => k.pane(c.s(x), 0.3, 3.2, w, { z: WALL - 0.06, colour: KOZ, glass: WIT, cols: w > 1.2 ? 2 : 1, rows: 1, frame: 0.07, depth: 0.07 });
    k.mat('schrijnwerk').block(c.L + 0.05, 0.1, WALL - 0.02, c.R - 0.05, 4.15, WALL + 0.02, '2a2a2c'); // donkere nis achter de puien
    WIN(1.4, 1.4); WIN(3.78, 1.45); WIN(6.15, 1.1); WIN(8.5, 1.5); WIN(10.25, 1.5);
    k.pane(c.s(5.03), 0.1, 3.3, 0.95, { z: WALL - 0.06, colour: KOZ, glass: WIT, arched: true, cols: 1, rows: 1, frame: 0.07, depth: 0.07 }); // boogdeur
    // meanderbanden boven de puien, donkere lijsten
    k.mat('natuursteen');
    for (const [a, b] of [[0.7, 2.1], [3.05, 4.5], [5.5, 6.75], [7.75, 11.1]]) k.block(c.s(a), 3.3, 0, c.s(b), 4.15, WALL + 0.05, MEANDER);
    k.block(c.L - 0.02, 4.15, 0, c.R + 0.02, 4.32, WALL + 0.08, '3a3230');
    k.block(c.L - 0.02, 6.8, 0, c.R + 0.02, 6.92, WALL + 0.06, '3a3230');
  },
});

save('gedempte-zuiderdiep-16', k, [{ knoop: 'hm-zuid', bag: '0014100010953158', gevel: g }], { bron: 'docs/panden/gedempte-zuiderdiep-16.md', append: true });
console.log('hm-zuid', W.toFixed(2), 'uit', g.uit.toFixed(2));
