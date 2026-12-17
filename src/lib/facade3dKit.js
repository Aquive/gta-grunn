/**
 * 3D-gevelkit (puur, geen three): kleine bouwstenen voor echte gevelreliëfs, naar het voorbeeld van leuven.site
 * (github.com/bart6114/leuven.site, `cities/leuven/bake/*.py`: box/rod/pane/courses; MIT-licentie, Copyright (c) 2026
 * Living Boston contributors — opzet en maatvoering overgenomen en naar JS herschreven, zie README en credits.js).
 *
 * Alles in het lokale gevelvlak: x langs de gevel, y omhoog, z naar buiten (z = 0 = het muurvlak). Rechtshandig, dus
 * driehoeken tegen de klok in gezien van buiten. Uitvoer gaat naar een `Mesh3` (niet-geïndexeerde driehoeken):
 *   { p: number[] (xyz), n: number[] (normaal per vertex), c: number[] (0xRRGGBB per vertex), s: number[] (zaad per vertex) }
 * `facade3d.js` (three) zet dat via de straatgevel om naar wereldmeters en BufferGeometry met vertexkleur.
 *
 * Vlakken die tegen de muur liggen (achterkant) worden weggelaten; driehoeken worden automatisch omgedraaid naar de
 * gevraagde buitenrichting (`face`), dus de aanroeper hoeft niet op volgorde te letten.
 */

/** Lege uitvoer. `seed` = waarde die elke vertex in `s` krijgt (glas: raamzaad voor de nachtverlichting). */
export function createMesh3() { return { p: [], n: [], c: [], s: [], seed: 0 }; }

/** Aantal driehoeken in een Mesh3. */
export const triCount = (M) => M.p.length / 9;

/** '#rrggbb' of 0xRRGGBB → geheel getal. */
export function hexInt(c) { return typeof c === 'number' ? c : parseInt(String(c).slice(1, 7), 16); }

/** Kleur mengen/lichter/donkerder: t > 0 naar wit, t < 0 naar zwart. */
export function shade(c, t) {
  const v = hexInt(c), r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  const f = (x) => Math.round(t >= 0 ? x + (255 - x) * t : x * (1 + t));
  return (f(r) << 16) | (f(g) << 8) | f(b);
}

/** Lichtheid 0..1 (voor contrastkeuzes). */
export function lum(c) { const v = hexInt(c); return (0.3 * ((v >> 16) & 255) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; }

/**
 * Driehoek a, b, c ([x,y,z]) met kleur(en); `want` = gewenste buitenrichting [x,y,z] (optioneel): staat de normaal
 * andersom, dan wordt de driehoek omgedraaid. Ontaarde driehoeken vallen weg.
 */
export function tri(M, a, b, c, col, want = null) {
  let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  let vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz);
  if (l < 1e-9) return;
  nx /= l; ny /= l; nz /= l;
  const cols = Array.isArray(col) ? col.map(hexInt) : [hexInt(col), hexInt(col), hexInt(col)];
  if (want && nx * want[0] + ny * want[1] + nz * want[2] < 0) {
    [b, c] = [c, b]; [cols[1], cols[2]] = [cols[2], cols[1]]; nx = -nx; ny = -ny; nz = -nz;
  }
  M.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  M.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  M.c.push(cols[0], cols[1], cols[2]);
  M.s.push(M.seed, M.seed, M.seed);
}

/** Vierhoek a-b-c-d (rondom), kleur of 4 kleuren (per hoek). */
export function quad(M, a, b, c, d, col, want = null) {
  const k = Array.isArray(col) ? col : [col, col, col, col];
  tri(M, a, b, c, [k[0], k[1], k[2]], want);
  tri(M, a, c, d, [k[0], k[2], k[3]], want);
}

const FX = [0, 0, 1], BK = [0, 0, -1], LF = [-1, 0, 0], RT = [1, 0, 0], UP = [0, 1, 0], DN = [0, -1, 0];

