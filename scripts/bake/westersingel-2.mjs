// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Westersingel, plak 2: alleen nr. 11 (BAG 0014100010931996). Nr. 5, 7, 8, 9, 10 niet gebakken: geen foto van de eigen gevel (zie docs/panden/westersingel-2.md).
// Bakken: node scripts/bake/westersingel-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/westersingel-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

// ── Westersingel 11 (BAG 0014100010931996, 5,96 m, BAG h 11,3; 1884 ("Anno 1884" in de fries)): donkerbruine baksteen, crème lijsten, drie assen; benedenverdieping links en rechts een hoog raam met crème kuif,
//    midden een hoog raam tussen twee crème zuilen met kapiteel en een boogvormige kap; bovenverdieping drie ramen met crème sluitstenen; crème fries met tandlijst, kroonlijst met boogfronton, zwart-blauw leien tentdak.
//    Begane grond: winkelpui met grijze plint, crème penanten, twee etalages en deur met luifel (2011: crème banden 'Therapie & Training' + luifel 'Fysiotherapie'; 2020: rode fascia 'fysio4' (huisstijl rood/wit)).
//    Kleur gemeten (Commons '20110327 Westersingel 11 Groningen NL.jpg', 2011-03-27, CC BY-SA 3.0, zon, 1600×3200; frontaal; 206,7 px/m: gevel 1240 px = 6,0 m), alles `--zon`, geen wb (geen neutraal vak, crème pui is niet wit):
//    baksteen vak 175,1520,50,500 → #675d5c en vak 540,1150,100,220 → #64595a (gemiddeld #665c5b); fries crème vak 200,845,350,50 → #d0d5ce; penant crème vak 175,2450,70,400 → #e7e3c5; plint vak 420,2850,180,70 → #818586;
//    deur vak 690,2690,150,150 → #252826; dak vak 560,450,300,130 → #424652; Kleine vakken zijn deels beschaduwd door boomtakken (bomen vooraan): meting kan iets te donker zijn.
//    Gezien: frontaal (assen, raamhoogtes, sluitstenen, fries, fronton, pui). Geschat: raamroeden, rode kleur 2020 (Mapillary 600938487551426 laat rood zien, niet gemeten: overbelicht), dakkapel/schoorstenen weggelaten. ──
const g = gevel('0014100010931996', [-611.6, 279.9], [-609.3, 285.4]);
const BR = '665c5b', CR = 'd0d5ce', PEN = 'e7e3c5', PLINT = '818586', DAK = '424652', DEUR = '252826', GL = '1d2328';
const ROOD = 'c8202a', WIT = 'f4f4f0'; // rood = geschat (fysio4-huisstijl op foto 2020)
const WITKOZ = 'ece8dc'; // kozijnen: geschat (wit, in de zon overbelicht)

