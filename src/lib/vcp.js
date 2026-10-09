// Verkeerscirculatieplan (VCP, 1977) van de Groningse binnenstad: analyse (pure).
// De binnenstad is verdeeld in 4 sectoren; een auto komt niet rechtstreeks van sector naar sector maar moet via de
// Diepenring. Bussen, taxi's en fietsers mogen wel door de sectorgrenzen (busbaan/knip).
// Sectoren zijn hier geometrisch benaderd: vier stralen vanuit de Grote Markt langs de drie kernstraten Vismarkt
// (WZW), Herestraat (Z) en Oosterstraat (ZO) en een noordgrens tussen Hofstraat en Turfstraat/Singelstraat (gekozen zodat de vier sectoren in de OSM-data elk één samenhangend wegennet vormen). Dit is een BENADERING (de officiële
// sectorkaart is niet in OSM te vinden); daarom telt een weg binnen SECTOR_MARGIN m van een grens (of binnen CORE_R m
// van de Grote Markt) als "op de grens" en wordt niet als lek gerekend.

/** Centrum van de Grote Markt in lokale meters (x oost, z zuid). */
export const CENTER = [100, 80];
/** Graden (atan2(dz,dx)) van de sectorgrenzen, oplopend, gemeten vanaf het centrum. */
export const DIVIDERS = [
  { name: 'noordgrens (Hofstraat | Turfstraat/Singelstraat)', deg: -78 },
  { name: 'Oosterstraat', deg: 54 },
  { name: 'Herestraat', deg: 82 },
  { name: 'Vismarkt', deg: 148 },
];
/** Sectoren tussen opeenvolgende grenzen (met de klok mee vanaf de NO-grens). */
export const SECTORS = ['NO', 'ZO', 'ZW', 'NW'];
export const SECTOR_MARGIN = 45; // m afstand tot een grensstraal waarbinnen een punt "op de grens" ligt
export const CORE_R = 60; // m rond de Grote Markt
/**
 * Zones waar de sectorgrens niet als rechte straal uit OSM te bepalen is. Rond de Martinikerk loopt de grens NO|NW
 * bochtig tussen Martinikerkhof/Sint Walburgstraat (NW-net) en Singelstraat/Turfstraat (NO-net): de kanten liggen
 * ~20 m uit elkaar maar zijn in OSM niet verbonden (zie het rapport); geen rechte straal scheidt ze goed.
 */
export const GRENSZONES = [{ name: 'Martinikerkhof', x: 175, z: -85, r: 100 }];

/**
 * Wegen van de Diepenring (singels/havens rond de binnenstad), op naam in OSM/city.json. Dit zijn de straten langs het
 * Diepenring-water: Noorderhaven, Turfsingel, Gedempte Zuiderdiep (Zuidzijde), Westerhaven/Westersingel,
 * Hoge/Lage/Kleine der A, Ossenmarkt, Praediniussingel. De ringweg zelf mag sectoren verbinden.
 */
export const RING_NAMES = new Set([
  'Noorderhaven', 'Turfsingel', 'Gedempte Zuiderdiep', 'Westerhaven', 'Westersingel', 'Ossenmarkt',
  'Hoge der A', 'Lage der A', 'Kleine der A', 'Praediniussingel',
  'Herebinnensingel', 'Coehoornsingel', 'Hereplein', 'Heresingel', 'Gedempte Kattendiep', 'Noorderbinnensingel', 'Oostersingel',
]);

const deg = (x, z) => Math.atan2(z - CENTER[1], x - CENTER[0]) * 180 / Math.PI;

/** Sector van een punt, of null op/bij een grens of in de kern (zie SECTOR_MARGIN, CORE_R). */
export function sectorOf(x, z, margin = SECTOR_MARGIN) {
  const r = Math.hypot(x - CENTER[0], z - CENTER[1]);
  if (r < CORE_R) return null;
  if (GRENSZONES.some((g) => Math.hypot(x - g.x, z - g.z) < g.r)) return null;
  const a = deg(x, z);
  for (const d of DIVIDERS) {
    let diff = Math.abs(a - d.deg); if (diff > 180) diff = 360 - diff;
    if (r * Math.sin(Math.min(diff, 90) * Math.PI / 180) < margin && diff < 90) return null;
  }
  for (let i = 0; i < DIVIDERS.length; i++) {
    const lo = DIVIDERS[i].deg, hi = DIVIDERS[(i + 1) % DIVIDERS.length].deg;
    if (lo < hi ? a >= lo && a < hi : a >= lo || a < hi) return SECTORS[i];
  }
  return null;
}

const key = (p) => `${p[0]},${p[1]}`;
export const carOpen = (r) => r.group === 'road' && ['all', 'dest'].some((v) => r.access === v || r.accessBack === v);

/**
 * Lekken: samenhangende groepen auto-wegen binnen de ring, zónder ringwegen, die punten in meer dan één sector
 * bevatten (niet op een grens). Geeft per groep sectoren, wegen en toegang.
 * @param {Array} roads city.roads
 * @param {(x:number,z:number)=>boolean} inside binnen de Diepenring
 */
export function findLeaks(roads, inside) {
  const inner = roads.filter((r) => carOpen(r) && !RING_NAMES.has(r.name) && inside(...r.points[r.points.length >> 1]));
  const par = new Map();
  const find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
  for (const r of inner) for (const p of r.points) if (!par.has(key(p))) par.set(key(p), key(p));
  for (const r of inner) for (let i = 1; i < r.points.length; i++) par.set(find(key(r.points[i])), find(key(r.points[i - 1])));
  const groups = new Map();
  for (const r of inner) { const k = find(key(r.points[0])); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  const leaks = [];
  for (const roadsIn of groups.values()) {
    const sectors = new Set();
    for (const r of roadsIn) for (const p of r.points) { const s = sectorOf(p[0], p[1]); if (s) sectors.add(s); }
    if (sectors.size > 1) leaks.push({ sectors: [...sectors].sort(), roads: roadsIn.map((r) => ({ id: r.id, name: r.name, kind: r.kind, access: r.access, accessBack: r.accessBack, oneway: !!r.oneway })) });
  }
  return leaks;
}
