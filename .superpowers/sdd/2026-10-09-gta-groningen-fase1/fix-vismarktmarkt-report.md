# fix-vismarktmarkt — warenmarkt op de Vismarkt

Melding gebruiker: "de vismarkt heeft geen markt meer? Plaats de typische vismarkt markt daar."

## 1. Waarom zag de gebruiker geen markt?

Niet kapot in de code of de data:
- Op de echte stadsdata passen er 136 kramen op de Vismarkt (oude indeling); in de browser stonden ze er op `?date=2026-12-19&time=11` (166 kramen in totaal, zichtbaar).
- De kerstmarktzone (`kerstmarkt.zone`) ligt alleen op de Grote Markt (x ≈ 50-110), ver van de Vismarkt (x -180..-22). Gebakken panden en wegen raken de kramen niet.
- **Oorzaak = het rooster**: kramen staan alleen di/vr/za van 6:00 tot 18:30 (`lib/marketSchedule.js`). Een speldag duurt 24 echte minuten en begint om 14:00, dus op een marktdag zie je de markt maar ~4,5 minuut en daarna pas weer 's ochtends. Op de andere dagen was het plein helemaal leeg, wat leek op "geen markt meer".
- Wat er nu anders is: buiten marktijd liggen er **stapels kraamframes** (je ziet dat er een markt hoort), en in Verken (V) staat een item met een spawn op de markt. Het rooster blijft natuurgetrouw.

## 2. De nieuwe warenmarkt

