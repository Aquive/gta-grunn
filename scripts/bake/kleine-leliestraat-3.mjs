// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Kleine Leliestraat, plak 3 (docs/panden/kleine-leliestraat-3.md): nr. 12 (BAG 0014100010914046, bakstenen puntgevel, rode kozijnen)
// uit de frontale Commons-foto (Kleine Leliestraat 12, 2017) en de gele gevel van Nieuwe Kijk in 't Jatstraat 23 (BAG 0014100010914066;
// alleen de westgevel aan de Nieuwe Kijk, uit Commons 2013). Andere BAG-id's van de plak: geen bruikbare foto, niet gebakken.
// Bakken: node scripts/bake/kleine-leliestraat-3.mjs. Assen per knoop: x rechts gezien vanaf de straat (0 = midden), y omhoog, z naar buiten.
// Maten: nr. 12 = 168 px/m op de gevelbreedte (998 px = 5,94 m), maaiveld y = 1555 px; NK23 = perspectiefherleiding (camera-pose
// uit de twee hoeken, f = 882 px), maten ± 0,15 m.
import { createKit } from './kit.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const WALL = 0.14;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// kleuren: zie docs/panden/kleine-leliestraat-3.md (gemeten = fotokleur.mjs, geschat = op de foto geschat)
const C = {
  steen: 'a6725f', // gemeten: Commons 12, vak 735,1085,75,340, --zon --wb 1030,1040,12,380
  wit: 'ece8e0', // omlijsting (wit anker van de meting)
  rood: 'b9301e', // GESCHAT: kozijn en deur klemmen in de foto (#cd0012, ProPhoto-verzadiging)
  plint: '717774', // gemeten: Commons 12, vak 600,1524,150,18
  kraag: 'b9b4a6', glas: '1c2227', lood: '8b9096', dak: '4a4c4e', ijzer: '1d1f21',
  geel: 'd6aa5c', // gemeten NK23: Commons 2013, vakken 470,445,80,65 (#e6b25a) en 820,360,70,110 (#c8a15e), --zon zonder wb: gemiddelde, warm avondlicht
  voeg: 'c0984f', crème: 'efe3c4', grijs: '5b6064', zwart: '2a2d2f', nkDak: '3a2f2c', dorpel: '6a6f72',
};

