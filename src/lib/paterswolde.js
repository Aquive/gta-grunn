/**
 * Uitbreiding langs de Paterswoldseweg naar de Hoornseplas (zoals de Hoendiep-corridor in hoogkerk.js).
 * Pure gegevens en functies. Lokale meters (x oost, z zuid; lib/coords.js project), afgeleid uit OSM (ODbL,
 * opgehaald 2026-12-18 via de OSM-API, .cache/pw/osm). Werkwijze, bronnen en spawnlinks: docs/paterswolde.md.
 *
 *  - Paterswoldseweg (secondary; o.a. ways 547768484, 6397529, 6397546, 166001690, 6397557, 295195350, 144714439,
 *    35354807, 86976974, 1548941606, 144084004, 6454194, 144131037): vanaf het spoorviaduct bij de Emmasingel
 *    (kern, z ≈ 900) naar het zuiden, onder de A7 door (z ≈ 1915), langs Corpus den Hoorn en het Martini Ziekenhuis,
 *    naar het zuidwesten tot de gemeentegrens Groningen/Eelderwolde (z ≈ 4370, bushalte Hoornseplas).
 *  - Kaapse Baan (ways 144127220, 144134538): van de Paterswoldseweg oostwaarts naar de rotonde bij de Hoornseplas.
 *  - Hoornseplas (way 94695030, natural=water, recreatieplas in Eelderwolde), strand (way 230197664, natural=beach,
 *    noordwestoever), ligweide (way 94698402, landuse=grass), strandkiosk (BAG 0017100000004558, 1980).
 *  - Martini Ziekenhuis (way 447968948, amenity=hospital): het terrein grenst aan de weg en gaat er als geheel in,
 *    anders snijdt de rand dwars door het hoofdgebouw.
 */

/** Middellijn van de weg (kern → gemeentegrens), elke ~50–150 m een knoop. */
export const PW_ROAD = [
  [-690, 880], [-646, 1078], [-614, 1169], [-582, 1293], [-563, 1420], [-555, 1577], [-549, 1703], [-526, 1761],
  [-505, 1820], [-478, 1909], [-456, 1979], [-459, 2101], [-503, 2218], [-546, 2330], [-587, 2405], [-646, 2534],
  [-698, 2654], [-718, 2718], [-750, 2806], [-775, 2914], [-807, 2996], [-830, 3087], [-860, 3147], [-931, 3208],
  [-1094, 3294], [-1172, 3327], [-1271, 3376], [-1376, 3444], [-1438, 3500], [-1484, 3590], [-1548, 3728],
  [-1553, 3773], [-1535, 3814], [-1456, 3968], [-1374, 4127], [-1313, 4243], [-1316, 4292], [-1358, 4329], [-1402, 4368],
];
/** Kaapse Baan: Paterswoldseweg → rotonde bij het strand. */
export const PW_KAAPSE_BAAN = [[-1380, 4350], [-1320, 4388], [-1210, 4315], [-1168, 4298], [-1050, 4335], [-945, 4372], [-931, 4366]];
/** Hoornseplas (way 94695030, Douglas-Peucker 6 m). */
export const PW_PLAS = [
  [-810, 4934], [-832, 4917], [-866, 4932], [-896, 4881], [-850, 4852], [-854, 4839], [-971, 4855], [-997, 4881],
  [-968, 4901], [-978, 4918], [-991, 4930], [-1025, 4926], [-1034, 4940], [-996, 4950], [-998, 4972], [-1062, 4984],
  [-1084, 5009], [-1159, 4988], [-1165, 4958], [-1148, 4932], [-1156, 4858], [-1111, 4858], [-1100, 4838], [-1118, 4786],
  [-1162, 4828], [-1224, 4806], [-1242, 4737], [-1234, 4667], [-1214, 4644], [-1190, 4635], [-1150, 4640], [-1093, 4668],
  [-1075, 4666], [-1090, 4609], [-1075, 4560], [-1022, 4491], [-978, 4464], [-938, 4464], [-838, 4502], [-832, 4518],
  [-800, 4529], [-736, 4656], [-765, 4681], [-748, 4688], [-733, 4728], [-779, 4760], [-774, 4806], [-747, 4817], [-723, 4871],
];
/** Zandstrand noordwestoever (way 230197664, DP 3 m). */
export const PW_STRAND = [
  [-1084, 4582], [-1092, 4565], [-1042, 4495], [-1009, 4456], [-989, 4442], [-937, 4439], [-829, 4475], [-838, 4502],
  [-938, 4464], [-978, 4464], [-1031, 4500], [-1069, 4549],
];
/** Ligweide achter het strand (way 94698402, DP 4 m). */
export const PW_LIGWEIDE = [
  [-1261, 4460], [-1242, 4466], [-1221, 4456], [-1207, 4457], [-1191, 4439], [-1188, 4408], [-1156, 4429], [-1106, 4419],
  [-1099, 4414], [-1094, 4389], [-1064, 4378], [-1046, 4410], [-1059, 4440], [-1050, 4462], [-1040, 4462], [-1029, 4448],
  [-1016, 4452], [-1006, 4437], [-1001, 4442], [-1038, 4481], [-1093, 4556], [-1115, 4550], [-1135, 4553], [-1177, 4570],
  [-1247, 4480], [-1268, 4470],
];
/** Terrein Martini Ziekenhuis (way 447968948, DP 4 m). */
export const PW_MARTINI = [
  [-1187, 3155], [-1156, 3227], [-1137, 3243], [-1115, 3275], [-1101, 3281], [-1079, 3273], [-932, 3196], [-887, 3159],
  [-848, 3108], [-830, 3051], [-830, 3028], [-818, 3002], [-1166, 2893], [-1210, 2978], [-1235, 3052], [-1227, 3081],
];
/** Strandkiosk (BAG-pand 0017100000004558; amenity=fast_food + toiletten/douche in OSM). */
export const PW_KIOSK = { x: -975, z: 4426, name: 'Strandkiosk Hoornseplas' };

