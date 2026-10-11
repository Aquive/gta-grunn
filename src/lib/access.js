// Toegangsregels uit OSM-tags (pure). Per weg één compacte waarde per rijrichting:
//   'all'  iedereen (auto's, taxi's, bussen)
//   'dest' alleen bestemmingsverkeer (access/motor_vehicle=destination of customers)
//   'psv'  busbaan voor bussen én taxi's (psv=yes/designated of taxi=yes; in OSM valt taxi onder psv)
//   'bus'  alleen bussen (bus=yes/designated of een kale highway=busway, zonder psv/taxi): taxi's niet
//   'taxi' verder gesloten weg met taxi=yes
//   'none' geen motorverkeer (voetgangersgebied, fietspad, steeg, private/permit, venstertijden)
// OSM-hiërarchie: access > vehicle > motor_vehicle > motorcar | psv > bus/taxi; de specifiekere sleutel wint,
// per sleutel eerst de basiswaarde, dan :forward/:backward, dan :conditional.
// Conditionals met een tijdvenster (uren of weekdagen) tellen als 'no': het spel speelt overdag en de
// Groningse venstertijden (laden/lossen 05–12 u) maken de straat buiten het venster autovrij.
// Conditionals met alleen een datumbereik worden tegen GAME_DATE geëvalueerd.

export const ACCESS_VALUES = ['all', 'dest', 'psv', 'bus', 'taxi', 'none'];

/** Vaste speeldatum voor datum-conditionals (deterministische build). */
export const GAME_DATE = '2026-10-09';

const CHAINS = {
  car: ['access', 'vehicle', 'motor_vehicle', 'motorcar'],
  // motorcar staat ook in de bus/taxi-keten: motorcar=no geldt als autovrij, tenzij psv/bus/taxi het expliciet toestaat
  bus: ['access', 'vehicle', 'motor_vehicle', 'motorcar', 'psv', 'bus'],
  taxi: ['access', 'vehicle', 'motor_vehicle', 'motorcar', 'psv', 'taxi'],
};
const YES = new Set(['yes', 'designated', 'permissive', 'official', 'use_sidepath']);
const DEST = new Set(['destination', 'customers']);
const CLOSED_HW = new Set(['pedestrian', 'footway', 'cycleway', 'path', 'steps', 'bridleway', 'platform', 'corridor', 'track',
  'construction', 'proposed', 'elevator', 'escalator', 'abandoned', 'disused', 'raceway']);

/** Tagwaarde → 'yes' | 'dest' | 'no' (onbekend en delivery/private/permit/… zijn 'no'). */
export function normValue(v) {
  const s = String(v).split(';')[0].trim().toLowerCase();
  if (YES.has(s)) return 'yes';
  if (DEST.has(s)) return 'dest';
  return 'no';
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function parseDate(s) {
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  m = s.match(/(\d{4})\s+([A-Za-z]{3})[a-z]*\s+(\d{1,2})/);
  if (m && MONTHS[m[2].toLowerCase()]) return Number(m[1]) * 10000 + MONTHS[m[2].toLowerCase()] * 100 + Number(m[3]);
  return null;
}
const GAME_DAY = parseDate(GAME_DATE);

/**
 * Of een conditie-uitdrukking (de tekst tussen haakjes) nu geldt: tijdvenster → ja; datumbereik → tegen GAME_DATE;
 * overige voorwaarden (wet, weight>…) → nee (genegeerd).
 */
const hasTimeWindow = (cond) => /\d{1,2}:\d{2}/.test(cond) || /\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b/.test(cond);

export function conditionActive(cond) {
  if (hasTimeWindow(cond)) return true;
  if (/\b(19|20)\d{2}\b/.test(cond)) {
    const parts = cond.split(/\s+-\s+/);
    const a = parseDate(parts[0]), b = parts.length > 1 ? parseDate(parts[1]) : a;
    if (a === null || b === null) return true; // onleesbaar datumbereik: voorzichtig, laat de beperking gelden
    return GAME_DAY >= a && GAME_DAY <= b;
  }
  return false;
}

/** "no @ (Mo-Fr 07:00-19:00); yes @ (wet)" → [{value, cond}] */
export function parseConditional(str) {
  const out = [];
  const re = /([^;@]+?)\s*@\s*(\([^)]*\)|[^;]+)/g;
  let m;
  while ((m = re.exec(String(str)))) out.push({ value: m[1].trim(), cond: m[2].replace(/^\(|\)$/g, '').trim() });
  return out;
}

function defaultFor(tags, cls) {
  const hw = tags.highway;
  if (hw === 'busway') return cls === 'bus' ? 'yes' : 'no'; // taxi alleen met expliciete psv/taxi-tag
  if (CLOSED_HW.has(hw)) return 'no';
  if (hw === 'service' && tags.service === 'alley') return 'no';
  return 'yes';
}

/** Toegang voor één voertuigklasse in één rijrichting ('forward' | 'backward'): 'yes' | 'dest' | 'no'. */
export function classAccess(tags, cls, dir = 'forward', init = defaultFor(tags, cls)) {
  let v = init;
  for (const key of CHAINS[cls]) {
    for (const k of [key, `${key}:${dir}`]) {
      if (tags[k] !== undefined) v = normValue(tags[k]);
    }
    for (const k of [`${key}:conditional`, `${key}:${dir}:conditional`]) {
      if (tags[k] === undefined) continue;
      for (const c of parseConditional(tags[k])) {
        if (!conditionActive(c.cond)) continue;
        // tijdvenster: overdag geldt de straat als gesloten, ook als de conditional iets toestaat (laden/lossen, taxi 's nachts)
        v = hasTimeWindow(c.cond) ? 'no' : normValue(c.value);
      }
    }
  }
  return v;
}

