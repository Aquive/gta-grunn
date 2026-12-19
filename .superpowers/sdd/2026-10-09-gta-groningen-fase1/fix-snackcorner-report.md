# Snackcorner Big Snack Hoek (Grote Markt 34a, hoek Oosterstraat)

Branch `wt/snackcorner`. Vraag: de snackbar op de hoek uitwerken met een kroketdief, plus een bedelaar.

## Wat er is

**Pand en pui.** De snackbar is **Big Snack Hoek**: OSM `amenity=fast_food`, name "Hoek", Grote Markt 34, BAG 0014100010916217.
Het pand was al gebakken (`gm-west`, knopen `gm34a-a/b/c`). Alleen de pui is opnieuw gebakken, met Commons 57605394 (2017)
en Mapillary 314089176899531 (2018) als bron:
- de grote automatiek met 9 RVS-kolommen × 8 verlichte vakjes (`neon`), met snacks in de vakjes en de echte opschriften
  (KIPBURGER, BROODJE KROKET, JOPPIE BURGER, GRILLBURGER, EIERBAL);
- de band "BIG SNACK HOEK" (stand 2018) met een snackfoto;
- de kleine automatiek (KWEKKEBOOM KROKET, KALFSKROKET, FRIKANDEL) met het gele Big Snack-bord en de rode ruit;
- een glazen ingang (die door de winkel-shader een interieur krijgt), een deur, witte panelen en de luifel op 2,95 m;
- ovale Kwekkeboom-borden onder de HOEK-borden.

Bronnen en gezien/geschat staan in `docs/panden/gm-west.md`. Het pand stond al in placements en `HERO_PANDEN`; daar is niets aan veranderd.

Kosten: van 9,4k naar 27,0k driehoeken en van 0,7 naar 2,4 MB GLB. De vakopschriften en letters wegen het zwaarst. Het blijft +0 draw calls.

**Scène** (`src/snackcorner.js` met de pure kern `src/lib/snackcorner.js`):
1. Een klant komt uit de Poelestraat, gooit twee muntjes in (twee keer een tik), trekt een klepje open (klep plus donker gat) en haalt de kroket eruit.
2. De dief hangt intussen voor het theater rond. Hij grist de kroket weg en sprint met 7,2 m/s met maaiende armen
   (clip `flee`). Bij elke ronde wisselt hij van route: de Oosterstraat in, of schuin over de Grote Markt naar het noordwesten,
   oost van de kerstmarktkramen.
3. De klant staat verbouwereerd (clip `shrug`) en roept "Hé! Mien kroket!" in een tekstwolkje met een gesynthetiseerde schreeuw.
   Hij loopt de dief twee passen achterna, sjokt terug naar de muur, blijft even staan en gaat weg.
- Dat herhaalt zich elke 60–180 s zolang de camera binnen 120 m is.
- Met `?snackcorner=1` begint het meteen en daarna om de 6–10 s. Met `?snackcorner=0` staat alles uit.
- **Bonus:** haal je de dief te voet in (≤ 2 m), dan valt de kroket op de straat en verschijnt de flash "Kroket gered!".
  Dit is alleen met unittests gecontroleerd, niet in de browser.

**Bedelaar** tegen de gevel van het Grand Theatre, 2,7 m van de oosthoek tussen de gele deur en de foyer, ~9 m van de automatiek:
- hij zit geknield op de hielen (clip `kneel`), met het hoofd gebogen, op platgedrukt karton;
- hij heeft een beker in de hand, en naast hem staan een tas en een kartonnen bordje "HONGER / alle beetjes helpen / dank u ♥" (canvas);
- af en toe heft hij de beker, en zolang er iemand binnen 3,5 m is houdt hij hem geheven;
- komt de speler binnen 4,5 m, dan verschijnt "Heb je wat kleingeld?". Binnen 1,8 m geeft E een muntje: je hoort een tik,
  ziet "Dank je wel!" en er ligt een munt in de beker. De hint "Muntje geven" en `tryUse` staan in de E-keten vóór de minigames.

