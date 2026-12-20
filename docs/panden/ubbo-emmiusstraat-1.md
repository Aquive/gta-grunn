# Ubbo Emmiusstraat, plak 1

Script `scripts/bake/ubbo-emmiusstraat-1.mjs` → `public/models/ubbo-emmiusstraat-1.glb`: 9 gevelknopen (`s90-noord`, `s90-west`, `pathe-1`, `pathe-2`, `pathe-toren-noord1/2`, `pathe-toren-west`, `cw51-noord`, `cw51-hoek`); 10,3k driehoeken, 177 kB, dezelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010954504 | Gedempte Zuiderdiep 90 (Subway-paviljoen) | **gebakken**: noordgevel 7,5 m + westgevel 17,2 m (alleen de eerste 7,5 m glas gezien) |
| 0014100010923256 | Ubbo Emmiusstraat 8, 10 / Ruiterstraat 1 / Gedempte Zuiderdiep 78 (Pathé) | **gebakken**: gezwaaide crèmemuur (2 segmenten), glazen foyer, toren noord/west. Delen staan ook onder 0014100010958756 (Ubbo Emmiusstraat 8) zodat die schil meezakt; BAG 923256 en 958756 overlappen elkaar |
| 0014100010958756 | Ubbo Emmiusstraat 8 | schil mee; westgevel aan de Ubbo Emmiusstraat niet gebakken (geen foto: Mapillary rijdt alleen langs de Zuiderdiep) |
| 0014100010948891 | Coehoornsingel 51 (rijksmonument 485594, Bouma 1928) | **gebakken**: alleen de Zuiderdiepgevel (7 m) en de afgeschuinde hoek (4 m); de 43,6 m lange oostgevel aan de Ubbo Emmiusstraat en de Ruiterstraat-gevels niet (geen foto) |

BAG-indeling: de Pathé-muur ligt op de footprint van 923256 (1 m voor die van 958756); de BAG-adressen "Ubbo Emmiusstraat 8, 10" liggen aan de achterkant, niet aan de straat.

## Gezien vs geschat

- **Gezien**: Subway: glazen hoekpaviljoen van drie lagen met stalen frame, groene entreedoos (2020 geel), SUBWAY-letters op het dak (SUB geel, WAY groen). Pathé: crème gevel die van oost (laag) naar west (hoog) omhoog zwaait, donkere dakrand, band glasbouwsteenvensters, glazen foyer met donkerrode ronde kolommen, gele PATHÉ!-ovaal met haan, bakstenen toren met vierkante vensters. Monument: gele handvormsteen, bruine plint, ijzeren ramen, goudkleurige kroonlijst, vensterregister, gebogen zwart dakschild, hoeklisene met vlaggenstok.
- **Geschat**: alle maten (± 0,5 m; schuine foto's, Mapillary-pose ± 3–5 m), de westgevel van het paviljoen voorbij 7,5 m, de zwaai van de Pathé-muur (hoogte boven en onder), positie van het logo, de indeling van poort en ramen op het monument (links/rechts niet zeker), de rij vensters op de toren.
- Opschriften: SUBWAY (huisstijl Subway, `brandStyles`), PATHÉ! (nagebouwd, geen afbeelding).

## Straatdek

`STREET_PROFILES['Ubbo Emmiusstraat'] = { stoep: 'klinkerWarm' }` (oker-oranje klinkers, zoals de Gedempte Zuiderdiep); rijbaan volgens de BGT. Test: `tests/groundSurface.test.js`. Geen aparte vergelijkingsshots van het dek.

## Bronnen

Mapillary (CC BY-SA 4.0; 2025-12-29, 2022-12-29, 2020-07-19): 1689830089054385, 1621232258999684, 1453446569609675, 1700578544684549, 2184031759068989, 4286107071707144, 1438526517677747, 1299078602044001, 1583359016740030, 321377372940370, 2617405165226534, 1339163469804059. RCE 485594 (Coehoornsingel 51). Alleen in `.cache`, nooit in git.

## Rondes

Drie vergelijkingsrondes (`.cache/panden/ubbo-emmiusstraat-1/ronde1…3`). r1 eerste bak: de BAG-schil van 958756 stak als oranje blok boven de muur uit (delen ook onder 958756 gezet); r2 logo naar het westeinde van de muur, dakrand dikker, glasbouwsteenband kleiner; r3 kleuren lichter, stalen portaal lager. Resterend verschil: het paviljoen is in het spel groter/donkerder dan op de foto, het glas leest te donker, het monument is vereenvoudigd (geen reliëfs, poort en ramen mogelijk gespiegeld), de buurhuizen tussen paviljoen en Pathé zijn nog generator, ronde 3 niet door een vierde ronde bevestigd.

```standpunten
1 mapillary:1689830089054385 h=1.7
2 mapillary:1453446569609675 h=1.7
3 mapillary:1700578544684549 h=1.7
```
