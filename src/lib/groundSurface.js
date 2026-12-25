// Eén bron per oppervlak: de BGT-grondlaag bepaalt vorm én materiaal van rijbaan, stoep, fietspad, berm en plein.
// Pure logica (geen three):
//  - de vaste materiaalset (SURFACE_MATERIALS) en de afbeelding BGT-klasse + fysiek voorkomen → materiaal (materialFor);
//  - per straat één materiaal per klasse (het overheersende fysieke voorkomen, gewogen naar oppervlak), zodat een
//    straat geen lappendeken van tegels/klinkers/sierbestrating wordt;
//  - de overridetabel per straat (streetProfiles.js);
//  - hoogte per klasse volgens de laagstapel (layers.js): rijbaan ROAD, stoep PED, fietspad CYCLE, de rest GREEN;
//    een stoep langs de straat (niet op één niveau, niet in een plein) ligt verhoogd op SIDEWALK (ROAD + KERB_RISE);
//  - welke OSM-stroken en -pleinen nog getekend worden (alleen waar geen BGT ligt; OSM blijft de bron voor naam,
//    wegklasse, verkeer, markering en het rij-/loopvlak in surface.js).
import { pointInPolygon, distToSegment, bboxOf, segmentsIntersect } from './polygon.js';
import { interiorPoint, area2 } from './bgt.js';
import { inDiepenring } from './diepenring.js';
import { polygonAxis, VISGRAAT_NAMES } from './paving.js';
import { profileFor, groundOverrideFor } from './streetProfiles.js';
import { createGroundIndex, uncoveredRuns, coveredFraction } from './groundCover.js';
import { isTrafficIsland, isRefuge, cutIslandsAtCrossings } from './eilanden.js';
import { absorbRoadSpecks } from './roadSpecks.js';

/**
 * Vaste materiaalset voor de verharde BGT-klassen. `pave` = textuur in het bestratingsmateriaal (altijd gezet: geen
 * enkel verhard vlak is effen), `color` = doelkleur (de tint t.o.v. de gemiddelde textuurkleur; '#ffffff' = ongetint),
 * `across` = verband 90° gedraaid: bij keper de rug van de visgraat dwars op de straat (rijklinker90/keperGeel90), bij baksteen de lange kant dwars (klinkerBruin90). Eén witbalans: alle stenen warm (geen blauw/paars), stoep
 * en tegels even licht, rijbaan donkerder. Kleuren gekalibreerd op Street View Oosterstraat (alleen als referentie).
 *
 * Palet binnen de diepenring (materialFor, `centre`): baksteen voor elke stoep, elk voetgangersgebied, erf, overige
 * en halfverharding; winkelklinker in de winkelstraten; asfalt of rijklinker op de rijbaan; rood fietspad; visgraat
 * alleen op de Grote Markt en kinderkopjes alleen waar het straatprofiel dat zegt (Vismarkt). Daarbuiten ook tegels,
 * betonstenen, grind en (OSM surface=sett) kinderkopjes.
 */
