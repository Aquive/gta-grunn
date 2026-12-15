# OpenChargeMap-spike

**Vraag:** rechtvaardigen laadpaallocaties een extra externe bron?  
**Run:** `OPENCHARGEMAP_API_KEY=... npm run spike:openchargemap`.

De API vereist een eigen sleutel en heeft gemengde databronlicenties. Zonder sleutel kan de dekking niet reproduceerbaar in CI worden gemeten. Laadpalen zijn bovendien een klein visueel detail en kunnen vaak uit OSM komen.

**Besluit: voorlopig niet direct gebruiken.** Alleen opnieuw beoordelen als actuele laadstatus gameplay wordt; gebruik anders OSM-locaties. Bron: [Open Charge Map API](https://www.openchargemap.org/develop/api), gebruiksvoorwaarden en licentie per provider.
