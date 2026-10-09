/**
 * Boomtypes typisch voor Groningen en de keuze per boom. Pure functies, geen three.js.
 * Hoogte in m (kroonrand tot grond), kroonstraal in m voor schaal 1; `shape` kiest de kroongeometrie in src/props.js.
 */
export const TREE_TYPES = {
  linde:    { weight: 0.26, shape: 'ovoid',   height: [6.5, 9.5], crownR: 2.1, trunkR: 0.26, trunkFrac: 0.30, leaf: ['#5d8f3e', '#6b9c45', '#527f37'], bark: '#5a4636' },
  iep:      { weight: 0.14, shape: 'vase',    height: [7.5, 10.5], crownR: 1.9, trunkR: 0.24, trunkFrac: 0.30, leaf: ['#4b7a35', '#588640', '#43702f'], bark: '#4f3f32' },
  plataan:  { weight: 0.16, shape: 'lobes',   height: [8.5, 11.5], crownR: 2.6, trunkR: 0.32, trunkFrac: 0.34, leaf: ['#6aa04a', '#79ad54', '#5f9342'], bark: '#8d8a78' },
  kastanje: { weight: 0.14, shape: 'dome',    height: [6.5, 9.5], crownR: 2.4, trunkR: 0.30, trunkFrac: 0.26, leaf: ['#3f6e2d', '#4a7b34', '#386326'], bark: '#4a3a2e' },
  esdoorn:  { weight: 0.16, shape: 'round',   height: [5, 7.5],   crownR: 1.9, trunkR: 0.22, trunkFrac: 0.32, leaf: ['#7cae4c', '#8cba55', '#6f9f43'], bark: '#6a5a4a' },
  berk:     { weight: 0.14, shape: 'slim',    height: [5, 7.5],   crownR: 1.25, trunkR: 0.13, trunkFrac: 0.36, leaf: ['#8fbf5a', '#9bc864', '#82b350'], bark: '#d9d6cc' },
};
export const TREE_TYPE_NAMES = Object.keys(TREE_TYPES);

const GENUS = { tilia: 'linde', ulmus: 'iep', platanus: 'plataan', aesculus: 'kastanje', acer: 'esdoorn', betula: 'berk' };
const DUTCH = [[/linde/, 'linde'], [/\biep|olm/, 'iep'], [/plataan/, 'plataan'], [/kastanje/, 'kastanje'], [/esdoorn/, 'esdoorn'], [/berk/, 'berk']];

/** Deterministische hash van positie (decimeter) en zout naar [0, 1). */
export function posHash(x, z, salt = 0) {
  let h = (Math.round(x * 10) * 374761393 + Math.round(z * 10) * 668265263 + salt * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function typeFromTags(tree) {
  for (const raw of [tree.genus, tree.species]) {
    if (!raw) continue;
    const s = String(raw).toLowerCase().trim();
    const g = s.split(/[\s×x]+/)[0];
    const hit = (Object.hasOwn(GENUS, g) ? GENUS[g] : undefined) ?? DUTCH.find(([re]) => re.test(s))?.[1]; // geen prototype-sleutels uit OSM-tags
    if (hit) return hit;
  }
  return null;
}

/** Boomtype: OSM genus/species als aanwezig, anders gewogen deterministisch op positie. */
export function treeTypeOf(tree) {
  const tagged = typeFromTags(tree);
  if (tagged) return tagged;
  let r = posHash(tree.x, tree.z, 1);
  for (const name of TREE_TYPE_NAMES) { r -= TREE_TYPES[name].weight; if (r < 0) return name; }
  return TREE_TYPE_NAMES[TREE_TYPE_NAMES.length - 1];
}

/**
 * Hoogte (OSM `height` wint, begrensd 3..25 m) en kroonschaal (0,85..1,25); deterministisch op positie.
 * `nn` = afstand tot de dichtstbijzijnde boom: in een dichte rij blijft de kroonstraal ≤ max(1,4; 0,5·nn) (min. schaal 0,5).
 */
export function treeDims(tree, type, nn = Infinity) {
  const t = TREE_TYPES[type];
  const osm = Number(tree.height);
  const height = Number.isFinite(osm) && osm > 0
    ? Math.min(25, Math.max(3, osm))
    : t.height[0] + (t.height[1] - t.height[0]) * posHash(tree.x, tree.z, 2);
  let crownScale = 0.85 + 0.4 * posHash(tree.x, tree.z, 3);
  if (Number.isFinite(nn)) crownScale = Math.max(0.5, Math.min(crownScale, Math.max(1.4, nn * 0.5) / t.crownR));
  return { height, crownScale };
}

/** Alles wat de renderer per boom nodig heeft. */
export function treeVariant(tree, nn = Infinity) {
  const type = treeTypeOf(tree);
  return { type, ...treeDims(tree, type, nn), rot: posHash(tree.x, tree.z, 4) * Math.PI * 2, tone: Math.floor(posHash(tree.x, tree.z, 5) * 3) };
}
