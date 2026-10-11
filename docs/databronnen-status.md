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
   voor individuele auto's. De NDW-**verkeersbordendatabase** is wel bruikbaar, zie hieronder (5).

## Nieuw gespiked 2026-10-11 (`spikes/ndw-verkeersborden`, `spikes/gemeente-objecten`)

### 5. NDW-verkeersbordendatabase: **gebruiken** (Middel)
`opendata.ndw.nu/verkeersborden_actueel_beeld_rd.geojson.gz` (~230 MB, dagelijks, ~1,97 mln borden NL, geen bbox-filter).
Centrum: **372 borden** (stad 20.428), OSM heeft er **0** (`traffic_sign`; stad 198). Per bord RVV-code, RD-positie, `bearing`,
zone (ZB/ZE), onderborden (tekst), foto-uitsnede. Positie mediaan 3,6 m van de weg (98% < 10 m); inhoud klopt met OSM
(zone 30: 14/16, eenrichting/inrijden verboden: 69/71). Nadelen: inventarisatie ~2022 (80% laatst gezien 2022), nul
`validated`, onderbord-pictogrammen (fiets/brommer) niet in de tekst, alleen "rode" RVV-codes. **Licentie niet expliciet
bij NDW** (RWS-kopieen CC0, Eindhoven-kopie CC BY): behandel als open met bronvermelding "NDW / HR Groep" en bevestig via info@ndw.nu.
- Game-feature: instanced bordenlaag (zone 30, inrijden verboden, eenrichting, parkeerverbod, zebra, gehandicapten, voorrang) + ijking van eenrichting/zone 30. Prioriteit **Middel**.
- Bewegwijzering (RWS Nationale bewegwijzering, publiek domein, `downloads.rijkswaterstaatdata.nl/bewegwijzering/`): slechts 9 wegwijzers in het centrum (1.091 in de stad), geen kijkrichting: **alleen referentie**. Fietsknooppunten: OSM 0 in centrum, **niet inplannen**.

### 6. Gemeente Groningen-objecten (WFS maps.groningen.nl, CC BY 4.0, maandelijks): **gebruiken**
| Laag | Centrum | OSM | Advies |
|---|---|---|---|
| Lichtmasten (soort: mast/wand/overspanning/grondspot) | 688 (40.892 totaal) | 5 | **Licht/Middel**: instanced lantaarns op echte posities, wandverlichting en overspanningen als eigen model |
| Verkeerslichten/VRI incl. voetgangerslicht en kasten | 83 | 5 | Licht: VRI-palen op echte plekken |
| Ondergrondse containers (rest/glas/papier/textiel) | 58 | 4 | Licht: containerzuilen |
| Parkeervakken (polygonen: betaald, vergunning, laden/lossen, invalide, elektrisch, taxi; langs/haaks/visgraat) | 336 | geen | **Middel**: vakmarkering en parkeerplekken met herkenbare typen (laag `MARKING`) |
| Parkeerautomaten (tarief) | 9 | 1 | Licht, samen met parkeervakken |
| Fonteinen / bruggen (naam, hoogte) / laadpalen | 3 / 6 / 5 | 3 / 2 / 2 | Licht: fonteinen en laadpalen; bruggennamen voor labels |
| Speelplekken (per toestel) | 5 | 1 | laag; relevant voor wijken, niet centrum |
**Bestaat niet als open data:** banken (OSM 92), kleine afvalbakken (OSM 27), fietsenrekken (OSM slechts 15: dun!), openbare kunst
(OSM 8; Wikidata/Commons). Fietsenrekken blijven dus een gat (Mapillary/handmatig).
ArcGIS Online van de gemeente (licentie onbekend, alleen referentie, navragen): abri's (9 centrum), reclame-straatmeubilair
(digitale vitrines, PRIS, plakzuilen, A0-borden, 39 nutskasten), lichtmasten met materiaal (60 gietijzeren masten in centrum, stand 2023), fietshubs, fietspaden,
monumenten + beeldbepalende panden (717). Past op het reclame-ontwerp, maar eerst licentie.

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
