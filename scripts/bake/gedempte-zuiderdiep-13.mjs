// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Gedempte Zuiderdiep, plak 13 (docs/panden/gedempte-zuiderdiep-13.md). Noordwand (gevels kijken naar het zuiden), van oost naar west:
// 89, 91, 93, 95 (Nieuwstad 44), 99, 101. Bakken: node scripts/bake/gedempte-zuiderdiep-13.mjs.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links/west), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e8e6dd', ZWART = '1a1c1e', GLAS = '1d2328';
/** Doekluifel (schuin) met rechte voorrand. */
const awning = (x0, x1, y0, y1, uit, col) => {
  k.mat('schrijnwerk').add([[x0, y0, WALL], [x1, y0, WALL], [x1, y1, WALL + uit], [x0, y1, WALL + uit]], [[0, 1, 2, 3], [3, 2, 1, 0]], col);
  k.block(x0, y1 - 0.2, WALL + uit - 0.04, x1, y1, WALL + uit, col);
};
/** Etalagepui: donkere achterwand, plint, ruiten met kozijnen tussen x0..x1 (modelmaten), deur optioneel. */
const pui = (c, { h, kozijn = WIT, achter = '2a2e33', ruiten = [], deur = null, plint = 0.45, plintCol = '3a3d42', fries = null }) => {
  k.mat('schrijnwerk').block(c.L, 0, 0, c.R, h, WALL - 0.1, achter);
  k.block(c.L, 0, 0, c.R, plint, WALL + 0.04, plintCol);
  for (const [x, w, o] of ruiten) k.pane(c.s(x), plint, h - 0.1, w, { z: WALL - 0.06, colour: kozijn, glass: GLAS, cols: Math.max(1, Math.round(w / 1.1)), rows: 1, frame: 0.08, depth: 0.08, ...(o || {}) });
  if (deur) k.pane(c.s(deur.x), 0.12, h - 0.1, deur.w, { z: WALL - 0.06, colour: deur.col ?? kozijn, glass: deur.glass ?? GLAS, cols: 1, rows: 1, frame: 0.09, depth: 0.09, panel: deur.panel ?? 0.9, panelColour: deur.col ?? kozijn });
  if (fries) k.mat('schrijnwerk').block(c.L, h, 0, c.R, h + fries.h, WALL + 0.08, fries.col);
};
const bandjes = (c, ys, col, mat = 'natuursteen') => { k.mat(mat); for (const y of ys) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.14, WALL + 0.05, col); };
/** Erker: uitgebouwd kozijnvak (voor + twee zijvlakjes) van y0 tot y1, breedte w op x. */
const erker = (c, x, y0, y1, w, col, uit = 0.5) => {
  k.mat('schrijnwerk');
  k.block(c.s(x) - w / 2, y0, WALL, c.s(x) + w / 2, y1, WALL + uit, col);
  k.pane(c.s(x), y0 + 0.2, y1 - 0.2, w - 0.3, { z: WALL + uit + 0.02, colour: WIT, glass: GLAS, cols: 3, rows: 2, frame: 0.06, depth: 0.05 });
  k.mat('natuursteen').block(c.s(x) - w / 2 - 0.05, y1, WALL, c.s(x) + w / 2 + 0.05, y1 + 0.12, WALL + uit + 0.08, WIT);
};

// ── Gedempte Zuiderdiep 89 (BAG 0014100010931891, 10,40 m, BAG h 9,47; 1850): rode baksteen met witte kozijnen, twee verdiepingen met hoge ramen en segmentbogen, op de begane grond een etalagepui (sportwinkel/koffiezaak) met zwarte parasols.
//    Kleur gemeten: Mapillary 309324144100472 (2020-06-26, zon), baksteen vak 1848,100,35,160 --zon (geen wb: wit kozijn te smal) → BR89.
//    Grazend gezien (±50°): kolomafstanden en raamhoogtes geschat; pui hoogte en verdiepingen uit de verhouding op de gevelbreedte. ──
const g89 = gevel('0014100010931891', [-98.4, 529.2], [-88, 529.8]);
const BR89 = '745a54';
huis(k, {
  knoop: 'zd89-voor', W: g89.breedte, mat: 'baksteen', col: BR89, eave: 8.9, winCol: WIT, glass: GLAS, puiH: 3.6,
  rows: [
    { y0: 4.1, y1: 6.5, cols: [1.5, 4.1, 6.7, 9.0], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.0, y1: 8.6, cols: [1.5, 4.1, 6.7, 9.0], w: 1.3, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 8.9, col: WIT, big: 0.8 },
  roof: { y0: 9.0, y1: 9.7, diep: 7, col: '3a3d42', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.6, ruiten: [[2.0, 3.2], [5.4, 3.2]], deur: { x: 8.3, w: 1.3 }, fries: { h: 0.35, col: '1a1c1e' } });
    for (const x of [0.3, 3.7, 7.1, 9.7]) k.mat('baksteen').block(c.s(x) - 0.25, 0, 0, c.s(x) + 0.25, 3.6, WALL + 0.05, BR89); // pijlers
  },
  extra: (c) => {
    bandjes(c, [4.0, 6.95], 'b0846f', 'baksteen'); // lichtere bogenbanden boven de ramen (steen, geschat)
    awning(c.s(0.5), c.s(9.9), 3.2, 3.55, 0.5, '151618');
  },
});