/** Compacte toegangswaarde voor een rijrichting. */
export function accessFor(tags, dir = 'forward', init = null) {
  const ca = (cls) => (init ? classAccess(tags, cls, dir, init[cls]) : classAccess(tags, cls, dir));
  const car = ca('car');
  if (car === 'yes') return 'all';
  if (car === 'dest') return 'dest';
  const bus = ca('bus') !== 'no', taxi = ca('taxi') !== 'no';
  if (bus && taxi) return 'psv';
  if (bus) return 'bus';
  if (taxi) return 'taxi';
  return 'none';
}

/**
 * Toegang van een way: {access, accessBack?}. accessBack alleen als de terugrichting afwijkt.
 * Bij oneway=-1 worden de punten omgedraaid, dus wisselen forward en backward.
 */
export function roadAccess(tags) {
  let fwd = accessFor(tags, 'forward'), bwd = accessFor(tags, 'backward');
  if (tags.oneway === '-1') [fwd, bwd] = [bwd, fwd];
  return bwd === fwd ? { access: fwd } : { access: fwd, accessBack: bwd };
}

/** Welke toegangswaarden een voertuigklasse mag berijden ('dest' alleen met beperking, zie traffic.js). */
export const ALLOWED_ACCESS = {
  car: new Set(['all', 'dest']),
  taxi: new Set(['all', 'dest', 'psv', 'taxi']),
  bus: new Set(['all', 'psv', 'bus']),
};

/** Per toegangswaarde wat auto/taxi/bus mogen: 2 = ja, 1 = alleen bestemming, 0 = nee. */
const LEVELS = {
  all: { car: 2, taxi: 2, bus: 2 }, dest: { car: 1, taxi: 1, bus: 0 }, psv: { car: 0, taxi: 2, bus: 2 },
  bus: { car: 0, taxi: 0, bus: 2 }, taxi: { car: 0, taxi: 2, bus: 0 }, none: { car: 0, taxi: 0, bus: 0 },
};

/** Doorsnede van twee toegangswaarden (bv. weg + paaltje): per klasse de strengste. */
export function combineAccess(a, b) {
  if (!b || a === b) return a ?? b;
  if (!a) return b;
  const A = LEVELS[a] ?? LEVELS.all, B = LEVELS[b] ?? LEVELS.all;
  const car = Math.min(A.car, B.car), taxi = Math.min(A.taxi, B.taxi), bus = Math.min(A.bus, B.bus);
  if (car === 2 && taxi === 2 && bus === 2) return 'all';
  if (car >= 1) return 'dest';
  if (bus && taxi) return 'psv';
  if (bus) return 'bus';
  if (taxi) return 'taxi';
  return 'none';
}

/** Barrières die motorverkeer standaard tegenhouden (fietsers en voetgangers kunnen er langs). */
const BLOCKING = new Set(['bollard', 'block', 'bus_trap', 'cycle_barrier', 'chain', 'jersey_barrier', 'kissing_gate', 'stile',
  'turnstile', 'log', 'debris', 'planter', 'barrier_board', 'full-height_turnstile', 'motorcycle_barrier', 'rope', 'spikes', 'fence', 'wall']);

/**
 * Toegang voorbij een barrier-node (paaltje, bussluis, slagboom) voor motorverkeer, of null als hij niets beperkt.
 * Paaltjes e.d. sluiten standaard af (bussluis: alleen bussen); hekken/slagbomen zijn standaard open. Toegangstags op
 * de node (access/motor_vehicle/psv/bus/taxi …) gaan voor.
 */
export function barrierAccess(tags) {
  const b = tags?.barrier;
  if (!b || b === 'kerb' || b === 'no') return null;
  const blocks = BLOCKING.has(b);
  const init = { car: blocks ? 'no' : 'yes', taxi: blocks ? 'no' : 'yes', bus: b === 'bus_trap' || !blocks ? 'yes' : 'no' };
  const v = accessFor(tags, 'forward', init);
  return v === 'all' ? null : v;
}

/**
 * Tegenrichting van een eenrichtingsweg voor het openbaar vervoer (oneway:psv/bus/taxi=no): 'psv' | 'bus' | 'taxi' | null.
 * psv:backward=no e.d. sluit hem weer.
 */
export function contraAccess(tags) {
  const no = (k) => tags[k] === 'no';
  let bus = no('oneway:psv') || no('oneway:bus'), taxi = no('oneway:psv') || no('oneway:taxi');
  if (tags['psv:backward'] === 'no' || tags['bus:backward'] === 'no') bus = false;
  if (tags['psv:backward'] === 'no' || tags['taxi:backward'] === 'no') taxi = false;
  return bus && taxi ? 'psv' : bus ? 'bus' : taxi ? 'taxi' : null;
}

/** Eenrichtingsweg waar fietsers tegen de richting in mogen (oneway:bicycle=no, cycleway=opposite*, cycleway:*:oneway=no). */
export function bikeContra(tags) {
  if (tags['oneway:bicycle'] === 'no') return true;
  const opp = (v) => typeof v === 'string' && v.startsWith('opposite');
  if (['cycleway', 'cycleway:left', 'cycleway:right', 'cycleway:both'].some((k) => opp(tags[k]))) return true;
  return tags['cycleway:left:oneway'] === 'no' || tags['cycleway:right:oneway'] === 'no';
}