const ctx = huis(k, {
  knoop: 'ws11-voor', W: g.breedte, mat: 'baksteen', col: BR, eave: 9.7, winCol: WITKOZ, glass: GL, puiH: 3.19,
  rows: [
    { y0: 3.7, y1: 5.7, cols: [1.1, 4.95], w: 1.1, rows: 4, paneO: { colour: WITKOZ } },
    { y0: 3.7, y1: 6.05, cols: [3.03], w: 1.0, rows: 5, paneO: { colour: WITKOZ } },
    { y0: 6.95, y1: 8.5, cols: [1.1, 4.95], w: 1.1, rows: 3, paneO: { colour: WITKOZ } },
    { y0: 7.3, y1: 8.8, cols: [3.03], w: 1.0, rows: 3, paneO: { colour: WITKOZ } },
  ],
  roof: { y0: 10.9, y1: 12.55, diep: 3.4, col: DAK, uit: 0.35 },
  extra: (c) => {
    const { L, R, s } = c;
    // fries met jaartal, tandlijst en kroonlijst
    k.mat('pleister').block(L - 0.02, 9.7, 0, R + 0.02, 10.2, WALL + 0.05, CR);
    cornice(k, L, R, 10.2, CR, 1.2);
    // boogfronton boven de middenas
    const f = [];
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 - i / 14); f.push([s(3.0) + 1.42 * Math.cos(a), 10.75 + 0.55 * Math.sin(a)]); }
    k.mat('pleister').slab(f, WALL - 0.02, WALL + 0.16, CR);
    // sluitstenen boven de bovenramen, kuiven boven de benedenramen
    k.mat('natuursteen');
    for (const x of [1.1, 3.03, 4.95]) k.block(s(x) - 0.62, 9.0, 0, s(x) + 0.62, 9.45, WALL + 0.05, PEN);
    for (const x of [1.1, 4.95]) k.block(s(x) - 0.7, 6.2, 0, s(x) + 0.7, 6.55, WALL + 0.07, PEN);
    // middenas: twee crème zuilen met kapiteel, fronton en boogvormige kap
    k.mat('natuursteen');
    for (const x of [2.3, 3.76]) { k.block(s(x) - 0.12, 3.7, WALL - 0.02, s(x) + 0.12, 6.0, WALL + 0.2, PEN); k.mat('baksteen').block(s(x) - 0.15, 6.0, WALL - 0.02, s(x) + 0.15, 6.2, WALL + 0.22, '5a3c36'); k.block(s(x) - 0.15, 3.65, WALL - 0.02, s(x) + 0.15, 3.85, WALL + 0.22, '5a3c36'); k.mat('natuursteen'); }
    k.block(s(3.03) - 0.95, 6.2, 0, s(3.03) + 0.95, 6.65, WALL + 0.24, PEN); // fronton boven de zuilen
    const kap = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12); kap.push([s(3.03) + 1.05 * Math.cos(a), 6.65 + 0.5 * Math.sin(a)]); }
    k.slab(kap, WALL + 0.0, WALL + 0.26, PEN);
    // begane grond: plint, penanten, banden, etalages, deur
    k.mat('natuursteen').block(L + 0.01, 0, 0, R - 0.01, 0.58, WALL + 0.06, PLINT);
    k.mat('pleister');
    k.block(L + 0.01, 0.58, 0, L + 0.5, 3.19, WALL + 0.05, PEN); k.block(R - 0.5, 0.58, 0, R - 0.01, 3.19, WALL + 0.05, PEN);
    k.block(L + 0.5, 0.58, 0, s(2.35), 2.66, WALL - 0.01, '3b3f40'); k.block(s(3.4), 0.58, 0, R - 0.5, 2.66, WALL - 0.01, '3b3f40'); // etalage-achterwand (donker)
    k.block(s(2.35), 0.58, 0, s(3.4), 2.7, WALL - 0.01, DEUR);
    k.block(L + 0.5, 2.66, 0, R - 0.5, 3.19, WALL - 0.01, BR); // borstwering boven de etalages in baksteenkleur
    k.pane(s(1.42), 0.62, 2.62, 1.7, { z: WALL - 0.04, colour: WITKOZ, glass: GL, cols: 2, rows: 1, frame: 0.06, depth: 0.07 });
    k.pane(s(4.65), 0.62, 2.62, 1.65, { z: WALL - 0.04, colour: WITKOZ, glass: GL, cols: 2, rows: 1, frame: 0.06, depth: 0.07 });
    // deur met bovenlicht en zijlichten
    k.mat('schrijnwerk').block(s(2.45), 0.58, WALL - 0.02, s(3.3), 2.1, WALL + 0.06, DEUR);
    k.pane(s(2.875), 2.15, 2.65, 0.85, { z: WALL - 0.03, colour: WITKOZ, glass: GL, cols: 2, rows: 1, frame: 0.04, depth: 0.05 });
    // fascia's en luifel in huisstijl fysio4 (2020: rood met witte letters)
    merkBord(k, 'fysio4', { x: s(1.02), y: 2.72, z: WALL + 0.0, w: 2.04, h: 0.47, tekst: 'Fysiotherapie', bord: true, bg: ROOD, fg: WIT, font: 'archivo', frac: 0.45, bordDiepte: 0.05, pad: 0.15 });
    merkBord(k, 'fysio4', { x: s(4.96), y: 2.72, z: WALL + 0.0, w: 2.0, h: 0.47, tekst: 'Therapie & Training', bord: true, bg: ROOD, fg: WIT, font: 'archivo', frac: 0.42, bordDiepte: 0.05, pad: 0.15 });
    merkBord(k, 'fysio4', { x: s(3.0), y: 2.72, z: WALL + 0.0, w: 1.92, h: 0.72, tekst: 'fysio4', bord: true, bg: ROOD, fg: WIT, font: 'archivo', frac: 0.5, bordDiepte: 0.3, pad: 0.12 });
  },
});

const delen = [{ knoop: 'ws11-voor', bag: '0014100010931996', gevel: g }];
save('westersingel-2', k, delen, { bron: 'docs/panden/westersingel-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
