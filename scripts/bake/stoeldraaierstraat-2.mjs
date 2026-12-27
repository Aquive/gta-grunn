// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Stoeldraaierstraat, plak 2: oostkant nr. 11-15 (946112; gevel kijkt naar het westen, links = noord).
// Overige BAG-id's van plak 2 (906529, 904384; 921031 en 928118 later/apart) hier niet gebakken.
// Bakken: node scripts/bake/stoeldraaierstraat-2.mjs. Bronnen/gemeten kleuren: docs/panden/stoeldraaierstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e6dd', GLAS = '1d2328';

// ── Stoeldraaierstraat 11-15 (BAG 0014100010946112, 7,66 m, BAG h 12,85; 1954; winkel Zheng): grijsbeige baksteen met witte kozijnen op grijze dorpels, drie lagen ramen (links een breed, rechts een smal hoog raam), op de begane grond een houten winkelpui met breed wit fascia met de naam, rechts een donkere doorgang naar nr. 11; vlak dak met rand.
//    Kleur gemeten: Mapillary 507759130417064 (2020-04-16, wand in schaduw), baksteen vak 130,20,60,100 --schaduw --wit 108,10,9,140 (witte raamstijl in dezelfde schaduw; blauwig door glasreflecties) → #a18e7a; met wit 111,30,6,60 → #948070; met wit 279,50,6,170 → #9b8774 (mediaan gebruikt: #9b8774); wit = #e8e6dd (kozijn, fascia: geschat).
//    Schuin gezien (52°, 131 px/m): assen en raamhoogtes uit de foto op de BAG-breedte, bovenste rij en rechterdeel geschat. ──
const g11 = gevel('0014100010946112', [-199.7, 201.1], [-197.1, 208.3]);
huis(k, {
  knoop: 'sd11-voor', W: g11.breedte, mat: 'baksteen', col: '9b8774', eave: 12.4, winCol: WIT, glass: GLAS, sillCol: '8f8c86',
  rows: [
    { y0: 5.0, y1: 7.2, cols: [1.5, 5.5], w: 2.2, rows: 4, paneO: { colour: WIT, cols: 3 } },
    { y0: 8.0, y1: 10.2, cols: [1.5, 5.5], w: 2.2, rows: 4, paneO: { colour: WIT, cols: 3 } },
    { y0: 10.9, y1: 12.0, cols: [1.5, 5.5], w: 2.2, rows: 2, paneO: { colour: WIT, cols: 3 } },
  ],
  extra: (c) => {
    // houten winkelpui (links, breed raam met houten kozijnen) en donkere doorgang rechts
    k.mat('glas').add([[c.L + 0.3, 0.35, WALL + 0.04], [c.s(5.2), 0.35, WALL + 0.04], [c.s(5.2), 3.2, WALL + 0.04], [c.L + 0.3, 3.2, WALL + 0.04]], [[0, 1, 2, 3]], '2b3438');
    k.mat('schrijnwerk');
    for (const x of [0.2, 1.8, 3.4, 5.2]) k.block(c.L + x - 0.08, 0, WALL, c.L + x + 0.08, 3.3, WALL + 0.12, 'a0592b');
    k.block(c.L, 3.2, WALL, c.s(5.3), 3.4, WALL + 0.12, 'a0592b');
    k.block(c.s(5.5), 0, WALL, c.R - 0.15, 3.4, WALL + 0.04, '1d2023'); // doorgang
    // wit fascia met naam (uitkragend)
    k.mat('schrijnwerk').block(c.L - 0.03, 3.5, 0, c.R + 0.03, 4.6, WALL + 0.45, WIT);
    merkBord(k, 'Zheng', { x: c.s(2.8), y: 3.7, z: WALL + 0.47, w: 3.2, h: 0.7, tekst: 'Zheng', bord: false, fg: '1c1c1e', font: 'archivo', frac: 0.95 });
    // dakrand
    k.mat('natuursteen').block(c.L - 0.04, 12.4, 0, c.R + 0.04, 12.85, WALL + 0.12, '8f8c86');
    k.mat('dak').block(c.L - 0.04, 12.85, -2.0, c.R + 0.04, 12.95, WALL + 0.12, '5d6166');
  },
});

const delen = [
  { knoop: 'sd11-voor', bag: '0014100010946112', gevel: g11 },
];
save('stoeldraaierstraat-2', k, delen, { bron: 'docs/panden/stoeldraaierstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