**Figuren.** Het zijn Leuven-Survivor-mensen via `getPeople().addSource` (+0 draw calls), geen capsules. Er zijn vier nieuwe clips
achter de bestaande geplakt in `scripts/bake-leuven-people.mjs`:
- `reach`: hand naar de automaat;
- `shrug`;
- `flee`: de sprint uit hun `survivorGait('Run')` met de armen boven het hoofd;
- `kneel`: heup omlaag, benen met IK, romp en hoofd voorover, beker heffen.

De bestaande clips en buffers zijn byte-gelijk gebleven (gecontroleerd); de bake is deterministisch. De handposities komen uit
`lib/snackcorner.js` en worden door de bake gedeeld met de runtime, zodat de kroket en de beker in de hand liggen. Elke clip
zet eerst alle botten terug naar de neutrale pose, want anders stapelen de aanpassingen aan botten die niet in idle zitten zich op.
In `src/peopleLeuven.js` is één regel aangepast: `look.coatRGB/pantsRGB/portrait/rain` gaan voor, zodat figuren vaste kleding kunnen dragen.

**Draw calls:** binnen 120 m +3 (blokjes, cilinders en het bordje), daarbuiten +0. Geen botsvlakken: niemand blokkeert.

## Bestanden
- nieuw: `src/snackcorner.js`, `src/lib/snackcorner.js`, `tests/snackcorner.test.js` (21 tests);
- gewijzigd:
  - `scripts/bake/gm-west.mjs` en `public/models/gm-west.glb`;
  - `scripts/bake-leuven-people.mjs` en `public/models/people/leuven-peds.{bin,json}`;
  - `src/peopleLeuven.js` (1 regel);
  - `src/main.js`: import, create, update op een eigen regel, plus `snackcorner.hint`/`tryUse` in de bestaande E-ketens van regel ~857 en ~980;
  - `docs/panden/gm-west.md` en `docs/map.md`.
- `placements.json` is niet gewijzigd. `save()` schrijft het hele bestand in een andere volgorde terug; die wijziging is
  weggegooid, want de gm-west-entry bleef identiek.

## Tests
`npx vitest run tests/snackcorner.test.js tests/people*.test.js tests/panden.test.js tests/bakeKit.test.js tests/minigames.test.js tests/stuck.test.js`: alles groen.
De volledige suite is niet gedraaid; die draait bij het landen. Er waren twee browserruns met controleshots (GPU, browserlock), zonder consolefouten:
- de automatiek, de klant die in de automaat grijpt, de grijp, de sprint de Oosterstraat in met de kroket in de hand, en het tekstwolkje;
- de bedelaar met karton, bordje, tas en beker.

## Testen
- Scène meteen: http://localhost:5173/?x=161&z=116&h=-2.8&snackcorner=1. Draai naar het zuidwesten, naar de automatiek;
  de ronde begint na ~0,5 s en de grijp volgt ~13 s later.
- Kijken zonder speler: http://localhost:5173/?snackcorner=1&campos=164,1.7,113.5&look=155.5,1.1,122.5&fov=55
- Bedelaar en muntje: http://localhost:5173/?x=150.7&z=118.7 (E binnen 1,8 m)
- Dev-console: `__snackcorner.restart(0|1)` start een ronde (0 = Oosterstraat, 1 = Grote Markt); `__snackcorner.state()` geeft de stand.

## Open / zorgen
- **Muts van de bedelaar weggelaten.** Het pet-accessoire van de Leuven-figuren oogt bij een gebogen hoofd als een plat blok
  (bij de dief ook, en daar is de pet ook weg). Mogelijk geldt dat voor alle oudere voetgangers met een pet: zet dat op de backlog.
- Het E-bereik van de minigame Big Snack Hoek (8 m rond de POI) overlapt de bedelaar (~7,6 m). Binnen 1,8 m van hem gaat
  het muntje voor; daarbuiten opent E de minigame.
- De dief rent dwars door voetgangers en over de rijbaan van de Oosterstraat, wat zo bedoeld is. Auto's stoppen niet voor hem.
- De klant en de dief zijn van vaste ids (9301/9302) en zien er dus elke ronde hetzelfde uit.
- De vakopschriften zijn op afstand onleesbaar klein (echte maat). De snackfoto op de band en de deur in facet c zijn geschat.
- De ingang van de snackbar is een donkere glaspui; overdag toont de winkel-shader weinig interieur.
