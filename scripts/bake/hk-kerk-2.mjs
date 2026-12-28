// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hoogkerk, Kerkstraat (plak 2): de Hervormde kerk (BAG 0014100010911095; westgevel met dakruiter, zuidgevel van het oostdeel, noordgevels),
// café De Brug (…915864), de drie huizen van 1915 (…922885, …929238, …936951) en het rode huis Hoendiep 206 (…938232).
// Bakken: node scripts/bake/hk-kerk-2.mjs. Bronnen/gezien/geschat/gemeten kleuren: docs/panden/hk-kerk-2.md.
// Assen per knoop: x rechts gezien vanaf buiten (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { zuinigePane, roofBack, WALL, rect } from './huisKit.mjs';
import { gat, boogRaam, dakKnoop } from './hkKit.mjs';

const k = createKit();
zuinigePane(k);
const WIT = 'e9e4d6';
const KERK = '0014100010911095';

// ── Hervormde kerk (BAG …911095, rijksmonument 18750, 1250). Schil (BAG) blijft het volume; wij leggen gevels, de dakruiter en de nok erop.
//    Hoogtes: nok 13,7 m, goot nog 7,6 (schip) / 6,7 (oostdeel) uit 3D BAG; dakruiter (BAG-schaft 17,9) uit kerk-west: onderkant 12,8, ui-bol ~19 m, vaan ~21 m.
//    Kleur: west = gemeten (--zon, avondzon): baksteen vak 690,740,30,150 → #875736; groen dakruiter vak 760,380,28,60 → #212a27; stucco topgevel overbelicht → geschat #d9cfa6.
//    Zuid/noord = bewolkt, geschat: baksteen zuid #8d705f (vak 620,640,60,100), noord #80756f (vak 480,760,150,120), dak #7a6a61 (vak 700,430,300,80).
const K_W = '875736', K_Z = '8d705f', K_N = '80756f', K_STUC = 'd9cfa6', K_GROEN = '212a27', K_LEI = '6a6e72';
const gKw = gevel(KERK, [-4372.3, 337.4], [-4372.7, 326.3]);
{
  const W = gKw.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('kk-west');
  const up = [3.57, 6.0, 8.27].map((m) => [s(m), 2.8, 5.1, 1.0]), lo = [3.57, 6.0, 8.27].map((m) => [s(m), 0.15, 1.8, 1.0]);
  k.mat('baksteen').slab(rect(L, 0, R, 7.35), 0, WALL, K_W, { holes: [...up, ...lo].map(([cx, y0, y1, w]) => gat(k, cx, y0, y1, w)) });
  for (const [cx, y0, y1, w] of up) boogRaam(k, cx, y0, y1, w, 0, { ring: WIT, glass: '9ba597', cols: 2, rows: 4 });
  for (const [cx, y0, y1, w] of lo) boogRaam(k, cx, y0, y1, w, 0, { ring: WIT, glass: '9ba597', cols: 2, rows: 3 });
  for (const m of [3.57, 6.0, 8.27]) k.mat('natuursteen').block(s(m) - 0.5, 1.84, WALL - 0.01, s(m) + 0.5, 2.76, WALL + 0.02, '4a443f'); // donker veld tussen de ramen
  k.mat('natuursteen').block(L - 0.04, 7.2, 0.02, R + 0.04, 7.45, WALL + 0.06, '6e4a3a'); // rollaag onder de topgevel
  k.mat('baksteen').slab([[L - 0.02, 7.45], [R + 0.02, 7.45], [0, 13.78]], 0, WALL + 0.02, K_W); // bakstenen rand van de topgevel
  k.mat('pleister').slab([[L + 0.7, 7.55], [R - 0.7, 7.55], [0, 13.15]], 0, WALL + 0.05, K_STUC); // gepleisterd veld
  k.mat('schrijnwerk').block(-0.17, 9.9, WALL + 0.05, 0.17, 10.8, WALL + 0.09, '3b3a37'); // galmgat
  // dakruiter (achthoek, op de nok): lei-voet, witte lijst, groene houten kast met galmgaten, loden kap, ui, spits en vaan
  const tw = [(-4369.7 - gKw.anker[0]) * gKw.rechts[0] + (331.4 - gKw.anker[1]) * gKw.rechts[1], (-4369.7 - gKw.anker[0]) * gKw.normaal[0] + (331.4 - gKw.anker[1]) * gKw.normaal[1]];
  k.at({ x: tw[0], y: 12.8, z: tw[1], yaw: Math.PI / 8 }, () => {
    k.mat('dak');
    k.turned(0, 0, 0, [[0, 1.5], [2.2, 1.3]], K_LEI, { n: 8 });
    k.mat('pleister');
    k.turned(0, 0, 0, [[2.2, 1.3], [2.2, 1.8], [2.5, 1.8], [2.5, 1.6]], WIT, { n: 8 });
    k.mat('schrijnwerk');
    k.turned(0, 0, 0, [[2.5, 1.55], [4.4, 1.5]], K_GROEN, { n: 8 });
    k.mat('pleister');
    k.turned(0, 0, 0, [[4.4, 1.5], [4.4, 1.85], [4.75, 1.85], [4.75, 1.6]], WIT, { n: 8 });
    k.mat('dak');
    k.turned(0, 0, 0, [[4.75, 1.6], [5.3, 1.0], [5.7, 0.55]], K_LEI, { n: 8 });
    k.turned(0, 0, 0, [[5.7, 0.55], [5.9, 0.72], [6.25, 0.78], [6.55, 0.55], [6.8, 0.22], [6.95, 0.1]], '7c8084', { n: 10 });
    k.turned(0, 0, 0, [[6.95, 0.07], [8.4, 0.03]], '2a2c2e', { n: 6 });
    k.mat('natuursteen'); k.block(-0.02, 8.0, -0.25, 0.02, 8.35, 0.25, 'c9a043'); // windvaan
    for (let i = 0; i < 4; i++) { // galmgaten op de cardinale vlakken (witte omlijsting, grijs lamellenglas)
      k.at({ yaw: (Math.PI / 2) * i }, () => {
        k.mat('pleister'); k.block(-0.34, 2.9, 1.4, 0.34, 4.1, 1.46, WIT);
        k.mat('glas'); k.block(-0.26, 2.95, 1.45, 0.26, 4.0, 1.48, '6b7478');
      });
    }
  });
}
// zuidgevel van het oostdeel (9,5 m; deur + twee boogramen), schaal uit Commons 'kerk - zuidzijde' (2014, bewolkt, ~87 px/m): posities van de linkerhoek (west) gemeten op de foto, rechts van 7 m niet zichtbaar (geschat)
const gKz = gevel(KERK, [-4344.8, 335.9], [-4354.3, 335.7]);
{
  const W = gKz.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('kk-zuid');
  const wA = [s(2.16), 3.6, 5.9, 0.98, 0.45], wB = [s(4.97), 4.1, 6.0, 1.1, 0.5], dr = [s(5.5), 0, 3.4, 1.9, 0.95];
  k.mat('baksteen').slab(rect(L, 0, R, 6.6), 0, WALL, K_Z, { holes: [wA, wB, dr].map(([cx, y0, y1, w, r]) => gat(k, cx, y0, y1, w, r)) });
  for (const [cx, y0, y1, w, r] of [wA, wB]) boogRaam(k, cx, y0, y1, w, r, { ring: WIT, glass: '1f2a2b', cols: 1, rows: 3, rim: 0.16 });
  boogRaam(k, dr[0], dr[1], dr[2], dr[3], dr[4], { ring: WIT, glass: '1b2422', deur: true, rim: 0.25 });
  k.mat('natuursteen').block(s(3.97), 3.55, WALL - 0.02, s(6.8), 3.95, WALL + 0.1, '9d5a45'); // rood natuurstenen plaat boven de deur
  k.mat('natuursteen').block(L - 0.02, 6.5, 0.02, R + 0.02, 6.7, WALL + 0.14, '3a3f43'); // goot
}
// noordgevels (schip x −4363,8…−4354,5 en oostdeel): rondboogramen in een witte nis en een fries van blinde boogjes; geschat uit één schuine foto (Commons 'kerk - noordoosten', bewolkt)
for (const [naam, a, b, eave] of [['kk-noord1', [-4363.8, 325.9], [-4354.5, 325.7], 7.5], ['kk-noord2', [-4354.5, 326.9], [-4345.0, 326.7], 6.7]]) {
  const g = gevel(KERK, a, b);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node(naam);
  const ws = [[s(2.6), 1.8, 5.2, 1.5, 0.75], [s(W - 2.6), 1.8, 5.2, 1.5, 0.75]];
  k.mat('baksteen').slab(rect(L, 0, R, eave), 0, WALL, K_N, { holes: ws.map(([cx, y0, y1, w, r]) => gat(k, cx, y0, y1, w, r)) });
  for (const [cx, y0, y1, w, r] of ws) boogRaam(k, cx, y0, y1, w, r, { ring: 'e6e0cf', glass: '27342f', cols: 1, rows: 4, rim: 0.3 });
  for (let i = 0; i < Math.floor(W / 1.03); i++) k.mat('pleister').slab(gat(k, L + 0.6 + i * 1.03, 5.55, 6.15, 0.62, 0.31), 0, WALL + 0.03, 'dcd3bd'); // blinde boogjes
  k.mat('natuursteen').block(L - 0.02, eave - 0.1, 0.02, R + 0.02, eave + 0.1, WALL + 0.14, '3a3f43'); // goot
}

