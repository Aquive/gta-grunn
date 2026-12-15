import { fetchJson, writeResult, runMain } from '../_shared/spike-utils.mjs';

const API = 'https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1';
export function summarize3dBasis(collections, items) {
  const downloads = (items.features ?? []).map((f) => f.properties ?? {}).filter((p) => p.download_link);
  const years = [...new Set(downloads.map((p) => p.jaargang_luchtfoto).filter(Boolean))].sort();
  return { source: 'PDOK 3D Basisvoorziening', collections: collections.collections?.length ?? 0, sampledDownloads: downloads.length, years, formats: [...new Set(downloads.map((p) => String(p.download_link).split('.').at(-1)))], verdict: downloads.length ? 'alleen-aanvulling-op-3dbag-bgt-ahn' : 'onvoldoende-data' };
}
async function main() {
  const [collections, items] = await Promise.all([fetchJson(`${API}/collections?f=json`), fetchJson(`${API}/collections/basisbestand_gebouwen_terreinen/items?f=json&limit=10`)]);
  writeResult('pdok-3d-basisvoorziening', summarize3dBasis(collections, items));
}
runMain(import.meta.url, main);
