# Stationsstraat, plak 3: Gedempte Zuiderdiep 138 (Star, hoek), 2, 4 (oostwand) en 1, Gedempte Zuiderdiep 140 (westwand)

Script `scripts/bake/stationsstraat-3.mjs` → `public/models/stationsstraat-3.glb`: zes gevelknopen (`ss138-voor`, `ss138-zij` = Zuiderdiepgevel van 138, `ss2-voor`, `ss4-voor`, `ss1-voor`, `ss140-voor`), 6,1k driehoeken (letters STAR ~0,3k), 120 kB, +0 draw calls, glb-coplanar 4,2 m². Geen van de vijf BAG-id's was eerder gebakken (gecontroleerd). Letters via `merk.mjs` (`merkBord`).

```standpunten
1 mapillary:192892726020204
2 mapillary:388886782251842
3 foto:panden/stationsstraat-3/ref/c17469917.jpg campos=-260.2,5.4,560.4 look=-247,5.4,562.8 fov=55
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `ss138-voor`/`-zij` | 0014100010955951 (GZ 136/138, 1890, gem. monument; Star) | rode baksteen met brede witte banden, pilasters, fries, zwarte plint, hoek met balkon, bord STAR | 6,14 + 5,87 m | schuin (Mapillary 2018/2025, Commons 56833260): assen **geschat**; Zuiderdiepgevel **geschat** (alleen hoekzicht) |
| `ss2-voor` | 0014100010906561 (nr. 2, 1890, gem. monument) | zelfde ontwerp als Star (gedeelde gevel van twee BAG-panden) | 5,98 m | schuin; assen **geschat** |
| `ss4-voor` | 0014100010920551 (nr. 4, 1882, gem. monument) | symmetrisch, baksteen met gele omlijstingen, rondboogportiek, balkon, rode luifels, fronton | 10,16 m | **gezien** frontaal (Commons 17469917, 90,1 px/m) |
| `ss1-voor` | 0014100010913521 (nr. 1, 1881) | bruine baksteen, 4 traveeën, segmentbogen, groene kozijnen/deuren, groot pannendak | 7,10 m | schuin (Mapillary 2018); assen **geschat** |
| `ss140-voor` | 0014100010958752 (GZ 140, 1890, gem. monument; Metalcafé De Witte Wolf) | hoekpand, crème omlijstingen, 5 ramen boven, winkelramen + deur, moderne dakopbouw | 9,55 m | schuin (Mapillary 2018); assen **geschat**; korte Zuiderdiepgevel niet gebakken |

Opschrift STAR (rood bord, witte letters; Restaurant Cafetaria Grillroom niet nagebouwd). Op 140 stond in 2018 PUB 050 (niet nagebouwd); de huidige zaak (OSM: Metalcafé De Witte Wolf) is op geen foto gezien.

## Gemeten kleuren
| Pand | Foto | Vak | Modus | wit/wb-vak | **hex** |
|---|---|---|---|---|---|
| 2 / 138 baksteen | Mapillary 192892726020204 (2018, schaduwgevel) | 1660,430,90,70 (1700,200,40,50: #aa9a8f) | `--schaduw --wit` | wit: 1650,527,100,14 (band, dezelfde schaduw; L 0,60) | **#988276** (zonder anker `--zon`: #3e3a38) |
| 2 / 138 witte banden | idem | = anker | | | **#efece4** |
| 4 baksteen | Commons 17469917 (2011, zon, 1280×1280) | 248,450,38,170 (780,450,40,170: #786462) | `--zon` | geen wb | **#776664** |
| 4 plint | idem | 700,1050,150,60 | `--zon` | | **#989599** |
| 4 geel | idem | beste vak 200,700,30,60 (9 % overbelicht) | `--zon` | | **#c7a063 geschat** (ondergrens; tot #d4a562) |
| 1 baksteen | Mapillary 388886782251842 (2018, zon) | 155,610,50,100 | `--zon` | geen wb | **#a0977e** |
| 140 baksteen | Mapillary 305111407872756 (2018, zon) | 303,650,28,120 | `--zon` | geen wb | **#a99781** |
Geschat: 140 crème omlijsting (#ece6b8, 59 % overbelicht), 1 kozijnen/dak, 4 wit/luifels/kozijnen/leien, Star plint en pannen, alle ijzerwerk.

## Rondes
Ronde 1: 3 shots (Mapillary 1 en 2, Commons 4 frontaal). Verbeterronde: het gele middenrisaliet van 4 dekte deur en middenraam af, luifels te groot (nu alleen kap) → een shot (4 frontaal) gecontroleerd. De Star-baksteen oogt in het spel grijs-mauve en lichter dan op de foto (de schaduwmeting met anker, zoals voorgeschreven; niet bijgesteld).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: File:20110903 Stationsstraat 4 Groningen NL.jpg (pageid 17469917, Wutsje, CC BY-SA 3.0); File:Groningen - Gedempte Zuiderdiep 138.jpg (56833260, 2017, alleen oriëntatie). Mapillary (CC BY-SA 4.0): 192892726020204, 388886782251842, 305111407872756, 749682159042786 (2018-09-04); 883482767654123 en 1983934069144585 (2025-12-29). Geen Street View.

## Spawn (poort 5173, kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Star-hoek en 140 vanaf de Stationsstraat: `?campos=-253.3,1.7,558.2&look=-250,1.7,548&fov=82`
- 4 en 1 straatbeeld: `?campos=-255.159,1.666,569.299&look=-253.749,1.626,559.399&fov=82`
- Nr. 4 frontaal: `?campos=-260.2,5.4,560.4&look=-247,5.4,562.8&fov=55`

## Straatdek
Ongewijzigd.
