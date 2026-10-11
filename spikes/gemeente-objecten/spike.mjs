// Gemeente Groningen: open objectdata voor straatmeubilair/inrichting (WFS maps.groningen.nl + ArcGIS Online) vs OSM.
// Run: node spikes/gemeente-objecten/spike.mjs  -> .cache/spikes/gemeente-objecten.json
import { CENTRE_RD, fetchJson, fetchChecked, pct, writeResult, runMain, rdToWgs, haversineM, overpass, overpassBbox } from './utils.mjs';

const WFS = 'https://maps.groningen.nl/geoserver/ows';
const CKAN = 'https://data.overheid.nl/data/api/3/action/package_show?id=';
const ARCGIS = 'https://services2.arcgis.com/chCSiGO4ORzXeSGk/arcgis/rest/services';
const bboxRd = `${CENTRE_RD.xMin},${CENTRE_RD.yMin},${CENTRE_RD.xMax},${CENTRE_RD.yMax},EPSG:28992`;

// categorie -> WFS-lagen, CKAN-dataset (licentie/bijwerkfrequentie) en bijbehorende OSM-selectie
export const CATEGORIES = [
  { id: 'lantaarnpalen', layers: ['geo-data:Lichtmasten gemeente Groningen'], ckan: 'groningen-openbare-verlichting-gemeente-groningen', osm: ['node["highway"="street_lamp"]'], kind: 'point' },
  { id: 'verkeerslichten', layers: ['geo-data:Verkeerslichten gemeente Groningen'], ckan: 'groningen-openbare-verlichting-gemeente-groningen', osm: ['node["highway"="traffic_signals"]'], kind: 'point' },
  { id: 'afvalcontainers', layers: ['geo-data:Containers_Glas', 'geo-data:Containers_Huisvuil', 'geo-data:Containers_Papier', 'geo-data:Containers_Textiel'], ckan: 'groningen-containers-gemeente-groningen', osm: ['nwr["amenity"="recycling"]', 'nwr["amenity"="waste_disposal"]'], kind: 'point' },
  { id: 'afvalbakken', layers: [], osm: ['node["amenity"="waste_basket"]'], kind: 'point' },
  { id: 'banken', layers: [], osm: ['node["amenity"="bench"]', 'node["leisure"="picnic_table"]'], kind: 'point' },
  { id: 'fietsenrekken', layers: [], osm: ['nwr["amenity"="bicycle_parking"]'], kind: 'point' },
  { id: 'openbare-kunst', layers: [], osm: ['nwr["tourism"="artwork"]'], kind: 'point' },
  { id: 'speelplekken', layers: ['geo-data:Speelplekken_gemeente_Groningen'], ckan: 'groningen-speelplekken-gemeente-groningen', osm: ['nwr["leisure"="playground"]', 'node["playground"]'], kind: 'point' },
  { id: 'parkeervakken', layers: ['geo_info:Parkeervakken gemeente Groningen'], ckan: 'groningen-parkeervakken-gemeente-groningen', osm: ['way["amenity"="parking"]', 'nwr["amenity"="parking_space"]', 'way["parking:left"]', 'way["parking:right"]', 'way["parking:both"]'], kind: 'polygon' },
  { id: 'parkeerautomaten', layers: ['geo_info:Parkeerautomaten gemeente Groningen'], ckan: 'groningen-parkeerautomaten-gemeente-groningen', osm: ['node["amenity"="vending_machine"]["vending"="parking_tickets"]', 'node["amenity"="payment_terminal"]'], kind: 'point' },
  { id: 'fonteinen', layers: ['geo-data:Fonteinen_gemeente_Groningen'], osm: ['nwr["amenity"="fountain"]'], kind: 'point' },
  { id: 'bruggen', layers: ['geo-data:Bruggen_gemeente_Groningen'], osm: ['way["bridge"="yes"]["highway"]'], kind: 'point' },
  { id: 'laadpalen', layers: ['geo-data:Laadpalen_gemeente_Groningen'], osm: ['nwr["amenity"="charging_station"]'], kind: 'point' },
  { id: 'bushaltes-abris', layers: ['geo-data:Bushaltes gemeente Groningen'], ckan: 'groningen-openbare-verlichting-gemeente-groningen', osm: ['node["highway"="bus_stop"]', 'nwr["amenity"="shelter"]'], kind: 'point' },
  { id: 'sensoren-camera', layers: ['geo-data:Sensorenregister gemeente Groningen'], osm: ['node["man_made"="surveillance"]'], kind: 'point' },
];

