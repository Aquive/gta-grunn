// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Der Aa-kerk (Onze Lieve Vrouwe ter Aa), A-Kerkhof, Groningen. Bakken: node scripts/bake/aakerk.mjs
// → public/models/aakerk.glb + regel in public/models/placements.json. Bronnen en maten: docs/panden/aakerk.md.
//
// Landmark-footprint 102 (OSM, `landmark: 'aakerk'`); geen BAG-schil. Eén knoop `aakerk` voor toren én kerk.
// Alles wordt getekend in een *planframe* (u, y, v): u = oost langs de kerkas, v = zuid (loodrecht op de as), y omhoog
// vanaf de stoep bij de westgevel van de toren. Oorsprong en richting uit footprint 102 (noord- en zuidmuur van de
// zijbeuken lopen op −16,7° en −19,5°; gemiddeld −17,5°) en het AHN4-DSM (tegels 933/934_2326/2327, 0,5 m).
// Plaatsing: anker = westgevel van de toren (u = −5,6), model-x = v (zuid), model-z = naar het westen.
import { createKit, steppedProfile, rectProfile } from './kit.mjs';
import { save } from './pandData.mjs';
import { bearingFromNormal } from '../../src/lib/panden.js';

export const AAKERK_ID = '102';
const k = createKit();

// ───────── kleuren (Commons 54374014/54374012 toren in de zon, 54373998 zuidkant, 26729045 noordkant; zie doc) ─────────
const C = {
  // ronde 2: baksteen bruiner en donkerder (spel belicht roze), lei donkerder, torenlei grijzer, oker minder citroen
  brick: '654339', brickDark: '57372e', brickTower: '6a4538', brickWarm: '6f493d', // herkleur 2026-12-24: baksteen ×1,4 lineair lichter (ronde 2+3 waren tegen de oude shader donkerder gekozen)
  stone: 'b3a68c', stoneDark: '8e8470', band: '958670', sill: 'b9ae98',
  ochre: 'c99c33', ochreDark: '9c7626', ochreLight: 'd6ab45', slateSpire: '4f5660', slateSpireDark: '343a43',
  red: 'a12a1d', void: '16171a', dial: '1d2026', gold: 'c9a043', paint: 'e9e4d6', mullion: 'cfc9bb', tracery: 'a8a193',
  slate: '34373d', slateDark: '2b2e33', lead: '5a5f64', glass: '2f3a42', door: '2e2a26', iron: '2a2b2d',
};

// ───────── planframe ─────────
const ORIGIN = [-300, 333.5]; // plan (0, 0): westelijk deel van de toren (DSM-top op (−0,5; −1))
const ANG = (-17.5 * Math.PI) / 180;
const U = [Math.cos(ANG), Math.sin(ANG)], V = [-U[1], U[0]]; // U = oost langs de as, V = zuid
const uW = -5.6; // westgevel van de toren (footprint 102: u = −5,6 tussen de steunberen)
const anker = [ORIGIN[0] + U[0] * uW, ORIGIN[1] + U[1] * uW];
const gevel = { anker: anker.map((a) => Math.round(a * 1000) / 1000), richting: bearingFromNormal([-U[0], -U[1]]), breedte: 38.6 };

// ───────── hulpfuncties (deels uit martinitoren.mjs) ─────────
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function dedupe(pts) { return pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }); }
/** Spitsboog-contour: breedte w, onderkant yb, aanzet ys; `f` = straal / breedte (0,5 = rondboog). */
function lancet(xc, yb, w, ys, { f = 0.8, n = 6 } = {}) {
  const h = w / 2, r = Math.max(h, f * w), pts = [[xc - h, yb], [xc + h, yb], [xc + h, ys]];
  const aTop = Math.acos((r - h) / r);
  for (let i = 1; i <= n; i++) { const a = (aTop * i) / n; pts.push([xc + h - r + r * Math.cos(a), ys + r * Math.sin(a)]); }
  for (let i = n - 1; i >= 1; i--) { const a = (aTop * i) / n; pts.push([xc - h + r - r * Math.cos(a), ys + r * Math.sin(a)]); }
  pts.push([xc - h, ys]);
  return dedupe(pts);
}
const apexOf = (w, ys, f = 0.8) => { const h = w / 2, r = Math.max(h, f * w); return ys + r * Math.sin(Math.acos((r - h) / r)); };
const roundArch = (xc, yb, w, ys, n = 8) => lancet(xc, yb, w, ys, { f: 0.5, n });

function newell(pts) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return [x, y, z];
}
/** Vlak met gegeven punten (plan: [u, y, v]), omgekeerd als de normaal niet naar `hint` wijst. */
function quad(pts, colour, hint) {
  const n = newell(pts);
  k.add(n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0 ? [...pts].reverse() : pts, [pts.map((_, i) => i)], colour);
}
/** Werk in een gevelvlak: oorsprong op plan-punt (u, v) op de grond, lokale z = buitennormaal (nu, nv), x = rechts. */
function face(u, v, nu, nv, fn) { return k.at({ x: u, z: v, yaw: Math.atan2(nu, nv) }, fn); }
/** Gevelvlak tussen planpunten A en B met buitennormaal n; fn(xa, xb, X) met X(p) = lokale x van planpunt p. */
const segFace = (A, B, nOut, fn) => {
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], right = [nOut[1], -nOut[0]];
  const xa = (A[0] - mid[0]) * right[0] + (A[1] - mid[1]) * right[1], xb = (B[0] - mid[0]) * right[0] + (B[1] - mid[1]) * right[1];
  face(mid[0], mid[1], nOut[0], nOut[1], () => fn(Math.min(xa, xb), Math.max(xa, xb), (p) => (p[0] - mid[0]) * right[0] + (p[1] - mid[1]) * right[1]));
};
/** Regelmatig prisma (n zijden, apothema a) met platte normalen; `phase` 0 = vlak naar +u. */
function prism(n, a, y0, y1, colour, { top = true, bottom = false, topColour = colour, cx = 0, cz = 0, phase = 0 } = {}) {
  const R = a / Math.cos(Math.PI / n), P = (i, y) => { const t = phase + Math.PI / n + (2 * Math.PI * i) / n; return [cx + R * Math.cos(t), y, cz + R * Math.sin(t)]; };
  for (let i = 0; i < n; i++) {
    const t = phase + Math.PI / n + (2 * Math.PI * (i + 0.5)) / n;
    quad([P(i, y0), P(i + 1, y0), P(i + 1, y1), P(i, y1)], colour, [Math.cos(t), 0, Math.sin(t)]);
  }
  if (top) quad(Array.from({ length: n }, (_, i) => P(i, y1)), topColour, [0, 1, 0]);
  if (bottom) quad(Array.from({ length: n }, (_, i) => P(i, y0)), colour, [0, -1, 0]);
}
/** Piramide/spits (n zijden) op (x, y, z) met straal r en hoogte h. */
function spire(x, y, z, r, h, colour, { n = 4, phase = Math.PI / 4 } = {}) {
  const P = (i) => { const t = phase + (2 * Math.PI * i) / n; return [x + r * Math.cos(t), y, z + r * Math.sin(t)]; };
  for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), m = [(a[0] + b[0]) / 2 - x, 0.3, (a[2] + b[2]) / 2 - z]; quad([a, b, [x, y + h, z]], colour, m); }
}

