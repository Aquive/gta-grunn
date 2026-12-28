# fix-schil: `?schil=bag` (BAG blijft staan, gebakken gevel als schil ervoor)

Branch `wt/schil`. Model: Opus. Doel: onderzoeken en proefmodus bouwen; oordeel per standpunt.

## 1. Onderzoek (Node, echte stad + 260 placements, script in scratchpad `schil/onderzoek.mjs`, `dakdiff.mjs`)

- Huidig: `fitShells` = `pushShell` (BAG-muren 4 cm achter het modelvlak) + `capShell` (BAG-muren/dak onder vlakken vanaf de modeltop) + dakkleur van het model. Het model levert gevel + eigen dak (gem. 2–5 m diep), en dat dak is nu het zichtbare dak.
- Modeldak vs. 3D BAG-dak op dezelfde plek (dakdriehoeken > 1 m achter de gevel, 6720 stuks): model − BAG = mediaan −0,48 m, 5–95 %: −4,0 … +2,7 m; 29 % ligt buiten de BAG-footprint. Die daken passen dus niet op elkaar: alleen "binnen het BAG-volume wegsnijden" laat de helft dwars door het BAG-dak steken.
- Gevelhoogte: model-top (`modelProfile.voor`) − hoogste BAG-muurpunt op de gevellijn: 10/50/90 % = −3,8 / −0,3 / +2,5 m. In 199 van 253 panden ligt ergens in de gevelbreedte de BAG-muur > 1 m boven het model (deels BAG-topgevels), in 116 steekt het model > 1 m boven de BAG-muur (topgevels, kroonlijsten).
- Topgevels boven de BAG-dakrand liggen in de gevelstrook en blijven in beide modi staan; met `schil=bag` staat er altijd een BAG-dak achter (niet meer "vrij boven een gezakt blok").

## 2. Gebouwd

- `src/lib/schilBag.js` (puur): `schilBagMode`, `bagRoofField(positions, buildings)` (raster 2 m over de BAG-dakdriehoeken, `heightAt`), `insideBag(field, m, { dak })`, `filterPrim`. Regel: driehoek met zwaartepunt achter de gevelstrook (0,5 m) en binnen een footprint gaat weg als (a) alle monsterpunten ≤ BAG-dak + 0,12 m liggen, of (b) hij van materiaal `dak` is en > `DAK_VOOR` (2,5 m) achter de gevel ligt. Gevelstrook blijft altijd staan.
- `src/lib/panden.js` `fitShells(..., { cap: false })`: geen verlaging, wel `pushShell` (het model staat zo 4 cm vóór de BAG-muur: geen z-fighting, geen extra offset nodig) en de dakkleur.
- `src/panden.js`: `markPandenInCity` bouwt bij `?schil=bag` per pand een dakveld (`data.bagRoofs`), `buildPandGeometry` filtert de prims (`bagRoof`-optie). Effect: 11 % van het modeloppervlak weg (dak 47 %).
- Tests `tests/schilBag.test.js` (15). **+0 draw calls** (Goudkantoor-standpunt na 20 s: 156 = 156; eerdere verschillen na 6 s waren opstartruis).
- Botsing, borden, camClip ongewijzigd (BAG-footprint).

## 3. Vergelijking (12 shots, browserlock, 11:00 droog)

| Standpunt | Huidig | `?schil=bag` | Beter |
|---|---|---|---|
| Brugstraat 11/13 (bovenaf) | effen grijze modeldaken; nr 11/13 eindigt op ~3 lagen met grijs dak | gevarieerde 3D BAG-daken (leien, schilden), echte dakvormen; nr 11/13: BAG-muur loopt meters boven het model door met generatorramen; pand in het midden krijgt een bakstenen BAG-topgevel boven de gepleisterde lijstgevel | **bag** voor het dakbeeld, **huidig** voor 11/13 zelf (model en BAG verschillen > 3 m in hoogte: daar moet één van de twee fout zijn) |
| Oude Boteringestraat 19 | modeldak buren effen grijs | leien BAG-daken, schoorstenen; maar BAG-dakkapellen/topgevels van de buren krijgen de witte generatorgevel (witte "spijkers" op het dak) | gelijk / licht **huidig** |
| Goudkantoor (Waagplein) | grijs modeldak + stukje gezakt BAG | één donker BAG-dak achter de gevel, rustiger | **bag** |
| Stoeldraaierstraat-hoek 928118 | rode schil op de afgeschuinde hoek, lager | rode schil op de hoek loopt tot boven de gevel door (opvallender); achter de dakkapellen een BAG-voormuur met generatorband (tegeltjes) boven de kroonlijst; de lichtgroene modelmansarde is weg (ligt onder het BAG-dak, achter de BAG-voormuur) | **huidig** |

**Oordeel:** `schil=bag` is niet beter als standaard. Het lost probleem 1 (effen grijze daken) en 2 (gezakte blokken, vrijstaande topgevels) op, maar overal waar de BAG-gevelmuur hoger is dan de gebakken gevel (de meerderheid, zie onderzoek) komt de generatorgevel boven de kroonlijst te staan, en de rode hoek (probleem 3) wordt erger. Het werkt goed waar gevel-top en BAG-goot binnen ~0,5 m gelijk liggen (Goudkantoor, rijtjes Brugstraat-oost).

## Spawn-URL's

- Brugstraat: `http://localhost:5173/?campos=-376.3,13.0,323.0&look=-382.5,8.0,303.5&fov=60` (+ `&schil=bag`)
- Oude Boteringestraat 19: `http://localhost:5173/?campos=-140.2,13.0,7.6&look=-128.0,8.0,-6.6&fov=60` (+ `&schil=bag`)
- Goudkantoor: `http://localhost:5173/?campos=-19.4,16.0,76.2&look=-15.2,8.0,100.6&fov=60` (+ `&schil=bag`)
- Stoeldraaierstraat-hoek: `http://localhost:5173/?campos=-176.0,1.7,258.0&look=-192.0,6.5,249.0&fov=55` en bovenaf `?campos=-180.0,12.0,236.0&look=-198.2,9.0,240.0&fov=60` (+ `&schil=bag`)

## Open punten

- **Hybride per pand** (aanbeveling): `schil=bag` automatisch alleen voor panden waar |BAG-goot op de gevellijn − `modelProfile.voor`| < ~0,5 m, anders de huidige schil. De meting zit al in het onderzoeksscript (scratchpad `schil/onderzoek.mjs`); het kan als vlag per pand in `shellPlanes` komen.
- Waar model en BAG > 3 m in hoogte verschillen (Brugstraat 11/13): eerst nagaan welke klopt (foto), dan bakken of `schil` in placements zetten.
- BAG-muren boven de kroonlijst van gebakken panden dragen de generatorgevel (ramen, banden); bij een hybride moet die strook een effen baksteen-/pleisterkleur krijgen.
- Deel 4 (kleurvariatie modeldaken via de pandenshader, `?modeldak=0`) niet gedaan: geen tijd.
