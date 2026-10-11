# Backlog GTA Grunn

Alles wat de gebruiker zegt komt hier eerst op (gemarkeerd met **[G]**), plus eigen ideeën en zorgpunten uit
agentrapporten. Oppakken van **licht naar zwaar**: eerst alles uit *Licht*, dan *Middel*, dan *Zwaar*; binnen een
groep gaan [G]-punten voor. Afgerond → weghalen (git bewaart de geschiedenis).

Zwaarte: **Licht** = één bestand / constante / kleine fix (Haiku/Sonnet, < ~15 min) · **Middel** = feature of fix
over een paar bestanden (Sonnet) · **Zwaar** = nieuw systeem, rendering-architectuur, hele stad (Opus).

## Lopend
- [ ] Mogelijke z-fighting tussen gevels `gevels-S07` en `grotemarkt-gevels` (x −10, z −40) en tussen dakvlakken (probe zf2; in de render niet gezien). (agent `zfight`, Sonnet)
- [ ] Coplanaire overlap binnen één BGT-mesh (heesters/plantsoen) bij de build clippen als het zichtbaar wordt. (agent `zfight`, Sonnet)
- [ ] Verkeer: 0,28 % wielen nog op de stoep (kruispunten/wegeinden, geen apart bochtpad); bussen (2,55 m) volgen de auto-ligging; BGT-parkeervakken nog niet gebruikt; service/access=none op standaardligging. (agent `verkeer4`, Sonnet)
- [ ] Verkeer: `agents.some()` (10 m-check) in `relocate` is O(n) per poging; auto's klonteren op korte tertiary-kanten; Hoendiep ~35% rustiger (`CAR_SPACING`/`CAP_FILL`). (agent `verkeer4`, Sonnet)
- [ ] Kades: beweegbare bruggen begrensd op 1,5 m (AHN 2,2–2,5 m), Laan 1940-1945 op 4 m; panden aan bruggenhoofden ~1 m in de oprit; landhoofden Herebrug; contextring-water op oud peil; boezempeil NAP −0,93 m is een aanname. (agent `kades`, Opus)
- [ ] Herestraat 50–58 fps overdag: meten en zo nodig optimaliseren. (agent `fps`, Opus)

