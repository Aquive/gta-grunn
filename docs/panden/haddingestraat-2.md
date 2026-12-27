# Haddingestraat, plak 2: nr. 31, 23 (Lutherse Kerk), 21a (westwand) en 26, 28 (oostwand)

Script `scripts/bake/haddingestraat-2.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/haddingestraat-2.glb`: vijf gevelknopen
(`h31-voor`, `h23-voor`, `h21a-voor`, `h26-voor`, `h28-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Westwand (oneven, gevels kijken naar het oosten; links = zuid): 31 → 23 → 21a (noordwaarts). Oostwand (even, gevels kijken naar het westen; links = noord): 26 en 28.
De straat loopt NNW–ZZO; Haddingestraat 31 ligt het zuidelijkst (naast plak 1: nr. 38/41/45).

**Niet gebakken:** BAG 0014100010920578 (Haddingestraat 24, oostwand, 5,5 m, 1870): geen enkele foto (niet te onderscheiden op de grazende Mapillary-beelden). 24 stond al niet in een andere plak.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `h31-voor` | 0014100010944518 (Haddingestraat 31, 1934) | modernistisch: paarsbruine baksteen, groot stalen raam met witte omlijsting, gegolfde dakrand; benedenin gele baksteen met etalage en ingang | 6,18 m | Commons 'Haddingestraat 31 (1).jpg' (frontaal) |
| `h23-voor` | 0014100010909231 (Haddingestraat 23, Evang. Lutherse Kerk, 1874) | rode baksteen, twee vleugels met rondboogramen, grijs portaal tussen gele pilasters, tandlijst, fronton met zwaan | 14,43 m | Commons 'Groningen Haddingestraat 23.jpg' (schuin ± 35°) |
| `h21a-voor` | 0014100010930343 (Haddingestraat 21a, 1856) | wit gepleisterde lijstgevel, drie assen, rode deur, dakkapel op leien mansarde | 6,22 m | Commons 'Groningen Haddingestraat 21.jpg' |
| `h26-voor` | 0014100010909232 (Haddingestraat 26, 1925) | groot donkerbaksteen gebouw met hoge stalen rondboogramen | 15,04 m | Mapillary 1913347018829224 (grazend, schaduw) — **geschat** |
| `h28-voor` | 0014100010955983 (Haddingestraat 28, 1915) | lange donkere baksteengevel met rondboogramen, blauwgrijze lijst, mansarde | 18,70 m | Mapillary 813713912607041, 1176034682845333 (grazend, schaduw) — **geschat** |
Let op: het Commons-bestand 'Haddingestraat 21' toont het witte pand naast de poort (21a); 'Haddingestraat 21 poort' (c11625523) toont alleen de poort naast nr. 23 (Juffer Margaretha Gasthuis), niet gebakken.
Straatdek: ongewijzigd (zie haddingestraat-1).

## Bronnen (alleen kijkmateriaal, niet in git; lokaal in `.cache/panden/haddingestraat-2/ref/`)
| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Commons 'Haddingestraat 31 (1).jpg' (Hardscarf) | CC BY-SA 3.0 nl | 2014-04-11 | 31: vorm en kleur (bewolkt) |
| Commons 'Groningen Haddingestraat 23.jpg' (CWKramer) | CC BY-SA 3.0 nl | 2010-09-28 | 23: vorm en kleur (bewolkt) |
| Commons 'Groningen Haddingestraat 21.jpg' (CWKramer) | CC BY-SA 3.0 nl | 2010-09-28 | 21a: vorm en kleur (bewolkt) |
| Mapillary 813713912607041, 1176034682845333, 1913347018829224 (ankeric, GoPro) | CC BY-SA 4.0 | 2018-09-04 | 26 en 28: vorm (grazend) |
| RCE 20093872/73, 20092227 (1969/1980, zwart-wit) | CC BY-SA 4.0 | — | oriëntatie, niet gebruikt voor maten |
Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> …`)
| Pand | Foto | Vak (px) | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 31 bovenmuur | Commons 32151733 (1920×3178) | 350,1570,1050,160 | `--bewolkt --wb` | wit raamkader 1406,430,46,1000 (raw #a6adb8, koel) | **#6d635f** (vak 350,1700,1000,190: #5d5755) — bewolkt = geschat |
| 31 gele baksteen | idem | 520,2770,500,140 | idem | idem | **#564734** (geschat) |
| 23 baksteen | Commons 11623082 (1920×2560) | 547,640,115,290 | `--bewolkt` | geen | **#9d7968** (geschat; andere vakken #9d9089/#806c63 raakten lijsten) |
| 23 grijs / geel | idem | 1045,770,260,570 / 960,480,85,1650 | bewolkt | geen | **#adaaa9** / **#c9b396** |
| 21a pleister / deur | Commons 11625321 | 230,770,120,380 / 1350,1780,170,300 | bewolkt | geen | **#bfbfc0** / **#57302e** |
| 26 baksteen | Mapillary 1913347018829224 (2048×1536) | 208,180,50,250 (schaduwmuur) | fotogemiddelde | geen (geen wit/grijs anker in dezelfde schaduw) | **#484549 GESCHAT** |
| 28 baksteen | Mapillary 813713912607041 | 640,400,60,60 → #363a40 | idem | geen | **#484549 GESCHAT** (= 26) |
Alle muurkleuren zijn bewolkt/schaduw en dus geschat; kozijnen, daken, plinten, lijsten ook. `--schaduw --wit` niet bruikbaar: geen wit kozijn ≥ 8 px in dezelfde schaduw op de Mapillary-beelden.

## Gezien vs geschat
**Gezien:** 31 (frontaal: alle assen, luifel, etalage, ingang, groot raam), 23 (schuin: opbouw, portaal, ramen, tandlijst, zwaan), 21a (frontaal-schuin: assen, deur, kroonlijst, dakkapel).
**Geschat:** 26 en 28 (aantal assen, hoogtes, kleur: alleen grazend en in de schaduw), alle daken, bovenkant 31 (BAG-h 10,0 tegen foto ± 11,6 m), 23: symmetrische verdeling over de breedte, hoogtes; kleuren.

## Standpunten

```standpunten
1 foto:panden/haddingestraat-2/ref/c32151733-43.jpg campos=-32.2,1.6,409.1 look=-40.0,5.8,412.4 fov=72
2 foto:panden/haddingestraat-2/ref/c11623082-43.jpg campos=-40.3,1.6,390.9 look=-51.2,4.8,385.7 fov=62
3 foto:panden/haddingestraat-2/ref/c11625321-43.jpg campos=-46.0,1.6,374.9 look=-55.8,4.8,374.8 fov=70
4 mapillary:813713912607041
```

## Rondes en kosten
Ronde 1: 4 standpunten (zomer 21-06 12:00), geen verbeterronde voor de vorm nodig (volgorde, breedten en hoofdvormen kloppen; 26 en 28 zijn geschat). Coplanair 31 m² → 3,6 m² vóór het vergelijken (raam van 31 als gat in de wand, portaalpaneel van 23 achter het glas).
Kosten: ~8,6k driehoeken, 126 kB, +0 draw calls; glb-coplanar 3,6 m².
Afwijkingen: 26 en 28 grazend en in de schaduw gezien (kleur #484549 en maten geschat; 26 oogt in het spel te hoog/licht van raamwerk); Portiersloge en het crème hoekhuis ten noorden van 28 (zelfde oostwand, buiten deze plak) niet gebakken.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 31: `?campos=-32.2,1.6,409.1&look=-40.0,5.8,412.4&fov=72`
- 23 (Lutherse Kerk): `?campos=-40.3,1.6,390.9&look=-51.2,4.8,385.7&fov=62`
- 21a: `?campos=-46.0,1.6,374.9&look=-55.8,4.8,374.8&fov=70`
- 26 en 28 (oostwand, vanuit het noorden): `?campos=-52.0,2.2,377.9&look=-44.6,0.7,384.5&fov=82`
