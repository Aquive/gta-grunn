# Spike 01 — Mapillary

## Onderzoeksvraag

Kan Mapillary voldoende actuele en technisch bruikbare straatbeelden leveren om de binnenstad van GTA Grunn herkenbaarder te maken, met name voor gevelkleuren, materialen, winkelpuien, straatmeubilair en unieke gebouwen?

Mapillary staat als eerste omdat beelden op ooghoogte direct laten zien wat een speler herkent. 3D-gebouwdata bepaalt de vorm van de stad, maar Mapillary kan het verschil tonen tussen een generieke straatwand en de echte Grote Markt.

## Wat de spike meet

De spike vraagt voor een klein gebied rond de Grote Markt beeldmetadata op en rapporteert:

- aantal beelden en beelden per km²;
- oudste en nieuwste opname;
- aandeel panorama's, makers en reeksen;
- aanwezigheid van kijkrichting, thumbnails en attributiegegevens;
- dekking en gemiddelde van Mapillary's `quality_score`;
- tien recente beeld-ID's als controleerbare steekproef.

Er worden geen foto's in Git opgeslagen. Tijdelijke thumbnail-URL's komen evenmin in de samenvatting terecht.

## Draaien

Maak in de projectroot een genegeerd bestand `.env.local`:

```dotenv
MAPILLARY_ACCESS_TOKEN=MLY|jouw-client-token
```

Voer daarna uit:

```bash
npm run spike:mapillary
```

Een ander gebied testen kan met:

```bash
npm run spike:mapillary -- \
  --bbox 6.565022,53.217676,6.569334,53.219905 \
  --output spikes/mapillary/output/summary.json
```

De outputmap is bewust genegeerd. Het toegangstoken wordt als OAuth-header verzonden en nooit gelogd of in een URL opgeslagen.

## Beschikbare data

Per beeld zijn voor GTA Grunn vooral bruikbaar:

| Veld | Gebruik |
|---|---|
| `geometry` / `computed_geometry` | positie van de camera |
| `compass_angle` / `computed_compass_angle` | bepalen welke gevel in beeld staat |
| `captured_at` | voorkeur geven aan recente situaties |
| `is_pano`, `camera_type` | projectiemethode en uitsnede kiezen |
| `quality_score` | onscherpe of donkere kandidaten lager rangschikken |
| `creator` | verplichte naamsvermelding |
| `sequence` | bijna identieke frames groeperen |
| thumbnailvelden | tijdelijk bronbeeld voor de build-pipeline |

De bestaande modules `src/lib/mapillaryFetch.js`, `src/lib/mapillaryMatch.js` en de fotogevel-pipeline kunnen deze metadata al koppelen aan een straatgevel. Deze spike meet dus bronkwaliteit; hij dupliceert die productielogica niet.

## Nulmeting Grote Markt

Uitgevoerd op **10 oktober 2026** met de standaard-bbox van 0,071 km²:

| Maatstaf | Uitkomst |
|---|---:|
| Unieke beelden | 5.702 |
| Beelden per km² | 79.985 |
| Opnameperiode | 4 augustus 2012 – 7 juli 2024 |
| Makers | 7 |
| Reeksen | 67 |
| Panorama's | 0% |
| Kijkrichting aanwezig | 100% |
| Thumbnail aanwezig | 100% |
| Attributie aanwezig | 100% |
| `quality_score` aanwezig | 100% |
| Gemiddelde `quality_score` | 0,716 |
| Score minimaal 0,5 | 5.548 (97,3%) |
| Score minimaal 0,7 | 4.208 (73,8%) |

De dichtheid is ruim voldoende voor automatische gevelmatching. Het hoge aantal beelden is wel sterk redundant: 5.702 frames komen uit slechts 67 reeksen en zeven makers. Selecteer daarom maximaal enkele beelden per gevel en per reeks. Omdat er geen panorama's zijn, moet de pipeline het camerastandpunt en de kijkrichting nauwkeurig gebruiken. De nieuwste opname in deze uitsnede is ruim twee jaar oud; “actueel” moet dus per straat worden gecontroleerd en mag niet worden verondersteld.

## Licentie en voorwaarden

