/**
 * Gevelclassificatie per pand (taak 45), puur en deterministisch (hash op id, geen Math.random).
 * Bron: docs/references/gevelreferenties.md (gebouwtypen B01–B15, stijlen S01–S08, begane grond G01–G06,
 * geveltoppen/dakvormen §3, datamodel §6). Draait bij build-city; de browser krijgt alleen de compacte `fc`.
 * Alles is `synthetic`: een plausibele gevel, geen reconstructie (§7.5).
 */

export const B_TYPES = ['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08', 'B09', 'B10', 'B11', 'B12', 'B13', 'B14', 'B15'];
export const STYLES = ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08'];
export const GROUND_TYPES = ['G01', 'G02', 'G03', 'G04', 'G05', 'G06'];
export const FACADE_TOPS = ['lijstgevel', 'trapgevel', 'tuitgevel', 'klokgevel', 'ornamentale_topgevel', 'moderne_rechte_gevel'];
export const ROOF_TYPES = ['plat_dak', 'zadeldak', 'schilddak', 'mansardedak', 'samengesteld_dak'];
export const ORNAMENT_LEVELS = ['low', 'medium', 'high'];

/** §5 prioriteit 1 + 2, voor zover het losse panden met een naam zijn (gevelwanden Grote Markt: taak 24). */
export const LANDMARK_NAMES = [
  'Martinitoren', 'Martinikerk', 'Stadhuis', 'Stadhuis Groningen', 'Forum Groningen', 'Forum', 'Der Aa-kerk', 'Aa-kerk', 'Akerk',
  'Korenbeurs', 'Academiegebouw', 'Provinciehuis', 'Grand Theatre',
];
const LANDMARK_SET = new Set(LANDMARK_NAMES.map((n) => n.toLowerCase()));

/** Pakhuisstraten (§1 B04): Hoge der A, Noorderhaven, Lage der A. */
export const WAREHOUSE_STREETS = new Set(['Hoge der A', 'Noorderhaven', 'Lage der A']);

