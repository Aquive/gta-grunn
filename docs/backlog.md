# Backlog GTA Grunn

Eigen ideeën en gevonden tekortkomingen (uit agentrapporten en tests). Bovenaan = eerst. Afgerond → weghalen
(de git-geschiedenis bewaart het). Vragen aan de gebruiker staan apart onderaan.

## Nu (klein, duidelijk)
- [ ] `terrain.js` (`liftMesh`) vervangt geometrieën van meshes; code die een geometrie-referentie bewaart (atlassen, breakables, dynamische UV's) breekt dan stil. Nalopen welke meshes `userData.lifted` nodig hebben, of liftMesh de geometrie in place laten aanpassen.
- [ ] Halte "Hoofdstation" heeft geen weg binnen 30 m (valt terug op de OSM-rotatie).
- [ ] Screenshot-spot `kaart-hoogkerk`: fix gemerged, nog visueel controleren.

## Uiterlijk
- [ ] Gevelstijl uit Mapillary maakt het centrum te grauw/donker: kleuren warmer en lichter kalibreren, foute kleuren (parasol, schaduw) eruit filteren; raamverhouding en 'geglazuurd' nog gebruiken.
- [ ] Bomen: zichtbare overgang naar de simpele kroon op 120 m → echte impostor; bladkaartjes van heel dichtbij plat.
- [ ] Bestrating: kleine sprong in het verband op hoekpunten; Folkingestraat/Oosterstraat nog met stoepstroken en kantstrepen; blauwgrijze banden per straat variëren.
- [ ] Voetgangers: hoekig lang haar, benen door de rok, wielen van kinderwagen/rollator draaien niet.
- [ ] Studentenverenigingen: drink-animatie, dubbele deur bij Dizkartes, bierfiets met botsing.
- [ ] Corridor Hoendiep: detailniveau springt op 450 m en op tegelgrenzen; blokkige donkere struikvlakken in Hoogkerk; lichte erfvlekken.
- [ ] Boerderijen en schuren in de corridor een eigen uiterlijk geven.

- [ ] BGT: OSM-wegstroken bijsnijden op de BGT-rijbaan/fietspadvormen (nu verdwijnt BGT grotendeels onder OSM); samen met bestrating.
- [ ] BGT: gebakken klinkers te rood (`src/groundMaterials.js`); kleine verschillen BGT/OSM langs grachtranden; BGT niet opgetild op brugopritten (ligt daar onder de grondlap).

## Gameplay en gedrag
- [ ] Groepjes voetgangers: volgers (kind, partner, hond) aanrijdbaar maken en niet in gevels laten lopen.
- [ ] Verkeer en voetgangers reageren op het paard, de terrassen en de bierfiets.
- [ ] Stadhuis: botsing voor bordes en trap.
- [ ] Missies kiezen soms corridorstraten → erg lange ritten; afstand begrenzen.
- [ ] Hoogte verkeersauto's per carrosserie (nu één wielmaat voor alle auto's).

## Techniek en prestaties
- [ ] Echt streamen van tegels (nu laadt alle tegel-JSON bij de start); buildings.bin 10 MB verkleinen (T33/T38).
- [ ] Props/borden/geveldetails per tegel cullen.
- [ ] `WEBGL_multi_draw` ontbreekt in sommige browsers → bomen worden 1 draw call per boom; testen in Safari/Firefox.
- [ ] Eindreview van de hele branch (Opus) en afronden van fase 1.

## Lopend
- [ ] Kades met verlaagd water en brugopritten (klaar, fase1 wordt in de branch gemerged). Daarna nog:
  - beweegbare bruggen begrensd op 1,5 m (AHN meet 2,2–2,5 m), Laan 1940-1945 begrensd op 4 m;
  - boezempeil NAP −0,93 m is een aanname;
  - panden aan bruggenhoofden staan tot ~1 m in de oprit; massieve landhoofden bij de Herebrug;
  - water van de contextring buiten het speelgebied nog op het oude peil.

## Zorgen: dag-nachtklok
- Oude `getBuildingMaterials`-gevels (world.js) en de winkelpui-etalage (puiGlass) volgen alleen de globale `lit`-intensiteit, niet de per-pand raamdrempels (alleen de gevelgenerator doet dat); niet alle panden (bv. veel Grote Markt-gevels) hebben ramen met nachtgloed.
- Bomen en gras blijven 's nachts te helder (eigen shader, geen daycycle-koppeling); geen sterren, maan- of zonneschijf.
- Schaduwlicht heeft een ondergrens van 11 graden elevatie (lagere zon geeft te grove schaduwtexels); echte zon laag bij op/ondergang geeft dus geen nog langere schaduwen.
- Verkeersdichtheid 's nachts: auto's gaan slapen/ontwaken via `setDensity` en worden bij ontwaken bij de speler herplaatst; fietsers en bussen blijven gelijk.
- Zonsopkomst 06:00 en ondergang 21:00 zijn vast (zomerdag); geen seizoenen en geen koppeling met het weer (regen).
- Koplampen van verkeersauto's zijn nog niet zichtbaar aan (alleen de spelerauto via `setLights`); straatverlichting volgt `lit` (aan vanaf ~19:00).

## Vragen aan de gebruiker
- Mapillary-licentie (CC BY-SA): mogen afgeleide gevelkleuren/foto's mee in de publieke versie?
- Publiceren op GitHub Pages: repo en toestemming om te pushen.
- Ondertitel "Stad in de steigers" op het titelscherm vervangen?
- Busbaanmarkering: rood asfalt / "BUS" op de weg?
- Pakhuizen (B04) en gasthuizen (B15) worden nu gegenereerd, tegen §5 van het geveldocument in: akkoord?
- Verkeersplan: rijdt verkeer via Prinsenstraat → Herestraat → Raamstraat terwijl dat in het echt niet kan?
