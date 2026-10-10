import { mkdir, writeFile, rename } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { HK_PLAY_BBOX } from '../src/lib/hoogkerk.js';

// Bomen gemeente Groningen (WFS maps.groningen.nl, CC BY 4.0): positie, soort (NL + Latijn), hoogteklasse,
// kiemjaar, monumentaal. Eén verzoek voor de bbox die binnenstad en Hoogkerk-corridor omvat; ruwe data in
// .cache/bomen/bomen.json. Het bouwscript (build-city) filtert op het speelgebied en de bestaande checks.
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const OUT_DIR = '.cache/bomen';
const OUT = `${OUT_DIR}/bomen.json`;
const WFS = 'https://maps.groningen.nl/geoserver/geo-data/ows';
const PAD = 0.001;

export const FETCH_BBOX = [
  Math.min(BBOX.minLon, HK_PLAY_BBOX.minLon) - PAD, Math.min(BBOX.minLat, HK_PLAY_BBOX.minLat) - PAD,
  Math.max(BBOX.maxLon, HK_PLAY_BBOX.maxLon) + PAD, Math.max(BBOX.maxLat, HK_PLAY_BBOX.maxLat) + PAD,
];

export function wfsUrl(bbox = FETCH_BBOX) {
  const q = new URLSearchParams({
    service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: 'geo-data:Bomen gemeente Groningen',
    outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: `${bbox.join(',')},EPSG:4326`,
  });
  return `${WFS}?${q}`;
}

async function main() {
  let last = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(wfsUrl(), { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(120_000) });
      if (res.status !== 200) { last = `HTTP ${res.status}`; await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); continue; }
      const doc = await res.json();
      const rows = (doc.features ?? []).map((f) => ({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], ...f.properties }));
      if (!rows.length) throw new Error('WFS gaf 0 bomen');
      await mkdir(OUT_DIR, { recursive: true });
      await writeFile(`${OUT}.tmp`, JSON.stringify({ source: 'Bomen gemeente Groningen (CC BY 4.0)', fetched: new Date().toISOString(), bbox: FETCH_BBOX, trees: rows }));
      await rename(`${OUT}.tmp`, OUT);
      console.log(`${rows.length} bomen → ${OUT}`);
      return;
    } catch (e) { last = e.message; await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); }
  }
  throw new Error(last);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
