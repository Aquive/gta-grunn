import { fetchJson, pct, writeResult, runMain } from '../_shared/spike-utils.mjs';

const QUERY = `SELECT ?item ?itemLabel ?coord ?image WHERE {
  SERVICE wikibase:around { ?item wdt:P625 ?coord. bd:serviceParam wikibase:center "Point(6.5665 53.2194)"^^geo:wktLiteral; wikibase:radius "1". }
  OPTIONAL { ?item wdt:P18 ?image. }
  OPTIONAL { ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel) = "nl") }
} LIMIT 100`;
export function summarizeWikidata(bindings) {
  const unique = new Map(bindings.map((b) => [b.item?.value, b])).values(); const rows = [...unique];
  return { source: 'Wikidata', places: rows.length, completenessPercent: { dutchLabel: pct(rows.filter((r) => r.itemLabel?.value).length, rows.length), image: pct(rows.filter((r) => r.image?.value).length, rows.length) }, verdict: rows.length ? 'gebruiken-voor-landmarkmetadata' : 'onvoldoende-data' };
}
async function main() { const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(QUERY)}`; const doc = await fetchJson(url, { timeoutMs: 45000 }); writeResult('wikidata', summarizeWikidata(doc.results?.bindings ?? [])); }
runMain(import.meta.url, main);
