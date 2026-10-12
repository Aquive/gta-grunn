// Spike: publiceert NDW brugopeningen voor de Groningse binnenstadsbruggen?
// Run: node spikes/ndw-brugopeningen/spike.mjs   (cache: .cache/ndw-brugopeningen/, gitignored)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CACHE = path.join(ROOT, '.cache/ndw-brugopeningen');
const URL_FEED = 'https://opendata.ndw.nu/planningsfeed_brugopeningen.xml.gz';
// Binnenstad Groningen (WGS84) en ruimere gemeente
const CENTRE = { latMin: 53.205, latMax: 53.225, lonMin: 6.55, lonMax: 6.59 };
const CITY = { latMin: 53.15, latMax: 53.28, lonMin: 6.45, lonMax: 6.70 };
const NORTH = { latMin: 52.9, latMax: 53.6, lonMin: 5.8, lonMax: 7.3 };

export function parseFeed(xml) {
  const out = [];
  for (const b of xml.split('<sit:situation id=').slice(1)) {
    const g = (re) => (b.match(re) || [])[1] ?? null;
    out.push({
      id: g(/^"([^"]+)"/), code: g(/externalLocationCode>([^<]+)/), system: g(/externalReferencingSystem>([^<]+)/),
      lat: +g(/latitude>([^<]+)/), lon: +g(/longitude>([^<]+)/),
      start: g(/overallStartTime>([^<]+)/), end: g(/overallEndTime>([^<]+)/),
      type: g(/generalNetworkManagementType>([^<]+)/), prob: g(/probabilityOfOccurrence>([^<]+)/),
      source: g(/sourceName><com:values><com:value[^>]*>([^<]+)/),
    });
  }
  return out;
}
const inBox = (r, B) => r.lat >= B.latMin && r.lat <= B.latMax && r.lon >= B.lonMin && r.lon <= B.lonMax;
const count = (a, f) => a.reduce((m, x) => (m[f(x)] = (m[f(x)] || 0) + 1, m), {});

async function main() {
  fs.mkdirSync(CACHE, { recursive: true });
  const f = path.join(CACHE, 'planningsfeed_brugopeningen.xml.gz');
  if (!fs.existsSync(f) || process.env.REFRESH) {
    const res = await fetch(URL_FEED, { headers: { 'User-Agent': 'gta-grun-data-spike/0.1' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fs.writeFileSync(f, Buffer.from(await res.arrayBuffer()));
  }
  const rows = parseFeed(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8'));
  const starts = rows.map((r) => r.start).filter(Boolean).sort();
  const ends = rows.map((r) => r.end).filter(Boolean).sort();
  const byCode = count(rows, (r) => r.code);
  const dur = rows.filter((r) => r.end).map((r) => (Date.parse(r.end) - Date.parse(r.start)) / 60000).sort((a, b) => a - b);
  const result = {
    fetched: fs.statSync(f).mtime.toISOString(), bytesGz: fs.statSync(f).size, records: rows.length,
    types: count(rows, (r) => r.type), probability: count(rows, (r) => r.prob), referencing: count(rows, (r) => r.system),
    distinctLocations: Object.keys(byCode).length,
    startRange: [starts[0], starts.at(-1)], withEnd: ends.length,
    durationMinutes: dur.length ? { n: dur.length, min: dur[0], median: dur[dur.length >> 1], max: dur.at(-1) } : null,
    perLocationMax: Math.max(...Object.values(byCode)),
    centre: rows.filter((r) => inBox(r, CENTRE)),
    city: rows.filter((r) => inBox(r, CITY)),
    noordNL: rows.filter((r) => inBox(r, NORTH)).map(({ code, lat, lon, start, end, prob }) => ({ code, lat, lon, start, end, prob })),
  };
  console.log(JSON.stringify(result, null, 2));
  fs.mkdirSync(path.join(ROOT, '.cache/spikes'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '.cache/spikes/ndw-brugopeningen.json'), JSON.stringify(result, null, 2));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
