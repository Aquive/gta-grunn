import { fetchChecked, writeResult, runMain } from '../_shared/spike-utils.mjs';

export function summarizeNdw(html) {
  const products = [...html.matchAll(/href="([^"]+\.(?:xml|json|csv)(?:\.gz)?)"/gi)].map((m) => m[1]);
  const useful = products.filter((p) => /intens|snel|travel|meet/i.test(p));
  return { source: 'NDW Open Data', listedProducts: products.length, trafficProducts: useful.slice(0, 20), verdict: useful.length ? 'alleen-voor-verkeerskalibratie' : 'onvoldoende-data' };
}
async function main() { const html = await (await fetchChecked('https://opendata.ndw.nu/')).text(); writeResult('ndw', summarizeNdw(html)); }
runMain(import.meta.url, main);
