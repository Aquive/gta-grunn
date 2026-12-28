// Hulpjes voor de Hoogkerk-bakscripts (hk-kerk-2): boogramen met omlijsting en één doorlopend schilddak.
import { WALL } from './huisKit.mjs';
import { bagPand } from './pandData.mjs';

/** Gatcontour van een raam/deur: rechthoek of met boogtop (rise > 0). */
export function gat(k, cx, y0, y1, w, rise = 0) {
  if (rise <= 0) return [[cx - w / 2, y0], [cx + w / 2, y0], [cx + w / 2, y1], [cx - w / 2, y1]];
  return [[cx - w / 2, y0], [cx + w / 2, y0], ...k.roundTop(cx, y1 - rise, w, { rise, n: 6 }).reverse()];
}

/**
 * Raam of deur in een gat van de muurplaat (het gat zelf = gat(...)): omlijsting (ring, 3 cm over de gatrand, geen coplanair vlak),
 * glas of deurblad en roeden. o = { rim (breedte omlijsting), sill, ring, glass, bar, cols, rows, deur }.
 */
export function boogRaam(k, cx, y0, y1, w, rise, o = {}) {
  const { rim = 0.12, ring = 'e9e4d6', glass = '1d2a2c', bar = '2b3a35', cols = 2, rows = 3, deur = false } = o;
  const wi = w - 2 * rim, ri = rise > 0 ? Math.max(0.1, rise * (wi / w)) : 0, yb = deur ? y0 : y0 + rim, yt = y1 - rim;
  const outer = gat(k, cx, y0 - (deur ? 0 : 0.03), y1 + 0.03, w + 0.06, rise > 0 ? rise + 0.03 : 0), inner = gat(k, cx, yb, yt, wi, ri);
  k.mat('pleister').slab(outer, WALL - 0.03, WALL + 0.03, ring, { holes: [inner] });
  if (deur) { k.mat('schrijnwerk').slab(inner, WALL - 0.12, WALL - 0.1, glass, { sides: false }); }
  else {
    k.mat('glas').slab(inner, WALL - 0.12, WALL - 0.1, glass, { sides: false });
    k.mat('schrijnwerk');
    const top = yt - ri;
    if (cols > 1) for (let i = 1; i < cols; i++) { const x = cx - wi / 2 + (wi * i) / cols; k.block(x - 0.02, yb, WALL - 0.09, x + 0.02, yt - Math.min(ri * 0.3, 0.1), WALL - 0.03, bar); }
    for (let j = 1; j < rows; j++) { const y = yb + ((top - yb) * j) / rows; k.block(cx - wi / 2, y - 0.02, WALL - 0.09, cx + wi / 2, y + 0.02, WALL - 0.03, bar); }
    if (o.sill !== false) { k.mat('natuursteen'); k.block(cx - w / 2 - 0.08, y0 - 0.06, WALL - 0.02, cx + w / 2 + 0.08, y0 + 0.02, WALL + 0.09, o.dorpel ?? '8f8a80'); }
  }
}

/**
 * Eén schilddak over een hele footprint, in het assenstelsel van knoop `g` (x langs de gevel, z naar buiten): rand `uit` m
 * uitgebouwd, nok op halve diepte, elke dakrand loopt naar het dichtstbijzijnde nokeinde. `pts` = BAG-id + indices of wereldpunten.
 */
export function schilddak(k, g, bag, volgorde, y0, y1, col, uit = 0.35) {
  const fp = bag ? bagPand(bag).footprint : null;
  const loc = (p) => [(p[0] - g.anker[0]) * g.rechts[0] + (p[1] - g.anker[1]) * g.rechts[1], (p[0] - g.anker[0]) * g.normaal[0] + (p[1] - g.anker[1]) * g.normaal[1]];
  let P = volgorde.map((i) => loc(fp ? fp[i] : i));
  let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }
  if (s > 0) P = P.reverse(); // omloopzin: voorrand van links naar rechts, dan naar achteren (normaal omhoog/naar buiten)
  const n = P.length;
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
  const E = P.map((p, i) => { const n1 = nrm(P[(i + n - 1) % n], p), n2 = nrm(p, P[(i + 1) % n]), f = uit / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * f, p[1] + (n1[1] + n2[1]) * f]; });
  const xs = E.map((e) => e[0]), zs = E.map((e) => e[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), zc = (Math.min(...zs) + Math.max(...zs)) / 2, D = Math.max(...zs) - Math.min(...zs);
  const xm = (x0 + x1) / 2, h = Math.max(0, (x1 - x0 - D) / 2);
  const pts = [...E.map((e) => [e[0], y0, e[1]]), [xm - h, y1, zc], [xm + h, y1, zc]], R1 = n, R2 = n + 1;
  const faces = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ra = E[i][0] < xm ? R1 : R2, rb = E[j][0] < xm ? R1 : R2;
    if (ra === rb) faces.push([ra, j, i]); else faces.push([rb, j, i], [ra, rb, i]);
  }
  k.mat('dak').add(pts, faces, col);
}

/**
 * Schilddak als eigen knoop (naam) in het assenstelsel van gevel `g`, zo breed als het dak (de gevelbreedte-controle van
 * tests/panden.test.js staat geen geometrie ver buiten de knoop toe). Geeft het gevelobject voor `delen` terug (anker op het dakmidden).
 */
export function dakKnoop(k, naam, g, bag, volgorde, y0, y1, col, uit = 0.35) {
  const fp = bag ? bagPand(bag).footprint : null;
  const xs = volgorde.map((i) => { const p = fp ? fp[i] : i; return (p[0] - g.anker[0]) * g.rechts[0] + (p[1] - g.anker[1]) * g.rechts[1]; });
  const x0 = Math.min(...xs) - uit - 0.1, x1 = Math.max(...xs) + uit + 0.1, xm = (x0 + x1) / 2;
  const gd = { ...g, anker: [g.anker[0] + g.rechts[0] * xm, g.anker[1] + g.rechts[1] * xm], breedte: x1 - x0 };
  k.node(naam);
  schilddak(k, gd, bag, volgorde, y0, y1, col, uit);
  return gd;
}