// ArcGIS Online-lagen van de gemeente (geen open-data-licentie vermeld): alleen aantallen als referentie.
export const ARCGIS_ITEMS = [
  ['Reclamedragen_straatmeubilair', 'Abri', 'abri\'s'], ['Reclamedragen_straatmeubilair', 'Digitale reclamevitrine', 'digitale reclamevitrines'], ['Reclamedragen_straatmeubilair', 'PRIS', 'PRIS-borden'],
  ['Reclamedragen_straatmeubilair', 'Plakzuilen', 'plakzuilen'], ['Reclamedragen_straatmeubilair', 'Nutskasten', 'nutskasten'], ['Reclamedragen_straatmeubilair', 'A0 - 2sign', 'A0/2sign reclameborden'],
  ['Reclamedragen_straatmeubilair', 'A0/1/2 - Derden', 'reclameborden derden'], ['Beweegbare_bruggen', null, 'beweegbare bruggen'], ['Fietshubs', null, 'fietshubs'], ['Fietspaden_Groningen', null, 'fietspaden'], ['Monumenten_en_Beeldbep__panden', null, 'monumenten en beeldbepalende panden'],
];

const wfsUrl = (layer, extra) => `${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeNames=${encodeURIComponent(layer)}&srsName=EPSG:28992&${extra}`;
const hits = async (layer, bbox) => { const t = await (await fetchChecked(wfsUrl(layer, `${bbox ? `bbox=${bboxRd}&` : ''}resultType=hits`), { timeoutMs: 60000 })).text(); return Number((t.match(/numberMatched="(\d+)"/) ?? [])[1] ?? NaN); };
const centreFeatures = async (layer) => (await fetchJson(wfsUrl(layer, `bbox=${bboxRd}&outputFormat=application/json`), { timeoutMs: 90000 })).features ?? [];

const firstPoint = (g) => { let c = g.coordinates; while (Array.isArray(c[0])) c = c[0]; return c; };
const NOISE = /^(LATITUDE|LONGITUDE|LAT|LON|X_COORDINAAT|Y_COORDINAAT|xcod|ycod|OBJECTID|objectid|SHAPE_.*)$/;

/** Veldanalyse: vulling per veld en categoriewaarden (<= 25 verschillend). */
export function summarizeFeatures(features) {
  const keys = [...new Set(features.flatMap((f) => Object.keys(f.properties ?? {})))].filter((k) => !NOISE.test(k));
  const fill = {}, categories = {};
  for (const k of keys) {
    const vals = features.map((f) => f.properties?.[k]).filter((v) => v != null && String(v).trim() !== '');
    fill[k] = pct(vals.length, features.length);
    const distinct = new Set(vals);
    if (distinct.size > 0 && distinct.size <= 25 && vals.some((v) => typeof v === 'string')) categories[k] = Object.fromEntries([...distinct].map((d) => [d, vals.filter((v) => v === d).length]).sort((a, b) => b[1] - a[1]).slice(0, 12));
  }
  const pts = features.filter((f) => f.geometry).map((f) => firstPoint(f.geometry).join(','));
  return { fields: keys, fillPercent: fill, categories, duplicatePositions: pts.length - new Set(pts).size, geometry: features[0]?.geometry?.type ?? null };
}

// lokale projectie rond het centrum (m) voor nabijheidscontroles
const toLocal = (ll) => ({ x: (ll.lon - 6.5667) * 111320 * Math.cos(53.219 * Math.PI / 180), y: (ll.lat - 53.219) * 110574 });
export function matchShare(rdPoints, osmPoints, radiusM) {
  if (!rdPoints.length) return null;
  const o = osmPoints.map(toLocal);
  const near = rdPoints.filter((p) => { const l = toLocal(rdToWgs(...p)); return o.some((q) => Math.hypot(l.x - q.x, l.y - q.y) <= radiusM); });
  return pct(near.length, rdPoints.length);
}

async function ckanInfo(id) {
  if (!id) return null;
  try {
    const r = (await fetchJson(CKAN + id)).result;
    return { license: r.license_id?.replace('http://creativecommons.org/licenses/', 'cc:'), modified: r.metadata_modified?.slice(0, 10), frequency: /Updatefrequentie:\s*\n*\s*([^\n]+)/i.exec(r.notes ?? '')?.[1]?.trim() ?? null, limitation: /Beperking:\s*\n*\s*([^\n]+)/i.exec(r.notes ?? '')?.[1]?.trim() ?? null, page: `https://data.overheid.nl/dataset/${id}` };
  } catch (e) { return { error: e.message }; }
}

async function osmCentre() {
  const b = overpassBbox(CENTRE_RD);
  const result = {};
  for (const c of CATEGORIES) {
    const q = `[out:json][timeout:60];(${c.osm.map((s) => `${s}(${b});`).join('')});out tags center;`;
    const els = (await overpass(q)).elements;
    result[c.id] = { count: els.length, points: els.map((e) => ({ lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon })).filter((p) => p.lat != null), tags: els };
  }
  return result;
}

