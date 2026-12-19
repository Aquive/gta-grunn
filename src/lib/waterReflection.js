// Deels naar leuven.site (https://github.com/bart6114/leuven.site), MIT-licentie, Copyright (c) 2026 Living Boston contributors.
// Pure rekenwerk voor de spiegelreflectie in het grachtwater (src/waterReflection.js, src/waterMaterial.js).
// Geen three.js: matrices zijn kolom-geordende arrays van 16 getallen (zoals Matrix4.elements).
//
// Werkwijze naar leuven.site (MIT, zie src/credits.js): de stad wordt een tweede keer getekend vanuit een camera die
// in het waterpeil gespiegeld is, op halve resolutie en om het andere frame; het water leest die afbeelding via een
// texture-matrix (wereld → reflectie-uv), breekt hem met de golven en trekt lichtbronnen uit tot lange strepen.

/** `?water=` → 'off' (oud water), 'sky' (nieuwe shader zonder spiegelpass) of 'mirror' (standaard). */
export function waterMode(search = '') {
  const v = new URLSearchParams(search).get('water');
  if (v === '0' || v === 'off' || v === 'oud') return 'off';
  if (v === 'sky' || v === 'lucht') return 'sky';
  return 'mirror';
}

/** Grootte van het reflectiedoel: `scale` (standaard ½) van de tekenbuffer, minstens 64 px, afgerond op gehele px. */
export function reflectionSize(width, height, scale = 0.5) {
  const s = Math.min(1, Math.max(0.1, Number.isFinite(scale) ? scale : 0.5));
  return [Math.max(64, Math.round(width * s)), Math.max(64, Math.round(height * s))];
}

/**
 * Schuin nabij-vlak (Lengyel, "oblique view frustum") voor een projectie met omgekeerde diepte (three
 * `reversedDepth`: clipbereik [0, 1], dichtbij = 1). Het nabije vlak wordt het vlak `plane` = [a, b, c, d] in
 * cameraruimte (a·x + b·y + c·z + d ≥ 0 = zichtbare kant); het verre vlak gaat door de verste hoek van het
 * oorspronkelijke frustum. Wijzigt `e` (kolom-geordend, 16 getallen) in place en geeft hem terug.
 */
export function obliqueReversed(e, plane) {
  const [a, b, c, d] = plane;
  // verste hoek van het verre vlak (diepte 0) aan de kant van het vlak, in cameraruimte geschaald op w = 1/far
  const qx = (Math.sign(a) + e[8]) / e[0], qy = (Math.sign(b) + e[9]) / e[5], qz = -1, qw = e[10] / e[14];
  const dot = a * qx + b * qy + c * qz + d * qw;
  if (!(Math.abs(dot) > 1e-12)) return e;
  const k = 1 / dot; // rij 3' = rij 4 − k·C, met rij 4 = (0, 0, −1, 0)
  e[2] = -k * a; e[6] = -k * b; e[10] = -1 - k * c; e[14] = -k * d;
  return e;
}

/** Zelfde voor de gewone diepte (clipbereik [−1, 1]), zoals three's Reflector; voor als EXT_clip_control ontbreekt. */
export function obliqueStandard(e, plane) {
  const [a, b, c, d] = plane;
  const qx = (Math.sign(a) + e[8]) / e[0], qy = (Math.sign(b) + e[9]) / e[5], qz = -1, qw = (1 + e[10]) / e[14];
  const dot = a * qx + b * qy + c * qz + d * qw;
  if (!(Math.abs(dot) > 1e-12)) return e;
  const k = 2 / dot;
  e[2] = a * k; e[6] = b * k; e[10] = c * k + 1; e[14] = d * k;
  return e;
}

/** Vlak [a, b, c, d] in wereldruimte naar cameraruimte: C_cam = (M_world)ᵀ · C_world (M = camera.matrixWorld). */
export function planeToView(planeWorld, camWorld) {
  const [a, b, c, d] = planeWorld, m = camWorld, out = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) out[i] = a * m[i * 4] + b * m[i * 4 + 1] + c * m[i * 4 + 2] + d * m[i * 4 + 3];
  return out;
}

