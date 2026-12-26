# Oude Ebbingestraat, plak 7 (oe67): nr. 47, 45 (oostwand) en 44, 42, 40 (Weeshuisgang 5a), 38 (Weeshuisgang 5) (westwand)

Script `scripts/bake/oude-ebbingestraat-7.mjs` (hulpjes `oe67Kit.mjs`, `huisKit.mjs`) → `public/models/oude-ebbingestraat-7.glb`: zes gevelknopen
(`oe47-voor`, `oe45-voor`, `oe44-voor`, `oe42-voor`, `oe40-voor`, `oe38-voor`). Geen van de zes BAG-id's was eerder gebakken.
Oostwand (oneven, gevels kijken naar het westen; links = noord): 47 → 45 (45 grenst aan 43a/41 = Plato, plak 8). Westwand (even, gevels kijken naar het oosten; links = zuid): 44 → 42 → 40 → 38 (noord naar zuid: 44 is het noordelijkst).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `oe47-voor` | 0014100010920498 (47; 1904) | **twee huizen in één BAG-pand**: links smal bakstenen geveltje met witte erker en groen scherm (2,6 m), rechts bruinrode gevel met drie rondboogvensters, witte kroonlijst, leien dak, hoge stoep (4,9 m) | 7,47 m | Mapillary 284478333130198 (2012), Commons 'LG-Groningen- 167/168.JPG' (schuin, ter controle) |
| `oe45-voor` | 0014100010913461 (45; 1904, Art Nouveau, RCE 486071) | rode baksteen op souterrain, hoge stoep, houten voordeur, twee boogramen met gestreepte schermen, drie-ramengroep, topgevel met zesruits dakkapel | 7,43 m | Commons 'LG-Groningen- 168.JPG' (2013-09-08, CC BY-SA 3.0 nl, frontaal) |
| `oe44-voor` | 0014100010906501 (44, Weeshuisgang 3d-f; 1850) | **geheel geschat**: laag pand (BAG h 3,7 m) voor de doorgang naar de Weeshuisgang, 33 m diep achter | 6,05 m | geen foto |
| `oe42-voor` | 0014100010906502 (42; BAG 1548) | gepleisterd, drie lagen, donkergrijze reclameband boven glazen pui, grote ramen met witte kozijnen | 5,99 m | Mapillary 963713157732753 (2020-06-09, dashcam, grazend): **geschat** |
| `oe40-voor` | 0014100010913444 (Weeshuisgang 5a / OE 40; 1948) | wederopbouw, grijs gepleisterd, drie lagen, donkere pui | 6,99 m | idem, grazend; **geschat** |
| `oe38-voor` | 0014100010913445 (Weeshuisgang 5 / OE 38a-b; 1948) | idem | 6,99 m | idem; **geschat** |

Verwarring uitgesloten: de Commons-foto's 167/168 tonen nr. **45** (baksteen met stoep) naast Plato (41-43), niet 43a. 43a (BAG 920499; 1892, 15,3 m) is het hoge rood-witte dubbelpand naast Plato, plak 8. Het adres Oude Ebbingestraat 38/40 komt in OSM als Gorillas (40); 44 Push Pull (2023); er zijn geen merkborden gebakken (geen foto die ze toont).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary 284478333130198 (2012-08-04), 963713157732753 en 759457231405083 (2020-06-09, dashcam, bewolkt; geen Street View). Commons (iiurlwidth=1600): LG-Groningen- 167.JPG en 168.JPG (Effeietsanders, 2013-09-08, CC BY-SA 3.0 nl); LG-Groningen- 161/162/182/183 niet gebruikt (andere panden). 'SNS Bank Oude Ebbingestraat, Groningen (2017)' (CC BY-SA 4.0) bekeken: wit/grijs gepleisterd pand met glazen pui, geen zekere koppeling aan 42 of 44 (Commons-GPS onbetrouwbaar): alleen als sfeer gebruikt.

## Gemeten kleuren
| Pand | Onderdeel | Foto | vak | modus | hex in script |
|---|---|---|---|---|---|
| 47 | baksteen (rechterhuis) | Mapillary 284478333130198 | 1710,480,14,90 | `--zon` (zonwand) | **#655653** (gemiddeld #846c61; controle 1530,590,80,12: #605453) |
| 47 | smal huis | — | — | — | **#655653 (geschat = rechterhuis)** |
| 47 | zonnescherm groen | idem | 1500,660,30,50 | `--zon` | **#1cada9** (de foto oogt groener; niet bijgesteld) |
| 45 | baksteen (gevel in de schaduw op een zonnige foto) | Commons 168 (1280×1707) | 447,490,27,90 en 683,550,50,90 | `--schaduw --wit 579,478,5,68` (wit kozijnstijl in dezelfde schaduw, anker #e4e6e8) | **#86685d** (#83675c / #88685c; controle met wit-vak 515,474,5,76: #86685d / #89695e) |
| 42/40/38 | grijze pleister | Mapillary 963713157732753 (bewolkt, dashcam) | 1430,320,40,130 | `--bewolkt --wb 1490,300,25,200` (wit paneel in hetzelfde licht) | **#9d9e9a (geschat: grazend)** |
| 42 | reclameband | idem | 1620,225,180,50 | idem | **#67696e (geschat)** |
| 44 | pleister | — | — | — | #9d9e9a (geschat) |
Het spel toont #86685d in de schaduw (referentielicht 21-06 12:00; de westgevel staat dan in de schaduw) grijsbruiner dan de foto's rood-bruine baksteen; niet op het oog bijgesteld. Bij herijking van `--schaduw` opnieuw rekenen (foto/vak/wit-vak staan hierboven).
Geschat: alle kozijnen (wit; 45 wit gezien), leien daken (#4f535a), stoepen en trappen (#8b877f), zonneschermen bij 45, daken van de westwand (#3d3f44).

## Gezien vs geschat
**Gezien:** 45 frontaal (assen, raamhoogtes, topgevel, deur, stoep; 69 px/m); 47 schuin/frontaal (verdeling in twee huizen, erker, drie boogvensters, schermen, stoep).
**Geschat:** 44 (alles), 42/40/38 (alleen globale volumes uit dashcam; raam- en erkerverdeling), alle daken, dakkapel van 47 en trap vorm.

## Standpunten

```standpunten
1 foto:panden/oude-ebbingestraat-7/ref/c168-43.jpg campos=-15.5,1.6,-125.0 look=-3.1,6.5,-122.5 fov=50
2 foto:mapillary/img/284478333130198.jpg campos=-22.0,2.0,-130.0 look=-4.0,6.0,-128.5 fov=62
3 foto:panden/oude-ebbingestraat-7/ref/d963.jpg campos=-4.0,2.0,-117.0 look=-18.0,5.0,-117.5 fov=60
```

## Rondes en kosten
Ronde 1: 3 standpunten (referentielicht, overkant); vorm van 45 klopt (assen, topgevel, deur); 42/40/38 zijn bewust globaal. Stoeptrappen herschreven om coplanair te voorkomen.
Kosten: ~4,0k driehoeken, 86 kB, +0 draw calls; glb-coplanar 0,41 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 45 vanaf de overkant: `?campos=-15.5,1.6,-125.0&look=-3.1,6.5,-122.5&fov=50`
- 47 (met 49/51 links): `?campos=-22.0,2.0,-130.0&look=-4.0,6.0,-128.5&fov=62`
- 42, 40, 38 vanaf de oostkant: `?campos=-4.0,2.0,-117.0&look=-18.0,5.0,-117.5&fov=60`

## Straatdek
Ongewijzigd.
