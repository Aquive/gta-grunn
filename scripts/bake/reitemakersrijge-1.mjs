// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Reitemakersrijge, plak 1: de twee westelijke rijhuizen van nr. 6 (BAG 0014100022190030 en ...024, 2016; links = west).
// Bakken: node scripts/bake/reitemakersrijge-1.mjs. Bronnen: docs/panden/reitemakersrijge-1.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane } from './huisKit.mjs';
import { rijHuis } from './reitemakersrijgeKit.mjs';

const k = createKit();
zuinigePane(k);
const w = (x0, x1) => ({ x0, x1, soort: 'wit' }), d = (x0, x1) => ({ x0, x1, soort: 'donker' });
// 30 (BAG ...030, westelijk eindhuis): gezien in Mapillary 3650203551757650 (±76 px/m).
const g30 = gevel('0014100022190030', [-362.7, 456.6], [-357.9, 459.0]);
const h30 = { knoop: 'rr30-voor', W: g30.breedte, links: false,
  lagen: [[d(0.8, 1.45), w(1.45, 3.2)], [w(2.1, 3.2), d(3.55, 4.4)], [w(1.2, 2.3), d(2.6, 3.5)]],
  grond: { deur: [0.35, 1.4], raam: [2.05, 4.3], stijl: 'r' } };
// 24 (BAG ...024): gezien (±72 px/m).
const g24 = gevel('0014100022190024', [-357.9, 459.0], [-353.2, 461.4]);
const h24 = { knoop: 'rr24-voor', W: g24.breedte, links: true,
  lagen: [[d(0.3, 1.25), w(1.65, 2.8)], [w(0.4, 1.5), d(1.95, 3.0)], [w(1.65, 3.6), d(3.6, 4.65)]],
  grond: { raam: [0.15, 2.45], deur: [3.05, 4.6], stijl: 'l' } };
rijHuis(k, h30); rijHuis(k, h24);
const delen = [
  { knoop: 'rr30-voor', bag: '0014100022190030', gevel: g30 },
  { knoop: 'rr24-voor', bag: '0014100022190024', gevel: g24 },
];
save('reitemakersrijge-1', k, delen, { bron: 'docs/panden/reitemakersrijge-1.md', append: true });
for (const dl of delen) console.log(dl.knoop, dl.gevel.breedte.toFixed(2), 'uit', dl.gevel.uit.toFixed(2));