- **Indeling** (`src/lib/marketLayout.js` `rowMarket`, puur): lange rijen kramen met de ruggen naar elkaar toe. Tussen de ruggen loopt een strook van 2,6 m waar **busjes en aanhangers** staan (alleen naast kramen die er staan). Looppaden van 4 m lopen door het midden en langs de gevels/rijbanen, met dwarspaden om de 6 kramen. Waar het plein breed is (westkant, bij de A-kerk) staan twee dubbele rijen, aan de smalle oostkant één. Het hart van de markt wordt gezocht op de lijn waar de meeste kramen passen. De kramen staan bijna tegen elkaar (0,3 m tussenruimte).
- **Aanbod**: groente en fruit 21 %, textiel en stoffen 17 %, vis 12 %, bloemen en planten 12 %, kaas 10 %, noten en snoep 10 %, huishoudwaren 10 %, brood en koek 8 %. Ongeveer de helft van de vishandel en een kwart van de kaashandel staat er met een **verkoopwagen** (holle laadbak, opgeklapte luifel, toonbank met vitrine, cabine). Vismarkt: 105 kramen en wagens + 20 busjes/aanhangers. Grote Markt: dezelfde kraamstijl met soorten, zonder wagens.
- **Kramen** (`src/marketStalls.js`): verzinkt ijzeren frame (staanders, liggers, dakspanten, voetplaten), schragentafel met planken, dekzeilen (dak, wapperende voorzoom, achterzeil, half zijzeil, tafelkleed) in effen wit (40 %) of rood-, groen- of blauw-wit gestreept. Elke soort heeft eigen waren: kistjes op een trapje, ijsbed met vis en citroentjes, kaaswielen met aangesneden stukken en een proefplankje, emmers bloemen op een trap en op de grond met kerststerren, manden brood met koek en stroopwafels, schuine bakken noten en snoep met zakjes, een kledingrek met stofrollen en stapels, en plastic waren met bezems. Elke kraam heeft een kraambord ("VERSE VIS", "GROENTE & FRUIT", "BOERENKAAS", "GRONINGER KOEK", …) en twee prijsbordjes ("KIBBELING 6,50", "1 KILO 1,99", …).
- **Echte namen**: van de Groninger marktkooplui ken ik geen betrouwbare handelsnamen. Daarom staan er soortnamen en prijzen op de borden, geen verzonnen bedrijfsnamen. Echte namen kunnen in `BANNERS` (marketStalls.js) worden gezet.
- **Fases** (`marketPhase`): opbouw 6:00–7:30 alleen frames en koopman; waren liggen uit van 7:30 tot 17:45; bezoekers zijn er van 8:45 tot 17:15; daarna volgt de afbouw. Buiten de marktdagen/-tijd staan er 5 stapels kraamframes (kar met buizen, planken en opgerolde zeilen) op de Vismarkt en 1 op de Grote Markt.
- **Leven** (`src/marketLife.js`): een koopman achter elke kraam en in elke verkoopwagen (op de wagenvloer, `gy`), klanten voor ~40 % van de kramen (soms met z'n tweeën) en wandelaars heen en weer over de looppaden (135 + 88 + 24 figuren). Ze zijn een bron in `getPeople()` (idBase 460000) en dus geen extra draw calls. Ze verschijnen alleen binnen 170 m van de speler. Kramen die de kerstmarkt weghaalt, verliezen ook hun koopman.
- **Botsing**: kramen zijn zacht en vallen scheef om (`MASS.kraam`, het hele pakket frame/zeil/waren/borden kantelt mee). Verkoopwagens, busjes en aanhangers blokkeren als auto's; buiten marktijd is hun botsing uit.
- **Hoogte**: alles via `surfaceY`.

## Draw calls

Was 3 (`markt-kramen`, `markt-kappen`, `markt-waren`), nu 4: `markt-kramen`, `markt-kappen` (InstancedMesh), `markt-batch` (één BatchedMesh voor alle waren, wagens, busjes en stapels; zichtbaarheid per instance) en `markt-opschrift` (atlas, InstancedMesh met `aCell`). Dat is **+1**. Buiten marktijd blijft alleen `markt-batch` over (stapels). Gemeten met `?stats=1` op de markt: ~157–160 calls in totaal, 60 fps.

## Wijzigingen

- nieuw: `src/lib/marketLayout.js`, `src/marketStalls.js`, `src/marketLife.js`, `tests/marketLayout.test.js`
- `src/market.js`: `marketLayout(city)`, `buildStallMeshes`, nieuwe `buildMarket` (zelfde API plus `update`, `layout`, `life`); `stalls` bevat nu alleen de kramen (regendaken in rainExtras). De oude kraamgeometrie is weg. `stallStyle` geeft vaker effen wit.
- `src/main.js`: één regel in de framelus: `safe('markt', () => market.update({ hours, player, dt, paused }))`
- `src/lib/verbeteringen.js`: item `vismarktmarkt`
- `docs/map.md`: rij "Warenmarkt Vismarkt/Grote Markt"

## Tests

`tests/marketLayout.test.js` (10): de markt staat op de echte kaart (≥ 80 kramen, elke soort, wagens, busjes, stapels); alles ligt binnen het plein en ruim van rijbanen en gevels; er is geen overlap; een strook van 2 m langs elk looppad is vrij; ruggen tegen elkaar; Grote Markt-stijl; soortgewichten; fases en rooster (za 19-12 wel, zo 20-12 niet); de koopman staat in de kraam en de klant ervoor en kijkt ernaar; leeg plein → twee dubbele rijen, deterministisch. Daarnaast `tests/market*`, `festival*`, `verken*`, `kerstmarkt*` en `rainExtras*` groen (99 + 10).

## Te testen (http://localhost:5173)

- Markt (zaterdag 11:00), te voet in het middenpad richting A-kerk: `?x=-88&z=232.5&h=-2.1&date=2026-12-19&time=11`
- Viswagen van dichtbij: `?date=2026-12-19&time=11&campos=-106.9,1.7,243.05&look=-109,1.8,248.3`
- Overzicht van bovenaf: `?date=2026-12-19&time=11&campos=-75,9,225&look=-120,0,252`
- Opbouw (nog geen waren): `?x=-88&z=232.5&h=-2.1&date=2026-12-19&time=07`
- Avond (alleen stapels kraamframes): `?x=-150&z=262&h=-2.1&date=2026-12-19&time=20`
- Grote Markt buiten het kerstseizoen: `?x=70&z=60&h=0&date=2027-01-15&time=11` (vrijdag)

## Open punten / zorgen

- Marktgeroep (geluid) is niet gedaan: daaraan werkt parallel `geluid2` in de audio-chain. Een zachte bron kan later bij `market.layout.centre` komen.
- "Ga erheen" in Verken springt niet naar een marktdag; de tekst noemt de dagen. Een `when: {date, time}` in de teleport kan later (main.js/daycycle heeft geen datumsetter).
- Gewone voetgangers (pedestrians-sim) lopen niet om de kramen heen; dat was al zo (`peds.setBlockers` kent alleen terrassen).
- Reclamezuil (-60, 225) en de prikborden op de Vismarkt staan niet in de obstakellijst van de markt. Op de kaart vallen ze buiten de kramen (rijbaanmarge), maar dat is niet getoetst.
- Echte namen van de marktkooplui (zie hierboven).
- Personenbudget: 247 marktfiguren delen de LOD-budgetten van people.js (400/480). Op de markt zelf komt de gewone drukte daardoor eerder aan het plafond.
