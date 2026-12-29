// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Zuiderkuipen 19: Academie van Bouwkunst (BAG 0014100010948918, 12,9 m). Westgevel (gazonzijde): zwart lamellenscherm
// (horizontale latten) voor een donkere achterwand met glaspartij, wit sokkelvlak en glazen liftschacht rechts.
// Bron: Commons 34069047 (2014-06-29, CC BY-SA 3.0). Bakken: node scripts/bake/zuiderkuipen-19.mjs. Doc: docs/panden/zuiderkuipen-19.md.
// Maten: foto 1920×1920, S = 100 px/m (gevelbreedte 9,6 m ↔ ±960 px), u = (px−505)/S, y = (1905−py)/S. Lamellen = weinig
// geometrie (één dunne balk per lat, 0,27 m), geen losse spijlen.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { WALL, rect } from './huisKit.mjs';

const k = createKit();
const g = gevel('0014100010948918', [-380.4, 455.9], [-386.9, 463.5]); // a = noordhoek (links gezien vanaf het gazon), b = zuidhoek
const W = g.breedte, L = -W / 2, R = W / 2;
const S = 100, U = (px) => (px - 505) / S, Y = (py) => (1905 - py) / S, s = (u) => L + u;
const C = { lat: '3c3f41', achter: '25282a', wit: 'd2d2cc', kader: 'e4e2dc', paneel: 'abd3eb', glas: '5d6b72', staal: '8d9296' };
const Hblok = Y(510), Hlift = Y(300), uLift0 = U(1180), uLift1 = U(1415), uBlok1 = U(1175);

k.node('zk19-voor');
// donkere achterwand (blok) + witte sokkel
k.mat('pleister').slab(rect(s(0), Y(1450), s(uBlok1), Hblok), 0, WALL, C.achter);
k.mat('pleister').slab(rect(s(U(630)), 0, s(U(1165)), Y(1450)), 0, WALL, C.wit);
// glaspartijen achter de lamellen
k.mat('glas');
const vlak = (u0, u1, y0, y1, z, c) => k.add([[s(u0), y0, z], [s(u1), y0, z], [s(u1), y1, z], [s(u0), y1, z]], [[0, 1, 2, 3]], c);
vlak(U(735), U(1010), Y(1360), Y(995), WALL + 0.02, C.glas);
vlak(U(710), U(1005), Y(835), Y(775), WALL + 0.02, C.glas);
// lamellen: horizontale latten, 0,27 m pitch, over de hele breedte van het blok; iets teruggetrokken waar de ramen zitten
k.mat('ijzer');
for (let y = Y(1450); y < Hblok - 0.05; y += 0.27) k.block(s(0), y, WALL + 0.12, s(uBlok1), y + 0.07, WALL + 0.45, C.lat, { skip: ['back', 'bottom', 'left'] });
// kader bovenaan en verticale regels (grof, voor de herkenning)
k.block(s(0), Hblok - 0.1, WALL + 0.1, s(uBlok1), Hblok, WALL + 0.5, C.lat, { skip: ['back', 'bottom'] });
for (const px of [505, 640, 770, 905, 1040, 1170]) k.block(s(U(px)), Y(1450), WALL + 0.08, s(U(px)) + 0.06, Hblok, WALL + 0.14, C.lat, { skip: ['back', 'bottom', 'left', 'top'] });
// liftschacht: stalen kader, lichtblauwe panelen, dwarsbanden per verdieping
{
  const x0 = s(uLift0), x1 = s(uLift1), z = WALL + 0.3;
  k.mat('glas'); vlak(uLift0, uLift1, 0.15, Hlift - 0.2, z, C.paneel);
  for (const [a, b] of [[Y(550), Y(420)], [Y(1030), Y(960)], [Y(1260), Y(1190)]]) vlak(uLift0 + 0.2, uLift1 - 0.2, b, a, z + 0.015, C.glas);
  k.mat('schrijnwerk');
  k.block(x0, 0, WALL, x0 + 0.2, Hlift, z + 0.12, C.kader, { skip: ['back', 'bottom'] });
  k.block(x1 - 0.2, 0, WALL, x1, Hlift, z + 0.12, C.kader, { skip: ['back', 'bottom'] });
  k.block(x0, Hlift - 0.2, WALL, x1, Hlift, z + 0.12, C.kader, { skip: ['back', 'bottom'] });
  for (let y = 1.2; y < Hlift - 0.3; y += 1.2) k.block(x0 + 0.2, y, z, x1 - 0.2, y + 0.1, z + 0.06, C.staal, { skip: ['back', 'bottom'] });
  k.mat('ijzer'); // verticale lamel naast de schacht
  k.block(s(uLift1) + 0.05, Y(1450), WALL + 0.1, s(uLift1) + 0.3, Y(410), WALL + 0.2, C.lat, { skip: ['back', 'bottom'] });
}
save('zuiderkuipen-19', k, [{ knoop: 'zk19-voor', bag: '0014100010948918', gevel: g }], { bron: 'docs/panden/zuiderkuipen-19.md', append: true });
console.log('breedte', W.toFixed(2), 'uit', g.uit.toFixed(2));