/** Halve breedtes (m) van de buffers. */
export const PW_WIDTH = { road: 75, kaap: 55, plas: 35, strand: 20, martini: 12 };

/** Vormen voor lib/playArea.js unionOutline (zie hoogkerk.js playShapes). */
export function pwShapes() {
  return [
    { type: 'line', points: PW_ROAD, r: PW_WIDTH.road, id: 'paterswoldseweg' },
    { type: 'line', points: PW_KAAPSE_BAAN, r: PW_WIDTH.kaap, id: 'kaapse-baan' },
    { type: 'poly', points: PW_PLAS, r: PW_WIDTH.plas, id: 'hoornseplas' },
    { type: 'poly', points: PW_STRAND, r: PW_WIDTH.strand, id: 'strand' },
    { type: 'poly', points: PW_LIGWEIDE, r: PW_WIDTH.strand, id: 'ligweide' },
    { type: 'poly', points: PW_MARTINI, r: PW_WIDTH.martini, id: 'martini' },
  ];
}

/** Ophaalgebied (lon/lat) met ~300 m contextmarge rond de corridor; noordelijker zit al in de contextring. */
export const PW_REGIONS = [
  { name: 'zuid', minLon: 6.5400, maxLon: 6.5780, minLat: 53.1795, maxLat: 53.2055 },
  { name: 'plas', minLon: 6.5400, maxLon: 6.5590, minLat: 53.1720, maxLat: 53.1795 },
];

/** Ophaaltegels [w, s, e, n] met naam pw-<regio>-<i>; max. 0,0095° × 0,0075° (OSM-API: ≤ 50 000 nodes). */
export function pwTiles(regions = PW_REGIONS, maxLon = 0.0095, maxLat = 0.0075) {
  const out = [];
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  for (const s of regions) {
    const nx = Math.ceil((s.maxLon - s.minLon) / maxLon - 1e-9), nz = Math.ceil((s.maxLat - s.minLat) / maxLat - 1e-9);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      out.push({
        name: `pw-${s.name}-${j * nx + i}`,
        bbox: [
          r6(s.minLon + (s.maxLon - s.minLon) * i / nx), r6(s.minLat + (s.maxLat - s.minLat) * j / nz),
          r6(s.minLon + (s.maxLon - s.minLon) * (i + 1) / nx), r6(s.minLat + (s.maxLat - s.minLat) * (j + 1) / nz),
        ],
      });
    }
  }
  return out;
}

/** Cachemappen (eigen submap van de gedeelde .cache; bestaande caches worden alleen gelezen). */
export const PW_CACHE = {
  root: '.cache/pw', osm: '.cache/pw/osm', bag: '.cache/pw/bag', vbo: '.cache/pw/vbo', aerial: '.cache/pw/aerial',
  rcePoints: '.cache/pw/rce-points.json', monumenten: '.cache/pw/monumenten.json',
  bomen: '.cache/pw/bomen.json', objecten: '.cache/pw/objecten.json',
};

/**
 * Bbox (lon/lat) van het speelbare deel: BAG-gebruiksdoel, monumenten, luchtfoto, gemeentebomen en -objecten.
 * Corridor x ≈ −1640..−380, z ≈ 1000..5050 → lon 6.5420..6.5608, lat 53.1740..53.2105.
 */
export const PW_PLAY_BBOX = { minLon: 6.5415, minLat: 53.1738, maxLon: 6.5612, maxLat: 53.2105 };
export const PW_AERIAL = { cols: 4, rows: 12 };

