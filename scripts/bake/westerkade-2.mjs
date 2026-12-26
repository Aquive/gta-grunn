// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westerkade, plak 2 (docs/panden/westerkade-2.md): Westerkade 2 (Specht), 3 (Clear) en 4/4a. Oostwand langs de Westerhaven; gevels kijken naar het westen; links = noord.
// Niet gebakken (geen enkel beeld): 5a-c, 6/7 en 11 (zie doc). Bakken: node scripts/bake/westerkade-2.mjs.
// Assen per knoop: x rechts gezien vanaf het water/het plein (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, letters } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const GLAS = '1d2328', WIT = 'e6e1d2', SLEI = '3a3c42', BLAUW = '1d2b5c';

/** Smal wit bandje over de volle breedte (stuc op baksteen). */
const band = (c, y, h, uit = 0.06, col = WIT) => k.mat('pleister').block(c.L - 0.02, y, 0, c.R + 0.02, y + h, WALL + uit, col);
/** Dakkapel (front in stuc, raam, driehoeksfronton); x vanaf links. */
const kapel = (c, x, y0, y1, w, col = WIT) => {
  k.mat('pleister').block(c.s(x) - w / 2, y0, -1.4, c.s(x) + w / 2, y1, -0.3, col);
  k.pane(c.s(x), y0 + 0.25, y1 - 0.25, w - 0.5, { z: -0.29, colour: col, glass: GLAS, cols: 2, rows: 2, frame: 0.06, depth: 0.06 });
  k.mat('pleister').slab([[c.s(x) - w / 2 - 0.1, y1], [c.s(x) + w / 2 + 0.1, y1], [c.s(x), y1 + 0.55]], -0.45, -0.3, col);
};

