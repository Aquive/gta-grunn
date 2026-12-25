# Oosterstraat, plak 2: nr. 47, 49, 51, 53 (westwand) en 46-50, 52 (oostwand)

Script `scripts/bake/oosterstraat-2.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/oosterstraat-2.glb`: zeven gevelknopen
(`o47-voor`, `o49-voor`, `o51a-voor`, `o51b-voor`, `o53-voor`, `o46-voor`, `o52-voor`). Geen van de zes BAG-id's was eerder gebakken.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `o47-voor` | 0014100010953819 (Oosterstraat 47) | roodbruine baksteen, mansarde met dakkapel, witte deuren | 4,92 m | Mapillary 883360812242357, 238556074709997 |
| `o49-voor` | 0014100010932590 (49, Scheich) | donkerbruine baksteen, klokgevel, bordeauxrood luifeltje | 4,83 m | idem |
| `o51a-voor` / `o51b-voor` | 0014100010953820 (51, RCE 18604) | twee witte gevels van één bedrijf (H. Witting & Zn): halsgevel 5,1 m + klokgevel 4,1 m | 9,17 m | Mapillary 238556074709997, 821740931805985 |
| `o53-voor` | 0014100010944563 (53; Heresingel 22h) | Hotel Schimmelpenninck Huys, straatgevel; de Heresingelzijde niet gebakken | 10,65 m | Mapillary 821740931805985 |
| `o46-voor` | 0014100010925014 (46–50) | wederopbouwblok, witte gevel, vier lagen | 19,33 m | Mapillary 883360812242357 (rechts), 154207613334975 |
| `o52-voor` | 0014100010955993 (52) | laag winkelpand (5 m) | 8,93 m | **niet gezien**, geschat uit de BAG |

51 is één BAG-pand met twee gevels: de tweede knoop krijgt dezelfde BAG-id met een eigen anker (breedte verdeeld 5,1 + 4,1 m).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 883360812242357 (2020-06-06), 238556074709997 (2020-07-01), 821740931805985 (2020-07-01), 1185058075250499, 2893265410891225 (2020-05-29),
503603890787285, 154207613334975, 259703189271032, 188588079795119. Commons leverde voor de Oosterstraat 46-53 geen bruikbare foto's (zoekopdrachten
op adres en monumentnummer leeg). BAG en OSM voor namen (Hotel Schimmelpenninck Huys, Scheich, H. Witting & Zn staan op de foto's).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] --wb <neutraal vak>`; herijkt 2026-12-25)
Mapillary-iPhone-foto's zijn koel (wit meet blauwgrijs): alle metingen nu met `--wb` op een neutraal vlak in dezelfde foto. Foto's in `.cache` (niet in git).
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | Voor (zonder wb) | **Nu in script** |
|---|---|---|---|---|---|---|
| 47 baksteen | 883360812242357 | 462,380,36,160 | bewolkt | 640,1450,100,40 (witte wegmarkering) | #463433 | **#463434** |
| 49 baksteen | 883360812242357 | 95,150,70,200 | bewolkt | idem | #4d4746 | **#4e4748** |
| 51a wit | 238556074709997 | 200,40,60,100 | `--zon` | 392,110,10,80 (wit kozijn, bovenste raam) | #9ca9be | **#a4a7b1** |
| 51b wit | 238556074709997 | 560,270,80,80 | `--zon` | idem | #7e899a | **#858891** |
| 53 crème | 821740931805985 | 395,170,30,160 | `--zon` | 765,450,35,100 (zonbeschenen witte gevel van 51) | #888f93 | **#8d8e8b** |
| 46 wit (penant) | 883360812242357 | 1856,420,10,120 | bewolkt | 640,1450,100,40 (witte wegmarkering) | #b4b8b4 | **#b4b8b7** |
| 52 | — | — | geschat (kleur van 46) | | #b4b8b4 | #b4b8b7 |

Controle witbalans: voor 51a gaf een tweede wit kozijn (225,300,12,40) #9fa9b6 (bij 392,110,10,80: #a4a7b1; verschil ≤ 6 per kanaal). Voor 53 geven twee neutrale vlakken
verschillende uitkomsten: de witte gevel van 51 (zelfde zon) #8d8e8b (gekozen), de zonbeschenen wegmarkering (vergeeld, warm) #828fa5 en asphalt (deels schaduw) #848f9f; ongecorrigeerd #888f93.
De witbalans verandert 51 en 53 dus weinig; 46/47/49 vrijwel niets. De eerdere conclusie "wit meet blauwgrijs door de camera" is daarmee grotendeels de échte hex-uit-foto
(`hexUitFoto` compenseert de warme spelzon met een koeler hex), geen witbalansfout.
Geschat (niet gemeten): okergeel van 53 (#c9a24a), kozijnen, daken, luifelkleuren en pui-details.

## Gezien vs geschat
**Gezien:** volgorde en breedtes (47, 49, 51a, 51b, 53), kleuren en materialen, pui van 51 (groen/zwart, bruine deur, opschrift), Scheich-luifel, hotelgevel met okergele omlijstingen en neonletters, de witte kolommen en gele band van 46.
**Geschat:** hoogtes (BAG als bovengrens), aantal vensters per laag van 46, alle daken en dakkapellen, 52 (niet gezien), de Heresingelzijde van 53, hotelterras (wijnvaten) niet gebakken.

## Standpunten

```standpunten
1 mapillary:883360812242357
2 mapillary:821740931805985
3 mapillary:238556074709997
```

## Rondes en kosten
Eerste vergelijking (3 standpunten) toonde de hele plak op de goede plek en volgorde; verbeterronde: balkons van 46 (te zware zwarte vlakken) tot dunne hekken met bakstenen borstweringen,
en de muurkleur van 46 herijkt (eerste vak bevatte ruiten, tweede vak = witte penant #b4b8b4). Daarna nog één controle van standpunt 2 en 3 (in totaal 5 shots, 1 meer dan het plan).
Resterende afwijkingen: Mapillary-poses wijken enkele meters af (geen `dx` ingesteld), hotelomlijstingen te fel geel (geschat), vensterverdeling van 46 en alle dakvormen geschat; 52 niet gezien.
Kosten: ~9,8k driehoeken (letters ±3,4k), 169 kB, +0 draw calls; glb-coplanar 3,9 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 47, 49, 51 en 46 (rechts): `?campos=249.7,2.4,292.7&look=243.4,3.1,285.0&fov=52`
- 53 (hotel), 51: `?campos=257.7,2.4,305.2&look=249.9,3.7,299.1&fov=54`
- 52 en 46 vanuit het zuiden: `?campos=251.4,2.3,297.9&look=244.0,3.6,291.3&fov=54`

## Straatdek
Ongewijzigd (zie plak 1 en 4).
