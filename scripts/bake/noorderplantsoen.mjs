// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Noorderplantsoen: het Paviljoen (Kiosk, 1930) aan de vijver en de Muziekkoepel (1905). Bakken:
// node scripts/bake/noorderplantsoen.mjs → public/models/noorderplantsoen.glb + placements.json.
// Bronnen, gezien/geschat en spawn-URL's: docs/panden/noorderplantsoen.md.
// Beide knopen bouwen we in plattegrond-coördinaten: de footprint (BAG resp. OSM) wordt omgerekend naar het
// modelstelsel van de plaatsing (x = rechts, z = naar buiten, y omhoog), zodat het model exact op de footprint staat.
import fs from 'node:fs';
import path from 'node:path';
import { ShapeUtils, Vector2 } from 'three';
import { createKit } from './kit.mjs';
import { loadBakeFont } from './ttf.mjs';
import { gevel, bagPand, save } from './pandData.mjs';
import { edgePlacement, normalFromBearing } from '../../src/lib/panden.js';

const k = createKit();
const archivo = await loadBakeFont('archivo');

/** Wereld [x, z] → model [x, z] voor plaatsing pl ({ anker, richting }). */
const toLocal = (pl) => {
  const [nx, nz] = normalFromBearing(pl.richting), rx = nz, rz = -nx;
  return ([x, z]) => { const dx = x - pl.anker[0], dz = z - pl.anker[1]; return [dx * rx + dz * rz, dx * nx + dz * nz]; };
};
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const ccw = (r) => (area(r) < 0 ? [...r].reverse() : r); // in (x, z) met z naar de kijker: positief = met de klok mee van boven
const dedupe = (r) => r.filter((p, i) => { const q = r[(i + 1) % r.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05; });

/** Plaat over een (concave) plattegrond `ring` [[x, z]] van y0 tot y1, met zijkanten. */
function prism(ring, y0, y1, colour, { sides = true, bottom = true } = {}) {
  const tris = ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), []);
  const top = ring.map(([x, z]) => [x, y1, z]), bot = ring.map(([x, z]) => [x, y0, z]);
  // driehoekswinding zo kiezen dat de normaal omhoog wijst (add rekent de normaal uit de winding)
  const up = (t) => { const [a, b, c] = t.map((i) => ring[i]); return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0; };
  k.add(top, tris.map((t) => (up(t) ? t : [t[0], t[2], t[1]])), colour);
  if (bottom) k.add(bot, tris.map((t) => (up(t) ? [t[0], t[2], t[1]] : t)), colour);
  if (sides) for (let i = 0; i < ring.length; i++) wallQuad(ring[i], ring[(i + 1) % ring.length], y0, y1, colour, ring);
}

/** Buitennormaal van zijde a→b van `ring`. */
function outward(a, b, ring) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  let nx = dz / L, nz = -dx / L;
  const m = [(a[0] + b[0]) / 2 + nx * 0.05, (a[1] + b[1]) / 2 + nz * 0.05];
  if (inside(m, ring)) { nx = -nx; nz = -nz; }
  return [nx, nz, L];
}
function inside([x, z], r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}
function wallQuad(a, b, y0, y1, colour, ring) {
  const [nx, nz] = outward(a, b, ring);
  // volgorde zo dat de normaal (uit de winding) naar buiten wijst
  const pts = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
  const ex = b[0] - a[0], ez = b[1] - a[1]; // Newell-normaal van deze winding = (−ez, 0, ex)
  const flip = -ez * nx + ex * nz < 0;
  k.add(pts, [flip ? [3, 2, 1, 0] : [0, 1, 2, 3]], colour);
}
/** Ring naar buiten verschuiven over d (hoekpunt-miter, begrensd). */
function offset(ring, d) {
  return ring.map((p, i) => {
    const a = ring[(i - 1 + ring.length) % ring.length], b = ring[(i + 1) % ring.length];
    const [n1x, n1z] = outward(a, p, ring), [n2x, n2z] = outward(p, b, ring);
    let mx = n1x + n2x, mz = n1z + n2z; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const s = Math.min(2.5, 1 / Math.max(0.4, mx * n1x + mz * n1z));
    return [p[0] + mx * d * s, p[1] + mz * d * s];
  });
}
/** Teken fn in het stelsel van zijde a→b: lokale x langs de zijde (midden = 0), z naar buiten. */
function onEdge(a, b, ring, fn) {
  const [nx, nz, L] = outward(a, b, ring);
  k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(nx, nz) }, () => fn(L));
}

