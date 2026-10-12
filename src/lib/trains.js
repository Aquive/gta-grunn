// Treinschema van station Groningen uit de OpenOV-GTFS (puur; `scripts/fetch-gtfs-trains.mjs` → public/trains.json).
// Rij per trein: [aankomst, vertrek, spoor, vervoerder, soort, van, naar, kant-in, treinnummer, kant-uit]
// (minuten na middernacht van de dienstdag; na middernacht >1440, bv. 1506 = 01:06 de volgende nacht).
export const TRAIN_DAY_TYPES = ['wk', 'sa', 'su'];
const DAY = 1440;

/** Index in de rijen. */
export const T = { ARR: 0, DEP: 1, PLATFORM: 2, AGENCY: 3, KIND: 4, FROM: 5, TO: 6, SIDE: 7, NO: 8, EXIT: 9 };

/** Kant van het station waar de trein het spel in/uit rijdt: 'w' (naar Noord/Leeuwarden) of 'e' (naar Europapark/Zwolle/Veendam). */
export function sideOf(neighbourX, stationX) {
  return neighbourX < stationX ? 'w' : 'e';
}

/**
 * Compact schema uit losse ritten.
 * @param {{tables?: object, trips: {days: string[], arr: number, dep: number, platform: string, agency: string, kind: string, from: string, to: string, side: string (kant van binnenkomst), sideOut?: string (kant van vertrek, standaard = binnenkomst), no: string}[]}} src
 * arr/dep in minuten (afgerond); ontbrekende arr (beginstation) of dep (eindstation) neemt de andere waarde over.
 */
export function buildTrainSchedule({ trips }) {
  const tab = { agencies: [], kinds: [], places: [] };
  const id = (list, v) => { let i = list.indexOf(v); if (i < 0) { i = list.length; list.push(v); } return i; };
  const days = Object.fromEntries(TRAIN_DAY_TYPES.map((k) => [k, []]));
  for (const t of trips) {
    const arr = Number.isFinite(t.arr) ? t.arr : t.dep, dep = Number.isFinite(t.dep) ? t.dep : t.arr;
    if (!Number.isFinite(arr)) continue;
    const row = [Math.round(arr), Math.round(Math.max(dep, arr)), t.platform, id(tab.agencies, t.agency), id(tab.kinds, t.kind), id(tab.places, t.from), id(tab.places, t.to), t.side === 'w' ? 0 : 1, t.no ?? '', (t.sideOut ?? t.side) === 'w' ? 0 : 1];
    for (const k of t.days) if (days[k]) days[k].push(row);
  }
  for (const k of TRAIN_DAY_TYPES) days[k].sort((a, b) => a[T.ARR] - b[T.ARR] || a[T.DEP] - b[T.DEP]);
  return { ...tab, days };
}

/**
 * Treinen bij het station rond `minute` (0..1440, speltijd) voor `dayType`.
 * Fase per trein: 'approach' (tot `approach` minuten voor aankomst), 'stand' (aankomst ≤ t < vertrek), 'depart' (tot `leave` minuten na vertrek).
 * Dienstritten na middernacht (minuten >1440) van de vorige dag tellen ook (zelfde dagtype als benadering).
 * @returns {{phase: string, p: number, platform: string, agency: string, kind: string, from: string, to: string, side: 'w'|'e' (kant waar de trein in beeld rijdt: bij nadering/stilstand de binnenkomst, bij vertrek de uitgang), entry, exit, no: string, arr: number, dep: number}[]}
 *  p = voortgang 0..1 binnen de fase (approach: 0 bij begin van de naderingsrit, 1 bij aankomst; depart: 0 bij vertrek, 1 bij uitrijden).
 */
export function trainsAt(schedule, minute, dayType, { approach = 1, leave = 1 } = {}) {
  const rows = schedule?.days?.[dayType] ?? [];
  const out = [];
  for (const shift of [0, DAY]) {
    const m = minute + shift; // shift = DAY: de nacht-ritten van gisteren (waarde > 1440)
    for (const r of rows) {
      if (r[T.ARR] - approach > m) break; // gesorteerd op aankomst
      let phase = null, p = 0;
      if (m < r[T.ARR]) { phase = 'approach'; p = 1 - (r[T.ARR] - m) / approach; }
      else if (m < r[T.DEP]) { phase = 'stand'; p = (m - r[T.ARR]) / Math.max(1e-9, r[T.DEP] - r[T.ARR]); }
      else if (m <= r[T.DEP] + leave) { phase = 'depart'; p = (m - r[T.DEP]) / leave; }
      if (!phase) continue;
      out.push({ phase, p, platform: r[T.PLATFORM], agency: schedule.agencies[r[T.AGENCY]], kind: schedule.kinds[r[T.KIND]], from: schedule.places[r[T.FROM]], to: schedule.places[r[T.TO]], side: (phase === 'depart' ? r[T.EXIT] : r[T.SIDE]) === 0 ? 'w' : 'e', entry: r[T.SIDE] === 0 ? 'w' : 'e', exit: r[T.EXIT] === 0 ? 'w' : 'e', no: r[T.NO], arr: r[T.ARR] - shift, dep: r[T.DEP] - shift });
    }
  }
  return out;
}

/** Bezetting per spoor op `minute`: { '2': {train} } voor treinen die staan (fase 'stand'). */
export function platformsAt(schedule, minute, dayType) {
  const occ = {};
  for (const t of trainsAt(schedule, minute, dayType, { approach: 0.0001, leave: 0.0001 })) if (t.phase === 'stand') occ[t.platform] = t;
  return occ;
}

/** Eerstvolgende vertrekken vanaf `minute` (op het bord): [{ dep, platform, kind, agency, to, no }], max `n`. */
export function nextDepartures(schedule, minute, dayType, n = 5) {
  const rows = schedule?.days?.[dayType] ?? [];
  const out = [];
  for (const r of rows) {
    if (r[T.DEP] < minute || r[T.TO] === undefined) continue;
    if (schedule.places[r[T.TO]] === 'Groningen') continue; // eindigt hier: geen vertrek
    out.push({ dep: r[T.DEP], platform: r[T.PLATFORM], kind: schedule.kinds[r[T.KIND]], agency: schedule.agencies[r[T.AGENCY]], to: schedule.places[r[T.TO]], no: r[T.NO] });
  }
  return out.sort((a, b) => a.dep - b.dep).slice(0, n);
}
