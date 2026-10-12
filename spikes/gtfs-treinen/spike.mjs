// Spike: bevat de OpenOV/OVapi-GTFS (CC0) de treinen van/naar Groningen en Groningen Europapark?
// Run: node spikes/gtfs-treinen/spike.mjs  (leest .cache/gtfs/gtfs-nl.zip via unzip -p, ~1 min; schrijft
// .cache/spikes/gtfs-treinen.json). Daarna de OSM-spoorgeometrie uit public/city.json t.o.v. playArea.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { parseCsvLine, headerIndex, toSeconds, activeServices, representativeDays, DAY_TYPES } from '../../src/lib/gtfs.js';

const ZIP = '.cache/gtfs/gtfs-nl.zip';
const OUT = '.cache/spikes/gtfs-treinen.json';
const STATION_NAMES = new Set(['Groningen', 'Groningen Europapark', 'Groningen Noord']);

async function* rows(name) {
  const p = spawn('unzip', ['-p', ZIP, name], { stdio: ['ignore', 'pipe', 'inherit'] });
  const rl = createInterface({ input: p.stdout, crlfDelay: Infinity });
  let idx = null;
  for await (const line of rl) { if (!line) continue; if (!idx) { idx = headerIndex(line); continue; } yield { line, idx }; }
}
const hh = (s) => Math.floor(s / 3600);
const bump = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };

async function main() {
  if (!existsSync(ZIP)) throw new Error(`${ZIP} ontbreekt: npm run fetch:gtfs`);
  let feed = {};
  for await (const { line, idx } of rows('feed_info.txt')) { const f = parseCsvLine(line); feed = { start: f[idx.feed_start_date], end: f[idx.feed_end_date], version: f[idx.feed_version] }; }
  const cal = [];
  for await (const { line, idx } of rows('calendar_dates.txt')) { const f = parseCsvLine(line); cal.push({ service_id: f[idx.service_id], date: f[idx.date], exception_type: f[idx.exception_type] }); }
  const dayDates = representativeDays(cal, feed.start, feed.end);
  const services = Object.fromEntries(DAY_TYPES.map((k) => [k, activeServices(cal, dayDates[k])]));

  const agencies = new Map();
  for await (const { line, idx } of rows('agency.txt')) { const f = parseCsvLine(line); agencies.set(f[idx.agency_id], f[idx.agency_name]); }
  const routes = new Map(), routeTypes = {};
  for await (const { line, idx } of rows('routes.txt')) {
    const f = parseCsvLine(line), t = f[idx.route_type];
    bump(routeTypes, t);
    // 2 = rail; 100-199 = uitgebreide spoortypes (HVT)
    if (t === '2' || (+t >= 100 && +t < 200)) routes.set(f[idx.route_id], { agency: agencies.get(f[idx.agency_id]) ?? f[idx.agency_id], short: f[idx.route_short_name], long: f[idx.route_long_name], type: t });
  }

  const stops = new Map(), names = new Map();
  for await (const { line, idx } of rows('stops.txt')) {
    if (!line.includes(',')) continue;
    const f = parseCsvLine(line);
    names.set(f[idx.stop_id], f[idx.stop_name]);
    if (STATION_NAMES.has(f[idx.stop_name]) && (f[idx.stop_id] && f[idx.location_type] !== '1')) stops.set(f[idx.stop_id], { name: f[idx.stop_name], platform: f[idx.platform_code] || '', parent: f[idx.parent_station], lat: +f[idx.stop_lat], lon: +f[idx.stop_lon] });
  }
  // station-perrons: haltes van de treinstations (IFF-zone) i.p.v. gelijknamige buspaaltjes
  console.log('stopcandidaten', stops.size);

  // stop_times: per rit de aanrakingen met de stationshaltes + eerste/laatste halte
  const calls = new Map(), ends = new Map();
  let curTrip = '', first = '', last = '';
  const flush = () => { if (calls.has(curTrip)) ends.set(curTrip, { first: names.get(first), last: names.get(last) }); };
  for await (const { line, idx } of rows('stop_times.txt')) {
    const c1 = line.indexOf(','), c2 = line.indexOf(',', c1 + 1), c3 = line.indexOf(',', c2 + 1);
    const tid = line.slice(0, c1), stop = line.slice(c2 + 1, c3);
    if (tid !== curTrip) { flush(); curTrip = tid; first = stop; }
    last = stop;
    if (!stops.has(stop)) continue;
    const f = parseCsvLine(line);
    const a = toSeconds(f[idx.arrival_time]), d = toSeconds(f[idx.departure_time]);
    (calls.get(tid) ?? calls.set(tid, []).get(tid)).push({ stop, arr: a, dep: d, pickup: f[idx.pickup_type], drop: f[idx.drop_off_type] });
  }
  flush();

  const trips = new Map();
  for await (const { line, idx } of rows('trips.txt')) {
    const c0 = line.indexOf(','), c1 = line.indexOf(',', c0 + 1), c2 = line.indexOf(',', c1 + 1);
    const tid = line.slice(c1 + 1, c2);
    if (!calls.has(tid)) continue;
    const f = parseCsvLine(line);
    const r = routes.get(f[idx.route_id]);
    if (!r) continue;
    const days = DAY_TYPES.filter((k) => services[k].has(f[idx.service_id]));
    trips.set(tid, { r, days, headsign: f[idx.trip_headsign], short: f[idx.trip_short_name], cls: f[idx.trip_long_name], ...ends.get(tid) });
  }

  // aggregatie
  const res = { feed, dayDates, routeTypes, railRoutes: routes.size, perDay: {} };
  for (const k of DAY_TYPES) {
    const o = { trips: 0, byStation: {}, byAgency: {}, byClass: {}, perHourArr: {}, perHourDep: {}, platforms: {}, headsigns: {}, firstLast: { startsHere: 0, endsHere: 0, passes: 0 } };
    for (const [tid, t] of trips) {
      if (!t.days.includes(k)) continue;
      const cs = calls.get(tid);
      o.trips++;
      bump(o.byAgency, t.r.agency); bump(o.byClass, `${t.r.agency}|${t.cls}`);
      for (const c of cs) {
        const s = stops.get(c.stop);
        const sk = s.name; (o.byStation[sk] ??= { calls: 0, arr: Array(24).fill(0), dep: Array(24).fill(0) }).calls++;
        if (c.arr === c.arr) o.byStation[sk].arr[hh(c.arr) % 24]++;
        if (c.dep === c.dep) o.byStation[sk].dep[hh(c.dep) % 24]++;
        bump(o.platforms, `${sk}|spoor ${s.platform || '?'}`);
        if (sk === 'Groningen') {
          bump(o.headsigns, `${t.r.agency}: ${t.cls} -> ${t.headsign}`);
        }
      }
      const g = cs.find((c) => stops.get(c.stop).name === 'Groningen');
      if (g) bump(o.firstLast, t.first === 'Groningen' ? 'startsHere' : t.last === 'Groningen' ? 'endsHere' : 'passes');
    }
    res.perDay[k] = o;
  }
  // voorbeeld: een werkdag-uur op Groningen
  res.sampleWk = [...trips.entries()].filter(([, t]) => t.days.includes('wk')).map(([tid, t]) => {
    const g = calls.get(tid).find((c) => stops.get(c.stop).name === 'Groningen');
    return g && { t: Math.round((g.dep === g.dep ? g.dep : g.arr) / 60), agency: t.r.agency, cls: t.cls, no: t.short, to: t.headsign, from: t.first, last: t.last, spoor: stops.get(g.stop).platform };
  }).filter(Boolean).sort((a, b) => a.t - b.t);
  await mkdir('.cache/spikes', { recursive: true });
  await writeFile(OUT, JSON.stringify(res, null, 1));
  report(res);
  await railGeometry();
}

