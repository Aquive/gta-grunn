# Grote Leliestraat, plak 7: Havenstraat 28/30 (hoekpand) en Grote Leliestraat 51

Script `scripts/bake/grote-leliestraat-7.mjs` (hulpjes `huisKit.mjs`) → `public/models/grote-leliestraat-7.glb`: twee gevelknopen (`gl-hav30-voor`, `gl-51-voor`), ~0,95k driehoeken, 29 kB, +0 draw calls, glb-coplanar 1,5 m².
Geen van de BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`). Commons heeft geen foto binnen 45 m van deze panden (alleen Zoutstraat/Havenstraat-elders, geen treffer op de Grote Leliestraat); alleen Mapillary 2018-09-04 (GoPro, breed, de SfM-pose ligt 5-7 m ernaast, dus eigen standpunten met `foto:`).
De straat loopt WSW-ONO; de zuidkant (E, F) kijkt naar het NNW, de noordkant (B, C, D, G, H, I) naar het ZZO.

## Gebakken (BAG ↔ gevel)
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gl-hav30-voor` | 0014100010944883 (Havenstraat 28, 30; 1894) | hoekpand, één laag onder witte kroonlijst met kraagblokjes, donkere glazuurtegel-plint, baksteen met witte omlijsting, twee raampartijen links en één groot raam rechts, deur rechts (westkant), mansardedak met brede witte dakkapel en plat dak | 9,99 m | Mapillary 159750026076616 (bijna frontaal, ±10°) |
| `gl-51-voor` | 0014100010949482 (Grote Leliestraat 51; 1895) | één laag met winkelpui onder zware crème kroonlijst, groene deur links, groot raam met doorlopend bovenlicht, frieze met crème sluitblokken, dakkapel met fronton, zwarte pannen | 4,77 m | Mapillary 161663072540092 (schuin ±27°, zon) |

**Hoekpand (regel 27-12):** gevel = de lange zijde aan de Grote Leliestraat, van (-590.5,-189.4) naar (-582.1,-194.8) (10,0 m, normaal NNW, vrij van buren; de westelijke buur is BAG 0014100010909559 en grenst alleen aan de hoek). De korte oostzijde (7,1 m, aan de Havenstraat) is niet gezien en niet gebakken: daar blijft de generatorgevel staan (donkere baksteen met boograam). Geen ronde hoek.

## Niet gebakken (geen bruikbare foto)
- 0014100010942242 (34-49, A): op de enige foto (M159750026076616) staat alleen de bovenste helft rechts achter verkeersborden; benedenverdieping en assen onzichtbaar.
- 0014100010907085 (43/45, B): geen enkele foto toont de gevel (de rechter helft van 47/49 valt buiten beeld; B zit daar nog voorbij).
- 0014100010958922 (47/49, C): alleen de linker ±3 m is gezien (witte deur, grijze deur "47", één raam; de rest van de 7 m niet), M524940042198903 toont alleen de zijwand. Te veel gokken.
- 0014100010909559 (36, F): gaat schuil achter E/boom; M786165328952038 is een schuine blik op de zijmuur en een buurpand.
- Plak 2 (grote-leliestraat-8): 0014100010928153 (115), 0014100010956528 (117): alleen de zijmuur (pijl) of niets te zien; 0014100010949447 (119-127, blok 1984 van 23 m): foto's tonen het blok door een boom en schuin (M312709940225070, M520890668911462, M321212892699950), assen en balkons niet af te lezen. Niet gebakken.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> ...`)
| Onderdeel | Foto | Meetvak | Modus | wit/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| E baksteen (gevel van de zon af) | Mapillary 159750026076616 (2048×1536) | 590,495,45,40 / 660,495,25,40 / 720,495,20,40 | `--schaduw --wit` | **811,585,8,100** (wit kozijnstijl groot raam, zelfde schaduw; raw #908c88; geen LET OP) | #8b7d7b / #81716e / #867572 → gemiddeld **#867674** |
| E plint (tegels) | idem | 600,715,300,25 | `--schaduw --wit` | idem | **#4d4c4c** |
| E dakkapel / kroonlijst | idem | 700,395,140,35 / 640,468,250,6 | `--schaduw --wit` | idem | **#d1d5cf** / **#cccabf** |
| E dakpan | idem | 612,390,70,55 | `--zon` | geen | **#484750** |
| E deurpaneel (matglas) | idem | 938,650,36,60 | `--zon` | geen | **#34393b** |
| 51 baksteen | Mapillary 161663072540092 | 1770,480,26,190 | `--zon --wb` | **1915,580,18,100** (wit voordeurpaneel buurpand in dezelfde zon, raw #d3d5c7) | **#8b7e75** (2e vak 1511,490,22,120: #998e83) |
| 51 crème steen | idem | 1781,459,28,28 / 1674,380,18,34 | `--zon --wb` | idem | #c7ad8f / #d2b692 → **#cdb190** |
| 51 dakpan | idem | 1540,360,40,30 | `--zon --wb` | idem | **#76736d** |
Geschat (niet gemeten): witte kozijnen (#e8e6dd), deurhout E, plat dak van E (gegolfd metaal), kozijnen 51 (#2d3638), groene deur 51 (#3b5750), matglas 51 (#c9ccc4). Gegolfd dak-vak en dakkapel-vak op 51 raakten de lucht en zijn niet gebruikt.
Let op: E-baksteen is in de schaduw gemeten en rendert onder de zomerzon op 12:00 grijs-paarsig (de gevel kijkt naar het NNW); dat klopt met de foto (schaduw), niet op het oog bijgesteld.

## Gezien vs geschat
**Gezien:** E: aantal en plaats van de ramen/deur, plint, kraagblokjes, kroonlijst, dakkapel met vier ruiten, mansardevorm, plat dak; 51: deur links, pui met bovenlicht, frieze met crème blokken, kroonlijst, dakkapel met fronton.
**Geschat:** hoogtes (uit deurhoogte 2,1 m), diepte van dak en dakkapellen, de westelijke deur- en paneeldetails van E, ijzerwerk, alle zij- en achterkanten, de dakvorm van 51 achter de dakkapel.

## Standpunten

```standpunten
1 foto:mapillary/img/159750026076616.jpg campos=-580.0,1.8,-204.0 look=-587.0,3.3,-192.5 fov=66
2 foto:mapillary/img/161663072540092.jpg campos=-585.5,1.8,-194.0 look=-590.3,3.6,-201.4 fov=55
```

## Rondes
Ronde 1 (3 standpunten met mapillary-poses, 2 extra posities om het hoekpand te vinden: de SfM-pose lag 6 m verkeerd en stond in het grijze generatorpand 34-49) en één verbeterronde: raamroeden van E teruggebracht naar twee ruiten; bovenlicht van 51 als één doorlopende partij van drie ruiten (i.p.v. drie smalle). Daarna alleen nog een controle van 51.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
Spawn: `?campos=-580.0,1.8,-204.0&look=-587.0,3.3,-192.5&fov=66` (Havenstraat 28/30 vanaf de noordkant; rechts daarvan de generatorzijgevel aan de Havenstraat)
- Grote Leliestraat 51 vanaf de overkant: `?campos=-585.5,1.8,-194.0&look=-590.3,3.6,-201.4&fov=55`