export const SURFACE_MATERIALS = Object.freeze({
  asfalt: { pave: 'asfalt', color: '#444446' },           // asfalt: korrel, rijsporen, reparaties, haarscheuren (neutraal grijs)
  fietspad: { pave: 'korrel', color: '#8a3d30' },         // rood asfalt (vrijliggend fietspad)
  baksteen: { pave: 'baksteen', color: '#a68e6e' },       // stoep: geel-bruine gebakken klinker, halfsteensverband
  rijklinker: { pave: 'keper', color: '#7a5a49' },        // rijbaan: bruinrode klinkers 20 × 10 in keperverband (45°); kleur = KEPER-paletmidden (ground.js PAVE_MEAN): ongetint
  rijklinker90: { pave: 'keper', color: '#7a5a49', across: true }, // idem, visgraat 90° gedraaid: de rug dwars op de rijrichting (Groningse woonstraten)
  keperGeel: { pave: 'keper', color: '#a68e6e' },         // geel-bruine gebakken klinkers in keperverband (A-Kerkhof)
  keperGeel90: { pave: 'keper', color: '#a68e6e', across: true },
  fietsklinker: { pave: 'baksteen', color: '#88493d' },   // rode klinkers op een vrijliggend fietspad
  betonsteenDonker: { pave: 'baksteen', color: '#78736c' }, // Ossenmarkt: grijze betonstraatstenen, donkerder dan `betonsteen` (plein oogde lichter dan op de foto)
  betonsteen: { pave: 'baksteen', color: '#8f8a82' },     // warmgrijze betonstraatstenen (buiten de binnenstad)
  tegel: { pave: 'tegel', color: '#978f85' },             // warmgrijze stoeptegels 30 × 30 (buiten de binnenstad)
  grind: { pave: 'korrel', color: '#968a73' },            // halfverharding: grind/zand (buiten de binnenstad)
  zand: { pave: 'korrel', color: '#cdb88e' },             // zandstrand (BGT onbegroeid terreindeel 'zand': Hoornseplas)
  kinderkopjes: { pave: 'cobble', color: '#ffffff' },     // alleen waar het echt kinderkopjes zijn (rijen langs de straat)
  kinderkopjesGrijs: { pave: 'cobble', color: '#7e8286' }, // grijze granietkeien (Hoge der A: rijbaan en kadestrook, Mapillary 2018-09-04)
  kinderkopjesWaaier: { pave: 'waaier', color: '#ffffff' }, // kinderkopjes in boogverband (pleinen: Vismarkt)
  winkel: { pave: 'winkel', color: '#ffffff' },           // gele winkelklinker met blauwgrijze banden
  visgraat: { pave: 'visgraat', color: '#ffffff' },       // Grote Markt: bruinrode/grijsrode klinkers
  // Straatdek per straat (docs/straatdek.md): zelfde texturen, doelkleur uit foto's (Mapillary 2018-2024)
  keperBrugstraat: { pave: 'keper', color: '#b39463' },  // Brugstraat: goudgele klinkers in keperverband (rijbaan, Mapillary 2020)
  klinkerBrugstraat: { pave: 'baksteen', color: '#ad9060' }, // Brugstraat: dezelfde klinker in strekverband (stoepzones)
  klinkerGranietRoze: { pave: 'baksteen', color: '#8b7c77' }, // A-brug: roze-grijze granietachtige blokken in strekverband op het kruisingsvlak voor de brug (Mapillary 1598305463698145, 2020-03-20)
  keienBruin: { pave: 'cobble', color: '#b89d92' },      // Hardewikerstraat: warm roodbruine kinderkopjes (Mapillary 2018-09-04)
  kinderkopjesTaupe: { pave: 'cobble', color: '#8e847b' }, // Butjesstraat (plak 1): warmgrijze kinderkopjes in de smalle rijbaan (Commons LG-Groningen- 182, 2013; Insulinde 2016)
  klinkerOranje: { pave: 'baksteen', color: '#a67858' },  // Vismarkt: oranje-bruine klinkers in strekverband
  klinkerWarm: { pave: 'baksteen', color: '#a37c5f' },    // Oosterstraat, Oude Ebbingestraat, Herestraat-zuid: roodbruin-oranje stoepklinker (roder dan de geel-bruine baksteen)
  klinkerOker: { pave: 'baksteen', color: '#b08c64' },    // Oosterstraat-zuid (plak 1): lichte oker-oranje klinkers, geler en lichter dan klinkerWarm (Mapillary 2020-06/07)
  klinkerZand: { pave: 'baksteen', color: '#b98e5c' },    // Folkingestraat (plak 1): oranje-zandkleurige klinkers (Mapillary 2020-06/07), rijbaan en stoep één vlak
  tegelGrijs: { pave: 'tegel', color: '#767b80' },        // Spilsluizen (plak 1): lichtgrijze, licht blauwige betontegels met granieten band (Mapillary 491892362088051, 2020-06); koeler dan `tegel`
  tegelAntraciet: { pave: 'tegel', color: '#55575a' },   // Nieuwe Kijk in 't Jatstraat (plak 1): grote donkere antraciet-grijze betontegels (Mapillary 135041678569353, 2018-09-04)
  betonDonker: { pave: 'baksteen', color: '#6b6761' },   // Haddingestraat (plak 1): antraciet-bruingrijze betonklinkers 30 × 20 in halfsteensverband (Mapillary 2018-09-04)
  klinkerBruin: { pave: 'baksteen', color: '#937d6b' },   // Poelestraat: bruin-beige klinkers, strekverband (Mapillary 323720205932605, 2018-09-04)
  klinkerBruin90: { pave: 'baksteen', color: '#937d6b', across: true }, // idem, lange kant dwars op de straat (Poelestraat; vlakken met het frame langs de straat)
  klinkerOssenmarkt: { pave: 'baksteen', color: '#665b53' }, // Ossenmarkt: donker grijsbruin, paarsbruin verweerd (Commons 2011), donkerder dan klinkerDonker
  klinkerDonker: { pave: 'baksteen', color: '#86705e' },  // Peperstraat: warm donkerbruin, verweerd (Mapillary 2018: zonkant ~#9a8466, schaduwkant ~#6b5a4d)
  klinkerRoodroze: { pave: 'baksteen', color: '#8f665a' }, // Waagplein: rood-roze klinkers met lichtgrijze natuursteenstroken
  keperZalm: { pave: 'keper', color: '#a07a64' },         // Guldenstraat, stoep: warmer zalmbruin keperverband naast de taupe rijbaan (Mapillary 4425167770849870, 2020)
  keperVisser: { pave: 'keper', color: '#b8955a' },       // Visserstraat: oker-gele klinkers in keperverband (rijbaan, Mapillary 2020-03)
  klinkerVisser: { pave: 'baksteen', color: '#b8955a' },  // Visserstraat: dezelfde klinker in strekverband (stoepzones)
  keperAstraat: { pave: 'keper', color: '#a88358' },     // Astraat (plak 1): grijs-oranjebruine klinkers in visgraat (rijbaan, Mapillary 2020-06, 2024-07)
  klinkerAstraat: { pave: 'baksteen', color: '#b8914e' }, // Astraat (plak 1): oker-gele klinkers in strekverband (stoepzones langs de gevels)
  keperWesterkade: { pave: 'keper', color: '#86594c' },   // Westerkade/Westerhaven (plak 1): roodbruine gebakken klinkers in keperverband, plein en stoep één vlak (Mapillary 1764915430688222, 2024-02-06)
  keperTaupe: { pave: 'keper', color: '#90827a' },        // Guldenstraat: lichte taupe visgraat, rijbaan en stoep op één niveau
  klinkerPaarsGrijs: { pave: 'baksteen', color: '#847e8c' }, // Kleine Leliestraat (plak 1): grijs-paarse klinkers in strekverband, gevel tot gevel (Commons 2017, Kleine Leliestraat 5)
  keperRodeweeshuis: { pave: 'keper', color: '#a68c78' },  // Rodeweeshuisstraat (plak 1): zandbeige/roze klinkers in visgraat (Mapillary 2020-04..06)
  klinkerRodeweeshuis: { pave: 'baksteen', color: '#b29678' }, // Rodeweeshuisstraat: dezelfde klinker in strekverband op de stoep, granieten band ertussen
  keperHavenstraat: { pave: 'keper', color: '#6f655e' },  // Havenstraat (plak 1): donkere grijsbruine klinkers in visgraat (Commons 2010 Havenstraat 3; RCE 1980)
});

/** Randhelling (lib/inritten.js) met een bestratingsmateriaal? Die gaat in de bestratingsmesh (textuur, ground.js), de rest in de bandenmesh (roadDetails.js). */
export const isPavedRamp = (r) => r.kind === 'edge' && !!SURFACE_MATERIALS[r.mat]?.pave;

