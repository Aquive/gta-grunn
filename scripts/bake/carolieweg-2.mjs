// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Carolieweg, plak 2: alleen Carolieweg 23 (BAG 0014100010917972, "Looks for Tall"/Sundance Kid, rijksmonument 486822). Carolieweg 27, 0914..913531, 25 en 24/26 niet gebakken: geen bruikbare foto.
// Bakken: node scripts/bake/carolieweg-2.mjs. Bronnen, gemeten kleuren: docs/panden/carolieweg-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, rect, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const L0 = 0.01;

// ── Carolieweg 23 (BAG 0014100010917972, BAG h 7,98 is het lage achterdeel; rijksmonument 486822, neorenaissance ± 1895): rode baksteen met crème banden en consoles, links een smal deel met getrapte topgevel en paarsgewijze ramen, rechts een breder deel met één groot raam per laag, twee getoogde winkelpuien met luifels (Sundance Kid).
//    Kleur gemeten: Commons 'Groningen Carolieweg 23.JPG' (2010-10-14, bewolkt, ICC c2→sRGB; fotogemiddelde = geschat): baksteen vak 834,1190,29,58 → #815750; crème band vak 1130,1470,70,20 → #ccc1ae; luifel vak 330,1500,40,60 → #a7938a. Geen wb (geen neutraal wit in beeld: crème natuursteen).
//    Schuin gezien van onderaf (perspectief); maten uit de BAG-breedte 6,30 m (≈ 148 px/m), hoogtes met ~10 % opwaartse-perspectiefcorrectie geschat; BAG-hoogte klopt niet met de foto (4 lagen + topgevel).
const BR = '815750', CR = 'ccc1ae', LUIFEL = 'a7938a', KOZ = 'e6e0d0';
const g23 = gevel('0014100010917972', [214.3, 339.2], [219.6, 335.8]);
const EAVE = 13.0;
huis(k, {
  knoop: 'c23-voor', W: g23.breedte, mat: 'baksteen', col: BR, eave: EAVE, winCol: KOZ, glass: '1d2328', puiH: 4.4, sillCol: CR,
  top: { kind: 'trap', x0: 0, x1: 2.75, top: 17.8, neck: 1.5, steps: 3, col: BR },
  rows: [
    // links: paarsgewijze ramen
    { y0: 5.4, y1: 8.4, cols: [0.75, 2.0], w: 1.0, rows: 5, paneO: { cols: 1 } },
    { y0: 10.0, y1: 12.3, cols: [0.75, 2.0], w: 1.0, arch: 0.5, rows: 4, paneO: { arched: 0.5, cols: 1 } },
    // rechts: één groot raam per laag, bovenaan getoogd
    { y0: 5.8, y1: 8.6, cols: [4.55], w: 1.8, rows: 5, paneO: { cols: 2 } },
    { y0: 9.8, y1: 12.5, cols: [4.55], w: 1.6, arch: 0.8, rows: 5, paneO: { arched: 0.8, cols: 1 } },
  ],
  pui: (c) => {
    k.mat('baksteen').slab(rect(c.L + L0, 0, c.R - L0, 4.4), 0, WALL, BR, { holes: [rect(c.s(0.5), 0.3, c.s(2.3), 3.4), rect(c.s(3.5), 0.3, c.s(5.9), 3.4)] });
    k.pane(c.s(1.4), 0.3, 3.4, 1.8, { z: WALL - 0.06, frame: 0.08, colour: KOZ, glass: '1d2328', cols: 2, rows: 3 });
    k.pane(c.s(4.7), 0.3, 3.4, 2.4, { z: WALL - 0.06, frame: 0.08, colour: KOZ, glass: '1d2328', cols: 3, rows: 3 });
    // twee luifels (beige doek), boven de puiopeningen
    k.mat('schrijnwerk');
    for (const [a, b] of [[0.3, 2.5], [3.3, 6.1]]) k.add([[c.s(a), 3.5, WALL + 0.9], [c.s(b), 3.5, WALL + 0.9], [c.s(b), 3.95, WALL + 0.05], [c.s(a), 3.95, WALL + 0.05]], [[0, 1, 2, 3]], LUIFEL);
  },
  extra: (c) => {
    // crème banden en consoles tussen de lagen, kroonlijst, ontlastingsboogjes boven de pui
    k.mat('natuursteen');
    for (const y of [4.4, 8.9, 12.7]) k.block(c.L - 0.03, y, 0, c.R + 0.03, y + 0.4, WALL + 0.16, CR);
    for (const y of [6.0, 8.3]) k.block(c.s(3.6), y, WALL, c.s(5.4), y + 0.18, WALL + 0.1, CR);
    k.block(c.L - 0.08, EAVE - 0.1, 0, c.R + 0.08, EAVE + 0.35, WALL + 0.3, CR);
    k.block(c.s(0.35), 4.4, WALL, c.s(2.45), 4.9, WALL + 0.14, 'b9a58f');
    k.block(c.s(3.35), 4.4, WALL, c.s(5.95), 4.9, WALL + 0.14, 'b9a58f');
    // topgevel: crème banden (trap), nok achter de gevel
    k.block(c.L - 0.05, EAVE, 0, c.s(2.8), EAVE + 0.3, WALL + 0.14, CR);
    roofBack(k, c.s(2.7), c.R - 0.05, EAVE + 0.35, 16.2, 9, '4c4f55', { uit: 0.3 });
  },
});

const delen = [{ knoop: 'c23-voor', bag: '0014100010917972', gevel: g23 }];
save('carolieweg-2', k, delen, { bron: 'docs/panden/carolieweg-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
