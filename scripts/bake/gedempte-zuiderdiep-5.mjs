// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 5 (zuidwand, gevels kijken naar het noordnoordwesten; links gezien vanaf de straat = oost): 46, 40, 38, 36, 34, 32.
// Bakken: node scripts/bake/gedempte-zuiderdiep-5.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/gedempte-zuiderdiep-5.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links = oostrand), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord, merkUithang } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();
const L0 = 0.01;
const ZWART = '1d2328', DAK = '4a4b50';
/** Donkere achterwand in een puigat (anders zie je de BAG-schil). */
const achter = (c, h, col = '1c1a18') => k.mat('schrijnwerk').block(c.L + L0, 0, 0, c.R - L0, h, WALL - 0.1, col);

// ── Gedempte Zuiderdiep 46 (BAG 0014100010931340, 6,9 m, BAG h 13,3; 1900; hoek Kleine Raamstraat 3a): rode baksteen, vier lagen met witte kozijnen, onderaan een zwarte luifelpui (restaurant Yanagi, Zizi Coffee).
//    Kleur GESCHAT = nr. 36 (#8f7b74, zelfde bouwtijd en baksteen): gemeten op Mapillary 805763297032303 (2020-06-24 10:45, westzijgevel in diepe schaduw, vier vakken, o.a. 1993,140,35,90 → #4d4745 en 1853,260,30,120 → #4c4143) geeft bijna zwart-grijs door onderbelichting (L ≤ 0,27, chroma verloren): niet bruikbaar. Geen wb.
//    De voorgevel aan de Gedempte Zuiderdiep is NIET gezien: asverdeling en hoogtes zijn afgeleid van de westzijgevel en geschat. Opschrift YANAGI (foto 2020 + OSM). ──
const g46 = gevel('0014100010931340', [81.6, 522.2], [75.1, 524.5]);
const B46 = '8f7b74', WITK = 'ece8dc';
huis(k, {
  knoop: 'zd46-voor', W: g46.breedte, mat: 'baksteen', col: B46, eave: 12.9, winCol: WITK, glass: ZWART,
  puiH: 4.0,
  rows: [4.7, 7.7, 10.5].map((y0, i) => ({ y0, y1: y0 + (i === 2 ? 1.9 : 2.5), cols: [1.3, 3.45, 5.6], w: 1.2, rows: 4, paneO: { colour: WITK, cols: 2 } })),
  roof: { y0: 13.0, y1: 14.0, diep: 8, col: DAK, uit: 0.25 },
  pui: (c) => {
    achter(c, 4.0);
    k.pane(c.s(2.2), 0.3, 3.4, 3.4, { z: 0.05, colour: '1c1a18', glass: '15181a', cols: 3, rows: 2, frame: 0.07, depth: 0.08 });
    k.pane(c.s(5.4), 0.3, 3.4, 2.2, { z: 0.05, colour: '1c1a18', glass: '15181a', cols: 2, rows: 2, frame: 0.07, depth: 0.08 });
    // zwarte luifel
    k.mat('schrijnwerk').add([[c.L, 3.9, 0.05], [c.L, 3.2, 1.4], [c.R, 3.2, 1.4], [c.R, 3.9, 0.05]], [[0, 1, 2, 3]], '1a1a1c');
  },
  extra: (c) => {
    k.mat('natuursteen');
    for (const y of [4.45, 7.45, 10.25]) for (const x of [1.3, 3.45, 5.6]) k.block(c.s(x) - 0.72, y, 0, c.s(x) + 0.72, y + 0.1, WALL + 0.07, 'cfcabc'); // dorpels
    k.block(c.L - 0.04, 12.9, 0, c.R + 0.04, 13.2, WALL + 0.2, 'cfcabc'); // kroonlijst
    merkBord(k, 'Yanagi', { x: c.s(3.45), y: 4.05, z: WALL + 0.02, w: 2.6, h: 0.5, tekst: 'YANAGI', bord: true, bg: '2a1f1a', fg: 'f2efe6', font: 'archivo', frac: 0.6, bordDiepte: 0.04, pad: 0.3 });
  },
});