/** Verharde klassen per rol. */
export const CARRIAGE = new Set(['asfalt', 'rijklinker']);
export const CYCLE_CLASSES = new Set(['fietspad', 'fietsklinker']);
export const SIDE_CLASSES = new Set(['trottoir', 'voetgangers', 'verhard']);
export const PARKING = 'parkeren';

/** Laag (layers.js) per grondklasse: rijbaan en parkeervlak ROAD, fietspad CYCLE, stoep PED, de rest GREEN. */
export function layerOf(cls) {
  if (CARRIAGE.has(cls) || cls === PARKING) return 'ROAD';
  if (CYCLE_CLASSES.has(cls)) return 'CYCLE';
  if (SIDE_CLASSES.has(cls)) return 'PED';
  return 'GREEN';
}

/** Verhoogde stoep: stoepklasse, niet op één niveau (winkelstraat/profiel `vlak`) en niet in een OSM-plein. */
export const raisedSide = (cls, { flat = false, plaza = false } = {}) => SIDE_CLASSES.has(cls) && !flat && !plaza;
/** Ligt dit grondvlak verhoogd (layer SIDEWALK, zie applyGroundProfiles)? */
export const isRaised = (it) => it?.layer === 'SIDEWALK';

const COBBLE_OSM = new Set(['sett', 'cobblestone', 'unhewn_cobblestone']);
/** Materialen van straten en pleinen op één niveau (geen trottoirband ertussen). */
const FLAT_MATS = new Set(['keperBrugstraat', 'klinkerBrugstraat', 'winkel', 'visgraat', 'kinderkopjes', 'kinderkopjesGrijs', 'kinderkopjesTaupe', 'kinderkopjesWaaier']);

/** Rijbaan/parkeervlak met open verharding → materiaal uit het fysiek voorkomen (binnenstad: geen betonstenen). */
function carriageFromSurf(surf, centre = false) {
  if (surf === 'asfalt' || surf === 'gesloten verharding') return 'asfalt';
  if (!centre && (surf === 'betonstraatstenen' || surf === 'beton element' || surf === 'cementbeton' || surf === 'tegels')) return 'betonsteen';
  return 'rijklinker'; // gebakken klinkers, sierbestrating, open verharding, onbekend
}

/** Stoep/voetgangersgebied/overige verharding → materiaal uit het fysiek voorkomen (binnenstad: altijd baksteen). */
function sideFromSurf(surf, centre) {
  if (surf === 'kunststof') return null; // sportveld e.d.: effen slotkleur
  if (centre) return 'baksteen';
  if (surf === 'asfalt') return 'asfalt';
  if (surf === 'betonstraatstenen') return 'betonsteen';
  if (surf === 'tegels' || surf === 'beton element' || surf === 'cementbeton' || surf === 'gesloten verharding') return 'tegel';
  return 'baksteen'; // gebakken klinkers, sierbestrating, open verharding
}

/**
 * Erf in de binnenstad (binnenterreinen, tuinen, achterpaden): niet overal baksteen. Per vlak een vaste keuze uit
 * `seed` (0..1): ongeveer een derde tuin (null = groen/erfkleur), een derde terrastegels, de rest baksteen.
 */
export function yardCentre(seed) {
  return seed < 0.34 ? null : seed < 0.68 ? 'tegel' : 'baksteen';
}

/** Klassen zonder eigen straatrol die toch bestraat worden: erf (binnenterrein) en halfverharding. */
export const YARD_CLASSES = new Set(['erf', 'halfverhard']);

/**
 * Materiaalsleutel (SURFACE_MATERIALS) voor een grondvlak, of null (niet-verharde klasse: slotkleur van
 * groundMaterials.js). `surf` = (overheersend) fysiek voorkomen, `profile` = straatprofiel of null; per straat
 * (OSM): `cobble` = kinderkopjes (surface=sett/cobblestone; alleen buiten de binnenstad, daarbinnen beslist het
 * profiel), `shop` = winkelstraat (voetgangersgebied in de binnenstad), `centre` = binnen de diepenring.
 */
export function materialFor(cls, { surf = '', ownSurf = null, profile = null, cobble = false, shop = false, centre = false, seed = null, alongAsphalt = false } = {}) {
  if (CARRIAGE.has(cls)) {
    if (profile?.rijbaan) return profile.rijbaan;
    if (cls === 'rijklinker' && profile?.rijklinker) return profile.rijklinker; // alleen de klinkerrijbaan (busbaan), het asfalt blijft
    if (cls === 'asfalt') return 'asfalt';
    if (cobble && !centre) return 'kinderkopjes';
    if (shop) return 'winkel';
    return carriageFromSurf(surf, centre);
  }
  if (CYCLE_CLASSES.has(cls)) {
    if (profile?.fietspad) return profile.fietspad;
    if (cls === 'fietspad') return !centre && (surf === 'cementbeton' || surf === 'beton element') ? 'betonsteen' : 'fietspad';
    return 'fietsklinker';
  }
  if (cls === PARKING) {
    if (profile?.parkeren) return profile.parkeren;
    if (profile?.stoep && profile.vlak) return profile.stoep;
    return carriageFromSurf(surf, centre);
  }
  if (SIDE_CLASSES.has(cls)) {
    if (alongAsphalt && profile?.stoepLangsAsfalt) return profile.stoepLangsAsfalt;
    // eigen fysiek voorkomen van dit vlak (niet het overheersende van de straat): kadestrook in sierbestrating
    if (profile?.stoepSier && (ownSurf ?? surf) === 'sierbestrating') return profile.stoepSier;
    if (profile?.stoep) return profile.stoep;
    if (shop) return 'winkel';
    return sideFromSurf(surf, centre);
  }
  if (YARD_CLASSES.has(cls)) {
    if (profile?.erf) return profile.erf;
    if (centre) return cls === 'erf' && seed !== null ? yardCentre(seed) : 'baksteen';
    if (cls === 'halfverhard' && surf === 'strand en strandwal') return 'zand'; // BGT-strand (Hoornseplas); los 'zand' blijft grind
    return cls === 'erf' ? 'tegel' : 'grind';
  }
  return null;
}

