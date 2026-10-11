import { mkdir, writeFile, readFile, rename, access } from 'node:fs/promises';
import { createGunzip } from 'node:zlib';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { project } from '../src/lib/coords.js';
import { parseSiteRecord, parseSiteMeasurements, aggregateSamples } from '../src/lib/ndwIntensity.js';

// NDW-verkeersintensiteit per meetlus (opendata.ndw.nu, DATEX II): alleen om de autodrukte per hoofdweg te ijken (Hoendiep,
// Diepenring, Emmasingel), niet voor individuele auto's. Bronvermelding NDW. Twee landelijke bestanden:
//  - measurement.xml.gz  (~10 MB gz, 350 MB xml): configuratie van alle meetpunten  -> gefilterd op de stadsbox, gecachet
//  - trafficspeed.xml.gz (~1 MB gz, elke minuut ververst): actuele intensiteit + snelheid per punt -> momentopname
// NDW publiceert openbaar alleen de actuele minuutwaarde (geen historie). Elke run voegt dus momentopnamen toe aan
// .cache/ndw-intensiteit/samples.json (laatste 300); `--herhaal=N` neemt N opnamen met `--interval=` seconden (standaard 60).
// Uit de opnamen komt het kleine afgeleide bestand public/ndw-intensiteit.json (daggemiddelde via een aangenomen etmaalprofiel).
const BASE = 'https://opendata.ndw.nu';
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const DIR = '.cache/ndw-intensiteit';
export const SITES = `${DIR}/sites.json`, SAMPLES = `${DIR}/samples.json`, OUT = 'public/ndw-intensiteit.json';
// Groningen + Hoogkerk-corridor, ruim; koppelen aan de wegen gebeurt in het spel (maximaal 25 m).
export const BOX = { minLat: 53.15, maxLat: 53.30, minLon: 6.42, maxLon: 6.72 };
const MAX_SAMPLES = 300;
const exists = (f) => access(f).then(() => true, () => false);
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? Number(a.split('=')[1]) : d; };

/** Streamt de configuratie en houdt de lussen met intensiteit in `box`. */
export async function streamSites(body, box = BOX) {
  const sites = []; let buf = '', total = 0;
  const END = '</measurementSiteRecord>', START = '<measurementSiteRecord ';
  for await (const chunk of body) {
    buf += chunk;
    let i;
    while ((i = buf.indexOf(END)) >= 0) {
      const rec = buf.slice(Math.max(0, buf.indexOf(START)), i); buf = buf.slice(i + END.length); total++;
      const s = parseSiteRecord(rec);
      if (s && s.lat >= box.minLat && s.lat <= box.maxLat && s.lon >= box.minLon && s.lon <= box.maxLon) sites.push(s);
    }
    if (buf.length > 5e6) buf = buf.slice(-1e6); // beschermt tegen een kapot bestand
  }
  return { sites, total };
}

/** Streamt de actuele metingen; geeft {time, v: {id: [q, v]}} voor de bekende punten. */
export async function streamMeasurements(body, sites) {
  const byId = new Map(sites.map((s) => [s.id, s]));
  const v = {}; let buf = '', time = null;
  const END = '</siteMeasurements>';
  for await (const chunk of body) {
    buf += chunk;
    time ??= /<publicationTime>([^<]+)</.exec(buf)?.[1] ?? null;
    let i;
    while ((i = buf.indexOf(END)) >= 0) {
      const blk = buf.slice(buf.lastIndexOf('<siteMeasurements', i), i); buf = buf.slice(i + END.length);
      const id = /<measurementSiteReference id="([^"]+)"/.exec(blk)?.[1];
      const site = id && byId.get(id);
      const m = site && parseSiteMeasurements(blk, site);
      if (m) v[id] = [m.q, m.v];
    }
  }
  return { time, v };
}

const gunzipStream = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(600_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const gz = createGunzip(); gz.setEncoding('utf8');
  return Readable.fromWeb(res.body).pipe(gz);
};

