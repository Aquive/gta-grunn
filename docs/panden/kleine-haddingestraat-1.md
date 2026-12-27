# Kleine Haddingestraat, plak 1: The Cabin (Gedempte Zuiderdiep 67 / Kleine Haddingestraat 9) en de Heineken-trapgevel (Kleine Haddingestraat 1-3)

Script `scripts/bake/kleine-haddingestraat-1.mjs` → `public/models/kleine-haddingestraat-1.glb`: vier gevelknopen (`cabin-zuid`, `cabin-hoek`, `cabin-oost` op BAG 0014100010934669; `heineken-noord` op BAG 0014100010920558). 3810 driehoeken, 79 kB, +0 draw calls; glb-coplanar 4,4 m².

Spawn: `?x=-8&z=531&h=0` (The Cabin vanaf de Gedempte Zuiderdiep, kijk noordwaarts; Heineken-gevel: `?x=-19&z=455&h=0`)

## BAG-controle
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010934669 | Kleine Haddingestraat 9 / Gedempte Zuiderdiep 67 (The Cabin) | **gebakken**: drie gevels. Zuidzijde 5,38 m (rand 1→2), afgeschuinde hoek 1,49 m, oostzijde 16,69 m. De westrand (10,5 m) is de gedeelde muur met BAG 0014100010955963 en is niet gebouwd (hoekpandregel) |
| 0014100010920558 | Kleine Haddingestraat 1, 3 (café, Heineken-reclame) | **gebakken**: alleen de noordtrapgevel (6,71 m, naar Nieuwstad/kruising). Oost-, west- en zuidgevel niet gezien |
| 0014100010920542 | Nieuwstad 14, 14a | **niet gebakken**: de triage-foto (Mapillary 253306536582003) toont de grote gewelfde baksteenhal (BAG 920541, ten oosten), niet dit smalle pand (6,1 m, 6,5 m hoog; in het spel de rode baksteenwinkel met roze luifel). Geen andere foto |

Geen van de drie BAG-id's stond in `placements.json`, `scripts/bake/*.mjs` of `docs/panden/*.md`.

## Gezien vs geschat
**Gezien:** The Cabin: zuidgevel (Mapillary 2935641303347222, 2018-09-04, zonnig, hoek; en 213860073521703 vrijwel frontaal op de benedenpui): deur 67a, etalage met groene stootplaat, loodramen, crème bord met bruine letters THE CABIN, groene lijst, drie bovenramen per verdieping; hoek met crème tegels, zwarte plint, groene deur 67 en gebogen luifel. Heineken-gevel (Mapillary 202151628416302, 2018-09-04, frontaal 19 m): wit, rode kozijnen en deuren, donkere plint, vier trappen met donkere deksteen, neonletters op de top; maten uit 590 px = 6,7 m.
**Geschat:** hoogtes van de verdiepingen (ca. 5,7–8,0 en 8,5–10,1 m), bovenvensterindeling van The Cabin, de hele oostgevel (alleen onder een scherpe hoek gezien; regelmatige traveeën 2,5 m), crème en groen, daken. Alle opschriften zijn gezien (THE CABIN, Heineken); Herton Jan/Guinness-uithangborden niet gebouwd.

## Gemeten kleuren (`scripts/fotokleur.mjs`)
| Onderdeel | Foto | Vak | Modus / wit-anker | Hex |
|---|---|---|---|---|
| The Cabin baksteen | Mapillary 114014564087068 (2020-05-05, iPhone, Display P3 → sRGB) | 2890,960,45,110 | `--schaduw --wit 3200,1165,28,35` (crèmebord THE CABIN in dezelfde schaduw; het bord is crème en geen wit: ondergrens) | **#665a59** |
| zelfde, zonfoto | Mapillary 2935641303347222 | 2177,380,85,150 | `--zon` (foto flets, 5 % overbelicht: **niet gebruikt**, #979494) | — |
| Heineken rood (deur) | Mapillary 202151628416302 (2018-09-04, tegenlicht) | 646,556,48,78 | `--schaduw --wit 702,488,20,118` (witte pilaster in dezelfde schaduw, #7b7e7a, niet overbelicht) | **#6d5254** |
Geschat (niet gemeten): crème #e4dfcc, groen #2e4a3b, wit Heineken-gevel #e9e6de (= wit-anker), donkere plint/deksteen, kozijnen The Cabin, daken, letterbruin #6b4a3f. Het zonbeeld van The Cabin geeft veel lichter grijs dan de iPhone-schaduwmeting: de baksteenhex is dus onzeker.

## Standpunten
```standpunten
1 mapillary:2935641303347222
2 mapillary:202151628416302
```
Mapillary-poses wijken hier enkele meters af (de spelcamera staat dichter bij de gevel dan de foto); de overlay is daardoor niet één-op-één. Beoordeeld in het referentielicht (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 2935641303347222, 202151628416302, 213860073521703, 788448741863168, 931646551003308, 958077858280535 (allemaal 2018-09-04), 114014564087068 (2020-05-05). Geen Commons-foto's binnen 45 m van deze panden.

## Straatdek
Ongewijzigd.