/** Gespiegelde camerastand in het horizontale vlak y = h: positie, kijkpunt en up-vector [x, y, z]. */
export function mirrorPose(pos, target, up, h) {
  return { pos: [pos[0], 2 * h - pos[1], pos[2]], target: [target[0], 2 * h - target[1], target[2]], up: [up[0], -up[1], up[2]] };
}

/**
 * Watercellen voor de zichtbaarheidstoets: per `cell` m een doos [minX, minY, minZ, maxX, maxY, maxZ] om de
 * watervertices (positions = Float32Array xyz, driehoeken). Een driehoek telt mee in elke cel die zijn omhullende
 * raakt, zodat lange earcut-reepjes ook cellen ver van hun hoekpunten vullen.
 */
export function waterCells(positions, cell = 64) {
  const map = new Map();
  const add = (cx, cz, y0, y1, x0, x1, z0, z1) => {
    const key = (cx + 32768) * 65536 + (cz + 32768);
    let b = map.get(key);
    if (!b) map.set(key, (b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]));
    if (x0 < b[0]) b[0] = x0; if (y0 < b[1]) b[1] = y0; if (z0 < b[2]) b[2] = z0;
    if (x1 > b[3]) b[3] = x1; if (y1 > b[4]) b[4] = y1; if (z1 > b[5]) b[5] = z1;
  };
  for (let i = 0; i + 8 < positions.length; i += 9) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < 9; k += 3) {
      const x = positions[i + k], y = positions[i + k + 1], z = positions[i + k + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const cx0 = Math.floor(x0 / cell), cx1 = Math.floor(x1 / cell), cz0 = Math.floor(z0 / cell), cz1 = Math.floor(z1 / cell);
    if ((cx1 - cx0 + 1) * (cz1 - cz0 + 1) > 4096) continue; // ontaarde driehoek
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      add(cx, cz, y0, y1, Math.max(x0, cx * cell), Math.min(x1, (cx + 1) * cell), Math.max(z0, cz * cell), Math.min(z1, (cz + 1) * cell));
    }
  }
  return [...map.values()];
}

/**
 * Welk waterpeil spiegelen: de dichtstbijzijnde zichtbare watercel binnen `maxDist` m (horizontaal) bepaalt het
 * vlak (midden van zijn hoogtebereik). `visible(box)` = frustumtoets. Geeft null als er geen water in beeld is.
 */
export function pickWaterPlane(cells, visible, camX, camZ, maxDist = 700) {
  let best = null, bestD = maxDist * maxDist;
  for (let i = 0; i < cells.length; i++) {
    const b = cells[i];
    const dx = camX < b[0] ? b[0] - camX : camX > b[3] ? camX - b[3] : 0;
    const dz = camZ < b[2] ? b[2] - camZ : camZ > b[5] ? camZ - b[5] : 0;
    const d2 = dx * dx + dz * dz;
    if (d2 > bestD) continue;
    if (!visible(b)) continue;
    bestD = d2; best = b;
  }
  return best ? { y: (best[1] + best[4]) / 2, dist: Math.sqrt(bestD) } : null;
}

/** Moet de spiegelpass dit frame? Om de `every` frames, maar meteen als het beeld ouder is dan `every` frames. */
export function reflectionDue(frame, lastFrame, every = 2) {
  if (lastFrame < 0 || frame - lastFrame >= every) return true;
  return false;
}

/**
 * Drempel voor de lichtstrepen: alleen wat feller is dan dit (lineair) trekt een streep over het water. Overdag
 * hoog (zonverlichte gevels geven geen strepen), 's nachts laag zodat lantaarns en ramen dat wel doen.
 * `day` 0 = nacht … 1 = volle dag.
 */
export function lightThreshold(day) {
  const d = Math.min(1, Math.max(0, day));
  return 0.55 + 2.6 * d;
}

/** Daglicht 0..1 uit de zonintensiteit (main.js: 2,4 overdag) en zonhoogte (sin, y van de richting). */
export function daylight(sunIntensity, sunDirY = 1, full = 2.4) {
  const i = Math.min(1, Math.max(0, sunIntensity / full));
  const e = Math.min(1, Math.max(0, (sunDirY + 0.05) / 0.25));
  return i * e;
}

