// NDW-verkeersbordendatabase + RWS Nationale bewegwijzering: bruikbaar voor het Groningse centrum?
// Run: node spikes/ndw-verkeersborden/spike.mjs  (eerste keer ~240 MB download, daarna gecachet in .cache/spikes-data/)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { Readable } from 'node:stream';
import { ROOT, CENTRE_RD, fetchChecked, pct, writeResult, runMain, rdToWgs, haversineM, overpass, overpassBbox } from './utils.mjs';

const NDW_URL = 'https://opendata.ndw.nu/verkeersborden_actueel_beeld_rd.geojson.gz';
const RWS = 'https://downloads.rijkswaterstaatdata.nl/bewegwijzering/';
// Ruimere selectie voor "de stad": Groningen + omgeving (speelgebied valt hier ruim binnen).
export const CITY_RD = { xMin: 224000, xMax: 241000, yMin: 576000, yMax: 590000 };
const DATA_DIR = path.join(ROOT, '.cache/spikes-data/ndw-verkeersborden');
const inBox = (x, y, b) => x >= b.xMin && x <= b.xMax && y >= b.yMin && y <= b.yMax;
const count = (arr, fn) => Object.fromEntries(Object.entries(arr.reduce((m, a) => { const k = fn(a); m[k] = (m[k] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]));
const top = (o, n) => Object.fromEntries(Object.entries(o).slice(0, n));

/** Streamt de ~240 MB gz-GeoJSON (1 regel, ~2 miljoen features) en houdt alleen punten in `box`. */
export async function streamFeatures(body, box) {
  const out = []; let total = 0, buf = '', first = true;
  const SEP = '{"type":"Feature","id"';
  const handle = (s) => {
    s = s.trim().replace(/,$/, '').replace(/\]\}$/, '');
    try { const f = JSON.parse(s); total++; const [x, y] = f.geometry.coordinates; if (inBox(x, y, box)) out.push(f); } catch { /* afgekapt stuk */ }
  };
  for await (const chunk of body) {
    buf += chunk;
    if (first) { buf = buf.replace(/^\{"type":"FeatureCollection","features":\[/, ''); first = false; }
    const parts = buf.split(SEP); buf = SEP + parts.pop();
    for (const p of parts) if (p) handle(SEP + p);
  }
  handle(buf);
  return { features: out, total };
}

async function loadNdw() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const cache = path.join(DATA_DIR, 'stad.json');
  const head = await fetch(NDW_URL, { method: 'HEAD', headers: { 'User-Agent': 'gta-grun-data-spike/0.1' } });
  const lastModified = head.headers.get('last-modified');
  if (fs.existsSync(cache)) { const c = JSON.parse(fs.readFileSync(cache, 'utf8')); if (c.lastModified === lastModified) return c; }
  const res = await fetchChecked(NDW_URL, { timeoutMs: 600000 });
  const gunzip = zlib.createGunzip(); gunzip.setEncoding('utf8');
  const { features, total } = await streamFeatures(Readable.fromWeb(res.body).pipe(gunzip), CITY_RD);
  const doc = { lastModified, total, features };
  fs.writeFileSync(cache, JSON.stringify(doc));
  return doc;
}

export function summarizeSigns(features, box) {
  const f = features.filter((x) => inBox(...x.geometry.coordinates, box));
  const p = (x) => x.properties;
  const years = count(f, (x) => (p(x).lastSeenOn ?? '').slice(0, 4));
  const firstYears = count(f, (x) => (p(x).firstSeenOn ?? '').slice(0, 4));
  const sub = f.flatMap((x) => p(x).textSigns ?? []);
  // dubbelen: zelfde code op dezelfde meter
  let dup = 0; const seen = new Map();
  for (const x of f) { const [a, b] = x.geometry.coordinates; const k = `${p(x).rvvCode}:${Math.round(a)}:${Math.round(b)}`; if (seen.has(k)) dup++; seen.set(k, 1); }
  return {
    signs: f.length,
    status: count(f, (x) => p(x).status),
    validatedPercent: pct(f.filter((x) => p(x).validated === 'j').length, f.length),
    rvvCodes: top(count(f, (x) => p(x).rvvCode), 25),
    distinctRvvCodes: new Set(f.map((x) => p(x).rvvCode)).size,
    lastSeenYear: years, firstSeenYear: firstYears,
    fillPercent: Object.fromEntries(['bearing', 'side', 'placement', 'roadName', 'imageUrl', 'fraction', 'drivingDirection', 'blackCode', 'zoneCode'].map((k) => [k, pct(f.filter((x) => p(x)[k] != null && p(x)[k] !== '').length, f.length)])),
    withSubSign: f.filter((x) => p(x).textSigns?.length).length,
    subSignTypes: count(sub, (t) => t.type),
    subSignTextEmptyPercent: pct(sub.filter((t) => !t.text).length, sub.length),
    subSignTexts: top(count(sub.filter((t) => t.text), (t) => `${t.type}:${t.text}`), 10),
    speedZones: count(f.filter((x) => /^A[12]$/.test(p(x).rvvCode)), (x) => `${p(x).rvvCode}${p(x).zoneCode ? '/' + p(x).zoneCode : ''}:${p(x).blackCode ?? '?'}`),
    sameCodeSameMetre: dup,
  };
}

// Kleine lokale projectie (m) rond het centrum: genoeg voor afstanden < 1 km.
const toLocal = (ll) => ({ x: (ll.lon - 6.5667) * 111320 * Math.cos(53.219 * Math.PI / 180), y: (ll.lat - 53.219) * 110574 });
function distToSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
export function nearestWay(sign, ways) {
  const pt = toLocal(rdToWgs(...sign.geometry.coordinates));
  let best = { d: Infinity, way: null };
  for (const w of ways) for (let i = 1; i < w.pts.length; i++) { const d = distToSegment(pt, w.pts[i - 1], w.pts[i]); if (d < best.d) best = { d, way: w }; }
  return best;
}

async function osmComparison(centre) {
  const b = overpassBbox(CENTRE_RD);
  const q = `[out:json][timeout:90];(node["traffic_sign"](${b});node[~"^traffic_sign:"~"."](${b});node["highway"~"^(give_way|stop)$"](${b});node["information"="guidepost"](${b});node["network:type"="node_network"](${b});way["highway"](${b});way["highway"]["maxspeed"](${b}););out tags geom;`;
  const doc = await overpass(q);
  const els = doc.elements;
  const ways = els.filter((e) => e.type === 'way' && e.geometry && !/^(footway|steps|path|cycleway|pedestrian|service|track)$/.test(e.tags.highway) || (e.type === 'way' && e.tags?.highway === 'pedestrian'))
    .map((e) => ({ tags: e.tags, pts: e.geometry.map((g) => toLocal({ lat: g.lat, lon: g.lon })) }));
  const nodes = els.filter((e) => e.type === 'node');
  const osm = { trafficSignNodes: nodes.filter((n) => n.tags.traffic_sign || Object.keys(n.tags).some((k) => k.startsWith('traffic_sign:'))).length, giveWay: nodes.filter((n) => n.tags.highway === 'give_way').length, stop: nodes.filter((n) => n.tags.highway === 'stop').length, guideposts: nodes.filter((n) => n.tags.information === 'guidepost').length, nodeNetwork: nodes.filter((n) => n.tags['network:type'] === 'node_network').length, waysWithMaxspeed: els.filter((e) => e.type === 'way' && e.tags.maxspeed).length };
  // Positie-/inhoudstoets: ligt het bord bij een weg, en komt de inhoud overeen met OSM?
  const dists = centre.map((s) => nearestWay(s, ways));
  const sortedD = dists.map((x) => x.d).sort((a, b) => a - b);
  const q50 = sortedD[Math.floor(sortedD.length / 2)], q90 = sortedD[Math.floor(sortedD.length * 0.9)];
  const zone30 = centre.map((s, i) => [s, dists[i]]).filter(([s]) => s.properties.rvvCode === 'A1' && s.properties.blackCode === '30');
  const zone30Ok = zone30.filter(([, d]) => d.way && /^30$/.test(d.way.tags.maxspeed ?? ''));
  const oneWay = centre.map((s, i) => [s, dists[i]]).filter(([s]) => ['C2', 'C3'].includes(s.properties.rvvCode));
  const oneWayOk = oneWay.filter(([, d]) => d.way && (d.way.tags.oneway || d.way.tags.highway === 'pedestrian' || /^(no|destination)$/.test(d.way.tags.motor_vehicle ?? d.way.tags.access ?? '')));
  const prio = centre.filter((s) => ['B6', 'B7'].includes(s.properties.rvvCode));
  const prioNear = prio.filter((s) => nodes.some((n) => ['give_way', 'stop'].includes(n.tags.highway) && haversineM(rdToWgs(...s.geometry.coordinates), { lat: n.lat, lon: n.lon }) < 15));
  return {
    osm,
    positionCheck: { signsChecked: dists.length, medianDistToRoadM: Math.round(q50 * 10) / 10, p90DistToRoadM: Math.round(q90 * 10) / 10, within10mPercent: pct(sortedD.filter((d) => d <= 10).length, sortedD.length) },
    contentCheck: {
      speed30SignsWhereNearestWayHasMaxspeed30: `${zone30Ok.length}/${zone30.length}`,
      oneWaySignsNearOnewayOrRestrictedWay: `${oneWayOk.length}/${oneWay.length}`,
      priorityB6B7WithOsmGiveWayOrStopWithin15m: `${prioNear.length}/${prio.length}`,
    },
  };
}

async function rwsBewegwijzering() {
  const get = async (f) => (await (await fetchChecked(RWS + f, { timeoutMs: 120000 })).arrayBuffer());
  const dec = (b) => new TextDecoder('latin1').decode(b);
  const ww = dec(await get('wwxy.csv')).split(/\r?\n/).slice(1).map((l) => l.split(','));
  const kp = dec(await get('kpxy.csv')).split(/\r?\n/).map((l) => l.split(','));
  const dl = new Map();
  for (const l of dec(await get('doelen_nbd.csv')).split(/\r?\n/).slice(1)) { const [n, d] = l.split(','); if (n) (dl.get(n) ?? dl.set(n, []).get(n)).push(d); }
  const sel = (box) => ww.filter((r) => inBox(+r[1], +r[2], box));
  const centre = sel(CENTRE_RD);
  return {
    source: 'Rijkswaterstaat Nationale bewegwijzering (NBd), publiek domein',
    wegwijzersNederland: ww.length - 1, kruispuntenNederland: kp.length - 1,
    wegwijzersCentrum: centre.length, wegwijzersStad: sel(CITY_RD).length,
    kruispuntenCentrum: kp.filter((r) => inBox(+r[1], +r[2], CENTRE_RD)).length,
    velden: ['kpnr', 'x', 'y', 'wwnr', 'soort', 'klasse'],
    voorbeeldDoelenCentrum: centre.map((r) => dl.get(r[0] + r[3])).filter(Boolean).slice(0, 5),
    opmerking: 'alleen locatie + doellijst (tekst niet altijd volledig); geen kijkrichting, geen pijlen/kleur; per kruispunt een situatieschets-PNG',
  };
}

async function main() {
  const ndw = await loadNdw();
  const centre = ndw.features.filter((x) => inBox(...x.geometry.coordinates, CENTRE_RD));
  const result = {
    source: 'NDW verkeersbordendatabase (opendata.ndw.nu, actueel beeld)',
    file: { url: NDW_URL, lastModified: ndw.lastModified, totalSignsNetherlands: ndw.total, format: 'GeoJSON (RD of WGS84) of CSV, dagelijks bijgewerkt, ~230 MB gz, geen bbox-filter' },
    centre: summarizeSigns(ndw.features, CENTRE_RD),
    city: summarizeSigns(ndw.features, CITY_RD),
  };
  try { Object.assign(result, await osmComparison(centre)); } catch (e) { result.osmError = e.message; }
  try { result.bewegwijzering = await rwsBewegwijzering(); } catch (e) { result.bewegwijzeringError = e.message; }
  result.verdict = centre.length > 100 ? 'gebruiken-voor-verkeersborden-uit-ndw' : 'onvoldoende-data';
  writeResult('ndw-verkeersborden', result);
}
runMain(import.meta.url, main);
