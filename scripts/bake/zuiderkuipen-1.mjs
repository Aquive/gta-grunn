// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Zuiderkuipen plak 1: nr. 17 (BAG 937298) en 18 (BAG 920547) oostgevels (1900/1895, crème pui + baksteen), en de drie
// blokken uit 1988: 9-16 (BAG 916190), 8 (BAG 948897), 1-7 (BAG 951565), elk met beide lange gevels. Gedempte Zuiderdiep 158 (BAG 955931) niet gebakken.
// Bakken: node scripts/bake/zuiderkuipen-1.mjs. Bronnen/gezien/geschat: docs/panden/zuiderkuipen-1.md.
// Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog (0 = stoep), z naar buiten.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';
import { huis, zuinigePane, WALL } from './huisKit.mjs';

const k = createKit();
zuinigePane(k);

// ── Traditionele huizen: oostgevel op 11,9 m (Mapillary 978532569585739 gerectificeerd, 100 px/m). Begane grond crème gestuct tot 3,9 m met
//    lijst, daarboven rode baksteen; nr. 17 links met rode deur, nr. 18 rechts met brede winkelpui. Hoogtes boven 7 m: geschat (boom).
const CREME = 'd9d3bf', BAK17 = '8a5a4c', BAK18 = '865a4e', RAAM = 'e8e4d4', DAK = '5b5654';
const g17 = gevel('0014100010937298', [-378.6, 492.2], [-375.6, 487.1]);
huis(k, {
  knoop: 'zk17-voor', W: g17.breedte, mat: 'baksteen', col: BAK17, eave: 9.4, winCol: RAAM, glass: '1d2328',
  rows: [
    { y0: 4.3, y1: 6.2, cols: [0.9, 2.9, 4.8], w: 1.0, rows: 3, paneO: { colour: RAAM } },
    { y0: 7.2, y1: 9.0, cols: [0.9, 2.9, 4.8], w: 1.0, rows: 3, paneO: { colour: RAAM } },
  ],
  cornice: { y: 9.4, col: CREME, big: 0.8 },
  roof: { y0: 9.5, y1: 11.0, diep: 7, col: DAK, uit: 0.2 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 0, 0, c.R, 3.9, WALL + 0.03, CREME); // gestucte begane grond
    k.block(c.L - 0.02, 3.9, 0, c.R + 0.02, 4.1, WALL + 0.08, CREME); // lijst
    for (const x of [1.25, 3.4]) k.pane(c.s(x), 0.8, 3.2, 1.25, { z: WALL + 0.04, colour: 'd0cbb8', glass: '2b3438', cols: 2, rows: 3, frame: 0.07, depth: 0.07 });
    k.mat('schrijnwerk').block(c.s(4.85), 0, WALL + 0.03, c.s(5.75), 3.0, WALL + 0.09, '8c2a2e'); // rode deur
    k.block(c.s(4.75), 3.0, WALL + 0.03, c.s(5.85), 3.6, WALL + 0.09, 'd0cbb8');
  },
});
const g18 = gevel('0014100010920547', [-375.6, 487.1], [-372.5, 482.0]);
huis(k, {
  knoop: 'zk18-voor', W: g18.breedte, mat: 'baksteen', col: BAK18, eave: 9.2, winCol: RAAM, glass: '1d2328',
  rows: [
    { y0: 4.2, y1: 6.5, cols: [1.5, 4.0], w: 1.2, rows: 3, paneO: { colour: RAAM, cols: 1 } },
    { y0: 7.2, y1: 9.0, cols: [1.5, 4.0], w: 1.2, rows: 3, paneO: { colour: RAAM, cols: 1 } },
  ],
  cornice: { y: 9.2, col: CREME, big: 0.8 },
  roof: { y0: 9.3, y1: 10.6, diep: 7, col: DAK, uit: 0.2 },
  extra: (c) => {
    k.mat('pleister').block(c.L, 0, 0, c.R, 0.6, WALL + 0.03, '8d96a0'); // grijze plint
    k.block(c.L - 0.02, 3.6, 0, c.R + 0.02, 3.95, WALL + 0.08, CREME); // lijst boven de pui
    k.pane(c.s(3.7), 0.7, 3.4, 3.4, { z: WALL + 0.04, colour: CREME, glass: '2b3438', cols: 3, rows: 2, frame: 0.07, depth: 0.07 }); // winkelpui
    k.mat('schrijnwerk').block(c.s(0.5), 0, WALL + 0.03, c.s(1.3), 2.6, WALL + 0.09, '2a2a2c'); // deur
  },
});

