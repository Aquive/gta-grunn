# Backlog GTA Grunn

Alles wat de gebruiker zegt komt hier eerst op (gemarkeerd met **[G]**), plus eigen ideeën en zorgpunten uit
agentrapporten. Oppakken van **licht naar zwaar**: eerst alles uit *Licht*, dan *Middel*, dan *Zwaar*; binnen een
groep gaan [G]-punten voor. Afgerond → weghalen (git bewaart de geschiedenis).

Zwaarte: **Licht** = één bestand / constante / kleine fix (Haiku/Sonnet, < ~15 min) · **Middel** = feature of fix
over een paar bestanden (Sonnet) · **Zwaar** = nieuw systeem, rendering-architectuur, hele stad (Opus).

## Lopend
- [ ] Woonboten LOD/culling per tegel, ark-daken, loopplank. (agent `woonboot`, Sonnet)
- [ ] Onderdoorgang rest: bomen/lantaarns onder het dek schuiven naar dekhoogte (`surfaceY` zonder hint = dek); `crowd.js` en grasplukjes geven geen yHint; geen leuningen langs de dekrand; U.T. Delfiaweg onder Johan van Zwedenlaan (`?x=-3583&z=490`) niet in beeld; tweede tunnelstuk Suikerzijdepad (x −1568…−1581) zonder weg erboven. (agent `onderdoor2`, Sonnet)
- [ ] **[G]** Bewegwijzering: ANWB-wegwijzers en fietspaddenstoelen/knooppunten. (agent `wegwijzer`, Sonnet)
- [ ] Laadtijd verder omlaag (canvastexturen, gevelattributen, grondprofielen naar build). (agent `laadtijd`, Opus)