/**
 * Grenst dit (stoep)vlak aan een van de asfaltvlakken? `ring` = buitenring van het vlak, `asphalt` = [{ ring, box }]
 * (box = bboxOf(ring)). Een hoekpunt van het vlak dat binnen `tol` m van een rand van een asfaltring ligt telt als
 * grens (BGT-vlakken sluiten op elkaar aan). Voor straatprofielen met `stoepLangsAsfalt`: een winkelstraat die verderop
 * een asfaltrijbaan met verhoogde stoep heeft (Herestraat-zuid).
 */
export function touchesAsphalt(ring, asphalt, tol = 0.6) {
  for (const [x, z] of ring) {
    for (const a of asphalt) {
      const b = a.box;
      if (x < b.minX - tol || x > b.maxX + tol || z < b.minZ - tol || z > b.maxZ + tol) continue;
      const r = a.ring;
      for (let i = 0; i + 1 < r.length; i++) if (distToSegment([x, z], r[i], r[i + 1]) <= tol) return true;
    }
  }
  return false;
}

/**
 * Hooguit twee bestratingsmaterialen per straat (stoep + rijbaan): `cands` = [{ group: 'stoep'|'rijbaan', mat, area }]
 * van de vlakken van één straat. Geeft de toegestane set: het overheersende materiaal (naar oppervlak) van de stoep en
 * dat van de rijbaan (inclusief parkeervlakken); zijn die gelijk, dan ook het volgende materiaal van de straat.
 */
export function allowedPair(cands) {
  const dom = (g) => {
    const m = new Map();
    for (const c of cands) if (c.mat && (!g || c.group === g)) m.set(c.mat, (m.get(c.mat) ?? 0) + c.area);
    return [...m].sort((p, q) => q[1] - p[1]).map(([k]) => k);
  };
  const S = dom('stoep')[0], R = dom('rijbaan')[0];
  const set = new Set([S, R].filter(Boolean));
  if (set.size < 2) for (const k of dom(null)) { if (set.size >= 2) break; set.add(k); }
  return { stoep: S ?? R, rijbaan: R ?? S, set };
}

const ringArea = (r) => Math.abs(area2(r)) / 2;
/** Rol voor het overheersende fysiek voorkomen per straat: trottoir, voetgangersgebied en overige verharding delen er één. */
export const roleOf = (cls) => (SIDE_CLASSES.has(cls) ? 'stoep' : cls);

/**
 * Index van benoemde OSM-straten (segmenten) voor "welke straat ligt hier": nearest(x, z, maxD) →
 * { road, a, b, d } of null. Alleen rijwegen en voetgangersstraten met een naam.
 */
export function createStreetIndex(roads, cell = 32) {
  const cells = new Map();
  const key = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
  for (const r of roads ?? []) {
    if (!r.name || (r.group !== 'road' && r.group !== 'pedestrian')) continue;
    for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i], b = r.points[i + 1], seg = { road: r, a, b };
      for (let cx = Math.floor(Math.min(a[0], b[0]) / cell); cx <= Math.floor(Math.max(a[0], b[0]) / cell); cx++) {
        for (let cz = Math.floor(Math.min(a[1], b[1]) / cell); cz <= Math.floor(Math.max(a[1], b[1]) / cell); cz++) {
          const k = key(cx, cz), l = cells.get(k);
          if (l) l.push(seg); else cells.set(k, [seg]);
        }
      }
    }
  }
  return function nearest(x, z, maxD = 12) {
    let best = null, bd = maxD;
    const r = Math.ceil(maxD / cell);
    const cx0 = Math.floor(x / cell), cz0 = Math.floor(z / cell);
    for (let cx = cx0 - r; cx <= cx0 + r; cx++) {
      for (let cz = cz0 - r; cz <= cz0 + r; cz++) {
        for (const s of cells.get(key(cx, cz)) ?? []) {
          const d = distToSegment([x, z], s.a, s.b);
          // voorkeur voor rijwegen boven voetgangersstroken op (bijna) gelijke afstand
          const dd = d + (s.road.group === 'pedestrian' ? 0.5 : 0);
          if (dd < bd) { bd = dd; best = { ...s, d }; }
        }
      }
    }
    return best;
  };
}

/** Vaste pseudo-toevalswaarde 0..1 uit een punt (afgerond op 0,5 m): keuze per erfvlak. */
function yardSeed([x, z]) {
  const h = Math.sin(Math.round(x * 2) * 12.9898 + Math.round(z * 2) * 78.233) * 43758.5453;
  return h - Math.floor(h);
}

/**
 * Rijsporen en rijstroken van asfalt (groundPaving.js asphaltShade) tellen vanaf v = 0 in het straatframe, dus vanaf
 * de OSM-as. Op eenrichtingswegen en brede wegen ligt die as niet midden op het wegdek (parkeerstrook, fietsstrook,
 * twee rijbanen als twee wegen): het frame schuift daarom naar het midden van het rijbaanvlak (dwars gemeten). Dat midden
 * is altijd een stroken-midden of een stroken-rand, en het patroon past op allebei. Alleen voor langwerpige vlakken
 * (kruispuntvlekken hebben geen vaste rijrichting).
 */
