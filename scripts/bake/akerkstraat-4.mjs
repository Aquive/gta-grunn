// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Akerkstraat, plak 4. Westwand (gevels kijken naar het oosten; links = zuid): 24/26 (Brussels Lof), Grote Kromme Elleboog 16 (Van Erp, noordkop).
// Oostwand (gevels kijken naar het westen; links = noord): 27, 25, 23. Nr. 29 niet gebakken (geen foto).
// Bakken: node scripts/bake/akerkstraat-4.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/akerkstraat-4.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';
import { loadMerkFonts, merkBord } from './merk.mjs';

const k = createKit();
zuinigePane(k);
await loadMerkFonts();

const WIT = 'e9e6dc', GLAS = '1d2328';

/** Schijf (rond raam): ring + glas, vlak tegen de gevel. */
const schijf = (cx, cy, r, z, ring, glas, n = 20) => {
  const ringV = (rr) => Array.from({ length: n }, (_, i) => [cx + rr * Math.cos((i / n) * 2 * Math.PI), cy + rr * Math.sin((i / n) * 2 * Math.PI)]);
  k.mat('schrijnwerk').slab(ringV(r), z, z + 0.06, ring);
  k.mat('glas').slab(ringV(r * 0.82), z + 0.065, z + 0.066, glas, { sides: false });
};

/** Deur met kozijn, bovenlicht en (optioneel) witte omlijsting. */
const deur = (c, x, w, h, col, frame, o = {}) => {
  k.mat('schrijnwerk').block(c.s(x) - w / 2 - 0.12, 0, WALL, c.s(x) + w / 2 + 0.12, h + 0.15, WALL + 0.06, frame);
  k.block(c.s(x) - w / 2, 0, WALL + 0.06, c.s(x) + w / 2, o.deurH ?? h - 0.8, WALL + 0.1, col);
  k.pane(c.s(x), (o.deurH ?? h - 0.8) + 0.04, h, w, { z: WALL + 0.07, colour: frame, glass: GLAS, cols: 2, rows: 1, frame: 0.05, depth: 0.05 });
};

