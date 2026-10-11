# Gemeente Groningen objecten-spike

**Vraag:** welke straatmeubilair-/inrichtingsobjecten publiceert de gemeente Groningen als open data, in welke kwaliteit, en hoe verhoudt dat tot OSM in het centrum (RD 233600–234300 × 581800–582400)?
**Run:** `node spikes/gemeente-objecten/spike.mjs` (~3 min, vooral Overpass-wachttijd). Uitkomst: `.cache/spikes/gemeente-objecten.json`. Los te draaien (eigen `utils.mjs`).

## Waar staat het
- **GeoServer WFS** `https://maps.groningen.nl/geoserver/ows` (workspaces `geo-data`, `geo_info`, `prog-sbh`; WFS 1.0/2.0, JSON/CSV/SHAPE-ZIP, `srsName=EPSG:28992`, `bbox=...,EPSG:28992`, `resultType=hits` voor aantallen). Geen sleutel nodig. Gepubliceerd als datasets op data.overheid.nl (organisatie `data-groningen-nl`, 562 datasets) en op data.groningen.nl (Dexes/ArcGIS-portaal).
- **Licentie: CC BY 4.0** voor alle hieronder genoemde WFS-datasets (vermelding "Gemeente Groningen"). **Bijwerken: maandelijks** (metadata 2026-09-30).
- **ArcGIS Online** `groningen.maps.arcgis.com` / `services2.arcgis.com/chCSiGO4ORzXeSGk`: 600 publieke items (reclame-straatmeubilair, abri's, nutskasten, fietshubs, fietspaden, monumenten/beeldbepalende panden, lichtmasten met materiaal). **Geen licentie vermeld, geen open-datastatus**: alleen als referentie, voor gebruik eerst bij de gemeente navragen.

## Per categorie (centrum)
| Categorie | Bestaat? | Gemeente centrum / totaal | OSM centrum | Opmerking |
|---|---|---|---|---|
| Lantaarnpalen | ja, `geo-data:Lichtmasten gemeente Groningen` | **688** / 40.892 | 5 | velden: mastnummer, `LICHTPUNT_SOORT` (Lichtmast 359, Wandverlichting 142, Overspanning 110, Grondspot 64, Tunnel 13); 100% gevuld; 26 dubbele posities (wand/overspanning). Geen hoogte/armtype. OSM-match binnen 15 m: 0,9% |
| Lantaarnpalen (ArcGIS 2023) | ja, niet open | 556 | | extra: `mast_Materiaal` (staalverzinkt 197, staal 81, keramisch gecoat 83, **gietijzer 60**, onbekend 135) en mastomschrijving (bv. 'Gy.4m.con.pt' = gietijzer 4 m conisch); laatste update 2023-10 |
| Verkeerslichten / VRI | ja | **83** (44 lichten, 24 voetgangerslichten, 15 schakelkasten) / 2.047 | 5 | met VRI-type; OSM-match 35% |
| Afvalcontainers (ondergronds) | ja, `Containers_Glas/Huisvuil/Papier/Textiel` | **58** (rest 38, glas 10, papier 10, textiel 0) / 1.961 | 4 | fractie, clustercode, straat; 100% gevuld; OSM-match 19% |
| Afvalbakken (klein) | **nee** | n.v.t. | 27 | alleen OSM |
| Banken | **nee** | n.v.t. | 92 | alleen OSM (speelplek-"Bank" zit in speelplekken) |
| Fietsenrekken/-stallingen | **nee** (alleen beleidsdocumenten, 602 "Fietshubs" in ArcGIS, 9 centrum) | n.v.t. | 15 (7 wall_loops) | OSM is zeer dun voor de binnenstad; geen open bron |
| Openbare kunst | **nee** (wel 3 fonteinen in `Fonteinen_gemeente_Groningen`, 34 totaal) | 3 fonteinen | 8 (5 sculpture) | kunst alleen OSM/Wikidata/Commons |
| Speelplekken | ja, `Speelplekken_gemeente_Groningen` | 5 toestellen / 3.840 | 1 | per toestel (schommel, doel, bank...) met NEN 1176-type; alleen gemeentebeheer. Binnenstad heeft er bijna geen |
| Parkeervakken | ja, `geo_info:Parkeervakken gemeente Groningen` (polygonen) | **336** / 34.994 | 11 (vooral gebieden) | `GROEPERING` (betaald 176, vergunninghouder 108, laden/lossen 13, gehandicapten 22, taxi 8, elektrisch 8), `SOORT` (langs 227, haaks 86, visgraat 23), `MARKERING`, straat, belzone. **Dataset geheel vernieuwd per 5-2-2026.** Geen OSM-equivalent |
| Parkeerautomaten | ja | 9 / 357 | 1 | locatie, tarief, max. parkeertijd, openingstijden; OSM-match 11% |
| Parkeerzones | ja (polygonen, 9 in centrum / 43) | | | tarief per belzone |
| Bruggen | ja, `Bruggen_gemeente_Groningen` | 6 / 436 | 2 | naam, soort (basculebrug/draaibrug), doorvaarthoogte; 83% naam |
| Fonteinen | ja | 3 / 34 | 3 | naam, soort; OSM-match 67% |
| Laadpalen | ja | 5 / 613 | 2 | adres, aanbieder, sinds; OSM-match 0% (OSM-posities wijken af) |
| Bushaltes/abri's | WFS alleen halten waarvan de gemeente de verlichting beheert: **0 in centrum** (286 totaal). ArcGIS `Abris_pre_2023_RD`/reclamelaag `Abri` heeft 9 abri's in centrum (373 totaal) | | 6 | abri's dus uit ArcGIS (licentie onbekend) of GTFS+OSM |
| Sensoren/camera's | ja, `Sensorenregister` | 29 / 280 | 20 | camera's, kentekenherkenning: alleen als decor-idee |

Aanvullend aanwezig in de WFS (niet gevraagd): Monumenten (586 polygonen in centrum), archeologische monumenten, beschermde stadsgezichten, NAP-bouten, kappenkaart, bomen (509 in centrum, zie `spikes/gemeente-groningen`), BGT-lagen onder `geo_info`. ArcGIS: "Reclamedragen straatmeubilair" (abri's, digitale vitrines 5, PRIS-borden 7, plakzuilen 2, A0-reclameborden, nutskasten 39 in centrum) sluit direct aan op het reclamesysteem-ontwerp (`docs/gta-grunn-openbare-databronnen.md`).

## Kwaliteit
- Posities zijn RD-meter-nauwkeurig en netjes in 100% van de velden voor de kernattributen; er is geen "laatst bijgewerkt per object" (alleen per dataset, maandelijks) behalve bij laadpalen (`OPERATIONEEL_SINDS`).
- De lantaarnlaag is sterk (688 vs OSM 5) maar kent geen kijkrichting/hoogte; masttypen en materiaal komen uit de ArcGIS-versie (ArcGIS-versie 2023: materiaal en masttype, 60 gietijzeren masten in het centrum; zie JSON `lichtmasten-materiaal`).
- Overlap met OSM is nauwelijks: waar OSM iets heeft liggen de posities vaak meer dan 15 m uit elkaar.

## Besluit
**Gebruiken (CC BY 4.0):** lantaarnpalen, verkeerslichten/VRI, ondergrondse containers, parkeervakken (+ gehandicapten/laden-lossen/elektrisch), parkeerautomaten, fonteinen, laadpalen, bruggen (naam/hoogte). **Alleen OSM:** banken (92), kleine afvalbakken (27), fietsenrekken (15, dun), kunst (8). **Als referentie, licentie navragen:** ArcGIS-lagen (abri's, reclame-meubilair, lichtmastmateriaal). Speelplekken: nauwelijks relevant voor het centrum (wel voor de wijken).