/** FNV-1a op `${id}:${salt}` → [0, 1). */
export function hash01(id, salt = '') {
  let h = 2166136261;
  const s = `${id}:${salt}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 2246822519); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const styleNum = (s) => Number(s.slice(1)); // 'S04' → 4

/** Stijl uit bouwjaar (zie brief); 1890–1915 met 25 % kans jugendstil; onbekend bouwjaar → S04. */
export function styleFromYear(year, id) {
  if (!Number.isFinite(year)) return 'S04';
  if (year < 1600) return 'S01';
  if (year < 1750) return 'S02';
  if (year < 1850) return 'S03';
  if (year < 1890) return 'S04';
  if (year < 1915) return hash01(id, 'S05') < 0.25 ? 'S05' : 'S04';
  if (year < 1940) return 'S06';
  if (year < 1970) return 'S07';
  return 'S08';
}

/** Laaghoogte (m): 3,6 tot en met S04, 3,2 voor S05–S06, 3,0 vanaf S07. */
export function floorHeight(style) {
  const n = styleNum(style);
  return n <= 4 ? 3.6 : n <= 6 ? 3.2 : 3.0;
}

/** Rijksmonument-geveltype (taak 44) → facade_top. */
const MONUMENT_TOP = { trapgevel: 'trapgevel', klokgevel: 'klokgevel', halsgevel: 'klokgevel', tuitgevel: 'tuitgevel', puntgevel: 'tuitgevel', lijstgevel: 'lijstgevel' };

/**
 * Dakvorm uit de 3D BAG-daktriangels (meters, 9 getallen per driehoek): `rise` = nok − goot, `hip` = aandeel
 * hellend dakoppervlak dat langs de nokrichting kijkt (schilden), `flatTop` = aandeel vlak dak binnen 0,5 m van de top,
 * `steep` = aandeel dak steiler dan 55° (onderschilden van een mansardedak).
 */
export function roofShape(tris) {
  let minY = Infinity, maxY = -Infinity;
  for (let i = 1; i < tris.length; i += 3) { minY = Math.min(minY, tris[i]); maxY = Math.max(maxY, tris[i]); }
  if (!Number.isFinite(minY)) return { rise: 0, hip: 0, flatTop: 0, steep: 0 };
  const faces = [];
  let xx = 0, xz = 0, zz = 0, total = 0, flatTopArea = 0, steepArea = 0;
  for (let t = 0; t + 8 < tris.length; t += 9) {
    const ax = tris[t + 3] - tris[t], ay = tris[t + 4] - tris[t + 1], az = tris[t + 5] - tris[t + 2];
    const bx = tris[t + 6] - tris[t], by = tris[t + 7] - tris[t + 1], bz = tris[t + 8] - tris[t + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) continue;
    const area = len / 2;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    nx /= len; ny /= len; nz /= len;
    total += area;
    if (ny < Math.cos((55 * Math.PI) / 180)) steepArea += area;
    if (ny > Math.cos((10 * Math.PI) / 180)) {
      const top = Math.max(tris[t + 1], tris[t + 4], tris[t + 7]);
      if (top > maxY - 0.5) flatTopArea += area;
      continue;
    }
    const h = Math.hypot(nx, nz) || 1;
    const hx = nx / h, hz = nz / h;
    xx += area * hx * hx; xz += area * hx * hz; zz += area * hz * hz;
    faces.push([hx, hz, area]);
  }
  // hoofdrichting van de hellende normalen (grootste eigenvector van de 2 × 2-tensor); nok staat daar loodrecht op
  const ang = 0.5 * Math.atan2(2 * xz, xx - zz);
  const rx = -Math.sin(ang), rz = Math.cos(ang);
  let slopeArea = 0, hipArea = 0;
  for (const [hx, hz, area] of faces) {
    slopeArea += area;
    if (Math.abs(hx * rx + hz * rz) > 0.7) hipArea += area;
  }
  return {
    rise: Math.round((maxY - minY) * 100) / 100,
    hip: slopeArea ? hipArea / slopeArea : 0,
    flatTop: total ? flatTopArea / total : 0,
    steep: total ? steepArea / total : 0,
  };
}

function roofType(b, ctx, style) {
  const r = ctx.roof ?? { rise: b.dakType === 'horizontal' ? 0 : 3, hip: 0, flatTop: 0 };
  if (b.dakType === 'horizontal' || r.rise < 1) return 'plat_dak';
  if (b.dakType === 'multiple horizontal') return r.rise < 1.5 ? 'plat_dak' : 'samengesteld_dak';
  if (r.hip > 0.15) {
    if ((style === 'S04' || style === 'S06') && r.flatTop > 0.1 && (r.steep ?? 1) >= 0.3) return 'mansardedak';
    return 'schilddak';
  }
  return 'zadeldak';
}

function ornamentLevel(style, b) {
  const n = styleNum(style);
  let lvl;
  if (n === 4) lvl = hash01(b.id, 'ornament') < 0.35 ? 2 : 1;
  else if (n === 5) lvl = 2;
  else if (n === 1 || n >= 7) lvl = 0;
  else lvl = 1;
  if (b.monument && lvl === 0 && n < 7) lvl = 1;
  return ORNAMENT_LEVELS[lvl];
}

function facadeMaterial(b, style) {
  const m = b.monument?.materiaal;
  if (m === 'pleister') return 'plaster';
  if (m === 'natuursteen' || m === 'zandsteen') return 'natural_stone';
  if (/plaster|stucco|render/.test(b.material ?? '')) return 'plaster';
  const n = styleNum(style);
  if (n === 8) return 'glass_metal';
  if (n === 7) return 'brick_concrete';
  return n <= 2 ? 'red_brick' : 'brick';
}

const BAY_TARGET = { S01: 2.6, S02: 3.0, S03: 3.2, S04: 3.0, S05: 3.0, S06: 2.8, S07: 3.0, S08: 3.6 };
/** Nominale raamas-breedte (m) per stijl; de generator verdeelt de gevel in een geheel aantal assen. */
export const bayTarget = (style) => BAY_TARGET[style] ?? 3;

/**
 * @param b    pand uit city.json (+ optioneel `kind`: 'church' | 'warehouse' uit OSM-tags)
 * @param ctx  {frontage: straatgevelbreedte m, area: footprint m², street: naam van de straat, roof: roofShape(...)}
 * @returns datamodel §6 (zonder building_id/reference_image_urls), plus `synthetic: true`
 */
export function classifyBuilding(b, ctx = {}) {
  const id = b.id;
  const frontage = ctx.frontage ?? 6, area = ctx.area ?? 0;
  const name = String(b.name ?? '');
  const is_landmark = Boolean(b.landmark) || LANDMARK_SET.has(name.toLowerCase());
  const mType = b.monument?.type;
  const year = b.bouwjaar;

  // stijl: zichtbare gevel; een monument-lijstgevel op een oudere kern is neoclassicistisch verbouwd
  let style = styleFromYear(year, id);
  if (mType === 'lijstgevel' && styleNum(style) <= 2) style = 'S03';
  const sn = styleNum(style);

  const lh = floorHeight(style);
  const floor_count = Math.max(1, Math.round(((b.height ?? lh) - 0.5) / lh));
  const roof_type = roofType(b, ctx, style);
  const ornament_level = ornamentLevel(style, b);

  // begane grond uit gebruik
  let ground;
  if (b.use === 'winkel') ground = sn <= 5 ? 'G02' : 'G03';
  else if (b.use === 'horeca') ground = 'G04';
  else if (b.use === 'kantoor' || b.use === 'overig') ground = 'G05';
  else ground = 'G01';

  // gebouwtype: eerste regel die past (volgorde uit de brief)
  const warehouse = b.kind === 'warehouse' || /pakhuis/i.test(name) || (WAREHOUSE_STREETS.has(ctx.street) && sn <= 3);
  let type;
  if (b.kind === 'church') type = 'B13';
  else if (warehouse) type = 'B04';
  else if (/gasthuis/i.test(name)) type = 'B15';
  else if (sn === 8 && area > 1500) type = 'B12';
  else if (sn >= 7 && ground === 'G03') type = 'B10';
  else if (sn >= 7 && floor_count >= 4 && b.use === 'wonen') type = 'B11';
  else if (sn === 7) type = 'B09';
  else if (sn === 6) type = 'B08';
  else if (sn === 5 || (sn === 4 && ornament_level === 'high')) type = 'B07';
  else if ((sn === 3 || sn === 4) && frontage >= 9) type = 'B06';
  else if (sn === 2 && frontage >= 9) type = 'B02';
  else if ((ground === 'G02' || ground === 'G03') && sn <= 5) type = 'B03';
  else if (floor_count <= 2) type = 'B05';
  else type = 'B01';
  if (type === 'B04' && ground !== 'G02' && ground !== 'G03' && ground !== 'G04') ground = 'G06';

  // geveltop
  let top;
  if (MONUMENT_TOP[mType]) top = MONUMENT_TOP[mType];
  else if (sn <= 2) {
    if (roof_type === 'zadeldak' && frontage <= 9) {
      const r = hash01(id, 'top');
      top = r < 0.4 ? 'trapgevel' : r < 0.7 ? 'tuitgevel' : 'klokgevel';
    } else top = 'lijstgevel';
  } else if (sn <= 4) top = 'lijstgevel';
  else if (sn === 5) top = hash01(id, 'orntop') < 0.5 ? 'ornamentale_topgevel' : 'lijstgevel';
  else top = 'moderne_rechte_gevel';

  const bays = frontage < 1.6 ? 0 : Math.max(1, Math.round(frontage / bayTarget(style)));
  const confidence = b.monument && mType ? 0.9 : Number.isFinite(year) && b.use ? 0.6 : Number.isFinite(year) ? 0.4 : 0.2;
  return {
    building_type: type,
    facade_style: style,
    ground_floor_type: ground,
    facade_top: top,
    roof_type,
    floor_count,
    facade_material: facadeMaterial(b, style),
    window_layout: `${bays}_bays_${sn === 1 ? 'irregular' : 'regular'}`,
    ornament_level,
    classification_confidence: confidence,
    is_landmark,
    synthetic: true,
  };
}

/** Compacte opslag in city.json: [B, S, G, top, roof, floors, orn] als indices; null voor landmarks (overslaan). */
export function encodeFc(c) {
  if (!c || c.is_landmark) return null;
  return [
    B_TYPES.indexOf(c.building_type), STYLES.indexOf(c.facade_style), GROUND_TYPES.indexOf(c.ground_floor_type),
    FACADE_TOPS.indexOf(c.facade_top), ROOF_TYPES.indexOf(c.roof_type), c.floor_count, ORNAMENT_LEVELS.indexOf(c.ornament_level),
  ];
}

/** fc → {building_type, facade_style, ground_floor_type, facade_top, roof_type, floor_count, ornament_level}; null zonder fc. */
export function decodeFc(fc) {
  if (!Array.isArray(fc) || fc.length < 7) return null;
  return {
    building_type: B_TYPES[fc[0]], facade_style: STYLES[fc[1]], ground_floor_type: GROUND_TYPES[fc[2]],
    facade_top: FACADE_TOPS[fc[3]], roof_type: ROOF_TYPES[fc[4]], floor_count: fc[5], ornament_level: ORNAMENT_LEVELS[fc[6]],
  };
}
