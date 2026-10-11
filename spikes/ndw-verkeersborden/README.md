# NDW-verkeersborden-spike (+ bewegwijzering en fietsknooppunten)

**Vraag:** is de NDW-verkeersbordendatabase echt bruikbaar voor het centrum van Groningen (RD 233600–234300 × 581800–582400) en het speelgebied? Is er een open bron voor bewegwijzering (ANWB-wegwijzers) of fietsknooppunten?
**Run:** `node spikes/ndw-verkeersborden/spike.mjs` (eerste keer ~240 MB download, daarna gecachet in `.cache/spikes-data/ndw-verkeersborden/`). Uitkomst: `.cache/spikes/ndw-verkeersborden.json`. De spike is los te draaien (eigen `utils.mjs`).

## Bron en toegang
- **Bestand:** `https://opendata.ndw.nu/verkeersborden_actueel_beeld_{rd,wgs84}.geojson.gz` (en `.csv.gz`), ~230 MB gz, ~1,97 miljoen borden voor heel Nederland, **dagelijks bijgewerkt**. Geen bbox-filter: offline streamen en filteren (een bouwstap, niet runtime).
- **API:** Verkeersborden download API 4.0 (docs.ndw.nu): per 100 events in volgorde van wijziging plus het actuele beeld; geen ruimtelijke zoekopdracht. Voor ons is het dagbestand de juiste weg.
- **Velden:** `rvvCode` (+`blackCode` waarde, bv. 30, `zoneCode` ZB/ZE/ZH/ZO), `status`, `validated`/`validatedOn`, RD-positie, `placement` (L/B), `side` (kompasrichting/L/R), `bearing` (0-359), `nenTurningDirection`, `fraction` (positie langs wegvak), `drivingDirection`, `roadName`, `roadSectionId` (NWB), `textSigns[]` (onderborden: type VRIJ/UIT/VOOR/TIJD/RICH/KEN/EMIS + tekst + openingHours), gemeente/woonplaats, `imageUrl` (publieke 150 px-uitsnede van het bord), `firstSeenOn`/`lastSeenOn`.
- **Beperking:** alleen de **rode RVV-codes** (deel van de borden); de "zwarte codes" (rijkere info) zijn niet gratis open (toelichting HR Groep 2020, docs.ndw.nu/blob).

## Licentie
NDW noemt op opendata.ndw.nu/docs.ndw.nu **geen expliciete licentietekst** bij dit bestand. Kopieën elders: Rijkswaterstaat publiceert een afgeleide ("fietsareaal verkeersborden", "wegversmallingen") als **CC0 1.0** (data.overheid.nl), Gemeente Eindhoven een kopie als **CC BY 4.0** met NDW als eigenaar. Advies: gebruik als open data, vermeld **"NDW / HR Groep, verkeersbordendatabase"** in `src/credits.js` en vraag via info@ndw.nu om bevestiging voor het echt live gaat. De `imageUrl`-foto's alleen als referentie, nooit in het spel (zelfde regel als Street View).

## Bevindingen centrum (steekproef = alles, 372 borden)
| Meting | Uitkomst |
|---|---|
| Aantal in centrum / stad (RD 224-241k × 576-590k) / NL | **372** / 20.428 (18.793 in gemeente Groningen) / ~1,97 mln |
| Status | 100% PLACED; `validated=j` **0%** in centrum (30 van 20.428 in de stad): data is automatisch geïnventariseerd (360°-beelden) |
| Actualiteit (`lastSeenOn`) | 2022: 236, 2023: 73, 2024: 63; in de stad 80% laatst gezien in 2022, nauwelijks 2025-26. Inventarisatie is dus ~2022 (jaarlijkse ronde stokt) |
| Vulling | bearing/side/placement/imageUrl 100%, roadName 99,5%, fraction 90%, drivingDirection 85% |
| Positie | mediaan **3,6 m** van de dichtstbijzijnde OSM-weg, p90 6,7 m, 98,4% binnen 10 m: bruikbaar voor plaatsing zonder snappen |
| Inhoud vs OSM | zone-30-borden: 14/16 liggen bij een weg met `maxspeed=30`; C2/C3 (inrijden verboden / eenrichting): 69/71 bij een eenrichtings-/beperkte weg; B6/B7 (voorrang) maar 3/17 met een OSM-`give_way`/`stop` binnen 15 m |
| Dubbelen | 16 van 372 (zelfde code zelfde meter), triviaal te ontdubbelen |
| RVV-codes | 30 verschillende in centrum. Top: C2 36, C3 35, C1 29, E1 28, E2 27, E3 23, L2 21, C4 21, G7 20, B6 17, E6 16, A1 16, E9 14, A2 13 |
| Snelheid | A1/A2 met zone ZB/ZE en 30 km/u: 28 borden = de zone-30 van de binnenstad (Walstraat, Schuitendiep, Kruitlaan, Vlasstraat, Oude Ebbingestraat...) |
| Onderborden | 113 borden hebben er een: UIT ("uitgezonderd") 70, VRIJ 46, TIJD 5, VOOR 4; 18% zonder tekst. **Pictogrammen (fiets/brommer/taxi) zitten niet in de tekst** ("uitgezonderd" zonder object), alleen in de foto |
| Kijkrichting | `bearing` is gevuld, maar de semantiek (kijk-/bordrichting t.o.v. rijrichting) staat niet scherp in de API-doc; vóór gebruik per bord vergelijken met de OSM-wegrichting (geen C2/C3-ijking uitgevoerd) |

