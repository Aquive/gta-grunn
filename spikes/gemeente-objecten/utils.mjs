import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const pct = (n, total) => total ? Math.round((1000 * n) / total) / 10 : 0;

export function writeResult(slug, result) {
  const out = path.join(ROOT, '.cache/spikes');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, `${slug}.json`), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  return result;
}

export async function fetchChecked(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { 'User-Agent': 'gta-grun-data-spike/0.1', Accept: 'application/json,text/plain,*/*', ...(opts.headers ?? {}) }, signal: AbortSignal.timeout(opts.timeoutMs ?? 30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} voor ${url}`);
  return res;
}

export async function fetchJson(url, opts = {}) {
  return (await fetchChecked(url, opts)).json();
}

export const runMain = (metaUrl, main) => {
  if (process.argv[1] === fileURLToPath(metaUrl)) main().catch((e) => { console.error(e.message); process.exit(1); });
};

// RD (EPSG:28992) -> WGS84, benadering volgens Schreutelkamp/Strang van Hees (cm-nauwkeurig genoeg voor selecties).
export function rdToWgs(x, y) {
  const dx = (x - 155000) / 1e5, dy = (y - 463000) / 1e5;
  const lat = [[0,1,3235.65389],[2,0,-32.58297],[0,2,-0.24750],[2,1,-0.84978],[0,3,-0.06550],[2,2,-0.01709],[1,0,-0.00738],[4,0,0.00530],[2,3,-0.00039],[4,1,0.00033],[1,1,-0.00012]];
  const lon = [[1,0,5260.52916],[1,1,105.94684],[1,2,2.45656],[3,0,-0.81885],[1,3,0.05594],[3,1,-0.05607],[0,1,0.01199],[3,2,-0.00256],[1,4,0.00128],[0,2,0.00022],[2,0,-0.00022],[5,0,0.00026]];
  const sum = (t) => t.reduce((s, [p, q, k]) => s + k * dx ** p * dy ** q, 0) / 3600;
  return { lat: 52.15517440 + sum(lat), lon: 5.38720621 + sum(lon) };
}
export const haversineM = (a, b) => { const R = 6371000, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

export const CENTRE_RD = { xMin: 233600, xMax: 234300, yMin: 581800, yMax: 582400 };
export const overpassBbox = ({ xMin, xMax, yMin, yMax } = CENTRE_RD) => { const a = rdToWgs(xMin, yMin), b = rdToWgs(xMax, yMax); return `${a.lat.toFixed(5)},${a.lon.toFixed(5)},${b.lat.toFixed(5)},${b.lon.toFixed(5)}`; };

const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
export async function overpass(query, rounds = 4) {
  const errs = [];
  for (let r = 0; r < rounds; r++) {
    for (const ep of ENDPOINTS) {
      try { return await fetchJson(ep, { method: 'POST', body: new URLSearchParams({ data: query }), headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: '*/*' }, timeoutMs: 120000 }); } catch (e) { errs.push(e.message); }
    }
    await new Promise((res) => setTimeout(res, 8000 * (r + 1)));
  }
  throw new Error(errs.slice(-4).join(' | '));
}
