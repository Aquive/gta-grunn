// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Carolieweg, plak 3: alleen Carolieweg 18 (BAG 0014100010934689, gemeentelijk monument, Westpoint Outdoor). 22, 21, 19, 20 en 17 niet gebakken: geen bruikbare foto (Carolieweg is autovrij, geen Mapillary; Commons heeft alleen nr. 18).
// Bakken: node scripts/bake/carolieweg-3.mjs. Bronnen, gemeten kleuren: docs/panden/carolieweg-3.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, rect, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;

// ── Carolieweg 18 (BAG 0014100010934689, 6,6 m, BAG h 11,75; 1915 volgens BAG, op de foto 19e-eeuws): drie lagen in rode baksteen (kleur gemeten, zonfoto) met witte omlijstingen en getoogde rollagen boven de ramen, bovenin een wit fries met consoles en een grijze kroonlijst; beneden een witte pui met pilasters, houten winkelpui, groene deur rechts en een stalen luifel met wit doek (Westpoint Outdoor).
//    Kleur gemeten: Commons 'Carolieweg 18.jpg' (2014-03-02, CC BY-SA 3.0 nl, zon, ICC c2→sRGB): baksteen vak 785,1050,80,400 `--zon` → #7c6762 (wb-vak op de witte omlijsting 14 % overbelicht: niet gebruikt); witte pui-pilaster vak 225,2000,90,700 `--zon` → #a39e99; groene deur vak 1420,2650,80,400 `--zon` → #191e1d. Witte omlijsting en fries overbelicht: #e4e0d8 GESCHAT.
//    Schuin gezien van links en onderaf (cornice zakt naar rechts): assen uit de projectieve verdeling op de BAG-breedte (assen op 1,35 / 3,3 / 5,25 m), hoogtes geschat. ──
const g18 = gevel('0014100010934689', [198.1, 340.4], [192.4, 343.7]);
const BR = '7c6762', WIT = 'e4e0d8', PIL = 'a39e99', GROEN = '2f4a3c', DEUR = '191e1d', KROON = '6c6e72', HOUT = '3b2a22';
const AX = [1.35, 3.3, 5.25];
huis(k, {
  knoop: 'c18-voor', W: g18.breedte, mat: 'baksteen', col: BR, eave: 10.45, winCol: WIT, glass: '1d2328', puiH: 4.3,
  rows: [
    { y0: 4.9, y1: 7.5, cols: AX, w: 1.05, rows: 5, sill: false, paneO: { colour: GROEN, cols: 2 } },
    { y0: 8.75, y1: 10.0, cols: AX, w: 1.0, rows: 3, sill: false, paneO: { colour: GROEN, cols: 2 } },
  ],
  roof: { y0: 11.2, y1: 12.0, diep: 8, col: '5a5c60', uit: 0.3 },
  pui: (c) => {
    // witte onderpui: pilasters links en rechts, winkelopening, deur rechts
    k.mat('pleister').slab(rect(c.L + L0, 0, c.R - L0, 4.3), 0, WALL, PIL, { holes: [rect(c.s(0.6), 0.2, c.s(4.85), 3.55), rect(c.s(5.2), 0.1, c.s(6.0), 3.0)] });
    // houten winkelpui met donker glas (dieper dan de muur)
    k.mat('schrijnwerk');
    k.pane(c.s(2.72), 0.2, 3.55, 4.25, { z: WALL - 0.08, frame: 0.1, depth: 0.1, colour: HOUT, glass: '2a2622', cols: 3, rows: 2 });
    // groene deur rechts
    k.block(c.s(5.2), 0.1, WALL - 0.08, c.s(6.0), 3.0, WALL - 0.02, DEUR);
    k.block(c.s(5.2), 3.0, WALL - 0.08, c.s(6.0), 3.1, WALL + 0.02, PIL);
    // fascia boven de pui (donker, met opschrift van de winkel)
    k.block(c.s(0.55), 3.55, 0, c.s(4.9), 4.0, WALL + 0.05, '27332d');
  },
  extra: (c) => {
    // witte omlijsting (stucwerk, 0,12 m) rond elk raam + getoogde rollaag in de baksteen erboven
    k.mat('pleister');
    for (const [y0, y1, w] of [[4.9, 7.5, 1.05], [8.75, 10.0, 1.0]]) for (const x of AX) {
      const a = c.s(x) - w / 2 - 0.12, b = c.s(x) + w / 2 + 0.12;
      k.block(a, y0 - 0.1, WALL, a + 0.12, y1 + 0.1, WALL + 0.04, WIT); k.block(b - 0.12, y0 - 0.1, WALL, b, y1 + 0.1, WALL + 0.04, WIT);
      k.block(a, y1, WALL, b, y1 + 0.12, WALL + 0.04, WIT); k.block(a, y0 - 0.12, WALL, b, y0, WALL + 0.07, WIT);
    }
    k.mat('baksteen');
    for (const [y1, w] of [[7.5, 1.05], [10.0, 1.0]]) for (const x of AX) k.block(c.s(x) - w / 2 - 0.2, y1 + 0.12, WALL, c.s(x) + w / 2 + 0.2, y1 + 0.42, WALL + 0.025, '70524a');
    // bandje (witte lijst) onder de bovenste vensters, wit fries met consoles, grijze kroonlijst
    k.mat('pleister');
    k.block(c.L, 10.45, 0, c.R, 11.25, WALL + 0.05, WIT);
    for (const x of [c.L + 0.1, c.R - 0.1]) k.block(x - 0.12, 10.1, WALL, x + 0.12, 10.8, WALL + 0.16, WIT);
    k.mat('natuursteen').block(c.L - 0.08, 11.15, 0, c.R + 0.08, 11.55, WALL + 0.55, KROON);
    // luifel: stalen frame met wit doek, schuin van de muur af, ruitbord WEST POINT links
    k.mat('ijzer');
    for (const x of [c.L + 0.05, c.s(2.2), c.s(4.4), c.R - 0.05]) k.block(x - 0.025, 3.45, WALL, x + 0.025, 3.55, WALL + 1.7, '1c1c1e');
    k.block(c.L, 4.4, WALL, c.R, 4.46, WALL + 0.04, '1c1c1e');
    k.mat('schrijnwerk').add([[c.L - 0.05, 4.4, WALL + 0.02], [c.R + 0.05, 4.4, WALL + 0.02], [c.R + 0.05, 3.45, WALL + 1.7], [c.L - 0.05, 3.45, WALL + 1.7]], [[0, 1, 2, 3]], 'ece9e2');
    merkBord(k, 'Westpoint Outdoor', { x: c.s(1.0), y: 3.45, z: WALL + 1.68, w: 1.0, h: 0.5, tekst: 'WEST POINT', bord: true, bg: 'f2f0ea', fg: '1c1c1e', font: 'archivoBlack', frac: 0.5, bordDiepte: 0.04, pad: 0.1 });
  },
});

const delen = [{ knoop: 'c18-voor', bag: '0014100010934689', gevel: g18 }];
save('carolieweg-3', k, delen, { bron: 'docs/panden/carolieweg-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