/** Rechthoek voor de oeverkaart: omhullende van alle water + marge, op `texel` m; [x0, z0, w, h, px, pz]. */
export function shoreBox(waters, texel = 2, margin = 24, maxPx = 4096) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const w of waters ?? []) {
    const pts = w.polygon ?? w.line ?? [];
    const pad = w.polygon ? 0 : (w.width ?? 10) / 2;
    for (const p of pts) {
      if (p[0] - pad < x0) x0 = p[0] - pad; if (p[0] + pad > x1) x1 = p[0] + pad;
      if (p[1] - pad < z0) z0 = p[1] - pad; if (p[1] + pad > z1) z1 = p[1] + pad;
    }
  }
  if (!(x1 > x0 && z1 > z0)) return null;
  x0 -= margin; z0 -= margin; x1 += margin; z1 += margin;
  const t = Math.max(texel, (x1 - x0) / maxPx, (z1 - z0) / maxPx);
  const px = Math.ceil((x1 - x0) / t), pz = Math.ceil((z1 - z0) / t);
  return [x0, z0, px * t, pz * t, px, pz];
}

/**
 * Wat niet in het water weerspiegelt (naam van de mesh; `*` = voorvoegsel): plat op straatniveau (van onder het
 * water zie je alleen de achterkant), klein straatmeubilair, randlijnen en de verre context. Gemeten bij de
 * Diepenring: ~2,3 M → ~0,9 M driehoeken in de spiegelpass. Gevels, daken, kades, bomen, bruggen, woonboten,
 * lantaarns en gevelverlichting blijven (die geven de lichtstrepen).
 */
export const REFL_SKIP = [
  'trottoirbanden', 'osm-vul-*', 'bgt-*', 'oprit-grond', 'osm-groen', 'osm-pleinen', 'osm-bestrating-*', 'osm-road',
  'osm-pedestrian', 'osm-cycleway', 'osm-fietspad-*', 'grondvlak', 'grond-patch', 'grond-uitsparing', 'context-vlakken',
  'context-gebouwen', 'context-water-snede', 'wegmarkering', 'parkeervakken*', 'rijgrens', 'fietsstroken', 'onderdoorgang-dek',
  'fiets-*', 'bank-*', 'markt-*', 'kerstmarkt-waren', 'terrassets', 'prullenbakken', 'bordpalen', 'bordvlakken', 'abri-*', 'studenten-*',
  'containers', 'streetPlates', 'parkeerautomaten', 'laadpalen', 'onkruid', 'graffiti-vlakken', 'signs', 'reclame-*',
  'gevel-details', 'gevel-randen', 'gevel-topgevel-randen', 'landmark-randen', 'talud-uitsparing', 'rosse-buurt-gordijnen',
  'people', 'regen', 'meeuwen', 'pollen', 'plukjes',
];

/** Valt `name` onder een patroon uit `patterns` (exact of `voorvoegsel*`)? */
export function matchesSkip(name, patterns = REFL_SKIP) {
  if (!name) return false;
  for (const p of patterns) {
    if (p.endsWith('*') ? name.startsWith(p.slice(0, -1)) : name === p) return true;
  }
  return false;
}

/**
 * Spiegelpass (perf-ronde): een object waarvan de omhullende bol vanuit de camera kleiner is dan `ratio` (straal /
 * afstand; 0,012 ≈ 3 px hoog in het halve-resolutiebeeld) tekenen we niet in de spiegeling: kost een draw call, levert
 * niets op. Grote samengevoegde meshes vallen hier nooit onder.
 */
export const MIRROR_TINY = 0.012;
export function tinyInMirror(cx, cy, cz, r, x, y, z, ratio = MIRROR_TINY) {
  const d = Math.hypot(cx - x, cy - y, cz - z);
  return d > r && r < ratio * d;
}

/**
 * Om de hoeveel frames de spiegeling opnieuw getekend wordt (perf-ronde): normaal `every`; staat de camera (bijna) stil
 * (< 0,25 m en < ~1,5° sinds de vorige spiegeling) dan 2× zo zelden. De texture-matrix houdt een ouder beeld op de
 * juiste plek; alleen bewegende dingen (boten, auto's) spiegelen dan met de halve frequentie.
 */
export function reflectionEvery(every, moved, turnedCos) {
  return moved < 0.25 && turnedCos > 0.99966 ? every * 2 : every;
}
