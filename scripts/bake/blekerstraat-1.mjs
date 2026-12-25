// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Blekerstraat, plak 1 (docs/panden/blekerstraat-1.md): alleen Westersingel 22 (BAG 0014100010909649), de oostgevel aan de
// Westersingel (gezien in Mapillary 2020/2024). De overige panden van het plak hebben geen foto (Blekerstraat zelf is niet bereden).
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
{ const b0 = k.block; k.block = (x0, y0, z0, x1, y1, z1, c, o = {}) => b0(x0, y0, z0, x1, y1, z1, c, { skip: ['back', 'bottom'], ...o }); }
const pane0 = k.pane;
k.pane = (x, y0, y1, w, o = {}) => { // zuinig raam: kozijn, één roedekruis, glas
  if (o.arched || o.panel != null || w > 1.6 || o.top || o.transom != null) return pane0(x, y0, y1, w, o);
  const { z = 0.03, frame = 0.07, depth = 0.07, bar = 0.035, cols = 1, rows = 1, colour = 'f2eee2', glass = '2b3438' } = o;
  const prev = k.material; k.mat('schrijnwerk');
  const xm = x - w / 2, xp = x + w / 2;
  k.block(xm, y0, z, xm + frame, y1, z + depth, colour); k.block(xp - frame, y0, z, xp, y1, z + depth, colour);
  k.block(xm + frame, y0, z, xp - frame, y0 + frame, z + depth, colour); k.block(xm + frame, y1 - frame, z, xp - frame, y1, z + depth, colour);
  for (let i = 1; i < cols; i++) { const xx = xm + (w * i) / cols; k.block(xx - bar / 2, y0 + frame, z, xx + bar / 2, y1 - frame, z + depth * 0.8, colour); }
  for (let j = 1; j < rows; j++) { const yy = y0 + ((y1 - y0) * j) / rows; k.block(xm + frame, yy - bar / 2, z, xp - frame, yy + bar / 2, z + depth * 0.8, colour); }
  k.mat('glas').add([[xm + frame, y0 + frame, z + 0.01], [xp - frame, y0 + frame, z + 0.01], [xp - frame, y1 - frame, z + 0.01], [xm + frame, y1 - frame, z + 0.01]], [[0, 1, 2, 3]], glass);
  k.mat(prev); return k;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Kleuren: hex = kleur overdag (compensatie oude shader teruggedraaid, herkleur 2026-12-25)
const C = { brick: 'ac543b', stone: 'e4dfcb', plinth: '55504a', glass: '1f2a30', frame: 'd9d4c4', door: '2a1c14', roof: '2c3038' };

const oost = gevel('0014100010909649', [-647.7, 236.1], [-644.4, 244.5]); // links = zuid (hoek Blekerstraat), rechts = noord
{
  k.node('w22-oost');
  const W = oost.breedte, L = -W / 2, R = W / 2;
  const EAVE = 10.9;
  const cols = [-3.3, -1.1, 1.1, 3.3];
  const rows = [[1.3, 3.4], [4.6, 7.0], [8.0, 10.2]]; // [sill, top] per verdieping
  const holes = [];
  rows.forEach(([a, b], r) => cols.forEach((c, i) => { if (r === 0 && i === 3) return; holes.push(rect(c - 0.6, a, c + 0.6, b)); }));
  holes.push(rect(3.3 - 0.55, 0.9, 3.3 + 0.55, 3.2)); // deur
  k.mat('baksteen').slab(rect(L, 0.7, R, EAVE), 0, WALL, C.brick, { holes });
  k.mat('natuursteen').block(L - 0.02, 0, 0, R + 0.02, 0.9, WALL + 0.05, C.plinth);
  // witte natuursteen: lateien en dorpels, cordons, kroonlijst
  k.mat('natuursteen');
  rows.forEach(([a, b], r) => cols.forEach((c, i) => {
    if (r === 0 && i === 3) return;
    k.block(c - 0.78, a - 0.12, 0, c + 0.78, a, WALL + 0.09, C.stone);
    k.block(c - 0.78, b, 0, c + 0.78, b + 0.2, WALL + 0.08, C.stone);
    k.block(c - 0.78, a, 0, c - 0.6, b, WALL + 0.05, C.stone); k.block(c + 0.6, a, 0, c + 0.78, b, WALL + 0.05, C.stone);
  }));
  k.block(3.3 - 0.75, 3.2, 0, 3.3 + 0.75, 3.55, WALL + 0.1, C.stone);
  k.block(3.3 - 0.7, 0.9, 0, 3.3 + 0.7, 1.05, WALL + 0.7, C.stone); // stoep voor de deur
  k.block(3.3 - 0.8, 0.9, 0, 3.3 - 0.65, 3.2, WALL + 0.12, C.stone); k.block(3.3 + 0.65, 0.9, 0, 3.3 + 0.8, 3.2, WALL + 0.12, C.stone);
  for (const c of cols.slice(0, 3)) { // waaiervormige boogvelden boven de begane-grondramen (schelp, vereenvoudigd)
    const n = 6, pts = [[c - 0.7, 3.62]]; for (let i = 0; i <= n; i++) pts.push([c + 0.7 * Math.cos(Math.PI - (i / n) * Math.PI), 3.62 + 0.3 * Math.sin((i / n) * Math.PI)]);
    k.slab(pts.slice(0, 1).concat(pts.slice(1)), WALL, WALL + 0.07, C.stone, { sides: false });
  }
  for (const y of [3.75, 7.45]) k.block(L - 0.03, y, 0, R + 0.03, y + 0.2, WALL + 0.05, C.stone);
  k.block(L - 0.05, EAVE - 0.5, 0, R + 0.05, EAVE, WALL + 0.3, C.stone);
  k.block(L - 0.12, EAVE, 0, R + 0.12, EAVE + 0.15, WALL + 0.45, C.stone);
  k.mat('schrijnwerk');
  rows.forEach(([a, b], r) => cols.forEach((c, i) => { if (r === 0 && i === 3) return; k.pane(c, a, b, 1.2, { z: WALL - 0.1, colour: C.frame, glass: C.glass, cols: 2, rows: r === 0 ? 2 : 3, frame: 0.06 }); }));
  k.pane(3.3, 0.9, 3.2, 1.1, { z: WALL - 0.08, colour: C.door, glass: '1c1612', cols: 1, rows: 1, panel: 1.2, panelColour: C.door, frame: 0.08 });
  // schilddak: voorvlak van de goot naar de nok (13,6 m) op 3 m diepte, daarna terug
  const f = WALL + 0.45;
  k.mat('dak').add([[L - 0.1, EAVE + 0.15, f], [R + 0.1, EAVE + 0.15, f], [R + 0.1, 13.6, -3], [L - 0.1, 13.6, -3], [L - 0.1, 10.9, -8], [R + 0.1, 10.9, -8]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], C.roof);
  // dakkapel boven de middelste kolommen (foto: dakkapellen met witte omlijsting in het donkere dak)
  k.mat('dak').block(-0.9, 11.5, -0.6, 0.9, 12.9, 0.4, C.roof);
  k.mat('natuursteen').block(-1.0, 11.4, 0.4, 1.0, 11.55, 0.5, C.stone);
  k.mat('schrijnwerk').pane(0, 11.65, 12.7, 1.1, { z: 0.42, colour: C.frame, glass: C.glass, cols: 2, rows: 2, frame: 0.06 });
}
const delen = [{ knoop: 'w22-oost', bag: '0014100010909649', gevel: oost }];
save('blekerstraat-1', k, delen, { bron: 'docs/panden/blekerstraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