function centreFrame(it) {
  const f = it.frame, ring = it.rings[0];
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x, z] of ring) {
    const u = x * f[0] + z * f[1], v = (z - f[3]) * f[0] - (x - f[2]) * f[1];
    if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
  }
  if (u1 - u0 < 2.5 * (v1 - v0)) return;
  const mid = (v0 + v1) / 2; // v = (p − o)·n met n = (−dz, dx): o' = o + mid·n geeft v' = v − mid
  it.frame = [f[0], f[1], f[2] - mid * f[1], f[3] + mid * f[0]];
}

/** Straatframe [dx, dz, ox, oz]: eenheidsrichting langs de as en een punt op de as (uv: u = p·d, v = (p − o)·n). */
function frameOf(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l, a[0], a[1]];
}


/**
 * Raster van de segmenten van OSM-rijwegen (group 'road'): crosses(ring, bbox) = loopt er een rijweg over of in
 * dit vlak (segment snijdt een rand, of een eindpunt ligt erin). Exact, dus ook smalle zebra's/opritten die de
 * bemonstering van de as om de 2 m mist.
 */
export function createRoadCrossing(roads, cell = 32) {
  const cells = new Map();
  const key = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
  for (const r of roads ?? []) {
    if (r.group !== 'road') continue;
    for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i], b = r.points[i + 1], seg = [a, b];
      for (let cx = Math.floor(Math.min(a[0], b[0]) / cell); cx <= Math.floor(Math.max(a[0], b[0]) / cell); cx++) {
        for (let cz = Math.floor(Math.min(a[1], b[1]) / cell); cz <= Math.floor(Math.max(a[1], b[1]) / cell); cz++) {
          const k = key(cx, cz), l = cells.get(k);
          if (l) l.push(seg); else cells.set(k, [seg]);
        }
      }
    }
  }
  return function crosses(ring, b = bboxOf(ring)) {
    const seen = new Set();
    for (let cx = Math.floor(b.minX / cell); cx <= Math.floor(b.maxX / cell); cx++) {
      for (let cz = Math.floor(b.minZ / cell); cz <= Math.floor(b.maxZ / cell); cz++) {
        for (const seg of cells.get(key(cx, cz)) ?? []) {
          if (seen.has(seg)) continue;
          seen.add(seg);
          const [p, q] = seg;
          if (Math.max(p[0], q[0]) < b.minX || Math.min(p[0], q[0]) > b.maxX || Math.max(p[1], q[1]) < b.minZ || Math.min(p[1], q[1]) > b.maxZ) continue;
          if (pointInPolygon(p, ring) || pointInPolygon(q, ring)) return true;
          for (let i = 0; i < ring.length; i++) if (segmentsIntersect(p, q, ring[i], ring[(i + 1) % ring.length])) return true;
        }
      }
    }
    return false;
  };
}

/** Smalle strook (gemiddelde breedte < 3 m) met rijbaan aan twee tegenover elkaar liggende zijden (zebra, dwarsstrook). */
export function betweenCarriageways(ring, carriageAt, { maxWidth = 3, probe = 0.6 } = {}) {
  let per = 0;
  const n = ring.length;
  let a2 = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    per += Math.hypot(b[0] - a[0], b[1] - a[1]);
    a2 += a[0] * b[1] - b[0] * a[1];
  }
  const w = per ? (2 * Math.abs(a2 / 2)) / per : 0;
  if (!per || w >= maxWidth) return false;
  const sgn = a2 > 0 ? 1 : -1;
  const hits = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < Math.max(1, 1.5 * w)) continue; // alleen de lange zijden (niet de kopse kanten tussen twee opritten)
    const nx = (sgn * dz) / l, nz = (-sgn * dx) / l; // uitwaarts (voor beide windrichtingen: getest in groundSurface.test)
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (carriageAt(mx + nx * probe, mz + nz * probe)) hits.push([nx, nz]);
  }
  for (let i = 0; i < hits.length; i++) for (let j = i + 1; j < hits.length; j++) if (hits[i][0] * hits[j][0] + hits[i][1] * hits[j][1] < -0.3) return true;
  return false;
}

/**
 * Annoteert city in place (vóór initSurface en buildWorld; na applyPaving):
 *  - per grondvlak: `street` (naam), `mat` (SURFACE_MATERIALS-sleutel of null), `layer` (layers.js-naam),
 *    `frame` ([dx, dz, ox, oz] voor de bestrating-uv) en `flat` (geen trottoirband: straat op één niveau);
 *  - per OSM-weg: `drawRuns` (polylijnen die nog getekend worden: alleen waar geen BGT ligt of op een oprit;
 *    [] = helemaal door de BGT vervangen);
 *  - per OSM-plein: `hidden` als de BGT het (grotendeels) dekt.
 * `lifted(x, z)` = ligt het punt op een brugoprit (daar ligt de BGT onder de grondlap van terrain.js).
 * Geeft { index, replaced(x, z) (= hier tekent de BGT), stats }.
 */