async function loadSites() {
  const url = `${BASE}/measurement.xml.gz`;
  const head = await fetch(url, { method: 'HEAD', headers: { 'User-Agent': UA } });
  if (!head.ok) throw new Error(`HEAD ${url}: HTTP ${head.status}`);
  const lastModified = head.headers.get('last-modified');
  if (await exists(SITES)) {
    const cur = JSON.parse(await readFile(SITES, 'utf8'));
    if (cur.lastModified === lastModified) { console.log(`ndw-intensiteit: ${cur.sites.length} meetpunten uit cache (${lastModified})`); return cur.sites; }
  }
  console.log('ndw-intensiteit: configuratie downloaden (~10 MB gz, eenmalig per wijziging)…');
  const { sites, total } = await streamSites(await gunzipStream(url));
  await mkdir(DIR, { recursive: true });
  await writeFile(SITES, JSON.stringify({ source: 'NDW measurement.xml.gz', lastModified, box: BOX, total, sites }));
  console.log(`ndw-intensiteit: ${sites.length} lussen met intensiteit in de stadsbox (van ${total} meetpunten in NL)`);
  return sites;
}

/** Afgeleid bestand: per punt lokale x/z, kijkrichting, aantal rijstroken en de gemiddelden uit de opnamen. */
export function buildDerived(sites, samples) {
  const agg = aggregateSamples(samples);
  const rows = sites.filter((s) => agg[s.id] && s.side).map((s) => {
    const { x, z } = project(s.lat, s.lon);
    return { id: s.id, x: Math.round(x * 10) / 10 + 0, z: Math.round(z * 10) / 10 + 0, side: s.side, lanes: s.lanes, ...agg[s.id] };
  });
  return {
    source: 'NDW Open Data (opendata.ndw.nu): trafficspeed.xml.gz + measurement.xml.gz', samples: samples.length,
    generated: new Date().toISOString().slice(0, 10), profile: 'aangenomen stadsprofiel (lib/ndwIntensity.js)',
    unit: 'q = voertuigen/uur per rijrichting (daggemiddelde), qp per tijdvak, v = km/u', sites: rows,
  };
}

async function main() {
  const sites = await loadSites();
  const n = Math.max(1, arg('herhaal', 1)), gap = arg('interval', 60);
  const store = (await exists(SAMPLES)) ? JSON.parse(await readFile(SAMPLES, 'utf8')) : { samples: [] };
  for (let i = 0; i < n; i++) {
    if (i) await new Promise((r) => setTimeout(r, gap * 1000));
    const { time, v } = await streamMeasurements(await gunzipStream(`${BASE}/trafficspeed.xml.gz`), sites);
    if (!time || !Object.keys(v).length) { console.warn('ndw-intensiteit: lege opname overgeslagen'); continue; }
    if (store.samples.some((s) => s.t === time)) { console.log(`ndw-intensiteit: opname ${time} al aanwezig`); continue; }
    // NDW-tijden zijn UTC; speeltijd = Nederlandse klok
    const local = new Date(new Date(time).toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' }));
    store.samples.push({ t: time, hour: Math.round((local.getHours() + local.getMinutes() / 60) * 100) / 100, weekend: [0, 6].includes(local.getDay()), v });
    console.log(`ndw-intensiteit: opname ${i + 1}/${n} ${time} (${Object.keys(v).length} punten)`);
  }
  store.samples = store.samples.slice(-MAX_SAMPLES);
  await mkdir(DIR, { recursive: true });
  await writeFile(`${SAMPLES}.tmp`, JSON.stringify(store)); await rename(`${SAMPLES}.tmp`, SAMPLES);
  const derived = buildDerived(sites, store.samples);
  await writeFile(`${OUT}.tmp`, JSON.stringify(derived)); await rename(`${OUT}.tmp`, OUT);
  console.log(`ndw-intensiteit: ${derived.sites.length} meetpunten uit ${derived.samples} opnamen → ${OUT}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error('fetch-ndw-intensiteit mislukt:', e.message); process.exit(1); });