Handmatige beeldcontrole (imageUrl, 6 borden): E6 = gehandicaptenparkeren (klopt), E9 = "vergunninghouders", L2 = zebra/oversteekplaats, C2 = inrijden verboden met onderbord "uitgezonderd fietsen+brommers", C3 = eenrichtingsweg, E1 = parkeerverbod zone. Code en beeld kloppen overeen.

## Vergelijking met OSM `traffic_sign`
| Gebied | NDW | OSM |
|---|---|---|
| Centrum | **372 borden** | **0** `traffic_sign`-nodes; 3 `give_way`, 2 `stop`, 5 `traffic_signals`, 23 `crossing`; 129 wegen met `maxspeed` |
| Stad (53.17,6.48–53.27,6.66) | 18.793 (gemeente) | 198 `traffic_sign`-nodes, 3 `traffic_sign:*` |

OSM bevat voor verkeersborden dus ~1-2% van wat NDW heeft. NDW is de enige bron voor plaatsing van borden.

## Bewegwijzering (ANWB-wegwijzers) en fietsknooppunten
- **Rijkswaterstaat "Nationale bewegwijzering"** (NBd, publiek domein, bijgewerkt dagelijks/wekelijks): `https://downloads.rijkswaterstaatdata.nl/bewegwijzering/` met `wwxy.csv` (wegwijzerlocatie, RD), `kpxy.csv` (kruispunten), `doelen_nbd.csv` (bestemmingen per wegwijzer) en per kruispunt een situatieschets-PNG. ~93.700 wegwijzers, 30.250 kruispunten in NL. **Centrum: slechts 9 wegwijzers en 4 kruispunten, stad: 1.091.** Alleen locatie en doellijst; geen kijkrichting, geen pijlkleur/-vorm, doelentekst deels afgekapt ("nmarkt" voor Ossenmarkt). Bruikbaar voor *welke bestemmingen* (Ring-Noord/-Zuid, Provinciehuis, Boterdiep) op de randen van het centrum, niet voor een volledige wegwijzerlaag.
- **Fietsknooppunten:** OSM heeft 123 `network:type=node_network`-nodes in de ruimere stad, **0 in het centrum**; geen aparte open bron nodig. Fietsknooppunten liggen buiten het speelgebied en zijn niet herkenningsbepalend.
- NDW zelf levert geen bewegwijzering; wel andere bestanden (reistijden, VILD, schoolzones, voertuigrestricties) die hier buiten scope vallen. Schoolzones staan op `docs.ndw.nu` als eigen statisch product.

## Besluit
**Gebruiken** (Middel): NDW-borden als data voor een instanced verkeersbordenlaag (geen bord in BGT; OSM bijna leeg). Concreet: filteren op het speelgebied in een bouwstap (`fetch:signs` -> `public/` tegel), de ~15 meest voorkomende RVV-codes als herkenbare bordmodellen (inrijden verboden, eenrichting, parkeerverbod/-zone, zone 30 met 30, zebra, gehandicapten, voorrang), onderborden alleen als tekstlabel. Hetzelfde bestand ijkt de verkeersregels (eenrichting, afslagverboden) en kan zone 30 per straat aanleveren. Bewegwijzering: alleen **als referentie** (9 wegwijzers in het centrum). Fietsknooppunten: niet inplannen.
