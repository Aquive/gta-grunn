// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Munnekeholm, plak 2. Oostwand (even nrs, gevels kijken naar het westen; links = noord): 2 (hoekblok + vleugel), 4 (taupe pleistervleugel),
// 6 (donkergrijs winkelpand), 8 (baksteen, crème kroonlijst), 10 (Groninger Bank, natuursteen). Westwand: nr. 1 (hoofdpostkantoor, oostgevel).
// Bakken: node scripts/bake/munnekeholm-2.mjs. Bronnen/kleuren/gezien-geschat: docs/panden/munnekeholm-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit, gableOutline } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);
const L0 = 0.01;

// ── Kleuren (gemeten met scripts/fotokleur.mjs, zie docs/panden/munnekeholm-2.md) ──
const C = {
  steen10: '827875',    // Commons 'Munnekeholm 10 1239.jpg' vak 545,1160,60,810 --zon (geen wb)
  brick8: '685e5d',     // Commons 'Groningen - Munnekeholm 8.jpg' vak 575,1180,92,354 --zon
  cream8: 'c1c5c3',     // kroonlijst 8, vak 354,909,944,35 --zon
  frame8: '2d3238',     // kozijn 8, vak 300,1130,20,200 --zon
  taupe: '726860',      // Commons 'Groningen Munnekeholm 4.JPG' vak 880,700,110,120 (bewolkt, geschat)
  brick4: '7a6b63',     // idem vak 1075,830,60,280 (bewolkt, geschat)
  lijst4: '9e9385',     // idem vak 1148,480,14,150 (bewolkt, geschat)
  grijs6: '7f8489',
  brickPK: '7f746f',
  roof: '4f5258',       // leisteen (geschat)
  zwart: '1e2326',      // kozijn zwart (geschat)
};
const arr = (n, x0, dx) => Array.from({ length: n }, (_, i) => +(x0 + i * dx).toFixed(2));

// ── Munnekeholm 10 (BAG 0014100010934718, ~10,3 m, rijksmonument 485895, Groningen Bank 1915): natuursteen, drie hoge vensterassen met reliëfpanelen, rechts een smalle toren-pijler met ingang (USVA), hoge schilddak van leisteen. ──
const g10 = gevel('0014100010934718', [-297.7, 434.4], [-294.7, 444.2]);
huis(k, {
  knoop: 'mh10-voor', W: g10.breedte, mat: 'natuursteen', col: C.steen10, eave: 9.8, winCol: C.zwart, glass: '1d2328',
  rows: [
    { y0: 1.8, y1: 4.9, cols: [1.6, 4.5, 6.9], w: 1.3, rows: 6, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 6.6, y1: 9.2, cols: [1.6, 4.5, 6.9], w: 1.3, rows: 5, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 6.4, y1: 8.4, cols: [9.2], w: 0.7, rows: 5, sill: false, paneO: { colour: C.zwart, cols: 1 } },
  ],
  roof: { y0: 9.9, y1: 14.0, diep: 8, col: C.roof, uit: 0.2 },
  extra: (c) => {
    k.mat('natuursteen');
    k.block(c.L - 0.03, 0, 0, c.R + 0.03, 1.6, WALL + 0.08, '706862'); // plint (iets donkerder: bruin vervuild)
    for (const x of [2.9, 5.7, 8.5]) k.block(c.s(x) - 0.28, 1.6, 0, c.s(x) + 0.28, 9.8, WALL + 0.14, C.steen10); // pilasters
    for (const x of [1.6, 4.5, 6.9]) k.block(c.s(x) - 0.75, 5.1, WALL, c.s(x) + 0.75, 6.2, WALL + 0.06, '776d68'); // reliëfpanelen
    k.block(c.L - 0.05, 9.8, 0, c.R + 0.05, 10.2, WALL + 0.2, C.steen10); // deklijst
    k.block(c.s(8.6), 9.8, 0, c.R + 0.05, 10.7, WALL + 0.25, C.steen10); // verhoogde toren-pijler
    k.mat('schrijnwerk').block(c.s(9.2) - 0.7, 0.2, WALL, c.s(9.2) + 0.7, 3.3, WALL + 0.12, '3a2d24'); // ingang
    k.mat('ijzer'); for (const x of [0.8, 2.4, 5.4, 7.9]) k.block(c.s(x) - 0.4, 0.3, WALL, c.s(x) + 0.4, 1.2, WALL + 0.05, '15191b'); // kelderroosters
  },
});

