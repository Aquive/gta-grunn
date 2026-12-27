// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Carolieweg, plak 1: Carolieweg 33 (hoek Oosterstraat, drie gevels: Oosterstraat-gevel, hoekschuine, Carolieweg-gevel), Oosterstraat 55 (hoek, Carolieweg- en Oosterstraatgevel), Carolieweg 31.
// Niet gebakken: Carolieweg 32, 30, 29 (geen bruikbare foto). Bakken: node scripts/bake/carolieweg-1.mjs. Bronnen, gemeten kleuren: docs/panden/carolieweg-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, rect, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const L0 = 0.01;

/** Begane grond als eigen muurplaat met gaten (de huis()-plaat laat 0..puiH open): wins = [{ x, y0, y1, w, arch, paneO }]. */
const grond = (c, { h, mat = 'baksteen', col, wins, frame, glass = '1d2328' }) => {
  const holes = wins.map((w) => (w.arch
    ? [[c.s(w.x) - w.w / 2, w.y0], [c.s(w.x) + w.w / 2, w.y0], ...k.roundTop(c.s(w.x), w.y1 - w.arch, w.w, { rise: w.arch, n: 6 }).reverse()]
    : rect(c.s(w.x) - w.w / 2, w.y0, c.s(w.x) + w.w / 2, w.y1)));
  k.mat(mat).slab(rect(c.L + L0, 0, c.R - L0, h), 0, WALL, col, { holes });
  for (const w of wins) k.pane(c.s(w.x), w.y0, w.y1, w.w, { z: WALL - 0.06, frame: 0.07, colour: frame, glass, cols: w.w > 0.8 ? 2 : 1, rows: w.rows ?? 2, ...(w.arch ? { arched: w.arch } : {}), ...(w.paneO || {}) });
};

// Kleuren (docs/panden/carolieweg-1.md): Commons 'Groningen Carolieweg 33.JPG' (bewolkt, fotogemiddelde = geschat).
const BR33 = 'afa8a0', OR33 = '77533c', CR33 = 'c5c3bd', PLINT = '464a50', FR33 = 'e6e4dc', IJZ = '2b2e31';

