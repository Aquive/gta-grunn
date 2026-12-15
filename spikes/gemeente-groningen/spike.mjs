import { fetchJson, pct, writeResult, runMain } from '../_shared/spike-utils.mjs';

const URL = 'https://maps.groningen.nl/geoserver/geo-data/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=geo-data%3ABomen%20gemeente%20Groningen&maxFeatures=500&outputFormat=application%2Fjson&srsName=EPSG%3A4326';

export function summarizeMunicipalTrees(features) {
  const keys = new Set(features.flatMap((f) => Object.keys(f.properties ?? {})));
  const matching = (re) => [...keys].filter((k) => re.test(k));
  const speciesFields = matching(/soort|species|boomnaam/i), heightFields = matching(/hoogte/i), yearFields = matching(/jaar|plant/i);
  const filled = (fields) => features.filter((f) => fields.some((k) => f.properties?.[k] != null && f.properties[k] !== '')).length;
  return { source: 'Gemeente Groningen Open Data – bomen', trees: features.length, fields: [...keys].sort(), completenessPercent: { species: pct(filled(speciesFields), features.length), height: pct(filled(heightFields), features.length), year: pct(filled(yearFields), features.length) }, verdict: features.length && speciesFields.length ? 'gebruiken-voor-bomen' : features.length ? 'gebruiken-voor-boomposities' : 'onvoldoende-data' };
}

async function main() { const doc = await fetchJson(URL); writeResult('gemeente-groningen', summarizeMunicipalTrees(doc.features ?? [])); }
runMain(import.meta.url, main);