## Licht
- [ ] Eilanden: doorsteek snijdt het hele eiland over de breedte, ook brede eilanden; smalle vluchtheuvels (fn voetpad) blijven plat; geen harde bandbotsing (2D-fysica); doorsteek niet in beeld gecontroleerd (kandidaat x=-17.4, z=-361).
- [ ] Studenten: drinkarm komt maar halverwege (`MOUTH_HAND` in `lib/students.js` bijstellen); terrassen zonder botsing voor de speler.
- [ ] NDW-drukte: alleen zondag ~12:00 gemeten (actuele minuutwaarde) — fetch herhalen op een werkdag in de spits (`npm run fetch:ndw-intensiteit -- --herhaal=N`); tijdvakken niet gekoppeld aan `dayclock`; Hoendiep '35% te rustig' niet bevestigd.
- [ ] Autohoogte/koplampvlek: lichtvlek op brugopritten niet in beeld gecontroleerd (spawn Abrug viel in het water); speler-fysica `wheelbase` in `TUNING` nog vast.
- [ ] Inritten: hellingen effen gekleurd (geen bestratingstextuur); korte trede aan uiteinden randhelling mogelijk; BGT-uitrit zonder OSM-weg alleen bij stoep-/flat-buur; `inrittenFor` (~75 ms) kan naar build-time.
- [ ] Boerderijen: maar ~3 erven herkenbaar (BAG-panden ontbreken in het buitengebied); loodsen rond (-2250,670) misschien bedrijfsunits; schuurdeuren, lichtstraat en rieten dak ontbreken.
- [ ] Haltepalen: sommige op GTFS-coördinaat buiten speelgebied of op een plein (UMCG Noord) — snappen naar stoeprand; bord zonder lijnnummers/haltenaam; 4,7 m eerder stoppen kan bij kruispunt de kruispuntrand raken; geen open deuren/in- en uitstappers.
- [ ] Volgers: niet in het spel bekeken; hond blaft niet (geen geluidshaak); gevelcheck alleen binnen 120 m van de speler.
- [ ] Straatmaterialen rest: A-Kerkhof nagaan (OSM paving_stones vs. foto); 90°-keperverband; OSM-banden zonder goot; contextring en zijkant brugdekken effen; Trompkade-overlap.
- [ ] Politie: 'zonder sirene' = 1 ster (`COP.urgentStars` = 2); via-weg-afslagverboden tellen niet; directe modus (rammen) stuurt nog vrij over trottoirs/fietspaden; niet in beeld gecontroleerd.
- [ ] Voetgangers: haar zit star aan het hoofd (geen nawaaien); rok niet per beenstand/LOD1 gecontroleerd; wielen alleen vooruit.
- [ ] Belijning: 'BUS'-tekst niet in close-up bekeken, fietssymbool op de strook ontbreekt; tanden op voorrangskruispunten kunnen in woonbuurten te veel zijn; uitritten zonder tanden; zebra's kunnen half getekend zijn waar OSM-breedte buiten de BGT valt.
- [ ] Gevelverlichting: kabels zonder doorhang; 61 wandlampen en 90 overspanningen zonder bruikbare gevel weggelaten; tunnel-/brugverlichting ontbreekt. Verkeerslichten nu 89 (gemeente + OSM): auto's stoppen op meer kruispunten — doorstroming nalopen.
- [ ] Busstrook Gedempte Zuiderdiep en buskeertijd niet visueel gecontroleerd.
- [ ] Bus: livery-zwaai loopt over de ruiten; wielen sturen niet mee; geen derde deur; ~3.300 driehoeken per bus (LOD); gelede bus (18 m) vraagt ander agent-formaat in `traffic.js`.
- [ ] Abri-borden: gemiddelde frequenties i.p.v. vertrektijden; rijrichting niet gebruikt (beide kanten van de weg kunnen dezelfde lijnenlijst tonen).
- [ ] Woonboten: ~155k driehoeken (~880/boot) en nooit geculd (één mesh per materiaal) — LOD of per-tegel; ark-daken ~1 m boven de kade; loopplank snijdt soms de kademuur.
- [ ] Rosse buurt: vitrines zonder botsing; raam kan een bestaande voordeur overlappen; portiekfiguren roken niet; Hoekstraat/Muurstraat (apart gebied, 400–600 m van de Nieuwstad) op lage dichtheid — nagaan of dat klopt met de werkelijkheid.
- [ ] Bekijkmodus: camera zonder botsingscheck in smalle straten; hoge torens tonen alleen de voet; UI-tekst niet via `strings.js`; geen gamepad/touch-knop; straatnaamborden, studentenbanners, gevelstenen en bushokjeskaart nog niet bekijkbaar (geen prop); abri- en Goudkantoor-spawns niet geverifieerd.
- [ ] Politieauto's: niet in het echte spel bekeken (alleen testpagina); 'POLITIE' op de flank klein; botsrechthoek 4,4 m ook voor de 5 m-bus; koplampen/achterlichten niet emissief; geen glow 's nachts.
- [ ] NDW-borden: nog niet getekend C17–C21, D2/D3, F3/F4, J-borden (behalve J24); B3/B4/B5 benaderd; stapels > 1,6 m afgekapt (zonepalen missen 1–2 platen); kijkrichting alleen op eenrichtingswegen geijkt; data ~2022, `npm run fetch:verkeersborden`.
- [ ] Besturing: beste scores verhuisd van H naar **B** (H = besturingsoverzicht) — controleren of dat overal klopt (missies-UI, teksten); overlay met URL-lijst wordt lang op lage schermen; 'E — bekijken' zonder toetscode in `controls.js` (aanvullen zodra bekijkmodus geland is).
- [ ] Meubilair: bank-oriëntatie bij water/gevel alleen unit-getest; moderne/highway-lantaarn en afvalbak niet in beeld gecontroleerd; gaatjes in de bank zijn vlakjes (eventueel goedkopere texture).
- [ ] Eenrichtingspijlen: brede eenrichtingswegen met 2 rijstroken krijgen maar één pijl (op de middenlijn); straten die OSM als asfalt heeft maar BGT als klinkers krijgen toch een pijl; minimap-pijltjes in controleshot niet gezien — nalopen.
- [ ] Parkeervakken: symbolen (rolstoel/bliksem) klein en simpel; laden/lossen zonder tekst; visgraathoek vaste schatting; haaks neus-in/-uit willekeurig; `parkeervakken.json` hangt af van `playArea` uit city.json.
- [ ] Wikidata: coördinaten soms 30–50 m naast het pand; labels botsen licht op de grote kaart (Noordelijk Scheepvaartmuseum ↔ Der Aa-kerk); Academiegebouw, Harmonie en Prinsenhof zonder bruikbaar item.
- [ ] Gemeentebomen: rijbaanfilter haalt 219 bomen weg (misschien te streng in smalle straten, `ROAD_EDGE_MARGIN`); boomspiegels zonder gemeenteboom binnen 3 m blijven leeg; maandelijks verversen met `npm run fetch:bomen`.
- [ ] Groninger Museum: botsingsvlak ontbreekt (OSM-binnenpaden door gang/entree → voetgangers door muren?); donkerbruine plint/kade onder het museum boven het water; Coop Himmelb(l)au met echte wiggen.
- [ ] Bolders/ringen/trappen kunnen bij overlappende waterpolygonen dubbel staan; kademuurtelling ook voor tegels w0–w4.
- [ ] Verkeer: slaapkeuze op afstand i.p.v. lijstvolgorde; spy-test in lifeDensity.test.js aantoonbaar het geblokkeerde pad laten raken.
- [ ] Screenshot-spot `kaart-hoogkerk` controleren.
- [ ] Meshes met per-vertex-offsets (zoals abri `posterQuads.start`) moeten `geometry.userData.lifted`/`noLift` zetten: nalopen bij nieuwe meshes.

