import { mkdir, writeFile, rename } from 'node:fs/promises';
import { FETCH_BBOX } from './fetch-bomen.mjs';

// Straatobjecten gemeente Groningen (WFS maps.groningen.nl, CC BY 4.0): lichtmasten, ondergrondse containers, fonteinen,
// laadpalen, bruggen, parkeerautomaten. Eén verzoek per laag voor de bbox van binnenstad + Hoogkerk-corridor; ruwe data in
// .cache/gemeente-objecten/objecten.json ({ layers: { <sleutel>: [{ lon, lat, ...velden }] } }). build-city filtert en plaatst.
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const OUT_DIR = '.cache/gemeente-objecten';
const OUT = `${OUT_DIR}/objecten.json`;
const WFS = 'https://maps.groningen.nl/geoserver/ows';

export const LAYERS = Object.freeze({
  lichtmasten: 'geo-data:Lichtmasten gemeente Groningen',
  verkeerslichten: 'geo-data:Verkeerslichten gemeente Groningen',
  containersHuisvuil: 'geo-data:Containers_Huisvuil',
  containersGlas: 'geo-data:Containers_Glas',
  containersPapier: 'geo-data:Containers_Papier',
  containersTextiel: 'geo-data:Containers_Textiel',
  fonteinen: 'geo-data:Fonteinen_gemeente_Groningen',
  laadpalen: 'geo-data:Laadpalen_gemeente_Groningen',
  bruggen: 'geo-data:Bruggen_gemeente_Groningen',
  parkeerautomaten: 'geo_info:Parkeerautomaten gemeente Groningen',
});

export function wfsUrl(layer, bbox = FETCH_BBOX) {
  const q = new URLSearchParams({
    service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: layer,
    outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: `${bbox.join(',')},EPSG:4326`,
  });
  return `${WFS}?${q}`;
}

/** Eerste punt van een (Multi)Point-geometrie → [lon, lat]. */
const firstPoint = (g) => { let c = g?.coordinates; while (Array.isArray(c?.[0])) c = c[0]; return c; };

export function rowsFromGeoJson(doc) {
  return (doc.features ?? []).map((f) => {
    const c = firstPoint(f.geometry);
    return c ? { lon: c[0], lat: c[1], ...f.properties } : null;
  }).filter(Boolean);
}

async function fetchLayer(layer) {
  let last = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(wfsUrl(layer), { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(180_000) });
      if (res.status !== 200) { last = `HTTP ${res.status}`; await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); continue; }
      return rowsFromGeoJson(await res.json());
    } catch (e) { last = e.message; await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); }
  }
  throw new Error(`${layer}: ${last}`);
}

async function main() {
  const layers = {};
  for (const [key, name] of Object.entries(LAYERS)) {
    layers[key] = await fetchLayer(name);
    console.log(`${key}: ${layers[key].length}`);
  }
  if (!layers.lichtmasten.length) throw new Error('WFS gaf 0 lichtmasten');
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(`${OUT}.tmp`, JSON.stringify({ source: 'Straatobjecten gemeente Groningen (CC BY 4.0)', fetched: new Date().toISOString(), bbox: FETCH_BBOX, layers }));
  await rename(`${OUT}.tmp`, OUT);
  console.log(`→ ${OUT}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