- Mapillary vermeldt dat beelden onder **CC BY-SA** beschikbaar zijn. Bij gebruik moeten beeld, maker en licentie herleidbaar blijven.
- Een bewerkte fotogevel blijft een bewerking van het beeld; vermeld daarom ook dat het beeld is geprojecteerd, uitgesneden of kleurgecorrigeerd.
- Metadata die als open dataset wordt gepubliceerd kan aanvullende voorwaarden hebben. Controleer vóór distributie van een afgeleide dataset altijd opnieuw de actuele Mapillary-voorwaarden.
- Thumbnail-URL's zijn tijdelijk. Gebruik Mapillary niet als runtime-CDN; download geselecteerde bronbeelden tijdens een gecontroleerde buildstap.

Bronnen, gecontroleerd op 10 oktober 2026:

- [Mapillary API-documentatie](https://www.mapillary.com/developer/api-documentation)
- [Mapillary: API-toegang](https://help.mapillary.com/hc/en-us/articles/360010234680-Accessing-imagery-and-data-through-the-Mapillary-API)
- [Mapillary: CC BY-SA voor open data](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data)
- [Aankondiging `quality_score`](https://forum.mapillary.com/t/feedback-wanted-new-quality-score-field-on-mapillary-images-and-sequences/10397)

## Voorlopig besluit

**Gebruiken, maar alleen in de offline/build-pipeline.** De bron is zeer waardevol voor herkenbaarheid. De beste toepassingen zijn:

1. kleuren en materialen classificeren zonder het beeld zelf in het spel te publiceren;
2. zorgvuldig gekozen fotogevels voor markante panden, met volledige attributie;
3. handmatige referentie voor unieke puien, ornamenten en straatobjecten;
4. kwaliteitscontrole van procedureel gegenereerde gevels.

Niet gebruiken als algemene live texturelaag. De dekking en beeldkwaliteit verschillen per straat, thumbnail-URL's verlopen en een fototextuur vereist zichtlijn-, perspectief- en privacycontrole.

## Go/no-go-criteria

Na een echte run is Mapillary een **go** voor een gebied als:

- er recente beelden met kijkrichting en maker beschikbaar zijn;
- meerdere gevels vanuit circa 4–30 meter zichtbaar zijn;
- geselecteerde beelden voldoende scherp zijn, bij voorkeur `quality_score >= 0.5`;
- de attributie per gebruikt beeld in de credits kan worden behouden.

Bij onvoldoende dekking blijft Mapillary uitsluitend een handmatige referentiebron en valt de automatische pipeline terug op luchtfoto-, BAG-, OSM- en monumentgegevens.

## Geautomatiseerde fotogevel-pipeline

De spike meet de bron; `scripts/photo-facades.mjs` maakt er zonder LLM spelassets van. Een kleine, controleerbare run voor expliciete BAG-panden:

```bash
npm run photo-facades -- \
  --area diepenring \
  --buildings 0014100010904292,0014100010954934,0014100010927623 \
  --run gebouwen-check-1
```

De pipeline:

1. vindt straatgerichte gevelvlakken uit de gebouwfootprints;
2. selecteert Mapillary-camera's op afstand, maximaal 40° kijkhoek, zichtlijn en resolutie;
3. vraagt voor de geselecteerde beelden `quality_score` op en weigert scores onder 0,35;
4. projecteert meerdere beelden naar een recht gevelvlak;
5. maskeert gedetecteerde obstakels en controleert dekking, scherpte-as en onderlinge consistentie;
6. controleert de rechtgetrokken gevel inhoudelijk op donkere afscherming, dominante bouwpanelen, te vlakke beelden en onvoldoende verspreid detail;
7. weigert standaard gedeeltelijke uitsneden, omdat de overgang met een procedurele bovenbouw zichtbaar blijft (`PHOTO_ALLOW_PARTIAL=1` is alleen voor experimenten);
8. controleert per pand of minstens 60% van de totale straatgevellengte fotografisch gedekt is, zodat geen los echt fotovlak op een verder procedureel complex pand verschijnt;
9. schrijft alleen volledig goedgekeurde gevels naar een atlas en laat iedere afwijzing automatisch terugvallen op de bestaande procedurele gevel;
10. genereert `review.html` als auditrapport, niet als verplichte handmatige goedkeurstap.

Bij een gebouwenfilter komt de output onder `.cache/mapillary/review/<run>/`; de normale volledige build blijft daardoor onaangeraakt. Metadata, kwaliteitsscores en downloads worden gecachet, zodat vervolgruns alleen het noodzakelijke werk herhalen. De inhoudspoort is bewust conservatief: een gemiste fotogevel kost alleen extra detail, terwijl een foutief geaccepteerde bouwschutting direct opvalt in het spel.
