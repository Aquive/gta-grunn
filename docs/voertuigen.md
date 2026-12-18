# Voertuigen, haltes en fietsen: uiterlijk (ronde 1, 2026-12-18)

A/B: `?voertuigen=0` = oud uiterlijk (bus-geometrie uit `src/bus-mesh-v1.js`, oude fietsen en rekken, oude automaterialen,
oude abri-band zonder DRIS/lichtstrook/prullenbak). De politiestriping heeft geen oude variant.

## Referenties en wat gezien / geschat is

Er zijn in deze ronde **geen foto's per onderdeel nagemeten**. De vormen zijn geschat uit algemene kennis van het
Nederlandse straatbeeld. Als kandidaat-referentie zijn alleen de bestandsnamen genoteerd (de beelden zelf zijn niet bekeken):

- Commons, categorie *Bus stops in Groningen (city)*: `File:Bus_stop_J,_Groningen_railway_station_(2018)_01..03.jpg`
  (Hoofdstation), `File:Riouwstraat_bus_stops,_Groningen_(2019).jpg`,
  `File:Dynamisch_reizigersinformatiesysteem_Groningen_P+R_Hoogkerk_bushalte.JPG` (DRIS).
- Mapillary is niet gebruikt.

| Onderdeel | Gezien | Geschat |
|---|---|---|
| Stadsbus | leuven.site `stadsbus.py` alleen als inspiratie voor het detailniveau (interieur, ov-paal, cockpit); kleurstelling turquoise/crème is een keuze van de gebruiker (oude Arriva-kleuren, geen logo) | afgeronde hoeken, grote voorruit met hoekruiten, A-stijl en rubberlijst, lage vensterbank voor en hoge achter (lagevloerbus), e-busbatterij op het dak, spiegels op armen, wissers in rust, velgen met 8 ventilatiegaten, interieur (moquette, gele stangen, rode stopknoppen), chauffeur links |
| Abri | bestaand model (antraciet frame, glazen dak, vitrine) uit de eerdere referentiefoto | zandstraalband 1,36–1,56 m, lichtstrook onder de dakvoorrand, DRIS-kast onder het dak met LED-regels (**geen echte tijden**: de tijden staan in de dienstregelingkaart, `lib/departures.js`), prullenbak links |
| Fietsen | basisfiets = port van leuven.site `display_bicycle.py` (MIT; maten en onderdelen van hen, niet door ons nagemeten) | omafiets/herenfiets/transportfiets/barrel met krat/moederfiets met zitje en mand/bakfiets; verdeling 34/22/16/12/11/5 %; framekleuren; nietjes per twee fietsen; etagerek bij stallingen ≥ 200 plekken |
| Politie | striping-wens van de gebruiker | Battenburg blauw/geel, rood-wit-blauwe streep, POLITIE in blauwe letters op de flanken, achterkant en motorkap; **het embleem is weggehaald** (niet namaken) |
| Auto's | – | clearcoat-lak, getinte gladde ruiten, velgen met 5 dubbele spaken, koplampbehuizing met reflectoren, reflectorstrip en achteruitrijlicht, contactschaduw onder de bodem |

## Techniek (draw calls)

- Bus: dezelfde 5 materialen + wielen. Het glas is doorzichtig (alpha in de vertexkleur). Het interieur heeft `dleaf = 30`
  en wordt verder dan 90 m van de camera in de vertexshader weggevouwen (`busDoorShader`).
- Fietsen in rekken: één InstancedMesh met alle varianten, wielen en spaken als geometrie in dezelfde mesh (de oude aparte wielenmesh is weg). Het masker staat in instancekleur r (`r + 2·masker`, `lib/bikeModels.js`).
  De schaduw gaat via een eigen `customDepthMaterial` met dezelfde patch. Verder dan 35 m komt de grove fiets in `fiets-frames-ver`
  (netto +0: de wielenmesh is vervallen).
- Fietsers (VAT) en hun fiets: niet aangeraakt (een andere agent neemt Cyclists.glb van leuven.site over).
- Auto's: alleen materialen en geometrie (`src/carMaterials.js`). Ruiten herkent de shader aan hun vertexkleur (donker blauwig).
- Abri: nachtlicht via het vertexattribuut `glow` en emissive (`abriFrameMaterial`, `main.js` registerEmissive).

## Open

- Fietsen tegen gevels: niet gedaan (plaatsing langs gevels nodig).
- Gelede bus: niet gedaan.
- DRIS met echte vertrektijden per halte: vraagt een eigen atlas.
- Contactschaduw is een hard, donker vlak onder de bodem, geen zachte AO.