// ── achtkanten van de houten bekroning (in het torenvlak: x = u, z = v rond het torenmidden) ──
/** Afgeschuind vierkant: halve breedte a, afschuining c (c = 0,586·a geeft een regelmatige achtkant). Hoekpunten tegen de klok in vanaf +u. */
const octRing = (a, c) => [[a, -(a - c)], [a, a - c], [a - c, a], [-(a - c), a], [-a, a - c], [-a, -(a - c)], [-(a - c), -a], [a - c, -a]];
const regOct = (a) => octRing(a, a * (1 - Math.tan(Math.PI / 8)));
/**
 * Mantel tussen ringen (elk [y, ring]) met per zijvlak drie banen: hoekstroken (`pil` m breed, kleur `edge`) en het
 * middenveld (`mid`, per zijde i: mid[i % mid.length]). Geeft de oker pilasters en het leien veld van de toren.
 */
function mantle(rings, { mid = [C.slateSpire], edge = C.ochre, pil = 0.45 } = {}) {
  for (let r = 0; r < rings.length - 1; r++) {
    const [y0, A] = rings[r], [y1, B] = rings[r + 1];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const a0 = [A[i][0], y0, A[i][1]], b0 = [A[j][0], y0, A[j][1]], a1 = [B[i][0], y1, B[i][1]], b1 = [B[j][0], y1, B[j][1]];
      const L0 = Math.hypot(b0[0] - a0[0], b0[2] - a0[2]), L1 = Math.hypot(b1[0] - a1[0], b1[2] - a1[2]);
      const t0 = Math.min(0.45, pil / L0), t1 = Math.min(0.45, pil / L1);
      const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      const m = [(A[i][0] + A[j][0] + B[i][0] + B[j][0]) / 4, 0, (A[i][1] + A[j][1] + B[i][1] + B[j][1]) / 4];
      const hint = [m[0], 0, m[2]];
      const p0 = lerp(a0, b0, t0), q0 = lerp(a0, b0, 1 - t0), p1 = lerp(a1, b1, t1), q1 = lerp(a1, b1, 1 - t1);
      quad([a0, p0, p1, a1], edge, hint);
      quad([p0, q0, q1, p1], mid[i % mid.length], hint);
      quad([q0, b0, b1, q1], edge, hint);
    }
  }
}
/** Vlakke plaat over een ring (vloer/dekplaat), normaal omhoog of omlaag. */
const ringCap = (ring, y, colour, up = true) => quad(ring.map((p) => [p[0], y, p[1]]), colour, [0, up ? 1 : -1, 0]);
/** Kroonlijst rond een ring: uitstekende plaat (over) van y0 tot y1, met onderkant. */
function ringCornice(ring, y0, y1, colour, over = 0.3, colourUnder = C.ochreDark) {
  const out = ring.map(([x, z]) => { const l = Math.hypot(x, z); return [x * (l + over) / l, z * (l + over) / l]; });
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, a = out[i], b = out[j], m = [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2];
    quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], colour, m);
  }
  ringCap(out, y1, colour, true);
  ringCap(out, y0, colourUnder, false);
}
/** Balustrade met spijlen tussen twee planpunten (in het torenvlak), hoogte h op y. */
function balustradeSeg(A, B, y, h, colour, { pitch = 0.32 } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(2, Math.round(L / pitch));
  const d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  k.rod([A[0], y + h, A[1]], [B[0], y + h, B[1]], 0.07, colour, { n: 4 }); // handregel
  k.rod([A[0], y + 0.08, A[1]], [B[0], y + 0.08, B[1]], 0.06, colour, { n: 4, caps: false }); // voetregel
  for (let i = 1; i < n; i++) { const t = (L * i) / n; k.turned(A[0] + d[0] * t, y + 0.1, A[1] + d[1] * t, [[0, 0.05], [h * 0.3, 0.075], [h * 0.55, 0.04], [h * 0.9, 0.05]], colour, { n: 4 }); }
}

// ═════════════════════════════ TOREN ═════════════════════════════
// Bakstenen romp (Commons 54374014, 62117862, 30304610): vierkant ~10,6 m (footprint: westgevel u = −5,6, steunberen op
// v = −5,3 en 4,4; DSM-top 40–42 m met kroonlijst tot ±6,1). Bovenste geleding (vanaf ~27 m) met gebande hoeklisenen
// (zandsteen/baksteen), een grote blinde rondboog per zijde met twee galmgaten, kroonlijst op 40,3–41,2 m, balustrade
// en vier hoekpinakels. Houten bekroning 1711–1718 (oker en lei, AHN-DSM + Commons 26729045):
//   geleding 1 (uurwerk) 41,2–51,2, klok 51,2–55, open lantaarn 55–60,4, omloop 61–62, lantaarn 2 tot 67,6,
//   koepeltje tot 71,4, lantaarntje 71,4–72,6, bol tot ~73,7 (DSM-top), windvaan tot ~76 m.
const TW = { cu: -0.3, cv: -0.6, h: 5.3, top: 40.3, cor: 41.2 };
const brickT = C.brickTower;

/** Gebande hoeklisene: blokken baksteen/zandsteen om en om (natuursteen 0,32 m, baksteen 0,5 m), x0..x1 in het vlak. */
function bandedPilaster(x0, x1, y0, y1, z0, z1) {
  let y = y0, stoneNext = true;
  while (y < y1 - 0.05) {
    const h = Math.min(stoneNext ? 0.32 : 0.5, y1 - y);
    if (stoneNext) k.mat('natuursteen').block(x0, y, z0, x1, y + h, z1 + 0.04, C.band); // ronde 5: banden minder contrastrijk (Mapillary Brugstraat)
    else k.mat('baksteen').block(x0, y, z0, x1, y + h, z1, brickT);
    y += h; stoneNext = !stoneNext;
  }
}

