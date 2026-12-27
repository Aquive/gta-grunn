// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Lutkenieuwstraat, plak 2: westwand (even, gevels kijken naar het oosten; links = zuid): 32, 34 en 36/38 (één BAG-pand).
// Niet gebakken (geen foto): 30, 40, 15c, 9d-17 (2017, oostwand). Bakken: node scripts/bake/lutkenieuwstraat-2.mjs.
// Bronnen/gemeten kleuren/gezien vs geschat: docs/panden/lutkenieuwstraat-2.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = links = zuidkant), y omhoog (0 = straat), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, roofBack, cornice, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

const WIT = 'e8e6dd', ZWART = '1f2326', GLAS = '1d2328', DORPEL = '9eabb8', DAK = 'b28571', DAK36 = '9c7461', PIJP = '1b1e20';

/** Wit omlijst schuifraam: `o` = buitenmaat incl. witte omlijsting (x0..x1 vanaf links, y0 = onderkant dorpel, y1 = bovenkant). */
const raamRij = (o) => ({ y0: o.y0 + 0.14, y1: o.y1 - 0.12, cols: [(o.x0 + o.x1) / 2], w: o.x1 - o.x0 - 0.24, sill: false, rows: o.rows, paneO: { colour: ZWART, cols: o.cols ?? 2, frame: 0.05, bar: 0.045 } });
const omlijsting = (c, o) => {
  const { x0, x1, y0, y1 } = o;
  k.mat('schrijnwerk');
  k.block(c.s(x0), y0 + 0.13, WALL - 0.02, c.s(x0) + 0.12, y1, WALL + 0.04, WIT);
  k.block(c.s(x1) - 0.12, y0 + 0.13, WALL - 0.02, c.s(x1), y1, WALL + 0.04, WIT);
  k.block(c.s(x0), y1 - 0.12, WALL - 0.02, c.s(x1), y1, WALL + 0.04, WIT);
  k.mat('natuursteen').block(c.s(x0) - 0.05, y0, 0, c.s(x1) + 0.05, y0 + 0.13, WALL + 0.09, DORPEL);
};
/** Voordeur met bovenlicht in witte omlijsting; leaf zwart. `top` = bovenkant omlijsting. */
const deur = (c, x0, x1, top, { bar = null } = {}) => {
  k.mat('schrijnwerk');
  k.block(c.s(x0), 0, WALL - 0.02, c.s(x1), top, WALL + 0.05, WIT);
  const inner = (a, b) => {
    k.block(c.s(a), 0, WALL + 0.05, c.s(b), 2.15, WALL + 0.09, ZWART);
    k.pane((c.s(a) + c.s(b)) / 2, 2.3, top - 0.13, b - a, { z: WALL - 0.04, colour: ZWART, glass: '3a4247', cols: 1, rows: 1, frame: 0.05, depth: 0.05 });
  };
  if (bar == null) inner(x0 + 0.11, x1 - 0.11);
  else { inner(x0 + 0.11, bar - 0.05); inner(bar + 0.05, x1 - 0.11); }
  k.block(c.s(x0), 2.17, WALL + 0.05, c.s(x1), 2.27, WALL + 0.09, WIT); // lijst boven de deur
};
/** Regenpijp (zwart) op x vanaf links. */
const pijp = (c, x) => { k.mat('ijzer').block(c.s(x) - 0.045, 0, WALL, c.s(x) + 0.045, 3.2, WALL + 0.1, PIJP); };
/** Dakkapel: voorvlak op z = zf, `x` = midden, `bw` = breedte voorvlak, `y0..yT` = voet..bovenkant lijst, raam `rw` × (ry0..ry1). */
const kapel = (c, x, bw, y0, yT, zf, diepZ, col, { cheek = 'dak', rw, ry0, ry1, rcols = 2, rrows = 3, lijst = null } = {}) => {
  const xm = c.s(x) - bw / 2, xp = c.s(x) + bw / 2;
  k.mat(cheek === 'dak' ? 'dak' : 'baksteen');
  k.block(xm, y0, diepZ, xm + 0.08, yT, zf - 0.2, col); k.block(xp - 0.08, y0, diepZ, xp, yT, zf - 0.2, col); // wangen
  k.slab([[xm, y0], [xp, y0], [xp, yT], [xm, yT]], zf - 0.2, zf, col, { holes: [[[c.s(x) - rw / 2, ry0], [c.s(x) + rw / 2, ry0], [c.s(x) + rw / 2, ry1], [c.s(x) - rw / 2, ry1]]] }); // voorvlak met raamgat
  k.mat('schrijnwerk');
  const xa = c.s(x) - rw / 2, xb = c.s(x) + rw / 2; // witte omlijsting: vier delen rond het raam
  k.block(xa - 0.07, ry0 - 0.06, zf - 0.02, xa, ry1 + 0.07, zf + 0.04, WIT); k.block(xb, ry0 - 0.06, zf - 0.02, xb + 0.07, ry1 + 0.07, zf + 0.04, WIT);
  k.block(xa, ry1, zf - 0.02, xb, ry1 + 0.07, zf + 0.04, WIT); k.block(xa, ry0 - 0.06, zf - 0.02, xb, ry0, zf + 0.04, WIT);
  k.pane(c.s(x), ry0, ry1, rw, { z: zf - 0.06, colour: ZWART, glass: GLAS, cols: rcols, rows: rrows, frame: 0.05, depth: 0.06, bar: 0.04 });
  k.mat('dak').block(xm - 0.12, yT, diepZ, xp + 0.12, yT + 0.14, zf + 0.22, lijst ?? WIT);
};
const schoorsteen = (c, x, yTop, zNok) => { k.mat('baksteen').block(c.s(x) - 0.32, yTop - 1.7, zNok - 0.25, c.s(x) + 0.32, yTop, zNok + 0.25, 'a1633f'); k.mat('ijzer').block(c.s(x) - 0.08, yTop, zNok - 0.08, c.s(x) + 0.08, yTop + 0.55, zNok + 0.08, '6a625a'); };

