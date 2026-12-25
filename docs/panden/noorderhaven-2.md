# Noorderhaven, plak 2: nr. 7, 9, 11 (noordwand) en 8, 10, 12 (zuidwand)

Script `scripts/bake/noorderhaven-2.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/noorderhaven-2.glb`: zes gevelknopen
(`nh12-voor`, `nh10-voor`, `nh8-voor`, `nh7-voor`, `nh9-voor`, `nh11-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Noordwand (oneven, gevels kijken naar het zuiden/water; links = west): 11 → 9 → 7 (7 ligt het oostelijkst). Zuidwand (even, gevels kijken naar het noorden; links = oost): 8 → 10 → 12.
Grachtpanden aan het water: de camera staat bij de beoordeling op de overkant.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh12-voor` | 0014100010956476 (12; gem. monument 1650) | crème gepleisterd, drie assen, twee rondboogramen en de deur beneden, kroonlijst, dakkapel; donkerblauwe kozijnen en deur | 4,53 m | Commons 'Groningen - Noorderhaven 12.jpg' (frontaal, van onderaf) |
| `nh10-voor` | 0014100010913989 (10; gem. monument 1650) | rode baksteen, drie hoge ramen in crème omlijsting, crème pui met roodbruine pilasters, twee etalageramen, zwarte deur, dakkapel | 4,30 m | Commons 'Noorderhaven 10.jpg' (frontaal) |
| `nh8-voor` | 0014100010949385 (8; gem. monument 1650) | wit gepleisterd met blokvoegen, drie assen boven, deur + twee ramen beneden, muurankers | 4,30 m | Commons 'Groningen Noorderhaven 6.jpg' (cache noorderhaven-1; nr. 8 rechts naast 6; schuin), RCE 1967 (vorm) |
| `nh7-voor` | 0014100010956532 (7 'De Drie Pijlers'; rijksmonument 18587) | wit gepleisterd met blokvoegen, twee lagen met twee/drie ramen, portaaldeur rechts, brede kroonlijst, dakkapel | 8,50 m | Commons '20101009 Noorderhaven 7 Groningen NL.jpg' (frontaal) |
| `nh9-voor` | 0014100010935164 (9; gem. monument) | donkerbruine baksteen, klokgevel met krulstenen, witte omlijstingen met groene zonneschermen | 7,65 m | Commons 'N07-09-2011-03-07-10.04.06.jpg' (frontaal) |
| `nh11-voor` | 0014100010949452 (11; rijksmonument 18588, 'Anno 1623') | rode baksteen, drie hoge assen, witte kroonlijst, witte rondboogingang met zwarte dubbele deur | 6,49 m | Commons '20110217 Noorderhaven 11-13 Groningen NL.jpg' (schuin ±35°) |

Het huis links van 11 op de foto (viswinkel, Noorderhaven 13) en de huizen links van 12 zijn niet in deze plak. Geen opschriften (geen winkels).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Noorderhaven 10.jpg (2017-03-11, CC BY-SA 4.0), File:Groningen - Noorderhaven 12.jpg (2017-03-11, CC BY-SA 4.0), File:20101009 Noorderhaven 7 Groningen NL.jpg (2010-10-09, CC BY-SA 3.0), File:20110217 Noorderhaven 11-13 Groningen NL.jpg (2011-02-17, CC BY-SA 3.0), File:N07-09-2011-03-07-10.04.06.jpg (2011-03-07, CC BY-SA 3.0 nl), File:Groningen Noorderhaven 6.jpg (cache van plak 1; 2010, CC BY-SA 3.0 nl); alleen vorm: RCE 20094058 / 20094062 (1967, CC BY-SA 4.0).
Mapillary: geen dekking aan de zuidwand; geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <neutraal vak>]`)
Op de commons-foto's is geen echt neutraal vak in hetzelfde licht te vinden (kozijnen zijn crème/donker, de muren zelf wit): waar een wit kozijn in de zon stond is `--wb` gebruikt, anders staat de hex als **geschat** (bewolkt = fotogemiddelde, niet fotometrisch).
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **hex in script** |
|---|---|---|---|---|---|
| 12 pleister | Commons Noorderhaven 12 (1920×3414) | 440,1200,60,350 | bewolkt | geen (koele foto: **geschat**) | **#c8cace** (762,1855,66,460: #c5c7c7; 1170,1500,40,300: #c1c2c3) |
| 12 deur/kozijn | idem | 1325,2186,170,330 | bewolkt | geen | **#252734** |
| 10 baksteen | Commons Noorderhaven 10 (1920×2880) | 366,1440,293,85 | bewolkt | geen (**geschat**) | **#85796b** (700,1445,300,70: #847667; pier 700,900,45,200: #867866) |
| 10 crème / rode pilasters / dak | idem | 1074,890,24,460 / 362,1740,40,260 / 230,380,300,150 | bewolkt | geen | **#d5d6c9** (controle #dddfd9, #cdcfc5) / **#653723** / **#6f7178** |
| 8 pleister | Commons Noorderhaven 6 (1300×975) | 1087,460,33,33 | bewolkt | geen (**geschat**) | **#e1e1e5** (1078,285,12,85: #e2e2e4) |
| 7 pleister | Commons Noorderhaven 7 (1920×1920) | 630,780,100,350 | `--zon` | geen (poging 370,770,25,360 = kozijn in de schaduw: perzik #ffc498, verworpen) | **#cfcecb** (raw; 1000,1250,180,300 met wb idem perzik) |
| 7 deur / dak | idem | 1270,1440,150,300 / 520,380,600,100 | `--zon` | geen | **#151717** / **#1e2228** |
| 9 baksteen | Commons N07-09 (1636×2392) | 1200,1060,230,250 | `--zon` | 932,930,18,330 (wit kozijn in de zon) | **#837369** (gevel 900,330,150,260: #84786e; zonder wb #827370) |
| 9 zonnescherm | idem | 639,922,160,25 | `--zon` | geen | **#1a2625** |
| 11 baksteen | Commons Noorderhaven 11-13 (1920×1920) | 1055,720,70,350 + 1310,740,80,300 | `--zon` | 870,1300,18,380 (witte portaalpilaster in de zon) | **#71554d** (zonder wb #6e554e) |
De foto's tonen de baksteen duidelijk roder en verzadigder dan de gemeten hexen: het fotogemiddelde bevat de lichte voegen en de HDR/koele bewerking van de Commons-foto's. Zoals afgesproken is niet op het oog bijgesteld.
Geschat (niet gemeten): kozijnen van 8, 9, 11 (zwart/donker), witte omlijstingen, daken van 12/8/9/11, ijzerwerk.

## Gezien vs geschat
**Gezien:** 12, 10, 7, 9 frontaal (assen, raamhoogtes, pui, lijsten, klokgevel), 11 schuin (assen, portaal), 8 schuin (assen, deur links).
**Geschat:** alle daken en dakkapellen (hoogtes uit BAG), eave-hoogtes uit de foto geschaald (± 0,3 m), de verdeling van 11 links/rechts, achterkanten.

## Standpunten

```standpunten
1 foto:panden/noorderhaven-2/ref/c57210866.jpg campos=-409.0,5.3,-114.0 look=-401.0,6.0,-100.0 fov=50
2 foto:panden/noorderhaven-2/ref/c12442541.jpg campos=-422.0,5.3,-142.0 look=-433.0,6.5,-158.0 fov=55
```

## Rondes en kosten
Eerste vergelijking: 2 shots (referentielicht) — volgorde, breedtes en vormen kloppen; geen verbeterronde nodig voor de vorm. 
Kosten: ~4,3k driehoeken, 93 kB, +0 draw calls (geen nieuw materiaal); glb-coplanar 0,23 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- noordwand 11, 9, 7 vanaf het zuiden (overkant): `?campos=-422.0,5.3,-142.0&look=-433.0,6.5,-158.0&fov=55`
- zuidwand 8, 10, 12 vanaf het noorden (overkant): `?campos=-409.0,5.3,-114.0&look=-401.0,6.0,-100.0&fov=50`

## Straatdek
Ongewijzigd.