// ── Munnekeholm 8 (BAG 0014100010909275, ~7,1 m, gemeentelijk monument, 1840, neoclassicisme): baksteen met strekken, vier hoge assen, twee deuren met bovenlicht, crème kroonlijst met consoles, donker pannendak. ──
const g8 = gevel('0014100010909275', [-299.9, 427.6], [-297.7, 434.4]);
huis(k, {
  knoop: 'mh8-voor', W: g8.breedte, mat: 'baksteen', col: C.brick8, eave: 6.2, winCol: 'e9e4d6', glass: '1d2328',
  rows: [
    { y0: 3.8, y1: 5.9, cols: [1.2, 2.8, 4.5, 6.2], w: 1.1, rows: 5, paneO: { colour: 'e9e4d6', cols: 2 } },
    { y0: 0.9, y1: 2.9, cols: [2.8, 4.5], w: 1.1, rows: 4, paneO: { colour: 'e9e4d6', cols: 2 } },
    { y0: 0.2, y1: 2.9, cols: [1.2, 6.2], w: 1.1, rows: 2, sill: false, paneO: { colour: C.frame8, cols: 1 } },
  ],
  cornice: { y: 6.2, col: C.cream8, big: 1.5 },
  roof: { y0: 7.0, y1: 8.7, diep: 8, col: '3a3f48', uit: 0.3 },
  extra: (c) => {
    k.mat('schrijnwerk').block(c.L + 0.05, 5.9, 0, c.R - 0.05, 6.25, WALL + 0.12, C.cream8); // fries onder de lijst
    k.mat('natuursteen'); for (const y of [2.95, 5.95]) for (const x of [1.2, 2.8, 4.5, 6.2]) k.block(c.s(x) - 0.65, y, 0, c.s(x) + 0.65, y + 0.2, WALL + 0.03, '856f65'); // strekken
    k.mat('schrijnwerk'); for (const x of [1.2, 6.2]) k.block(c.s(x) - 0.52, 0.1, WALL, c.s(x) + 0.52, 2.5, WALL + 0.05, '1d2a2a'); // deuren (donkergroen)
  },
});

// ── Munnekeholm 6 (BAG 0014100010937388, ~8,9 m, 1915): donkergrijs gestuct pand met art-deco-pilasterpijlers, drie lagen, winkelpui met luifels. ──
const g6 = gevel('0014100010937388', [-302.2, 418.9], [-300, 427.5]);
huis(k, {
  knoop: 'mh6-voor', W: g6.breedte, mat: 'pleister', col: C.grijs6, eave: 8.3, winCol: 'e6e2d8', glass: '1d2328',
  rows: [
    { y0: 3.9, y1: 5.7, cols: [2.4, 6.4], w: 1.9, rows: 3, paneO: { colour: 'e6e2d8', cols: 2 } },
    { y0: 6.5, y1: 7.9, cols: [1.5, 3.1, 5.7, 7.3], w: 1.2, rows: 3, paneO: { colour: 'e6e2d8', cols: 2 } },
  ],
  roof: { y0: 8.4, y1: 9.4, diep: 7, col: '4a4d52', uit: 0.1 },
  extra: (c) => {
    k.mat('glas').add([[c.L + 0.4, 0.3, WALL + 0.02], [c.R - 0.4, 0.3, WALL + 0.02], [c.R - 0.4, 3.0, WALL + 0.02], [c.L + 0.4, 3.0, WALL + 0.02]], [[0, 1, 2, 3]], '2b3438'); // etalage
    k.mat('schrijnwerk').block(c.L + 0.3, 3.0, 0, c.R - 0.3, 3.35, WALL + 0.12, '3d3028'); // luifelband (bruin)
    k.mat('pleister');
    for (const [x0, x1] of [[0.04, 0.64], [4.15, 4.75], [W6(c) - 0.64, W6(c) - 0.04]]) k.block(c.L + x0, 3.4, 0, c.L + x1, 9.0, WALL + 0.12, C.grijs6); // art-deco pijlers
    k.block(c.L, 8.3, 0, c.R, 8.55, WALL + 0.1, C.grijs6);
  },
});
function W6(c) { return c.W; }

