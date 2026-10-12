// OpenOV/OVapi GTFS (CC0) → public/trains.json: treinschema van station Groningen (NS + Arriva), per dagtype.
// Gebruik: npm run fetch:trains   (leest de gecachte feed uit .cache/gtfs/ van `npm run fetch:gtfs`; ~10 s)
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { parseCsvLine, headerIndex, toSeconds, activeServices, representativeDays, DAY_TYPES } from '../src/lib/gtfs.js';
import { project } from '../src/lib/coords.js';
import { buildTrainSchedule, sideOf } from '../src/lib/trains.js';

const ZIP = '.cache/gtfs/gtfs-nl.zip';
const OUT = 'public/trains.json';
const STATION_AREA = 'stoparea:17808'; // Groningen (IFF:gn); perrons hebben platform_code 1..7
const STATION_X = project(53.2105, 6.5640).x;

async function* rows(name) {
  const p = spawn('unzip', ['-p', ZIP, name], { stdio: ['ignore', 'pipe', 'inherit'] });
  const rl = createInterface({ input: p.stdout, crlfDelay: Infinity });
  let idx = null;
  for await (const line of rl) { if (!line) continue; if (!idx) { idx = headerIndex(line); continue; } yield { line, idx }; }
}

async function main() {
  if (!existsSync(ZIP)) throw new Error(`${ZIP} ontbreekt: eerst npm run fetch:gtfs`);
  let feed = {};
  for await (const { line, idx } of rows('feed_info.txt')) { const f = parseCsvLine(line); feed = { version: f[idx.feed_version], start: f[idx.feed_start_date], end: f[idx.feed_end_date] }; }
  const cal = [];
  for await (const { line, idx } of rows('calendar_dates.txt')) { const f = parseCsvLine(line); cal.push({ service_id: f[idx.service_id], date: f[idx.date], exception_type: f[idx.exception_type] }); }
  const dayDates = representativeDays(cal, feed.start, feed.end);
  const services = Object.fromEntries(DAY_TYPES.map((k) => [k, activeServices(cal, dayDates[k])]));

  const agencies = new Map();
  for await (const { line, idx } of rows('agency.txt')) { const f = parseCsvLine(line); agencies.set(f[idx.agency_id], f[idx.agency_name]); }
  const routes = new Map();
  for await (const { line, idx } of rows('routes.txt')) {
    const f = parseCsvLine(line);
    if (f[idx.route_type] === '2') routes.set(f[idx.route_id], agencies.get(f[idx.agency_id]) ?? f[idx.agency_id]);
  }
  const stations = new Map(), names = new Map(), pos = new Map();
  for await (const { line, idx } of rows('stops.txt')) {
    if (!line.includes(',')) continue;
    const f = parseCsvLine(line);
    names.set(f[idx.stop_id], f[idx.stop_name]);
    pos.set(f[idx.stop_id], project(Number(f[idx.stop_lat]), Number(f[idx.stop_lon])).x);
    if (f[idx.parent_station] === STATION_AREA && f[idx.platform_code] && f[idx.stop_name] === 'Groningen') stations.set(f[idx.stop_id], f[idx.platform_code]);
  }
  console.log('perrons', [...stations.values()].join(','));

  // stop_times staat per rit gesorteerd: onthoud per rit de eerste/laatste halte, en de buurhalte voor/na Groningen
  const calls = new Map();
  let trip = '', first = '', last = '', prev = '', pending = null;
  const flush = () => { if (pending) { Object.assign(pending, { from: names.get(first), to: names.get(last) }); } pending = null; };
  for await (const { line, idx } of rows('stop_times.txt')) {
    const c1 = line.indexOf(','), c2 = line.indexOf(',', c1 + 1), c3 = line.indexOf(',', c2 + 1);
    const tid = line.slice(0, c1), stop = line.slice(c2 + 1, c3);
    if (tid !== trip) { flush(); trip = tid; first = stop; prev = ''; }
    last = stop;
    if (pending && !pending.nextStop) pending.nextStop = stop;
    if (stations.has(stop)) {
      const f = parseCsvLine(line);
      pending = { tid, platform: stations.get(stop), arr: toSeconds(f[idx.arrival_time]) / 60, dep: toSeconds(f[idx.departure_time]) / 60, prevStop: prev, nextStop: '' };
      calls.set(tid, pending);
    }
    prev = stop;
  }
  flush();

  const out = [];
  for await (const { line, idx } of rows('trips.txt')) {
    const c0 = line.indexOf(','), c1 = line.indexOf(',', c0 + 1), c2 = line.indexOf(',', c1 + 1);
    const tid = line.slice(c1 + 1, c2), c = calls.get(tid);
    if (!c) continue;
    const f = parseCsvLine(line), agency = routes.get(f[idx.route_id]);
    if (!agency) continue;
    const days = DAY_TYPES.filter((k) => services[k].has(f[idx.service_id]));
    if (!days.length) continue;
    const inb = c.prevStop || c.nextStop, outb = c.nextStop || c.prevStop; // beginstation: volgende halte; eindstation: vorige
    out.push({ days, arr: c.arr, dep: c.dep, platform: c.platform, agency, kind: f[idx.trip_long_name] || 'Trein', from: c.from, to: c.to, side: sideOf(pos.get(inb) ?? 0, STATION_X), sideOut: sideOf(pos.get(outb) ?? 0, STATION_X), no: f[idx.trip_short_name], nb: `${names.get(inb)}>${names.get(outb)}` });
  }
  const schedule = buildTrainSchedule({ trips: out });
  const res = {
    source: 'OpenOV / OVapi GTFS (CC0)', url: 'https://gtfs.ovapi.nl/nl/gtfs-nl.zip', feed, dayDates,
    note: 'Station Groningen (spoor 1-7). days[wk|sa|su] = rijen [aankomst, vertrek (minuten na middernacht, >1440 = nacht erna), spoor, vervoerder, soort, van, naar, kant-in (0 = west/Noord, 1 = oost/Europapark), treinnr, kant-uit]; indices in agencies/kinds/places.',
    ...schedule,
  };
  await writeFile(OUT, JSON.stringify(res));
  const sides = {};
  for (const t of out) sides[`${t.side}:${t.nb}`] = (sides[`${t.side}:${t.nb}`] ?? 0) + 1;
  console.log('kant per buurhalte', sides);
  console.log(`geschreven: ${OUT}`, Object.fromEntries(DAY_TYPES.map((k) => [k, schedule.days[k].length])));
}

main().catch((e) => { console.error(e); process.exit(1); });