/**
 * Rechthoekig blok x0..x1, y0..y1, z0..z1. `faces`: letters F(ront) L R T(op) B(ottom) K (achter); standaard alles
 * behalve de achterkant (die ligt tegen de muur).
 */
export function box(M, x0, x1, y0, y1, z0, z1, col, faces = 'FLRTB') {
  if (!(x1 > x0 && y1 > y0 && z1 > z0)) return;
  if (faces.includes('F')) quad(M, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, FX);
  if (faces.includes('K')) quad(M, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col, BK);
  if (faces.includes('L')) quad(M, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, LF);
  if (faces.includes('R')) quad(M, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], col, RT);
  if (faces.includes('T')) quad(M, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, UP);
  if (faces.includes('B')) quad(M, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, DN);
}

/**
 * Staaf (rod) in het gevelvlak van punt a naar b ([x, y]) met breedte w, uitstekend z0..z1: voorkant + twee lange
 * zijkanten (+ kopse kanten als `caps`). Voor bogen, krullen, festoenen en schuine lijsten.
 */
export function rod(M, ax, ay, bx, by, w, z0, z1, col, caps = false) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
  if (l < 1e-6) return;
  const px = (-dy / l) * (w / 2), py = (dx / l) * (w / 2);
  const A = [ax - px, ay - py], B = [bx - px, by - py], C = [bx + px, by + py], D = [ax + px, ay + py];
  quad(M, [...A, z1], [...B, z1], [...C, z1], [...D, z1], col, FX);
  quad(M, [...A, z0], [...B, z0], [...B, z1], [...A, z1], col, [-px, -py, 0]);
  quad(M, [...D, z0], [...C, z0], [...C, z1], [...D, z1], col, [px, py, 0]);
  if (caps) {
    quad(M, [...A, z0], [...D, z0], [...D, z1], [...A, z1], col, [-dx, -dy, 0]);
    quad(M, [...B, z0], [...C, z0], [...C, z1], [...B, z1], col, [dx, dy, 0]);
  }
}

/** Polylijn van staven (bogen, krullen), punten [[x, y], …]. */
export function rods(M, pts, w, z0, z1, col) {
  for (let i = 0; i + 1 < pts.length; i++) rod(M, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, z0, z1, col);
}

/** Vlakke veelhoek (convex of stervormig rond het zwaartepunt) evenwijdig aan de muur op hoogte z, als waaier. */
export function flatPoly(M, pts, z, col) {
  const n = pts.length;
  if (n < 3) return;
  let cx = 0, cy = 0;
  for (const [x, y] of pts) { cx += x; cy += y; }
  cx /= n; cy /= n;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    tri(M, [cx, cy, z], [a[0], a[1], z], [b[0], b[1], z], col, FX);
  }
}

/**
 * Lijst (gevelband, kroonlijst, dorpel) van x0 tot x1 met een dwarsprofiel `profile` = [[y, z], …] van onder (tegen de
 * muur, z = 0) naar buiten en weer terug naar boven (z = 0). Kopse kanten dicht als `ends`.
 */
export function ledge(M, x0, x1, profile, col, ends = true) {
  if (!(x1 > x0) || profile.length < 2) return;
  for (let i = 0; i + 1 < profile.length; i++) {
    const [ya, za] = profile[i], [yb, zb] = profile[i + 1];
    const want = [0, -(zb - za), yb - ya]; // buitenkant van het profiel
    quad(M, [x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], col, want);
  }
  if (!ends) return;
  let cy = 0, cz = 0;
  for (const [y, z] of profile) { cy += y; cz += z; }
  cy /= profile.length; cz /= profile.length;
  for (let i = 0; i + 1 < profile.length; i++) {
    const [ya, za] = profile[i], [yb, zb] = profile[i + 1];
    tri(M, [x0, cy, cz], [x0, ya, za], [x0, yb, zb], col, LF);
    tri(M, [x1, cy, cz], [x1, ya, za], [x1, yb, zb], col, RT);
  }
}