// ── Gedempte Zuiderdiep 40 (BAG 0014100010941707, 8,3 m, BAG h 12,8; 1850, verhoogd 1928; RCE 485587, herenhuis 'de Stadshuisarts'): donkerbruine baksteen op een grijze stenen souterrainband met donkere tegelpanelen, links een crème portaal met trap en smeedijzeren leuning, rechts een grote serre met gebrandschilderd raam, boven twee lagen hoge ramen met crème omlijsting en siertegels.
//    Kleur gemeten: Mapillary 913823685844634 (2020-06-27 17:20, bewolkt), vak 1846,380,22,140 → #5a504d (bewolkt = geschat); crème omlijsting geschat (geen wb: crème is niet neutraal).
//    Schuin gezien (±53°); portaal en serre goed, ramen boven en het dak geschat. ──
const g40 = gevel('0014100010941707', [108.3, 507.6], [100.8, 511.1]);
const B40 = '5a504d', CREME = 'e2d6a8', GRIJS = '767a7c';
huis(k, {
  knoop: 'zd40-voor', W: g40.breedte, mat: 'baksteen', col: B40, eave: 12.1, winCol: CREME, glass: ZWART,
  rows: [
    { y0: 4.6, y1: 7.4, cols: [1.5], w: 1.2, rows: 4, paneO: { colour: CREME, cols: 2 } },
    { y0: 4.6, y1: 7.4, cols: [5.4], w: 2.6, rows: 4, paneO: { colour: CREME, cols: 3, top: { cols: 6, rows: 1 } } },
    { y0: 8.4, y1: 11.0, cols: [1.5], w: 1.2, rows: 4, paneO: { colour: CREME, cols: 2 } },
    { y0: 8.4, y1: 11.0, cols: [5.4], w: 2.0, rows: 4, paneO: { colour: CREME, cols: 2 } },
    { y0: 1.45, y1: 4.0, cols: [1.5], w: 1.9, sill: false, rows: 1, paneO: { colour: '3a3126', glass: '2d261f', cols: 1, panel: 2.0, panelColour: '3a3126' } }, // portaaldeur
    { y0: 1.7, y1: 4.0, cols: [5.4], w: 3.4, sill: false, rows: 4, paneO: { colour: CREME, cols: 4, top: { cols: 8, rows: 1 } } },
  ],
  roof: { y0: 12.2, y1: 13.2, diep: 9, col: DAK, uit: 0.3 },
  extra: (c) => {
    // souterrainband (grijs) met donkere tegelpanelen
    k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 1.45, WALL + 0.18, GRIJS);
    for (const x of [4.2, 5.4, 6.6, 7.6]) k.mat('steenplaat').block(c.s(x) - 0.4, 0.3, WALL + 0.18, c.s(x) + 0.4, 1.0, WALL + 0.22, '262b2e');
    // portaal links: crème omlijsting met boog, donkere nis en trap
    k.mat('pleister').block(c.s(1.5) - 1.3, 1.45, 0, c.s(1.5) - 1.0, 4.4, WALL + 0.25, CREME);
    k.block(c.s(1.5) + 1.0, 1.45, 0, c.s(1.5) + 1.3, 4.4, WALL + 0.25, CREME);
    k.block(c.s(1.5) - 1.3, 4.0, 0, c.s(1.5) + 1.3, 4.55, WALL + 0.25, CREME);
    k.mat('natuursteen');
    for (let i = 0; i < 4; i++) k.block(c.s(1.5) - 1.0, 1.45 - 0.36 * (i + 1), 0, c.s(1.5) + 1.0, 1.45 - 0.36 * i, WALL + 0.35 + 0.3 * (i + 1), GRIJS);
    k.mat('ijzer').block(c.s(1.5) - 1.15, 0, WALL + 0.4, c.s(1.5) - 1.1, 1.0, WALL + 1.3, '151617'); // leuning
    k.block(c.s(1.5) + 1.1, 0, WALL + 0.4, c.s(1.5) + 1.15, 1.0, WALL + 1.3, '151617');
    // crème fries met sierpanelen tussen de lagen
    k.mat('natuursteen').block(c.L - 0.03, 7.6, 0, c.R + 0.03, 8.2, WALL + 0.12, CREME);
    for (const x of [1.5, 5.4]) k.mat('steenplaat').block(c.s(x) - 0.55, 7.7, WALL + 0.12, c.s(x) + 0.55, 8.1, WALL + 0.15, '2a3234');
    k.mat('natuursteen').block(c.L - 0.05, 12.0, 0, c.R + 0.05, 12.35, WALL + 0.25, 'cfc6a6'); // kroonlijst
  },
});