// ── Carolieweg 33 (BAG 0014100010916224, 1907, BAG h 11,92; rijksmonument 485487, Art Nouveau): grijsbeige baksteen met crème pilasters en banden, begane grond oranje baksteen met drie boogramen (oostzijde), grijze plint, hoekschuine met brede erker, siersmeedijzeren balustrade met crème pijlers op de dakrand.
const g33o = gevel('0014100010916224', [253.6, 314.7], [258, 320.8]);
const g33h = gevel('0014100010916224', [251.7, 313.9], [253.6, 314.7]);
const g33c = gevel('0014100010916224', [242.5, 319.5], [251.7, 313.9]);
const EAVE33 = 11.5;
const boven33 = (c, nx) => {
  k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.95, WALL + 0.06, PLINT);
  // crème banden onder de eerste en tweede verdieping
  for (const y of [4.75, 7.55, 10.0]) k.mat('pleister').block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.3, WALL + 0.1, CR33);
  cornice(k, c.L, c.R, EAVE33, CR33, 1.0, 'pleister');
  // balustrade: ijzeren band met pijlers
  k.mat('ijzer').block(c.L, EAVE33 + 0.55, 0.02, c.R, EAVE33 + 0.6, 0.1, IJZ);
  k.block(c.L, EAVE33 + 1.0, 0.02, c.R, EAVE33 + 1.05, 0.1, IJZ);
  for (let x = 0.1; x < c.W; x += 0.35) k.block(c.s(x), EAVE33 + 0.6, 0.04, c.s(x) + 0.03, EAVE33 + 1.0, 0.07, IJZ);
  k.mat('pleister');
  for (const x of nx) k.block(c.s(x) - 0.15, EAVE33 + 0.3, 0, c.s(x) + 0.15, EAVE33 + 1.25, 0.3, CR33);
  // crème hoekpilasters over de hele hoogte (dekken de naad tussen de gevelknopen)
  for (const x of nx) k.block(c.s(x) - 0.25, 0.95, 0, c.s(x) + 0.25, EAVE33, WALL + 0.16, CR33);
};
// Oosterstraatgevel (links op de foto): drie assen, drie boogramen op de begane grond
huis(k, {
  knoop: 'c33-oost', W: g33o.breedte, mat: 'baksteen', col: BR33, eave: EAVE33, winCol: FR33, glass: '1d2328', puiH: 4.75, sillCol: CR33,
  rows: [
    { y0: 5.5, y1: 7.5, cols: [1.4, 3.76, 6.1], w: 1.3, rows: 4, paneO: { cols: 2 } },
    { y0: 8.2, y1: 9.8, cols: [1.4, 3.76, 6.1], w: 1.3, rows: 3, paneO: { cols: 2 } },
    { y0: 10.35, y1: 11.15, cols: [1.4, 3.76, 6.1], w: 1.05, rows: 2, paneO: { cols: 2 } },
  ],
  pui: (c) => grond(c, { h: 4.75, col: OR33, frame: FR33, wins: [1.4, 3.76, 6.1].flatMap((x) => [
    { x, y0: 0.95, y1: 2.9, w: 1.05, rows: 4 }, { x, y0: 3.1, y1: 4.5, w: 1.05, arch: 0.5, rows: 2 }]) }),
  extra: (c) => boven33(c, [0.12, c.W - 0.12]),
});
// Hoekschuine met erker (breder dan de BAG-schuine: één groot raam per verdieping)
huis(k, {
  knoop: 'c33-hoek', W: g33h.breedte, mat: 'baksteen', col: BR33, eave: EAVE33, winCol: FR33, glass: '1d2328', puiH: 4.75, sillCol: CR33,
  rows: [
    { y0: 5.5, y1: 7.5, cols: [g33h.breedte / 2], w: 1.3, rows: 4, paneO: { cols: 2 } },
    { y0: 8.2, y1: 9.8, cols: [g33h.breedte / 2], w: 1.3, rows: 3, paneO: { cols: 2 } },
    { y0: 10.35, y1: 11.15, cols: [g33h.breedte / 2], w: 1.3, rows: 2, paneO: { cols: 2 } },
  ],
  pui: (c) => grond(c, { h: 4.75, col: OR33, frame: FR33, wins: [{ x: g33h.breedte / 2, y0: 0.95, y1: 4.5, w: 1.3, rows: 5 }] }),
  extra: (c) => boven33(c, [0.05, c.W - 0.05]),
});
// Carolieweggevel (rechts op de foto): twee assen op de verdiepingen, ribbonraam op de eerste, winkelpui beneden
huis(k, {
  knoop: 'c33-caro', W: g33c.breedte, mat: 'baksteen', col: BR33, eave: EAVE33, winCol: FR33, glass: '1d2328', puiH: 4.75, sillCol: CR33,
  rows: [
    { y0: 5.5, y1: 7.5, cols: [3.1, 8.2], w: 1.5, rows: 4, paneO: { cols: 2 } },
    { y0: 8.2, y1: 9.8, cols: [3.1, 8.2], w: 1.5, rows: 3, paneO: { cols: 2 } },
    { y0: 10.35, y1: 11.15, cols: [3.1, 8.2], w: 1.5, rows: 2, paneO: { cols: 2 } },
  ],
  pui: (c) => grond(c, { h: 4.75, col: OR33, frame: FR33, wins: [
    { x: 1.1, y0: 0.95, y1: 2.9, w: 1.4, rows: 4 }, { x: 1.1, y0: 3.1, y1: 4.5, w: 1.4, rows: 2 },
    { x: 5.0, y0: 0.95, y1: 3.2, w: 3.8, rows: 3, paneO: { cols: 6 } }, { x: 5.0, y0: 3.4, y1: 4.5, w: 3.8, rows: 1, paneO: { cols: 6 } },
    { x: 9.6, y0: 0.95, y1: 2.9, w: 1.2, rows: 4 }, { x: 9.6, y0: 3.1, y1: 4.5, w: 1.2, arch: 0.5, rows: 2 }] }),
  extra: (c) => boven33(c, [0.12, c.W - 0.12]),
});