/**
 * Dwarsprofielen (y vanaf de onderkant, z naar buiten), geschaald met h (hoogte) en d (uitsteek).
 * band = rechte band; cordon = band met afgeschuinde bovenkant (waterlijst); kroon = kroonlijst (architraaf, fries,
 * hol, overstek, druiplijst); dorpel = schuin aflopende raamdorpel; console = consoleprofiel (smal, naar boven uit).
 */
export const PROFILE = {
  band: (h, d) => [[0, 0], [0, d], [h, d], [h, 0]],
  cordon: (h, d) => [[0, 0], [0, d * 0.7], [h * 0.35, d], [h * 0.75, d], [h, d * 0.4], [h, 0]],
  kroon: (h, d) => [[0, 0], [0, d * 0.18], [h * 0.12, d * 0.18], [h * 0.14, d * 0.12], [h * 0.45, d * 0.12],
    [h * 0.52, d * 0.3], [h * 0.68, d * 0.62], [h * 0.74, d], [h * 0.92, d], [h, d * 0.9], [h, 0]],
  dorpel: (h, d) => [[0, 0], [0, d * 0.85], [h * 0.6, d], [h, d * 0.25], [h, 0]],
  console: (h, d) => [[0, 0], [h * 0.2, d * 0.35], [h * 0.55, d * 0.5], [h * 0.8, d * 0.95], [h, d], [h, 0]],
};

/** Profiel `name` verschoven naar hoogte y. */
export function profileAt(name, y, h, d) { return PROFILE[name](h, d).map(([py, pz]) => [y + py, pz]); }

/**
 * Venster (naar leuven.site `pane`): kozijn (stijlen + dorpels), roedes, kalf + bovenlicht, optioneel boog (rise),
 * glas iets achter het kozijn in `G`. (cx, y0) = midden onder, w × h buitenmaat.
 * @param {object} o  frame (kleur), fw (kozijnbreedte), fd (uitsteek kozijn), cols, rows, bar (roede), transom
 *   (hoogte bovenlicht), tCols, rise (boog), glass ([onder, boven] kleur), pointed (spitsboog)
 */
export function pane(M, G, cx, y0, w, h, o = {}) {
  const { frame = '#ece8de', fw = 0.08, fd = 0.08, cols = 1, rows = 1, bar = 0.04, transom = 0, tCols = 0, rise = 0, pointed = false } = o;
  const glass = o.glass ?? ['#24303a', '#5d7385'];
  const x0 = cx - w / 2, x1 = cx + w / 2, y1 = y0 + h;
  const r = Math.min(rise, w / 2, h * 0.5), ys = y1 - r; // aanzet van de boog
  const arc = r > 0.02 ? archPoints(cx, ys, w / 2, r, pointed, 8) : null; // van rechts naar links
  // glas: rechthoek (+ boog) net voor de muur, onder donker, boven lucht
  const gz = 0.02, gl = (y) => mixHex(glass[0], glass[1], Math.min(1, Math.max(0, (y - y0) / Math.max(h, 0.1))));
  const gpts = [[x0 + fw * 0.5, y0 + fw * 0.5], [x1 - fw * 0.5, y0 + fw * 0.5], ...(arc ? arc.map(([x, y]) => [cx + (x - cx) * (1 - fw / w), y - fw * 0.3]) : [[x1 - fw * 0.5, y1 - fw * 0.5], [x0 + fw * 0.5, y1 - fw * 0.5]])];
  polyGrad(G, gpts, gz, gl);
  // kozijn
  box(M, x0, x0 + fw, y0, ys, 0, fd, frame, 'FLRT');
  box(M, x1 - fw, x1, y0, ys, 0, fd, frame, 'FLRT');
  box(M, x0 + fw, x1 - fw, y0, y0 + fw, 0, fd, frame, 'FT');
  if (arc) rods(M, arc, fw, 0, fd, frame);
  else box(M, x0, x1, y1 - fw, y1, 0, fd, frame, 'FLRB');
  // kalf + bovenlicht
  const gy0 = y0 + fw, gy1 = (arc ? ys : y1 - fw);
  let mainTop = gy1;
  if (transom > 0 && gy1 - transom > gy0 + 0.4) {
    mainTop = gy1 - transom;
    box(M, x0 + fw, x1 - fw, mainTop - fw * 0.4, mainTop + fw * 0.4, 0, fd * 0.85, frame, 'FTB');
    for (let k = 1; k < tCols; k++) { const x = x0 + fw + ((w - 2 * fw) * k) / tCols; box(M, x - bar / 2, x + bar / 2, mainTop + fw * 0.4, gy1, 0, fd * 0.6, frame, 'FLR'); }
  }
  for (let k = 1; k < cols; k++) { const x = x0 + fw + ((w - 2 * fw) * k) / cols; box(M, x - bar / 2, x + bar / 2, gy0, mainTop, 0, fd * (k === cols / 2 ? 0.8 : 0.6), frame, 'FLR'); }
  for (let k = 1; k < rows; k++) { const y = gy0 + ((mainTop - gy0) * k) / rows; box(M, x0 + fw, x1 - fw, y - bar / 2, y + bar / 2, 0, fd * 0.6, frame, 'FTB'); }
}