// ───────────────────────── Paviljoen Noorderplantsoen (BAG 0014100010959647, 1930) ─────────────────────────
// Siebe Jan Bouma (gemeentearchitect), Amsterdamse School met De Stijl-invloed. Ronde glazen theeschenkerij met plat,
// ver overstekend dak en een witte, getrapte torenmassa met schoorsteen aan de achterkant (zuid).
// Foto: Commons "Paviljoen Noorderplantsoen bij avond.jpg" (Hardscarf, CC BY-SA 4.0), van het noorden/noordoosten.
// Gezien: rondlopende glaswand in roomwitte kozijnen, dikke witte dakrand die ver overstekt, witte getrapte toren met
// schoorsteen, groene lichtreclame op de toren. Geschat: alle maten behalve de footprint (BAG) en de goothoogte
// (BAG 3,4 m), torenhoogte (6,6/7,6 m), plinthoogte, vakbreedte (~1,25 m), tekst van de lichtreclame.
const PAV = '0014100010959647';
const gPav = gevel(PAV, [-727.4, -579], [-722.9, -578.4]); // achtergevel van de toren (zuid)
{
  k.node('plantsoen-paviljoen');
  const L = toLocal(gPav);
  const fp = ccw(dedupe(bagPand(PAV).footprint.map(L)));
  // torenmassa = de rechthoek aan de zuidkant (BAG-hoeken -728.4,-571.4 / -727.4,-579 / -722.9,-578.4 / -723.2,-575.9)
  const T = [[-728.4, -571.4], [-727.4, -579], [-722.9, -578.4], [-723.4, -571.0]].map(L);
  const inTower = (p) => inside(p, offset(T, 0.15));
  const C = { white: 'f1eee6', cream: 'e9e2cc', frame: 'ece6d4', plinth: 'cfc9bb', roofTop: '6d6b67', glass: '3a4a52', green: '39d96a', chimney: 'b9b3a6' };
  const PL = 0.45, GL = 2.78, EAVE = 3.0, ROOF = 3.43;
  // vloer/plint over de hele footprint
  k.mat('natuursteen'); prism(fp, -0.3, PL, C.plinth, { bottom: false });
  // wanden: glas rondom, wit gestuct langs de toren
  for (let i = 0; i < fp.length; i++) {
    const a = fp[i], b = fp[(i + 1) % fp.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (inTower(m)) { k.mat('natuursteen'); wallQuad(a, b, PL, EAVE, C.white, fp); continue; }
    onEdge(a, b, fp, (len) => {
      const n = Math.max(1, Math.round(len / 1.25)), w = len / n;
      for (let j = 0; j < n; j++) k.pane(-len / 2 + (j + 0.5) * w, PL, GL, w, { cols: 1, rows: 1, transom: 2.15, top: { cols: 2, rows: 1 }, colour: C.frame, frame: 0.07, depth: 0.08, z: -0.08, glass: C.glass });
      k.mat('schrijnwerk').block(-len / 2, GL, -0.12, len / 2, EAVE, -0.02, C.cream); // latei boven het glas
    });
  }
  // plat dak met dikke witte rand, 0,9 m overstek rondom (niet over de toren)
  const roof = offset(fp, 0.7);
  k.mat('natuursteen'); prism(roof, 3.13, ROOF, C.white); // dunne, ronde dakrand (foto)
  prism(offset(fp, 0.05), EAVE, 3.13, C.cream, { sides: false });
  k.mat('dak'); prism(offset(fp, 0.75), ROOF, ROOF + 0.03, C.roofTop, { sides: false, bottom: false });
  // toren: getrapt, wit, met schoorsteen
  const Tc = ccw(T);
  k.mat('natuursteen');
  // drie treden (foto: brede onderste massa, smallere middelste, hoog smal blok bovenop)
  prism(Tc, EAVE, 4.7, C.white, { bottom: false });
  const cx = Tc.reduce((s, p) => s + p[0], 0) / 4, cz = Tc.reduce((s, p) => s + p[1], 0) / 4;
  const shrink = (r, f, g, dz = 0) => r.map(([x, z]) => [cx + (x - cx) * f, cz + (z - cz) * g + dz]);
  prism(shrink(Tc, 0.8, 0.62, -0.6), 4.7, 6.0, C.white, { bottom: false });
  prism(shrink(Tc, 0.36, 0.26, -0.9), 6.0, 8.0, C.white, { bottom: false });
  prism(shrink(Tc, 0.42, 0.31, -0.9), 8.0, 8.12, C.cream, { bottom: false });
  // horizontale band (De Stijl-lijst) rond de toren
  k.mat('schrijnwerk'); prism(offset(Tc, 0.06), 4.62, 4.74, C.cream, { bottom: true });
  // smalle ramen in de toren (oost en west)
  for (let i = 0; i < 4; i++) {
    const a = Tc[i], b = Tc[(i + 1) % 4], [nx, nz, len] = outward(a, b, Tc);
    if (len > 6) onEdge(a, b, Tc, () => { for (const x of [-2.2, -0.9, 0.4]) k.pane(x, 3.6, 4.4, 0.6, { cols: 1, rows: 2, colour: C.frame, frame: 0.05, depth: 0.06, z: -0.04, glass: C.glass }); });
    void nx; void nz;
  }
  // groene lichtreclame op de noordkant van de toren, boven het ronde dak
  {
    const rond = toLocal(gPav)([-727, -565]); // midden van het ronde deel (noord)
    let best = null;
    for (let i = 0; i < 4; i++) { const a = Tc[i], b = Tc[(i + 1) % 4], d = Math.hypot((a[0] + b[0]) / 2 - rond[0], (a[1] + b[1]) / 2 - rond[1]); if (!best || d < best.d) best = { a, b, d }; }
    onEdge(best.a, best.b, Tc, (len) => {
      // groene lichtbak met witte letters op het dak, net vóór de toren (foto: schrijfletter-logo)
      k.mat('neon').block(-1.0, ROOF + 0.75, 0.25, 1.0, ROOF + 1.3, 0.4, C.green);
      k.sign('Paviljoen', 0, ROOF + 0.9, 0.4, { font: archivo, size: 0.3, depth: 0.02, colour: 'f4fff4', width: 1.6 });
      k.mat('ijzer').rod([-0.6, ROOF, 0.32], [-0.6, ROOF + 0.75, 0.32], 0.03, '3a3a3a').rod([0.6, ROOF, 0.32], [0.6, ROOF + 0.75, 0.32], 0.03, '3a3a3a');
    });
  }
}

// ───────────────────────── Muziekkoepel (OSM way 507666910, 1905, rijksmonument 486816) ─────────────────────────
// Ontwerp gemeentearchitect J.A. Mulock Houwer, Jugendstil. Open vierkant paviljoen op een verhoogde voet; vier
// roomgele hoekpijlers, wit hekwerk, plat dak met overstek en latten (pergola-rand), groenblauw plafond; voet omringd
// door een heg. Foto: Commons "Groningen - Noorderplantsoen - muziekkoepel.jpg" (Hardscarf, CC BY-SA 4.0).
// Gezien: vier pijlers, wit hek, plat dak met lattenrand, groenblauw plafond, heg rond de voet.
// Geschat: hoogte voet (1,1 m), pijlerhoogte (3,0 m), daklijst, trap (aan de open oostkant), alle maten behalve de
// plattegrond (OSM, building=roof).
const KOEPEL_FP = [[-718.8, -654.7], [-714, -652.1], [-714.5, -651.2], [-714.5, -650.3], [-714.9, -649], [-715.5, -648.1], [-716.3, -647.3], [-717.1, -646.6], [-717.4, -645.9], [-722.3, -648.5]];
const plKoepel = edgePlacement([-718.8, -654.7], [-722.3, -648.5], KOEPEL_FP);
const gKoepel = { anker: plKoepel.anker, richting: plKoepel.richting, breedte: plKoepel.breedte };
let koepelBotsing;
{
  k.node('plantsoen-muziekkoepel');
  const L = toLocal(gKoepel);
  const fp = ccw(KOEPEL_FP.map(L));
  koepelBotsing = offset(fp, 0.9).map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
  const C = { base: 'efebe2', post: 'e8d79a', rail: 'f4f2ec', roof: 'eadb9f', ceiling: '4e9e96', hedge: '3c6a2e', floor: '9b8f7c', step: 'c9c3b6' };
  const BASE = 1.1, TOP = 4.1;
  k.mat('natuursteen'); prism(fp, -0.4, BASE, C.base);
  k.mat('schrijnwerk'); prism(offset(fp, 0.04), BASE - 0.02, BASE + 0.04, C.floor, { sides: true, bottom: false });
  // vierkant = de vier rechte hoeken van de OSM-vorm (west, noord, zuid, oost-zuid)
  const sq = [fp[0], fp[1], fp[8], fp[9]];
  const inset = (p, d) => { const c = sq.reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4], [0, 0]); const v = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...v); return [p[0] - (v[0] / l) * d, p[1] - (v[1] / l) * d]; };
  const posts = sq.map((p) => inset(p, 0.45));
  k.mat('natuursteen');
  for (const [x, z] of posts) {
    k.block(x - 0.19, BASE, z - 0.19, x + 0.19, TOP - 0.35, z + 0.19, C.post);
    k.block(x - 0.25, BASE, z - 0.25, x + 0.25, BASE + 0.3, z + 0.25, C.post); // voet
    k.block(x - 0.27, TOP - 0.55, z - 0.27, x + 0.27, TOP - 0.35, z + 0.27, C.post); // kapiteel
    k.block(x - 0.12, TOP - 1.2, z - 0.24, x + 0.12, TOP - 0.55, z + 0.24, C.post); // Jugendstil-console
    k.block(x - 0.24, TOP - 1.2, z - 0.12, x + 0.24, TOP - 0.55, z + 0.12, C.post);
  }
  // hekwerk tussen de pijlers (niet aan de oostkant: daar de trap)
  k.mat('schrijnwerk');
  const rail = (a, b) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 0.16);
    k.rod([a[0], BASE + 0.95, a[1]], [b[0], BASE + 0.95, b[1]], 0.045, C.rail, { n: 6 });
    k.rod([a[0], BASE + 0.12, a[1]], [b[0], BASE + 0.12, b[1]], 0.03, C.rail, { n: 5 });
    for (let i = 1; i < n; i++) { const t = i / n; k.rod([a[0] + (b[0] - a[0]) * t, BASE + 0.12, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, BASE + 0.93, a[1] + (b[1] - a[1]) * t], 0.018, C.rail, { n: 4, caps: false }); }
  };
  const east = KOEPEL_FP.map(L)[2]; // ronde kant
  for (let i = 0; i < 4; i++) {
    const a = posts[i], b = posts[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const facesEast = Math.hypot(m[0] - east[0], m[1] - east[1]) < Math.hypot(posts[0][0] - east[0], posts[0][1] - east[1]) - 1 && i === 1;
    if (!facesEast) rail(a, b);
  }
  // dak: plat, 0,5 m overstek, dikke lijst met latten, groenblauw plafond
  const roofRing = offset(ccw(sq), 0.5);
  k.mat('natuursteen'); prism(roofRing, TOP - 0.35, TOP, C.roof);
  k.mat('schrijnwerk'); prism(offset(ccw(sq), 0.2), TOP - 0.37, TOP - 0.35, C.ceiling, { sides: false });
  // pergola-latten bovenop de lijst
  for (let i = 0; i < 4; i++) {
    const a = roofRing[i], b = roofRing[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 0.45);
    void n; void len; void a; void b;
  }
  // pergola: latten in één richting die aan twee kanten 0,45 m uitsteken (foto: getande dakrand)
  {
    const [p0, p1, , p3] = ccw(sq), ux = p1[0] - p0[0], uz = p1[1] - p0[1], vx = p3[0] - p0[0], vz = p3[1] - p0[1];
    const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz), n = Math.round((lv + 1) / 0.42);
    for (let j = 0; j <= n; j++) {
      const t = -0.5 / lv + ((1 + 1 / lv) * j) / n, ox = p0[0] + vx * t, oz = p0[1] + vz * t;
      const e = 0.95 / lu, a = [ox - ux * e, oz - uz * e], b = [ox + ux * (1 + e), oz + uz * (1 + e)];
      onEdge(a, b, [[a[0] - vx, a[1] - vz], [b[0] - vx, b[1] - vz], b, a], (len) => k.block(-len / 2, TOP, -0.05, len / 2, TOP + 0.22, 0.05, C.roof));
    }
  }
  k.mat('dak'); prism(offset(ccw(sq), 0.35), TOP, TOP + 0.04, '8b8f86', { sides: false, bottom: false });
  // trap aan de ronde (oost)kant, zes treden
  {
    const c = sq.reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4], [0, 0]);
    const dir = [east[0] - c[0], east[1] - c[1]], dl = Math.hypot(...dir), ux = dir[0] / dl, uz = dir[1] / dl;
    const edgeD = Math.max(...fp.map((p) => (p[0] - c[0]) * ux + (p[1] - c[1]) * uz));
    k.at({ x: c[0] + ux * edgeD, z: c[1] + uz * edgeD, yaw: Math.atan2(ux, uz) }, () => {
      k.mat('natuursteen');
      for (let s = 0; s < 6; s++) k.block(-0.9, -0.4, -0.1, 0.9, BASE - (s + 1) * (BASE / 6) + 0.001, 0.3 * (s + 1), C.step);
    });
  }
  // heg rond de voet (behalve bij de trap)
  k.mat('schrijnwerk');
  const hedge = offset(fp, 0.55);
  for (let i = 0; i < hedge.length; i++) {
    const a = hedge[i], b = hedge[(i + 1) % hedge.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (Math.hypot(m[0] - east[0], m[1] - east[1]) < 2.2) continue;
    onEdge(a, b, offset(fp, 0.25), (len) => k.block(-len / 2 - 0.25, -0.2, -0.35, len / 2 + 0.25, BASE + 0.15, 0.35, C.hedge));
  }
}