// ── Munnekeholm 4 (BAG 0014100010923299, ~20,4 m, rijksmonument 485886, pleister 1880): taupe pleistervleugel met omlijste vensters en deuren, bovenvensters hoog, kroonlijst; mural niet nagebouwd. ──
const g4 = gevel('0014100010923299', [-315.5, 398.3], [-309.5, 417.8]);
huis(k, {
  knoop: 'mh4-voor', W: g4.breedte, mat: 'pleister', col: C.taupe, eave: 8.6, winCol: 'e9e4d6', glass: '1d2328',
  rows: [
    { y0: 0.9, y1: 3.4, cols: arr(6, 1.5, 2.9), w: 1.2, rows: 4, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 4.7, y1: 7.8, cols: arr(7, 1.5, 2.9), w: 1.2, rows: 5, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 0.2, y1: 3.2, cols: [18.9], w: 1.3, rows: 2, sill: false, paneO: { colour: '1d2a2a', cols: 1 } },
  ],
  cornice: { y: 8.6, col: C.lijst4, big: 1.6 },
  roof: { y0: 9.5, y1: 10.9, diep: 7, col: C.roof, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 0.5, WALL + 0.08, '3d4046'); // donkere plint
    k.mat('pleister');
    for (const x of arr(7, 1.5, 2.9)) { // omlijstingen boven en onder
      k.block(c.s(x) - 0.85, 4.4, 0, c.s(x) + 0.85, 4.65, WALL + 0.06, C.lijst4);
      if (x < 18) k.block(c.s(x) - 0.8, 3.45, 0, c.s(x) + 0.8, 3.65, WALL + 0.06, C.lijst4);
    }
    k.block(c.L, 4.1, 0, c.R, 4.3, WALL + 0.06, C.lijst4); // tussenlijst
  },
});

// ── Munnekeholm 2 (BAG 0014100010944532, ~21,8 m, gemeentelijk monument, eclecticisme 1880, kantoor): noordelijk hoge hoekblok met groot paneel in de taupe flank, daarnaast dezelfde taupe vleugel; bakstenen kopgevel (noord) niet gebakken. ──
const g2 = gevel('0014100010944532', [-321.6, 377.4], [-315.5, 398.3]);
huis(k, {
  knoop: 'mh2-voor', W: g2.breedte, mat: 'pleister', col: C.taupe, eave: 8.6, winCol: 'e9e4d6', glass: '1d2328',
  zones: [{ x0: 0, x1: 8.4, col: C.taupe, eave: 10.9 }, { x0: 8.4, x1: g2.breedte, col: C.taupe, eave: 8.6 }],
  rows: [
    { y0: 0.9, y1: 3.4, cols: arr(4, 10.3, 3.0), w: 1.2, rows: 4, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 4.7, y1: 7.8, cols: arr(4, 10.3, 3.0), w: 1.2, rows: 5, paneO: { colour: C.zwart, cols: 2 } },
    { y0: 0.2, y1: 3.2, cols: [1.5], w: 1.3, rows: 2, sill: false, paneO: { colour: '1d2a2a', cols: 1 } },
    { y0: 4.4, y1: 7.4, cols: [2.5, 5.9], w: 1.2, rows: 5, paneO: { colour: C.zwart, cols: 2 } },
  ],
  roof: { y0: 9.5, y1: 10.9, diep: 7, col: C.roof, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen').block(c.L - 0.02, 0, 0, c.R + 0.02, 0.5, WALL + 0.08, '3d4046');
    k.mat('pleister');
    k.block(c.L - 0.05, 10.9, 0, c.s(8.4), 11.4, WALL + 0.3, C.lijst4); // kroonlijst hoekblok
    k.block(c.s(8.4), 8.6, 0, c.R + 0.05, 9.0, WALL + 0.25, C.lijst4); // kroonlijst vleugel
    k.block(c.s(0.9), 3.6, WALL, c.s(7.4), 3.7, WALL + 0.03, C.lijst4); k.block(c.s(0.9), 8.2, WALL, c.s(7.4), 8.3, WALL + 0.03, C.lijst4); // lijst om het paneel
    k.block(c.s(0.9), 3.6, WALL, c.s(1.0), 8.3, WALL + 0.03, C.lijst4); k.block(c.s(7.3), 3.6, WALL, c.s(7.4), 8.3, WALL + 0.03, C.lijst4);
  },
});

