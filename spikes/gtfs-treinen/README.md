# Spike: treinen van/naar Groningen in de OpenOV-GTFS

Datum feed: OVapi `gtfs-nl.zip` versie 9630 (10-10-2026 t/m 12-12-2026), dienstdagen wk = 2026-12-01 (di), sa = 2026-12-05, su = 2026-12-06 (`representativeDays`). Licentie GTFS: CC0; OSM-spoor: ODbL (staat al in `src/credits.js`).

Reproduceren: `node spikes/gtfs-treinen/spike.mjs` (leest `.cache/gtfs/gtfs-nl.zip`, ~10 s, schrijft `.cache/spikes/gtfs-treinen.json`).

## Vraag
Bevat de feed die we al ophalen ook de treinen van/naar Groningen (NS, Arriva, evt. Europaspoor), met genoeg detail (tijd, bestemming, vervoerder, spoor) voor een treinschema en spelbezetting van het station?

## Bevindingen
- Ja. 180 routes met `route_type` 2. Stations in de feed: Groningen (`stoparea:17808`, IFF `gn`, perrons `platform_code` 1 t/m 7), Groningen Europapark (`18059`, spoor 1-4) en Groningen Noord (`17826`, spoor 1-2). Alleen NS en Arriva; Europaspoor (Eemshaven-Roodeschool-goederen) en DB/Leer komen alleen als Arriva-"Sneltrein -> Leer" voor (Arriva rijdt de Leer-dienst); geen goederentreinen.
- Ritten langs Groningen hoofdstation (aankomsten = vertrekken): werkdag 544 (NS 176, Arriva 368), zaterdag 471, zondag 335. Per uur overdag 26-34 ritten op werkdag, 26 zaterdag, 19 zondag; 's nachts (00-04 u) ~0-1. Daarvan begint/eindigt ca. 30% op Groningen (164 begin, 162 eind, 218 doorgaand op werkdag).
- Soorten (`trip_long_name`): NS Intercity (76 wk) naar Schiphol/Den Haag; NS Sprinter (100) naar Zwolle/Assen; Arriva Sneltrein (125) en Stoptrein (243): Leeuwarden, Zuidhorn, Eemshaven, Roodeschool, Delfzijl, Veendam, Winschoten, Bad Nieuweschans, Leer.
- Spoorbezetting (wk): spoor 1 Arriva 86, spoor 2 Arriva 165, spoor 3 Arriva 103, spoor 4 NS 47 (IC Den Haag), spoor 5 NS 42 (IC Schiphol), spoor 6 NS 72 (Sprinter Zwolle/Assen), spoor 7 NS/Arriva 29 (Zwolle). Met `platform_code` gevuld bij alle ritten.
- Hoeveel tegelijk: gemiddeld 0,6 trein stilstaand op het station (wk 05-23 u), maximaal 2. Let op: GTFS heeft minuutresolutie en veel ritten hebben aankomst = vertrek (326 van 544 op wk, gemiddelde standtijd 1,2 min, max 6 min); een speelbare standtijd (2-3 min) moet dus bij de animatie worden aangenomen.
- Kant van het station: elk station-perron wordt vanaf twee kanten bereden. Via de buurhalte voor/na Groningen: west/Noord (Groningen Noord, Zuidhorn, Buitenpost = Leeuwarden en Eemshaven/Delfzijl) of oost/Europapark (Europapark, Assen = Zwolle, Winschoten, Veendam). Doorgaande Arriva-ritten (Veendam-Delfzijl, Leeuwarden-Winschoten) komen van de ene en vertrekken aan de andere kant.
- Materieeltype zit niet in de GTFS (alleen Intercity/Sprinter/Sneltrein/Stoptrein).
- Groningen Europapark (x 1259, z 1627) en Groningen Noord (x -672, z -1179) liggen buiten `playArea` (x -4593..765, z -510..1062 na ruwe bbox; oostrand/zuidrand knip op de polygoon). Alleen het hoofdstation (x -166, z 990) ligt erin.

### Spoor in OSM binnen het speelgebied
- `city.railways` (uit `extractRailways`): 61 `railway=rail` (zonder tunnels) en 6 perrons (gesloten `railway=platform`). 6118 van 6374 m spoorlijn ligt binnen `playArea`.
- Perrons: x -165..-120, z 979..1045, 6 polygonen (spoor 1-7 deels samengevoegd). Overkapping: 26 `building=roof` in de OSM-tegels (niet apart in `city.json`; de perronkappen horen bij het stationsmodel).
- Rij-afstand: vanaf het perron naar het westen ~530 m tot de rand (x -699, rijdt door tot x -738 in OSM), naar het oosten ~720 m tot de zuidoostrand (x ~555, z ~1060; OSM loopt tot x 599, z 1093). Langste ononderbroken sporen binnen het gebied: 469 m west (x -343..121), 367 m oost (x 180..528). Een trein bij 80 km/u (22 m/s) is dus ~25-30 s zichtbaar vóór het perron en ~30 s erna; stoppende treinen remmen vanaf ~300 m.
- Elektrificatie in OSM: 33 `contact_line` en 78 `no` in de tegels (bovenleiding zit niet in het spel).

## Risico's
- Minuutresolutie en aankomst = vertrek: animatie moet zelf aanrij- en standtijd kiezen.
- Dagtype zondag is dun (335) maar volledig; `wk` is een dinsdag in december. Feestdagen volgen `dayTypeOf` (zondagdienst).
- Doorgaande treinen vragen een route door het station (kant-in en kant-uit verschillen).
- Perrons 1-7 in de GTFS zijn niet 1-op-1 de OSM-perronpolygonen (6); koppelen via afstand/volgorde van noord naar zuid moet nog gevalideerd worden tegen luchtfoto/Mapillary.
- Licentie: CC0 (GTFS) en ODbL (OSM). Bron staat al in `src/credits.js`/README (OpenOV GTFS).

## Besluit
**Gebruiken.** De feed bevat het volledige schema voor het hoofdstation (NS + Arriva, spoor, bestemming, richting). Gebouwd: `scripts/fetch-gtfs-trains.mjs` (`npm run fetch:trains`) → `public/trains.json` (~50 kB, los van `city.json`/`gtfs.json`) en `src/lib/trains.js` (`trainsAt`, `platformsAt`, `nextDepartures`). Niet gebouwd: 3D-model en animatie, Europapark/Noord (buiten het speelgebied).
