# Backlog GTA Grunn

Alles wat de gebruiker zegt komt hier eerst op (gemarkeerd met **[G]**), plus eigen ideeën en zorgpunten uit
agentrapporten. Oppakken van **licht naar zwaar**: eerst alles uit *Licht*, dan *Middel*, dan *Zwaar*; binnen een
groep gaan [G]-punten voor. Afgerond → weghalen (git bewaart de geschiedenis).

Zwaarte: **Licht** = één bestand / constante / kleine fix (Haiku/Sonnet, < ~15 min) · **Middel** = feature of fix
over een paar bestanden (Sonnet) · **Zwaar** = nieuw systeem, rendering-architectuur, hele stad (Opus).

## Lopend
- [ ] **[G]** Woonboten verbeteren: meer detail (ramen, deuren, dakranden, reling, plantenbakken, fietsen, loopplank, schoorsteen/kachelpijp) en meer variatie (vorm: ark/omgebouwd vrachtschip/tjalk, kleuren, hoogte, dakvorm); 's nachts verlichte ramen. (agent `woonboten`, Sonnet)
- [ ] **[G]** Politieauto's naar Nederlandse modellen: herkenbare carrosserieën (bv. VW Touran/Passat Variant/Golf Variant, BMW 3-serie Touring, Ford Focus Wagon, VW Transporter/Mercedes Vito-bus); Nederlandse striping (blauw/geel retroreflecterend 'Battenburg'-blokpatroon op wit, 'POLITIE' op motorkap/flanken, politielogo), blauwe lichtbalk + koplampflitsers, 's nachts reflectie; variatie per eenheid; generiek, geen merklogo's. (agent `politie`, Sonnet)
- [ ] **[G]** Bekijkmodus + interactie-UI met infokaartjes uit `landmarkInfo.js` (Wikidata/RCE) (agent `bekijken`, Sonnet; zie Middel voor de volledige omschrijving).
- [ ] **[G]** Nieuwstad als rosse buurt (Nieuwstad/Hoekstraat/Muurstraat, echte raamprostitutie in Groningen): rood verlichte ramen met vrouwen achter het raam (gekleed in lingerie/bodywear, niet expliciet, alleen 's avonds/nacht druk), rode neon/tl, enkele generieke seksshop/peepshow-gevels zonder echte namen, slenterende mannen/kijkers, af en toe een verdacht type in een portiek; geen naakt of seksuele handelingen in beeld. (agent `nieuwstad`, Sonnet)

## Licht
- [ ] NDW-borden: nog niet getekend C17–C21, D2/D3, F3/F4, J-borden (behalve J24); B3/B4/B5 benaderd; stapels > 1,6 m afgekapt (zonepalen missen 1–2 platen); kijkrichting alleen op eenrichtingswegen geijkt; data ~2022, `npm run fetch:verkeersborden`.
- [ ] Besturing: beste scores verhuisd van H naar **B** (H = besturingsoverzicht) — controleren of dat overal klopt (missies-UI, teksten); overlay met URL-lijst wordt lang op lage schermen; 'E — bekijken' zonder toetscode in `controls.js` (aanvullen zodra bekijkmodus geland is).
- [ ] Meubilair: bank-oriëntatie bij water/gevel alleen unit-getest; moderne/highway-lantaarn en afvalbak niet in beeld gecontroleerd; gaatjes in de bank zijn vlakjes (eventueel goedkopere texture).
- [ ] Eenrichtingspijlen: brede eenrichtingswegen met 2 rijstroken krijgen maar één pijl (op de middenlijn); straten die OSM als asfalt heeft maar BGT als klinkers krijgen toch een pijl; minimap-pijltjes in controleshot niet gezien — nalopen.
- [ ] Parkeervakken: symbolen (rolstoel/bliksem) klein en simpel; laden/lossen zonder tekst; visgraathoek vaste schatting; haaks neus-in/-uit willekeurig; `parkeervakken.json` hangt af van `playArea` uit city.json.
- [ ] Gemeente-WFS: wandverlichting (364) en overspanningsverlichting (424) ontbreken nog; lantaarnstijl (klassiek/modern/highway) is afgeleid van de plek, niet uit data; `npm run fetch:gemeente-objecten` maandelijks.
- [ ] Verkeerslichten uit de gemeente-WFS (83 in het centrum) vergelijken met `trafficSignals.js` en ontbrekende toevoegen.
- [ ] Buslijnen: lijn 8 terugrichting heet "Hoogkerk dorp" (0 ritten/u); lijnen 1/3/4/10 delen dezelfde as door de binnenstad (veel bussen op één straat?); display-atlas 28 tegels (~30 MB GPU) verkleinen.
- [ ] Wikidata: coördinaten soms 30–50 m naast het pand; labels botsen licht op de grote kaart (Noordelijk Scheepvaartmuseum ↔ Der Aa-kerk); Academiegebouw, Harmonie en Prinsenhof zonder bruikbaar item.
- [ ] Volle suite onder zware belasting: market, traffic, treeKeepouts, vehicleSwap, brandStyles, ramps, taxi, terrain falen soms (los groen) — time-outs/volgorde nagaan; smoke-test 30 s laadgrens te krap bij belasting.
- [ ] Gemeentebomen: rijbaanfilter haalt 219 bomen weg (misschien te streng in smalle straten, `ROAD_EDGE_MARGIN`); boomspiegels zonder gemeenteboom binnen 3 m blijven leeg; maandelijks verversen met `npm run fetch:bomen`.
- [ ] Verkeer (VCP): 3 OSM-afslagverboden komen niet op de graaf (Vismarkt, Paterswoldseweg/Eeldersingel, Hereweg-zuid) + 2 overgeslagen (richting onduidelijk): nalopen. Laadtijd na VCP opnieuw meten op rustige machine.
- [ ] Busrijstrook Gedempte Zuiderdiep na `oneway:psv=no` controleren (bussen mogelijk verschoven).
- [ ] `tests/market.test.js` (kramen ≥ 6 m van gevels) faalt soms in de volle suite met `--maxWorkers=6` (los groen): time-out of volgorde nagaan.
- [ ] Groninger Museum: botsingsvlak ontbreekt (OSM-binnenpaden door gang/entree → voetgangers door muren?); donkerbruine plint/kade onder het museum boven het water; Coop Himmelb(l)au met echte wiggen.
- [ ] Bolders/ringen/trappen kunnen bij overlappende waterpolygonen dubbel staan; kademuurtelling ook voor tegels w0–w4.
- [ ] Marktkramen houden geen rekening met bomen (regio mijdt alleen het boomeiland); `terraceDecorGeometry` default yAt=0 verwijderen (valkuil).
- [ ] Verkeer: slaapkeuze op afstand i.p.v. lijstvolgorde; spy-test in lifeDensity.test.js aantoonbaar het geblokkeerde pad laten raken.
- [ ] Screenshot-spot `kaart-hoogkerk` controleren.
- [ ] Meshes met per-vertex-offsets (zoals abri `posterQuads.start`) moeten `geometry.userData.lifted`/`noLift` zetten: nalopen bij nieuwe meshes.

## Middel
- [ ] Abri's: lijnenlijst (lijnnummers + bestemming) uit `public/gtfs.json` op het bord/de haltepaal; 16 van de 34 abri's hebben nog geen GTFS-haltenaam. GTFS-feed loopt tot 2026-12-12 (`npm run fetch:gtfs -- --refresh`).
- [ ] Straatmaterialen: echte keienstraten binnen de diepenring (Martinikerkhof, Hoge der A, Turftorenstraat, Broerstraat, A-Kerkhof?) in `streetProfiles.js`; erf binnen de diepenring is overal baksteen (ook tuinen); straten op de diepenringrand houden tegels; contextring en zijkant brugdekken nog effen; rijsporen kloppen niet op eenrichting/brede wegen; baksteen leest egaal op >30 m; Trompkade-overlap.
- [ ] **[G]** Bekijkmodus + interactie-UI:
  - te voet bij iets bekijkbaars (abri-poster, monumentbordje, straatnaambord, studentenbanner, gevelsteen, kaart in bushokje) verschijnt onderin een contextprompt in GTA-stijl: toetsicoon + werkwoord + naam, bv. "[E] Bekijk poster — Abri Zuiderdiep";
  - E is contextueel: dichtbij een auto = instappen, dichtbij een bekijkbaar object (en geen auto binnen bereik) = bekijken; bij beide de dichtstbijzijnde/in kijkrichting, prompt toont welke;
  - bekijken = camera vloeit naar 1e persoon recht voor het object (framing op de poster), lichte vignet, HUD verbergt, muis/scroll zoomt, info-kaartje met titel/bron/licentie (bv. RCE-monumenttekst), E/Esc terug;
  - gedeelde `interactables`-registry (positie, normaal, framing, label, actie) zodat props/landmarks zich zelf aanmelden; één zoekgrid, max 1 prompt tegelijk;
  - consistent met het besturingsoverzicht (toets H/?).
- [ ] Smalle middenbermen/verkeerseilanden (< 3 m tussen twee rijbanen) blijven nu laag; echte eilanden eventueel weer verhogen.
- [ ] Politie volgt de VCP-regels niet (rijdt overal); politie alerter op voetgangersstraten. Eigen afslagverbod Prinsenstraat→Raamstraat (`VCP_TURN_OVERRIDES`) eventueel in OSM zelf melden. Sectorgrenzen zijn een benadering.
- [ ] Verkeer: 0,28 % wielen nog op de stoep (kruispunten/wegeinden, geen apart bochtpad); bussen (2,55 m) volgen de auto-ligging; BGT-parkeervakken nog niet gebruikt; service/access=none op standaardligging.
- [ ] Afgeschuinde inritten/hellingbanen bij oversteekplaatsen en overgangen stoep ↔ vlak plein/winkelstraat (nu trede 11–13 cm).
- [ ] Laadtijd verder (nu ~4,0 s): eerste frame na Klaar 370–430 ms + 133 ms (vermoedelijk shadercompile/texture-upload, uitzoeken); zoolprofiel andere clips kan ~45 ms kosten als je <1 s na laden loopt; staart van 100–400 ms-onderdelen (addFacadeAttributes, canals, liftStatic, roadDetails, facadeDetails); `applyGroundProfiles` + BGT-stoepranden naar build-time (~0,2 s).
- [ ] Bussen: geen deur-offset per busmodel (midden van de bus bij het hokje); rijrichtingen zonder eigen hokje stoppen niet.
- [ ] Straatprofiel: klinkerrijbaan in echt keperverband i.p.v. dwars gelegde baksteen; goot effen.
- [ ] Mogelijke z-fighting tussen gevels `gevels-S07` en `grotemarkt-gevels` (x −10, z −40) en tussen dakvlakken (probe zf2; in de render niet gezien).
- [ ] Coplanaire overlap binnen één BGT-mesh (heesters/plantsoen) bij de build clippen als het zichtbaar wordt.
- [ ] Verkeer: `agents.some()` (10 m-check) in `relocate` is O(n) per poging; auto's klonteren op korte tertiary-kanten; Hoendiep ~35% rustiger (`CAR_SPACING`/`CAP_FILL`).
- [ ] Lichtvlek koplampen zweeft/snijdt op hellingen (plat vlak op 4 cm).
- [ ] Hoogte verkeersauto's per carrosserie (nu één wielmaat).
- [ ] NDW (spike: alleen kalibratie): verkeersintensiteit per meetpunt gebruiken om de autodrukte per hoofdweg (Hoendiep, Diepenring, Emmasingel) te ijken.
- [ ] Voetgangers: hoekig lang haar, benen door de rok, wielen kinderwagen/rollator draaien niet.
- [ ] Groepjes voetgangers: volgers (kind, partner, hond) aanrijdbaar en niet in gevels.
- [ ] Studentenverenigingen: drink-animatie, dubbele deur Dizkartes, bierfiets met botsing.
- [ ] Verkeer en voetgangers reageren op paard, terrassen en bierfiets.
- [ ] Gevelstijl uit Mapillary maakt het centrum te grauw/donker: warmer/lichter kalibreren, foute kleuren filteren.
- [ ] Corridor Hoendiep: LOD-sprong op 450 m en tegelgrenzen; blokkige struikvlakken Hoogkerk; lichte erfvlekken.
- [ ] Boerderijen en schuren in de corridor een eigen uiterlijk.
- [ ] Kades: beweegbare bruggen begrensd op 1,5 m (AHN 2,2–2,5 m), Laan 1940-1945 op 4 m; panden aan bruggenhoofden ~1 m in de oprit; landhoofden Herebrug; contextring-water op oud peil; boezempeil NAP −0,93 m is een aanname.
- [ ] Herestraat 50–58 fps overdag: meten en zo nodig optimaliseren.
- [ ] `WEBGL_multi_draw` ontbreekt in sommige browsers (bomen 1 draw call per boom): testen in Safari/Firefox.

## Zwaar
- [ ] **[G]** Weginrichting uit open data (samen met het eenrichtingspunt):
  - verkeersborden op echte plek, met RVV-code en kijkrichting: NDW-verkeersbordendatabase (licentie/API controleren); OSM `traffic_sign` als aanvulling. (BGT-puntobjecten `bord`/`paal`/`straatmeubilair`/`vegetatieobject_punt` zijn in het centrum leeg — gemeente vult IMGeo-plus niet; getest 2026-10-10.)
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
