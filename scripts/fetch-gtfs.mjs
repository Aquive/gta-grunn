// OpenOV/OVapi GTFS (CC0) → public/gtfs.json: buslijnen en haltes in het speelgebied.
// Gebruik: npm run fetch:gtfs [-- --refresh] [-- --date=YYYYMMDD]
// De landelijke feed (~259 MB zip, 1,2 GB stop_times) gaat naar .cache/gtfs/ en wordt regel voor regel
// uit de zip gestreamd (unzip -p): nooit de hele feed in het geheugen.
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, rename, readFile, writeFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DAY_TYPES, toSeconds, parseCsvLine, headerIndex, splitStopName, boundsToLatLon, activeServices, typicalWeekday, buildGtfsLines } from '../src/lib/gtfs.js';

const URL_FEED = 'https://gtfs.ovapi.nl/nl/gtfs-nl.zip';
const ZIP = '.cache/gtfs/gtfs-nl.zip';
const OUT = 'public/gtfs.json';
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const args = process.argv.slice(2);
const refresh = args.includes('--refresh');
const dateArg = args.find((a) => a.startsWith('--date='))?.slice(7);

async function download() {
  if (existsSync(ZIP) && !refresh) { console.log(`cache: ${ZIP} (${((await stat(ZIP)).size / 1e6).toFixed(0)} MB)`); return; }
  await mkdir('.cache/gtfs', { recursive: true });
  console.log('downloaden', URL_FEED);
  const res = await fetch(URL_FEED, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(`${ZIP}.part`));
  await rename(`${ZIP}.part`, ZIP);
}

/** Regels van één bestand uit de zip, met de kolomindex van de header. */
async function* rows(name) {
  const p = spawn('unzip', ['-p', ZIP, name], { stdio: ['ignore', 'pipe', 'inherit'] });
  const rl = createInterface({ input: p.stdout, crlfDelay: Infinity });
  let idx = null;
  for await (const line of rl) {
    if (!line) continue;
    if (!idx) { idx = headerIndex(line); continue; }
    yield { line, idx };
  }
}

