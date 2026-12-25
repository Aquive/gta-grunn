# Straatdek per straat (materiaal, kleur, verband)

Vastgelegd per straat of plein wat het straatdek is: **gezien** (foto, datum) of **geschat**. Alleen afgeleide feiten;
beelden staan niet in de repo. Bronnen: Mapillary (CC BY-SA 4.0, geen Street View), BGT/OSM. Code: override per straat in
`src/lib/streetProfiles.js` (`STREET_PROFILES`), materialen in `src/lib/groundSurface.js` (`SURFACE_MATERIALS`),
texturen in `src/lib/paving.js`. Test per straat: `node scripts/ground-mix.mjs --street "<naam>"` (materiaal per klasse)
en `node scripts/ground-mix.mjs --check` (≤ 2 bestratingsmaterialen per straat, geen lappendeken).

Spelkaart-spawn (voorbeeld): `?fresh=1&campos=<x>,1.7,<z>&look=<x>,1.3,<z>&fov=70` (vaste camera op ooghoogte).

## Nieuwe materialen (geen extra textuur, geen extra draw call)

Dezelfde textuur als `baksteen` (strekverband 20 × 6 cm) of `keper` (visgraat), alleen een andere doelkleur per vertex:

| Sleutel | Textuur | Doelkleur | Waar |
|---|---|---|---|
| `klinkerOranje` | baksteen | `#b0805a` | Vismarkt (rijbaan) |
| `klinkerBruin` / `klinkerBruin90` | baksteen | `#937d6b` | Poelestraat (90 = lange kant dwars op de straat), Engelenpoortje |
| `klinkerDonker` | baksteen | `#86705e` | Peperstraat |
| `klinkerRoodroze` | baksteen | `#9a6559` | Waagplein |
| `keperTaupe` | keper | `#90827a` | Guldenstraat |
| `kinderkopjesGrijs` | cobble (kinderkopjes) | `#7e8286` | Hoge der A (rijbaan en kadestrook) |

Nieuwe profielsleutels: `erf` (materiaal voor BGT-erf, nu Waagplein) en `stoepLangsAsfalt` (tweede stoepmateriaal voor
stoepvlakken die aan een asfaltvlak grenzen, dan ook verhoogd met band: Herestraat-zuid). `touchesAsphalt` in
`groundSurface.js` (puur, getest). `stoepSier` (Hoge der A): materiaal voor stoepvlakken waarvan het *eigen* BGT-voorkomen
`sierbestrating` is (de kadestrook), los van het overheersende voorkomen van de straat. Kinderkopjes zijn nu ook te
tinten: `PAVE_MEAN.cobble` = `#918b80` (gemiddelde van cobblestone_floor_08); `#ffffff` blijft ongetint (`ground.js`).

## Per straat

Legenda: **G** = gezien (foto), **S** = geschat. Foto's zijn Mapillary (pKey) tenzij anders vermeld.

