# Oosterstraat, plak 3: nr. 45, 43, 41 (westwand) en 44, 42, 40 (oostwand)

Script `scripts/bake/oosterstraat-3.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/oosterstraat-3.glb`: zes gevelknopen
(`o45-voor`, `o43-voor`, `o41-voor`, `o44-voor`, `o42-voor`, `o40-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Westwand: links gezien vanaf de straat = zuid (45 → 43 → 41 naar het noorden); oostwand: links = noord (44 → 42 → 40 naar het noorden, 40 noordelijkst).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `o45-voor` | 0014100010918411 (Oosterstraat 45, 45a, 45b) | herenmodezaak: zwart portaal met lichtblauwe fries, erboven salie-grijsgroene beplanking | 6,99 m | Mapillary 486182859255590, 972430200166432 |
| `o43-voor` | 0014100010918410 (43, 43a) | smalle donkerrode baksteen puntgevel, zwarte pui met rood MF-schild | 7,19 m | Mapillary 1123837948095709, 486182859255590 |
| `o41-voor` | 0014100010953818 (41, 41a, 41b; Gelkingestraat 46f-h) | Reshare Store: donkergrijze pui, gele portiek, hoge crème gevel | 7,41 m | Mapillary 536804857482224, 3949068235179430 |
| `o44-voor` | 0014100010953685 (44; RCE 18608) | drie traveeën rood baksteen, gele omlijsting, groene kozijnen, bordes, Vera | 10,22 m | Mapillary 1218050865318119, 259703189271032 |
| `o42-voor` | 0014100010918292 (42, O'42) | zwarte pui over twee lagen, donkere baksteen met witte schuiframen | 6,54 m | Mapillary 813302169287947, 223215929226582 |
| `o40-voor` | 0014100010946666 (40, 40a; Olijfboom Greek Canteen) | smal, drie getoogde vensters per laag, donkergrijze pui | 5,20 m | Mapillary 813302169287947 |

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 486182859255590 (2020-07-01), 1123837948095709 (2020-06-17), 536804857482224 (2020-06-06), 3949068235179430 (2020-07-01), 1218050865318119 (2020-07-01),
259703189271032 (2020-07-05), 813302169287947, 223215929226582, 972430200166432. Commons leverde voor de Oosterstraat 40-45 niets (zoekopdrachten op straat, adres en monumentnummer 18608 leeg). BAG en OSM voor de namen
(MF Horeca, Reshare Store, Vera en O'42 staan op de foto's; Olijfboom Greek Canteen alleen in OSM).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] --wb <neutraal vak>`)
Mapillary-iPhone: koele witbalans, daarom altijd met `--wb` op een neutraal vlak in dezelfde foto (witte wegmarkering of witte bestelbus/bordrand).
| Pand | Foto | Meetvak | Modus | wb-vak | Gemeten (in foto) | **hex in script** |
|---|---|---|---|---|---|---|
| 45 salie beplanking | 486182859255590 | 622,160,20,200 | `--zon` | 1180,1400,90,40 (wegmarkering) | #98a2a7 | **#7f8fa0** |
| 43 baksteen | 1123837948095709 | 305,40,25,180 | `--zon` | 1055,1073,60,12 (wegmarkering) | #5b4840 | **#433a38** (tweede vak 75,20,40,100: #3b3332) |
| 41 crème | 536804857482224 | 160,90,100,130 | bewolkt | 950,1250,80,30 (wegmarkering) | #abaaa3 | **#abaaa3** |
| 44 baksteen | 1218050865318119 | 1793,520,40,100 | `--zon` | 1850,215,10,60 (wit van het Vera-bord) | #815a52 | **#604846** (tweede vak 1703,60,35,130: #604d52) |
| 42 baksteen | 813302169287947 | 1643,320,18,170 | `--zon` | 1275,780,80,40 (witte bestelbus) | #594c4d | **#433d41** |
| 40 baksteen | 813302169287947 | 1524,550,8,80 (smal) | `--zon` | idem | #605151 | **#484144** |

Opmerking 43: eerste poging (486182859255590, vak 752,370,18,80) kwam ongunstig uit (schaduwrand, #494955, grauw-lila); vervangen door de zonbeschenen pijler in 1123837948095709.
Geschat (niet gemeten): pui-/kozijnkleuren, daken, gele omlijsting van 44 (#d9c56e), zonneschermen, borden.

## Gezien vs geschat
**Gezien:** volgorde en breedtes (BAG), alle gevelkleuren, pui van 45 (zwart portaal, fries, tekst, verticaal bord), MF-schild en pui van 43, puntgevel van 43, Reshare-pui met gele portiek van 41 en de hoge crème gevel,
de drie traveeën, geelomlijste ramen, zonneschermen, bordes en het Vera-bord van 44, zwarte pui en bord O'42 van 42, getoogde vensters van 40.
**Geschat:** hoogtes (BAG als bovengrens, behalve 41: de foto toont ±13 m terwijl de BAG 6,4 m geeft; waarschijnlijk is de BAG-hoogte de mediaan over het diepe perceel), aantal vensters per laag, alle daken, achterkanten,
het bord van 40 (naam uit OSM; pui niet scherp gezien), 45 (verdiepingshoogtes), de Gelkingestraat-zijde van 41 (niet gebakken).

## Standpunten

```standpunten
1 mapillary:536804857482224
2 mapillary:1123837948095709
3 mapillary:1218050865318119
4 mapillary:813302169287947
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
Zie de onderstaande standpunten-URL's na de vergelijking (sectie Rondes en kosten).

## Straatdek
Ongewijzigd (zie plak 1 en 4).
