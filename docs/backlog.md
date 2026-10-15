# Backlog GTA Grunn

Alles wat de gebruiker zegt komt hier eerst op (gemarkeerd met **[G]**), plus eigen ideeën en zorgpunten uit
agentrapporten. Oppakken van **licht naar zwaar**: eerst alles uit *Licht*, dan *Middel*, dan *Zwaar*; binnen een
groep gaan [G]-punten voor. Afgerond → weghalen (git bewaart de geschiedenis).

Zwaarte: **Licht** = één bestand / constante / kleine fix (Haiku/Sonnet, < ~15 min) · **Middel** = feature of fix
over een paar bestanden (Sonnet) · **Zwaar** = nieuw systeem, rendering-architectuur, hele stad (Opus).

## Lopend
- [ ] **[G]** Reclamesysteem Fase C rest: vlaggen `reclame-vlag`, winkelraamposter `reclame-raam`, bouwhek `reclame-bouwhek` (Sonnet, parallel).

## Licht
- [ ] Vlaggen (30 masten in 10 rijen, 15 gevelvlaggen; Hoofdstation `?x=-183&z=922&h=3.1&fresh=1&debug=1`, Forum `?x=215&z=52&h=2.5&fresh=1`): niet in beeld gezien (amplitude, hoogte, kleuren); wind vast uit het zuidwesten (weersysteem heeft geen wind); gevelstokken niet getoetst tegen winkelborden/luifels; normalen niet herberekend na wapperen; Firefox-terugval +1 draw call.
- [ ] Prikborden (11; Academiegebouw `?x=-255.6&z=-26&h=2.9&fresh=1`, Vismarkt `?x=-122&z=236&h=3.9&fresh=1&debug=1`): niet in beeld gezien (hoogte/richting aan gevel, voor deur of raam?); Vismarkt-bord (-124.5, 240.5) kan op een kraam staan; categorie `prikbord` uitgesloten op verkiezingsbord/lantaarn.
- [ ] Stoepborden (311, `?x=20&z=150&h=0&debug=1`, `&shophours=dicht|open`): maat/hoek/uiterlijk niet in beeld gezien; niet getoetst tegen bomen/fietsenrekken; Firefox zonder multi_draw: frame blijft staan bij dichte zaak; in de worktree had city.json nog geen `oh` (maar 11 borden met tijden) → in de hoofdtree nalopen of de meeste borden nu met openingstijden meegaan.
- [ ] Spandoeken (9 straat, 8 gevel; Zwanestraat `?x=-125&z=109&h=2.0&fresh=1&debug=1`, Stadsschouwburg `?x=396&z=-172&h=2.0&fresh=1`): niet in beeld gezien (kabelhoek, doekhoogte 4 m, lettertype); doek hangt zelf niet door (atlas alleen 0/1-UV per vlak); gevelspandoeken niet getoetst tegen winkelborden; Firefox-terugval +1 draw call.
- [ ] Reclame-atlas (`src/adAtlas.js`, `getAdAtlas()`, meshes `reclame-posters`/`reclame-billboards`/BatchedMesh `reclame-frames`, +4 draw calls): lantaarnpanelen en billboardmasten werpen nu schaduw; zonder WEBGL_multi_draw (Firefox) blijven frames los; nachtverlichting niet bekeken (`?x=52&z=64&h=3.1&time=night&fresh=1`); postermeshes niet per cel gecull'd (~4,4k vertices).
- [ ] Lantaarnpaalposters (~1 op 4 lantaarns binnen 1100 m, `?x=50&z=70&h=3.14&debug=1`, `__ads.near(50,70,40)`): paneelrichting bij klassieke masten (naar buurlantaarn) niet bekeken, kan dwars staan op kruispunten; 's nachts niet zelf verlicht (`lit:false`); geen hysterese op 70 m en geen cel-culling van de postermesh; bij omrijden verdwijnt de poster (valt niet mee om); palen op opritten/bruggen en `highway`-masten overgeslagen.
- [ ] Billboards op campagnesysteem (vrijstaand `?x=0&z=860&h=3.1&debug=1`, `?x=136&z=815&h=0`; gevel via `__ads.list().filter(s=>s.type==='billboard_wall')`): gevelbillboards nu 16:9 (5×2,8 m), groter dan eerst; gaatjes-/afbladdereffect vervallen; reclamevlakken doen niet mee met cel-culling (alleen masten/platen); geen botsing bij masten; plekken niet bekeken; Emmaviaduct geen vrije plek; eigen atlas.
- [ ] Verkiezingsborden (8 plekken, `?date=2027-03-01&x=79&z=69&h=1.7&debug=1`; zonder `?date=` geen bord): alleen Grote Markt bekeken; Westerhaven en Emmaplein geen pleinvlak in de data → ontbreken; geen botsing, niet verlicht; opschrift vast Nederlands (niet in `strings.js`/bekijkmodus); verkiezingsdata na 18-3-2026 zijn aannames (opmerking in `lib/verkiezingsbord.js`); eigen atlas (+2 draw calls).
- [ ] Reclamezuilen (11, `?x=50&z=70&h=3.14&time=night`, Vismarkt `?x=-60&z=225&h=3.14`): alleen getoetst op BGT-voetgangersgebied en 3 m vrij van pand/water — botsing met kramen/terrassen/lantaarns/bomen niet gecontroleerd; Oosterpoort ontbreekt; eigen atlas (+2 draw calls, later samenvoegen met abri-atlas); alleen PTT heeft een `poster_vertical`, rest placeholders.
- [ ] Reclamesysteem na Fase A: `public/abri/index.json` wordt niet meer gelezen (posters nu via `campaigns.json` met herkomst); abri geeft geen speldatum mee → geldigheidsperiode campagne werkt nog niet; bekijkmodus (E) toont campagnenaam nog niet; abri-atlasslot blijft 1024 px (2× §4) voor gelijk uiterlijk. Test: `?x=-670&z=172&h=0&debug=1`, console `__ads.near(-674,167,10)`.
- [ ] Treinen (`?trains=0`): rijden in echte tijd (planner kiest ~55 van 544 ritten/werkdag met vrije baan) — keuze laten bevestigen; zijperron spoor 1 ontbreekt; materieel aangenomen (Spurt verifiëren); spoor 4 op werkdagen niet in plan; vertrekbord en treingeluid ontbreken.
- [ ] Markt (`lib/marketSchedule.js`): kramen di/vr/za 6:00–18:30, niet op feestdagen; bron CVDR652586 (versie 2021, vervallen per 21-07-2026, geen opvolger gevonden); koopjesmarkten wo/do/zo niet gedaan; `setOpen` elke frame aangeroepen (goedkoop houden). Niet in beeld bekeken.
- [ ] RDW-autokleuren: landelijke verdeling (geen regio in RDW); wit bij bestelauto's/MPV's blijft aanname; niet in beeld bekeken (`?x=0&z=0`).
- [ ] Brugmodellen (`lib/bridgeModels.js`, 11 bruggen): Trompbrug valt terug (water 33 m loopt door voorbij brug, `bridgeSupports` vindt geen oever — vraagt dek/weg buiten OSM-stuk); scharnierkant en kleur per brug gekozen, niet echt; Herebrug-klapdeel kort (~10 m water in data); naden niet zichtbaar van bovenaf; verkeerslichten uit (`ROAD_LIGHTS_ON`).
- [ ] Bruggen (gemeente, 28/60 gekoppeld): niet in beeld bekeken (`?x=245.9&z=760.2` Herebrug, E); stukken onder Emmasingel/Eeldersingel heten 'Eelderbrug' (mogelijk foute match); geen brugnaambordje; bascule/draaibrug alleen machinekasten.
- [ ] Lantaarn-LOD (`?lampenlod=0`, 70/63 m hysterese): gloed verre lampen 's nachts niet apart gecontroleerd; verre lampen werpen geen schaduw meer.
- [ ] Na middernacht: busvloot houdt het aantal bussen van bij het laden (alleen frequentie/keertijd schuift mee via `setBusFrequencies`) — zondag→maandag geeft geen extra bussen. Volgers-op-dek-fix (`surfaceAlong` in crowd.js) alleen met mock getest. Herkomst/licentie abri-poster `ptt-tegenwind.webp` vastleggen (L7).
- [ ] Verkeerscull: marge nu klein (r + 0,5 m + 1%) — gecullde auto's net buiten beeld werpen ook geen schaduw meer in beeld (lage zon); nagaan of de schaduw van verkeer aan de schermrand wegvalt. LOD-wissel rijdende auto's op 75 m mogelijk zichtbaar bij lage camera.
- [ ] Geparkeerd-LOD (75/65 m, `?parkedlod=0`): verre vorm grof (niet onder 75 m zetten); CPU-render +0,3–0,5 ms door `updateLod` elke 4e frame — nagaan of het goedkoper kan.
- [ ] Dienstregeling: representatieve week (wk 1-12, za 5-12, zo 6-12-2026) — bij nieuwe feed `npm run fetch:gtfs`; feestdagen buiten die week; ritten na middernacht gebruiken dagtype van dezelfde dag; nachtritten 00–05 benaderd.
- [ ] Schaduw/seizoen: werpers >45 m (Martinitoren) of >600 m zonwaarts vallen bij heel lage zon buiten het frustum; 3–6° breder testen; lage-zon-lichtbijsturing (`LOW_SUN_SKY`/`LOW_SUN_SUN` in `dayclock.js`) is een smaakkeuze.
- [ ] Cel-culling: frametijd-winst nog rustig A/B meten (`?propcull=0`, `?cellen2=0`, `&perf=1`); instanced meshes tekenen ook alles in het schaduwfrustum mee; Firefox (geen multi_draw) geen winst voor BatchedMesh-cellen; `edgeLines` per tegel niet gecelld.
- [ ] Boomimpostors: atlas zonder normaal-/dieptekaart (verre boom in pandschaduw blijft licht); billboard alleen om verticale as (platter vanuit hoge camera); eerste ~2–3 s laden geen verre bomen. A/B: `__trees.impostor.uniforms.uImpFade.value.set(-2,-1)`.
- [ ] `surfaceY`-index: elk item moet hoogte ≤ zijn `y` hebben (vroeg stoppen); `createRoadIndex` geeft `ncells` naast `cells` — wie `cells` wijzigt moet `ncells` meenemen.
- [ ] Onderdoorgang: boom weg uit de sleuf en hek op hoge kademuren niet in beeld gecontroleerd (`?cam=-1610,742&from=sw&d=35&y=12&time=night&fresh=1`, `?cam=-1592,722&from=e&d=22&y=10&time=night&fresh=1`); `inSleuf`-grens 0,5 m kan een stuk talud bij het dek raken. Bus-binnenkant/deuren/reizigers/stuurrichting nog niet gezien.
- [ ] Firefox: terugval `InstancedBatch` tekent ~35% meer driehoeken (geen per-instance culling); fps-winst niet hard gemeten (machine belast); Firefox mist `EXT_clip_control` (geen reversed depth) — z-fighting niet gecontroleerd; Playwright verwacht firefox-1555/webkit-2370 (`npx playwright install`). Testen: `?multidraw=0`.
- [ ] Hoendiep-LOD: schaduwdither alleen statistisch gelijk aan de beelddither; BatchedMesh/ShaderMaterial in tegels niet gepatcht.
- [ ] Perf: `src/batchedCull.js` leunt op interne velden van three r186 (test bewaakt, terugval op three-culling) — bij three-upgrade nalopen; meten met `?perf=1` → `__perf.report()`, vergelijken met `?fpsopt=0`.
- [ ] Bushaltes: open deur toont alleen zwarte rubberlijst (geen lichte binnenkant); instappers verschijnen plots op 7 m; max 6 reizigers; deuren en reizigers niet in beeld gezien (`?x=6.9&z=527.9&h=3.2&time=12:00`); kruispuntvrij schuiven niet in beeld gecontroleerd.
- [ ] Z-fighting rest: daklijsten van `groteMarktExtras` niet gemeten; ~135 m² BGT-overlap blijft door zelfsnijdende ringen. Bewaker: `node scripts/coplanar-check.mjs`.
- [ ] Kades rest: credit-URL's waterschappen blijven homepages (alleen een niet-stabiele PDF van Noorderzijlvest gevonden); grens Eemsboezem/Electra zelf uit AHN afgeleid.
- [ ] Verkeer: wielen op stoep nu 0,037% (was 0,161%); rest vooral kant 2902 Hoogkerk waar eilandstrook de rijstrook bijna afsluit (`?x=-1519&z=656&h=1.0`); graafbouw 0,5→0,8 s; bochtpaden fietsers niet in beeld gecontroleerd (`?x=202&z=662&h=3.2`).
- [ ] Eilanden: geen harde bandbotsing (2D-fysica); doorsteek en 24 nieuwe vluchtheuvels niet in beeld gecontroleerd (x=-17.4, z=-361).
- [ ] Studenten: drinkhand en terrasbotsing niet in beeld gecontroleerd.
- [ ] NDW-drukte: alleen zondag ~12:00 gemeten (actuele minuutwaarde) — fetch herhalen op een werkdag in de spits (`npm run fetch:ndw-intensiteit -- --herhaal=N`); tijdvakken niet gekoppeld aan `dayclock`; Hoendiep '35% te rustig' niet bevestigd.
- [ ] Autohoogte: bus-wielbasis speler 6 m vs. mesh 6,7 m (vastgepind in `car.test`); politie zonder eigen speler-tuning. A-brug-spawn: `?fresh=1&x=-466&z=310.4&h=-1.47`.
- [ ] Inritten: aansluitende hellingen in een bocht kunnen een klein wiggat/overlap hebben; flanken alleen gemeten, niet in beeld (`?fresh=1&cam=-185.4,125.3&from=s&d=4&y=1.8&time=12:00&clock=0`); `inrittenFor` (~75 ms) blijft runtime (`STREET_PROFILES` live).
- [ ] Boerderijen: deur vaak in de lange zijgevel (BAG knipt kopgevels); uilenbord ontbreekt; riet alleen kleur; kop-hals-romp als één pand zonder deur; lichtstraat +1 draw call per tegel (≤5); rolpoort loods en lichtstraat niet in beeld (`?x=-3447&z=437&h=1.57&fresh=1`).
- [ ] Volgers: hondenblaf (`audio.bark`) niet beluisterd; niet in het spel bekeken (`?crowddemo=x,z`).
- [ ] Straatmaterialen rest: Trompkade-fix (straatnaam-buur, `lifted` 0,03) niet in beeld bevestigd (`?x=655&z=520&h=3.14`); `rijklinker90`/`keperGeel90` bestaan maar geen straat ingesteld (bron nodig); natuursteen rond Der Aa-kerk; goot/contextring/brugzijkant niet in beeld gecontroleerd.
- [ ] Politie: terugsnappen naar de weg bij rammen (>15 m, `COP.offRoadFree`) niet in beeld gecontroleerd (`?wanted=3`).
- [ ] Voetgangers: haarzwaai hangt aan looptempo-fase i.p.v. werkelijke snelheid; rok LOD1 snijdt 3,4 cm (pas vanaf 60 m); niet in beeld bekeken (`?lineup=x,z`).
- [ ] Belijning: 'BUS'-tekst en fietssymbolen (om de 32 m) niet in beeld bekeken (`?x=-688&z=98` Westersingel); eenrichtingspijl per strook alleen bij `lanes`-tag; minimap-pijltjes niet gezien.
- [ ] Gevelverlichting: Delfiaweg- en Laan 1940-1945-tunnelverlichting niet in beeld (`?x=-1640&z=722&h=1.1&time=night&fresh=1`); 23 wandlampen + 20 overspanningen zonder gevel. Verkeer: doorstroming laag door drukte (46–58% stil), niet door groentijd (9–12 s gemeten).
- [ ] Busstrook Gedempte Zuiderdiep en buskeertijd niet visueel gecontroleerd.
- [ ] Bus: stuurrichting (teken) en binnenkant open deur niet in beeld gecontroleerd (`?x=6.9&z=527.9&h=3.2&time=12:00`, ook 23:00); geen derde deur; geen LOD (InstancedMesh, ~2450 driehoeken/bus, verwaarloosbaar); gelede bus (18 m) vraagt ander agent-formaat in `traffic.js`.
- [ ] Woonboten: donker (onverlicht) glas nog ruwheid 0,7 (alleen `glow`=1 glanst); LOD wisselt op celmidden (320 m-cellen); daken bij lage kade (<2,2 m) steken nog uit.
- [ ] Rosse buurt: rook/sigaretten +2 draw calls (nu 6); dichtheid Hoekstraat/Muurstraat 0,1 — feiten niet geverifieerd; botsing niet in beeld gecontroleerd (spawn `?x=-140.5&z=507.4`).
- [ ] Bekijkmodus: torenframing (Martinitoren/Der Aa) en camerainkorting niet in beeld bekeken; camera tot 0,6 m van de gevel in steegjes; gevelstenen bestaan nog niet als data; geen gamepad-knop.
- [ ] Politieauto's: geen halo (geen bloom-pass); afslagverbod-check alleen op het beste pad, startkant zonder voorganger. (Beeld 's nachts OK.)
- [ ] NDW-borden: J-codes volgen en.wikipedia-lijst, pictogrammen vereenvoudigd (D03, J15 schetsmatig); onbekende D02 → RO; F03-tijdonderborden soms dubbel; 10 palen > 4 m — nakijken; data ~2022, `npm run fetch:verkeersborden`. Spots: J13 `?x=-4191&z=834`, C19 `?x=-3547&z=478`, D02 `?x=-1108&z=496`.
- [ ] Meubilair: bank-oriëntatie bij water/gevel alleen unit-getest; moderne/highway-lantaarn en afvalbak niet in beeld gecontroleerd; gaatjes in de bank zijn vlakjes (eventueel goedkopere texture).
- [ ] Parkeervakken: symbolen en LADEN/LOSSEN niet in beeld bekeken; visgraathoek vaste schatting; haaks neus-in/-uit willekeurig; `parkeervakken.json` hangt af van `playArea`.
- [ ] Gemeentebomen: 16 bomen nog weggefilterd (diep in rijbaan, `GEM_ROAD_EDGE_MARGIN` 2,5 m); 90 lege boomspiegels bewust leeg (gekapt/herplant); maandelijks verversen met `npm run fetch:bomen`.
- [ ] Groninger Museum: egaal gekleurd zonder glasreflectie; trommel-kade alleen gemeten (`?x=-6.6&z=800&h=0`). Overzicht: `?cam=museum&from=e&d=110&y=22`.
- [ ] Meshes met per-vertex-offsets (zoals abri `posterQuads.start`) moeten `geometry.userData.lifted`/`noLift` zetten: nalopen bij nieuwe meshes.