/** Boogpunten van (cx + hw, ys) over de top naar (cx − hw, ys); spits = twee cirkelsegmenten (gotisch). */
export function archPoints(cx, ys, hw, rise, pointed = false, n = 8) {
  const out = [];
  if (pointed) { // twee cirkelbogen die elkaar in de top snijden (gotisch)
    const c = (rise * rise - hw * hw) / (2 * hw), R = hw + c, phi = Math.atan2(rise, c), h = n / 2;
    for (let i = 0; i <= h; i++) { const a = (phi * i) / h; out.push([cx - c + R * Math.cos(a), ys + R * Math.sin(a)]); }
    for (let i = h - 1; i >= 0; i--) { const a = (phi * i) / h; out.push([cx + c - R * Math.cos(a), ys + R * Math.sin(a)]); }
    return out;
  }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; out.push([cx + hw * Math.cos(a), ys + rise * Math.sin(a)]); }
  return out;
}

function mixHex(a, b, t) {
  const A = hexInt(a), B = hexInt(b);
  const m = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t);
  return (m(16) << 16) | (m(8) << 8) | m(0);
}

/** Vlakke veelhoek met kleurverloop over y (glas). */
function polyGrad(M, pts, z, colAt) {
  let cx = 0, cy = 0;
  for (const [x, y] of pts) { cx += x; cy += y; }
  cx /= pts.length; cy /= pts.length;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    tri(M, [cx, cy, z], [a[0], a[1], z], [b[0], b[1], z], [colAt(cy), colAt(a[1]), colAt(b[1])], FX);
  }
}

/** Raamdorpel (natuursteen) onder een venster: iets breder dan het raam, schuin aflopend profiel. */
export function sill(M, cx, y, w, col, d = 0.13, h = 0.09) {
  ledge(M, cx - w / 2 - 0.07, cx + w / 2 + 0.07, profileAt('dorpel', y - h, h, d), col);
}

/**
 * Latei boven een venster: 'strek' (platte boog, iets breder, licht uitstekend), 'steen' (natuurstenen balk),
 * 'kuif' (latei met kroonlijstje, classicistisch), 'boog' (segmentboog met sluitsteen; rise).
 */
