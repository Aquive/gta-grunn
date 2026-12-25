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

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] --wb <neutraal vak>`; herijkt 2026-12-25 na de `zonTint`-fix)
Mapillary-iPhone-foto's zijn koel (wit meet blauwgrijs): alle metingen met `--wb` op een neutraal vlak in dezelfde foto en hetzelfde licht (wit kozijn i.p.v. wegmarkering/asfalt). Met `--zon` wordt dat vak naar de spelzon-tint van grijs gezet (niet puur grijs). Foto's in `.cache` (niet in git).
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **oud** (script t/m 25-12 avond) | **nieuw** |
|---|---|---|---|---|---|---|
| 47 baksteen | 883360812242357 | 462,380,36,160 | bewolkt | 548,410,10,140 (wit kozijn van 47) | #463434 | **#493330** |
| 49 baksteen | 883360812242357 | 95,150,70,200 | bewolkt | idem | #4e4748 | **#504742** |
| 51a wit | 238556074709997 | 200,40,60,100 | `--zon` | 392,110,10,80 (wit kozijn, bovenste raam) | #a4a7b1 | **#aba7a2** |
| 51b wit | 238556074709997 | 560,270,80,80 | `--zon` | idem | #858891 | **#898888** |
| 53 crème | 821740931805985 | 395,170,30,160 | `--zon` | 765,450,35,100 (zonbeschenen witte gevel van 51) | #8d8e8b | **#928e82** |
| 46 wit (penant) | 883360812242357 | 1856,420,10,120 | bewolkt | 548,410,10,140 (wit kozijn van 47) | #b4b8b7 | **#bab8aa** |
| 52 | — | — | geschat (kleur van 46) | | #b4b8b7 | #bab8aa |

Controle wb-vak (andere neutrale vlakken in dezelfde foto, vakken niet verder gebruikt): 883360812242357: kozijn 275,235,12,120 gaf 47 #483332, 49 #4f4745, 46 #b8b7b1 (≤ 4 per kanaal verschil); de oude wegmarkering gaf 47 #463434, 46 #b4b8b7.
238556074709997: kozijnen 225,300,12,40 en 600,400,8,100 gaven 51a #a6a7a7/#a7a7a7, 51b #86888a/#87888a. 821740931805985: kozijn 829,525,7,75 gaf 53 #948e7d, vlak 700,480,40,80 #8e8e8a.
De herijking maakt baksteen en 53 warmer (rood/geel erbij), wit iets minder blauw; 51a/51b ≈ gelijk. Geschat (niet gemeten): okergeel van 53 (#c9a24a), kozijnen, daken, luifelkleuren en pui-details.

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
Herijking 25-12: één controleshot (spawn 1, referentielicht) na de nieuwe `--wb`-metingen: baksteen 47/49 warm bruin, 46/52 wit met lichte crème-tint.
Kosten: ~9,8k driehoeken (letters ±3,4k), 169 kB, +0 draw calls; glb-coplanar 3,9 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 47, 49, 51 en 46 (rechts): `?campos=249.7,2.4,292.7&look=243.4,3.1,285.0&fov=52`
- 53 (hotel), 51: `?campos=257.7,2.4,305.2&look=249.9,3.7,299.1&fov=54`
- 52 en 46 vanuit het zuiden: `?campos=251.4,2.3,297.9&look=244.0,3.6,291.3&fov=54`

## Straatdek
Ongewijzigd (zie plak 1 en 4).