k.node('aakerk');
k.at({ x: 0, z: uW, yaw: Math.PI / 2 }, () => {
  // in deze ruimte: punt (u, y, v) plan; omdat at() de as roteert: lokale x = u, z = v
  k.at({ x: TW.cu, z: TW.cv }, () => {
    const H = TW.h;
    const sides = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // oost, zuid, west, noord
    for (const [nu, nv] of sides) {
      const west = nu === -1, east = nu === 1;
      face(nu * H, nv * H, nu, nv, () => {
        // romp: muur met gaten voor galmgaten (bovenste geleding) en, aan de westkant, het portaal en twee vensters
        const holes = [];
        const louvres = [-1.05, 1.05].map((x) => roundArch(x, 35.6, 0.85, 38.4)); // ronde 3: hoger en smaller (Commons 54374014: 1,6 m onder de kroonlijst)
        holes.push(...louvres);
        if (west) holes.push(rect(-1.15, 0, 1.15, 3.6), ...[-1.3, 1.3].map((x) => roundArch(x, 9.4, 1.0, 12.4)));
        k.mat('baksteen').slab(rect(-H, -1, H, TW.top), -0.9, 0, brickT, { holes });
        for (const L of louvres) { // galmgaten: donker met brede galmborden
          k.mat('ijzer').slab(L, -0.62, -0.6, C.void, { sides: false });
          k.mat('schrijnwerk');
          for (let y = 35.9; y < 38.5; y += 0.8) k.add([[L[0][0], y, -0.55], [L[1][0], y, -0.55], [L[1][0], y + 0.42, -0.25], [L[0][0], y + 0.42, -0.25]], [[0, 1, 2, 3]], C.slateSpireDark);
          k.mat('natuursteen').block(L[0][0] - 0.1, 35.45, -0.5, L[1][0] + 0.1, 35.6, 0.08, C.stone);
        }
        // grote blinde rondboog om de twee galmgaten (Commons 54374014), boogband en negge
        k.mat('baksteen').arch(0, 37.5, 4.4, 2.2, 0.4, 0, 0.18, C.brickDark, { n: 14 }); // blinde boog, top ~40 m
        for (const x of [-2.4, 2.4]) k.block(x - 0.2, 29.0, 0, x + 0.2, 37.5, 0.18, C.brickDark);
        k.mat('natuursteen').block(-2.7, 34.9, 0, 2.7, 35.1, 0.2, C.stone); // dorpelband
        // gebande hoeklisenen (bovenste geleding, ~27–40,3 m) en eenvoudige hoeklisenen eronder
        bandedPilaster(-H - 0.3, -H + 1.6, 20.0, TW.top, 0, 0.3); // ronde 2: banden vanaf ~20 m (Commons 30304610)
        bandedPilaster(H - 1.6, H + 0.3, 20.0, TW.top, 0, 0.3);
        k.mat('baksteen');
        for (const s of [-1, 1]) k.block(s * (H - 1.4), -1, 0, s * (H + 0.3), 20.0, 0.3, C.brickDark);
        // middengeleding: hoge blinde spitsboognis (Commons 30304610)
        if (!east) {
          k.slab(lancet(0, 15.6, 3.4, 24.0, { f: 0.62 }), -0.25, -0.24, C.brickDark, { sides: false });
          k.mat('natuursteen').block(-2.6, 26.6, 0, 2.6, 26.85, 0.32, C.stone); // waterlijst
        }
        // kroonlijst (40,3–41,2 m), oversteek 0,8 m
        k.mat('natuursteen').ledge(-H - 0.8, H + 0.8, TW.top, steppedProfile([[0.35, 0.3], [0.6, 0.25], [0.85, 0.35]]), C.stone, { ends: false });
        if (west) {
          // portaal (Commons 19190791, 120376995): okergeel barok omlijsting met zwart plaquette, dubbele deur
          k.mat('schrijnwerk').slab(rect(-1.15, 0, 1.15, 3.6), -0.45, -0.44, C.door, { sides: false });
          k.block(-0.04, 0, -0.44, 0.04, 3.4, -0.4, C.iron);
          k.mat('natuursteen');
          for (const s of [-1, 1]) { k.block(s * 1.15, 0, 0, s * 1.75, 5.6, 0.25, C.ochre); k.block(s * 1.1, 0, 0, s * 1.2, 3.6, 0.05, C.ochreDark); }
          k.block(-1.75, 3.6, 0, 1.75, 4.0, 0.3, C.ochre);
          k.block(-1.3, 4.1, 0.05, 1.3, 5.3, 0.2, C.void); // plaquette
          k.block(-2.05, 5.6, 0, 2.05, 5.95, 0.4, C.ochre); // hoofdgestel
          k.arch(0, 5.95, 4.0, 0.9, 0.35, 0, 0.4, C.ochre, { n: 10 }); // segmentfronton
          for (const x of [-1.3, 1.3]) { // twee rondboogvensters boven het portaal
            k.mat('ijzer').slab(roundArch(x, 9.4, 1.0, 12.4), -0.42, -0.4, C.glass, { sides: false });
            k.mat('natuursteen').block(x - 0.6, 9.25, -0.4, x + 0.6, 9.4, 0.08, C.stone);
          }
          // lantaarns naast de deur
          for (const s of [-1, 1]) { k.mat('ijzer').block(s * 2.3 - 0.15, 3.0, 0.05, s * 2.3 + 0.15, 3.6, 0.35, C.iron); }
        }
      });
    }
    // steunberen op de westhoeken (diagonaal, Commons 120391891) en de footprint-stompjes
    for (const sv of [-1, 1]) k.at({ x: -H, z: sv * H, yaw: Math.atan2(-1, sv) }, () => {
      k.mat('baksteen').block(-0.8, -1, 0, 0.8, 5.5, 1.6, C.brickDark);
      k.add([[-0.8, 5.5, 1.6], [0.8, 5.5, 1.6], [0.8, 7.0, 0], [-0.8, 7.0, 0]], [[0, 1, 2, 3]], C.brickDark);
      for (const sx of [-1, 1]) k.add(sx < 0 ? [[-0.8, 5.5, 0], [-0.8, 5.5, 1.6], [-0.8, 7.0, 0]] : [[0.8, 5.5, 1.6], [0.8, 5.5, 0], [0.8, 7.0, 0]], [[0, 1, 2]], C.brickDark);
      k.mat('natuursteen').block(-0.85, 0, 0, 0.85, 1.4, 1.7, C.stoneDark);
    });
    // dakvlak (dicht van boven) en omloop
    k.mat('dak').block(-H, TW.cor - 0.1, -H, H, TW.cor, H, C.lead);
    k.mat('schrijnwerk');
    const G = H + 0.5, yb = TW.cor;
    for (const [A, B] of [[[-G, -G], [G, -G]], [[G, -G], [G, G]], [[G, G], [-G, G]], [[-G, G], [-G, -G]]]) balustradeSeg(A, B, yb, 0.95, C.ochre);
    // hoekpinakels (zandsteen, Commons 54374014)
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const x = su * (H + 0.1), z = sv * (H + 0.1);
      k.mat('natuursteen').block(x - 0.45, yb, z - 0.45, x + 0.45, yb + 0.9, z + 0.45, C.stone);
      spire(x, yb + 0.9, z, 0.55, 3.6, C.stoneDark, { n: 4, phase: Math.PI / 4 });
      for (const [dx, dz] of [[-su * 1.4, 0], [0, -sv * 1.4]]) { k.block(x + dx - 0.25, yb, z + dz - 0.25, x + dx + 0.25, yb + 0.6, z + dz + 0.25, C.stone); spire(x + dx, yb + 0.6, z + dz, 0.32, 2.2, C.stoneDark, { n: 4, phase: Math.PI / 4 }); } // kleine pinakels ernaast
    }

    // ═══ houten bekroning ═══
    k.mat('schrijnwerk');
    // geleding 1: afgeschuind vierkant; de schuine vlakken lopen onderaan uit (klokvormige rok van lei)
    const A1 = 4.4, chamf = (t) => 0.7 + (2.2 - 0.7) * Math.sqrt(t); // boven: hoofdvlak 4,4 m, schuin vlak 3,1 m (Commons 30304610) // t = 0 onder, 1 boven
    const ys1 = [41.2, 42.0, 43.0, 44.4, 46.2, 50.6];
    const rings1 = ys1.map((y) => [y, octRing(A1, chamf(Math.min(1, (y - 41.2) / 5.0)))]);
    mantle(rings1, { mid: [C.slateSpire], edge: C.ochre, pil: 0.8 });
    ringCornice(octRing(A1, 2.2), 50.3, 51.2, C.ochre, 0.4);
    // hoekribben (oker, iets uit het vlak)
    for (let i = 0; i < 8; i++) for (let r = 0; r < rings1.length - 1; r++) {
      const [y0, Ra] = rings1[r], [y1, Rb] = rings1[r + 1], out = (p) => { const l = Math.hypot(p[0], p[1]); return [p[0] * (l + 0.08) / l, p[1] * (l + 0.08) / l]; };
      const a = out(Ra[i]), b = out(Rb[i]);
      k.rod([a[0], y0, a[1]], [b[0], y1, b[1]], 0.2, C.ochreLight, { n: 4, caps: false });
    }
    // per hoofdvlak: uurwerk in rood kader, twee vensters, rode rondboogdeur (Commons 54374014)
    for (const [nu, nv] of sides) face(nu * A1, nv * A1, nu, nv, () => {
      k.mat('schrijnwerk');
      k.block(-1.35, 46.95, 0, 1.35, 49.75, 0.06, C.red); // rood kader
      k.at({ y: 48.35, z: 0.06 }, () => {
        const R = 1.12;
        k.slab(Array.from({ length: 20 }, (_, i) => [R * Math.cos((i * Math.PI) / 10), R * Math.sin((i * Math.PI) / 10)]), 0, 0.05, C.dial);
        k.mat('ijzer').slab(Array.from({ length: 20 }, (_, i) => [(R + 0.1) * Math.cos((i * Math.PI) / 10), (R + 0.1) * Math.sin((i * Math.PI) / 10)]), 0, 0.08, C.gold, { holes: [Array.from({ length: 20 }, (_, i) => [(R - 0.02) * Math.cos((i * Math.PI) / 10), (R - 0.02) * Math.sin((i * Math.PI) / 10)])], sides: false });
        for (let h = 0; h < 12; h++) { const a = (h * Math.PI) / 6; k.at({ roll: -a }, () => k.block(-0.07, R - 0.36, 0.05, 0.07, R - 0.1, 0.08, C.gold)); }
        k.at({ roll: -2.1 }, () => k.block(-0.06, -0.1, 0.08, 0.06, 0.65, 0.11, C.gold));
        k.at({ roll: 0.5 }, () => k.block(-0.04, -0.12, 0.11, 0.04, 0.95, 0.13, C.gold));
      });
      k.mat('schrijnwerk');
      for (const x of [-0.55, 0.55]) { k.block(x - 0.38, 45.55, 0, x + 0.38, 46.75, 0.04, C.ochre); k.mat('ijzer').block(x - 0.28, 45.65, 0.04, x + 0.28, 46.65, 0.05, C.glass); k.mat('schrijnwerk'); }
      k.add([[-1.1, 46.75, 0.06], [1.1, 46.75, 0.06], [0, 47.0, 0.06]], [[0, 1, 2]], C.ochre); // kapje boven de vensters
      k.slab([[-0.5, 41.3], [0.5, 41.3], ...roundArch(0, 41.3, 1.0, 44.4, 6).slice(2)], 0, 0.05, C.red); // deur/luik
      k.block(-0.62, 41.2, 0, 0.62, 41.3, 0.12, C.ochre);
    });
    // schuine vlakken: twee venstertjes onder een kapje (Commons 30304610); afstand (2a − c)/√2 bij c ≈ 2,1
    for (const t of [1, 3, 5, 7].map((i) => (i * Math.PI) / 4)) {
      const d = (2 * A1 - 2.12) / Math.SQRT2 + 0.02;
      face(d * Math.cos(t), d * Math.sin(t), Math.cos(t), Math.sin(t), () => {
        k.mat('schrijnwerk');
        for (const x of [-0.5, 0.5]) { k.block(x - 0.36, 45.55, 0, x + 0.36, 46.75, 0.04, C.ochre); k.mat('ijzer').block(x - 0.26, 45.65, 0.04, x + 0.26, 46.65, 0.05, C.glass); k.mat('schrijnwerk'); }
        k.add([[-1.0, 46.75, 0.06], [1.0, 46.75, 0.06], [0, 47.0, 0.06]], [[0, 1, 2]], C.ochre);
      });
    }
    // klok (51,2–55): holle overgang naar de open lantaarn
    const rB = [[51.2, octRing(A1 - 0.05, 2.2)], [52.4, regOct(3.75)], [53.8, regOct(3.42)], [55.0, regOct(3.3)]]; // ronde 2: slanker
    mantle(rB, { mid: [C.slateSpire], edge: C.ochre, pil: 0.6 });
    // geleding 2: open lantaarn (55–60,4), regelmatige achtkant apothema 3,6
    const lantern = (a, y0, y1, { posts = 0.6, rail = true, archY = 0.62 } = {}) => {
      const side = 2 * a * Math.tan(Math.PI / 8);
      // open lantaarn: door de bogen zie je lucht (Commons 40923190); alleen een donkere klokkenstoel in het midden
      k.mat('schrijnwerk').block(-a * 0.35, y0, -a * 0.35, a * 0.35, y0 + (y1 - y0) * 0.55, a * 0.35, C.slateSpireDark);
      ringCap(regOct(a), y0 + 0.02, C.slateSpireDark, true); ringCap(regOct(a), y1 - 0.02, C.slateSpireDark, false);
      for (let i = 0; i < 8; i++) {
        const t = (Math.PI * i) / 4;
        face(a * Math.cos(t), a * Math.sin(t), Math.cos(t), Math.sin(t), () => {
          const hs = side / 2 + 0.03, aw = side - 2 * posts - 0.1;
          const hole = roundArch(0, y0 + 0.5, aw, y1 - archY - aw / 2, 6);
          k.mat('schrijnwerk').slab(rect(-hs, y0, hs, y1), -0.15, 0.0, C.slateSpire, { holes: [hole], back: true });
          k.block(-hs, y0, 0.0, -hs + posts, y1, 0.16, C.ochre); // hoekpilasters
          k.block(hs - posts, y0, 0.0, hs, y1, 0.16, C.ochre);
          if (rail) balustradeSeg([-aw / 2, -0.4], [aw / 2, -0.4], y0 + 0.5, 0.9, C.ochre, { pitch: 0.3 });
        });
      }
    };
    lantern(3.3, 55.0, 60.4);
    ringCornice(regOct(3.3), 60.2, 61.0, C.ochre, 0.4);
    // omloop met balustrade (61–62)
    {
      const R = regOct(3.55);
      for (let i = 0; i < 8; i++) balustradeSeg(R[i], R[(i + 1) % 8], 61.0, 0.9, C.ochre);
      // vlaggenmasten (wit, schuin naar buiten; Commons 54374012)
      for (const s of [-1, 1]) k.mat('schrijnwerk').rod([0, 61.0, s * 2.6], [0, 66.4, s * 6.4], 0.06, C.paint, { n: 4 });
    }
    // geleding 3: holle rok en tweede lantaarn (62–67,6)
    k.mat('schrijnwerk');
    mantle([[61.0, regOct(3.1)], [62.2, regOct(2.75)], [63.4, regOct(2.5)]], { mid: [C.slateSpire], edge: C.ochre, pil: 0.45 });
    lantern(2.5, 63.4, 67.2, { posts: 0.42, archY: 0.5 });
    ringCornice(regOct(2.5), 67.0, 67.7, C.ochre, 0.3);
    // koepeltje (67,7–71,4): holle, geribde kap, lantaarntje, bol, vaan
    mantle([[67.7, regOct(2.3)], [68.6, regOct(1.7)], [69.8, regOct(1.25)], [71.1, regOct(0.95)]], { mid: [C.slateSpire], edge: C.ochre, pil: 0.3 });
    ringCornice(regOct(0.95), 71.1, 71.35, C.ochre, 0.12);
    prism(8, 0.55, 71.35, 72.45, C.void, { top: false });
    for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + (Math.PI * i) / 4, R = 0.88; k.block(R * Math.cos(t) - 0.09, 71.35, R * Math.sin(t) - 0.09, R * Math.cos(t) + 0.09, 72.45, R * Math.sin(t) + 0.09, C.ochre); }
    k.turned(0, 72.45, 0, [[0, 1.05], [0.18, 1.0], [0.45, 0.65], [0.75, 0.3], [0.95, 0.12]], C.slateSpire, { n: 8 });
    k.mat('ijzer');
    k.turned(0, 73.3, 0, [[0, 0.12], [0.1, 0.28], [0.3, 0.36], [0.5, 0.28], [0.62, 0.06]], C.gold, { n: 8 }); // vergulde bol (DSM-top ~73,7)
    k.rod([0, 73.9, 0], [0, 76.0, 0], 0.05, C.iron, { n: 4 });
    k.turned(0, 74.0, 0, [[0, 0.03], [0.12, 0.14], [0.24, 0.03]], C.gold, { n: 6 });
    const bird = [[-0.7, 0], [-0.35, 0.3], [0.1, 0.25], [0.45, 0.55], [0.6, 0.45], [0.5, 0.15], [0.75, -0.05], [0.2, -0.15], [-0.2, -0.05]];
    k.at({ y: 74.9, yaw: Math.PI / 2 }, () => k.slab(bird, -0.03, 0.03, C.gold, { back: true }));
  });
});