const R = 6371000, DEG = Math.PI / 180, ORIGIN_LAT = 53.2194, ORIGIN_LON = 6.5665; // = lib/coords.js ORIGIN
const toXZ = (lon, lat) => [(lon - ORIGIN_LON) * DEG * R * Math.cos(ORIGIN_LAT * DEG), -(lat - ORIGIN_LAT) * DEG * R];

/** Luchtfototegel [w, s, e, n] nodig? Alleen als hij een vorm van de corridor (+40 m) raakt. */
export function pwAerialNeeded([w, s, e, n]) {
  const [x0, z1] = toXZ(w, s), [x1, z0] = toXZ(e, n);
  const m = 40;
  for (const sh of pwShapes()) {
    for (const [x, z] of sh.points) {
      if (x > x0 - sh.r - m && x < x1 + sh.r + m && z > z0 - sh.r - m && z < z1 + sh.r + m) return true;
    }
  }
  return false;
}

/**
 * Peil van de Hoornseplas: m onder het maaiveld van strand en ligweide. Geschat: het zandstrand loopt flauw het
 * water in (foto's/luchtfoto), een lage overgang zonder kade; zelfde mechanisme als het vijverpeil van het
 * Noorderplantsoen (lib/waterLevel.js, 4e sample-element 1).
 */
export const PLAS_DROP = 0.35;

const segD = (px, pz, [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};
const inPoly = (x, z, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

/** Is waterpolygoon `poly` (een deel van) de Hoornseplas (≥ 80 % van de hoekpunten in de plas of < 15 m van de oever)? */
export function isPlasWater(poly, plas = PW_PLAS) {
  if (!poly?.length) return false;
  let n = 0;
  for (const [x, z] of poly) {
    if (inPoly(x, z, plas)) { n++; continue; }
    for (let i = 0; i < plas.length; i++) if (segD(x, z, plas[i], plas[(i + 1) % plas.length]) < 15) { n++; break; }
  }
  return n / poly.length >= 0.8;
}

/** Zwemzone langs het strand (way 1562060478, leisure=swimming_area, DP 2 m). */
export const PW_ZWEMZONE = [
  [-1077, 4646], [-1082, 4640], [-1090, 4609], [-1087, 4589], [-1075, 4560], [-1031, 4500], [-992, 4470], [-970, 4463],
  [-938, 4464], [-896, 4477], [-838, 4502], [-832, 4518], [-1074, 4663],
];

/** Deterministische ruis 0..1 (zelfde als lib/plantsoen.js hash2). */
export function hash01(x, z, s = 0) {
  const v = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * Drukte op het strand (0..1) voor maand (1–12), uur (0–24) en regen (0..1): zomer 1, mei/september 0,35, juni-
 * vroeg/juli piek; alleen 10–20 u, regen jaagt iedereen weg. Bootjes: april–oktober, 9–21 u (`boats`).
 */
export function beachLife(month, hours, rain = 0) {
  const seasonal = { 5: 0.35, 6: 0.85, 7: 1, 8: 1, 9: 0.35 }[month] ?? 0;
  const day = hours >= 10 && hours <= 20 ? Math.min(1, (hours - 10) / 2, (20 - hours) / 2 + 0.3) : 0;
  const dry = 1 - Math.min(1, rain * 2);
  const boatSeason = month >= 4 && month <= 10 ? (month >= 6 && month <= 8 ? 1 : 0.5) : 0;
  const boatDay = hours >= 9 && hours <= 21 ? 1 : 0;
  return { people: Math.max(0, seasonal * Math.max(0, day) * dry), boats: boatSeason * boatDay * (1 - Math.min(1, rain * 1.5)) };
}

/**
 * Plekken in een polygoon op een rooster van `step` m met jitter, gefilterd met `ok(x, z)`; elk met een vaste
 * volgorde-sleutel `k` (0..1): wie k < drukte heeft, is zichtbaar.
 */
export function spotsIn(poly, step, ok = () => true, seed = 1) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of poly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  const out = [];
  for (let x = minX; x <= maxX; x += step) for (let z = minZ; z <= maxZ; z += step) {
    const px = x + (hash01(x, z, seed) - 0.5) * step * 0.8, pz = z + (hash01(z, x, seed + 1) - 0.5) * step * 0.8;
    if (!inPoly(px, pz, poly) || !ok(px, pz)) continue;
    out.push({ x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10, k: hash01(px, pz, seed + 2), r: hash01(px, pz, seed + 3) });
  }
  return out;
}

/** Afstand van (x, z) tot de rand van `poly`. */
export function edgeDistance(x, z, poly) {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, segD(x, z, poly[i], poly[(i + 1) % poly.length]));
  return d;
}
export { inPoly as insidePoly };
