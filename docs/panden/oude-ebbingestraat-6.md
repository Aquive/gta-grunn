# Oude Ebbingestraat, plak 6 (oe67): nr. 55, 53, 51, 49 (oostwand) en 46 (westwand)

Script `scripts/bake/oude-ebbingestraat-6.mjs` (hulpjes `scripts/bake/oe67Kit.mjs`: `huisBanden` = `huis` met horizontale kleurbanden en vrije topgevel, `erker`; `huisKit.mjs`, `merk.mjs`) → `public/models/oude-ebbingestraat-6.glb`: vijf gevelknopen
(`oe55-voor`, `oe53-voor`, `oe51-voor`, `oe49-voor`, `oe46-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`).
Oostwand (oneven, gevels kijken naar het westen; links = noord): 55 → 53 → 51 → 49 (47/45 in plak 7). Westwand (even, gevel kijkt naar het oosten): 46.

**Niet gebakken: BAG 0014100010941658 (46a–46h).** Dat is een 35 m lange rij **achter** nr. 46/44 (de lange gevels kijken het binnenterrein/Weeshuisgang in; geen straatgevel) en er is geen foto van. Bij twijfel liever weglaten.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `oe55-voor` | 0014100010927612 (55, 55a, 55b; 1905) | wit geschilderd, drie lagen, witte houten balkonerker, kroonlijst met consoles, crème gebogen zonnescherm (café 30ML) | 5,86 m | Mapillary 284478333130198 (2012-08-04), aan de linkerrand |
| `oe53-voor` | 0014100010941672 (53, 53a; 1905, Art Nouveau) | beige baksteen/tegelwerk met trapgevel, olijfgroene erker tussen twee ronde vensters, Mondriaan-zonnescherm (Godert Walter) | 4,92 m | idem (frontaal) |
| `oe51-voor` | 0014100010927613 (51, 51a; 1905) | onder rode baksteen, boven beige tegelwerk met mozaïekpaneel en twee ijzeren balkons, leien dak | 4,92 m | idem (frontaal) |
| `oe49-voor` | 0014100010955918 (49…; 1905/1913, Gisius) | beige tegelwerk met trapgevel, erker met ronde vensters, balkon; zwartbruine pui met USED PRODUCTS | 4,92 m | idem (frontaal) |
| `oe46-voor` | 0014100010906500 (46; 1750) | antracietgrijs betimmerd (horizontale delen met witte neuslijsten), glazen pui, bord SMAAKARON; daarboven geschat | 6,26 m | Commons 'Smaakaron, Groningen (2023) 01.jpg' (alleen beganegrond + 1e verdieping) |

Opschriften (echte namen, OSM 2026 en foto 2012): USED PRODUCTS (nr. 49, oranje op zwart zoals op de foto), GODERT WALTER (nr. 53, op het zonnescherm), SMAAKARON (nr. 46, roze op zwart). 30ML (nr. 55) en Dance Pointe (nr. 51) niet gebakken (op de foto van 2012 staat daar nog een andere/geen zichtbare naam).

## Bronnen (alleen kijkmateriaal, niet in git)
- Mapillary 284478333130198 (2012-08-04, CC BY-SA 4.0, ~14:00, zon, frontaal, 1800×1200; geen ICC-profiel).
- Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Smaakaron, Groningen (2023) 01.jpg (2023-01-03, CC BY-SA 4.0; schemer, kunstlicht, koele tint).
- Commons 'Yantra Oude Ebbingestraat' (= nr. 61), 'SNS Bank …' en 'Vincent van Ellen …' (2017) zijn bekeken maar niet gebruikt (andere panden / geen herkenbare gevel). Commons-GPS-posities op deze foto's wijken tot 25 m af en zijn niet gebruikt.
- BAG/OSM (namen 2026-12).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon`)
| Pand | Onderdeel | Foto | vak | modus | hex in script |
|---|---|---|---|---|---|
| 53 | beige wand | Mapillary 284478333130198 | 510,280,55,100 | `--zon`, geen wb (foto neutraal) | **#d4c8c5** (gemiddeld #cfc3b9) |
| 51 | rode baksteen | idem | 805,430,35,140 | `--zon` | **#9a695c** (gemiddeld #b8816b) |
| 51 | beige tegelwerk | idem | 810,290,40,80 | `--zon`: LET OP 8 % overbelicht | **#d4c8c5 (geschat = nr. 53)** |
| 49 | beige wand | idem | 1075,300,25,80 | `--zon` (tweede vak 1050,330,25,150: 5 % overbelicht, niet gebruikt) | **#dfcabe** (gemiddeld #d4c4b5) |
| 49 | pui (bruinrood) | idem | 1102,640,18,110 | `--zon` | **#6d5953** |
| 55 | witte pleister | idem | 395,320,25,130 | `--zon`: hex klemt aan #ffffff (gemiddeld #dedad6) | **#f2f2f2 (geschat, zoals Engeland)** |
| 46 | antraciet delen boven / pui | Commons Smaakaron 2023 | 1420,330,300,100 / 1500,560,150,120 | `--bewolkt --wb 35,100,28,380` (wit raamkozijn links; schemer, kunstlicht) | **#52575f** / **#39404b** (geschat: schemerfoto) |
Geschat (niet gemeten): alle kozijnen (olijfbruin #6a4e2c bij 53/49, donkerrood #5a2622 bij 51, wit bij 55/46), het leien dak (#4f535a), de erkers (koper #8a8a45), IJzerwerk (#3a3f2a), het Mondriaan-scherm (kleuren gezien, vlakverdeling geschat), de bovenverdiepingen van 46 en de tweede/derde laag van 55.

## Gezien vs geschat
**Gezien:** 53, 51, 49 frontaal (assen, raamhoogtes, erkers, balkons, trapgevels, pui, borden; ~60 px/m, hoogtes op de BAG-nok geijkt: 62 px/m); 55 aan de rand van de foto (wijdhoek-vervorming: 72 px/m horizontaal, hoogtes tegen de BAG genormeerd); 46 alleen beganegrond (Commons 2023).
**Geschat:** de vorm van de trapgevels (driehoek i.p.v. getrapt), erkerdiepte (0,7 m), alle dakvlakken en dakkapellen, 55: raamverdeling bovenin, 46: verdiepingen 1–3 en het dak.

## Standpunten

```standpunten
1 foto:mapillary/img/284478333130198.jpg campos=-25.0,2.0,-139.0 look=-9.0,7.0,-137.5 fov=62
2 foto:panden/oude-ebbingestraat-6/ref/smaakaron.jpg campos=-14.0,2.0,-134.0 look=-27.7,5.0,-137.2 fov=50
```

## Rondes en kosten
Ronde 1: 2 standpunten (referentielicht), plus één bijstelling van de erker (te groot en te groen: nu donker hout met koperen rand). Verder geen vormronde.
Kosten: ~6,5k driehoeken (letters/neon ~2,1k), 120 kB, +0 draw calls; glb-coplanar 0,32 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 53, 51, 49 (en rechts 47) vanaf de overkant: `?campos=-25.0,2.0,-139.0&look=-9.0,7.0,-137.5&fov=62`
- 55: `?campos=-26.0,2.0,-148.0&look=-14.0,6.0,-148.5&fov=50`
- 46 (Smaakaron) vanaf de overkant: `?campos=-14.0,2.0,-134.0&look=-27.7,5.0,-137.2&fov=50`

## Straatdek
Ongewijzigd.