// ── Grote Kromme Elleboog 16 'Van Erp' (BAG 0014100010942205, hoekpand aan de noordkop van de Akerkstraat; voorzijde = de 6,30 m brede oostzijde, géén gedeelde muur: de zuidmuur grenst aan 24/26, de lange noordzijde ligt langs de Grote Kromme Elleboog; 1550, BAG h 7,39 = laagste dakdeel): crème gestuct, drie lagen met ochre omlijste ramen (de bovenste twee lagen met segmentboog), rood-bruine gevelkroon, begane grond met twee winkelramen met glas-in-lood en middendeur met rode pilasters, ochre fries 'Distilleerderij' en groene letters VAN ERP.
//    Kleur gemeten: Commons 'Grote Kromme Elleboog 16.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt; 144 px/m), muur tussen de ramen vak 750,700,70,300 → #d9d2c2 (vak 450,440,80,160: #caccc9 grijzer, schaduw naast de dakrand); crème: geen wb. Gevelkroon rood-paars vak 480,215,300,14 → #7d4462; ochre omlijsting vak 540,435,10,70 → #b29f8f (alle bewolkt, geen wb: geschat); deurpilasters #a23a32, letters en dakgrijs geschat.
//    Frontaal gezien (gestitcht): assen en hoogtes uit de foto op 144 px/m (gevelbreedte 910 px = 6,30 m). ──
const gV = gevel('0014100010942205', [-277.1, 160.6], [-277.3, 154.3]);
const CREME = 'd9d2c2', OCHER = 'b29f8f', ROOD = '7d4462', PIL = 'a23a32', DAKGRIJS = '4a4f58', GROEN = '1f4d44';
huis(k, {
  knoop: 'ak-gke16-voor', W: gV.breedte, mat: 'pleister', col: CREME, eave: 8.5, winCol: OCHER, glass: GLAS,
  rows: [
    { y0: 0.85, y1: 3.3, cols: [1.33], w: 1.35, rows: 5, paneO: { colour: OCHER, cols: 3, transom: 2.35, top: { cols: 3, rows: 2 } } },
    { y0: 0.85, y1: 3.3, cols: [5.16], w: 1.18, rows: 5, paneO: { colour: OCHER, cols: 3, transom: 2.35, top: { cols: 3, rows: 2 } } },
    { y0: 4.1, y1: 6.6, cols: [1.37, 3.33, 5.16], w: 1.2, rows: 4, paneO: { colour: OCHER, cols: 2 } },
    { y0: 6.85, y1: 8.0, cols: [1.39, 3.36, 5.18], w: 1.25, rows: 2, paneO: { colour: OCHER, cols: 2 } },
  ],
  cornice: { y: 8.5, col: ROOD, big: 1.7 },
  roof: { y0: 9.5, y1: 11.0, diep: 5, col: DAKGRIJS, uit: 0.5 },
  extra: (c) => {
    // rode friesband tegen de kroonlijst en crème band erboven
    k.mat('pleister').block(c.L - 0.04, 8.5, 0, c.R + 0.04, 8.85, WALL + 0.07, ROOD);
    k.block(c.L - 0.04, 8.85, 0, c.R + 0.04, 9.15, WALL + 0.05, CREME);
    // middendeur: rode pilasters in ochre omlijsting, ochre fronton met rood fries 'Distilleerderij'
    k.mat('schrijnwerk').block(c.s(3.25) - 0.98, 0, WALL, c.s(3.25) + 0.98, 3.55, WALL + 0.07, OCHER);
    k.block(c.s(3.25) - 0.88, 0.02, WALL + 0.07, c.s(3.25) - 0.62, 3.2, WALL + 0.1, PIL);
    k.block(c.s(3.25) + 0.62, 0.02, WALL + 0.07, c.s(3.25) + 0.88, 3.2, WALL + 0.1, PIL);
    k.block(c.s(3.25) - 0.62, 0, WALL + 0.07, c.s(3.25) + 0.62, 2.6, WALL + 0.1, '262b28');
    k.pane(c.s(3.25), 2.62, 3.2, 1.24, { z: WALL + 0.08, colour: OCHER, glass: GLAS, cols: 4, rows: 2, frame: 0.04, depth: 0.04 });
    k.mat('natuursteen').block(c.s(3.25) - 1.15, 3.55, 0, c.s(3.25) + 1.15, 3.78, WALL + 0.2, OCHER);
    k.mat('schrijnwerk').block(c.s(3.25) - 0.95, 3.78, WALL, c.s(3.25) + 0.95, 4.0, WALL + 0.1, ROOD);
    merkBord(k, 'Distilleerderij', { x: c.s(3.25), y: 3.8, z: WALL + 0.1, w: 1.7, h: 0.2, tekst: 'Distilleerderij', bord: false, fg: 'd9b86a', font: 'playfair', frac: 0.85 });
    // neonletters VAN ERP boven de deur (groen)
    merkBord(k, 'VAN ERP', { x: c.s(3.25), y: 4.12, z: WALL + 0.02, w: 1.9, h: 0.34, tekst: 'VAN ERP', bord: false, fg: GROEN, font: 'archivo', frac: 0.95, depth: 0.05 });
    // dakkant: kleine schoorsteen
    k.mat('dak').block(c.s(3.0) - 0.15, 11.0, -2.8, c.s(3.0) + 0.15, 11.9, -2.5, DAKGRIJS);
  },
});

// ── Akerkstraat 24/26 'Brussels Lof' (BAG 0014100010928120, 13,87 m, BAG h 9,56; 1870): aubergine geschilderd stuc met horizontale voeglijnen, witte kroonlijst en witte kozijnen, twee lagen (één rij van vijf hoge ramen), op de begane grond links twee witte deuromlijstingen met donkere deuren en rechts de grote restaurantpui met gouden letters BRUSSELS LOF; één dakkapel in het leien dak.
//    Kleur gemeten: Mapillary 336500354523948 (2020-07-08, bewolkt), muur vak 1140,140,90,230 --wb 692,620,14,250 (witte deurpost in hetzelfde licht; wb-factoren 0,98/1,00/1,10) → #6f6f7d (zonder wb #706f77); kozijnen wit #e9e6dc.
//    Schuin gezien (±55°): assen uit de verhouding ramen/deuren, perspectief gecorrigeerd (links = zuid is verder weg): GESCHAT binnen ±0,4 m. ──
const g24 = gevel('0014100010928120', [-279.8, 174.2], [-277.1, 160.6]);
const AUB = '6f6f7d', LEI = '474a50', GOUD = 'b8975a', NAVY = '1f2638';
huis(k, {
  knoop: 'ak24-voor', W: g24.breedte, mat: 'pleister', col: AUB, eave: 7.6, winCol: WIT, glass: GLAS,
  rows: [
    { y0: 4.4, y1: 7.0, cols: [1.4, 3.9, 6.5, 9.2, 12.1], w: 1.05, rows: 4, paneO: { colour: WIT, cols: 2 } },
  ],
  cornice: { y: 7.6, col: WIT, big: 1.2 },
  roof: { y0: 8.6, y1: 9.56, diep: 7, col: LEI, uit: 0.3 },
  extra: (c) => {
    // begane grond: twee deuromlijstingen, grote pui
    deur(c, 1.3, 1.0, 3.4, NAVY, WIT);
    deur(c, 4.3, 1.0, 3.4, NAVY, WIT);
    k.mat('schrijnwerk').block(c.s(7.5), 0.35, WALL, c.s(13.2), 3.7, WALL + 0.06, NAVY);
    k.mat('glas').add([[c.s(7.65), 0.5, WALL + 0.07], [c.s(13.05), 0.5, WALL + 0.07], [c.s(13.05), 3.55, WALL + 0.07], [c.s(7.65), 3.55, WALL + 0.07]], [[0, 1, 2, 3]], '2a3438');
    for (const x of [9.45, 11.25]) k.mat('schrijnwerk').block(c.s(x) - 0.04, 0.5, WALL + 0.06, c.s(x) + 0.04, 3.55, WALL + 0.1, NAVY);
    k.block(c.s(7.5), 3.7, WALL, c.s(13.2), 3.85, WALL + 0.1, WIT);
    merkBord(k, 'BRUSSELS LOF', { x: c.s(10.3), y: 3.95, z: WALL + 0.02, w: 3.4, h: 0.42, tekst: 'BRUSSELS LOF', bord: false, fg: GOUD, font: 'playfair', frac: 0.9 });
    // dakkapel op de dakrand boven het derde raam
    k.mat('pleister').block(c.s(6.5) - 0.7, 7.7, 0, c.s(6.5) + 0.7, 9.4, WALL + 0.25, '5c6670');
    k.pane(c.s(6.5), 7.95, 9.1, 0.8, { z: WALL + 0.26, colour: WIT, glass: GLAS, cols: 1, rows: 2, frame: 0.05, depth: 0.05 });
    k.mat('dak').block(c.s(6.5) - 0.85, 9.4, 0, c.s(6.5) + 0.85, 9.58, WALL + 0.4, LEI);
  },
});

