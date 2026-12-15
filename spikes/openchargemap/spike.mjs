import { fetchJson, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeChargers(rows, hasKey = true) { return { source: 'OpenChargeMap', apiKeyConfigured: hasKey, chargingLocations: rows.length, openDataLocations: rows.filter((r) => r.DataProvider?.IsOpenDataLicensed).length, verdict: !hasKey ? 'niet-direct-gebruiken-api-key-en-kleine-meerwaarde' : rows.length ? 'optioneel-voor-laadpaaldetails' : 'onvoldoende-data' }; }
async function main() {
  const key = process.env.OPENCHARGEMAP_API_KEY;
  if (!key) { writeResult('openchargemap', summarizeChargers([], false)); return; }
  const url = `https://api.openchargemap.io/v3/poi/?output=json&boundingbox=(53.20,6.54),(53.24,6.60)&maxresults=100&compact=true&verbose=false&opendata=true&key=${encodeURIComponent(key)}`;
  writeResult('openchargemap', summarizeChargers(await fetchJson(url), true));
}
runMain(import.meta.url, main);
