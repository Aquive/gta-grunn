// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Reitemakersrijge 13: Telefooncentrale PTT/KPN (1958), BAG 0014100010916189. Alleen de zuidwestgevel aan het gazon
// (Zuiderkuipen-kant, 53,5 m, gezien op Commons 31368564, 2013-04-01, CC BY-SA 3.0): linkervleugel met balkons, brede
// baksteenpui met cortenstalen entreeblok en KPN-logo, terugliggende bovenbouw met rijen kleine ramen.
// Bakken: node scripts/bake/reitemakersrijge-13.mjs. Bronnen/kleuren: docs/panden/reitemakersrijge-13.md.
// Maten: foto-pixels → meters met S = 33,06 px/m (afgeleid uit bouwhoogte 17,09 m = 565 px); u = (px−250)/S langs de gevel
// (linkerhoek = px 250, bevestigd door de BAG-breedte en de camerapositie uit de Commons-coördinaten), y = (715−py)/S.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { WALL, rect, cornice } from './huisKit.mjs';
import { loadMerkFonts, merkBord, schijf } from './merk.mjs';

await loadMerkFonts();
const k = createKit();
const g = gevel('0014100010916189', [-410.6, 432.7], [-362.7, 456.6]); // a = west (links vanaf het gazon), b = oost
const W = g.breedte, L = -W / 2, R = W / 2;
const S = 33.06, U = (px) => (px - 250) / S, Y = (py) => (715 - py) / S, s = (u) => L + u;
const C = {
  baksteen: 'b98b66', // gemeten: gemiddelde van 4 zonvakken (--zon), docs/panden/reitemakersrijge-13.md
  corten: '5b4332', // gemeten (--zon), 3 vakken
  band: 'd9c9ab', // lijsten (overbelicht: ondergrens, geschat)
  wit: 'e6e3da', // kozijnen (overbelicht: geschat)
  glas: '55677b', // spiegelend glas (geschat)
  donker: '15181a',
  pijp: '5d7466',
  beton: 'd6ccb8',
  rail: '2a2e30',
};
const Hup = Y(150), Hlow = Y(348), Hwing = Y(245); // 17,1 / 11,1 / 14,2 m
const xe = U(1570); // einde bovenbouw (daarachter schuilt de gevel achter de Academie; geschat)

// ---- ramen: gaten in de muur, glas teruggelegd, kozijnring ----
const wins = []; // { u, y0, y1, w }
const raam = (u, y0, y1, w = 1.12) => wins.push({ u, y0, y1, w });
const wingCols = [312, 374, 436, 498].map(U);
const mainCols = []; for (let c = 586; U(c) < W - 0.9; c += 61.7) mainCols.push(U(c));
const fl = [[Y(655), Y(585)], [Y(548), Y(478)], [Y(440), Y(376)]];
const kopX0 = U(735), kopX1 = U(1175); // cortenblok
for (const u of wingCols) { for (const [a, b] of fl) raam(u, a, b); raam(u, Y(350), Y(280), 1.2); }
for (const u of mainCols) fl.forEach(([a, b], i) => { if (i < 2 && u > kopX0 + 0.3 && u < kopX1 - 0.3) return; raam(u, a, b); });
const upCols = []; for (let c = 619; c < 1460; c += 55.5) upCols.push(U(c));
for (const u of upCols) { raam(u, Y(287), Y(238), 1.03); raam(u, Y(345) + 0.02, Y(322), 1.0); }
const topCols = []; for (let c = 492; c < 1460; c += 67.7) topCols.push(U(c));
for (const u of topCols) raam(u, Y(200), Y(172), 0.95);

const outline = [[L, 0], [R, 0], [R, Hlow], [s(xe), Hlow], [s(xe), Hup], [s(U(415)), Hup], [s(U(415)), Hwing], [L, Hwing]];
const holes = wins.map((w) => rect(s(w.u - w.w / 2), w.y0, s(w.u + w.w / 2), w.y1));
k.node('rr13-voor');
k.mat('baksteen').slab(outline, 0, WALL, C.baksteen, { holes });

// ramen: glas (teruggelegd) + kozijnring + dwarsroede
const GZ = 0.05, FZ = 0.07, F = 0.065;
for (const w of wins) {
  const x0 = s(w.u - w.w / 2), x1 = s(w.u + w.w / 2), y0 = w.y0, y1 = w.y1;
  k.mat('glas').add([[x0, y0, GZ], [x1, y0, GZ], [x1, y1, GZ], [x0, y1, GZ]], [[0, 1, 2, 3]], C.glas);
  const q = (a, b, c, d) => k.mat('schrijnwerk').add([[a, b, FZ], [c, b, FZ], [c, d, FZ], [a, d, FZ]], [[0, 1, 2, 3]], C.wit);
  q(x0, y0, x1, y0 + F); q(x0, y1 - F, x1, y1); q(x0, y0 + F, x0 + F, y1 - F); q(x1 - F, y0 + F, x1, y1 - F);
  if (y1 - y0 > 1.5) { const yb = y0 + (y1 - y0) * 0.36; q(x0 + F, yb - 0.03, x1 - F, yb + 0.03); }
}

