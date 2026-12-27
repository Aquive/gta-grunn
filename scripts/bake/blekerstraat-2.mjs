// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Blekerstraat, plak 2 (docs/panden/blekerstraat-2.md): alleen Blekerstraat 12, voormalige Meubelfabriek Nederland
// (BAG 0014100010929775, jugendstil 1905, rijksmonument; Commons 'Blekerstraat 12 (Meubelfabriek Nederland)', 2010-06-04).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { WALL, rect, roofBack } from './huisKit.mjs';

const k = createKit();
{ const b0 = k.block; k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
// Kleuren: gemeten met scripts/fotokleur.mjs op Commons c11075913 (zonfoto, `--zon`), zie docs/panden/blekerstraat-2.md
const C = {
  brick: '6e5941',   // pijler rechts 1250,860,180,740 (--zon)
  stone: '888a7c',   // crÃ¨me natuursteen, plint rechts 1210,2200,200,400 (--zon)
  white: 'd9d6cc',   // kozijnen: overbelicht op de foto â geschat
  door: '20232a',    // deur 820,2300,120,300 (--zon)
  glass: '1a1d23',   // glas 840,2300,150,250 (--zon)
  roof: '3a3d42',    // geschat
};
const g = gevel('0014100010929775', [-683.8, 277], [-689.7, 286.3]); // links = noord (Aweg-kant), rechts = zuid (12-1)
const W = g.breedte, L = -W / 2, R = W / 2;
const EAVE = 9.0; // foto: ~9 m tot de luifel; BAG-hoogte 8,74 m
const arcHole = (x0, x1, y0, ySpring, rise, n = 10) => {
  const top = k.roundTop((x0 + x1) / 2, ySpring, x1 - x0, { n, rise }); // links â rechts
  return [[x0, y0], [x1, y0], ...top.reverse()];
};
// indeling (m vanaf links, uit de foto herschaald op 11 m): pijler 1,1 | raam 2,25 | steenpijler 1,4 | deur 4,0 | pijler 2,25
const xL1 = L + 1.1, xL2 = xL1 + 2.25, xD1 = xL2 + 1.4, xD2 = xD1 + 4.0; // xL1..xL2 = linker boogvenster, xD1..xD2 = deuropening
const SILL = 4.9, BAYTOP = 8.55;
k.node('bl12-voor');
const holes = [
  arcHole(xL1, xL2, 0.35, 3.55, 0.7),
  arcHole(xD1, xD2, 0.2, 3.9, 0.6),
  rect(L + 1.1, SILL, R - 2.25, BAYTOP), // erker met glas (grote ramen op de verdieping)
];
k.mat('baksteen').slab(rect(L, 0, R, EAVE), 0, WALL, C.brick, { holes });
// natuurstenen delen
k.mat('natuursteen');
k.block(xL2, 0, 0, xD1, SILL, WALL + 0.1, C.stone); // middenpijler met reliÃ«f
k.block(R - 2.25 - 0.02, 0, 0, R + 0.02, 2.1, WALL + 0.12, C.stone); // plint van de rechterpijler
k.block(R - 2.25, SILL - 0.18, 0, R, SILL + 0.1, WALL + 0.1, C.stone); // band onder de bovenste verdieping
k.block(R - 2.25, 6.9, 0, R, 7.1, WALL + 0.08, C.stone);
k.block(R - 2.25, 8.6, 0, R, 8.85, WALL + 0.08, C.stone);
k.block(L, SILL - 0.15, 0, L + 1.1, SILL + 0.1, WALL + 0.08, C.stone); // linkerpijler: banden
k.block(L, 6.8, 0, L + 1.1, 7.0, WALL + 0.08, C.stone);
k.block(L - 0.02, 0, 0, L + 1.1, 0.5, WALL + 0.1, C.stone);
k.block(xL1 - 0.05, 0.25, 0, xL2 + 0.05, 0.4, WALL + 0.12, C.stone); // dorpel linkerraam
k.block(xD1 - 0.05, 0.1, 0, xD2 + 0.05, 0.22, WALL + 0.35, C.stone); // stoep deur
// erker: witte gebogen kroonlijst (borstwering met consoles) en luifel
k.mat('pleister');
const bx0 = L + 1.1, bx1 = R - 2.25;
k.block(bx0 - 0.1, SILL - 0.4, 0, bx1 + 0.1, SILL + 0.05, WALL + 0.35, C.white); // borstwering van de erker
k.block(bx0 - 0.1, BAYTOP, 0, bx1 + 0.1, EAVE + 0.15, WALL + 0.65, C.white); // luifel
for (let x = bx0 + 0.2; x < bx1; x += 0.55) k.block(x, EAVE - 0.35, WALL + 0.35, x + 0.12, EAVE, WALL + 0.6, C.white); // klossen
// kozijnen en glas
k.mat('schrijnwerk');
const zf = WALL - 0.1;
const col = [bx0, bx0 + 1.8, bx0 + 3.9, bx0 + 6.8, bx1]; // verdeling erker (foto: smal, midden, breed, smal)
for (const x of col) k.block(x - 0.05, SILL, zf, x + 0.05, BAYTOP, zf + 0.12, C.white);
k.block(bx0, SILL, zf, bx1, SILL + 0.1, zf + 0.12, C.white);
k.block(bx0, BAYTOP - 0.1, zf, bx1, BAYTOP, zf + 0.12, C.white);
k.block(bx0, 7.15, zf, bx1, 7.25, zf + 0.1, C.white); // kalf: boven de kalf boogvelden
k.mat('glas').add([[bx0, SILL, zf + 0.02], [bx1, SILL, zf + 0.02], [bx1, BAYTOP, zf + 0.02], [bx0, BAYTOP, zf + 0.02]], [[0, 1, 2, 3]], C.glass);
// linker boogvenster
k.mat('schrijnwerk');
{
  const w = xL2 - xL1, xm = (xL1 + xL2) / 2;
  k.block(xL1, 0.4, zf, xL1 + 0.07, 3.55, zf + 0.1, C.white); k.block(xL2 - 0.07, 0.4, zf, xL2, 3.55, zf + 0.1, C.white);
  k.block(xL1, 2.1, zf, xL2, 2.18, zf + 0.1, C.white);
  k.mat('glas').add([[xL1, 0.4, zf + 0.02], [xL2, 0.4, zf + 0.02], [xL2, 3.55, zf + 0.02], [xL1, 3.55, zf + 0.02]], [[0, 1, 2, 3]], C.glass);
  const arcPts = k.roundTop(xm, 3.55, w, { n: 10, rise: 0.7 });
  k.mat('glas').add([[xL1, 3.55, zf + 0.02], ...arcPts.slice(1, -1).map((p) => [p[0], p[1], zf + 0.02]), [xL2, 3.55, zf + 0.02]].reverse(), [Array.from({ length: arcPts.length }, (_, i) => i)], C.glass);
  k.mat('natuursteen').arch(xm, 3.55, w + 0.1, 0.7, 0.14, WALL - 0.02, WALL + 0.07, C.stone);
}
// deur met zijlicht en bovenlicht
{
  k.mat('schrijnwerk');
  const x0 = xD1, x1 = xD2, dl = x0 + 1.0, dr = dl + 2.1; // zijlicht | dubbele deur | wit paneel
  k.block(dl, 0.22, zf, dr, 2.75, zf + 0.06, C.door);
  k.block(dl + 1.02, 0.22, zf, dl + 1.08, 2.75, zf + 0.1, C.white);
  for (const [a, b] of [[dl + 0.1, dl + 0.95], [dl + 1.15, dl + 2.0]]) for (const [ya, yb] of [[0.4, 1.0], [1.15, 1.75], [1.9, 2.6]]) k.block(a, ya, zf + 0.06, b, yb, zf + 0.09, '15181d');
  k.block(dr, 0.22, zf, x1 - 0.05, 2.75, zf + 0.06, C.white); // wit paneel rechts
  k.block(x0 + 0.05, 2.75, zf, x1 - 0.05, 2.85, zf + 0.1, C.white); // kalf
  k.block(x0 + 0.05, 0.22, zf, x0 + 0.12, 3.85, zf + 0.1, C.white); k.block(x1 - 0.12, 0.22, zf, x1 - 0.05, 3.85, zf + 0.1, C.white);
  k.mat('glas');
  k.mat('glas').add([[x0 + 0.12, 0.45, zf + 0.02], [dl, 0.45, zf + 0.02], [dl, 2.75, zf + 0.02], [x0 + 0.12, 2.75, zf + 0.02]], [[0, 1, 2, 3]], C.glass);
  const w = x1 - x0, xm = (x0 + x1) / 2;
  const top = k.roundTop(xm, 3.9, w, { n: 12, rise: 0.6 });
  k.mat('glas').add([[x0 + 0.05, 2.85, zf + 0.02], [x1 - 0.05, 2.85, zf + 0.02], ...top.slice().reverse().map((p) => [p[0], p[1], zf + 0.02])], [Array.from({ length: top.length + 2 }, (_, i) => i)], C.glass);
  k.mat('natuursteen').arch(xm, 3.9, w + 0.1, 0.6, 0.14, WALL - 0.02, WALL + 0.07, C.stone);
}
// schoorstenen (foto: rechts hoog met natuursteen kop en banden, links kleiner)
k.mat('baksteen');
k.block(R - 1.9, EAVE, 0, R - 0.3, 12.2, 0.7, C.brick);
k.block(L + 0.2, EAVE, 0, L + 1.0, 10.7, 0.6, C.brick);
k.mat('natuursteen');
k.block(R - 2.0, 12.2, -0.05, R - 0.2, 12.8, 0.8, C.stone); k.block(R - 2.0, 10.6, -0.02, R - 0.2, 10.9, 0.75, C.stone);
k.block(L + 0.1, 10.7, -0.05, L + 1.1, 11.2, 0.7, C.stone);
// plat dak achter de luifel
roofBack(k, L, R, EAVE + 0.15, EAVE + 0.5, 6, C.roof, { uit: 0.5 });
const delen = [{ knoop: 'bl12-voor', bag: '0014100010929775', gevel: g }];
save('blekerstraat-2', k, delen, { bron: 'docs/panden/blekerstraat-2.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