export function lintel(M, cx, y, w, col, kind = 'steen', rise = 0) {
  if (kind === 'boog' && rise > 0.02) {
    const arc = archPoints(cx, y - rise, w / 2 + 0.08, rise + 0.08, false, 8);
    rods(M, arc, 0.16, 0, 0.06, col);
    box(M, cx - 0.09, cx + 0.09, y - 0.02, y + 0.26, 0, 0.1, shade(col, -0.06)); // sluitsteen
    return;
  }
  if (kind === 'strek') { box(M, cx - w / 2 - 0.1, cx + w / 2 + 0.1, y, y + 0.3, 0, 0.035, col); return; }
  if (kind === 'kuif') {
    box(M, cx - w / 2 - 0.08, cx + w / 2 + 0.08, y, y + 0.18, 0, 0.06, col);
    ledge(M, cx - w / 2 - 0.16, cx + w / 2 + 0.16, profileAt('cordon', y + 0.18, 0.12, 0.13), col);
    return;
  }
  box(M, cx - w / 2 - 0.1, cx + w / 2 + 0.1, y, y + 0.2, 0, 0.07, col);
}

/** Omlijsting (architraaf) rond een venster: stijlen + bovenstuk iets buiten het kozijn, uitstekend d. */
export function surround(M, cx, y0, w, h, col, b = 0.14, d = 0.06) {
  const x0 = cx - w / 2 - b, x1 = cx + w / 2 + b;
  box(M, x0, x0 + b, y0, y0 + h, 0, d, col, 'FLRT');
  box(M, x1 - b, x1, y0, y0 + h, 0, d, col, 'FLRT');
  box(M, x0, x1, y0 + h, y0 + h + b, 0, d, col);
}

/** Pilaster of lisene: basement, schacht, kapiteel (profiel) van y0 tot y1, breedte w rond x. */
export function pilaster(M, x, w, y0, y1, col, d = 0.1, capital = true) {
  if (!(y1 - y0 > 0.6)) return;
  const bh = Math.min(0.35, (y1 - y0) * 0.1);
  box(M, x - w / 2 - 0.04, x + w / 2 + 0.04, y0, y0 + bh, 0, d + 0.04, col);
  box(M, x - w / 2, x + w / 2, y0 + bh, y1 - (capital ? 0.22 : 0), 0, d, col, 'FLR');
  if (capital) ledge(M, x - w / 2 - 0.06, x + w / 2 + 0.06, profileAt('cordon', y1 - 0.22, 0.22, d + 0.07), col);
}

/** Blokhoeken (quoins) langs een gevelrand op x; dir = +1 (blokken naar rechts) of −1. Om en om lang/kort. */
export function quoins(M, x, dir, y0, y1, col, d = 0.035) {
  const step = 0.36;
  for (let y = y0, k = 0; y + step * 0.8 < y1; y += step, k++) {
    const len = k % 2 ? 0.34 : 0.56;
    const a = dir > 0 ? x : x - len, b = dir > 0 ? x + len : x;
    box(M, a, b, y, y + step - 0.045, 0, d, col);
  }
}

/** Console (klos) onder een kroonlijst: smal profiel naar boven uitlopend, bovenkant op y. */
export function consoleAt(M, x, y, h, d, col, w = 0.16) {
  ledge(M, x - w / 2, x + w / 2, profileAt('console', y - h, h, d), col);
}

/** Festoen (guirlande): doorhangende slinger van x0 naar x1 op hoogte y met twee afhangende kwasten. */
export function festoon(M, x0, x1, y, col, sag = 0.22) {
  const n = 8, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, y - sag * Math.sin(t * Math.PI)]); }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, w = 0.07 + 0.08 * Math.sin(t * Math.PI);
    rod(M, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, 0, 0.05 + 0.04 * Math.sin(t * Math.PI), col);
  }
  for (const x of [x0, x1]) rod(M, x, y + 0.04, x, y - sag * 1.3, 0.06, 0, 0.05, col, true);
}

/** Cartouche: ovaal schild (vlak + rand) met twee krulletjes opzij; midden (cx, cy), halve maten rx × ry. */
export function cartouche(M, cx, cy, rx, ry, col, field = null) {
  const n = 12, ring = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ring.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  flatPoly(M, ring, 0.05, field ?? shade(col, -0.12));
  rods(M, [...ring, ring[0]], 0.08, 0, 0.09, col);
  for (const s of [-1, 1]) scroll(M, cx + s * (rx + 0.12), cy - ry * 0.3, 0.12, s, col, 0.07);
}