## Middel
- [ ] **[G]** Campagne-inhoud: het ontwerpdoc geeft alleen contextregels (§8) en de PTT-testcase (§11), geen campagne-ideeën; de 36 campagnes in `campaigns.json` zijn door agents verzonnen placeholders (tekst op kleurvlak, alleen PTT heeft een echt ontwerp). Te doen: ontwerpen per campagne en formaat, gemeentelijke campagnelijn (§8), PTT-varianten uit §11 ('STEM PTT', 'TEGENWIND IS EEN KEUZE', 'SAMEN NAAR WIND MEE'), anti-herhalingsregel (§8: niet 5× dezelfde poster op rij), licenties per asset.
- [ ] Spoorviaducten: Emmaviaduct (x −363, z 980), Herebrug/Hereweg (x 318, z 955) en Paterswoldseweg (x −658, z 994) liggen in het spel vlak — trein rijdt over het wegdek; spoor als viaduct/brug optillen of weg eronder verlagen.
- [ ] Gemeentelijke monumenten in het spel: lijst klaar (`public/gemeentelijke-monumenten.json`, 739 panden, `lib/gemeentelijkeMonumenten.js`, CC BY 4.0) — koppelen in build-city/monumentlogica (`b.monument ??= {gemeentelijk:true}`) zodra de WIP van de andere sessie in `monumenten.js`/`photofacades.js` geland is; dan credits + README. Polygonen soms blokbreed (te ruime koppeling).
- [ ] Bruggen open laten gaan (eigen schema, NDW heeft geen binnenstadsdata — `spikes/ndw-brugopeningen/`): basculebruggen klappen open, slagbomen dicht, rode lichten, wachtend verkeer; deterministisch schema overdag buiten de spits, 4–6 min per opening. Animatieontwerp in `fix-brugopen-report.md`.
- [ ] Bronnen-ideeën (nog niet gespiked, beschikbaarheid/licentie eerst checken): AHN-puntenwolk voor boomhoogte/kroonbreedte per gemeenteboom; CBS wijk-/buurtcijfers voor drukte per buurt; NDW/gemeente parkeergarage-bezetting; Panoramax (open straatbeelden, alternatief voor Mapillary); KNMI-weer (historisch per speldatum).
- [ ] Kunstwerken: Het Denkstertje buiten `playArea` (x≈-590, z≈1309); Aletta Jacobs, Meeuw, Veulen, Wuivend Riet en wandpanelen niet in beeld bekeken; Peerd-hals stijf; botsvlakken Rabenhaupt/Riet grof; Sint-Joris en de draak nog generiek.
- [ ] Openingstijden (`?shophours=open|dicht`, `OPEN_GLOW` 1,5 / `CLOSED_GLOW` 0,04): eindhelderheid niet in beeld bekeken; 1356 panden met tijden, meeste zijn standaardtijden per soort (gok); woonramen boven gesloten winkels volgen nog de raamklok; terrassen leeg buiten openingstijd en drukte bij open horeca niet gedaan. `city.json` 3,87 MB van 4 MB.
- [ ] Belijning ligt rond (-3590, 480) tot 16 cm naast de rijbaan (lange markeringsdriehoek over een hoogteknik; `?x=-3590&z=485`). Raster-knippen: wegen/belijning/water bewust op vierdelen gelaten (raster maakt ze groter of onnauwkeuriger). Nog naamloos: 15-instance meshes in `traffic.js`, kinderen `building-details`, verkeerslichtlampen `furniture.js`.
- [ ] Weginrichting rest: wegwijzerbestemmingen, -wegnummers en pijlrichtingen zijn geschat (`MANUAL_CAR`; OSM-`destination` alleen buiten speelgebied); fietsarm-afstanden geschat; Emmaviaduct-pijlen en knooppuntpaal (`?x=-51&z=762&h=0`) niet bekeken.
- [ ] Laadtijd: Klaar nu ~4,9 s (load ~5); rest `signs` ~110 ms is plaatsing/dedupe/tekstmeten; gevelatlassen in worker teruggedraaid (randpixels); worker-raster niet gegarandeerd bit-deterministisch op andere GPU's; webfonts in `brandStyles` zouden in de worker ontbreken; `STREET_PROFILES` blijft live. `__loadTimes`, `__bordAtlas` in de console.
- [ ] Gevelstijl uit Mapillary maakt het centrum te grauw/donker: warmer/lichter kalibreren, foute kleuren filteren.