## Middel
- [ ] Laadtijd verder (nu ~4,4 s tot Klaar op gedeelde machine): ~200 ms canvastexturen (graffiti, borden, Grote Markt, busdisplay 1024×7168) naar een worker; staart gevelattributen ~200 ms, randlijnen ~150 ms, `liftStatic` ~350 ms; `applyGroundProfiles`+`inrittenFor`+stoepranden (~0,3 s) naar build met versiecheck op `STREET_PROFILES`. `__loadTimes` in de console.
- [ ] Gevelstijl uit Mapillary maakt het centrum te grauw/donker: warmer/lichter kalibreren, foute kleuren filteren.
- [ ] Corridor Hoendiep: LOD-sprong op 450 m en tegelgrenzen; blokkige struikvlakken Hoogkerk; lichte erfvlekken.
- [ ] `WEBGL_multi_draw` ontbreekt in sommige browsers (bomen 1 draw call per boom): testen in Safari/Firefox.

## Zwaar
- [ ] **[G]** Weginrichting uit open data (samen met het eenrichtingspunt):
  - ~~verkeersborden~~ gedaan (NDW, 2026-10-11). (BGT-puntobjecten `bord`/`paal`/`straatmeubilair`/`vegetatieobject_punt` zijn in het centrum leeg — gemeente vult IMGeo-plus niet; getest 2026-10-10.)
  - bewegwijzering (ANWB-wegwijzers, fietsknooppunten): OSM `destination`/`guidepost`, knooppuntnetwerk; NDW-bron nagaan;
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
- Mapillary-licentie (CC BY-SA): mogen afgeleide gevelkleuren/foto's mee in de publieke versie?
- Publiceren op GitHub Pages: repo en toestemming om te pushen.
- Ondertitel "Stad in de steigers" op het titelscherm vervangen?
- Busbaanmarkering: rood asfalt / "BUS" op de weg?
- Pakhuizen (B04) en gasthuizen (B15) worden nu gegenereerd, tegen §5 van het geveldocument in: akkoord?