// ── Oosterstraat 55 (BAG 0014100010948967, 1650 (verbouwd), BAG h 10,33): witgepleisterd hoekpand met gebosseerde hoeken, twee verdiepingen met rondboogramen in crème omlijsting, bordeaux fries onder de kroonlijst, hipdak met rode pannen, winkelpui met zwart marmeren pijlers.
//    Kleur: Commons 'LG-Groningen- Oosterstraat 55 - 2.JPG' (2013-09-08 = o55c.jpg, deels bewolkt, fotogemiddelde = geschat).
const WIT55 = 'a2a5a6', FRIES = '5e5252', PAN55 = '7b5c59', MARMER = '2b2e2b', KR55 = 'd9d3c3';
const g55o = gevel('0014100010948967', [245.3, 310.6], [241.8, 304.8]);
const g55c = gevel('0014100010948967', [237.5, 315.6], [245.3, 310.6]);
const gevel55 = (c, o) => {
  k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.1, WALL + 0.02, MARMER);
  cornice(k, c.L, c.R, 8.9, KR55, 0.9, 'pleister');
  k.mat('pleister').block(c.L - 0.02, 8.9, 0, c.R + 0.02, 9.7, WALL + 0.12, FRIES);
  cornice(k, c.L, c.R, 9.7, KR55, 0.8, 'pleister');
  k.mat('pleister').block(c.L - 0.03, 3.9, 0, c.R + 0.03, 4.7, WALL + 0.22, '6e3538'); // luifel/fries boven de pui
  if (o.piers) for (const x of o.piers) k.mat('natuursteen').block(c.s(x) - 0.4, 0, 0, c.s(x) + 0.4, 3.9, WALL + 0.12, MARMER);
};
huis(k, {
  knoop: 'o55-oost', W: g55o.breedte, mat: 'pleister', col: WIT55, eave: 8.9, winCol: KR55, glass: '1d2328', puiH: 3.9, sillCol: KR55,
  rows: [
    { y0: 4.9, y1: 7.1, cols: [0.85, 2.45, 4.05, 5.65], w: 0.95, arch: 0.35, rows: 5, paneO: { colour: '5a2a30', arched: 0.35, cols: 1 } },
  ],
  pui: (c) => grond(c, { h: 3.9, mat: 'pleister', col: WIT55, frame: 'd9d0a8', wins: [{ x: c.W / 2, y0: 0.3, y1: 3.6, w: c.W - 1.6, rows: 3, paneO: { cols: 4 } }] }),
  roof: { y0: 9.7, y1: 11.6, diep: 8, col: PAN55, uit: 0.3 },
  extra: (c) => gevel55(c, { piers: [0.4, c.W - 0.4] }),
});
huis(k, {
  knoop: 'o55-caro', W: g55c.breedte, mat: 'pleister', col: WIT55, eave: 8.9, winCol: KR55, glass: '1d2328', puiH: 3.9, sillCol: KR55,
  rows: [
    { y0: 4.9, y1: 7.1, cols: [0.8, 1.75, 2.7], w: 0.62, arch: 0.3, rows: 5, paneO: { colour: '5a2a30', arched: 0.3, cols: 1 } },
  ],
  pui: (c) => grond(c, { h: 3.9, mat: 'pleister', col: WIT55, frame: 'd9d0a8', wins: [
    { x: 2.2, y0: 0.3, y1: 3.6, w: 3.5, rows: 3, paneO: { cols: 4 } }, { x: 6.6, y0: 0.3, y1: 3.6, w: 3.8, rows: 3, paneO: { cols: 4 } }] }),
  roof: { y0: 9.7, y1: 11.6, diep: 8, col: PAN55, uit: 0.3 },
  extra: (c) => gevel55(c, { piers: [0.4, 4.5, c.W - 0.3] }),
});