// plint: luchtroosters onder elke raamkolom
k.mat('glas');
for (const u of [...wingCols, ...mainCols]) {
  if (u > kopX0 - 0.1 && u < kopX1 + 0.1) continue;
  k.add([[s(u - 0.55), 0.25, WALL + 0.012], [s(u + 0.55), 0.25, WALL + 0.012], [s(u + 0.55), 0.68, WALL + 0.012], [s(u - 0.55), 0.68, WALL + 0.012]], [[0, 1, 2, 3]], C.donker);
}

// lijsten: kroonlijst bovenbouw en vleugel, stenen band boven de pui (onder de terrasreling)
cornice(k, s(U(415)), s(xe), Hup, C.band, 0.9, 'natuursteen');
cornice(k, L, s(U(560)), Hwing, C.band, 0.8, 'natuursteen');
cornice(k, s(U(560)), R, Hlow - 0.02, C.band, 0.8, 'natuursteen');
// balkonrail vleugel
k.mat('ijzer');
k.block(s(U(290)), Y(350), WALL, s(U(520)), Y(344), WALL + 0.05, C.rail, { skip: ['back', 'bottom'] }); // balkonrail vleugel (dun)
// regenpijpen
k.mat('ijzer');
for (const [px, y0, y1] of [[555, 0, Hlow], [740, 0, Hlow], [1360, 0, Hlow], [590, Hlow, Hup - 0.1], [868, Hlow, Hup - 0.1], [1203, Hlow, Hup - 0.1]]) {
  k.block(s(U(px)) - 0.05, y0, WALL, s(U(px)) + 0.05, y1, WALL + 0.11, C.pijp, { skip: ['back', 'bottom', 'top'] });
}

// cortenblok: panelen voor de pui (eerste twee verdiepingen), kleine ramen, vide met entree en inrit
{
  const T = 0.35, y1 = Y(460);
  const x0 = s(kopX0), x1 = s(kopX1);
  const hs = [];
  const kl = [767, 831, 893, 955, 1018, 1080, 1143].map(U);
  for (const u of kl) hs.push(rect(s(u - 0.38), Y(540), s(u + 0.38), Y(488)));
  const vest = [s(U(760)), s(U(865))], inrit = [s(U(877)), s(U(1030))];
  hs.push(rect(vest[0], 0.01, vest[1], Y(607)), rect(inrit[0], 0.01, inrit[1], Y(612)));
  k.mat('steenplaat').slab(rect(x0, 0.01, x1, y1), 0.01, T, C.corten, { holes: hs });
  k.mat('glas');
  for (const u of kl) k.add([[s(u - 0.38), Y(540), 0.2], [s(u + 0.38), Y(540), 0.2], [s(u + 0.38), Y(488), 0.2], [s(u - 0.38), Y(488), 0.2]], [[0, 1, 2, 3]], C.glas);
  k.add([[vest[0], 0, 0.16], [vest[1], 0, 0.16], [vest[1], Y(607), 0.16], [vest[0], Y(607), 0.16]], [[0, 1, 2, 3]], '2f4046');
  k.add([[inrit[0], 0, 0.16], [inrit[1], 0, 0.16], [inrit[1], Y(612), 0.16], [inrit[0], Y(612), 0.16]], [[0, 1, 2, 3]], C.donker);
  k.mat('schrijnwerk').block(vest[0] - 0.05, Y(607), 0, vest[1] + 0.05, Y(607) + 0.1, T + 0.9, C.wit, { skip: ['back', 'bottom'] }); // luifel entree
  k.mat('pleister').block(s(U(1030)) + 0.03, 0, 0.02, s(U(1052)), Y(612), T, C.beton, { skip: ['back', 'bottom'] }); // betonnen stijl naast de inrit
  // luchtspleten rechts (vijf)
  k.mat('glas');
  for (let i = 0; i < 5; i++) { const yy = Y(600 + i * 13.5); k.add([[s(U(1130)), yy, T + 0.01], [s(U(1160)), yy, T + 0.01], [s(U(1160)), yy + 0.15, T + 0.01], [s(U(1130)), yy + 0.15, T + 0.01]], [[0, 1, 2, 3]], C.donker); }
  // KPN: beeldmerk (bol met kroon, vereenvoudigd) en letters
  const lx = s(U(923)), ly = Y(572);
  k.mat('neon');
  schijf(k, lx, ly, T + 0.03, 0.62, '8fc43f', 0.04, 20);
  schijf(k, lx - 0.12, ly + 0.2, T + 0.07, 0.3, '6fb4e6', 0.03, 14);
  schijf(k, lx + 0.02, ly - 0.14, T + 0.07, 0.26, 'f4f1e0', 0.03, 12);
  merkBord(k, 'KPN', { x: s(U(986)), y: ly - 0.5, z: T + 0.02, w: 2.2, h: 1.0, tekst: 'kpn', bord: false, fg: '1f2f86', font: 'varela', frac: 0.8, depth: 0.04 });
}

const delen = [{ knoop: 'rr13-voor', bag: '0014100010916189', gevel: g }];
save('reitemakersrijge-13', k, delen, { bron: 'docs/panden/reitemakersrijge-13.md', append: true });
console.log('breedte', W.toFixed(2), 'uit', g.uit.toFixed(2), 'ramen', wins.length);