async function arcgisCount(item, layerName) {
  const url = `${ARCGIS}/${item}/FeatureServer`;
  const meta = await fetchJson(`${url}?f=json`);
  const layer = layerName ? meta.layers.find((l) => l.name === layerName) : meta.layers[0];
  if (!layer) return { error: 'laag niet gevonden' };
  const cnt = async (extra) => (await fetchJson(`${url}/${layer.id}/query?where=1%3D1&returnCountOnly=true&f=json${extra}`)).count;
  const env = `&geometry=${CENTRE_RD.xMin},${CENTRE_RD.yMin},${CENTRE_RD.xMax},${CENTRE_RD.yMax}&geometryType=esriGeometryEnvelope&inSR=28992&spatialRel=esriSpatialRelIntersects`;
  return { layer: layer.name, centre: await cnt(env), all: await cnt('') };
}

/** ArcGIS-laag Lichtmasten08112023 heeft extra velden (materiaal, mastomschrijving) die de open WFS-laag mist. */
async function lampMaterials() {
  const url = `${ARCGIS}/Lichtmasten08112023/FeatureServer/0/query?where=1%3D1&geometry=${CENTRE_RD.xMin},${CENTRE_RD.yMin},${CENTRE_RD.xMax},${CENTRE_RD.yMax}&geometryType=esriGeometryEnvelope&inSR=28992&outFields=*&resultRecordCount=2000&f=json`;
  const a = (await fetchJson(url, { timeoutMs: 60000 })).features.map((f) => f.attributes);
  const count = (k) => Object.fromEntries(Object.entries(a.reduce((m, x) => { const v = x[k] ?? '?'; m[v] = (m[v] ?? 0) + 1; return m; }, {})).sort((p, q) => q[1] - p[1]).slice(0, 8));
  return { lampsInCentre: a.length, material: count('mast_Materiaal'), topMastTypes: count('basisproductnaam'), updatedMax: new Date(Math.max(...a.map((x) => x.updated ?? 0))).toISOString().slice(0, 10) };
}

async function main() {
  const osm = await osmCentre();
  const categories = {};
  for (const c of CATEGORIES) {
    const o = osm[c.id];
    const entry = { osm: { centre: o.count, topTags: Object.entries(o.tags.reduce((m, e) => { const t = e.tags?.recycling_type ?? e.tags?.bicycle_parking ?? e.tags?.artwork_type ?? e.tags?.bench ?? e.tags?.parking ?? ''; if (t) m[t] = (m[t] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5) } };
    if (c.layers.length) {
      const perLayer = {}; let feats = [], total = 0;
      for (const l of c.layers) {
        try { const f = await centreFeatures(l); const t = await hits(l, false); perLayer[l] = { centre: f.length, municipality: t }; feats = feats.concat(f); total += t; } catch (e) { perLayer[l] = { error: e.message }; }
      }
      entry.exists = true; entry.endpoint = `${WFS} (WFS 2.0, ${c.layers.join(' + ')})`;
      entry.centre = feats.length; entry.municipality = total; entry.perLayer = perLayer;
      entry.ckan = await ckanInfo(c.ckan);
      if (feats.length) {
        Object.assign(entry, summarizeFeatures(feats));
        if (c.kind === 'point') entry.osmMatch15mPercent = matchShare(feats.map((f) => firstPoint(f.geometry)), o.points, 15);
        entry.sample = feats.slice(0, 2).map((f) => f.properties);
      }
      entry.osmCompleteness = feats.length && o.count ? `OSM heeft ${o.count} tegenover ${feats.length} gemeentelijke objecten (${pct(o.count, feats.length)}%)` : (feats.length ? 'OSM heeft er 0' : null);
    } else { entry.exists = false; entry.note = 'geen gemeentelijke WFS-/open-datalaag gevonden (CKAN data.overheid.nl, geoserver, ArcGIS Hub)'; }
    categories[c.id] = entry;
  }
  const arcgis = {};
  for (const [item, layer, label] of ARCGIS_ITEMS) { try { arcgis[label] = await arcgisCount(item, layer); } catch (e) { arcgis[label] = { error: e.message }; } }
  try { arcgis['lichtmasten-materiaal (ArcGIS 2023)'] = await lampMaterials(); } catch (e) { arcgis['lichtmasten-materiaal (ArcGIS 2023)'] = { error: e.message }; }
  writeResult('gemeente-objecten', {
    source: 'Gemeente Groningen: maps.groningen.nl GeoServer (WFS) + ArcGIS Online (groningen.maps.arcgis.com), vergeleken met OSM Overpass',
    area: CENTRE_RD, categories, arcgisOnlineNietOpen: arcgis,
    verdict: 'gebruiken: lantaarnpalen, containers, parkeervakken/-automaten, speelplekken, fonteinen, laadpalen; niet beschikbaar: banken, fietsenrekken, afvalbakken, openbare kunst',
  });
}
runMain(import.meta.url, main);