// ── Carolieweg 31 (BAG 0014100010909228, 1907, BAG h 11,42): twee traveeën, beigeroze baksteen met rode boogstrekken en banden, witte onderpui met twee lunetten (pauwenmozaïek) boven de winkelramen, midden de deur; kapconsole-dakrand.
//    Kleur gemeten: Commons 'Carolieweg 31-31a.jpg' (2017-02-12, zon, ProPhoto→sRGB), baksteen vak 1260,520,80,80 --zon (zonder wb: geen neutraal wit vak in dezelfde zon zonder overbelichting) → #af8e7a.
const g31 = gevel('0014100010909228', [236.3, 323.6], [242.5, 319.5]);
const BR31 = 'af8e7a', ROOD31 = '5a1a2c', WIT31 = 'cfcac0';
huis(k, {
  knoop: 'c31-voor', W: g31.breedte, mat: 'baksteen', col: BR31, eave: 9.8, winCol: 'e9e6de', glass: '1d2328', puiH: 5.4, sillCol: 'c8b9a8',
  rows: [
    { y0: 6.1, y1: 8.8, cols: [1.5], w: 1.5, rows: 4, paneO: { cols: 2 } },
    { y0: 6.1, y1: 9.1, cols: [4.9], w: 2.3, rows: 4, paneO: { cols: 3 } },
  ],
  pui: (c) => {
    k.mat('pleister').slab(rect(c.L + L0, 0, c.R - L0, 5.4), 0, WALL, WIT31, { holes: [
      rect(c.s(0.9), 0.9, c.s(3.0), 2.7), rect(c.s(5.0), 0.9, c.s(7.1), 2.7), rect(c.s(0.1), 0, c.s(0.7), 2.3), rect(c.s(3.55), 0, c.s(4.6), 2.5)] });
    for (const [a, b] of [[0.9, 3.0], [5.0, 7.1]]) {
      k.pane(c.s((a + b) / 2), 0.9, 2.7, b - a, { z: WALL - 0.06, frame: 0.08, colour: ROOD31, glass: '1d2328', cols: 2, rows: 2 });
      // lunet met mozaïek (pauw), op de balk boven het winkelraam
      k.mat('schrijnwerk').block(c.s(a) - 0.05, 2.7, WALL, c.s(b) + 0.05, 2.85, WALL + 0.08, ROOD31);
      k.mat('schrijnwerk').add([...k.roundTop(c.s((a + b) / 2), 2.85, b - a, { rise: 1.35, n: 10 })].map((p) => [p[0], p[1], WALL + 0.02]).reverse().concat([]), [[...Array(k.roundTop(0, 0, 1, { rise: 1, n: 10 }).length).keys()]], 'd8b98a');
    }
    k.mat('schrijnwerk').block(c.s(3.55), 0, WALL, c.s(4.6), 2.4, WALL + 0.07, ROOD31); // middendeur
    k.block(c.s(0.1), 0, WALL, c.s(0.7), 2.2, WALL + 0.07, ROOD31); // zijdeur
    k.mat('natuursteen').block(c.L + L0, 0, 0, c.R - L0, 0.55, WALL + 0.05, '2c2a2e'); // donkere plint
  },
  extra: (c) => {
    // rode boogstrekken boven de bovenramen
    k.mat('baksteen');
    for (const [x, w] of [[1.5, 1.8], [4.9, 2.6]]) k.block(c.s(x) - w / 2, 8.95 + (x > 3 ? 0.35 : 0), 0, c.s(x) + w / 2, 9.2 + (x > 3 ? 0.35 : 0), WALL + 0.04, 'a14c3e');
    k.mat('pleister').block(c.L - 0.05, 5.4, 0, c.R + 0.05, 5.85, WALL + 0.1, 'e9e6de'); // witte band boven de pui
    k.mat('pleister').block(c.L - 0.4, 9.8, 0, c.R + 0.4, 10.1, WALL + 0.55, 'e9e6de'); // overstekende dakrand
  },
  roof: { y0: 10.1, y1: 11.4, diep: 8, col: '8a4a3c', uit: 0.5 },
});

const delen = [
  { knoop: 'c33-oost', bag: '0014100010916224', gevel: g33o },
  { knoop: 'c33-hoek', bag: '0014100010916224', gevel: g33h },
  { knoop: 'c33-caro', bag: '0014100010916224', gevel: g33c },
  { knoop: 'o55-oost', bag: '0014100010948967', gevel: g55o },
  { knoop: 'o55-caro', bag: '0014100010948967', gevel: g55c },
  { knoop: 'c31-voor', bag: '0014100010909228', gevel: g31 },
];
save('carolieweg-1', k, delen, { bron: 'docs/panden/carolieweg-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