## Zwaar
- [ ] **[G]** Reclame- en uitingensysteem (`docs/gta-grunn-reclame-en-uitingen-systeem.md`): Fase A en B geland (2026-10-13). Rest: Fase C (stoepbord, spandoek, prikbord, vlaggen, winkelraamposter, bouwhek), Fase D (verdeling per buurt, seed, afstand/overlap, cel-culling), Fase E optioneel.
- [ ] Fase B-voorbereiding rest (`fix-loadcache-report.md`): verkeersgraaf in `traffic.js` moet bij nieuwe wegen herbouwd; `city.quayDrop` niet per tegel en waterpeil vastgehouden in `surface.js`/`world.js`/`canals.js`/`context.js`; `createSiteIndex`/`createFootprintIndex` in main.js vastgehouden — afnemers moeten via `addTile`-callbacks verversen. Caches zelf: `cityEpoch()`/`invalidateCityCaches()` (`lib/cityVersion.js`).
- [ ] Echt streamen van tegels (fase B): ontwerp in `fix-streamen-report.md` — `buildings-<tegel>.bin`, randtegels in idle/bij `createTileCuller`, `world.addTile`; Hoogkerk-tegels maar ~9% van de bytes, echte winst vraagt de kern op te knippen. buildings.bin is nu v6 (3,2 MB); decoderen ~10 ms extra op de hoofdthread (kan naar een worker).

## Vragen aan de gebruiker
- Treinen in echte tijd (aanrijden ~1 min, ≥25 s stilstand, ~55 van 544 ritten/werkdag, ~6 tegelijk): akkoord?
- Bruggen: echte kleuren en scharnierkant per brug (nu zelf gekozen)?
- Warenmarkt: staan er sinds 2022 nog kramen op de Grote Markt, of alleen Vismarkt/A-Kerkhof?
- Meer fps overdag kan alleen met zichtbaar verschil: zachtere/goedkopere schaduw (VSM 3,4 ms), pixelratio 2→1,5 (3,5 ms) of MSAA uit. Welke mag?
- Mapillary-licentie (CC BY-SA): mogen afgeleide gevelkleuren/foto's mee in de publieke versie?
- Publiceren op GitHub Pages: repo en toestemming om te pushen.
- Ondertitel "Stad in de steigers" op het titelscherm vervangen?
- Busbaanmarkering: rood asfalt / "BUS" op de weg?
- Pakhuizen (B04) en gasthuizen (B15) worden nu gegenereerd, tegen §5 van het geveldocument in: akkoord?