/** Krul (voluut): spiraal van staven rond (cx, cy), straal r, draairichting dir; voor klauwstukken en consoles. */
export function scroll(M, cx, cy, r, dir, col, d = 0.1, turns = 1.4) {
  const n = 10, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = dir * t * turns * Math.PI * 2, rr = r * (1 - 0.7 * t);
    pts.push([cx + rr * Math.cos(a) * dir, cy + rr * Math.sin(a)]);
  }
  rods(M, pts, Math.max(0.05, r * 0.35), 0, d, col);
}

/** Rond venster (oeil-de-boeuf): glas in G + omlijsting met vier sluitstenen. */
export function oculus(M, G, cx, cy, r, frame, stone) {
  const n = 12, ring = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ring.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  flatPoly(G, ring, 0.02, '#2f3d48');
  rods(M, [...ring, ring[0]], 0.08, 0, 0.07, frame);
  const R = r + 0.08;
  rods(M, [...ring.map(([x, y]) => [cx + ((x - cx) * R) / r, cy + ((y - cy) * R) / r]), [cx + R, cy]], 0.12, 0, 0.05, stone);
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; box(M, cx + R * Math.cos(a) - 0.07, cx + R * Math.cos(a) + 0.07, cy + R * Math.sin(a) - 0.07, cy + R * Math.sin(a) + 0.07, 0, 0.1, stone); }
}

/**
 * Halve-breedteprofiel van een topgevel: [[y, hw], …] van de voet (y = 0, hw = w/2) naar de top, dezelfde vormen als
 * facades.js (trap, klok, hals, punt, orn) zodat een gezien type herkenbaar blijft. H = hoogte boven de voet.
 */
export function gableProfile(kind, w, H, steps = 4) {
  const half = w / 2, out = [];
  if (kind === 'trap') {
    const n = Math.max(2, steps), h = H / n;
    for (let i = 0; i < n; i++) { const hw = half * (1 - i / n); out.push([i * h, hw], [(i + 1) * h, hw]); }
    return out;
  }
  if (kind === 'punt') return [[0, half], [H, 0]];
  if (kind === 'klok') {
    const body = w * 0.3, shoulder = H * 0.45, r = Math.min(body, H - shoulder - 0.3), N = 6;
    for (let k = 0; k <= N; k++) { const t = (k / N) * (Math.PI / 2); out.push([shoulder - shoulder * Math.cos(t), half - (half - body) * Math.sin(t)]); }
    for (let k = 1; k <= N; k++) { const t = (k / N) * (Math.PI / 2); out.push([H - r + r * Math.sin(t), body * Math.cos(t)]); }
    return out;
  }
  if (kind === 'hals') {
    const nw = w * 0.32, hs = H * 0.3, r = Math.min(nw, H - hs - 0.2), N = 6;
    out.push([0, half], [hs * 0.5, half], [hs, nw], [H - r, nw]);
    for (let k = 1; k <= N; k++) { const t = (k / N) * (Math.PI / 2); out.push([H - r + r * Math.sin(t), nw * Math.cos(t)]); }
    return out;
  }
  if (kind === 'orn') {
    const hw = Math.min(half, Math.max(1.2, w * 0.225)), r = Math.min(hw * 0.55, 0.9), N = 5;
    out.push([0, hw], [H * 0.55, hw]);
    for (let k = 1; k <= N; k++) { const t = (k / N) * (Math.PI / 2); out.push([H * 0.55 + H * 0.2 * Math.sin(t), hw - (hw - r) * Math.sin(t)]); }
    for (let k = 1; k <= N; k++) { const t = (k / N) * (Math.PI / 2); out.push([H - r + r * Math.sin(t), r * Math.cos(t)]); }
    return out;
  }
  return [];
}