// ---------- Kleine Leliestraat 12 ----------
const g12 = gevel('0014100010914046', [-425.4, -293.8], [-420.4, -297.0]);
{
  k.node('n12-voor');
  const W = g12.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, mid = 0;
  const H0 = 0.23, SH = 4.0, APEX = 7.4; // plint, schouder, top van de randen (foto: 168 px/m, maaiveld 1555)
  const win = [[2.26, 3.43, 0.76, 3.16], [4.20, 5.31, 0.76, 3.16]]; // hole: inwendig kozijn
  const door = [0.28, 1.38, 0.1, 3.12];
  const gat1 = [2.29, 3.42, 3.96, 5.36], vent = [2.72, 3.1, 5.89, 6.33];
  const hl = [
    rect(s(win[0][0]), win[0][2], s(win[0][1]), win[0][3]), rect(s(win[1][0]), win[1][2], s(win[1][1]), win[1][3]),
    rect(s(door[0]), door[2], s(door[1]), door[3]), rect(s(gat1[0]), gat1[2], s(gat1[1]), gat1[3]), rect(s(vent[0]), vent[2], s(vent[1]), vent[3]),
  ];
  const outline = [[L, 0], [R, 0], [R, SH], [mid, APEX], [L, SH]];
  k.mat('baksteen').slab(outline, 0, WALL, C.steen, { holes: hl });
  k.mat('natuursteen').block(L - 0.01, 0, 0, R + 0.01, H0, WALL + 0.03, C.plint);
  // witte omlijstingen (foto: 0,12 m breed, uitstekend 3 cm) met dorpel; lood op de dorpel van het gevelraam
  k.mat('pleister');
  const omlijst = (x0, y0, x1, y1, b = 0.12) => {
    k.block(x0 - b, y0 - b, WALL - 0.04, x0, y1 + b, WALL + 0.03, C.wit);
    k.block(x1, y0 - b, WALL - 0.04, x1 + b, y1 + b, WALL + 0.03, C.wit);
    k.block(x0, y1, WALL - 0.04, x1, y1 + b, WALL + 0.03, C.wit);
    k.block(x0 - b - 0.02, y0 - b, WALL - 0.04, x1 + b + 0.02, y0, WALL + 0.07, C.wit);
  };
  for (const [a, b, y0, y1] of win) omlijst(s(a), y0, s(b), y1);
  omlijst(s(gat1[0]), gat1[2], s(gat1[1]), gat1[3]);
  k.block(s(gat1[0]) - 0.17, gat1[2] - 0.2, WALL - 0.04, s(gat1[1]) + 0.17, gat1[2] - 0.12, WALL + 0.09, C.lood);
  omlijst(s(vent[0]), vent[2], s(vent[1]), vent[3], 0.05);
  // deuromlijsting (ruim, wit, tot de dorpel)
  k.block(s(door[0]) - 0.1, 0, WALL - 0.04, s(door[0]), door[3] + 0.17, WALL + 0.03, C.wit);
  k.block(s(door[1]), 0, WALL - 0.04, s(door[1]) + 0.17, door[3] + 0.17, WALL + 0.03, C.wit);
  k.block(s(door[0]), door[3], WALL - 0.04, s(door[1]), door[3] + 0.17, WALL + 0.03, C.wit);
  // rollagen boven de ramen (foto: rij stenen op de latei)
  k.mat('baksteen');
  for (const [a, b] of [[win[0][0], win[0][1]], [win[1][0], win[1][1]]]) k.block(s(a) - 0.2, 3.33, WALL - 0.02, s(b) + 0.2, 3.5, WALL + 0.025, C.steen);
  // kozijnen en deur (rood)
  for (const [a, b, y0, y1] of win) k.pane(s((a + b) / 2), y0, y1, b - a, { z: WALL - 0.1, colour: C.rood, glass: C.glas, cols: 1, rows: 1, transom: 2.35, top: { cols: 1, rows: 1 }, frame: 0.06 });
  k.pane(s((gat1[0] + gat1[1]) / 2), gat1[2], gat1[3], gat1[1] - gat1[0], { z: WALL - 0.1, colour: C.rood, glass: C.glas, cols: 2, rows: 2, frame: 0.06 });
  k.pane(s((vent[0] + vent[1]) / 2), vent[2], vent[3], vent[1] - vent[0], { z: WALL - 0.1, colour: C.wit, glass: 'a9a49a', cols: 1, rows: 4, frame: 0.03 });
  k.pane(s((door[0] + door[1]) / 2), door[2], door[3], door[1] - door[0], { z: WALL - 0.1, colour: C.rood, glass: '15181c', cols: 2, rows: 2, transom: 2.55, top: { cols: 1, rows: 1 }, frame: 0.07, panel: 1.35, panelColour: C.rood });
  // ankers (zwart ijzer) en de voetstukken van de randen
  k.mat('ijzer');
  for (const [x, y] of [[0.62, 3.25], [3.78, 3.2], [6.9 - 0.9, 3.15]]) k.block(s(x) - 0.018, y - 0.2, WALL - 0.005, s(x) + 0.018, y + 0.2, WALL + 0.025, C.ijzer);
  for (const [x, y] of [[1.73, 4.7], [4.23, 4.7]]) k.block(s(x) - 0.02, y - 0.3, WALL - 0.005, s(x) + 0.02, y + 0.3, WALL + 0.025, C.ijzer);
  k.mat('natuursteen');
  k.block(L - 0.1, SH - 0.22, WALL - 0.02, L + 0.45, SH + 0.02, WALL + 0.12, C.kraag);
  k.block(R - 0.45, SH - 0.22, WALL - 0.02, R + 0.1, SH + 0.02, WALL + 0.12, C.kraag);
  k.block(mid - 0.21, APEX - 0.1, WALL - 0.02, mid + 0.21, APEX + 0.54, WALL + 0.16, C.steen); // kopsteen boven de top
  // randen (rollaag langs de schuine zijden) en dak erachter (grijze pannen)
  k.mat('baksteen');
  const rake = (x0, y0, x1, y1) => k.rod([x0, y0, WALL + 0.03], [x1, y1, WALL + 0.03], 0.045, C.steen, { n: 5 });
  rake(L, SH, mid, APEX + 0.05); rake(R, SH, mid, APEX + 0.05);
  const f = WALL + 0.1, D = -7;
  k.mat('dak').add([[L - 0.05, SH - 0.05, f], [mid, APEX + 0.02, f], [mid, APEX + 0.02, D], [L - 0.05, SH - 0.05, D]], [[0, 1, 2, 3]], C.dak);
  k.add([[R + 0.05, SH - 0.05, f], [R + 0.05, SH - 0.05, D], [mid, APEX + 0.02, D], [mid, APEX + 0.02, f]], [[0, 1, 2, 3]], C.dak);
}

