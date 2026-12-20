// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kleine Leliestraat, plak 1 (docs/panden/kleine-leliestraat-1.md): alleen nr. 5 (BAG 0014100010921086, gemeentelijk monument,
// eclecticisme) is gebakken, uit de frontale Commons-foto van Hardscarf (2017, CC BY-SA 4.0): gestucte gevel met schijnvoegen,
// donkerpaarse kozijnen, kroonlijst en dakkapel met gebroken fronton, oranje pannen. Andere nummers: geen foto, niet gebakken.
// Bakken: node scripts/bake/kleine-leliestraat-1.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten uit de foto: 200 px/m op de gevelbreedte (880 px = 4,4 m), maaiveld op y = 1450 px.
import { createKit, steppedProfile } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prof = (layers) => steppedProfile(layers, WALL);

const C = {
  stuc: 'ebe4d0', stucDonker: 'cfc9b6', steen: 'd2cebf', paars: '1f1646', goud: 'b08a28', dak: '7c4430',
  lood: '8d98a8', glas: '1c2227', gordijn: '6f6e68', deur: '14103a',
};
const g5 = gevel('0014100010921086', [-383.5, -335], [-379.8, -337.4]);
{
  k.node('n5-voor');
  const W = g5.breedte, L = -W / 2, R = W / 2, s = (v) => L + v;
  const EAVE = 4.0, RIDGE = 8.3, RZ = 2.9; // goot 4,0 m (foto), nok = BAG-hoogte 8,35 m, nok ± 2,9 m achter de gevel
  // gaten: twee vensters en deur met bovenlicht (foto: x-posities in m vanaf de linkerrand)
  const winL = [0.55, 2.0], winR = [2.05, 2.92], door = [3.45, 4.3];
  const holes = [rect(s(winL[0]), 0.72, s(winL[1]), 2.71), rect(s(winR[0]), 0.72, s(winR[1]), 2.71), rect(s(door[0]), 0.45, s(door[1]), 2.72)];
  k.mat('pleister').slab(rect(L, 0.4, R, EAVE), 0, WALL, C.stuc, { holes });
  k.block(L - 0.02, 0, 0, R + 0.02, 0.45, WALL + 0.03, C.stucDonker); // plint
  // schijnvoegen: dunne donkerdere strepen (gezien: horizontale voegen in het stuc, hoekblokken)
  const joint = (x0, x1, y) => k.block(x0, y, WALL - 0.005, x1, y + 0.014, WALL + 0.012, C.stucDonker);
  for (let y = 0.95; y < 2.7; y += 0.45) { joint(L, s(winL[0]) - 0.08, y); joint(s(winR[1]) + 0.08, s(door[0]) - 0.08, y); }
  for (let y = 0.95; y < 2.7; y += 0.45) joint(s(door[1]) + 0.08, R, y);
  for (const y of [2.95, 3.2, 3.45]) joint(L, R, y);
  // hoekblokken (ruwe natuursteen) links en rechts, en lateien boven de vensters
  k.mat('natuursteen');
  for (const [i, y] of [[0, 0.95], [1, 1.85], [0, 2.3], [1, 3.1]]) {
    k.block(L + 0.02, y, WALL - 0.005, L + (i ? 0.2 : 0.3), y + 0.17, WALL + 0.04, C.steen);
    k.block(R - 0.1, y + 0.1, WALL - 0.005, R - 0.02, y + 0.27, WALL + 0.04, C.steen);
  }
  k.block(s(winL[0]) - 0.1, 2.71, WALL - 0.005, s(winL[1]) + 0.1, 2.88, WALL + 0.05, C.steen);
  k.block(s(winR[0]) - 0.1, 2.71, WALL - 0.005, s(winR[1]) + 0.1, 2.88, WALL + 0.05, C.steen);
  k.block(s(door[0]) - 0.1, 2.72, WALL - 0.005, s(door[1]) + 0.1, 2.88, WALL + 0.05, C.steen);
  // gele dorpels (foto: okergeel onder de vensters)
  k.mat('pleister');
  k.block(s(winL[0]) - 0.06, 0.62, WALL - 0.005, s(winL[1]) + 0.06, 0.74, WALL + 0.09, C.goud);
  k.block(s(winR[0]) - 0.06, 0.62, WALL - 0.005, s(winR[1]) + 0.06, 0.74, WALL + 0.09, C.goud);
  // kozijnen en deur (donkerpaars)
  k.pane(s((winL[0] + winL[1]) / 2), 0.72, 2.71, winL[1] - winL[0], { z: WALL - 0.1, colour: C.paars, glass: C.glas, cols: 2, rows: 1, transom: 2.08, top: { cols: 2, rows: 1 }, frame: 0.07 });
  k.pane(s((winR[0] + winR[1]) / 2), 0.72, 2.71, winR[1] - winR[0], { z: WALL - 0.1, colour: C.paars, glass: C.glas, cols: 1, rows: 1, transom: 2.08, top: { cols: 1, rows: 1 }, frame: 0.07 });
  k.pane(s((door[0] + door[1]) / 2), 0.2, 2.72, door[1] - door[0], { z: WALL - 0.1, colour: C.paars, glass: '15181c', cols: 2, rows: 2, transom: 2.02, top: { cols: 1, rows: 1 }, frame: 0.07, panel: 1.3, panelColour: C.deur });
  // fries met gouden consoles en paarse kroonlijst (foto: y 3,75–4,0 m, uitsteek ± 0,28 m)
  k.mat('pleister').ledge(L - 0.12, R + 0.12, EAVE - 0.28, prof([[0.08, 0.06], [0.16, 0.1], [0.28, 0.16]]), C.paars, { ends: true });
  k.block(R - 0.3, EAVE - 0.65, WALL, R - 0.12, EAVE - 0.3, WALL + 0.14, C.goud);
  k.block(L + 0.12, EAVE - 0.65, WALL, L + 0.3, EAVE - 0.3, WALL + 0.14, C.goud);
  // dakkapel: gestucte voorwand met gebroken fronton, venster met witte lateien
  const mid = s(2.22), dx0 = s(1.01), dx1 = s(3.43), DZ = 0.1;
  k.mat('pleister').slab([[dx0, EAVE], [dx1, EAVE], [dx1, 6.25], [mid, 6.85], [dx0, 6.25]], DZ - 0.05, DZ + 0.1, C.stuc, { holes: [rect(mid - 0.59, 4.08, mid + 0.59, 5.5)] });
  for (const y of [4.55, 4.95, 5.4, 5.8]) k.block(dx0, y, DZ + 0.095, dx1, y + 0.014, DZ + 0.11, C.stucDonker);
  k.pane(mid, 4.08, 5.5, 1.18, { z: DZ, colour: C.paars, glass: C.gordijn, cols: 2, rows: 1, frame: 0.07 });
  k.mat('natuursteen').block(mid - 0.75, 5.5, DZ + 0.0, mid + 0.75, 5.66, DZ + 0.13, C.steen);
  k.mat('pleister').slab([[s(0.78), 6.25], [mid, 7.05], [s(3.66), 6.25], [s(3.66), 6.45], [mid, 7.25], [s(0.78), 6.45]], DZ - 0.1, DZ + 0.28, C.paars);
  k.block(s(0.78), 6.02, DZ - 0.1, s(3.66), 6.25, DZ + 0.28, C.paars);
  // dak: oranje pannen (concaaf bol in de foto, hier recht), loden randen, dakkapeldak
  const f = WALL + 0.3, rake = (x, xr) => k.mat('ijzer').rod([x, EAVE + 0.03, f], [xr, RIDGE, -RZ], 0.035, C.lood, { n: 5 });
  k.mat('dak').add(
    [[L - 0.1, EAVE + 0.05, f], [R + 0.1, EAVE + 0.05, f], [R - 0.5, RIDGE, -RZ], [L + 0.5, RIDGE, -RZ], [L - 0.1, EAVE + 0.05, -6.5], [R + 0.1, EAVE + 0.05, -6.5]],
    [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]], C.dak);
  rake(L - 0.1, L + 0.5); rake(R + 0.1, R - 0.5);
  // dakkapeldak: twee vlakken vanaf de fronton-hoek tot het hoofddak; nok 6,85 m
  const roofAt = (z) => EAVE + 0.05 + ((f - z) / (f + RZ)) * (RIDGE - EAVE - 0.05);
  const zr = -(((6.85 - EAVE - 0.05) / (RIDGE - EAVE - 0.05)) * (f + RZ) - f), zs = -(((6.25 - EAVE - 0.05) / (RIDGE - EAVE - 0.05)) * (f + RZ) - f);
  k.mat('dak').add([[dx0, 6.25, DZ + 0.1], [mid, 6.85, DZ + 0.1], [mid, 6.85, zr], [dx0, 6.25, zs]], [[0, 1, 2, 3]], C.dak);
  k.add([[dx1, 6.25, DZ + 0.1], [dx1, 6.25, zs], [mid, 6.85, zr], [mid, 6.85, DZ + 0.1]], [[0, 1, 2, 3]], C.dak);
  k.mat('pleister').block(dx0 - 0.02, EAVE, zs, dx0 + 0.04, 6.25, DZ + 0.05, C.stuc);
  k.block(dx1 - 0.04, EAVE, zs, dx1 + 0.02, 6.25, DZ + 0.05, C.stuc);
  void roofAt;
}
const delen = [{ knoop: 'n5-voor', bag: '0014100010921086', gevel: g5, schil: { hoogte: 4.0, helling: 1.2 } }]; // dakkapel vóór z = -0,5 telt anders als gevelplaat: schil vast onder de goot, onder het dakvlak
save('kleine-leliestraat-1', k, delen, { bron: 'docs/panden/kleine-leliestraat-1.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