// ── Café De Brug (BAG …915864, 1915, 7,8 m aan de Kerkstraat): olijfgele stuc, donkere plint, drie boogornamenten in rode steen, hoekdakje met crème dakrand en donkere pannen. Dashcam Mapillary 2019 (grazend, onderbelicht) → alle kleuren geschat.
const gBr = gevel('0014100010915864', [-4398.6, 360.2], [-4398.4, 352.4]);
{
  const W = gBr.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node('db-oost');
  const BR = '8c7b52', TR = 'cfc27d';
  const o = [[s(0.55), 0, 2.3, 0.8, 0], [s(1.85), 0.9, 2.4, 0.8, 0], [s(3.9), 0, 2.45, 1.5, 0], [s(6.5), 0.9, 2.4, 1.0, 0]];
  k.mat('pleister').slab(rect(L, 0.35, R, 3.4), 0, WALL, BR, { holes: o.map(([cx, y0, y1, w]) => gat(k, cx, Math.max(y0, 0.35), y1, w)) });
  k.mat('pleister').block(L, 0, 0, R, 0.35, WALL, '2e3236'); // plint
  for (const [cx, y0, y1, w] of o) {
    const deur = y0 === 0;
    boogRaam(k, cx, Math.max(y0, 0.35), y1, w, 0, deur ? { ring: TR, glass: '231f1a', deur: true, rim: 0.0 } : { ring: TR, glass: '2a3a38', cols: 2, rows: 3, rim: 0.07, bar: TR });
    k.mat('baksteen').slab(gat(k, cx, y1 + 0.12, y1 + 0.5, w + 0.5, 0.22), 0, WALL + 0.03, '9e4a3c'); // rood boogornament
  }
  k.mat('pleister').block(L - 0.1, 3.4, 0, R + 0.1, 3.72, WALL + 0.4, 'd3c58a'); // crème dakrand
}
const gBd = dakKnoop(k, 'db-dak', gBr, null, [[-4398.6, 360.2], [-4398.4, 352.4], [-4418.6, 352.2], [-4418.6, 357.4], [-4416.5, 357.4], [-4415.5, 359.6]], 3.72, 6.3, '3a3d42', 0.4);