// ═════════════════════════════ KERK ═════════════════════════════
// Plan uit footprint 102, hoogtes uit AHN4-DSM (maaiveld 3,8 m NAP):
//   schip en koor: muren v = −7 / +5 (as v = −1), goot 26,8, nok 35,0; westgevel tegen de toren (u = 5).
//   kruisbeuk: u 20,5–31,5, noordkop v = −18, zuidkop v = 14,9, schilddaken naar beide koppen.
//   zijbeuken: lessenaarsdaken, goot 14, aanzet 19,5 tegen het schip; west u −4,8…20,5 (noord v −15,6, zuid 14,6),
//   oost (koorzijbeuken) u 31,5…51 (noord v −12,8, zuid 11,5). Koor: vijfzijdige sluiting (halve tienhoek, R 6 m om
//   (47,5; −1)), kooromgang (twaalfhoekige buitenmuur op R ≈ 12,2 m, footprint), goot 12,5.
const K = {
  vN: -7.0, vS: 5.0, vc: -1.0, eave: 25.6, ridge: 33.9, u0: 5.0, ua: 47.5, Ra: 6.0, // ronde 4: 1,2 m lager (Vismarkt-foto: kerk t.o.v. torenkroonlijst; DSM-max overschat)
  aisleEave: 14.0, aisleTop: 19.5, aWest: -4.8, vNa: -15.6, vSa: 14.6,
  tr: { u0: 20.5, u1: 31.5, vN: -18.0, vS: 14.9 },
  choirAisle: { vN: -12.8, vS: 11.5, eave: 12.5, top: 18.5 },
  bays: [-4.8, 4.3, 12.8, 20.5], choirBays: [31.5, 40.7, 47.5],
};
/** Bakstenen muur met spitsboogvensters: donker glas-in-lood, witte montants en tracering (Commons 54373998). */
function brickWall(x0, x1, y0, y1, wins, { colour = C.brick, thick = 0.9 } = {}) {
  k.mat('baksteen');
  const holes = wins.map((w) => lancet(w.x, w.y0, w.w, w.ys, { f: w.f ?? 0.62 }));
  k.slab(rect(x0, y0, x1, y1), -thick, 0, colour, { holes });
  for (const w of wins) {
    const f = w.f ?? 0.62, L = lancet(w.x, w.y0, w.w, w.ys, { f });
    k.mat('ijzer').slab(L, -0.42, -0.4, C.glass, { sides: false });
    k.mat('baksteen');
    for (let i = 0; i < L.length; i++) { // negge (dagkant)
      const a = L[i], b = L[(i + 1) % L.length];
      quad([[a[0], a[1], -0.4], [b[0], b[1], -0.4], [b[0], b[1], 0], [a[0], a[1], 0]], C.brickDark, [w.x - (a[0] + b[0]) / 2, (w.y0 + w.ys) / 2 - (a[1] + b[1]) / 2, 0]);
    }
    k.mat('schrijnwerk');
    const nm = w.w > 3.2 ? 3 : w.w > 1.8 ? 1 : 0;
    for (let i = 1; i <= nm; i++) { const x = w.x - w.w / 2 + (w.w * i) / (nm + 1); k.block(x - 0.07, w.y0, -0.4, x + 0.07, w.ys + 0.25, -0.32, C.mullion); }
    const ap = apexOf(w.w, w.ys, f), rr = Math.min(w.w * 0.26, (ap - w.ys) * 0.42);
    if (ap - w.ys > 0.8) { // ronde 2: geen witte ring meer, maar twee spitsboogjes met een kleine pas erboven (visblaas-achtig)
      for (const sx of [-1, 1]) { const xc = w.x + (sx * w.w) / 4, bw = w.w / 2; k.slab(lancet(xc, w.ys - 0.2, bw, w.ys + 0.15, { f: 0.75, n: 4 }), -0.4, -0.34, C.tracery, { holes: [lancet(xc, w.ys - 0.2, bw - 0.2, w.ys + 0.15, { f: 0.75, n: 4 })], sides: false }); }
      const ring = (r) => Array.from({ length: 10 }, (_, i) => [w.x + r * Math.cos((i * Math.PI) / 5), w.ys + (ap - w.ys) * 0.62 + r * Math.sin((i * Math.PI) / 5)]);
      k.slab(ring(rr * 0.75 + 0.08), -0.4, -0.34, C.tracery, { holes: [ring(rr * 0.75)], sides: false });
    }
    for (let y = w.y0 + 1.6; y < w.ys - 0.5; y += 1.6) k.block(w.x - w.w / 2, y - 0.04, -0.4, w.x + w.w / 2, y + 0.04, -0.36, C.mullion); // windijzers/roeden
    k.mat('natuursteen').block(w.x - w.w / 2 - 0.1, w.y0 - 0.2, -0.4, w.x + w.w / 2 + 0.1, w.y0, 0.12, C.sill); // lekdorpel
  }
  k.mat('baksteen');
}
/** Steunbeer met waterlijst (vlak, Commons 54373998). */
function buttress(x, y1, depth = 1.5, w = 1.2, colour = C.brickDark) {
  k.mat('baksteen').block(x - w / 2, -1, 0, x + w / 2, y1, depth, colour);
  k.add([[x - w / 2, y1, depth], [x + w / 2, y1, depth], [x + w / 2, y1 + depth * 0.9, 0], [x - w / 2, y1 + depth * 0.9, 0]], [[0, 1, 2, 3]], colour);
  for (const sx of [-1, 1]) k.add(sx < 0 ? [[x - w / 2, y1, 0], [x - w / 2, y1, depth], [x - w / 2, y1 + depth * 0.9, 0]] : [[x + w / 2, y1, depth], [x + w / 2, y1, 0], [x + w / 2, y1 + depth * 0.9, 0]], [[0, 1, 2]], colour);
  k.block(x - w / 2 - 0.05, y1 * 0.5, 0, x + w / 2 + 0.05, y1 * 0.5 + 0.3, depth + 0.1, colour);
}
/** Dakkapelletje (Commons 26729045: veel kleine kapellen met zadeldakje) op (u, y, v), front naar (nu, nv). */
function dormer(u, y, v, nu, nv, s = 1) {
  k.at({ x: u, y, z: v, yaw: Math.atan2(nu, nv), scale: s }, () => {
    k.mat('schrijnwerk').block(-0.5, 0, -1.0, 0.5, 0.95, 0.05, C.slateDark);
    k.block(-0.34, 0.12, 0.05, 0.34, 0.78, 0.08, C.paint);
    k.mat('ijzer').block(-0.26, 0.2, 0.08, 0.26, 0.7, 0.09, C.glass);
    k.mat('dak').add([[-0.65, 0.95, 0.18], [0.65, 0.95, 0.18], [0, 1.5, 0.18]], [[0, 1, 2]], C.slateDark);
    quad([[-0.65, 0.95, 0.18], [0, 1.5, 0.18], [0, 1.5, -1.1], [-0.65, 0.95, -1.1]], C.slate, [-1, 1, 0]);
    quad([[0.65, 0.95, 0.18], [0, 1.5, 0.18], [0, 1.5, -1.1], [0.65, 0.95, -1.1]], C.slate, [1, 1, 0]);
    k.mat('ijzer').rod([0, 1.5, 0.12], [0, 2.0, 0.12], 0.03, C.iron, { n: 4 });
  });
}
/** Lessenaarsdak van (u0..u1) tussen v = vLow (goot yLow) en vHigh (yHigh), plus dakkapellen. */
function leanTo(u0, u1, vLow, yLow, vHigh, yHigh, { dormers = [], over = 0.35 } = {}) {
  const sg = Math.sign(vLow - vHigh);
  k.mat('dak');
  quad([[u0, yLow - 0.15, vLow + sg * over], [u1, yLow - 0.15, vLow + sg * over], [u1, yHigh, vHigh], [u0, yHigh, vHigh]], C.slate, [0, 1, sg]);
  for (const u of dormers) { const t = 0.4, v = vLow + (vHigh - vLow) * t, y = yLow + (yHigh - yLow) * t; dormer(u, y - 0.2, v, 0, sg, 0.9); }
}