export function applyGroundProfiles(city, { inRing = inDiepenring, lifted = () => false } = {}) {
  const items = city.ground ?? [];
  const specks = absorbRoadSpecks(items); // losse stoepvlakjes midden op de rijbaan (BGT-artefact) → asfalt
  const stats = { specks, islands: 0, islandsCut: 0, items: items.length, named: 0, profiled: 0, unified: 0, hiddenRoads: 0, partialRoads: 0, hiddenPlazas: 0, raised: 0, unraisedCrossing: 0 };
  let index = createGroundIndex(items); // na het snijden van eilanden bij oversteken opnieuw opgebouwd
  if (!items.length) return { index, replaced: () => false, stats };
  const nearest = createStreetIndex(city.roads);
  const plazas = (city.plazas ?? []).filter((p) => p.name && p.polygon?.length >= 3).map((p) => ({ p, b: bboxOf(p.polygon) }));
  const anyPlaza = (city.plazas ?? []).filter((p) => p.polygon?.length >= 3).map((p) => ({ p, b: bboxOf(p.polygon) }));
  const inPlaza = ([x, z]) => anyPlaza.some(({ p, b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && pointInPolygon([x, z], p.polygon));
  const plazaAt = ([x, z]) => plazas.find(({ p, b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && pointInPolygon([x, z], p.polygon))?.p;
  const visAngle = new Map(plazas.filter(({ p }) => VISGRAAT_NAMES.has(p.name)).map(({ p }) => [p.name, p.pavingAngle ?? polygonAxis(p.polygon)]));

  // per straatnaam (OSM-lengte): kinderkopjes (surface=sett/cobblestone), binnenstad, winkelstraat (voetgangersgebied)
  const streets = new Map();
  for (const r of city.roads ?? []) {
    if (!r.name || (r.group !== 'road' && r.group !== 'pedestrian') || r.points.length < 2) continue;
    let st = streets.get(r.name);
    if (!st) streets.set(r.name, (st = { len: 0, cobble: 0, centre: 0, shop: 0, road: r }));
    for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i], b = r.points[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      st.len += l;
      if (COBBLE_OSM.has(r.surface)) st.cobble += l;
      if (inRing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) st.centre += l;
      if (r.group === 'pedestrian' && (r.kind === 'pedestrian' || r.kind === 'living_street')) st.shop += l;
    }
  }
  const streetCtx = (name) => {
    const st = streets.get(name);
    if (!st || !st.len) return null;
    return { cobble: st.cobble > st.len / 2, centre: st.centre > st.len / 2, shop: st.shop > st.len / 2 };
  };

  // pas 1: straat en frame per vlak; oppervlak per (straat, rol, fysiek voorkomen)
  const tally = new Map();
  const inPlazaSet = new Set(); // stoepvlakken in een OSM-plein: blijven op één niveau (geen verhoogde stoep)
  const overrides = new Map(); // vlak → regel uit GROUND_OVERRIDES
  const ctx = new Map(); // vlak → straatcontext voor materialFor (los van de vlakken: tijdelijke velden maken ze traag)
  for (const it of items) {
    const ring = it.rings[0];
    const ip = interiorPoint(ring);
    const plaza = plazaAt(ip);
    const near = nearest(ip[0], ip[1], 12) ?? nearest(ip[0], ip[1], 30); // brede straten/pleinen: verder zoeken
    it.street = plaza?.name ?? near?.road.name ?? null;
    it.layer = layerOf(it.cls);
    const ov = groundOverrideFor(it.cls, ring); // override per vlak (streetProfiles.GROUND_OVERRIDES)
    if (ov) { it.override = ov.naam; overrides.set(it, ov); if (ov.layer) it.layer = ov.layer; }
    if (plaza && visAngle.has(plaza.name)) { const t = visAngle.get(plaza.name); it.frame = [Math.cos(t), Math.sin(t), 0, 0]; }
    else if (near) it.frame = frameOf(near.a, near.b);
    else it.frame = null;
    const sc = streetCtx(it.street);
    if (SIDE_CLASSES.has(it.cls) && (plaza || inPlaza(ip))) inPlazaSet.add(it);
    ctx.set(it, sc
      ? { cobble: sc.cobble, shop: sc.shop && sc.centre, centre: sc.centre }
      : { cobble: COBBLE_OSM.has(near?.road.surface), shop: false, centre: inRing(ip[0], ip[1]) });
    ctx.get(it).seed = yardSeed(ip);
    if (it.street) {
      stats.named++;
      const k = `${it.street}|${roleOf(it.cls)}`;
      let m = tally.get(k);
      if (!m) tally.set(k, (m = new Map()));
      m.set(it.surf ?? '', (m.get(it.surf ?? '') ?? 0) + ringArea(ring));
    }
  }
  const dominant = new Map();
  for (const [k, m] of tally) {
    let best = '', ba = -1;
    for (const [s, a] of m) if (a > ba) { ba = a; best = s; }
    dominant.set(k, best);
  }
  // pas 2: materiaal
  const perStreet = new Map(); // straat → [{ group, mat, area, it }] (stoep en rijbaan/parkeervlak)
  // straatprofiel met `stoepLangsAsfalt`: asfaltvlakken van die straat (voor touchesAsphalt)
  const asphaltOf = new Map();
  for (const it of items) {
    if (it.cls !== 'asfalt' || !it.street || !profileFor(it.street)?.stoepLangsAsfalt) continue;
    let l = asphaltOf.get(it.street);
    if (!l) asphaltOf.set(it.street, (l = []));
    l.push({ ring: it.rings[0], box: bboxOf(it.rings[0]) });
  }
  const alongRoad = new Set(); // stoepvlakken die aan asfalt grenzen: eigen materiaal, verhoogd, buiten de twee-materialenregel
  for (const it of items) {
    const profile = profileFor(it.street);
    if (profile) stats.profiled++;
    const surf = it.street ? dominant.get(`${it.street}|${roleOf(it.cls)}`) ?? it.surf : it.surf;
    const along = !!profile?.stoepLangsAsfalt && SIDE_CLASSES.has(it.cls) && touchesAsphalt(it.rings[0], asphaltOf.get(it.street) ?? []);
    if (along) alongRoad.add(it);
    it.mat = materialFor(it.cls, { surf: surf ?? '', ownSurf: it.surf ?? null, profile, ...ctx.get(it), alongAsphalt: along });
    if (overrides.get(it)?.mat) it.mat = overrides.get(it).mat;
    const group = SIDE_CLASSES.has(it.cls) ? 'stoep' : CARRIAGE.has(it.cls) || it.cls === PARKING ? 'rijbaan' : null;
    if (group && it.street && it.mat && !along && !overrides.get(it)?.mat && !(it.cls === PARKING && profile?.parkeren)) { // profiel `parkeren`: eigen materiaal, buiten de twee-materialenregel
      let l = perStreet.get(it.street);
      if (!l) perStreet.set(it.street, (l = []));
      l.push({ group, mat: it.mat, area: ringArea(it.rings[0]), it });
    }
  }
  // hooguit twee bestratingsmaterialen per straat: een derde (parkeervlak in betonsteen naast asfalt, losse klinkerstrook)
  // krijgt het overheersende materiaal van zijn groep (stoep of rijbaan)
  for (const cands of perStreet.values()) {
    const pair = allowedPair(cands);
    for (const c of cands) if (!pair.set.has(c.mat)) { c.it.mat = pair[c.group]; stats.unified = (stats.unified ?? 0) + 1; }
  }
  for (const it of items) {
    const profile = profileFor(it.street);
    it.flat = !alongRoad.has(it) && (FLAT_MATS.has(it.mat) || (!!profile?.vlak && it.mat !== 'asfalt'));
    if (it.mat && SURFACE_MATERIALS[it.mat]?.across && it.frame) it.frame = [-it.frame[1], it.frame[0], it.frame[2], it.frame[3]];
    if (it.mat === 'asfalt' && CARRIAGE.has(it.cls) && it.frame) centreFrame(it);
  }

  // OSM-stroken en -pleinen: alleen nog waar geen BGT ligt
  const replaced = (x, z) => index.covered(x, z) && !lifted(x, z); // hier tekent de BGT
  const inPlay = ([x, z]) => !city.playArea || pointInPolygon([x, z], city.playArea);
  // stoepvlakken waar een OSM-rijweg overheen loopt (gedeelde ruimte, busbaan, erf als 'verhard'/'trottoir'): berijdbaar,
  // dus niet verhoogd. Meegenomen in dezelfde bemonstering als drawRuns (geen extra opzoekwerk).
  const driven = new Set();
  const replacedDriven = (x, z) => {
    const it = index.at(x, z);
    if (it && SIDE_CLASSES.has(it.cls)) driven.add(it);
    return it !== null && !lifted(x, z);
  };
  for (const r of city.roads ?? []) {
    if (r.group !== 'road' && r.group !== 'pedestrian' && r.group !== 'cycleway') continue;
    r.drawRuns = uncoveredRuns(r.points, r.group === 'road' ? replacedDriven : replaced, { step: 2, pad: 1 });
    // een overgebleven stuk (brug, doorgang, oprit) krijgt het BGT-materiaal van waar de strook op aansluit
    r.runFill = r.drawRuns.map((line) => neighbourAt(index, line, r.name ?? null) ?? plainFill(r, line, inRing, inPlay));
    if (!r.drawRuns.length) stats.hiddenRoads++;
    else if (r.drawRuns.length !== 1 || r.drawRuns[0] !== r.points) stats.partialRoads++;
  }
  // verhoogde stoep (layers.js SIDEWALK): stoepklasse langs de straat, niet op één niveau, niet in een plein, niet bereden
  // Een vlak waar een OSM-rijweg doorheen loopt (exacte snijding, niet alleen bemonsterd) of dat smal tussen twee
  // rijbaandelen ligt (zebra, oprit, dwarsstrook) blijft op rijbaan-/stoephoogte: anders een drempel van 11 cm.
  const crosses = createRoadCrossing(city.roads);
  const carriageAt = (x, z) => { const o = index.at(x, z); return !!o && CARRIAGE.has(o.cls); };
  // Verkeerseilanden en middenbermen (lib/eilanden.js): fysiek eiland tussen rijbanen ligt ook smal (< 3 m) en ook groen verhoogd;
  // een geschilderde scheiding (vlak zonder eilandfunctie) blijft plat, net als wat bereden of in een plein ligt.
  for (const it of items) {
    if (it.flat || inPlazaSet.has(it) || driven.has(it) || it.layer === 'ROAD') continue;
    if (!isTrafficIsland(it, carriageAt) || crosses(it.rings[0])) continue;
    it.layer = 'SIDEWALK'; it.island = true; stats.raised++; stats.islands++;
  }
  for (const it of items) {
    if (it.island || !raisedSide(it.cls, { flat: it.flat, plaza: inPlazaSet.has(it) || driven.has(it) })) continue;
    const ring = it.rings[0];
    if (crosses(ring) || betweenCarriageways(ring, carriageAt)) {
      // smalle voetpad-vluchtheuvel zonder oversteek erdoor: verhoogd met band, zoals een verkeerseiland
      if (!crosses(ring) && isRefuge(it, city.markings)) { it.layer = 'SIDEWALK'; it.island = true; stats.raised++; stats.islands++; stats.refuges = (stats.refuges ?? 0) + 1; continue; }
      stats.unraisedCrossing++; continue;
    }
    it.layer = 'SIDEWALK'; stats.raised++;
  }
  // doorsteek op rijbaanhoogte waar een oversteek het eiland kruist
  stats.islandsCut = cutIslandsAtCrossings(items, city.markings, (it) => it.island === true);
  if (stats.islandsCut) index = createGroundIndex(items);
  for (const p of city.plazas ?? []) {
    if (!p.polygon || p.polygon.length < 3) continue;
    p.hidden = coveredFraction(p.polygon, replaced, 2, 150) >= 0.6;
    if (p.hidden) stats.hiddenPlazas++;
  }
  return { index, replaced, stats };
}

/**
 * BGT-vlak (met materiaal) waar een overgebleven strookstuk op aansluit: op de as net voorbij een van de uiteinden
 * (1,5 / 3 / 5 m), eerst het begin, dan het eind. Null als er geen is.
 */
export function neighbourAt(index, line, street = null) {
  const ends = [[line[0], line[1]], [line[line.length - 1], line[line.length - 2]]];
  // buur met dezelfde straatnaam gaat voor (Trompkade naast Trompsingel: geen asfalt over BGT-klinker)
  for (const same of street ? [true, false] : [false]) {
    for (const d of [1.5, 3, 5]) {
      for (const [p, q] of ends) {
        const dx = p[0] - q[0], dz = p[1] - q[1], l = Math.hypot(dx, dz) || 1;
        const it = index.at(p[0] + (dx / l) * d, p[1] + (dz / l) * d);
        if (it?.mat && (!same || it.street === street)) return it;
      }
    }
  }
  return null;
}

/** OSM-voetpaden die world.js als kinderkopjes/winkel/visgraat tekent (zelfde regel als world.js `textured`). */
const TEXTURED_OSM = new Set(['sett', 'cobblestone', 'paving_stones']);

/**
 * Vulmateriaal voor een effen OSM-voetpad- of fietspadstuk zonder BGT-buur in het speelgebied (anders een effen beige of
 * rode strook): baksteen in de binnenstad, tegels daarbuiten, (rood) asfalt op een fietspad. Rijwegen niet (die
 * houden hun OSM-banden, roadDetails.js), en ook niet de getextureerde OSM-stroken. Null = OSM-strook blijft.
 */
export function plainFill(r, line, inRing = inDiepenring, inPlay = () => true) {
  if (r.group !== 'pedestrian' && r.group !== 'cycleway') return null;
  if (r.group === 'pedestrian' && (r.paving || TEXTURED_OSM.has(r.surface))) return null;
  if (line.length < 2) return null;
  const i = Math.floor((line.length - 2) / 2), mid = [(line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2];
  if (!inPlay(mid)) return null;
  const mat = r.group === 'cycleway' ? (r.red ? 'fietspad' : 'asfalt') : inRing(mid[0], mid[1]) ? 'baksteen' : 'tegel';
  const cls = r.group === 'cycleway' ? 'fietspad' : 'trottoir';
  return { cls, surf: '', fn: '', mat, frame: frameOf(line[0], line[1]), street: r.name ?? null, layer: GROUP_LAYER[r.group], synthetic: true };
}

const GROUP_LAYER = { road: 'ROAD', pedestrian: 'PED', cycleway: 'CYCLE' };

/**
 * Vulvlakken voor de overgebleven OSM-strookstukken met een BGT-buur (r.drawRuns/r.runFill), met materiaal, klasse en
 * uv-frame van de buur, op de hoogte van de OSM-laag. Zo loopt het BGT-materiaal door over bruggen, doorgangen en
 * opritten. Per segment cellen van ≤ `cell` m lang en een kwart strookbreedte breed; met `replaced(x, z)` vallen de
 * cellen weg waarvan het midden al door de BGT getekend wordt (zijkanten van een strook op een brughoofd), zodat er
 * nooit twee materialen op dezelfde plek liggen. Per knik een achthoek (als die niet op BGT valt).
 */
export function fillStripItems(roads, { replaced = () => false, cell = 1 } = {}) {
  const out = [];
  for (const r of roads ?? []) {
    if (!r.drawRuns?.length || !r.runFill) continue;
    const hw = r.width / 2, layer = GROUP_LAYER[r.group] ?? 'ROAD';
    r.drawRuns.forEach((line, k) => {
      const nb = r.runFill[k];
      if (!nb) return;
      const base = { cls: nb.cls, surf: nb.surf, fn: nb.fn, mat: nb.mat, frame: nb.frame, layer, street: nb.street, fill: true };
      for (let i = 0; i + 1 < line.length; i++) {
        const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az);
        if (l < 0.01) continue;
        const ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz, nz = ux;
        const na = Math.max(1, Math.ceil(l / cell)), nc = 4;
        for (let a = 0; a < na; a++) {
          const s0 = (a / na) * l, s1 = ((a + 1) / na) * l;
          for (let c = 0; c < nc; c++) {
            const o0 = -hw + (c / nc) * 2 * hw, o1 = -hw + ((c + 1) / nc) * 2 * hw;
            const sm = (s0 + s1) / 2, om = (o0 + o1) / 2;
            if (replaced(ax + ux * sm + nx * om, az + uz * sm + nz * om)) continue;
            const P = (s, o) => [ax + ux * s + nx * o, az + uz * s + nz * o];
            out.push({ ...base, rings: [[P(s0, o0), P(s1, o0), P(s1, o1), P(s0, o1)]] });
          }
        }
      }
      for (const [x, z] of line) {
        if (replaced(x, z)) continue;
        out.push({ ...base, rings: [Array.from({ length: 8 }, (_, j) => [x + hw * Math.cos((j * Math.PI) / 4), z + hw * Math.sin((j * Math.PI) / 4)])] });
      }
    });
  }
  return out;
}

/** Klassen naast een rijbaanvlak die een trottoirband krijgen (stoep, fietspad, berm). */
export const KERB_SIDES = new Set(['trottoir', 'voetgangers', 'verhard', 'fietspad', 'fietsklinker', 'gras', 'plantsoen', 'heesters', 'bos']);
/** Rijbaanvlak voor de trottoirbanden: rijbaan of parkeervlak. */
export const kerbCarriage = (it) => CARRIAGE.has(it.cls) || it.cls === PARKING;
/**
 * Lage band (5 cm) tussen rijbaanvlak `it` en buur `nb`: fietspad/berm/stoep op PED, niet beide op één niveau
 * (winkelstraat, plein). Een verhoogde stoep (isRaised) krijgt zijn hoge band via groundCover.raisedEdges.
 */
export const kerbSide = (nb, it) => KERB_SIDES.has(nb.cls) && !(nb.flat && it.flat) && !isRaised(nb);

/**
 * Wegmarkering op de BGT-rijbaan: een punt mag gemarkeerd worden als daar geen BGT ligt (OSM-strook getekend) of als
 * het BGT-vlak een rijbaan is (niet op één niveau met een plein of winkelstraat). `cover` = { at, replaced }.
 */
export function markable(cover, x, z) {
  if (!cover.replaced(x, z)) return true;
  const it = cover.at(x, z);
  return !!it && CARRIAGE.has(it.cls) && !it.flat;
}
