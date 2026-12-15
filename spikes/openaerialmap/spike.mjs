import { fetchJson, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeOam(features) {
  const dated = features.filter((f) => f.properties?.datetime || f.properties?.start_datetime).length;
  return { source: 'OpenAerialMap', images: features.length, dated, providers: [...new Set(features.map((f) => f.properties?.provider || f.properties?.platform).filter(Boolean))], verdict: features.length ? 'alleen-fallback-op-pdok-luchtfoto' : 'niet-gebruiken-geen-lokale-dekking' };
}
async function main() { const doc = await fetchJson('https://api.imagery.hotosm.org/stac/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ collections: ['openaerialmap'], bbox: [6.54, 53.20, 6.60, 53.24], limit: 100 }), timeoutMs: 45000 }); writeResult('openaerialmap', summarizeOam(doc.features ?? [])); }
runMain(import.meta.url, main);
