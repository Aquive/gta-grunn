// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Twee kiosken op de Grote Markt. Bakken: node scripts/bake/gm-kiosken.mjs → public/models/gm-kiosken.glb + placements.json.
// Bronnen en maten: docs/panden/gm-kiosken.md. Elke knoop is een compleet volume: x rechts gezien vanaf de voorkant,
// z naar buiten (0 = BAG-gevellijn van de voorkant), de rest van het pand ligt op negatieve z. De BAG-schil wordt
// vlak gedrukt (schil.hoogte 2 cm) en dient als vloer.
import { createKit } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, save } from './pandData.mjs';

const k = createKit();
const archivo = await loadBakeFont('archivo');

// ───────────────────────── Kiosk Grote Markt (BAG 0014100010947826, 2003) ─────────────────────────
// Glazen krantenkiosk/souvenirwinkel (ATM): grijze stalen kozijnen, lichtgrijze plint, donker plat dak met overstek en
// stalen rand, gele "ATM INSIDE"-borden. Mapillary 463447138065711 (2020-06, vanaf het noordoosten) en 371451034298359.
// Gezien: glaswanden met grijze kozijnen, plint, plat dak met overstek, gele borden, schap- en folderstandaards.
// Geschat: vakverdeling (≈1,4 m), plinthoogte, zonnescherm, achter- en westwand (niet zichtbaar).
const KIOSK = '0014100010947826';
const g1 = gevel(KIOSK, [83.4, 114.9], [86, 121.1]);
{
  k.node('gm-kiosk-voor');
  const W = g1.breedte, D = 5.5;
  const C = { frame: '9aa0a6', plinth: 'b9bcbe', roof: '34373b', fascia: '6a6f74', yellow: 'f1b72c', ink: '1b1b1d', awning: '3d4045', glass: '7a8da0' };
  const PL = 0.3, TOP = 2.62;
  // één wand met breedte w (x gecentreerd, z = 0 is het wandvlak, buitenkant naar +z)
  const wall = (w, { atm = false } = {}) => {
    const n = Math.max(2, Math.round(w / 1.4)), bw = w / n;
    k.mat('natuursteen').block(-w / 2, 0, -0.1, w / 2, PL, 0.06, C.plinth);
    for (let i = 0; i < n; i++) k.pane(-w / 2 + (i + 0.5) * bw, PL, TOP, bw, { cols: 1, rows: 1, colour: C.frame, frame: 0.06, depth: 0.06, z: 0.0, glass: C.glass });
    k.mat('schrijnwerk').block(-w / 2, TOP, -0.1, w / 2, TOP + 0.1, 0.08, C.frame);
    if (atm) {
      k.mat('neon').block(-0.25, TOP - 0.7, 0.08, 1.0, TOP - 0.1, 0.12, C.yellow);
      k.sign('ATM', 0.375, TOP - 0.62, 0.12, { font: archivo, depth: 0.012, colour: C.ink, fit: 0.9 });
      k.sign('PINNEN', 0.375, TOP - 0.34, 0.12, { font: archivo, depth: 0.012, colour: C.ink, fit: 0.9 });
    }
  };
  wall(W, { atm: true });
  k.at({ x: W / 2, z: -D / 2, yaw: Math.PI / 2 }, () => wall(D)); // rechts (gezien vanaf de voorkant)
  k.at({ x: -W / 2, z: -D / 2, yaw: -Math.PI / 2 }, () => wall(D, { atm: true }));
  k.at({ x: 0, z: -D, yaw: Math.PI }, () => wall(W));
  // plat dak met overstek en stalen rand
  k.mat('dak').block(-W / 2 - 0.3, 2.78, -D - 0.3, W / 2 + 0.3, 3.0, 0.3, C.roof);
  k.mat('schrijnwerk').block(-W / 2 - 0.3, 2.72, -D - 0.3, W / 2 + 0.3, 2.78, 0.3, C.fascia);
  // zonnescherm (geschat) boven het rechterdeel van de voorkant
  k.mat('dak').add([[W / 2 - 3.0, 2.55, 0.05], [W / 2, 2.55, 0.05], [W / 2, 2.1, 1.0], [W / 2 - 3.0, 2.1, 1.0]], [[0, 1, 2, 3], [3, 2, 1, 0]], C.awning);
  // schap- en folderstandaards achter het glas (zichtbaar in de foto)
  k.mat('schrijnwerk');
  k.block(-W / 2 + 0.3, PL, -1.0, -W / 2 + 1.6, 2.0, -0.7, '8a6a3c');
  k.block(W / 2 - 1.6, PL, -D + 0.3, W / 2 - 0.3, 2.0, -D + 0.6, '3b3f44');
}

// ───────────────────────── Toiletopgang (BAG 0014100010946489, 1926) ─────────────────────────
// De BAG-"kiosk" (2,8 m) staat voor GM48–50a. In de foto's (Commons 63502891, 2016) is daar geen gebouw te zien, wel
// zwarte stalen hekwerkpalen naast Grote Markt 48 (ondergrondse herentoiletten, 1926). Daarom: een open hekwerk van
// zwart staal rond een trapgat (5,3 × 1,9 m) in plaats van een gesloten gebouwtje.
// Gezien: alleen de zwarte palen. Geschat: omvang van het hek, kantband, trapgat. Geen foto van het trapgat gevonden.
const TOILET = '0014100010946489';
const g2 = gevel(TOILET, [26.8, 150.9], [31.9, 149.3]);
{
  k.node('gm-toilet-voor');
  const W = g2.breedte, D = 1.85, hw = W / 2;
  const iron = '1c1d1f';
  k.mat('natuursteen');
  k.block(-hw, 0.0, -D, hw, 0.06, 0.0, '6c6a66'); // lage kantband rondom
  k.block(-hw + 0.25, 0.06, -D + 0.25, hw - 0.25, 0.07, -0.25, '16171a'); // donker trapgat
  k.mat('ijzer');
  const rail = (x0, z0, x1, z1) => {
    k.rod([x0, 1.08, z0], [x1, 1.08, z1], 0.022, iron, { n: 6 });
    k.rod([x0, 0.55, z0], [x1, 0.55, z1], 0.014, iron, { n: 5 });
    const len = Math.hypot(x1 - x0, z1 - z0), nb = Math.round(len / 0.12);
    for (let i = 1; i < nb; i++) { const t = i / nb; k.rod([x0 + (x1 - x0) * t, 0.07, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, 1.07, z0 + (z1 - z0) * t], 0.006, iron, { n: 4, caps: false }); }
  };
  const post = (x, z) => k.rod([x, 0.06, z], [x, 1.1, z], 0.025, iron, { n: 6 });
  const nPost = Math.round(W / 1.3);
  for (let i = 0; i <= nPost; i++) { post(-hw + (W * i) / nPost, 0); post(-hw + (W * i) / nPost, -D); }
  post(-hw, -D / 2); post(hw, -D / 2);
  rail(-hw, 0, hw, 0); rail(-hw, -D, hw, -D); rail(-hw, 0, -hw, -D); rail(hw, 0, hw, -D);
}

const delen = [
  { knoop: 'gm-kiosk-voor', bag: KIOSK, gevel: g1, schil: { hoogte: 0.02, helling: 0 } },
  { knoop: 'gm-toilet-voor', bag: TOILET, gevel: g2, schil: { hoogte: 0.02, helling: 0 } },
];
save('gm-kiosken', k, delen, { bron: 'docs/panden/gm-kiosken.md', dakKleur: '#4a4d52', append: true });