async function main() {
  await download();
  const city = JSON.parse(await readFile('public/city.json', 'utf8'));
  const bb = boundsToLatLon(city.bounds);
  console.log('bbox', bb);

  let feed = {};
  for await (const { line, idx } of rows('feed_info.txt')) { const f = parseCsvLine(line); feed = { version: f[idx.feed_version], start: f[idx.feed_start_date], end: f[idx.feed_end_date] }; }
  const date = dateArg ?? typicalWeekday(feed.start, feed.end);
  // zaterdag en zondag in dezelfde week als de werkdag (dinsdag): +4 en +5 dagen
  const shift = (ymd, n) => { const d = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8) + n)); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`; };
  const dayDates = { wk: date, sa: shift(date, 4), su: shift(date, 5) };
  console.log('feed', feed, 'dienstregelingsdagen', dayDates);

  const stops = new Map(), allNames = new Map();
  for await (const { line, idx } of rows('stops.txt')) {
    if (!line.includes(',')) continue;
    const f = parseCsvLine(line);
    if (f[idx.location_type] && f[idx.location_type] !== '0') continue;
    allNames.set(f[idx.stop_id], f[idx.stop_name]);
    const lat = Number(f[idx.stop_lat]), lon = Number(f[idx.stop_lon]);
    if (!(lat >= bb.minLat && lat <= bb.maxLat && lon >= bb.minLon && lon <= bb.maxLon)) continue;
    const { place, name } = splitStopName(f[idx.stop_name]);
    stops.set(f[idx.stop_id], { name, place, lat, lon });
  }
  console.log('haltes in gebied', stops.size);

  const agencies = new Map();
  for await (const { line, idx } of rows('agency.txt')) { const f = parseCsvLine(line); agencies.set(f[idx.agency_id], f[idx.agency_name]); }
  const routes = new Map();
  for await (const { line, idx } of rows('routes.txt')) {
    const f = parseCsvLine(line), type = Number(f[idx.route_type]);
    if (type !== 3 && !(type >= 700 && type < 800)) continue;
    routes.set(f[idx.route_id], { ref: f[idx.route_short_name], longName: f[idx.route_long_name], agency: agencies.get(f[idx.agency_id]) ?? f[idx.agency_id], color: `#${f[idx.route_color] || '777777'}`, textColor: `#${f[idx.route_text_color] || 'ffffff'}` });
  }

  const cal = [], wanted = Object.values(dayDates);
  for await (const { line, idx } of rows('calendar_dates.txt')) {
    if (!wanted.some((d) => line.includes(d))) continue;
    const f = parseCsvLine(line);
    cal.push({ service_id: f[idx.service_id], date: f[idx.date], exception_type: f[idx.exception_type] });
  }
  const services = Object.fromEntries(DAY_TYPES.map((k) => [k, activeServices(cal, dayDates[k])]));
  console.log('diensten op de dagen', DAY_TYPES.map((k) => `${k}=${services[k].size}`).join(' '));

  // stop_times: 1,2 GB; alleen de eerste drie velden (zonder aanhalingstekens) nodig om te filteren.
  const calls = new Map();
  const lastOf = new Map(); // rit → laatste halte (ruwe naam), voor een bruikbare bestemming
  let n = 0, curTrip = '', curStop = '';
  const flushLast = () => { if (calls.has(curTrip)) lastOf.set(curTrip, allNames.get(curStop)); };
  for await (const { line, idx } of rows('stop_times.txt')) {
    n++;
    const c1 = line.indexOf(','), c2 = line.indexOf(',', c1 + 1), c3 = line.indexOf(',', c2 + 1);
    const stop = line.slice(c2 + 1, c3), tid = line.slice(0, c1);
    if (tid !== curTrip) { flushLast(); curTrip = tid; }
    curStop = stop;
    if (!stops.has(stop)) continue;
    const f = parseCsvLine(line);
    const dep = toSeconds(f[idx.departure_time]);
    if (Number.isNaN(dep)) continue;
    const trip = f[idx.trip_id];
    (calls.get(trip) ?? calls.set(trip, []).get(trip)).push({ seq: Number(f[idx.stop_sequence]), stop, dep });
  }
  flushLast();
  console.log('stop_times regels', n, 'ritten met halte in gebied', calls.size);

  const trips = new Map(), keep = new Map();
  for await (const { line, idx } of rows('trips.txt')) {
    const c0 = line.indexOf(','), c1 = line.indexOf(',', c0 + 1), c2 = line.indexOf(',', c1 + 1);
    const tid = line.slice(c1 + 1, c2);
    if (!calls.has(tid)) continue;
    const f = parseCsvLine(line);
    const days = DAY_TYPES.filter((k) => services[k].has(f[idx.service_id]));
    if (!routes.has(f[idx.route_id]) || !days.length) continue;
    trips.set(tid, { route: f[idx.route_id], headsign: f[idx.trip_headsign], dir: Number(f[idx.direction_id] || 0), lastStop: lastOf.get(tid), days });
    keep.set(tid, calls.get(tid));
  }
  console.log('buritten op de dagen', trips.size);

  const res = buildGtfsLines({ stops, routes, trips, calls: keep, date });
  const out = {
    source: 'OpenOV / OVapi GTFS (CC0)', url: URL_FEED, feed, date,
    note: 'Gefilterd op het speelgebied; x/z in lokale meters. perHour = ritten per uur tussen 07:00 en 19:00 (eerste halte in het gebied). dirs[].t[wk|sa|su][k] = vertrekminuten (na middernacht, delta-gecodeerd) bij dirs[].stops[k]; wk = dinsdag, sa/su dezelfde week.', dayDates,
    ...res,
  };
  await writeFile(OUT, JSON.stringify(out));
  console.log(`geschreven: ${OUT} (${res.stops.length} haltes, ${res.lines.length} lijnen)`);
  for (const l of res.lines) console.log(`  ${l.ref.padEnd(5)} ${l.agency.padEnd(14)} ${l.dirs.map((d) => `${d.headsign} (${d.perHour}/u)`).join(' | ')}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