// ── Lutkenieuwstraat 32 (BAG 0014100010918493, 4,85 m, BAG h 5,78; 1875): lage woning van rode/oranje baksteen onder een pannendak (oranje-bruine dakpannen met mos), witte goot, links de deur met geslepen bovenlicht (ruitvormig glas-in-lood) en nummerbordje, rechts twee hoge witte schuiframen met zwarte roeden en lichtgrijze dorpel, in het dak een zinken dakkapel met wit kozijn en twee zwarte ramen, een schoorsteen.
//    Kleur gemeten: Commons 'Lutkenieuwstraat 32-34.jpg' (Hardscarf, 2017-03-11, CC BY-SA 4.0, bewolkt, 1920×2400, ProPhoto→sRGB), baksteen vak 765,1320,50,500 --wb 372,1540,22,280 (wit kozijn, zelfde licht) → #b17051 (zonder wb #b56f56; controle onder het raam 880,1975,160,60 met wb #926252); dakpan vak 1120,780,230,160 → #b28571; dorpel vak 830,1915,250,22 (wb; 10 % overbelicht) → #9bb1bc; deur vak 405,1530,40,300 → #181b2b (blauwig: gebruikt #1f2326).
//    Schuin gezien (±40°); assen en hoogtes uit de verdwijnpuntsverhouding op de BAG-breedte (4,85 m), hoogtes geschat (deur 3,0 m, eave 3,3 m).
const g32 = gevel('0014100010918493', [-362.6, 220.3], [-364.4, 215.8]);
const BR32 = 'b17051';
huis(k, {
  knoop: 'lk32-voor', W: g32.breedte, mat: 'baksteen', col: BR32, eave: 3.15, winCol: WIT, glass: GLAS,
  rows: [
    raamRij({ x0: 1.68, x1: 2.82, y0: 0.55, y1: 3.1, rows: 5 }),
    raamRij({ x0: 3.25, x1: 4.37, y0: 0.55, y1: 3.1, rows: 5 }),
  ],
  cornice: { y: 3.15, col: WIT, big: 0.9, mat: 'schrijnwerk' },
  roof: { y0: 3.3, y1: 7.7, diep: 4.4, col: DAK, uit: 0.3 },
  extra: (c) => {
    omlijsting(c, { x0: 1.68, x1: 2.82, y0: 0.55, y1: 3.1 }); omlijsting(c, { x0: 3.25, x1: 4.37, y0: 0.55, y1: 3.1 });
    deur(c, 0.28, 1.23, 2.98);
    k.mat('natuursteen').block(c.s(1.34), 1.9, WALL, c.s(1.5), 2.1, WALL + 0.03, 'f2f0ea'); // nummerbordje
    pijp(c, g32.breedte - 0.06);
    kapel(c, 2.4, 1.9, 3.7, 6.0, -0.1, -2.4, '8a97ae', { cheek: 'dak', rw: 1.2, ry0: 4.0, ry1: 5.5, rcols: 2, rrows: 3 });
    schoorsteen(c, 3.0, 8.9, -4.4);
  },
});