// ── Gedempte Zuiderdiep 38 (BAG 0014100010927662, 8,0 m, BAG h 10,1; 1880, gemeentelijk monument): donkerbruine baksteen, vier assen in drie lagen met hoge witte kozijnen, witte schelpkappen boven de ramen van de verdiepingen, begane grond met witte boogomlijsting rond de donkergroene deur (links) en lage smeedijzeren hekken.
//    Kleur gemeten: Mapillary 835877100643140 (2020-06-24 10:45, zon, gevel in de schaduw), vak 1738,420,50,300 --schaduw → #8b7e7b (controle Mapillary 913823685844634, vak 1498,300,26,160, bewolkt: #616064, met wit in het vak); witte kozijnen geschat.
//    Schuin gezien (±53°) en dichtbij: assen/ramen gezien, de westelijke twee assen op de begane grond geschat. ──
const g38 = gevel('0014100010927662', [115.7, 504.2], [108.5, 507.6]);
const B38 = '8b7e7b', WIT = 'ece9e0';
huis(k, {
  knoop: 'zd38-voor', W: g38.breedte, mat: 'baksteen', col: B38, eave: 10.0, winCol: WIT, glass: ZWART,
  rows: [
    { y0: 0.9, y1: 3.5, cols: [3.0, 5.0, 7.0], w: 1.1, arch: 0.35, rows: 4, paneO: { colour: WIT, arched: 0.35, cols: 2 } },
    { y0: 0.5, y1: 3.4, cols: [1.0], w: 1.2, arch: 0.45, rows: 3, sill: false, paneO: { colour: '1f3a2e', arched: 0.45, panel: 2.3, panelColour: '1f3a2e' } },
    { y0: 4.1, y1: 6.9, cols: [1.0, 3.0, 5.0, 7.0], w: 1.1, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.5, y1: 9.5, cols: [1.0, 3.0, 5.0, 7.0], w: 1.1, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 10.1, y1: 11.4, diep: 8, col: DAK, uit: 0.25 },
  extra: (c) => {
    k.mat('pleister');
    // schelpkappen boven de ramen van de twee verdiepingen en witte boogomlijsting van de deur
    for (const y of [6.95, 9.55]) for (const x of [1.0, 3.0, 5.0, 7.0]) { k.block(c.s(x) - 0.7, y, 0, c.s(x) + 0.7, y + 0.35, WALL + 0.2, WIT); k.block(c.s(x) - 0.3, y + 0.35, 0, c.s(x) + 0.3, y + 0.5, WALL + 0.18, WIT); }
    k.block(c.s(1.0) - 0.85, 0.3, 0, c.s(1.0) - 0.6, 3.9, WALL + 0.07, WIT); k.block(c.s(1.0) + 0.6, 0.3, 0, c.s(1.0) + 0.85, 3.9, WALL + 0.07, WIT);
    k.block(c.s(1.0) - 0.85, 3.6, 0, c.s(1.0) + 0.85, 3.95, WALL + 0.22, WIT);
    k.mat('natuursteen').block(c.L - 0.04, 9.95, 0, c.R + 0.04, 10.3, WALL + 0.25, 'd4d0c4'); // kroonlijst
    k.mat('ijzer').block(c.L + 0.1, 0, WALL + 1.0, c.R - 0.1, 0.9, WALL + 1.03, '151617'); // hekwerk voor de gevel
  },
});

// ── Gedempte Zuiderdiep 36 (BAG 0014100010906556, 7,5 m, BAG h 13,2; 1902, gemeentelijk monument): roodbruine baksteen, drie lagen met hoge witte kozijnen, onderaan de houten pui van Da Carlo met groene luifel en een groen uithangbord; ervoor stond in juni 2020 'De Hollandsche Fruitwinkel' met gebrandschilderde tegels.
//    Kleur gemeten: Mapillary 835877100643140 (2020-06-24 10:45, zon, schaduwgevel), vak 1670,120,22,280 --schaduw → #8f7b74 (geen wb); pui, luifel en uithangbord geschat. Naam Da Carlo: OSM (restaurant, 36) + foto's van mei 2020 (luifel).
//    Schuin gezien (±57°); ramen gezien, aantal assen (4) uit de schuine foto's geschat. ──
const g36 = gevel('0014100010906556', [122.7, 500.9], [115.9, 504.0]);
const B36 = '8f7b74', PUI36 = '5b2a22';
huis(k, {
  knoop: 'zd36-voor', W: g36.breedte, mat: 'baksteen', col: B36, eave: 12.8, winCol: WIT, glass: ZWART,
  puiH: 4.0,
  rows: [
    { y0: 4.6, y1: 7.5, cols: [1.0, 2.8, 4.65, 6.4], w: 1.15, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 8.2, y1: 10.9, cols: [1.0, 2.8, 4.65, 6.4], w: 1.15, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 11.4, y1: 12.5, cols: [1.0, 2.8, 4.65, 6.4], w: 1.0, rows: 2, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 12.9, y1: 13.9, diep: 8, col: DAK, uit: 0.25 },
  pui: (c) => {
    achter(c, 4.0, PUI36);
    k.pane(c.s(2.3), 0.4, 3.3, 3.0, { z: 0.05, colour: PUI36, glass: '2a1c16', cols: 3, rows: 2, frame: 0.08, depth: 0.08 });
    k.pane(c.s(5.3), 0.4, 3.3, 3.0, { z: 0.05, colour: PUI36, glass: '2a1c16', cols: 3, rows: 2, frame: 0.08, depth: 0.08 });
    k.mat('schrijnwerk').block(c.L - 0.03, 3.4, 0, c.R + 0.03, 4.05, WALL + 0.3, PUI36); // fascia
    // groene luifel (schuin vlak) boven de pui
    k.mat('schrijnwerk').add([[c.L + 0.3, 3.5, 0.3], [c.L + 0.3, 2.8, 1.6], [c.R - 0.3, 2.8, 1.6], [c.R - 0.3, 3.5, 0.3]], [[0, 1, 2, 3]], '6e8a55');
    k.block(c.L + 0.3, 2.7, 1.55, c.R - 0.3, 2.85, 1.62, '5d7a49'); // valance
  },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.04, 12.7, 0, c.R + 0.04, 13.05, WALL + 0.25, 'd4d0c4');
    for (const x of [1.0, 2.8, 4.65, 6.4]) k.block(c.s(x) - 0.7, 4.4, 0, c.s(x) + 0.7, 4.5, WALL + 0.09, WIT);
    merkUithang(k, 'Da Carlo', { x: c.s(0.6), y: 2.9, z: WALL, w: 0.75, h: 0.5, d: 0.07, uit: 0.15, tekst: 'Da Carlo', bg: '7d8a3d', fg: 'ece6d0', font: 'archivo' });
  },
});