// ── Akerkstraat 23 (BAG 0014100010907049, 5,41 m, BAG h 9,15; 1993): crème gepleisterde nieuwbouw met ronde raam, geel/perzik omlijste ramen, begane grond van ochre baksteen met perzikkleurige deur.
//    Kleur gemeten: Mapillary 283081413536804 (2020-07-08, bewolkt), crème vak 800,110,110,160 → #c6bfad (spelzon #c9bfac); ochre baksteen vak 760,700,45,250 → #967e60. Geen wb (geen wit kozijn in beeld).
//    Schuin gezien (±60°); assen uit de verhouding: GESCHAT. ──
const g23 = gevel('0014100010907049', [-275.4, 182.3], [-276.5, 187.6]);
{
  const W = g23.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const geel = 'e0b43a', perzik = 'e8b49a';
  k.node('ak23-voor');
  const hb = [rect(s(2.2) - 0.55, 0, s(2.2) + 0.55, 2.7), rect(s(3.35) - 0.4, 0.7, s(3.35) + 0.4, 2.7), rect(s(4.45) - 0.4, 0.7, s(4.45) + 0.4, 2.7)];
  k.mat('baksteen').slab(rect(L, 0, R, 2.95), 0, WALL, '967e60', { holes: hb });
  const hp = [rect(s(4.0) - 0.55, 3.7, s(4.0) + 0.55, 6.3), rect(s(4.0) - 0.45, 6.9, s(4.0) + 0.45, 8.6)];
  k.mat('pleister').slab(rect(L, 2.95, R, 9.2), 0, WALL, 'c6bfad', { holes: hp });
  // ground floor: perzik deur + twee witte ramen
  k.mat('schrijnwerk').block(s(1.0) - 0.5, 0, WALL, s(1.0) + 0.5, 2.6, WALL + 0.06, perzik);
  k.pane(s(2.2), 0.7, 2.7, 1.1, { z: WALL - 0.06, colour: 'f2f0e8', glass: GLAS, cols: 1, rows: 2 });
  k.pane(s(3.35), 0.7, 2.7, 0.8, { z: WALL - 0.06, colour: 'f2f0e8', glass: GLAS, cols: 1, rows: 2 });
  k.pane(s(4.45), 0.7, 2.7, 0.8, { z: WALL - 0.06, colour: 'f2f0e8', glass: GLAS, cols: 1, rows: 2 });
  // verdieping 1: hoog raam met gele omlijsting (rechts) + rond raam
  k.pane(s(4.0), 3.7, 6.3, 1.1, { z: WALL - 0.06, colour: geel, glass: GLAS, cols: 2, rows: 4 });
  schijf(s(1.5), 5.0, 0.55, WALL, geel, GLAS);
  // verdieping 2
  k.pane(s(4.0), 6.9, 8.6, 0.9, { z: WALL - 0.06, colour: geel, glass: GLAS, cols: 2, rows: 3 });
  k.mat('natuursteen').block(L - 0.03, 9.2, 0, R + 0.03, 9.4, WALL + 0.1, 'bdb7a7'); // afdekrand plat dak
  roofBack(k, L + 0.05, R - 0.05, 9.4, 9.6, 4, '6b6e72', { uit: 0.1 });
}

