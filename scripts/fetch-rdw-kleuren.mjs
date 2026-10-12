// Haalt de landelijke kleurverdeling van personenauto's op uit RDW Open Data (CC0) met één aggregatie-query
// en schrijft src/lib/rdwKleurData.js. Run: npm run fetch:rdw-kleuren   (cache: .cache/rdw/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agg } from '../spikes/rdw/spike.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/lib/rdwKleurData.js');
// Zeldzame/onbruikbare waarden: CREME telt bij BEIGE, ROSE bij ROOD, de rest vervalt.
const FOLD = { CREME: 'BEIGE', ROSE: 'ROOD' };
const KNOWN = ['GRIJS', 'ZWART', 'WIT', 'BLAUW', 'ROOD', 'GROEN', 'BRUIN', 'GEEL', 'ORANJE', 'BEIGE', 'PAARS'];

const rows = await agg('eerste_kleur,count(*)', 'eerste_kleur', "voertuigsoort='Personenauto'", 'kleur-personenauto');
const sum = {};
for (const r of rows) { const k = FOLD[r.eerste_kleur] ?? r.eerste_kleur; if (KNOWN.includes(k)) sum[k] = (sum[k] ?? 0) + r.count; }
const total = Object.values(sum).reduce((a, b) => a + b, 0);
const share = Object.fromEntries(KNOWN.map((k) => [k, +((sum[k] ?? 0) / total).toFixed(4)]));
const body = `// Gegenereerd door scripts/fetch-rdw-kleuren.mjs - niet met de hand bewerken.
// Bron: RDW Open Data, Gekentekende voertuigen (m9d7-ebf2), CC0. Landelijk aandeel eerste_kleur, personenauto's (n = ${total}).
export const RDW_KLEUR_AANDEEL = ${JSON.stringify(share, null, 2)};
`;
fs.writeFileSync(OUT, body);
console.log('geschreven', OUT, share);