// ── Gedempte Zuiderdiep 34 (BAG 0014100010958791, 7,2 m, BAG h 14,3; 1895, gemeentelijk monument): crèmegele gepleisterde gevel met geriffelde pilasters over vier lagen, smalle hoge ramen, een ijzeren balkon op de tweede laag, donkere winkelpui met neonbord Barber/Salon (kapper).
//    Kleur gemeten: Mapillary 1969289716568885 (2020-05-23 15:42, zon van achter, schaduwgevel), vak 1448,10,35,150 --schaduw → #ffffde (GEKLIPT: de crème gevel is op de foto zo licht dat geen hex haar in de schaduw teruggeeft; gebruikt #f4f0d6; geen wb); pui en balkon geschat. Opschrift 'Barber/Salon' (foto 2020; OSM-naam Amoeri is een BAG-import van 2014 uit een andere straat).
//    Schuin gezien (±59°): pilasters en ramen gezien, aantal assen en hoogtes geschat. ──
const g34 = gevel('0014100010958791', [130.4, 497.6], [123.8, 500.4]);
const C34 = 'f4f0d6';
huis(k, {
  knoop: 'zd34-voor', W: g34.breedte, mat: 'pleister', col: C34, eave: 13.7, winCol: WIT, glass: ZWART,
  puiH: 4.1,
  rows: [
    { y0: 4.6, y1: 7.3, cols: [1.1, 2.75, 4.4, 6.05], w: 1.0, rows: 5, paneO: { colour: WIT, cols: 2 } },
    { y0: 8.0, y1: 10.5, cols: [1.1, 2.75, 4.4, 6.05], w: 1.0, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 11.1, y1: 13.0, cols: [1.1, 2.75, 4.4, 6.05], w: 0.9, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  roof: { y0: 13.8, y1: 14.5, diep: 8, col: DAK, uit: 0.2 },
  pui: (c) => {
    achter(c, 4.1, '1c1f22');
    k.pane(c.s(2.4), 0.3, 3.5, 3.6, { z: 0.05, colour: '1c1f22', glass: '14181a', cols: 3, rows: 2, frame: 0.08, depth: 0.08 });
    k.pane(c.s(5.3), 0.3, 3.5, 2.4, { z: 0.05, colour: '1c1f22', glass: '14181a', cols: 2, rows: 2, frame: 0.08, depth: 0.08 });
  },
  extra: (c) => {
    k.mat('pleister');
    for (const x of [0.2, 1.93, 3.58, 5.23, 6.95]) k.block(c.s(x) - 0.18, 4.2, 0, c.s(x) + 0.18, 13.5, WALL + 0.1, C34); // pilasters
    k.block(c.L - 0.04, 13.4, 0, c.R + 0.04, 13.85, WALL + 0.25, C34); // kroonlijst
    k.block(c.L - 0.03, 4.1, 0, c.R + 0.03, 4.4, WALL + 0.2, C34); // lijst boven de pui
    // balkon op de tweede laag: betonnen plaat met ijzeren hek
    k.mat('natuursteen').block(c.s(1.9), 7.75, 0, c.s(5.0), 8.0, WALL + 0.75, 'b9b5a8');
    k.mat('ijzer').block(c.s(1.9), 8.0, WALL + 0.7, c.s(5.0), 8.05, WALL + 0.74, '1f2224').block(c.s(1.9), 8.0 + 0.95, WALL + 0.7, c.s(5.0), 9.0, WALL + 0.74, '1f2224');
    merkBord(k, 'Barber/Salon', { x: c.s(2.4), y: 3.55, z: WALL + 0.03, w: 2.0, h: 0.4, tekst: 'Barber / Salon', bord: true, bg: '17191b', fg: 'e0405a', font: 'archivo', frac: 0.55, bordDiepte: 0.04, pad: 0.15 });
  },
});

// ── Gedempte Zuiderdiep 32 (BAG 0014100010937348, 7,3 m, BAG h 14,7; 1895, gemeentelijk monument; hoek Herestraat 91b, Mystro Telecom): blauwgrijs/donker gepleisterde gevel met horizontale banden, vier lagen met smalle donkere ramen in lichte omlijsting, begane grond met winkelpui.
//    Kleur gemeten: Mapillary 297423018493799 (2018-09-04 12:44, zon, schaduwgevel), vak 1228,285,130,40 --schaduw → #4b4855 (de wandband boven de pui); pui en omlijstingen geschat. Opschrift MYSTRO TELECOM (foto 2018, OSM).
//    Schuin gezien (±26°, ver); de asverdeling (3) is uit twee foto's afgeleid. ──
const g32 = gevel('0014100010937348', [137.3, 495.2], [130.5, 497.8]);
const C32 = '4b4855', LICHT = 'bfbcc2';
huis(k, {
  knoop: 'zd32-voor', W: g32.breedte, mat: 'pleister', col: C32, eave: 14.1, winCol: LICHT, glass: ZWART,
  puiH: 4.1,
  rows: [
    { y0: 4.7, y1: 7.3, cols: [1.3, 3.65, 6.0], w: 1.05, rows: 4, paneO: { colour: LICHT, cols: 2 } },
    { y0: 8.0, y1: 10.5, cols: [1.3, 3.65, 6.0], w: 1.05, rows: 4, paneO: { colour: LICHT, cols: 2 } },
    { y0: 11.2, y1: 13.2, cols: [1.3, 3.65, 6.0], w: 1.0, rows: 3, paneO: { colour: LICHT, cols: 2 } },
  ],
  roof: { y0: 14.2, y1: 15.0, diep: 8, col: DAK, uit: 0.2 },
  pui: (c) => {
    achter(c, 4.1, '1b1c24');
    k.pane(c.s(2.3), 0.3, 3.6, 3.0, { z: 0.05, colour: '23242c', glass: '14161a', cols: 3, rows: 2, frame: 0.07, depth: 0.08 });
    k.pane(c.s(5.2), 0.3, 3.6, 2.4, { z: 0.05, colour: '23242c', glass: '14161a', cols: 2, rows: 2, frame: 0.07, depth: 0.08 });
  },
  extra: (c) => {
    k.mat('pleister');
    for (const y of [4.2, 7.6, 10.8]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.22, WALL + 0.1, '5a5766'); // banden
    k.block(c.L - 0.05, 13.95, 0, c.R + 0.05, 14.4, WALL + 0.3, '5a5766'); // kroonlijst
    merkBord(k, 'Mystro Telecom', { x: c.s(5.2), y: 3.65, z: WALL + 0.03, w: 2.2, h: 0.35, tekst: 'MYSTRO TELECOM', bord: true, bg: '14161a', fg: 'f2efe6', font: 'archivo', frac: 0.6, bordDiepte: 0.04, pad: 0.15 });
  },
});

const delen = [
  { knoop: 'zd46-voor', bag: '0014100010931340', gevel: g46 },
  { knoop: 'zd40-voor', bag: '0014100010941707', gevel: g40 },
  { knoop: 'zd38-voor', bag: '0014100010927662', gevel: g38 },
  { knoop: 'zd36-voor', bag: '0014100010906556', gevel: g36 },
  { knoop: 'zd34-voor', bag: '0014100010958791', gevel: g34 },
  { knoop: 'zd32-voor', bag: '0014100010937348', gevel: g32 },
];
save('gedempte-zuiderdiep-5', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-5.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