// ── Drie huizen van 1915 (BAG …922885, …929238, …936951): oostgevels aan de Kerkstraat, bovenverdieping grijs gelakt kunststof delen, beneden donkere pui met winkelruit; alleen grazend gezien (Mapillary 2019/2020) → alles geschat.
const huis = (naam, bag, a, b, eave, uiten) => {
  const g = gevel(bag, a, b);
  const W = g.breedte, L = -W / 2, R = W / 2, s = (m) => L + m;
  k.node(naam);
  const up = uiten.up.map((m) => [s(m), 3.75, eave - 0.9, 0.9]), lo = uiten.lo.map(([m, w, y1]) => [s(m), 0.55, y1, w]);
  k.mat('pleister').slab(rect(L, 3.1, R, eave), 0, WALL, '8d9195', { holes: up.map(([cx, y0, y1, w]) => gat(k, cx, y0, y1, w)) });
  k.mat('pleister').slab(rect(L, 0, R, 3.1), 0, WALL, '3a3d44', { holes: lo.map(([cx, y0, y1, w]) => gat(k, cx, y0, y1, w)) });
  for (const [cx, y0, y1, w] of up) boogRaam(k, cx, y0, y1, w, 0, { ring: WIT, glass: '566a76', cols: 1, rows: 2, rim: 0.08 });
  for (const [cx, y0, y1, w] of lo) boogRaam(k, cx, y0, y1, w, 0, { ring: WIT, glass: '3c4a52', cols: w > 2 ? 3 : 1, rows: 1, rim: 0.08 });
  k.mat('natuursteen').block(L - 0.02, eave, 0, R + 0.02, eave + 0.3, WALL + 0.1, '80848a'); // plat dak: rand
  return g;
};
const gH1 = huis('h1915-a', '0014100010922885', [-4398, 330.3], [-4397.8, 327], 6.3, { up: [1.65], lo: [[1.65, 2.2, 2.6]] });
const gH2 = huis('h1915-b', '0014100010929238', [-4397.8, 327], [-4397.4, 321.1], 6.3, { up: [1.5, 4.3], lo: [[1.6, 1.9, 2.6], [4.2, 2.8, 2.6]] });
const gH3 = huis('h1915-c', '0014100010936951', [-4397.1, 321.2], [-4396.7, 315.4], 5.3, { up: [1.5, 4.3], lo: [[1.5, 1.5, 2.5], [4.0, 2.4, 2.6]] });