### Grote Markt
- **Plein/stoep**: bruinrode visgraat (keper) klinkers in rijen, zonder band. **G** — [1029188681155947](https://www.mapillary.com/app/?pKey=1029188681155947&focus=photo) (2020-06-17, kijkt ZO), [133734702124660](https://www.mapillary.com/app/?pKey=133734702124660&focus=photo) (2020-06-17).
- **Rijbaan**: **asfalt** met een lage granieten kantstrook/band naar het plein. **G** (dezelfde twee foto's). Vóór deze ronde: `rijbaan: 'visgraat'` (de BGT-klasse rijklinker aan de noordzijde werd visgraat); nu `asfalt`.
- **Banden/goot**: grijs graniet, ~15 cm hoog, goot als smalle strook. **G**.
- **Patronen**: de banden en vlakken van het plein (visgraat in vlakken) blijven zoals in `paving.js`; **S**: onderscheid tussen bruinrood en grijsrood.
- **Putdeksels/boomvakken**: niet vastgelegd (plein heeft geen bomen); **S**.

### Vismarkt
- **Straatdeel/rijbaan**: oranje-bruine klinkers in strekverband van gevel tot gevel, dunne blauwgrijze natuursteenlijnen als geleiderij. **G** — [2940716339547497](https://www.mapillary.com/app/?pKey=2940716339547497&focus=photo) (2020-05-23, kijkt Z). Was `rijklinker` (donkere keper), nu `klinkerOranje` (strekverband).
- **Marktzijde (oost)**: kinderkopjes in boogverband met graniet band. **G** (zelfde foto, rechts) en eerdere profielkeuze (Mapillary 2024) → `kinderkopjesWaaier` blijft voor stoep/plein.
- **Stoep**: zelfde klinker, op één niveau (`vlak`). **G**.
- Boomvakken (paardenkastanje): niet apart getekend; **S**.

### A-Kerkhof (OSM `Akerkhof`)
- **Rijbaan/plein**: geel-bruine klinkers (`keperGeel`), op één niveau. **Onzeker**: [954970915332688](https://www.mapillary.com/app/?pKey=954970915332688&focus=photo) (2021-04-20) toont lichte beige klinkers in verband (keper of strek, te schuin om te beslissen) en rechts donkergrijze keien met een natuursteenband (marktparkeren). Profiel ongewijzigd (handmatige override uit 2026-10).
- **Keien**: alleen de marktzijde; niet apart gemodelleerd (**S**).

### Waagplein
- **Plein**: rood-roze klinkers in strekverband met lichtgrijze natuursteenstroken in kruisvorm onder het glazen dak. **G** — [260977005773860](https://www.mapillary.com/app/?pKey=260977005773860&focus=photo) (panoramafoto, datum onbekend, ± 2015).
- Was: tegel (30 × 30 grijs, 203 monsters) → nu `klinkerRoodroze` via `erf` + `stoep`, `vlak`. De natuursteenstroken zijn **niet** apart getekend (**S**: zouden een eigen patroon vragen).

### Gedempte Zuiderdiep
- **Plak 1 (gedempte-zuiderdiep-1, 2026-12)**: de busbaan in het midden en de verhoogde stoepen zijn warm oranje-bruine klinkers in strekverband met een grijze granieten band; rijweg (noord) en parkeerstrook (zuid) asfalt. **G** — [25754536917581999](https://www.mapillary.com/app/?pKey=25754536917581999&focus=photo) (2025-12-29), [313975510261552](https://www.mapillary.com/app/?pKey=313975510261552&focus=photo) (2020-06-26), [179519220718921](https://www.mapillary.com/app/?pKey=179519220718921&focus=photo) (2020). Profiel: `stoep`/`fietspad`/`rijklinker` = `klinkerWarm` (nieuwe sleutel `rijklinker`: alleen BGT-rijklinker). **Open**: goot, putdeksels, markering.

### Herestraat
- **Noord (voetgangersgebied)**: gele winkelklinker met twee blauwgrijze banden (`winkel`), `vlak`. **G** (eerdere ronde, docs/straatref/herestraat.md).
- **Zuid (Gedempte Zuiderdiep → Heerestraat, met bus)**: **asfalt**, verhoogde stoep van roodbruine klinkers met blauwgrijze goot en band, rood fietspad. **G** — [757092198309298](https://www.mapillary.com/app/?pKey=757092198309298&focus=photo) (2020-04-16, kijkt O). Nieuw: `stoepLangsAsfalt: 'baksteen'` (stoep die aan het asfaltvlak grenst wordt baksteen én verhoogd; was winkelklinker op één niveau naast asfalt).
- **Zuid, plak 1 (herestraat-1, 2026-12)**: tussen nr. 96 en 111 is de verhoogde stoep langs het asfalt **gele winkelklinker** (lange kant dwars), lage grijze band met goot, één rij blauwgrijze stenen ~0,4 m van de band; geen middenstreep. **G** — [854702238418787](https://www.mapillary.com/app/?pKey=854702238418787&focus=photo), [584757259169970](https://www.mapillary.com/app/?pKey=584757259169970&focus=photo) (2018-09-04), [456876995411213](https://www.mapillary.com/app/?pKey=456876995411213&focus=photo) (2020-06-09). De roodbruine klinkers van 757092198309298 liggen op de hoek met de Gedempte Zuiderdiep. Nu `stoepLangsAsfalt: 'winkel'` (blijft verhoogd). **Open**: de rij blauwgrijze stenen, de rood-bruine strook langs de band in het spel (foto: grijze goot), de middenstreep en het zebrapad bij de Prinsenstraat staan niet op de foto's. Vergelijking: `node scripts/verify-pand.mjs herestraat-1 --only 3 --extra "&date=2020-06-09&kerstmarkt=0&cars=0&ov=0"`.
- Putdeksels: ronde gietijzeren dekselplaten in het asfalt (zie foto, **G**); in het spel generiek.

### Oude Ebbingestraat
- **Rijbaan**: asfalt; **bij de Ebbingebrug/kruising** donkere antracietklinkers (keper) met witte zebra-vlakken. **G** — [1086936425135424](https://www.mapillary.com/app/?pKey=1086936425135424&focus=photo) (2020-04-26, kijkt O). Profiel ongewijzigd: de donkere klinkers zijn alleen het kruisingsvlak (BGT rijklinker, klein); geen eigen plek in het profiel (**S**).
- **Stoep**: warm oranje-bruine klinkers met blauwgrijze natuursteenband, hoge gevel-stoepen met trap. **G** (zelfde foto). Blijft `baksteen`.
- **Plak 1 (oude-ebbingestraat-1, 2026-12), noordeinde tot ~nr. 78**: asfaltrijbaan met een dubbele witte dwarslijn bij de Spilsluizen, stoepen met grijze granieten band en een rij blauwgrijze stenen ~0,4 m van de band. **G** — [949961365776804](https://www.mapillary.com/app/?pKey=949961365776804&focus=photo) (dashcam 2020-06-09, kijkt ZZO). Op dat beeld lijkt de stoep geel; de telefoonfoto [813745722874760](https://www.mapillary.com/app/?pKey=813745722874760&focus=photo) (2020-04-26) en [1086936425135424](https://www.mapillary.com/app/?pKey=1086936425135424&focus=photo) laten op dezelfde plek warm oranje-bruin zien. Dezelfde dashcam geeft ook elders (Herestraat-zuid) een gelere kleur dan de telefoonfoto's, dus **de kleurafwijking is de camera**: profiel `klinkerWarm` blijft (geen wijziging, `tests/groundSurface.test.js` ongemoeid). **Open (S)**: de rij blauwgrijze stenen langs de band en de dubbele dwarslijn zijn niet in het spel.

### Folkingestraat
- **Rijbaan + stoep**: perzik-beige klinkers; rijbaan in visgraat (rug langs de straat), stoepzones in strekverband, twee blauwgrijze granieten banden tussen rijbaan en stoep. **G** — [969470427126770](https://www.mapillary.com/app/?pKey=969470427126770&focus=photo) (2020-05-24 kijkt Z). Het spel gebruikt `winkel` (strekverband, dezelfde banden); de visgraat op de rijbaan is **niet** overgenomen omdat het merendeel van het straatvlak uit OSM-stroken komt (`paving.js`) en één straat anders twee verbanden zou krijgen. **Plak 1 (folkingestraat-1, 2026-12):** profiel `klinkerZand` (`#b98e5c`) voor rijbaan en stoep (`vlak`); was `winkel`. G: [479532563258326](https://www.mapillary.com/app/?pKey=479532563258326&focus=photo) (2020-07-19). S: de blauwgrijze granieten stroken zijn niet apart getekend.

### Zwanestraat
- **Straatdek**: warm oranje-perzik klinkers in strekverband, dubbele donkere lijn (steenrij) langs de gevel, koppeling Martinitoren in beeld. **G** — [262965672183511](https://www.mapillary.com/app/?pKey=262965672183511&focus=photo) (± 2015). Plak 1 (zwanestraat-1, 2026-12): profiel `klinkerWarm` (rijbaan, stoep), `vlak`; was `winkel`. G: [590127919058839](https://www.mapillary.com/app/?pKey=590127919058839&focus=photo) (2020-05-09). S: de blauwgrijze natuursteenlijnen en de granieten band bij de Stoeldraaierstraat zijn niet apart getekend.

### Oosterstraat
- **Rijbaan**: asfalt (3,5 m). **Stoep**: roodbruine klinkers in halfsteensverband, blauwgrijze natuursteenband/goot; aan de gevelzijde een gele klinkerstrook. **G** — [765809774122494](https://www.mapillary.com/app/?pKey=765809774122494&focus=photo) (2020-06-20, kijkt NW). Plak 1 (oosterstraat-1, 2026-12): stoep nu `klinkerOker` (`#b08c64`, lichter dan `klinkerWarm`: de stoep op de foto is geel-oker met een rode band, niet roodbruin); rijbaan `asfalt`. **Ontbreekt**: de gele gevelstrook en de antracietkleurige terrasklinkers bij nr. 61-65 (oostzijde) zijn niet apart getekend (**S**).
- **Markering**: witte pijl/streep op het asfalt, putrooster in de goot (**G**).

### Poelestraat (met Poeleplein)
- **Poelestraat**: bruin-beige klinkers in strekverband van gevel tot gevel, op één niveau, grijze natuursteenlijnen. **G** — [479832816672189](https://www.mapillary.com/app/?pKey=479832816672189&focus=photo) (2018-09-04, kijkt NW). Was `winkel` op de stoep (te geel, blauwe banden); nu `klinkerBruin`. Plak 1 (poelestraat-1, 2026-12): de klinkers liggen met de lange kant **dwars** op de straat (**G**, ook [323720205932605](https://www.mapillary.com/app/?pKey=323720205932605&focus=photo), 2018-09-04, kijkt W) → `klinkerBruin90`; kleur grijzer (`#937d6b`). Het BGT-vlak tussen de Grote Markt en nr. 14 hoorde bij de steeg **Engelenpoortje** (dichtstbijzijnde OSM-as) en was nog gele winkelklinker; Engelenpoortje heeft nu hetzelfde profiel (`klinkerBruin`, frame noord-zuid = ook dwars). **Ontbreekt**: de donkergrijze granieten strook (~0,5 m) iets ten noorden van de as en de grijze tegelstrook ernaast. Vergelijking: `node scripts/verify-pand.mjs poelestraat-1 --only 6,7 --extra "&date=2026-09-04"`.
- **Poeleplein**: grijsbruine klinkers in strekverband, lange kant noord-zuid (dwars op de Poelestraat), van gevel tot gevel op één niveau; terrassen op verhoogde donkere granieten podia. **G** — [484445919471286](https://www.mapillary.com/app/?pKey=484445919471286&focus=photo) en [2861324880773367](https://www.mapillary.com/app/?pKey=2861324880773367&focus=photo) (2018-09-04, kijken N), ook [1087787055063932](https://www.mapillary.com/app/?pKey=1087787055063932&focus=photo). Plak 1 (poeleplein-1, 2026-12): profiel `Poeleplein` = `klinkerBruin90` (rijbaan, stoep, erf), `vlak`; was `baksteen`. Richting in het spel met een bovenaanzicht gecontroleerd. **Ontbreekt**: de granieten terraspodia (terrassen zijn props).

### Peperstraat
- **Straatdek**: smalle steeg, warm donkerbruine (kleur op ronde 1 van plak 1 iets verwarmd/lichter) verweerde klinkers in strekverband, een middenstrook van lichte keitjes/graniet, op één niveau. **G** — [298411785102145](https://www.mapillary.com/app/?pKey=298411785102145&focus=photo) (2018-09-04, kijkt N). Was `winkel`; nu `klinkerDonker`.
- De keitjesstrook is niet apart getekend (**S**).

### Brugstraat (plak 1, brugstraat-1, 2026-12)
- **Rijbaan/stoep**: goudgele klinkers van gevel tot gevel op één niveau; rijbaan in keperverband, zones langs de gevels strekverband, grijze granietband, geen markering. **G** — [3932002693587826](https://www.mapillary.com/app/?pKey=3932002693587826&focus=photo) (2020-05-29), [317038203290352](https://www.mapillary.com/app/?pKey=317038203290352&focus=photo) (2020-03-20), [1896369664166003](https://www.mapillary.com/app/?pKey=1896369664166003&focus=photo) (2024-07-07). Was `rijklinker`/`baksteen` met banden; nu `keperBrugstraat` + `klinkerBrugstraat`, `vlak`. **A-brug-kruising (2026-12-25)**: het BGT-vlak `rijklinker/betonstraatstenen` (x −462…−453, z 301…326) kreeg het goudgele keperverband; echt ligt voor de brug een kruisingsvlak van roze-grijze graniet-achtige blokken in strekverband (**G**: [1598305463698145](https://www.mapillary.com/app/?pKey=1598305463698145&focus=photo), 2020-03-20, kijkt W; [989521848531460](https://www.mapillary.com/app/?pKey=989521848531460&focus=photo), 2020-07-08, goudgeel tot ~x −445). Nu `GROUND_OVERRIDES` `A-brug-kruising` → materiaal `klinkerGranietRoze` (`#8b7c77`, strekverband). **S**: de echte overgang ligt ~7 m eerder dan het BGT-vlak (x −453…−445 hoort bij het goudgele trottoirvlak x −453…−428, één vlak, niet te knippen); de rode stroken op de brug zelf (rood asfalt voetpad) en de kinderkopjes aan de overkant van de brug niet nagekeken. Spawn: `?campos=-448,1.7,312&look=-466,1.0,309&fov=58`.

- **Plak 3 (brugstraat-3)**: de BGT-strook voor/onder de winkelgalerij (nrs 19–29) is klasse `erf` en kwam groen in beeld; profiel `erf: 'klinkerBrugstraat'` (dezelfde klinker). **G**: Mapillary 912469409320437, 521192452391788 (2020-07-08). **S**: kleur identiek aan de stoepzone.

### Gelkingestraat (plak 1, `docs/panden/gelkingestraat-1.md`, 2026-12)
- **Dwarsprofiel**: smalle asfaltrijbaan (~4 m; een lijnbus past er net), aan weerszijden een lage grijze granieten band met een rij donkere kleine keien als goot, daarnaast verhoogde stoepen (~2,5-3 m) van licht oranje-beige klinkers in strekverband met één blauwgrijze steenrij ~0,5 m van de band. Op het asfalt witte blokmarkering (rechthoek/ruit) en putroosters. **G** — Mapillary [490975978857682](https://www.mapillary.com/app/?pKey=490975978857682&focus=photo), [244445970730153](https://www.mapillary.com/app/?pKey=244445970730153&focus=photo), [1472308903107615](https://www.mapillary.com/app/?pKey=1472308903107615&focus=photo), [324125339221500](https://www.mapillary.com/app/?pKey=324125339221500&focus=photo) (2020-06).
- **Profiel**: `STREET_PROFILES.Gelkingestraat = { stoep: 'klinkerOker' }` (was: standaard `baksteen`, geel-bruin). Rijbaan blijft asfalt (BGT). **S**: de blauwgrijze steenrij, putroosters en de blokmarkering zijn niet apart getekend; de kleur van de klinkers is op het oog gekozen. **Open**: de goot is overal in het spel donkerrode klinkers (`GUTTER` in `src/roadDetails.js`), hier zijn het donkergrijze keitjes; per straat niet instelbaar.
### Noorderhaven (plak 1, noorderhaven-1, 2026-12)
- **Rijbaan**: asfalt met een rood gecoat fietsvak (BGT `fietspad`) langs de stoep, onderbroken streeplijn. **G** — [828829794426251](https://www.mapillary.com/app/?pKey=828829794426251&focus=photo) (2020-03-20), [2805144976465123](https://www.mapillary.com/app/?pKey=2805144976465123&focus=photo) (2020-03-20), [903150320230148](https://www.mapillary.com/app/?pKey=903150320230148&focus=photo) (2020-06-08). Onveranderd.
- **Stoep**: grote grijze betontegels (rechthoekig, ± 30 × 60), granieten band langs het fietsvak; blijft `tegel` (BGT 2326 m² tegels). **G** (zelfde foto's).
- **Parkeerstrook langs het water**: grijze graniet-keien (kinderkopjes) met een lichte band; was asfalt. Nieuw profielsleutel `parkeren` (`streetProfiles.js`, `groundSurface.materialFor`): eigen materiaal voor BGT-parkeervlakken, buiten de twee-materialenregel. Nu `kinderkopjesGrijs`. **G** (links in dezelfde foto's).
- **S**: het fietsvak ligt in het spel als apart, iets verhoogd vlak met een bakstenen goot ertussen; in werkelijkheid is het één wegvlak met een streeplijn (engine, niet aangepast). De lichte goot van natuursteen langs de stoep en de putdeksels zijn niet apart getekend.

### Guldenstraat
- **Rijbaan + stoep**: lichte taupe-grijze klinkers in visgraat (rug langs de straat), één niveau, een granieten band naast de stoep, sporadisch putdeksels. **G** — [1094027537675304](https://www.mapillary.com/app/?pKey=1094027537675304&focus=photo) (2020-05-24, kijkt Z). Was `rijklinker` (bruinrood) + `baksteen` (geel-bruin) op twee niveaus; nu `keperTaupe` voor beide, `vlak`.

### Hoge der A (plak 1, `docs/panden/hoge-der-a-1.md`)
- **Dwarsprofiel** (van gevel naar water): smalle verhoogde stoep van geel-bruine gebakken klinkers langs de gevels met
  band (BGT 'gebakken klinkers' → `baksteen`, ongewijzigd); parkeerstrook en rijbaan van grijze granietkeien; een lage
  rand; brede kadestrook met bomen, ook grijze keien (BGT-trottoir 'sierbestrating' → `stoepSier`); kademuur. **G** —
  [292384215759537](https://www.mapillary.com/app/?pKey=292384215759537&focus=photo) en
  [3033451533608597](https://www.mapillary.com/app/?pKey=3033451533608597&focus=photo) (2018-09-04, op de kadestrook),
  dashcam [1980198442132445](https://www.mapillary.com/app/?pKey=1980198442132445&focus=photo) (2020-05-25, rijbaan
  en klinkerstoep). Was: rijbaan `kinderkopjes` (geel-bruin, ongetint) en de kadestrook `baksteen`; nu beide
  `kinderkopjesGrijs`, op één niveau (`FLAT_MATS`).
- **S:** de lage rand tussen rijbaan en kadestrook (een rij liggende keien, ~3 cm) is niet getekend; de groene
  leuning langs de kademuur in het spel staat op de foto's alleen bij de Visserbrug, niet langs plak 1 (generator,
  niet aangepast).

### Martinikerkhof
- **Rijbaan**: keien/kinderkopjes (BGT sierbestrating, 1471 m²). **G** — Mapillary 3566959400072825, 816952622556347 (2018-09-04): grijsbruine kinderkopjes, bakstenen goot en lichtgrijze natuursteenband langs het grasveld, roodbruine klinkerstoep langs de gevels. Stoep was `baksteen`, nu `klinkerWarm`. Band en goot volgen de generieke kaartlogica (**S**).

## Algemene bevindingen
- Foto's tonen in volle zon warmere en roodere stenen dan het spel; de doelkleuren zijn bewust iets dichter bij het grijs gehouden dan de foto (witbalans/zon), zodat `wetFromColor` en nachtlicht niet naar roze trekken.
- Naden/flikkering: geen nieuwe gevallen gezien in de shots; `?bestrating=0` blijft de A/B.
- Open: natuursteenstroken (Waagplein-kruis, Peperstraat-keitjes, Guldenstraat-granietband) als eigen patroon; donkere kruisingsklinkers (Oude Ebbingestraat); keien aan de marktzijde (A-Kerkhof). Elk vraagt een nieuw patroon in `paving.js`.

### Oude Kijk in 't Jatstraat
- **Rijbaan**: bruinrode klinkers in keperverband (visgraat), met een lage granieten band naar de stoep. **G** —
  [328649718633957](https://www.mapillary.com/app/?pKey=328649718633957&focus=photo) en
  [2908180442759742](https://www.mapillary.com/app/?pKey=2908180442759742&focus=photo) (2020-05-24, kijken NNW). Blijft
  `rijklinker` (was al zo uit de BGT), nu ook vastgelegd in het profiel.
- **Stoep**: rood-roze/bruine klinkers in strekverband, dezelfde kleurfamilie als de rijbaan; geen geel-bruin. **G** (zelfde
  foto's, ook [534466427937897](https://www.mapillary.com/app/?pKey=534466427937897&focus=photo)). Was `baksteen`
  (geel-bruin), nu `klinkerRoodroze`.
- **Banden/goot**: lage lichtgrijze granieten band; aan de stoepkant een goot van twee rijen blauwgrijze stenen. **G**. Het
  spel tekent de generieke (hogere) band met de goot aan de rijbaankant: de blauwgrijze dubbele rij is **niet** apart
  gemodelleerd.
- **Markering**: geen; wel putroosters in de goot en ronde putdeksels in de rijbaan (generiek). Vergelijking:
  `node scripts/verify-pand.mjs oude-kijk-in-t-jatstraat-1 --only 1,2 --extra "&date=2026-05-24&kerstmarkt=0"`.

### Hardewikerstraat (plak 1, hardewikerstraat-1, 2026-12)
- **Rijbaan**: bruine kinderkopjes met een smalle roodbruine klinkerstrook; **stoep**: donkergrijze tegels, hoge granietband met goot. **G** — [240224777858974](https://www.mapillary.com/app/?pKey=240224777858974&focus=photo), [306215394362280](https://www.mapillary.com/app/?pKey=306215394362280&focus=photo), [2833824550202431](https://www.mapillary.com/app/?pKey=2833824550202431&focus=photo) (2018-09-04). Nu `kinderkopjes` + `tegel`. Bij de hoek met de Oude Ebbingestraat (nrs 1–3) ligt lichte langwerpige klinker gevel tot gevel ([347858863436849](https://www.mapillary.com/app/?pKey=347858863436849&focus=photo)): niet apart vastgelegd (**S**).

### Visserstraat (plak 1, visserstraat-1, 2026-12)
- **Rijbaan**: oker-gele gebakken klinkers in keperverband (visgraat) van gevel tot gevel, op één niveau met de stoepzones. **G** — Mapillary [164145198975118](https://www.mapillary.com/app/?pKey=164145198975118&focus=photo) en [829090797699179](https://www.mapillary.com/app/?pKey=829090797699179&focus=photo) (2020-03-20), [528849154793007](https://www.mapillary.com/app/?pKey=528849154793007&focus=photo) (2020-05-29). Profiel `keperVisser` (`#b8955a`).
- **Stoepzones**: dezelfde klinker in strekverband (`klinkerVisser`), geen verhoogde band: `vlak: true`.
- **Goot**: een smalle rij grijze keien (~0,3 m) ~1,5 m van elke gevel. **G**, maar **niet** apart gemodelleerd (het spel tekent geen band in een `vlak`-straat). 2020-03 foto's liggen er een paar kruisingen met drempels (3 rijen keien dwars, 528849154793007): ook niet gemodelleerd.
- **Markering**: geen.

### Ossenmarkt (plak 1, `docs/panden/ossenmarkt-1.md`)

- **Plein/rijbaan**: donker grijsbruine gebakken klinkers in strekverband over het hele plein (parkeerplein; korte witte strepen voor de vakken), Commons-panorama Wutsje 2011-11-20 en '20110217 Ossenmarkt 8'. Profiel `Ossenmarkt`: rijbaan `klinkerOssenmarkt` (`#665b53`, eigen materiaal: `klinkerDonker` `#86705e` oogde te licht, dec 2026). **Gezien** (donkere, licht paarsbruine klinker); kleur geschat op de foto.
- **Stoep langs de gevels**: een hoge grijze natuursteenband met goot, daarachter een verhoogde stoep van grijze rechthoekige betonstraatstenen (profiel `stoep: 'betonsteenDonker'`, `#78736c`, donkerder dan `betonsteen`), dan de ijzeren hekjes van de voortuinen (2011). **Gezien**.
- **Ontbreekt**: de hekjes en voortuintjes zelf (geen prop), de witte parkeerstrepen, de betonnen banken midden op het plein, de kelderlichtschachten.


### Pelsterstraat (plak 1, pelsterstraat-1, 2026-12)
- **Rijbaan**: asfalt met een rood geschilderd fietsstrookje en witte markering langs de stoep (BGT effen rood blijft). **G** — Commons 'Groningen Pelsterstraat 4.JPG' (CWKramer, 2010-10-15, CC BY-SA 3.0 nl).
- **Stoep**: warm oranje-bruine klinkers in strekverband, grijze band (`stoep: 'klinkerWarm'`); langs nr 4 verhoogd met trap en hek. **G** (zelfde foto en 'Pelsterstraat 2.JPG'); zuidelijk deel **S**.

### Stationsstraat (plak 1, `docs/panden/stationsstraat-1.md`)

- **Rijbaan**: asfalt (BGT en foto), onderbroken witte middenlijn, aan weerszijden fietssuggestiestroken met fietssymbool; bij de Coehoornsingel een zebrapad. **G** — Mapillary [486650305890554](https://www.mapillary.com/app/?pKey=486650305890554&focus=photo), [184395296888548](https://www.mapillary.com/app/?pKey=184395296888548&focus=photo) en [1356008788113402](https://www.mapillary.com/app/?pKey=1356008788113402&focus=photo) (2018-09-04, kijken N) en 1954925065121827 (2025-12-29).
- **Stoep**: verhoogd, oker-oranje gebakken klinkers in strekverband met één rij blauwgrijze stenen, lage grijze granieten band met goot en putroosters. Profiel `Stationsstraat: { stoep: 'klinkerOker' }` (was: BGT-vermenging van grijs en rood-bruin, lappendeken). **G** (zelfde foto's).
- **S/open**: de blauwgrijze rij, het fietssymbool, het zebrapad en de dubbele goot zijn niet apart gemodelleerd (generieke band en goot); de middenstreep komt uit de generator.
### Turfsingel (plak 1, `docs/panden/turfsingel-1.md`)
- **Rijbaan**: asfalt met doorgetrokken en onderbroken witte strepen en een rood asfalt fietspad langs de zuidstoep (BGT), Mapillary 265447631932401, 566575820986704 (2020). **Gezien**.
- **Stoep**: grijsbruine rechthoekige betonstraatstenen in halfsteensverband met een lage grijze natuursteenband (profiel `stoep: 'betonsteen'`, was vierkante `tegel`). Op de hoek met de Oude Ebbingestraat ligt een warme klinkerstrook (niet apart gemodelleerd, geschat).
- **Ontbreekt**: witte zigzag-markering op de stoep, fietsenrekken en kelderlichtschachten.

### Spilsluizen (plak 1, `docs/panden/spilsluizen-1.md`)
- **Rijbaan**: asfalt met onderbroken witte strepen en een rood asfalt fietspad langs de stoep (BGT). **G**: Mapillary 491892362088051, 258374496032801 (2020-06-08).
- **Stoep**: lichtgrijze betontegels (rechthoekig, halfsteensverband) met een lage granieten band; profiel `stoep: 'tegelGrijs'`. **G**. Bij de Oude Ebbingestraat (hoek) ligt geelbruine klinker: niet apart vastgelegd.
- **Open**: een smalle strook langs de gevels blijft geelbruine klinker (niet via het profiel bereikbaar); hekjes en voortuinen ontbreken.

### Kattenhage (plak 1, `docs/panden/kattenhage-1.md`)

`STREET_PROFILES.Kattenhage = { stoep: 'betonsteen' }`. **Gezien** (Mapillary 2018-09-04, 302180451395694, 300963781498990, 1353192851731964): asfaltrijbaan (BGT), rood asfalt fietsstroken met witte onderbroken lijnen aan weerszijden, verhoogde stoep van grijsbruine rechthoekige betonstraatstenen (zoals de Turfsingel) met granieten band en rooster/goot, aan de zuidkant bij de kruising met de Sint Walburgstraat. **Geschat**: breedte van de stoep, de lijn van de goot (volgt de BGT).

### Kleine Leliestraat (plak 1, `docs/panden/kleine-leliestraat-1.md`)
- **Rijbaan en stoep**: grijs-paarse gebakken klinkers in strekverband, donkerder en lichter door elkaar, van gevel tot gevel zonder band of goot (woonstraat/leefstraat, op één niveau). Profiel `{ rijbaan, stoep: 'klinkerPaarsGrijs', vlak: true }`. **G**: Commons *Groningen - Kleine Leliestraat 5* (Hardscarf, 2017-06-04, CC BY-SA 4.0). Was bruinrode visgraat met hoge stoeprand.
- **Ontbreekt**: plantenbakken, fietsen, boomvakken; de smalle strook tegen de gevels is op de foto iets lichter (niet apart).

### Museumstraat (plak 1, `docs/panden/museumstraat-1.md`)
`STREET_PROFILES.Museumstraat = { stoep: 'klinkerRoodroze' }`. **Gezien** (Mapillary 2020-06-09 dashcam): bruinrode klinkerrijbaan (BGT), verhoogde rood-roze klinkerstoep met grijze granieten band. **Geschat**: kleur, breedte van de stoep. Ontbreekt: fietsen, afvalcontainer.

### Poststraat (plak 1, `docs/panden/poststraat-1.md`)
`STREET_PROFILES.Poststraat = { rijbaan: 'keperGeel', stoep: 'winkel' }` (zelfde als de Oude Boteringestraat). **Gezien** (Mapillary 823269118294338 2020-03-20, 299776578381400 2018-09-04, 1368531343523518): beige-roze visgraat in de rijbaan, stoepen van lichte klinkers in strekverband met een rij blauwgrijze stenen, granieten band met goot; vergelijking in `ronde3/vergelijk-1/2`. **Geschat**: kleurtint (het spel is iets donkerder/grijzer). Ontbreekt: fietsen, bord- en klapborden.

### Kwinkenplein (plak 1, `docs/panden/kwinkenplein-1.md`)
`STREET_PROFILES.Kwinkenplein = { stoep: 'klinkerOker' }`. **Gezien** (Mapillary 2020-06-17/18, 991902621579928, 2628975457400063): asfaltrijbaan met zebra (BGT), verhoogde stoep en plein van oker-oranje klinkers in strekverband met grijze granieten band en goot. **Geschat**: kleur, breedte van de stoep. **Open**: kruispunt met de Oude Ebbingestraat toont in het spel visgraat (BGT-rijklinker), op de foto asfalt. Ontbreekt: fietsen, terras en parasols, reclamezuil.