// vrijstaand: 'breedte' = volle breedte van het model (dakoverstek/heg incl.), niet die van één gevelzijde
const span = (ring, pl, extra) => { const L = toLocal(pl); return Math.round((2 * Math.max(...ring.map((p) => Math.abs(L(p)[0]))) + 2 * extra) * 100) / 100; };
gPav.breedte = span(bagPand(PAV).footprint, gPav, 0.8);
gKoepel.breedte = span(KOEPEL_FP, gKoepel, 1.0);
const delen = [
  { knoop: 'plantsoen-paviljoen', bag: PAV, gevel: gPav, schil: { hoogte: 0.02, helling: 0 } },
  { knoop: 'plantsoen-muziekkoepel', bag: null, gevel: gKoepel },
];
save('noorderplantsoen', k, delen, { bron: 'docs/panden/noorderplantsoen.md', dakKleur: '#6d6b67', append: true });
// Muziekkoepel heeft geen BAG-pand: eigen botsvlak (voet + heg) via placements (lib/panden.js botsingPolygons)
const file = path.resolve(import.meta.dirname, '../../public/models/placements.json');
const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
const p = doc.panden.find((q) => q.naam === 'noorderplantsoen');
p.bag = p.bag.filter(Boolean);
for (const d of p.delen) if (!d.bag) delete d.bag;
p.delen.find((d) => d.knoop === 'plantsoen-muziekkoepel').botsing = [koepelBotsing];
fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
