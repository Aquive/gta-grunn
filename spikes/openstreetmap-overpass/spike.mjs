import { fetchJson, writeResult, runMain } from '../_shared/spike-utils.mjs';

const ENDPOINT = 'https://overpass.kumi.systems/api/interpreter';
const QUERY = `[out:json][timeout:20];(nwr["amenity"~"^(cafe|restaurant|bar|bicycle_parking)$"](53.214,6.552,53.225,6.582);nwr["shop"](53.214,6.552,53.225,6.582);nwr["tourism"](53.214,6.552,53.225,6.582);node["highway"="traffic_signals"](53.214,6.552,53.225,6.582););out center tags 600;`;
export function summarizeOverpass(elements) {
  const categories = {};
  for (const e of elements) for (const k of ['amenity', 'shop', 'tourism', 'highway']) if (e.tags?.[k]) categories[`${k}=${e.tags[k]}`] = (categories[`${k}=${e.tags[k]}`] ?? 0) + 1;
  return { source: 'OpenStreetMap Overpass', objects: elements.length, named: elements.filter((e) => e.tags?.name).length, topCategories: Object.fromEntries(Object.entries(categories).sort((a, b) => b[1] - a[1]).slice(0, 20)), verdict: elements.length ? 'gebruiken-voor-gerichte-objectimports' : 'onvoldoende-data' };
}
async function main() { const body = new URLSearchParams({ data: QUERY }); const doc = await fetchJson(ENDPOINT, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeoutMs: 45000 }); writeResult('openstreetmap-overpass', summarizeOverpass(doc.elements ?? [])); }
runMain(import.meta.url, main);