## Licht
- [ ] Hoendiep-LOD: dither-overgang 400–480 m niet beoordeeld, schaduwen faden niet mee, BatchedMesh/ShaderMaterial in tegels niet gepatcht; nieuwe erfkleuren (YARD #948d7e, PAVED #8c877d) niet bij een boerderij bekeken (`?x=-1400&z=650&h=4.7`).
- [ ] Perf: `src/batchedCull.js` leunt op interne velden van three r186 (test bewaakt, terugval op three-culling) — bij three-upgrade nalopen; meten met `?perf=1` → `__perf.report()`, vergelijken met `?fpsopt=0`.
- [ ] Dienstregeling: spel kent geen weekdag (altijd doordeweeks; za/zo zitten wel in `gtfs.json`); nachtritten 00–05 benaderd; feed 9630, verversen met `npm run fetch:gtfs`.
- [ ] Bushaltes: open deur toont alleen zwarte rubberlijst (geen lichte binnenkant); instappers verschijnen plots op 7 m; max 6 reizigers; deuren en reizigers niet in beeld gezien (`?x=6.9&z=527.9&h=3.2&time=12:00`); van de 100 GTFS-haltes maar 1 losse paal — nagaan; kruispuntvrij schuiven niet in beeld gecontroleerd.
- [ ] Z-fighting rest: daklijsten van `groteMarktExtras` niet gemeten; ~135 m² BGT-overlap blijft door zelfsnijdende ringen. Bewaker: `node scripts/coplanar-check.mjs`.
- [ ] Kades rest: credit-URL's waterschappen zijn homepages i.p.v. peilbesluiten; grens Eemsboezem/Electra zelf uit AHN afgeleid.
- [ ] Verkeer: kant 2902 (Hoogkerk) geeft nog de meeste 'wielen op stoep' — smalle eilandstrook (~1,5 m) naast de rijstrook, rijstrook-offset daar bijstellen (`?x=-1519&z=656&h=1.0`); `roadSpecks` (vlakjes <8 m² → asfalt) effect niet geteld; bochtpaden fietsers niet in beeld gecontroleerd (`?x=202&z=662&h=3.2`).
- [ ] Eilanden: doorsteek snijdt het hele eiland over de breedte, ook brede eilanden; smalle vluchtheuvels (fn voetpad) blijven plat; geen harde bandbotsing (2D-fysica); doorsteek niet in beeld gecontroleerd (kandidaat x=-17.4, z=-361).
- [ ] Studenten: drinkhand in beeld nakijken (MOUTH_HAND y 1,5, opnieuw gebakken); terrasbotsing per set niet in beeld gecontroleerd; heaters zonder botsing.
- [ ] NDW-drukte: alleen zondag ~12:00 gemeten (actuele minuutwaarde) — fetch herhalen op een werkdag in de spits (`npm run fetch:ndw-intensiteit -- --herhaal=N`); tijdvakken niet gekoppeld aan `dayclock`; Hoendiep '35% te rustig' niet bevestigd.
- [ ] Autohoogte/koplampvlek: lichtvlek op brugopritten niet in beeld gecontroleerd (spawn Abrug viel in het water); speler-fysica `wheelbase` in `TUNING` nog vast.
- [ ] Inritten: hellingen effen gekleurd (geen bestratingstextuur); korte trede aan uiteinden randhelling mogelijk; BGT-uitrit zonder OSM-weg alleen bij stoep-/flat-buur; `inrittenFor` (~75 ms) kan naar build-time.
- [ ] Boerderijen: maar ~3 erven herkenbaar (BAG-panden ontbreken in het buitengebied); loodsen rond (-2250,670) misschien bedrijfsunits; schuurdeuren, lichtstraat en rieten dak ontbreken.
- [ ] Volgers: niet in het spel bekeken; hond blaft niet (geen geluidshaak); gevelcheck alleen binnen 120 m van de speler.
- [ ] Straatmaterialen rest: A-Kerkhof nagaan (OSM paving_stones vs. foto); 90°-keperverband; OSM-banden zonder goot; contextring en zijkant brugdekken effen; Trompkade-overlap.
- [ ] Politie: terugsnappen naar de weg bij rammen (>15 m, `COP.offRoadFree`) niet in beeld gecontroleerd (`?wanted=3`).
- [ ] Voetgangers: haar zit star aan het hoofd (geen nawaaien); rok niet per beenstand/LOD1 gecontroleerd; wielen alleen vooruit.
- [ ] Belijning: 'BUS'-tekst en fietssymbolen (om de 32 m) niet in beeld bekeken (`?x=-688&z=98` Westersingel); uitritten zonder tanden; eenrichtingspijl per strook alleen bij `lanes`-tag; minimap-pijltjes niet gezien.
- [ ] Gevelverlichting: kabels zonder doorhang; 61 wandlampen en 90 overspanningen zonder bruikbare gevel weggelaten; tunnel-/brugverlichting ontbreekt. Verkeerslichten nu 89 (gemeente + OSM): auto's stoppen op meer kruispunten — doorstroming nalopen.
- [ ] Busstrook Gedempte Zuiderdiep en buskeertijd niet visueel gecontroleerd.
- [ ] Bus: livery-zwaai loopt over de ruiten; wielen sturen niet mee; geen derde deur; ~3.300 driehoeken per bus (LOD); gelede bus (18 m) vraagt ander agent-formaat in `traffic.js`.
- [ ] Woonboten: ~155k driehoeken (~880/boot) en nooit geculd (één mesh per materiaal) — LOD of per-tegel; ark-daken ~1 m boven de kade; loopplank snijdt soms de kademuur.
- [ ] Rosse buurt: portiekfiguren roken niet; Hoekstraat/Muurstraat op lage dichtheid — nagaan; botsing niet in beeld gecontroleerd (spawn `?x=-140.5&z=507.4`).
- [ ] Bekijkmodus: torenframing (Martinitoren/Der Aa) en camerainkorting niet in beeld bekeken; camera tot 0,6 m van de gevel in steegjes; gevelstenen bestaan nog niet als data; geen gamepad-knop.
- [ ] Politieauto's: striping, POLITIE-plaatsing en lichtkleuren niet in beeld gezien (`?wanted=3&time=night&copd=12`); geen halo (geen bloom-pass); afslagverbod-check alleen op het beste pad, startkant zonder voorganger.
- [ ] NDW-borden: nog niet getekend C17–C21, D2/D3, F3/F4, J-borden (behalve J24); B3/B4/B5 benaderd; stapels > 1,6 m afgekapt (zonepalen missen 1–2 platen); kijkrichting alleen op eenrichtingswegen geijkt; data ~2022, `npm run fetch:verkeersborden`.
- [ ] Besturing: beste scores verhuisd van H naar **B** (H = besturingsoverzicht) — controleren of dat overal klopt (missies-UI, teksten); overlay met URL-lijst wordt lang op lage schermen.
- [ ] Meubilair: bank-oriëntatie bij water/gevel alleen unit-getest; moderne/highway-lantaarn en afvalbak niet in beeld gecontroleerd; gaatjes in de bank zijn vlakjes (eventueel goedkopere texture).
- [ ] Parkeervakken: tekst LADEN/LOSSEN kan op sommige vakken gespiegeld staan (kant −v niet overal de weg); symbolen alleen op ASCII-raster bekeken; visgraathoek vaste schatting; haaks neus-in/-uit willekeurig; `parkeervakken.json` hangt af van `playArea`.
- [ ] Wikidata: grote-pand-snap (≤40 m) kan een buurpand pakken; minimap mijdt alleen Wikidata-labels onderling.
- [ ] Gemeentebomen: 16 bomen nog weggefilterd (diep in rijbaan, `GEM_ROAD_EDGE_MARGIN` 2,5 m); 90 lege boomspiegels bewust leeg (gekapt/herplant); maandelijks verversen met `npm run fetch:bomen`.
- [ ] Groninger Museum: Coop Himmelb(l)au met echte wiggen; trommel-kade alleen gemeten, niet in beeld (`?x=-6.6&z=800&h=0`).
- [ ] Meshes met per-vertex-offsets (zoals abri `posterQuads.start`) moeten `geometry.userData.lifted`/`noLift` zetten: nalopen bij nieuwe meshes.

## Middel
- [ ] Laadtijd verder (nu ~4,4 s tot Klaar op gedeelde machine): ~200 ms canvastexturen (graffiti, borden, Grote Markt, busdisplay 1024×7168) naar een worker; staart gevelattributen ~200 ms, randlijnen ~150 ms, `liftStatic` ~350 ms; `applyGroundProfiles`+`inrittenFor`+stoepranden (~0,3 s) naar build met versiecheck op `STREET_PROFILES`. `__loadTimes` in de console.
- [ ] Gevelstijl uit Mapillary maakt het centrum te grauw/donker: warmer/lichter kalibreren, foute kleuren filteren.
- [ ] `WEBGL_multi_draw` ontbreekt in sommige browsers (bomen 1 draw call per boom): testen in Safari/Firefox.

## Zwaar
- [ ] **[G]** Weginrichting uit open data (samen met het eenrichtingspunt):
  - ~~verkeersborden~~ gedaan (NDW, 2026-10-11). (BGT-puntobjecten `bord`/`paal`/`straatmeubilair`/`vegetatieobject_punt` zijn in het centrum leeg — gemeente vult IMGeo-plus niet; getest 2026-10-10.)
  - bewegwijzering: loopt (agent `wegwijzer`);
  - zebrapaden: OSM `crossing=zebra/marked/traffic_signals` (nodes en `footway=crossing`), tekenen op de BGT-rijbaan;
  - belijning: OSM `lanes`, `turn:lanes`, `cycleway=lane`, `busway`, haaientanden bij `give_way`; rand-/middenstrepen en fietsstroken per BGT-rijbaan;
  - bronnen in credits.js + README.
- [ ] Nieuwe load-caches gaan uit van onveranderlijke stadsdata na het laden (checken alleen lijst+lengte): bij live-editing/streaming herzien.
- [ ] Bomen: echte impostor i.p.v. zichtbare overgang op 120 m; bladkaartjes van dichtbij plat.
- [ ] Schaduwen bij lage zon (nu ondergrens 11°); seizoenen/weer koppelen aan zonsop- en ondergang.
- [ ] Props/borden/geveldetails per tegel cullen.
- [ ] Echt streamen van tegels; buildings.bin 10 MB verkleinen.
- [ ] Eindreview van de hele branch (Opus) en afronden van fase 1.

## Vragen aan de gebruiker
- Meer fps overdag kan alleen met zichtbaar verschil: zachtere/goedkopere schaduw (VSM 3,4 ms), pixelratio 2→1,5 (3,5 ms) of MSAA uit. Welke mag?
- Mapillary-licentie (CC BY-SA): mogen afgeleide gevelkleuren/foto's mee in de publieke versie?
- Publiceren op GitHub Pages: repo en toestemming om te pushen.
- Ondertitel "Stad in de steigers" op het titelscherm vervangen?
- Busbaanmarkering: rood asfalt / "BUS" op de weg?
- Pakhuizen (B04) en gasthuizen (B15) worden nu gegenereerd, tegen §5 van het geveldocument in: akkoord?