k.at({ x: 0, z: uW, yaw: Math.PI / 2 }, () => {
  // ── zijbeuken west (naast de toren tot de kruisbeuk): muren, vensters, steunberen, lessenaarsdaken ──
  for (const [vA, nv] of [[K.vNa, -1], [K.vSa, 1]]) {
    segFace([K.aWest, vA], [K.tr.u0, vA], [0, nv], (xa, xb, X) => {
      const wins = [];
      for (let i = 0; i < 3; i++) wins.push({ x: X([(K.bays[i] + K.bays[i + 1]) / 2, vA]), y0: 3.2, w: 3.6, ys: 9.2, f: 0.75 });
      brickWall(xa, xb, -1, K.aisleEave, wins);
      for (const u of K.bays.slice(1)) buttress(X([u, vA]), 9.5, 1.6, 1.3);
      k.mat('natuursteen').ledge(xa, xb, K.aisleEave - 0.3, steppedProfile([[0.12, 0.12], [0.25, 0.18]]), C.sill, { ends: false });
    });
    leanTo(K.aWest - 0.3, K.tr.u0, vA, K.aisleEave, nv < 0 ? K.vN : K.vS, K.aisleTop, { dormers: [-1.5, 2.0, 6.5, 10.5, 15.0, 18.5] });
    // westgevel van de zijbeuk
    const vIn = nv < 0 ? -TW.h + TW.cv : TW.h + TW.cv;
    segFace([K.aWest, vA], [K.aWest, vIn], [-1, 0], (xa, xb, X) => {
      const xr = X([K.aWest, vA]), xl = X([K.aWest, vIn]);
      k.mat('baksteen').slab([[xa, -1], [xb, -1], [xb, xr > xl ? K.aisleEave : K.aisleTop], [xa, xr > xl ? K.aisleTop : K.aisleEave]], -0.9, 0, C.brick, { holes: [lancet((xa + xb) / 2, 3.4, 2.6, 9.2, { f: 0.6 })] });
      k.mat('ijzer').slab(lancet((xa + xb) / 2, 3.4, 2.6, 9.2, { f: 0.6 }), -0.42, -0.4, C.glass, { sides: false });
    });
  }
  // ── schip (clerestory boven de zijbeuken) van de toren tot de kruisbeuk ──
  segFace([K.u0, K.vN], [K.u0, K.vS], [-1, 0], (xa, xb, X) => { // westmuur van het schip naast/boven de toren
    const xc = X([K.u0, K.vc]);
    k.mat('baksteen').slab([[xa, K.aisleTop - 1.5], [xb, K.aisleTop - 1.5], [xb, K.eave], [xc, K.ridge - 0.3], [xa, K.eave]], -0.8, 0, C.brick);
  });
  for (const [vS, nv] of [[K.vN, -1], [K.vS, 1]]) {
    segFace([K.u0, vS], [K.tr.u0, vS], [0, nv], (xa, xb, X) => {
      brickWall(xa, xb, K.aisleTop - 1.2, K.eave, [0, 1].map((i) => ({ x: X([(K.bays[i + 1] + K.bays[i + 2]) / 2, vS]), y0: 20.6, w: 4.2, ys: 22.0, f: 0.55 })), { thick: 0.8 });
      k.mat('natuursteen').ledge(xa, xb, K.eave - 0.35, steppedProfile([[0.15, 0.15], [0.3, 0.2]]), C.sill, { ends: false });
    });
  }
  // ── kruisbeuk: kopgevels met groot venster (noord: portaal), zijmuren boven de zijbeuken ──
  for (const [vE, nv] of [[K.tr.vN, -1], [K.tr.vS, 1]]) {
    segFace([K.tr.u0, vE], [K.tr.u1, vE], [0, nv], (xa, xb) => {
      const xm = (xa + xb) / 2;
      brickWall(xa, xb, -1, K.eave, [{ x: xm, y0: nv < 0 ? 6.2 : 10.5, w: 4.3, ys: 21.8, f: 0.62 }], { thick: 1.0 }); // ronde 3: smaller, zuid hoger (Commons 30304610)
      for (const x of [xa + 0.6, xb - 0.6]) k.mat('baksteen').block(x - 0.6, -1, 0, x + 0.6, K.eave - 0.4, 0.5, C.brickDark); // hoeklisenen
      k.mat('natuursteen').ledge(xa, xb, K.eave - 0.35, steppedProfile([[0.15, 0.15], [0.3, 0.2]]), C.sill, { ends: false });
      if (nv < 0) { // portaal met pilasters en hoofdgestel (Commons 54373997)
        k.mat('schrijnwerk').slab(lancet(xm, 0, 2.4, 2.9, { f: 0.5 }), -0.6, -0.59, C.door, { sides: false });
        k.mat('natuursteen');
        for (const s of [-1, 1]) k.block(xm + s * 1.75 - 0.25, 0, 0, xm + s * 1.75 + 0.25, 4.6, 0.35, C.stoneDark);
        k.block(xm - 2.3, 4.6, 0, xm + 2.3, 5.2, 0.45, C.stoneDark);
        k.mat('baksteen').arch(xm, 2.9, 2.6, 1.2, 0.3, 0, 0.1, C.brickDark);
      }
    });
    // zijmuren van de kruisarm: volle hoogte (achter de zijbeuk onzichtbaar), venster boven het lessenaarsdak
    const vInner = nv < 0 ? K.vN : K.vS;
    for (const [uS, nu] of [[K.tr.u0, -1], [K.tr.u1, 1]]) {
      const vAisle = nv < 0 ? (nu < 0 ? K.vNa : K.choirAisle.vN) : (nu < 0 ? K.vSa : K.choirAisle.vS);
      segFace([uS, vInner], [uS, vE], [nu, 0], (xa, xb, X) => {
        brickWall(xa, xb, -1, K.eave, [], { thick: 0.8 });
        // ronde 4: grote blinde spitsboog i.p.v. venster (Commons 40923190, oostwand zuidarm)
        const xm = (X([uS, vInner]) + X([uS, vAisle])) / 2, bw = Math.min(3.8, Math.abs(X([uS, vInner]) - X([uS, vAisle])) - 1.2);
        k.mat('baksteen').slab(lancet(xm, 15.5, bw, 20.6, { f: 0.72 }), -0.02, 0.0, C.brickDark, { sides: false });
        k.slab(lancet(xm, 15.5, bw + 0.5, 20.6, { f: (0.72 * bw + 0.25) / (bw + 0.5) }), 0.0, 0.15, C.brick, { holes: [lancet(xm, 15.5, bw, 20.6, { f: 0.72 })] });
        k.mat('natuursteen').ledge(xa, xb, K.eave - 0.35, steppedProfile([[0.15, 0.15], [0.3, 0.2]]), C.sill, { ends: false });
      });
    }
  }
  // ── koor: muren boven de koorzijbeuken, vijfzijdige sluiting ──
  const CA = K.choirAisle;
  for (const [vS, nv] of [[K.vN, -1], [K.vS, 1]]) {
    segFace([K.tr.u1, vS], [K.ua, vS], [0, nv], (xa, xb, X) => {
      const wins = [];
      for (let i = 0; i < 2; i++) for (const t of [0.3, 0.7]) wins.push({ x: X([K.choirBays[i] + (K.choirBays[i + 1] - K.choirBays[i]) * t, vS]), y0: 19.6, w: 2.1, ys: 23.2, f: 0.78 });
      brickWall(xa, xb, CA.top - 1.2, K.eave, wins, { thick: 0.8 });
      k.mat('natuursteen').ledge(xa, xb, K.eave - 0.35, steppedProfile([[0.15, 0.15], [0.3, 0.2]]), C.sill, { ends: false });
    });
  }
  const apseAng = [-90, -54, -18, 18, 54, 90].map((d) => (d * Math.PI) / 180);
  const apseP = (R) => apseAng.map((a) => [K.ua + R * Math.cos(a), K.vc + R * Math.sin(a)]);
  const AP = apseP(K.Ra);
  for (let i = 0; i < 5; i++) {
    const A = AP[i], B = AP[i + 1], m = [(A[0] + B[0]) / 2 - K.ua, (A[1] + B[1]) / 2 - K.vc], l = Math.hypot(m[0], m[1]);
    segFace(A, B, [m[0] / l, m[1] / l], (xa, xb) => {
      brickWall(xa - 0.12, xb + 0.12, CA.top - 1.2, K.eave, [{ x: (xa + xb) / 2, y0: 19.2, w: 1.35, ys: 23.0, f: 0.8 }], { thick: 0.8 }); // ronde 4: smal (Commons 40923190)
      k.mat('natuursteen').ledge(xa - 0.12, xb + 0.12, K.eave - 0.35, steppedProfile([[0.15, 0.15], [0.3, 0.2]]), C.sill, { ends: false });
    });
  }
  // ── koorzijbeuken en kooromgang (buitenmuur langs de footprint) ──
  const AMB = [[51.1, -12.6], [56.2, -9.7], [59.2, -4.3], [59.4, 1.8], [56.7, 7.1], [51.6, 10.5]];
  const outer = [[K.tr.u1, CA.vN], [51.1, CA.vN], ...AMB.slice(1, -1), [51.6, CA.vS], [K.tr.u1, CA.vS]];
  for (let i = 0; i < outer.length - 1; i++) {
    const A = outer[i], B = outer[i + 1], d = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(d[0], d[1]);
    let n = [d[1] / l, -d[0] / l];
    const mid = [(A[0] + B[0]) / 2 - K.ua, (A[1] + B[1]) / 2 - K.vc];
    if (n[0] * mid[0] + n[1] * mid[1] < 0) n = [-n[0], -n[1]];
    segFace(A, B, n, (xa, xb) => {
      const L = xb - xa, nw = L > 12 ? 2 : 1, wins = [];
      for (let j = 0; j < nw; j++) wins.push({ x: xa + (L * (j + 0.5)) / nw, y0: 3.0, w: Math.min(2.8, L * 0.42), ys: 8.6, f: 0.6 });
      brickWall(xa - 0.2, xb + 0.2, -1, CA.eave, wins);
      if (i > 0) buttress(xa, 8.5, 1.3, 1.0);
      k.mat('natuursteen').ledge(xa - 0.2, xb + 0.2, CA.eave - 0.3, steppedProfile([[0.12, 0.12], [0.25, 0.18]]), C.sill, { ends: false });
    });
  }
  // lessenaarsdaken: koorzijbeuken recht, omgang in segmenten naar de sluitingsmuur
  leanTo(K.tr.u1, K.ua, CA.vN, CA.eave, K.vN, CA.top, { dormers: [36, 44] });
  leanTo(K.tr.u1, K.ua, CA.vS, CA.eave, K.vS, CA.top, { dormers: [36, 44] });
  {
    k.mat('dak');
    const inner = AP, out = [[K.ua, CA.vN - 0.35], [51.1, CA.vN - 0.35], ...AMB.slice(1, -1).map(([u, v]) => { const d = [u - K.ua, v - K.vc], l = Math.hypot(...d); return [u + d[0] / l * 0.35, v + d[1] / l * 0.35]; }), [51.6, CA.vS + 0.35], [K.ua, CA.vS + 0.35]];
    // waaier: buitenpunten naar de dichtstbijzijnde binnenhoeken (gesloten, driehoeken en vierhoeken)
    const ang = (p) => Math.atan2(p[1] - K.vc, p[0] - K.ua);
    const pts3 = (p, y) => [p[0], y, p[1]];
    const ring = [...out.map((p) => ({ p, a: ang(p), o: true })), ...inner.map((p) => ({ p, a: ang(p), o: false }))].sort((a, b) => a.a - b.a);
    let lastO = out[0], lastI = inner[0];
    for (const e of ring.slice(1)) {
      if (e.o) { if (e.p !== lastO) { quad([pts3(lastO, CA.eave - 0.15), pts3(e.p, CA.eave - 0.15), pts3(lastI, CA.top)], C.slate, [(lastO[0] + e.p[0]) / 2 - K.ua, 1.2, (lastO[1] + e.p[1]) / 2 - K.vc]); lastO = e.p; } }
      else if (e.p !== lastI) { quad([pts3(lastO, CA.eave - 0.15), pts3(e.p, CA.top), pts3(lastI, CA.top)], C.slate, [(lastI[0] + e.p[0]) / 2 - K.ua, 1.2, (lastI[1] + e.p[1]) / 2 - K.vc]); lastI = e.p; }
    }
    for (const a of [-50, 0, 50]) { const t = (a * Math.PI) / 180, R = 9.0; dormer(K.ua + R * Math.cos(t), (CA.eave + CA.top) / 2 - 0.4, K.vc + R * Math.sin(t), Math.cos(t), Math.sin(t), 0.9); }
  }

  // ── daken: schip + koor (nok 35), kruisbeuk met schilden, koorsluiting ──
  k.mat('dak');
  const o = 0.4, vL = K.vN - o, vR = K.vS + o, eY = K.eave - 0.25;
  // schip/koor langskap van de toren tot het begin van de koorsluiting; nok op v = vc
  for (const [vEdge, nv] of [[vL, -1], [vR, 1]]) quad([[K.u0, eY, vEdge], [K.ua, eY, vEdge], [K.ua, K.ridge, K.vc], [K.u0, K.ridge, K.vc]], C.slate, [0, 1, nv]);
  // westgevel van het schip boven de toren-aansluiting (driehoek tegen de toren, deels zichtbaar boven de omloop niet)
  k.block(K.u0, K.ridge - 0.1, K.vc - 0.15, K.ua, K.ridge + 0.12, K.vc + 0.15, C.lead);
  // koorsluiting: kegelvormig schild in 5 vlakken naar (ua, ridge, vc)
  const APr = apseP(K.Ra + o);
  for (let i = 0; i < 5; i++) { const A = APr[i], B = APr[i + 1]; quad([[A[0], eY, A[1]], [B[0], eY, B[1]], [K.ua, K.ridge, K.vc]], C.slate, [(A[0] + B[0]) / 2 - K.ua, 1, (A[1] + B[1]) / 2 - K.vc]); }
  // kruisbeuk: nok langs v op u = midden, schilden naar de koppen
  {
    const um = (K.tr.u0 + K.tr.u1) / 2, half = (K.tr.u1 - K.tr.u0) / 2 + o, run = K.ridge - eY; // zelfde helling als het schip (~55°)
    const slope = (K.vS + o - K.vc) / run; // horizontaal per m hoogte
    const hipN = K.tr.vN - o, hipS = K.tr.vS + o, rN = hipN + half, rS = hipS - half;
    void slope;
    quad([[um - half, eY, hipN], [um - half, eY, hipS], [um, K.ridge, rS], [um, K.ridge, rN]], C.slate, [-1, 1, 0]);
    quad([[um + half, eY, hipN], [um + half, eY, hipS], [um, K.ridge, rS], [um, K.ridge, rN]], C.slate, [1, 1, 0]);
    quad([[um - half, eY, hipN], [um + half, eY, hipN], [um, K.ridge, rN]], C.slate, [0, 1, -1]);
    quad([[um - half, eY, hipS], [um + half, eY, hipS], [um, K.ridge, rS]], C.slate, [0, 1, 1]);
    k.block(um - 0.15, K.ridge - 0.1, rN, um + 0.15, K.ridge + 0.12, rS, C.lead);
    // dakruiter op de viering (Commons 54374000: klein spits torentje met kruis)
    k.mat('dak');
    prism(8, 0.55, K.ridge - 0.4, K.ridge + 1.4, C.lead, { cx: um, cz: K.vc });
    spire(um, K.ridge + 1.4, K.vc, 0.7, 2.6, C.lead, { n: 8, phase: 0 });
    k.mat('ijzer').rod([um, K.ridge + 3.9, K.vc], [um, K.ridge + 5.0, K.vc], 0.04, C.iron, { n: 4 });
    k.rod([um, K.ridge + 4.6, K.vc - 0.35], [um, K.ridge + 4.6, K.vc + 0.35], 0.03, C.iron, { n: 4 });
    for (const [v, nv] of [[K.tr.vN + 3, -1], [K.tr.vS - 3, 1]]) dormer(um, 29.0, v - nv * 0.0, 0, nv, 0.9);
    for (const nu of [-1, 1]) for (const v of [-13, -6, 4, 10]) dormer(um + nu * (half - 1.6), eY + 1.6, v, nu, 0, 1.1); // dakkapellen op de schilden van de kruisbeuk
  }
  // dakkapellen op schip en koor (twee rijen, Commons 26729045 en 54373998)
  for (const nv of [-1, 1]) {
    const vEdge = nv < 0 ? K.vN : K.vS, at = (t) => [vEdge + (K.vc - vEdge) * t, eY + (K.ridge - eY) * t];
    for (const u of [7.0, 10.8, 14.6, 18.4, 34.2, 38.0, 41.8, 45.4]) { const [v, y] = at(0.22); dormer(u, y - 0.25, v, 0, nv, 1.2); } // ronde 2: meer en grotere kapellen
    for (const u of [9.0, 16.5, 36.0, 43.5]) { const [v, y] = at(0.58); dormer(u, y - 0.25, v, 0, nv, 1.0); }
  }
  {
    const t = 0.3, R = K.Ra + o - (K.Ra + o) * t * 0.95;
    for (const d of [-72, -36, 0, 36, 72]) { const a = (d * Math.PI) / 180; dormer(K.ua + R * Math.cos(a), eY + (K.ridge - eY) * t - 0.25, K.vc + R * Math.sin(a), Math.cos(a), Math.sin(a), 0.9); }
  }
  // koorsluiting: vaantje op het schild (Commons 54373999)
  k.mat('ijzer').rod([K.ua, K.ridge, K.vc], [K.ua, K.ridge + 2.4, K.vc], 0.05, C.iron, { n: 4 });
  k.rod([K.ua - 0.4, K.ridge + 1.7, K.vc], [K.ua + 0.4, K.ridge + 1.7, K.vc], 0.03, C.iron, { n: 4 });

  // ── aanbouwen: noord (sacristie/consistorie), zuid (kosterij) en een lage strook langs het zuidkoor ──
  const annex = (u0, u1, v0, v1, e, t, { hip = true, wins = [] } = {}) => {
    const sides = [[[u0, v0], [u1, v0], [0, -1]], [[u1, v0], [u1, v1], [1, 0]], [[u1, v1], [u0, v1], [0, 1]], [[u0, v1], [u0, v0], [-1, 0]]];
    for (const [A, B, n] of sides) segFace(A, B, n, (xa, xb) => {
      k.mat('baksteen').slab(rect(xa, -1, xb, e), -0.6, 0, C.brickWarm);
      if (wins.includes(`${n}`)) for (const x of [xa + (xb - xa) * 0.3, xa + (xb - xa) * 0.7]) { k.mat('ijzer').block(x - 0.55, 1.4, 0.0, x + 0.55, 3.6, 0.03, C.glass); k.mat('schrijnwerk').block(x - 0.65, 1.3, -0.02, x + 0.65, 3.7, 0.01, C.paint); }
    });
    k.mat('dak');
    if (!hip) { k.block(u0 - 0.15, e, v0 - 0.15, u1 + 0.15, e + 0.25, v1 + 0.15, C.lead); return; }
    const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, du = (u1 - u0) / 2, dv = (v1 - v0) / 2, r = Math.min(du, dv), ov = 0.25;
    const along = du >= dv; // nok langs de lange zijde
    const t0 = along ? [um - (du - r), t, vm] : [um, t, vm - (dv - r)], t1 = along ? [um + (du - r), t, vm] : [um, t, vm + (dv - r)];
    const c = [[u0 - ov, e, v0 - ov], [u1 + ov, e, v0 - ov], [u1 + ov, e, v1 + ov], [u0 - ov, e, v1 + ov]];
    if (along) {
      quad([c[0], c[1], t1, t0], C.slate, [0, 1, -1]); quad([c[2], c[3], t0, t1], C.slate, [0, 1, 1]);
      quad([c[1], c[2], t1], C.slate, [1, 1, 0]); quad([c[3], c[0], t0], C.slate, [-1, 1, 0]);
    } else {
      quad([c[1], c[2], t1, t0], C.slate, [1, 1, 0]); quad([c[3], c[0], t0, t1], C.slate, [-1, 1, 0]);
      quad([c[0], c[1], t0], C.slate, [0, 1, -1]); quad([c[2], c[3], t1], C.slate, [0, 1, 1]);
    }
  };
  annex(31.9, 40.6, -18.4, CA.vN, 5.6, 8.4, { wins: ['0,-1', '1,0'] }); // DSM 5–7 m
  annex(K.tr.u1, 45.5, CA.vS, 15.0, 5.8, 0, { hip: false, wins: ['0,1'] }); // DSM ~6 m
  annex(31.3, 37.5, 15.0, 18.5, 7.2, 10.4, { wins: ['0,1'] }); // DSM 10–11 m
});

const res = save('aakerk', k, [{ knoop: 'aakerk', bag: AAKERK_ID, gevel }], { bag: [AAKERK_ID], bron: 'docs/panden/aakerk.md', append: true });
console.log(`planframe: oorsprong ${ORIGIN}, U=${U.map((a) => a.toFixed(4))}; anker ${gevel.anker}, richting ${gevel.richting}°, breedte ${gevel.breedte}`);
void res;
