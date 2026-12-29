// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Reitemakersrijge, plak 2: de vijf oostelijke rijhuizen van Reitemakersrijge 6 (BAG 0014100022190025-29, 2016; links = west, gevels kijken naar het zuid-zuidwesten).
// Bakken: node scripts/bake/reitemakersrijge-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/reitemakersrijge-2.md.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane } from './huisKit.mjs';
import { rijHuis } from './reitemakersrijgeKit.mjs';

const k = createKit();
zuinigePane(k);
const w = (x0, x1) => ({ x0, x1, soort: 'wit' }), d = (x0, x1) => ({ x0, x1, soort: 'donker' });

// Openingen per huis in m vanaf de linkerrand (Mapillary 3650203551757650, 2021-04-20, schuin ±18°; 72 px/m, per huis herschaald).
// 25 (BAG ...025): gezien.
const g25 = gevel('0014100022190025', [-353.2, 461.4], [-348.5, 463.8]);
const h25 = { knoop: 'rr25-voor', W: g25.breedte, links: true,
  lagen: [[d(0.6, 1.64), w(3.7, 4.7)], [w(0.67, 1.7), d(2.2, 3.2)], [w(1.8, 3.65), d(3.75, 4.7)]],
  grond: { deur: [0.1, 1.6], raam: [2.33, 4.97], stijl: 'r' } };
// 26 (...026): gezien.
const g26 = gevel('0014100022190026', [-348.5, 463.8], [-343.9, 466.1]);
const h26 = { knoop: 'rr26-voor', W: g26.breedte, links: true,
  lagen: [[w(0.9, 2.0), d(4.0, 5.0)], [d(0.9, 1.9), w(1.97, 3.9)], [d(2.3, 3.3), w(3.7, 4.75)]],
  grond: { raam: [0.66, 3.3], deur: [4.0, 5.2], stijl: 'l' } };
// 27 (...027): gezien (rechts sterker verkort).
const g27 = gevel('0014100022190027', [-343.9, 466.1], [-339.2, 468.5]);
const h27 = { knoop: 'rr27-voor', W: g27.breedte, links: true,
  lagen: [[w(1.3, 2.5), d(4.5, 5.2)], [w(1.1, 2.4), d(2.75, 3.9)], [w(1.95, 3.9), d(3.9, 5.0)]],
  grond: { deur: [1.0, 2.5], raam: [3.25, 5.2], stijl: 'r' } };
// 28 (...028): gezien, rechts sterk verkort (±54 px/m).
const g28 = gevel('0014100022190028', [-339.2, 468.5], [-334.5, 470.8]);
const h28 = { knoop: 'rr28-voor', W: g28.breedte, links: true,
  lagen: [[w(1.6, 3.5), d(3.5, 4.4)], [d(1.35, 2.45), w(2.7, 3.8)], [w(2.3, 3.5), d(3.65, 4.75)]],
  grond: { raam: [1.45, 3.9], deur: [4.4, 5.2], stijl: 'b' } };
// 29 (...029): alleen de linkerhelft op de foto; rechterhelft GESCHAT (patroon van de buren).
const g29 = gevel('0014100022190029', [-334.5, 470.8], [-329.6, 473.3]);
const h29 = { knoop: 'rr29-voor', W: g29.breedte, links: true,
  lagen: [[d(0.8, 1.8), w(1.9, 2.9), w(3.7, 4.7)], [w(0.7, 2.0), d(2.5, 3.4)], [w(0.4, 1.5), d(1.85, 2.8), w(3.6, 4.7)]],
  grond: { deur: [0.9, 2.2], raam: [3.0, 5.0], stijl: 'b' } };

for (const h of [h25, h26, h27, h28, h29]) rijHuis(k, h);

const delen = [
  { knoop: 'rr25-voor', bag: '0014100022190025', gevel: g25 },
  { knoop: 'rr26-voor', bag: '0014100022190026', gevel: g26 },
  { knoop: 'rr27-voor', bag: '0014100022190027', gevel: g27 },
  { knoop: 'rr28-voor', bag: '0014100022190028', gevel: g28 },
  { knoop: 'rr29-voor', bag: '0014100022190029', gevel: g29 },
];
save('reitemakersrijge-2', k, delen, { bron: 'docs/panden/reitemakersrijge-2.md', append: true });
for (const dl of delen) console.log(dl.knoop, dl.gevel.breedte.toFixed(2), 'uit', dl.gevel.uit.toFixed(2));
