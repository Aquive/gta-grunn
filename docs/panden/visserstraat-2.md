# Visserstraat, plak 2 (Visserstraat 14, 24a, 26, 28, 30, 34, 36)

Script `scripts/bake/visserstraat-2.mjs` (hulpjes `huisKit.mjs`) → `public/models/visserstraat-2.glb`: zeven gevelknopen, 4,5k driehoeken, 101 kB, +0 draw calls; glb-coplanar 2,3 m² totaal (grootste vlak 0,016 m²).
Geen van de zeven BAG-id's was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`). Zuidwand van oost naar west; de gevels kijken naar het noordnoordwesten (links gezien vanaf de straat = west). De straat is hier ~6-7 m breed: beoordelen vanaf de straat zelf, niet vanaf de overkant.

## BAG ↔ gevel
| Knoop | BAG | Adres | Breedte | Gevel | Bron |
|---|---|---|---|---|---|
| `v14-voor` | 0014100010944636 | Visserstraat 14, 14a (1940) | 5,46 m | rode baksteen, vier lagen, brede winkelpui onder betonnen luifel, erkerbanden met witte kozijnen | Mapillary 937925607027004, schuin; asverdeling **geschat** |
| `v24-voor` | 0014100010921053 | 24a-c (1883) | 6,17 m | wit gepleisterd, drie lagen | Mapillary 158657126204337 / 581223822826067, schuin; **alles geschat** (kleur = nr. 28) |
| `v26-voor` | 0014100010923385 | 26, 26a, 26b (1915) | 5,10 m | laag wit pand, twee lagen | Mapillary, schuin; **alles geschat** |
| `v28-voor` | 0014100010914008 | 28, 28a, 28b (1915) | 4,96 m | crème pleister met rustica, 3 hoge ramen boven, 2 ramen + deur met boog beneden, zware kroonlijst | **Commons** 'Groningen Visserstraat 28.jpg' (2013-09-08, CC BY-SA 3.0), vrijwel frontaal: gezien |
| `v30-voor` | 0014100010942221 | 30, 30a (1890) | 9,35 m | rode baksteen met gele lijsten, hoog deel (2 assen) en lager deel met trapgevel links | **Commons** 'Groningen Visserstraat 30.jpg' (2013-09-08, CC BY-SA 3.0), schuin vanaf het westen; asverdeling links geschat |
| `v34-voor` | 0014100010935132 | 34, 34a, 34b (1992) | 4,92 m | wit/lichtgrijs geglazuurde baksteen + bruine strook, donkere kozijnen | Mapillary 510182860121929 / 531958311300194; **geschat** |
| `v36-voor` | 0014100010935131 | 36, 36a, 36b (1992) | 4,79 m | bruinrode baksteen, rode fascia boven winkelpui, erkers met witte kozijnen | idem; **geschat** (erkers vereenvoudigd tot vlakke raampartijen) |

Poses van Mapillary liggen meters naast de foto (de overlay van de gevellijnen schoof 3-6 m): de gevels zijn aan de hand van de herkenbare buren geïdentificeerd (nr. 30 met gele banden als ankerpunt). Geen opschriften gebouwd (Hooykaas e.d. op 36 niet leesbaar/actueel).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> <modus>`)
| Pand | Foto | Meetvak | Modus | wit/wb-vak | hex in script |
|---|---|---|---|---|---|
| 28 pleister | Commons 28208439 (1920×3013) | 430,1880,420,130 | `--schaduw --wit` | **1352,1830,50,250** (witte pilaster buurpand, zelfde schaduw) | **#d9d3c8** |
| 30 baksteen | Commons 28208440 (1872×3558) | 800,1810,157,250 | `--schaduw --wit` | **1034,2790,18,300** (wit kozijn, zelfde schaduw) | **#95706b** |
| 30 geel | idem | 1350,2625,150,45 | idem | idem | **#caa66b** |
| 36 baksteen | Mapillary 510182860121929 | 1750,130,160,120 | `--zon --wb 1415,60,28,260` | wit kozijn erker | **#433025** |
| 36 fascia / 34 baksteen | idem | 1660,420,150,50 / 1260,570,100,80 | `--zon` | geen | **#4a2922** / **#44332f** |
| 14 baksteen | Mapillary 937925607027004 | 1480,440,260,70 | `--zon --wb 1780,30,22,190` | wit kozijn | **#49372f** (let op: vak onder de erker, mogelijk deels schaduw → onzeker) |
Geschat (niet gemeten): 24/26 (= #d9d3c8 van 28), 34 geglazuurd #c9c8c3, kozijnen, dorpels, daken, betonbanden. Brief-opmerking: de schaduwhexen (28, 30) renderen in het referentielicht lichter/roziger dan de foto's ogen; niet op het oog bijgesteld.

## Gezien vs geschat
**Gezien:** 28 (assen, hoogtes, bogen, kroonlijst), 30 (lijsten, kozijnen, verdeling rechterdeel). **Geschat:** 24, 26, 34, 36 (maten, kozijnverdeling), 14 (assen), alle daken, 30 linkerdeel, achterkanten. Visserstraat 14 en 30: dakkapel/uitbouw vereenvoudigd.

## Bronnen (alleen kijkmateriaal, niet in git)
Commons: File:Groningen Visserstraat 28.jpg en 30.jpg (Taxiarchos228-reeks, 2013-09-08, CC BY-SA 3.0; categorie Visserstraat (Groningen) gecontroleerd). Mapillary (CC BY-SA 4.0, `.cache`): 937925607027004, 158657126204337, 581223822826067, 510406176766675, 510182860121929, 531958311300194 (2020-05-24/29). Geen Street View.

## Standpunten
```standpunten
1 foto:panden/visserstraat-2/ref/c28208440.jpg campos=-429.5,2.2,-12.0 look=-414.0,4.5,-17.0 fov=60
2 foto:panden/visserstraat-2/ref/m510182860121929.jpg campos=-409.0,2.2,-22.5 look=-427.0,5.0,-9.5 fov=60
3 foto:panden/visserstraat-2/ref/m158657126204337.jpg campos=-415.0,2.2,-20.0 look=-401.0,5.0,-22.0 fov=55
```

## Rondes
Ronde 1: massa, assen en volgorde kloppen op de drie standpunten; eerste camerastand stond in een noordgebouw (straat 6 m breed), daarna op straatniveau opnieuw. Geen vormronde nodig.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 28/30 vanaf het westen: `?campos=-429.5,2.2,-12.0&look=-414.0,4.5,-17.0&fov=60`
- 34/36 en 30 vanaf het oosten: `?campos=-409.0,2.2,-22.5&look=-427.0,5.0,-9.5&fov=60`
- 24/26 vanaf het westen: `?campos=-415.0,2.2,-20.0&look=-401.0,5.0,-22.0&fov=55`

## Straatdek
Ongewijzigd.