/**
 * Topgevel in 3D: massieve schijf (voor-, zij-, achterkant, dikte z0..z1) volgens `gableProfile`, met een afdeklijst
 * langs de omtrek (accent), op de schouders krullen (klok/hals: klauwstukken), op de treden pinakels (trap) en een
 * bekroning op de top. (cx, y0) = midden van de voet.
 * @returns {number} hoogte van de top (voor sierwerk erboven)
 */
export function gable(M, kind, cx, y0, w, H, wall, accent, { z0 = -0.34, z1 = 0.06, steps = 4, krullen = true } = {}) {
  const prof = gableProfile(kind, w, H, steps);
  if (prof.length < 2) return y0;
  const P = (y, hw, s) => [cx + s * hw, y0 + y];
  for (let i = 0; i + 1 < prof.length; i++) {
    const [ya, ha] = prof[i], [yb, hb] = prof[i + 1];
    if (yb - ya > 1e-6) {
      quad(M, [...P(ya, ha, -1), z1], [...P(ya, ha, 1), z1], [...P(yb, hb, 1), z1], [...P(yb, hb, -1), z1], wall, FX);
      quad(M, [...P(ya, ha, -1), z0], [...P(ya, ha, 1), z0], [...P(yb, hb, 1), z0], [...P(yb, hb, -1), z0], wall, BK);
    }
    for (const s of [-1, 1]) { // zijkant: buitenwaarts loodrecht op de omtrek
      const a = P(ya, ha, s), b = P(yb, hb, s);
      quad(M, [...a, z0], [...b, z0], [...b, z1], [...a, z1], wall, [s * (yb - ya), ha - hb, 0]);
    }
  }
  const top = prof[prof.length - 1];
  if (top[1] > 0.01) { // vlakke top (trap): afdekken
    const a = P(top[0], top[1], -1), b = P(top[0], top[1], 1);
    quad(M, [...a, z0], [...b, z0], [...b, z1], [...a, z1], wall, UP);
  }
  // afdeklijst langs de omtrek (beide kanten), iets voor de schijf
  const cop = accent ?? shade(wall, 0.25);
  for (const s of [-1, 1]) rods(M, prof.map(([y, hw]) => P(y, Math.max(0, hw - 0.04), s)), 0.14, z1 - 0.02, z1 + 0.07, cop);
  const H0 = y0 + top[0];
  if (top[1] > 0.01) rod(M, cx - top[1], H0, cx + top[1], H0, 0.14, z1 - 0.02, z1 + 0.07, cop);
  if (kind === 'trap') {
    for (let i = 1; i < prof.length; i += 2) { // pinakel op elke trede
      const [y, hw] = prof[i];
      for (const s of [-1, 1]) box(M, cx + s * hw - 0.13, cx + s * hw + 0.13, y0 + y, y0 + y + 0.32, z0 + 0.1, z1 + 0.04, cop, 'FLRTK');
    }
  } else if ((kind === 'klok' || kind === 'hals') && krullen) {
    const sh = kind === 'klok' ? prof[3] : prof[2]; // schouder
    for (const s of [-1, 1]) {
      const [x, y] = P(sh[0], sh[1], s);
      scroll(M, x + s * 0.18, y + 0.1, Math.min(0.42, w * 0.07), s, cop, z1 + 0.08);
      rods(M, [P(0.05, w / 2 - 0.1, s), [x + s * 0.3, y - 0.2]], 0.16, z0 + 0.2, z1 + 0.06, cop); // klauwstuk
    }
  }
  if (kind !== 'trap') { // bekroning: vaas/bol op een sokkel
    box(M, cx - 0.16, cx + 0.16, H0 - 0.02, H0 + 0.16, z0 + 0.12, z1 + 0.04, cop, 'FLRTK');
    const oct = [];
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; oct.push([cx + 0.13 * Math.cos(a), H0 + 0.36 + 0.18 * Math.sin(a)]); }
    flatPoly(M, oct, z1 + 0.06, cop);
    rods(M, [...oct, oct[0]], 0.06, z0 + 0.12, z1 + 0.06, cop);
  }
  return H0;
}