// ── Akerkstraat 25 (BAG 0014100010907050, 4,55 m, BAG h 7,72; 1650): donkere (grijs)bruine baksteen met donkerblauwe kozijnen, begane grond een groot raam en rechts de donkerblauwe voordeur met bovenlicht (huisnummer 25), verdieping met twee ramen, grijze natuurstenen dorpels.
//    Kleur gemeten: Mapillary 283081413536804 (2020-07-08, bewolkt), baksteen vak 405,210,50,140 (pijler tussen de ramen) → #847c75 (plint vak 30,1030,230,120: #6d665c, schaduw). Geen wb (geen wit kozijn): GESCHAT.
//    Schuin gezien (±60°): assen/maten uit de foto, hoogtes geschat. ──
const g25 = gevel('0014100010907050', [-275.4, 181.4], [-274.7, 176.9]);
const NAVY2 = '1f2a44', BR25 = '847c75';
huis(k, {
  knoop: 'ak25-voor', W: g25.breedte, mat: 'baksteen', col: BR25, eave: 6.9, winCol: NAVY2, glass: GLAS,
  rows: [
    { y0: 0.9, y1: 3.0, cols: [1.15], w: 1.45, rows: 4, paneO: { colour: NAVY2, cols: 2, transom: 2.3, top: { cols: 3, rows: 1 } }, sill: true },
    { y0: 0.0, y1: 3.1, cols: [3.5], w: 1.0, rows: 5, paneO: { colour: NAVY2, cols: 1, panel: 1.3, panelColour: '1c2236', transom: 2.4, top: { cols: 2, rows: 1 } }, sill: false },
    { y0: 4.0, y1: 6.2, cols: [1.15, 3.4], w: 1.25, rows: 5, paneO: { colour: NAVY2, cols: 2, transom: 5.6, top: { cols: 3, rows: 1 } } },
  ],
  roof: { y0: 7.0, y1: 7.72, diep: 6, col: '5a4a46', uit: 0.25 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.03, 6.9, 0, c.R + 0.03, 7.1, WALL + 0.12, '8f8d89'); // goot/lijst
    k.block(c.L + 0.02, 0, 0, c.R - 0.02, 0.4, WALL + 0.04, '4a4642'); // plint
  },
});

// ── Akerkstraat 27 (BAG 0014100010913994, 8,42 m, BAG h 8,45; 1870): taupe-grijsbruine baksteen, op de begane grond twee grote boogramen met oranje-gele omlijsting en een deur, op de verdieping zwarte kozijnen.
//    Kleur gemeten: Mapillary 519085172581105 (2020-07-08, bewolkt) is te schuin/dichtbij: GESCHAT = tint van 25 (#847c75) iets warmer-grijs.
//    Alleen de zuidwand van de gevel en de oranje boogramen op de foto zichtbaar (±70°): assen en hoogtes GESCHAT. ──
const g27 = gevel('0014100010913994', [-273.3, 168.6], [-274.7, 176.9]);
const BR27 = '857c77', ORANJE = 'd9962b';
huis(k, {
  knoop: 'ak27-voor', W: g27.breedte, mat: 'baksteen', col: BR27, eave: 7.4, winCol: '27302f', glass: GLAS,
  rows: [
    { y0: 0.5, y1: 3.0, cols: [1.5, 4.0], w: 1.8, arch: 0.7, rows: 3, paneO: { colour: ORANJE, arched: 0.7, cols: 2 } },
    { y0: 4.0, y1: 6.5, cols: [1.5, 4.0, 6.5], w: 1.3, rows: 5, paneO: { colour: '27302f', cols: 2 } },
  ],
  roof: { y0: 7.5, y1: 8.45, diep: 7, col: '5a4a46', uit: 0.3 },
  extra: (c) => {
    deur(c, 7.0, 1.0, 3.0, '27302f', '27302f');
    k.mat('natuursteen').block(c.L - 0.03, 7.4, 0, c.R + 0.03, 7.6, WALL + 0.14, '8f8d89');
  },
});

const delen = [
  { knoop: 'ak-gke16-voor', bag: '0014100010942205', gevel: gV },
  { knoop: 'ak24-voor', bag: '0014100010928120', gevel: g24 },
  { knoop: 'ak23-voor', bag: '0014100010907049', gevel: g23 },
  { knoop: 'ak25-voor', bag: '0014100010907050', gevel: g25 },
  { knoop: 'ak27-voor', bag: '0014100010913994', gevel: g27 },
];
save('akerkstraat-4', k, delen, { bron: 'docs/panden/akerkstraat-4.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