// ── Blokken 1988: gele (9-16) en oranje baksteen (8, 1-7), gepaarde ramen met witte kozijnen, begane grond glaspui met witte band. Kleuren en
//    ritme geschat uit overbelichte dashcamfoto's (Mapillary 321890492632612, 479718510006683).
const blok = (naam, bag, a, b, col, eave, floors) => {
  const g = gevel(bag, a, b);
  const rows = [{ y0: 0.5, y1: 2.9, cols: [], w: 2.6, rows: 1, sill: false, paneO: { colour: 'e8e6dd', cols: 2, rows: 1 } }];
  for (let x = 1.6; x < g.breedte - 1.2; x += 3.2) rows[0].cols.push(x);
  for (let f = 1; f < floors; f++) {
    const P = (eave - 0.9) / floors, y0 = 0.5 + P * f + 0.5;
    const r = { y0, y1: y0 + 1.6, cols: [], w: 1.2, rows: 2, paneO: { colour: 'e8e6dd', cols: 2 } };
    for (let x = 1.6; x < g.breedte - 1.0; x += 3.2) r.cols.push(x);
    rows.push(r);
  }
  huis(k, {
    knoop: naam, W: g.breedte, mat: 'baksteen', col, eave, winCol: 'e8e6dd', glass: '2b3438', rows,
    cornice: { y: eave, col: 'e8e6dd', big: 0.5 },
    extra: (c) => { k.mat('pleister').block(c.L, 3.1, 0, c.R, 3.45, WALL + 0.06, 'e8e6dd'); }, // witte band boven de pui
  });
  return g;
};
const GEEL = 'c9a96e', ORANJE = 'b9825c';
const deel = (knoop, bag, g) => ({ knoop, bag, gevel: g });
const delen = [deel('zk17-voor', '0014100010937298', g17), deel('zk18-voor', '0014100010920547', g18)];
const z = (naam, bag, a, b, col, eave, fl) => delen.push(deel(naam, bag, blok(naam, bag, a, b, col, eave, fl)));
// 9-16 oostgevel: crèmekleurige gestucte rij (bandrustiek, boogopeningen, rode deur) zoals op Mapillary 978532569585739 (links van nr. 17).
{
  const g = gevel('0014100010916190', [-385.6, 503.7], [-378.6, 492.2]);
  const cols = [1.5, 4.1, 6.7, 9.3, 11.9];
  huis(k, {
    knoop: 'zk9-oost', W: g.breedte, mat: 'pleister', col: 'e3dcc6', eave: 10.0, winCol: 'f1ede0', glass: '1d2328',
    rows: [
      { y0: 0.7, y1: 3.0, cols: [1.5, 4.1, 9.3, 11.9], w: 1.1, arch: 0.35, rows: 3, paneO: { colour: 'f1ede0', arched: 0.35 } },
      { y0: 4.3, y1: 6.5, cols, w: 1.1, rows: 3, paneO: { colour: 'f1ede0' } },
      { y0: 7.2, y1: 9.3, cols, w: 1.1, rows: 3, paneO: { colour: 'f1ede0' } },
    ],
    cornice: { y: 10.0, col: 'e3dcc6', big: 0.9 },
    roof: { y0: 10.1, y1: 12.3, diep: 7, col: '5b5654', uit: 0.25 },
    extra: (c) => {
      k.mat('schrijnwerk').block(c.s(6.2), 0, WALL, c.s(7.2), 2.6, WALL + 0.08, '8c2a2e'); // rode deur
      k.mat('natuursteen'); for (const y of [3.7, 6.9]) k.block(c.L - 0.02, y, 0, c.R + 0.02, y + 0.14, WALL + 0.07, 'f1ede0'); // gevelbanden
    },
  });
  delen.push(deel('zk9-oost', '0014100010916190', g));
}
z('zk9-west', '0014100010916190', [-396, 497.1], [-391.2, 488.2], ORANJE, 12.0, 4);
z('zk8-oost', '0014100010948897', [-385.6, 503.8], [-391.4, 513.4], ORANJE, 11.5, 4);
z('zk8-sw', '0014100010948897', [-391.4, 513.4], [-397.9, 506.5], ORANJE, 11.5, 4);
z('zk1-oost', '0014100010951565', [-391.4, 513.4], [-396.6, 521.8], GEEL, 11.3, 4);
z('zk1-west', '0014100010951565', [-395.3, 509.2], [-401.5, 518.8], GEEL, 11.3, 4);
save('zuiderkuipen-1', k, delen, { bron: 'docs/panden/zuiderkuipen-1.md' });
