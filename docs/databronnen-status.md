# Databronnen — stand van zaken (na de spikes)

Samenvatting van de 20 bron-spikes (`spikes/<bron>/README.md`, draaien met `npm run spikes:all`, uitkomsten in
`.cache/spikes/`) en wat het spel er nu mee doet. Achtergrond en links: `docs/gta-grunn-openbare-databronnen.md`.
Bijgewerkt 2026-10-10.

## Al in gebruik
| Bron | Waarvoor | Licentie |
|---|---|---|
| 3DBAG | gebouwvolumes, daken, hoogtes (`fetch:bag` → `build:city`) | CC BY 4.0 |
| BAG (PDOK) | gebruiksdoel, bouwjaar → gevelkeuze | CC0 |
| BGT + IMGeo-plus | alle grondvlakken, materiaal via `plus_fysiek_voorkomen` (`src/lib/bgt.js`) | CC0 |
| OpenStreetMap / Overpass | wegen, toegang, eenrichting, afslagverboden, barrières, busroutes, POI's, bomen (deels) | ODbL |
| AHN | kade- en brughoogtes, terrein | CC0 |
| PDOK Luchtfoto | dakkleuren (`fetch:aerial` → `roof-colors`), niet als textuur | CC BY 4.0 |
| Rijksmonumentenregister (RCE) | monumentbordjes, gevelverrijking | open (RCE) |
| Mapillary | gevelkleuren/fotogevels (experiment; licentievraag open, zie backlog) | CC BY-SA 4.0 |
| Wikimedia Commons | landmarkreferentie, alleen met attributie per foto | per foto |

## Nuttig, nog niet gebruikt (staan op `docs/backlog.md`)
1. **Bomenbestand gemeente Groningen** — grootste winst. WFS met per boom positie, NL+Latijnse soort, hoogteklasse,
   kiemjaar, eigenaar, monumentaal; steekproef 100% gevuld, maandelijks bijgewerkt, **CC BY 4.0**
   ([data.overheid.nl](https://data.overheid.nl/dataset/2aa46314-58cd-432f-844f-891bd9d38bb2)). Vult de 811 lege
   boomspiegels en geeft de echte soort per plek. Spike: `spikes/gemeente-groningen`.
2. **OpenOV / OVapi GTFS** — CC0, landelijke feed ~259 MB, offline filteren op Groningen. Lijnnummers + bestemming op
   bussen, haltenamen bij abri's, lijnen en dienstregeling. OSM-busroutes blijven fallback. Realtime is een aparte stap.
3. **Wikidata** — CC0. Officiële namen, omschrijving, bouwjaar, afbeelding per landmark (99% NL-label, 84% beeld
   binnen 1 km). Voor infokaartjes in de bekijkmodus (E) en minimap-labels. SPARQL klein houden (502 bij zware queries).
4. **NDW** — alleen om verkeersdrukte/snelheid per hoofdweg te ijken (grote landelijke DATEX/XML-bestanden). Niet
   voor individuele auto's. NDW-**verkeersbordendatabase** is nog niet gespiked (nodig voor het Zwaar-punt
   weginrichting).

## Getest en leeg / niet bruikbaar
- **BGT-puntobjecten** (`bord`, `paal`, `straatmeubilair`, `vegetatieobject_punt`, `put`, `kast`, `mast`, `bak`,
  `weginrichtingselement_punt/vlak`): in het centrum (RD 233600–234300 × 581800–582400) **0 objecten** — de gemeente
  vult de IMGeo-plusobjecten niet. Wel gevuld: `scheiding_lijn` (kademuur 270, muur 86, hek 25) en
  `weginrichtingselement_lijn` (alleen molgoot). Verkeersborden/palen/banken dus uit OSM of NDW. (Getest 2026-10-10.)
- **OpenStreetMap 3D-tags**: 5,4% van de gebouwen heeft een 3D-tag → alleen verrijking.

## Alleen fallback / niet inplannen
- PDOK 3D Basisvoorziening (grover en ouder dan 3DBAG+BGT+AHN), OpenAerialMap, OSM-historie (alleen voor historische
  scenario's), OpenChargeMap (eigen API-key, weinig zichtbare winst).

## Regels
- Elke nieuwe bron: `src/credits.js` + bronnentabel in `README.md`.
- Tokens alleen in `.env.local`; nooit in client-code. Ruwe downloads in `.cache/`/`data/` (gitignored).