// ── 2 (BAG 0014100010927967; BAG h 12,4; 1900; 5,5 m; 'Specht'): twee lagen donkere baksteen met witte banden en drie grote ramen per laag (donkerblauwe zonneschermen boven de ramen), crème winkelpui met raam 'Specht' en deur links, leien mansardedak met dakkapel.
//    Kleur GESCHAT (#696461): Mapillary 1731127414043224 (2024-02-06, bewolkt, dashcam, schuin vanaf het noordwesten), fotokleur --bewolkt, vakken 1642,703,60,17 (#696461) en 1850,703,60,16 (#68625d), kleine vakken met veel wit voeg. Pui (#c9c2b0): geschat.
//    GEZIEN schuin (±40°) en deels achter palen/bomen: assen afgelezen op ±92 px/m, verdiepingshoogte 3,0 m geschat. ──
const g2 = gevel('0014100010927967', [-574.9, 364.7], [-574.7, 370.2]);
huis(k, {
  knoop: 'wk2-voor', W: g2.breedte, mat: 'baksteen', col: '696461', eave: 10.0, winCol: WIT, glass: GLAS, puiH: 3.6,
  rows: [
    { y0: 4.5, y1: 6.7, cols: [1.0, 2.75, 4.55], w: 1.35, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.6, y1: 9.4, cols: [1.0, 2.75, 4.55], w: 1.35, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.9, col: WIT, big: 1.1 },
  roof: { y0: 10.3, y1: 12.4, diep: 8, col: SLEI, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister').block(c.L + 0.01, 0, 0, c.R - 0.01, 3.6, WALL + 0.03, 'c9c2b0');
    k.pane(c.s(3.3), 0.7, 3.0, 2.2, { z: WALL + 0.0, colour: '3a3a3a', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.08 });
    k.mat('schrijnwerk').block(c.s(0.95) - 0.5, 0, WALL + 0.03, c.s(0.95) + 0.5, 2.5, WALL + 0.08, '5a2a22'); // deur
    letters(k, 'Specht', c.s(3.3), 2.55, WALL + 0.09, 1.3, 0.32, { font: 'archivo', colour: 'efece4', depth: 0.012 });
  },
  extra: (c) => {
    band(c, 3.6, 0.35); band(c, 6.8, 0.2); band(c, 7.0, 0.05);
    k.mat('schrijnwerk');
    for (const y of [6.7, 9.4]) for (const x of [1.0, 2.75, 4.55]) k.block(c.s(x) - 0.75, y, WALL, c.s(x) + 0.75, y + 0.55, WALL + 0.4, BLAUW); // zonneschermen
    kapel(c, c.W / 2, 10.2, 11.7, 1.7);
  },
});

// ── 3 (BAG 0014100010942061; BAG h 12,26; 1890; 6,3 m; 'Clear'): zelfde opzet als nr. 2: donkere baksteen met witte banden, drie grote ramen per laag met blauwe zonneschermen, crème pui met raam en deur rechts, leien dak met dakkapel.
//    Kleur GESCHAT (#696461): als nr. 2 (zelfde foto, aangrenzend, zelfde baksteen); indeling GESCHAT uit de rechter helft van dezelfde foto (assen 890/1060 px) en Commons 'Groningen - Westerkade 4-4a' (linker buur: brede ramen, witte banden). ──
const g3 = gevel('0014100010942061', [-574.7, 370.2], [-574.6, 376.5]);
huis(k, {
  knoop: 'wk3-voor', W: g3.breedte, mat: 'baksteen', col: '696461', eave: 9.9, winCol: WIT, glass: GLAS, puiH: 3.6,
  rows: [
    { y0: 4.5, y1: 6.7, cols: [1.1, 3.15, 5.2], w: 1.45, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.6, y1: 9.3, cols: [1.1, 3.15, 5.2], w: 1.45, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.8, col: WIT, big: 1.1 },
  roof: { y0: 10.2, y1: 12.26, diep: 8, col: SLEI, uit: 0.3 },
  pui: (c) => {
    k.mat('pleister').block(c.L + 0.01, 0, 0, c.R - 0.01, 3.6, WALL + 0.03, 'c9c2b0');
    k.pane(c.s(2.2), 0.7, 3.0, 2.6, { z: WALL + 0.0, colour: '3a3a3a', glass: GLAS, cols: 2, rows: 1, frame: 0.07, depth: 0.08 });
    k.mat('schrijnwerk').block(c.s(5.2) - 0.5, 0, WALL + 0.03, c.s(5.2) + 0.5, 2.6, WALL + 0.08, '5a2a22'); // deur
    letters(k, 'CLEAR', c.s(2.2), 2.55, WALL + 0.09, 1.4, 0.32, { font: 'archivoBlack', colour: 'efece4', depth: 0.012 });
  },
  extra: (c) => {
    band(c, 3.6, 0.35); band(c, 6.8, 0.2); band(c, 7.0, 0.05);
    k.mat('schrijnwerk');
    for (const y of [6.7, 9.3]) for (const x of [1.1, 3.15, 5.2]) k.block(c.s(x) - 0.8, y, WALL, c.s(x) + 0.8, y + 0.55, WALL + 0.4, BLAUW);
    kapel(c, c.W / 2, 10.1, 11.6, 1.7);
  },
});

// ── 4 (BAG 0014100010934959; BAG h 9,8; 1880, gemeentelijk monument 'Westerkade 4, woonhuis', eclecticisme; 7,1 m): twee lagen donkerbruine baksteen met rijk witgestucte omlijstingen (rustica-lisenen links en rechts, krullen boven de ramen, kroonlijst met fries),
//    begane grond met boogdeur (bruin, links) en twee ramen met glas-in-lood bovenlicht, op de verdieping drie hoge ramen, boven een witte dakkapel met driehoeksfronton in een leien dak.
//    Kleur gemeten (#777370, geschat wegens 8 % overbelicht): Commons 'Groningen - Westerkade 4-4a.jpg' (2017-08-22 16:31, CC BY-SA 4.0, zon op de gevel), fotokleur --zon (ProPhoto → sRGB), vak 1225,1590,80,340 (baksteen tussen de ramen);
//    tweede vak 1228,830,78,330 → #9f928b (20 % overbelicht, niet gebruikt). Wit (#e6e1d2) en deur (#5a3626): geschat. GEZIEN frontaal. Pui rechts van de deur: ramen 1,2 m. ──
const g4 = gevel('0014100010934959', [-574.7, 377.2], [-576.6, 384.0]);
huis(k, {
  knoop: 'wk4-voor', W: g4.breedte, mat: 'baksteen', col: '777370', eave: 8.6, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 4.7, y1: 7.4, cols: [1.84, 3.93, 5.74], w: 1.15, rows: 6, paneO: { colour: WIT, cols: 2 } },
    { y0: 0.5, y1: 3.0, cols: [3.93, 5.74], w: 1.15, rows: 4, paneO: { colour: WIT, cols: 2, top: { cols: 4, rows: 1 } } },
  ],
  cornice: { y: 8.5, col: WIT, big: 2.0 },
  roof: { y0: 9.0, y1: 9.8, diep: 8, col: SLEI, uit: 0.4 },
  extra: (c) => {
    k.mat('pleister');
    for (const x0 of [0.0, c.W - 0.75]) k.block(c.s(x0), 0, 0, c.s(x0 + 0.75), 8.5, WALL + 0.1, WIT); // rustica-lisenen
    band(c, 3.95, 0.6, 0.08); // lijst tussen de lagen
    k.block(c.L - 0.02, 0.0, 0, c.R + 0.02, 0.55, WALL + 0.08, 'b7b2a4'); // plint
    // ornamentale frontons boven de ramen
    for (const x of [1.84, 3.93, 5.74]) k.block(c.s(x) - 0.75, 7.45, WALL, c.s(x) + 0.75, 7.75, WALL + 0.1, WIT);
    for (const x of [3.93, 5.74]) k.block(c.s(x) - 0.75, 3.05, WALL, c.s(x) + 0.75, 3.35, WALL + 0.1, WIT);
    // boogdeur links (as 1,74)
    k.block(c.s(1.74) - 0.78, 0, WALL, c.s(1.74) + 0.78, 3.4, WALL + 0.08, WIT);
    k.mat('schrijnwerk').block(c.s(1.74) - 0.55, 0, WALL + 0.08, c.s(1.74) + 0.55, 2.9, WALL + 0.12, '5a3626');
    k.block(c.s(1.74) - 0.02, 0, WALL + 0.12, c.s(1.74) + 0.02, 2.9, WALL + 0.14, '2a1a12');
    k.pane(c.s(1.74), 2.95, 3.3, 1.1, { z: WALL + 0.09, colour: WIT, glass: GLAS, cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
    kapel(c, c.W / 2 - 0.2, 8.9, 10.4, 1.9);
  },
});

const delen = [
  { knoop: 'wk2-voor', bag: '0014100010927967', gevel: g2 },
  { knoop: 'wk3-voor', bag: '0014100010942061', gevel: g3 },
  { knoop: 'wk4-voor', bag: '0014100010934959', gevel: g4 },
];
save('westerkade-2', k, delen, { bron: 'docs/panden/westerkade-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