// ── Lutkenieuwstraat 34 (BAG 0014100010914000, 5,38 m, BAG h 6,13; 1836): rij van twee kleine schuiframen en rechts de deur met ruitvormig bovenlicht (zelfde stijl als nr. 32), donkerder bruine baksteen met lichte voegen, pannendak.
//    Kleur gemeten: Commons 'Lutkenieuwstraat 32-34.jpg', baksteen vak 1578,1400,30,380 --wb 372,1540,22,280 → #947a6a (9 % overbelicht door de witte voegen: ondergrens → geschat; controle onder raam D 1630,1885,80,45: #806d63); dak = pannen van nr. 32 (geschat).
//    Schuin gezien (±45°, verder weg dan nr. 32); assen uit hetzelfde verdwijnpunt, lengte geschaald op de BAG-breedte (5,38 m).
const g34 = gevel('0014100010914000', [-364.4, 215.8], [-366.4, 210.8]);
const BR34 = '947a6a';
huis(k, {
  knoop: 'lk34-voor', W: g34.breedte, mat: 'baksteen', col: BR34, eave: 3.15, winCol: WIT, glass: GLAS,
  rows: [
    raamRij({ x0: 0.29, x1: 1.47, y0: 0.8, y1: 3.0, rows: 4 }),
    raamRij({ x0: 2.06, x1: 3.23, y0: 0.8, y1: 3.0, rows: 4 }),
  ],
  cornice: { y: 3.15, col: WIT, big: 0.9, mat: 'schrijnwerk' },
  roof: { y0: 3.3, y1: 7.3, diep: 4.0, col: DAK, uit: 0.3 },
  extra: (c) => {
    omlijsting(c, { x0: 0.29, x1: 1.47, y0: 0.8, y1: 3.0 }); omlijsting(c, { x0: 2.06, x1: 3.23, y0: 0.8, y1: 3.0 });
    deur(c, 3.85, 4.8, 3.0);
    pijp(c, g34.breedte - 0.06);
  },
});

// ── Lutkenieuwstraat 36/38 (BAG 0014100010921041, 12,07 m, BAG h 4,91; 1837; twee huizen in één pand, twee voordeuren naast elkaar met één lijst): rode baksteen met witte omlijste schuiframen (links twee hoge met drie kolommen roeden, rechts twee lagere), pannendak met een grote bakstenen dakkapel met witte lijst (links boven), twee zwarte deuren met bovenlicht in het midden.
//    Kleur gemeten: Commons 'Lutkenieuwstraat 36-38.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt, 1920×2400), baksteen vak 875,1350,80,450 (13 % overbelicht: ondergrens → geschat; wit kozijn is hier geheel overbelicht, dus geen wb) → #c7846d (controle pijler links 380,1400,60,300: #b08175; onder W1: #9a6e63); dakpan vak 440,700,200,150 → #9c7461 (mosgroen-bruin); dakkapel baksteen vak 1168,840,32,190 → #947875 (wang 735,915,70,110: #947b7a); zinken wang nr. 32 vak 560,640,60,160 → #8a97ae.
//    Schuin gezien (±40°); assen uit de verdwijnpuntsverhouding over de BAG-breedte (12,07 m), hoogtes geschat (deuren 2,15 m + bovenlicht, eave 3,3 m).
const g36 = gevel('0014100010921041', [-366.4, 210.8], [-370.9, 199.6]);
const BR36 = 'c7846d', KAPEL36 = '947875';
const W36 = [
  { x0: 0.77, x1: 2.18, y0: 0.7, y1: 3.1, rows: 5, cols: 3 },
  { x0: 3.02, x1: 4.34, y0: 0.8, y1: 3.1, rows: 5, cols: 3 },
  { x0: 7.83, x1: 9.25, y0: 0.65, y1: 2.85, rows: 4, cols: 2 },
  { x0: 9.7, x1: 11.2, y0: 0.65, y1: 2.85, rows: 4, cols: 2 },
];
huis(k, {
  knoop: 'lk36-voor', W: g36.breedte, mat: 'baksteen', col: BR36, eave: 3.15, winCol: WIT, glass: GLAS,
  rows: W36.map(raamRij),
  cornice: { y: 3.15, col: WIT, big: 1.1, mat: 'schrijnwerk' },
  roof: { y0: 3.3, y1: 7.6, diep: 5.0, col: DAK36, uit: 0.3 },
  extra: (c) => {
    for (const w of W36) omlijsting(c, w);
    deur(c, 5.19, 7.12, 2.95, { bar: 6.155 });
    pijp(c, g36.breedte - 0.06);
    kapel(c, 3.55, 2.2, 3.85, 6.0, -0.4, -3.6, KAPEL36, { cheek: 'baksteen', rw: 1.0, ry0: 4.0, ry1: 5.45, rcols: 2, rrows: 3 });
  },
});

const delen = [
  { knoop: 'lk32-voor', bag: '0014100010918493', gevel: g32 },
  { knoop: 'lk34-voor', bag: '0014100010914000', gevel: g34 },
  { knoop: 'lk36-voor', bag: '0014100010921041', gevel: g36 },
];
save('lutkenieuwstraat-2', k, delen, { bron: 'docs/panden/lutkenieuwstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