// ── Munnekeholm 1 (BAG 0014100010919290, hoofdpostkantoor 1909, rijksmonument 485880, 18 m): oostgevel van ~52,6 m: rode baksteen met steenbanden, hoge boogramen in twee lagen, pilasters, kroonfries en leien dak, getrapte topgevels; plint met kelderroosters. ──
const g1 = gevel('0014100010919290', [-315, 437.1], [-329.9, 386.7]);
const NU = 10, UW = g1.breedte / NU;
huis(k, {
  knoop: 'mh1-oost', W: g1.breedte, mat: 'baksteen', col: C.brickPK, eave: 13.2, winCol: 'cdbf9f', glass: '1d2328',
  rows: [
    { y0: 1.7, y1: 5.7, cols: arr(NU, UW / 2, UW), w: 2.3, arch: 0.9, rows: 5, paneO: { colour: 'cdbf9f', arched: 0.9, cols: 3 } },
    { y0: 6.9, y1: 11.1, cols: arr(NU, UW / 2 - 0.6, UW), w: 1.0, arch: 0.5, rows: 5, paneO: { colour: 'cdbf9f', arched: 0.5, cols: 1 } },
    { y0: 6.9, y1: 11.1, cols: arr(NU, UW / 2 + 0.6, UW), w: 1.0, arch: 0.5, rows: 5, paneO: { colour: 'cdbf9f', arched: 0.5, cols: 1 } },
  ],
  roof: { y0: 13.3, y1: 17.8, diep: 11, col: C.roof, uit: 0.3 },
  extra: (c) => {
    k.mat('natuursteen');
    k.block(c.L - 0.03, 0, 0, c.R + 0.03, 1.4, WALL + 0.1, '4a4a48'); // plint
    for (const y of [1.5, 5.85, 6.5, 11.4, 12.6]) k.block(c.L, y, 0, c.R, y + 0.2, WALL + 0.04, '9a9382'); // steenbanden
    k.block(c.L - 0.05, 13.1, 0, c.R + 0.05, 13.5, WALL + 0.3, '9a9382'); // kroonlijst
    for (let i = 0; i <= NU; i++) { // pilasters (donkerder baksteen) met stenen voet
      const x = Math.min(Math.max(i * UW, 0.45), c.W - 0.45);
      k.mat('baksteen').block(c.s(x) - 0.3, 1.4, 0, c.s(x) + 0.3, 13.1, WALL + 0.16, '6a4a3e');
    }
    k.mat('ijzer'); for (let i = 0; i < NU; i++) k.block(c.s(UW * i + UW / 2) - 0.6, 0.25, WALL + 0.05, c.s(UW * i + UW / 2) + 0.6, 1.15, WALL + 0.09, '15191b'); // kelderroosters
    for (const [a, b] of [[3 * UW + 0.4, 4 * UW + 0.4], [7 * UW + 0.4, 8 * UW + 0.4]]) { // getrapte topgevels
      k.mat('baksteen').slab(gableOutline('trap', { x0: c.s(a), x1: c.s(b), y0: 13.2, top: 18.2, neck: 1.2, steps: 3 }), 0, WALL, C.brickPK);
    }
  },
});

const delen = [
  { knoop: 'mh10-voor', bag: '0014100010934718', gevel: g10 },
  { knoop: 'mh8-voor', bag: '0014100010909275', gevel: g8 },
  { knoop: 'mh6-voor', bag: '0014100010937388', gevel: g6 },
  { knoop: 'mh4-voor', bag: '0014100010923299', gevel: g4 },
  { knoop: 'mh2-voor', bag: '0014100010944532', gevel: g2 },
  { knoop: 'mh1-oost', bag: '0014100010919290', gevel: g1 },
];
save('munnekeholm-2', k, delen, { bron: 'docs/panden/munnekeholm-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