// ── Gedempte Zuiderdiep 91 (BAG 0014100010927675, 5,0 m, BAG h 17,46; 1850): hoge smalle baksteengevel (vijf lagen) met erker op de tweede en derde laag en kleine boogvensters met steenversiering, witte kroonlijst.
//    Kleur: baksteen als nr. 89 (zelfde wand; op de foto's geen schoon baksteenvak voor dit pand) → geschat. Grazend gezien (Mapillary 309324144100472, 2020): alleen de oostelijke kant van de gevel; verdeling geschat. ──
const g91 = gevel('0014100010927675', [-103.4, 528.9], [-98.4, 529.2]);
huis(k, {
  knoop: 'zd91-voor', W: g91.breedte, mat: 'baksteen', col: BR89, eave: 16.6, winCol: WIT, glass: GLAS, puiH: 3.5,
  rows: [
    { y0: 4.3, y1: 6.2, cols: [3.6], w: 1.0, arch: 0.3, rows: 3, paneO: { colour: WIT, arched: 0.3 } },
    { y0: 11.0, y1: 13.0, cols: [1.3, 3.6], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
    { y0: 14.2, y1: 16.0, cols: [1.3, 3.6], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 16.6, col: WIT, big: 1.0 },
  roof: { y0: 16.7, y1: 17.4, diep: 6, col: '3a3d42', uit: 0.1 },
  pui: (c) => pui(c, { h: 3.5, ruiten: [[1.5, 2.2]], deur: { x: 3.9, w: 1.1 }, fries: { h: 0.3, col: '1a1c1e' } }),
  extra: (c) => {
    erker(c, 1.3, 7.1, 10.4, 2.0, '6a4b44');
    bandjes(c, [4.0, 10.6], 'cbc7c0');
    k.mat('ijzer').block(c.L + 0.1, 16.7, WALL - 0.02, c.R - 0.1, 17.5, WALL + 0.02, '1a1a1c'); // hekwerk dakterras (geschat)
  },
});

// ── Gedempte Zuiderdiep 93 (BAG 0014100010934668, 7,5 m, BAG h 10,77; 1700): crème gepleisterde gevel met rijk gedecoreerde kroonlijst, twee verdiepingen met rode zonneschermen boven de ramen, paarse luifel boven de winkel (2ndcloset).
//    Kleur: crème pleister als nr. 101 (gemeten daar) → geschat; rode doeken en paarse luifel geschat. Grazend gezien (Mapillary 309324144100472 en 945859629507542, 2020). ──
const g93 = gevel('0014100010934668', [-110.9, 528.4], [-103.4, 528.9]);
const CREME = 'e8e7df';
huis(k, {
  knoop: 'zd93-voor', W: g93.breedte, mat: 'pleister', col: CREME, eave: 9.6, winCol: WIT, glass: GLAS, puiH: 3.3,
  rows: [
    { y0: 4.0, y1: 6.3, cols: [1.9, 5.6], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 6.9, y1: 9.0, cols: [1.9, 5.6], w: 1.3, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.6, col: 'e0dccf', big: 1.5 },
  roof: { y0: 9.7, y1: 10.8, diep: 6, col: '3a3d42', uit: 0.15 },
  pui: (c) => {
    pui(c, { h: 3.3, ruiten: [[2.0, 2.4]], deur: { x: 5.6, w: 1.2 }, fries: { h: 0.3, col: '2a2e33' } });
    awning(c.s(0.4), c.s(7.1), 3.0, 3.4, 0.6, '5b3a8a'); // paarse luifel
  },
  extra: (c) => {
    for (const [x, y0, y1] of [[1.9, 4.0, 5.0], [5.6, 4.0, 5.0], [1.9, 6.9, 7.9], [5.6, 6.9, 7.9]]) awning(c.s(x) - 0.75, c.s(x) + 0.75, y0, y1, 0.55, 'a8202c'); // rode zonneschermen
  },
});

// ── Gedempte Zuiderdiep 95 / Nieuwstad 44 (BAG 0014100010931892, 12,30 m, BAG h 17,25; 2008): moderne gevel: blauw stucwerk met smalle hoge ramen (midden), grijze plaatbekleding links en rechts met grote ramen, op de begane grond de winkel Fietsverhuur Groningen (groene neonletters) en rechts een donkere deur.
//    Kleur: blauw en grijs liggen buiten het spelbereik (Mapillary 139610321520025, 2020-06-26, vakken 1568,150,130,300 en 1748,260,170,100 --zon klemmen aan 255): GESCHAT (blauw als gemeten #8cbbda, grijs #caccd3 → hexen zodat het spel in de zon dichtbij komt).
//    Gezien vanaf de oostkant (±50°); de breedte van het blauwe vlak (≈ 5 m) en de ramen geschat. ──
const g95 = gevel('0014100010931892', [-123.2, 527.6], [-110.9, 528.4]);
const BLAUW = '5ea8e8', GRIJS = 'b9c0d0';
huis(k, {
  knoop: 'zd95-voor', W: g95.breedte, mat: 'pleister', col: GRIJS, eave: 17.2, winCol: '2a3036', glass: GLAS, sillCol: GRIJS,
  zones: [{ x0: 0, x1: 1.0, col: GRIJS, eave: 17.2 }, { x0: 1.0, x1: 6.3, col: BLAUW, eave: 17.2 }, { x0: 6.3, x1: g95.breedte, col: GRIJS, eave: 17.2 }],
  rows: [
    { y0: 0.45, y1: 3.3, cols: [3.65], w: 4.6, sill: false, rows: 1, paneO: { colour: ZWART, cols: 4, rows: 1, frame: 0.1, depth: 0.1 } },
    { y0: 0.12, y1: 2.9, cols: [10.8], w: 1.2, sill: false, rows: 1, paneO: { colour: '22262a', glass: '1a1f23', cols: 1, rows: 1, frame: 0.1, depth: 0.1 } },
    { y0: 4.5, y1: 7.0, cols: [2.0, 3.5, 5.0], w: 0.7, rows: 3, paneO: { colour: '2a3036', cols: 1 } },
    { y0: 8.2, y1: 10.7, cols: [2.0, 3.5, 5.0], w: 0.7, rows: 3, paneO: { colour: '2a3036', cols: 1 } },
    { y0: 11.9, y1: 14.4, cols: [2.0, 3.5, 5.0], w: 0.7, rows: 3, paneO: { colour: '2a3036', cols: 1 } },
    { y0: 15.4, y1: 16.9, cols: [2.0, 3.5, 5.0], w: 0.7, rows: 2, paneO: { colour: '2a3036', cols: 1 } },
    { y0: 4.5, y1: 6.9, cols: [8.9], w: 2.2, rows: 3, paneO: { colour: '2a3036', cols: 2 } },
    { y0: 8.2, y1: 10.6, cols: [8.9], w: 2.2, rows: 3, paneO: { colour: '2a3036', cols: 2 } },
    { y0: 11.9, y1: 14.3, cols: [8.9], w: 2.2, rows: 3, paneO: { colour: '2a3036', cols: 2 } },
    { y0: 15.2, y1: 16.9, cols: [8.9], w: 2.2, rows: 2, paneO: { colour: '2a3036', cols: 2 } },
  ],
  extra: (c) => {
    k.mat('natuursteen').block(c.L + 1.0, 3.3, 0, c.s(6.3), 3.55, WALL + 0.06, '3a3f45'); // fries boven de winkel
    merkBord(k, 'FIETSVERHUUR GRONINGEN', { x: c.s(3.65), y: 3.32, z: WALL + 0.02, w: 4.0, h: 0.28, tekst: 'FIETSVERHUUR GRONINGEN', bord: false, fg: '3fe06a', font: 'archivo', frac: 0.85 });
  },
});

// ── Gedempte Zuiderdiep 99 (BAG 0014100010955957, 6,4 m, BAG h 9,53; 1915): rode baksteen met witte kozijnen, twee verdiepingen (eerste laag met brede ramen, tweede met smalle), witte dakrand; op de begane grond een donkergrijs rolluik (The Wrap House).
//    Kleur gemeten: Mapillary 139610321520025 (2020-06-26, zon), baksteen vak 1190,735,55,22 --zon → #7b534d (controle vak 1257,537,57,32: #684644, onder de dorpel); geen wb nodig (de crème wand in dezelfde foto meet neutraal). Gezien vanaf de oostkant (±50°, 76 px/m); ramen geschat. ──
const g99 = gevel('0014100010955957', [-129.6, 527.4], [-123.2, 527.6]);
const BR99 = '7b534d';
huis(k, {
  knoop: 'zd99-voor', W: g99.breedte, mat: 'baksteen', col: BR99, eave: 9.0, winCol: WIT, glass: GLAS, puiH: 3.5,
  rows: [
    { y0: 4.2, y1: 6.5, cols: [1.5, 4.6], w: 1.4, rows: 4, paneO: { colour: WIT, cols: 2 } },
    { y0: 7.0, y1: 8.6, cols: [1.5, 4.6], w: 1.0, rows: 3, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 9.0, col: WIT, big: 0.8 },
  roof: { y0: 9.1, y1: 9.7, diep: 5, col: '3a3d42', uit: 0.1 },
  pui: (c) => pui(c, { h: 3.5, achter: '5a5f64', ruiten: [[1.6, 1.8]], deur: { x: 4.6, w: 1.2 }, fries: { h: 0.35, col: WIT } }),
});

// ── Gedempte Zuiderdiep 101 (BAG 0014100010911537, 6,8 m, BAG h 8,47; 1915): bovenlaag van licht crème pleister met drie witte raampartijen en witte kroonlijst met tandlijst boven een donkergroene fries, op de begane grond rode baksteen met glazen deur en etalageraam, donkergrijze scalloped luifel (HAARDESIGN).
//    Kleur gemeten: Mapillary 392233568569546 (2020-06-26, zon), pleister vak 1828,330,40,130 --zon --wb 1870,420,6,60 (wit kozijn in dezelfde zon) → #e8e7df (zonder wb #dde7f3); baksteen ground floor GESCHAT (vak lag in luifelschaduw): zelfde baksteen als nr. 103/105. ──
const g101 = gevel('0014100010911537', [-140.8, 526.5], [-134, 527]);
huis(k, {
  knoop: 'zd101-voor', W: g101.breedte, mat: 'pleister', col: CREME, eave: 7.7, winCol: WIT, glass: GLAS, puiH: 3.6,
  rows: [{ y0: 4.3, y1: 6.8, cols: [1.2, 3.4, 5.6], w: 1.15, rows: 4, paneO: { colour: WIT, cols: 2 } }],
  cornice: { y: 7.7, col: WIT, big: 1.1 },
  roof: { y0: 7.8, y1: 8.5, diep: 5, col: '3a3d42', uit: 0.15 },
  pui: (c) => {
    k.mat('baksteen').block(c.L + 0.02, 0, 0, c.R - 0.02, 3.6, WALL - 0.03, '5b4b4a');
    pui(c, { h: 3.6, achter: '2a2e33', ruiten: [[1.7, 2.0]], deur: { x: 5.0, w: 1.3 } });
    awning(c.s(0.2), c.s(6.6), 3.3, 3.7, 0.7, '3a3f45');
  },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L, 7.2, 0, c.R, 7.55, WALL + 0.06, '2f4a3c'); // donkergroene fries (geschat)
  },
});

const delen = [
  { knoop: 'zd89-voor', bag: '0014100010931891', gevel: g89 },
  { knoop: 'zd91-voor', bag: '0014100010927675', gevel: g91 },
  { knoop: 'zd93-voor', bag: '0014100010934668', gevel: g93 },
  { knoop: 'zd95-voor', bag: '0014100010931892', gevel: g95 },
  { knoop: 'zd99-voor', bag: '0014100010955957', gevel: g99 },
  { knoop: 'zd101-voor', bag: '0014100010911537', gevel: g101 },
];
save('gedempte-zuiderdiep-13', k, delen, { bron: 'docs/panden/gedempte-zuiderdiep-13.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
