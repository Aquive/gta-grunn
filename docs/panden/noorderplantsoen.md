# Noorderplantsoen

Stadspark (20 ha, aangelegd vanaf 1875–1880 in Engelse landschapsstijl op de oude vestingwerken; rijksmonument sinds 1971). Speelgebied: `lib/plantsoen.js` `plantsoenShapes()` (OSM-parkgrens + 40 m, plus de Hortusbuurt ertussen). `?plantsoen=0` = vlak maaiveld en geen aankleding (de parkgrond hoort wel bij het speelgebied).

## Bronnen

| Bron | Licentie | Gebruikt voor |
|---|---|---|
| OSM way 222442513 (leisure=park) | ODbL | parkgrens (`PARK_POLY`, DP 1,5 m), paden (footway/cycleway uit de ringtegels) |
| OSM way 94069924 (grote vijver), 94071727 (Plantsoengracht) | ODbL | parkwater (`isParkWater`) op vijverpeil |
| OSM way 507666910 (building=roof, Muziekkoepel) | ODbL | plattegrond Muziekkoepel |
| BAG 0014100010959647 (Paviljoen, 1930) | CC0 | footprint Paviljoen, goothoogte 3,4 m |
| BGT (begroeidterreindeel: heesters, bosplantsoen, struikrozen, planten) | CC0 | struiken, onderhout, rozenperk, vaste planten rond de vijver |
| AHN4 DTM 0,5 m (PDOK WCS) | CC0 | glooiend maaiveld (`public/plantsoen-terrain.bin`): de Kattenberg/Jatsdwinger is tot ~10 m hoog |
| Commons [Paviljoen Noorderplantsoen bij avond.jpg](https://commons.wikimedia.org/wiki/File:Paviljoen_Noorderplantsoen_bij_avond.jpg) (Hardscarf) | CC BY-SA 4.0 | vorm/kleur Paviljoen; vanaf het noorden, nacht |
| Commons [Groningen - Noorderplantsoen - muziekkoepel.jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Noorderplantsoen_-_muziekkoepel.jpg) (Hardscarf) | CC BY-SA 4.0 | vorm/kleur Muziekkoepel; vanaf het westen, nacht/sneeuw |
| Commons Noorderplansoen884.JPG (Serasso, CC BY-SA 3.0), 20110929_Leliesingel_Noorderplantsoen_Groningen_NL_2.jpg (Wutsje, CC BY-SA 3.0) | CC BY-SA 3.0 | vijverrand (lage betonrand, grindpad langs het water) |
| nl.wikipedia *Noorderplantsoen* | CC BY-SA | geschiedenis, betonrand vijver (1911, Mulock Houwer), >50 boomsoorten |

Foto's staan alleen in `.cache/plantsoen/ref/` (niet in git, niet in het spel).

## Paviljoen (Kiosk, `plantsoen-paviljoen`)

S.J. Bouma, 1930; Amsterdamse School met De Stijl-trekjes. Script `scripts/bake/noorderplantsoen.mjs`; het model volgt de BAG-footprint exact (de footprint wordt naar het modelstelsel omgerekend), de BAG-schil is vlak gedrukt.

- **Gezien:** rondlopende glaswand in roomwitte kozijnen met bovenlichten, dunne witte dakrand met ruim overstek, getrapte witte torenmassa aan de zuidkant met een hoog smal blok bovenop, groene lichtbak op het dak vóór de toren.
- **Geschat:** torenhoogtes (4,7 / 6,0 / 8,0 m), plint (0,45 m), vakbreedte (~1,25 m), overstek (0,7 m), tekst op de lichtbak (de foto toont een schrijfletter-logo; wij zetten "Paviljoen"), ramen in de toren.
- Vergeleken in 3 rondes (t9 → t11 → t14): de plint is lichter gemaakt, de dakrand dunner, de toren heeft nu drie treden, en de lichtbak staat hoger (eerst onzichtbaar achter de dakrand).
- De horeca-poi "Zondag Kiosk" ligt 1,6 m buiten de BAG-footprint. Die kreeg een generator-winkelbord op de toren. Nu hoort een poi binnen 2,5 m van een vrijstaand gebakken pand bij dat pand (`markPanden`), zodat het bord wegvalt.

Spawn: `?campos=-741,2.0,-549&look=-726,3.2,-569&fov=60`, of lopend `?x=-735&z=-552&h=2.4`.

## Muziekkoepel (`plantsoen-muziekkoepel`)

J.A. Mulock Houwer, 1905, Jugendstil; rijksmonument 486816. Er is geen BAG-pand. Het model staat op de OSM-plattegrond en heeft een eigen botsvlak (`botsing` in placements: voet + heg). Zonder BAG-id valt `fitShells` er niet over.

- **Gezien:** verhoogde voet met heg eromheen, vier roomgele hoekpijlers, wit spijlenhek, plat dak met uitstekende pergolalatten, groenblauw plafond.
- **Geschat:** voethoogte (1,1 m), pijlerhoogte (3,0 m), dakdikte, de trap aan de ronde oostkant (die vorm staat in OSM; de trap zelf is niet op de foto te zien), consoles.
- Vergeleken in 2 rondes (t10 → t11): de bovenrand van staande spijlen is vervangen door liggende latten, de kleur is roomgeel in plaats van wit, en de heg heeft een eigen materiaal (niet langer het dakpatroon).

Spawn: `?campos=-707,2.0,-641&look=-718,3.0,-650&fov=60`.

## Landschap (`build-city` → `city.json`, `plantsoen-terrain.bin`; runtime `src/plantsoen.js`)

- **Maaiveld:** `lib/plantsoenTerrain.js` `buildParkTerrain`. Dat is AHN-DTM min het straatpeil rondom (IDW van straatmedianen); nul in het water en aan de parkrand (vervaging 7 m / 4 m). Het werkt via het tilveld (`createLiftField(…, { terrain })`, per 16 m-cel), dus `surfaceY`, `liftStatic` en `liftBuildings` lopen mee. Er komt geen bestrate oprit-lap over de heuvels.
- **Water:** de vijver en de Plantsoengracht liggen op vijverpeil, 0,45 m onder het maaiveld (`vijverSamples`, 4e element = 1 → `waterLevel` klemt tot 0,3 m). Ze hebben geen leuning, bolders of trappen (`w.park`).
- **Bomen:** `parkTrees` maakt 453 extra bomen. In bos-vlakken staan groepen (beuk, eik, kastanje, plataan, linde, esdoorn, …), op gazons solitairen (o.a. rode beuk), en langs het parkwater treurwilgen. Er zijn drie nieuwe soorten in `treeTypes`/`treeGen`: `treurwilg`, `beuk` en `rodebeuk`. Bestaande gemeentebomen houden voorrang; die data stopt bij z ≈ −623, dus het noordelijke deel krijgt alleen gegenereerde bomen.
- **Aankleding (`src/plantsoen.js`, +4 draw calls):**
  - `plantsoen-groen` en `plantsoen-gras` (ronde 3, zie onder; vervangen `plantsoen-struiken`/`plantsoen-bloemen`);
  - `plantsoen-riet`: rietkragen langs het parkwater;
  - `plantsoen-vogels`: eenden en twee zwanen op de vijver, die alleen zwemmen als de camera in de buurt is.
- **Rozentuin:** de BGT heeft alleen een rozenperk van 7 m² (struikrozen bij −820, −620). Wikipedia en web noemen geen rozentuin (opnieuw gezocht in ronde 2: niets). Zie ronde 2.

## Ronde 2: mooier en levendiger (`lib/plantsoenDecor.js`, `src/festival.js`, `src/plantsoenLife.js`)

| Onderdeel | Wat | Gezien / geschat |
|---|---|---|
| Rozentuin | buxusrandjes langs de formele BGT-perken rond de vijver (≤ 90 m) en het rozenperk, met stamrozen (stam + bol met rozen) om de 2,6 m in de perken | geschat: de formele perken rond de architectonische vijver (Mulock Houwer, 1911) zijn als rozentuin uitgewerkt; geen bron voor een aparte rozentuin |
| Parklantaarns | om de 26 m langs elk parkpad, afwisselend links/rechts, niet binnen 16 m van een gemeentelantaarn; slanke grijze mast met kleine kap, warm licht 's avonds; omrijdbaar | **gezien**: mastvorm op Commons-foto Leliesingel/Noorderplantsoen (2011); plekken geschat (de gemeentedata stopt bij z ≈ −623) |
| Terras Paviljoen | tafelsets (4 stoelen, deels parasol) op het BGT-erf naast het Paviljoen | geschat (plek = BGT-erf; meubels generiek) |
| Grachtrand | de Plantsoengracht heeft nu overal een grasoever (talud) tot aan het water, ook naast een pad (`parkGrassBank`, `lib/quays.js`); de vijver houdt de lage betonrand | vijver: gezien (Commons, betonrand 1911); gracht: geschat |
| Gras | ruig gras (meer plukjes en bloemetjes) rond de boomstammen en in een strook van 3 m langs het parkwater (`city.roughGreen` → `lib/groundMask.js`); olifantenpaadjes waar twee paden een hoek van 25–75° maken; vertrapt gras bij de festivaltafels en voor de kramen (`plantsoen-paadjes`) | geschat |
| Leven | groepjes op de gazons (staand; geen zit- of lighouding in het VAT-systeem), joggers over het ringpad rond de vijver, wandelaars op de parkpaden; overdag meer dan 's nachts (`parkCrowd`) | geschat |
| Festival | zie `docs/panden/noorderplantsoen-festival.md` | geschat |

Niet gedaan, met reden:
- **Bruggetjes over de Plantsoengracht:** OSM heeft in het park geen brug-ways en geen paden die aan beide oevers doodlopen; een verzonnen brug zou de herkenbaarheid schaden. Alleen de (tijdelijke) houten festival-loopbrug over de vijver.
- **Toegangspoorten/hekken:** geen bron gevonden voor poorten of hekken bij de parkingangen; alleen de festivalbogen.

Draw calls ronde 2: `plantsoen-objecten` (BatchedMesh, alles: lantaarns, terras, rozentuin, festival), `plantsoen-lichtvlekken` (alleen 's avonds) en `plantsoen-paadjes` = +3.

## Ronde 3: natuurgetrouwe begroeiing (`lib/plantsoenGroen.js`, `src/plantsoenGroen.js`)

Melding: "het plantsoen lijkt nog heel nep met de bosjes". Nulmeting: de struiken waren facetbollen (icosaëder) in één groentint, de rozen ijsbolletjes op een stok, het gras een glad tapijt zonder sprieten dichtbij, en de OSM-haag/het struweel in het park stonden er dubbel als platteland-blokjes (`countryside.js`).

| Onderdeel | Wat | Gezien / geschat |
|---|---|---|
| Struikmassa's | BGT heesters (28 000 m², 86 vlakken) + OSM `natural=scrub` dat geen BGT-vak is: jitter-raster 1,75 m, per vlek van ~7 m één hoofdsoort (rododendron, hulst, liguster, taxus, hazelaar, vlinderstruik) met 15 % bijmenging; binnenin hoog (tot 3,6 m), aan de rand lager en ijler; zoom van ruig gras en varens net buiten het vak | plaatsing: **data** (BGT/OSM); soortkeuze geschat (Engelse landschapsstijl; Wikipedia noemt > 50 boomsoorten, geen struiklijst) |
| Ondergroei | in BGT bosplantsoen en OSM `landuse=forest`: varens (in groepjes), jonge hulst/taxus/hazelaar, ruig gras; open en dichte plekken (gladde ruis) | geschat |
| Strooisel | 2–4 platte bladkaarten onder elke parkboom, voller in herfst/winter; pol ruig gras tegen de stam | geschat |
| Borders | BGT plantsoen/planten rond de vijver: vaste planten (blad + bloemsteeltjes) in drifts van één kleur (~2,5 m) | plek: **data** (BGT); soorten/kleuren geschat |
| Rozen | BGT struikrozen: struikrozen; rozentuin van ronde 2: stamrozen (steel + bladbol + rozen) en buxusrandjes als geschoren haagjes | plek: data/ronde 2; uitvoering geschat |
| Oever | zegge, gele lis en ruig gras op de landkant van de vijver en de Plantsoengracht, in plukken per ~7 m (gracht vaker dan de betonrand van de vijver); het riet in het water blijft | geschat |
| Haag | OSM `barrier=hedge` in het park (way 1435906446 bij de Kattenberg, 1,5 m): haagmodules van ~1 m met kaarten op een donkere kern; blokkeert (botsvlak) | plek: **data** (OSM), hoogte geschat |
| Gras | sprieten (leuven.site streetTurf) binnen 10 m van de camera op de gazons: maaibanen van ~1,6 m, langer gras (tot ~3×, strokleurige toppen) langs pad, struikvak, boomvoet en water, ijler vlak langs het pad (slijtrand) | geschat |

Seizoen: bladverliezers (hazelaar, vlinderstruik, varen, borders, rozen, deels liguster) verkleuren en vallen mee met de bomen (`uSeason`); bloei per groep (`bloomAt`): rododendron en gele lis half april – half juni, rozen en borders juni – september, vlinderstruik juli – september. Wind (zachte zwaai + fladderen), meebuigen rond de speler/auto (straal 1,4 m; hagen niet). LOD: elke soort krimpt naar de voet vlak voor zijn `far` (90–320 m) en wordt daarbuiten verborgen (`setVisibleAt`, alleen na > 4 m camerabeweging).

Draw calls ronde 3: `plantsoen-struiken` en `plantsoen-bloemen` zijn vervangen door `plantsoen-groen` (BatchedMesh, alles) en `plantsoen-gras` (sprieten) = ±0.
