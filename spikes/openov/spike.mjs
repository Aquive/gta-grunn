import { fetchChecked, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeOpenOv(status, length) { return { source: 'OpenOV / OVapi', gtfsHttpStatus: status, gtfsBytes: length || null, verdict: status >= 200 && status < 400 ? 'gebruiken-voor-haltes-lijnen-en-dienstregeling' : 'endpoint-onbetrouwbaar-gebruik-osm-fallback' }; }
async function main() {
  const candidates = ['https://gtfs.ovapi.nl/nl/gtfs-nl.zip', 'https://gtfs.ovapi.nl/gtfs-rt/gtfs-openov-nl.zip']; let last;
  for (const url of candidates) { try { const res = await fetchChecked(url, { method: 'HEAD', timeoutMs: 20000 }); writeResult('openov', { endpoint: url, ...summarizeOpenOv(res.status, Number(res.headers.get('content-length'))) }); return; } catch (e) { last = e; } }
  throw last;
}
runMain(import.meta.url, main);
