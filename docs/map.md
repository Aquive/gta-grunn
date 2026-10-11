# Kaart van de code (lees dit eerst)

Eén pagina om direct het goede bestand te vinden. Patroon: **`src/lib/x.js` = pure logica (geen three, getest in
`tests/x.test.js`)**, **`src/x.js` = three.js-mesh/systeem dat die logica gebruikt**. Coördinaten: lokale meters,
x = oost, z = zuid, y = omhoog. `main.js` laadt alles en draait de framelus (`frameStep`, elk subsysteem in `safe()`).

## Waar zit wat

| Onderwerp | Bestanden |
|---|---|
| Stadsdata bouwen | `scripts/build-city.mjs` (→ `public/city.json`, tegels `city-w0..w4.json`, `buildings.bin`, `ground.bin`), `src/lib/osm.js`, `bgt.js`, `bag.js`, `cityTiles.js`, `tiles.js` |
| Grondhoogte | `src/lib/surface.js` (`surfaceY`, `footprintY`, `baseY`) — altijd gebruiken voor alles dat op de grond staat |
| Diepte / z-fighting | `src/layers.js` (laagstapel), `src/depth.js` (reversed depth + polygonOffset) |
| Coplanaire overlap (z-fighting-bewaker) | `src/lib/coplanar.js` (detector), `src/lib/groundClip.js` (BGT-overlap wegsnijden in `scripts/bgt-ground.mjs`), `src/lib/buildingOverlap.js` + gegenereerde `buildingOverlapFixes.js` (dubbel pand, 2 cm schuif); rapport: `node scripts/coplanar-check.mjs [--write] [--fail]` |
| Grond, straten, stoepen | `src/ground.js`, `groundMaterials.js`, `groundPaving.js` (+ worker), `src/lib/groundSurface.js` (materiaal per vlak), `streetProfiles.js` (**override per straat**), `paving.js` (texturen), `roadDetails.js` (markering, banden) |
| Water, kades, bruggen | `src/canals.js` (woonboten: `src/houseboats.js`: ark/schip/modern, 3 meshes, verlicht glas via dagcyclus), `src/lib/quays.js`, `waterLevel.js`, `bridges.js`, `ramps.js`, `rampGround.js` |
| Gebouwen / gevels | `src/world.js` (`decodeBuildings`), `facadegen.js`, `facades.js`, `materials.js` (ramen, `windowTint`), `roofs.js`, `src/lib/facade*.js`, `photofacades.js` (Mapillary) |
| Landmarks | `src/landmarks.js` (Martinitoren e.d.), `landmarks-grotemarkt.js`, `landmarks-south.js` (station, Groninger Museum), `skins/grotemarkt.js` |
| Meubilair-modellen | `lib/furnitureModels.js` (geometrie lantaarns/banken/prullenbak, gloeiend deel = vertexkleur r=1), `lib/benchFacing.js` (zitrichting: water > gevel > weg) |
| Props / meubilair | `src/props.js` (lantaarns, borden), `furniture.js`, `abri.js` (+ `lib/abri*.js`), `market.js` (+ `lib/terrace.js`), `signs.js`, `billboards.js`, `graffiti.js` |
| Belijning (datagedreven) | `lib/laneMarkings.js` (pure): `laneRoadFields` (osm.js zet `lanes`, `bl` [links,rechts] 0/1 advies/2 gebod, `psv` 'l'/'r'/'lr', `lm:0`, `rb` op wegen), `lanePlan`/`laneLines` (midden-/rijstrookstrepen), `bikeLanes` (rood vlak + lijn), `busLanes` (lijn + 'BUS'-tekst, ook `kind=busway`), `blockQuads`/`bikeCrossingQuads`/`stopLineQuads` (city.markings k=`b`/`f`/`s`; `z` zebra, `g` tanden uit `roadDetails.extractMarkings`/`crossingKind`), `junctionTeeth` (tanden op mindere weg bij secondary/tertiary/rotonde zonder give_way-node). Tekenen in `roadDetails.js` (wit in `wegmarkering`, rood in mesh `fietsstroken`, alleen op BGT-rijbaan via `markable`). Nieuwe velden vragen `npm run build:city`. |
| Verkeer | `src/lib/traffic.js` (simulatie), `roadGraph.js`, `carriageway.js`, `access.js`, `vcp.js` + `vcpOverrides.js`, `busRoutes.js` (alle rijdende GTFS-lijnen, beide richtingen, geknipt op `playArea`; gekozen in build-city), `busFleet.js` (bussen per lijn uit `perHour`, plafond 40, GTFS-haltes op de route; `busLayover` in `lib/traffic.js` = keertijd aan het routeeinde zodat gedeelde assen niet drukker zijn dan de dienstregeling; `turnRestrictions.js` `resolveTurns` geeft `moot` (from-weg geen autoweg) naast `unresolved`), `gtfs.js` + `gtfsMatch.js` (OpenOV-GTFS: lijnen/haltenamen; `gtfsStopFor` koppelt op afstand ≤40 m, terugval zelfde naam ≤250 m; `stopBoard.js` = lijnenbord per halte → `props.board` → naambord-atlas in `props.js` (abri-paal 1,0×0,5 m) + `boardText` in de dienstregelingkaart van `interactSources.js`; `npm run fetch:gtfs` → `public/gtfs.json`), `trafficSignals.js`; bochtpaden (`bendPath` in `carriageway.js`: Bezier door het snijpunt van de rijstrooklijnen, binnenpunten op de rijbaan gezet via `graph.roadAt`; `connector()` in `traffic.js`, auto's volgen het pad op 6 m rond de knoop), buslijn-ligging (`busProfile`, `roundCorners`) en spawn-spreiding (raster `crowded()` in `relocate`); bushalte: bus-t = midden, stop = halte-t − `BUS_FRONT_DOOR` (`lib/busDims.js`, deurposities van `bus-mesh.js`) zodat de voordeur bij hokje/paal staat; GTFS-haltes zonder abri (<25 m) krijgen een haltepaal (`lib/haltepaal.js` `snapToKerb`: rechterstoeprand van de route via `kerbsAlong`, binnen `playArea`; `haltepaal.js`: paal + naambord uit `signAtlas`, +2 draw calls); abri→GTFS-platform kiest op rijrichting (`routeDirectionAt`/`stopHeadings` in `gtfsMatch.js`); `lib/busStopClear.js` schuift een bushalte-t weg van kruispuntknopen; `lib/departures.js` = eerstvolgende 3 vertrektijden per lijn (benadering uit ritten/uur, geen echte ritten-tijden in gtfs.json) op de speltijd, in de dienstregelingkaart; meshes `src/traffic.js`, `car-mesh.js`, `bus-mesh.js`, `taxi-mesh.js`, `parked.js` |
| Parkeervakken | `scripts/fetch-parkeervakken.mjs` (`npm run fetch:parkeervakken` → `public/parkeervakken.json`, vakken [x,z,len,wid,richting,type,soort,gemarkeerd]; `--derive` = opnieuw afleiden uit cache), `lib/parkeervakken.js` (polygoon→vak, `baySlots`, `bayMarkings`, `parkedFromBays`, `mergeParked`), `parkingBays.js` (1 mesh lijnen/blauw/groen, gebouwd in `roadDetails.js`), plaatsing auto's in `parked.js`; `?parkeren=0` = oude plaatsing. BGT-parkeervlak blijft alleen grondvlak (geen vakindeling) |
| Bomen / groen | `src/treeModels.js`, `lib/trees.js`, `treeTypes.js`, `treeGen.js`, `treePits.js`, `grass.js`, `tufts.js`; gemeentebomen: `scripts/fetch-bomen.mjs` (`npm run fetch:bomen`) + `lib/gemeenteBomen.js`, samengevoegd in `build-city.mjs` |
| Gemeente-straatobjecten | `scripts/fetch-gemeente-objecten.mjs` (`npm run fetch:gemeente-objecten`, cache `.cache/gemeente-objecten/`) → `lib/gemeenteObjecten.js` (rij → prop, stijl/richting) + `lib/gemeenteObjectenBuild.js` (opschonen, OSM-lantaarns vervangen; aangeroepen in `build-city.mjs`). Props `lamp` (stijl `classic`/`modern`/`highway`, `rot` = armrichting naar de weg), `container` (`frac`), `charger`, `fountain`. Rendering in `props.js`; maten/kleuren in `lib/lampStyles.js`. Valkuil: de bron kent geen masttype, de stijl volgt uit plek (binnen 650 m van de oorsprong = klassiek) en dichtstbijzijnde weg; alleen `Lichtmast` (geen wand-/overspanningsverlichting). Wand-/overspanningsverlichting en verkeerslichten: `lib/gevelLampen.js` (gevelzoek, kabelankers, signalen samenvoegen; één mesh `gevelverlichting` in `props.js`). |
| Verkeersborden (NDW) | `scripts/fetch-verkeersborden.mjs` (`npm run fetch:verkeersborden`, cache `.cache/verkeersborden/borden.json`, hergebruikt de spike-download van dezelfde dag) → `lib/verkeersborden.js` (RVV-code → tegelsleutel `CODE[:param][/zone]`, onderborden `tekst\|iconen`, azimut → `faceRot`, groeperen per paal, opschonen, OSM-`sign` binnen 8 m vervangen, `oneway:bicycle=no` → onderbord 'uitgezonderd' + fiets; aangeroepen in `build-city.mjs`). Props `bord` `{x,z,p:[[sleutel,rot,...onderborden]]}`. Tekenen in `lib/rvvDraw.js` (zelf getekend, canvas-atlas per sessie uit de gebruikte sleutels), indeling per paal `lib/bordLayout.js`, mesh `src/verkeersborden.js` (2 InstancedMeshes: palen + bordvlakken, `?stats=1` +2 draw calls, palen breekbaar via `poly.signIndex`). Nieuw bord = sleutel in `plateKey`/`FIXED` + tekenfunctie in `BASE`/`drawTile`. Valkuil: `bearing` is de rijrichting van wie het bord ziet (voorvlak kijkt ertegenin) en heeft meestal maar 4 waarden (gesnapt op de wegrichting); data ~2022; geen pictogram in onderborden (alleen tekst). |
| Verkeersdrukte (NDW) | `scripts/fetch-ndw-intensiteit.mjs` (`npm run fetch:ndw-intensiteit [-- --herhaal=N --interval=60]`, momentopnamen in `.cache/ndw-intensiteit/`, afgeleid `public/ndw-intensiteit.json`) → `lib/ndwIntensity.js` (parsen, tijdvakken, meetpunt→wegkant, `edgeWeights`) → `createTraffic({flowWeights})` (capaciteit, spawn- en route-kans per kant); `main.js` laadt het bestand, `?ndw=0` = uit |
| Wikidata / infokaartjes | `scripts/fetch-wikidata.mjs` (`npm run fetch:wikidata` → `public/wikidata.json`; `--derive` = opnieuw afleiden uit `.cache/wikidata/raw.json`), `lib/wikidata.js` (filter, categorieën, kaartlabels, `pickLabels` dichtheid), `lib/landmarkInfo.js` (`infoForBuilding(b)`, `infoAt(x,z)` → {titel, omschrijving, bouwjaar, architect, bron, licentie}; koppeling via `LANDMARK_QIDS`, rijksmonumentnr, punt-in-footprint); labels in `bigmap.js` en `hud.js` als aanvulling op de handmatige lijsten |
| Bekijkmodus (E) | `lib/interactables.js` (registry + zoekgrid, `pickTarget`, `chooseContext` auto vs. bekijken), `lib/interactSources.js` (abri-posters, gevels met info), `lib/facadeAnchors.js`, `lib/viewMode.js` (framing, overgang, zoom), `interactions.js` (prompt/kaartje/vignet/camera); `?debug=1` → `window.__interact.registry` |
| Politie | `src/lib/police.js`, `src/police.js`; NL-politieauto's: `src/police-mesh.js` (carrosserie-geometrie uit `car-mesh.js` wagon/mpv/transporter + striping-atlas), `lib/policeLivery.js` (wagenpark per id, atlas-UV, lampen, dubbele flits); eenrichting: `lib/onewayArrows.js` (pijlen in `roadDetails.js`, kaartpijltjes in `hud.js`/`bigmap.js`), `lib/wrongWay.js` (spookrijden, main.js), `lib/pedZone.js` (voetgangersgebied-detectie: alerte politie in main.js + politie rijdt er niet in; politie-regels normal/urgent in `lib/police.js`, graaf met `reverseOneway`), `bikeContra` (osm.js, roadGraph, traffic: fietsers tegen de richting in) |
| Mensen | sim `src/lib/pedestrians.js`, `crowd.js`, `people.js` (palet, atlas); tekenen `src/people.js` (VAT, `getPeople().addSource`), `crowd.js`, `crowdProps.js`, `boys.js`, `students.js`, `horse.js` |
| Obstakels | `src/lib/obstacles.js` (cirkels, `pushOut`): voetgangers lopen om terrasmeubilair/bierfiets/paard (`peds.setBlockers`), verkeer remt voor paard/bierfiets (`traffic.setObstacles`), bedraad in `main.js`; studenten drinken met VAT-clip `drink` (`drinkHand` in `lib/students.js`, bake `npm run bake:people`) |
| Rosse buurt | `src/redLight.js` + `lib/redLight.js` (Nieuwstad, Folkingestraat-stuk, Hoekstraat, Muurstraat: `STREETS`-dichtheid per straat; raamvitrines + vrouwen in bodywear-cellen `WINDOW_CELLS` (lib/people.js), 3 seksshops, scooters, kijkers/portiekfiguren; +4 draw calls; `?redlight=0` = uit) |
| Speler | `src/lib/car.js` (rijden), `onFoot.js`, `src/player.js`, `vehicles.js`, `camera.js`, `lib/collision.js` |
| Dag/nacht, weer | `src/daycycle.js`, `lib/dayclock.js`, `sky.js`, `weather.js` |
| UI | `hud.js`, `bigmap.js`, `menu.js` (`addControl`), `helpOverlay.js` + `lib/controls.js` (toets H/?: alle besturing; highscores = B), `missions-ui.js`, `arrow.js`, `changelog.js`, `strings.js`, `credits.js` |
| Buitengebied | `context.js` (contextring), `countryside.js`, `hoogkerk.js`, `lib/playArea.js`; boerderijen/schuren in de tegels: `lib/farms.js` (`classifyFarms` herkenning uit BAG-gebruik/footprint/dichtheid/OSM-`kind`, `farmLook` kleuren; haakt in `materials.js` `prepareFarms`/`facadeOf`/`roofHex` en `facadegen.js` blinde wanden + wit kozijn) |
| Dev | `devNotes.js` (F8-meldtoets → `docs/backlog.md` Inbox), `lib/devResume.js` (herladen op dezelfde plek), `fps.js`, `freecam.js` |

## Snelle knoppen (override-tabellen: één regel per melding, eerst hier kijken)
| Wens | Tabel |
|---|---|
| Afgeschuinde inritten/oversteken | `src/lib/inritten.js` (pure: `inrittenFor` → `city.inrit` {edges, ramps}, main.js na `applyGroundProfiles`; verlaagde band + helling bij zebra's en stoep→vlak stoepvlak), gelezen door `surface.js` (t:4) en `roadDetails.js` (`rampMeshTris`, in de bandenmesh) |
| Verkeerseilanden/middenbermen | `src/lib/eilanden.js` (pure: `isTrafficIsland` = BGT-functie verkeerseiland/berm of smal groen tussen twee rijbanen → layer SIDEWALK + `island`; `cutIslandsAtCrossings` snijdt het eiland bij zebra's (`city.markings`) en maakt een asfaltvlak `cut` op ROAD-hoogte), aangeroepen in `applyGroundProfiles` (groundSurface.js; bouwt `index` daarna opnieuw); `raisedEdges` geeft aan een `cut` alleen een opsluitband |
| Straatmateriaal / stoep / vlak plein per straat | `src/lib/streetProfiles.js` `STREET_PROFILES` |
| Boom, bank, prullenbak, fietsenrek, bord, lantaarn weg/verplaatsen/toevoegen, boomsoort | `src/lib/placeFixes.js` `PLACE_FIXES` |
| Verkeerstoegang / knip / eenrichting waar OSM fout is | `src/lib/vcpOverrides.js` |
| Uiterlijk vaste figuren (huid, haar, kleding) | `src/lib/people.js` `CELL_OVERRIDES`, `src/lib/boys.js` |
| Winkelbord-huisstijl per keten | `src/lib/brandStyles.js` |
| Boomsoorten (vorm, hoogte, kleur) | `src/lib/treeTypes.js` `TREE_TYPES` |
| Raamkleuren 's nachts | `src/materials.js` `WINDOW_TINT_GLSL` |
| Dichtheid verkeer/mensen per uur | `src/lib/dayclock.js` (`trafficDensity`, `pedestrianDensity`, ...) |
Komt een soort melding vaker terug en is er geen tabel: maak er een (pure `src/lib/<x>.js` + test), dan is de volgende keer één regel.

## URL-parameters (test)
`?x=&z=&h=` spawn (h in rad, 0 = noord) · `?time=night|evening|21:30` · `?cam=<landmark>|x,z&from=s&d=&y=&ly=`
inspectiecamera · `?stats=1` draw calls · `?fps=1` · `?fresh=1` niet verder waar je was · `?weather=rain` ·
`?cars=N` · `?bgt=0` · `?photos=0` · `?boys=1` · `?crowddemo=x,z` · `?car=<soort>` · `?debug=1` (`window.__game`).

## Databronnen
Welke bron waarvoor, wat nog nuttig is en wat leeg bleek: `docs/databronnen-status.md`.

## Valkuilen
- Hoogte nooit hard op 0 of een constante zetten: `surfaceY(x,z)` (kades, bruggen, Hoendiep liggen hoger/lager).
- Kades/bruggen: brughoogte = AHN (`lib/ramps.js` DECK_RANGE), boezempeil per zone in `lib/ahn.js` `boezemNap` (Diepenring NAP +0,55, Hoendiep/kanaal −0,93; wijziging → build-city), landhoofden per brug in `lib/abutments.js`, panden/gevel-details op de oprit via `terrain.js` `liftBuildings`.
- Vlakke lagen via `layers.js`; nieuwe meshes met per-vertex-offsets: `geometry.userData.lifted`/`noLift` zetten.
- `buildings.bin` alleen via `decodeBuildings`. `BatchedMesh` met bewegende instances: `frustumCulled = false`.
- Laadtijd: `window.__loadTimes` (en `performance.measure` 'load:*') geeft ms per onderdeel; nieuw systeem in `main.js` → eigen `lt('naam')`. In hete lussen geen array-destructuring (`const [x, z] = p` is in V8 3–12× trager dan `p[0]`/`p[1]`). Shaders worden tijdens het laden voorgecompileerd (`precompile()`); `scene.environment` staat daarom al vroeg.
- Draw calls: nieuwe features +≤4 (instancing/merging). Meet met `?stats=1`.
- Elke fout in de framelus zet alleen dat subsysteem uit (`safe(naam, fn)`), met rode melding linksboven.
- Nieuwe databron → `src/credits.js` + README. Geen tokens in client-code.

## Werkwijze
- Eigen tests: `npx vitest run tests/<x>.test.js`; volledige suite alleen vóór opleveren.
- Worktree `.superpowers/new-wt.sh <naam>`; landen `.superpowers/land.sh <naam> "<omschrijving>"`.
- Stadsdata opnieuw na wijziging bouwscripts: `node scripts/build-city.mjs`.
- Smoke: `node .superpowers/smoke.mjs http://localhost:5173/ "" "?time=night"`.
- Wielmaten per carrosserie (radius, wielbasis, track, bodemvrijheid): `WHEEL_SPEC`/`wheelFootprint` in `src/lib/carModels.js` voedt mesh, verkeer, geparkeerd, politie en speler; koplamp-lichtvlek volgt het wegdek via `src/lib/beamDrape.js` (instance-attribuut `drape`, vertex-shader in `traffic.js`).