function report(res) {
  console.log('feed', res.feed, res.dayDates, 'spoorroutes', res.railRoutes, 'route_types', res.routeTypes);
  for (const k of DAY_TYPES) {
    const o = res.perDay[k];
    console.log(`\n== ${k}: ${o.trips} ritten`, o.byAgency, o.firstLast);
    console.log(' klassen', o.byClass);
    for (const [s, v] of Object.entries(o.byStation)) console.log(` ${s}: ${v.calls} stops\n   aank ${v.arr.join(' ')}\n   vert ${v.dep.join(' ')}`);
    console.log(' spoorbezetting', o.platforms);
    console.log(' bestemmingen', o.headsigns);
  }
}

// OSM-spoor uit city.json (extractRailways: railway=rail zonder tunnels, perrons) t.o.v. playArea
async function railGeometry() {
  const city = JSON.parse(await readFile('public/city.json', 'utf8'));
  const poly = city.playArea;
  const inside = ([x, z]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const rails = city.railways.filter((r) => r.kind === 'rail');
  let total = 0, inLen = 0;
  const runs = [];
  for (const r of rails) {
    let run = 0;
    for (let i = 1; i < r.points.length; i++) {
      const [a, b] = [r.points[i - 1], r.points[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // verfijn per meter
      const n = Math.max(1, Math.ceil(d));
      for (let s = 0; s < n; s++) { const t = (s + 0.5) / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; total += d / n; if (inside(p)) { inLen += d / n; run += d / n; } }
    }
    runs.push({ len: Math.round(run), pts: r.points.length, from: r.points[0], to: r.points.at(-1) });
  }
  runs.sort((x, y) => y.len - x.len);
  const plat = city.railways.filter((r) => r.kind === 'platform');
  const xs = rails.flatMap((r) => r.points.map((p) => p[0])), zs = rails.flatMap((r) => r.points.map((p) => p[1]));
  console.log('\n== OSM-spoor in city.json', { sporen: rails.length, perrons: plat.length, totaalM: Math.round(total), binnenPlayAreaM: Math.round(inLen), bbox: { x: [Math.min(...xs), Math.max(...xs)], z: [Math.min(...zs), Math.max(...zs)] } });
  console.log('langste stukken binnen playArea', runs.slice(0, 8));
}

main().catch((e) => { console.error(e); process.exit(1); });