// ── Hoendiep 206 (BAG …938232, 1916; 'Koets'): rode baksteen met crème gebosseerde omlijstingen, wit schrijnwerk, donkere plint, deur met bovenlicht in de hoekpartij, topgevel/dakkapel links. Commons 'Hoogkerk - postkantoor' (bewolkt, schuin, ±35°): kleur geschat (#ab6d59), indeling uit de foto geschat.
const gRh = gevel('0014100010938232', [-4342.7, 354.1], [-4327.9, 350.9]);
{
  const W = gRh.breedte, L = -W / 2, R = W / 2, s = (m) => L + W - m; // m = afstand van de rechterhoek
  k.node('rh-zuid');
  const RB = 'ab6d59';
  const upW = [1.7, 3.7, 6.6, 8.6, 10.5, 12.4].map((m) => [s(m), 3.7, 5.5, 1.0]);
  const loW = [[s(4.0), 0.5, 2.8, 1.1], [s(6.8), 0.5, 2.9, 1.7], [s(8.8), 0.5, 2.9, 1.5], [s(11.2), 0.5, 2.8, 1.0], [s(12.8), 0.5, 2.8, 1.0]];
  const dr = [s(1.26), 0, 2.1, 1.0], tl = [s(1.26), 2.45, 3.1, 1.0];
  k.mat('baksteen').slab(rect(L, 0.55, R, 6.6), 0, WALL, RB, { holes: [...upW, ...loW, dr, tl].map(([cx, y0, y1, w]) => gat(k, cx, Math.max(y0, 0.55), y1, w)) });
  k.mat('pleister').block(L, 0, 0, R, 0.55, WALL + 0.02, '3a2f2c'); // donkere plint
  for (const [cx, y0, y1, w] of [...upW, ...loW, tl]) boogRaam(k, cx, y0, y1, w, 0, { ring: WIT, glass: '6d7478', cols: 1, rows: 3, rim: 0.07 });
  boogRaam(k, dr[0], 0.55, dr[2], dr[3], 0, { ring: '6b4a2a', glass: '5a3a1e', deur: true, rim: 0.1 });
  for (const [cx, y0, y1, w] of [...upW, ...loW]) k.mat('natuursteen').block(cx - w / 2 - 0.22, y1 + 0.1, WALL - 0.02, cx + w / 2 + 0.22, y1 + 0.24, WALL + 0.08, 'b3ada0'); // graniet lateien
  k.mat('pleister').block(L - 0.1, 6.6, 0, R + 0.1, 6.9, WALL + 0.3, 'd9cfa6'); // kroonlijst
  roofBack(k, L - 0.12, R + 0.12, 6.9, 9.4, 4.5, '8a4a35', { uit: 0.4 });
  k.mat('pleister').slab([[s(10.3) - 1.7, 6.9], [s(10.3) + 1.7, 6.9], [s(10.3), 8.7]], 0, WALL + 0.05, 'd9cfa6'); // dakkapel-topgevel links
  k.mat('schrijnwerk').block(s(10.3) - 0.5, 7.3, WALL + 0.04, s(10.3) + 0.5, 8.2, WALL + 0.09, WIT);
}

const delen = [
  { knoop: 'kk-west', bag: KERK, gevel: gKw, schil: { hoogte: 13.7, helling: 0 } },
  { knoop: 'kk-zuid', bag: KERK, gevel: gKz, schil: false },
  { knoop: 'kk-noord1', bag: KERK, gevel: gevel(KERK, [-4363.8, 325.9], [-4354.5, 325.7]), schil: false },
  { knoop: 'kk-noord2', bag: KERK, gevel: gevel(KERK, [-4354.5, 326.9], [-4345.0, 326.7]), schil: false },
  { knoop: 'db-oost', bag: '0014100010915864', gevel: gBr },
  { knoop: 'db-dak', bag: '0014100010915864', gevel: gBd, schil: false },
  { knoop: 'h1915-a', bag: '0014100010922885', gevel: gH1 },
  { knoop: 'h1915-b', bag: '0014100010929238', gevel: gH2 },
  { knoop: 'h1915-c', bag: '0014100010936951', gevel: gH3 },
  { knoop: 'rh-zuid', bag: '0014100010938232', gevel: gRh },
];
save('hk-kerk-2', k, delen, { bron: 'docs/panden/hk-kerk-2.md', dakKleur: '#7a6a61', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