// ---------- Nieuwe Kijk in 't Jatstraat 23 (westgevel) ----------
const g23 = gevel('0014100010914066', [-437.1, -286.4], [-433.5, -279.6]);
{
  k.node('nk23-voor');
  const W = g23.breedte, L = -W / 2, R = W / 2, s = (v) => L + v, mid = s(3.92);
  const SHL = 3.6, SHR = 3.7, APEX = 7.5; // schouders en top van de rand (herleid uit de foto)
  const gw = [[1.19, 2.16], [2.72, 3.64], [4.26, 5.10]], gy = [0.65, 2.6];
  const uw = [[2.72, 3.64, 3.3, 5.2], [4.26, 5.24, 3.4, 5.35]], att = [3.74, 4.2, 5.7, 6.3];
  const door = [5.77, 6.55, 0, 2.46];
  const hl = [...gw.map(([a, b]) => rect(s(a), gy[0], s(b), gy[1])), ...uw.map(([a, b, y0, y1]) => rect(s(a), y0, s(b), y1)), rect(s(att[0]), att[2], s(att[1]), att[3]), rect(s(door[0]), 0.05, s(door[1]), door[3])];
  k.mat('pleister').slab([[L, 0], [R, 0], [R, SHR], [mid, APEX], [L, SHL]], 0, WALL, C.geel, { holes: hl });
  k.block(L - 0.01, 0, 0, R + 0.01, 0.3, WALL + 0.03, C.zwart); // zwarte plint
  // blokvoegen (gezien: gestucte gevel met blokverdeling, ± 0,5 × 1 m)
  const jt = (x0, x1, y) => { if (x1 - x0 > 0.05) k.block(x0, y, WALL - 0.005, x1, y + 0.012, WALL + 0.01, C.voeg); };
  const ytop = (x) => (x <= mid ? SHL + ((x - L) / (mid - L)) * (APEX - SHL) : SHR + ((R - x) / (R - mid)) * (APEX - SHR));
  for (let y = 0.8; y < 7; y += 0.5) {
    // voeg alleen waar de gevel hoog genoeg is en niet door een gat loopt
    let segs = [[L + 0.02, R - 0.02]];
    const cut = (a, b) => { segs = segs.flatMap(([x0, x1]) => (b <= x0 || a >= x1 ? [[x0, x1]] : [[x0, Math.min(x1, a - 0.04)], [Math.max(x0, b + 0.04), x1]])); };
    for (const [a, b] of gw) if (y > gy[0] - 0.1 && y < gy[1] + 0.1) cut(s(a) - 0.1, s(b) + 0.1);
    for (const [a, b, y0, y1] of uw) if (y > y0 - 0.1 && y < y1 + 0.1) cut(s(a) - 0.1, s(b) + 0.1);
    if (y < door[3] + 0.1) cut(s(door[0]) - 0.15, s(door[1]) + 0.15);
    for (const [x0, x1] of segs) {
      // tot waar de rand de hoogte y bereikt
      let a = x0, b = x1;
      if (ytop(a) < y + 0.05) a = x0 <= mid ? L + ((y + 0.05 - SHL) / (APEX - SHL)) * (mid - L) : a;
      if (ytop(b) < y + 0.05) b = x1 >= mid ? R - ((y + 0.05 - SHR) / (APEX - SHR)) * (R - mid) : b;
      if (b > a) jt(Math.max(a, x0), Math.min(b, x1), y);
    }
  }
  // crème omlijstingen, donkere kozijnen, grijze dorpels
  const omlijst = (x0, y0, x1, y1, b = 0.1) => {
    k.block(x0 - b, y0 - 0.05, WALL - 0.03, x0, y1 + b, WALL + 0.025, C.crème);
    k.block(x1, y0 - 0.05, WALL - 0.03, x1 + b, y1 + b, WALL + 0.025, C.crème);
    k.block(x0, y1, WALL - 0.03, x1, y1 + b, WALL + 0.025, C.crème);
  };
  for (const [a, b] of gw) { omlijst(s(a), gy[0], s(b), gy[1]); k.block(s(a) - 0.12, gy[0] - 0.08, WALL - 0.03, s(b) + 0.12, gy[0], WALL + 0.07, C.dorpel); }
  for (const [a, b, y0, y1] of uw) { omlijst(s(a), y0, s(b), y1); k.block(s(a) - 0.12, y0 - 0.08, WALL - 0.03, s(b) + 0.12, y0, WALL + 0.07, C.dorpel); }
  omlijst(s(att[0]), att[2], s(att[1]), att[3], 0.07); k.block(s(att[0]) - 0.07, att[2] - 0.06, WALL - 0.03, s(att[1]) + 0.07, att[2], WALL + 0.05, C.dorpel);
  omlijst(s(door[0]), 0.05, s(door[1]), door[3], 0.13);
  for (const [a, b] of gw) k.pane(s((a + b) / 2), gy[0], gy[1], b - a, { z: WALL - 0.1, colour: C.zwart, glass: C.glas, cols: 2, rows: 3, frame: 0.05 });
  for (const [a, b, y0, y1] of uw) k.pane(s((a + b) / 2), y0, y1, b - a, { z: WALL - 0.1, colour: C.zwart, glass: C.glas, cols: 2, rows: 2, transom: y1 - 0.55, top: { cols: 2, rows: 1 }, frame: 0.05 });
  k.pane(s((att[0] + att[1]) / 2), att[2], att[3], att[1] - att[0], { z: WALL - 0.1, colour: C.zwart, glass: C.glas, cols: 1, rows: 1, frame: 0.05 });
  k.pane(s((door[0] + door[1]) / 2), 0.05, door[3], door[1] - door[0], { z: WALL - 0.1, colour: C.zwart, glass: '15181c', cols: 1, rows: 1, transom: 2.05, top: { cols: 1, rows: 1 }, frame: 0.06, panel: 1.6, panelColour: C.zwart });
  // grijze randen langs de schuine zijden en kopsteen op de top (foto: donkergrijs, kaprand ± 0,12 m)
  k.mat('ijzer');
  const rake = (x0, y0, x1, y1) => k.rod([x0, y0, WALL + 0.04], [x1, y1, WALL + 0.04], 0.06, C.grijs, { n: 5 });
  rake(L - 0.04, SHL - 0.03, mid, APEX + 0.03); rake(R + 0.04, SHR - 0.03, mid, APEX + 0.03);
  k.block(mid - 0.14, APEX - 0.08, WALL - 0.02, mid + 0.14, APEX + 0.3, WALL + 0.14, C.grijs);
  k.mat('dak');
  const f = WALL + 0.1, D = -7;
  k.add([[L - 0.05, SHL - 0.05, f], [mid, APEX, f], [mid, APEX, D], [L - 0.05, SHL - 0.05, D]], [[0, 1, 2, 3]], C.nkDak);
  k.add([[R + 0.05, SHR - 0.05, f], [R + 0.05, SHR - 0.05, D], [mid, APEX, D], [mid, APEX, f]], [[0, 1, 2, 3]], C.nkDak);
}
const delen = [
  { knoop: 'n12-voor', bag: '0014100010914046', gevel: g12 },
  { knoop: 'nk23-voor', bag: '0014100010914066', gevel: g23 },
];
save('kleine-leliestraat-3', k, delen, { bron: 'docs/panden/kleine-leliestraat-3.md', append: true });
for (const d of delen) console.log(d.knoop, d.gevel.breedte.toFixed(2), 'uit', d.gevel.uit.toFixed(2));
