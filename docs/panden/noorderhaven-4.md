# Noorderhaven, plak 4: nr. 17, 19/21 (Pakhuis Engeland), 23 (noordwand) en 22a, 30(?), 32 (zuidwand)

Script `scripts/bake/noorderhaven-4.mjs` (hulpjes `scripts/bake/huisKit.mjs`, `merk.mjs`) → `public/models/noorderhaven-4.glb`: zes gevelknopen
(`nh17-voor`, `nh22a-voor`, `nh19-voor`, `nh23-voor`, `nh30-voor`, `nh32-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Noordwand (oneven, gevels kijken naar het zuiden/water; links = west): 23 → 19/21 → 17 (17 ligt het oostelijkst, grenst aan 15 uit plak 3). Zuidwand (even, gevels kijken naar het noorden; links = oost): 22a → 30 → 32 (32 ligt het westelijkst).
Grachtpanden aan het water: de camera staat bij de beoordeling op de overkant.

**BAG 0014100010944628 (adres onbekend in de plak):** geen verblijfsobject in de BAG-cache en geen OSM-adres; ligt direct oostelijk naast nr. 32 (zelfde gevellijn, bouwjaar 1896, hoogte 12,18 m tegenover 12,08 m) en westelijk van de plek van nr. 28. Aangeduid als `nh30-voor` (30, **onbevestigd**; kan 28 zijn). Er is geen foto van dit pand gevonden: de gevel is **geheel geschat** als zusterpand van nr. 32 (andere asverdeling). Bij twijfel liever weghalen dan houden.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh17-voor` | 0014100010932217 (17-1…17-4; 1930) | laag pand, rode baksteen, brede witte deuromlijsting met rijk bovenlicht en zwarte deur links, twee hoge ramen, witte kroonlijst met tandlijst en wit paneelparapet | 6,80 m | Commons 'Groningen Noorderhaven 15-17.jpg' (schuin) |
| `nh22a-voor` | 0014100010928139 (22a; 1650) | donkere baksteen met witte vensteromlijsting, drie lagen, smalle boogramen beneden, trapgevel | 5,56 m | deels gezien: buurpand op de Commons-foto's van nr. 20 en 24-24a; assen/ramen geschat |
| `nh19-voor` | 0014100010911031 (19-1…19-9, 21; gem. monument, Pakhuis Engeland) | rode baksteen, links blok van vier lagen met boogramen en donkere luiken, ocher tandlijst, schilddakje met dakkapellen, rechts toren met vier smalle ramen, bord ENGELAND en garagepoort, grijs gegolfd dakopbouwtje | 15,25 m | Commons '111120 Noorderhaven 19-21 (Pakhuis Engeland)' (frontaal) |
| `nh23-voor` | 0014100010942282 (23; rijksmonument 18593, 1729) | rode baksteen met witte omlijsting, twee lagen hoge ramen, steenbogen, kroonlijst, leien dak met dakkapel; alleen de westelijke ±4,5 assen (de deur zit op de buurkavel BAG 0014100010904037) | 9,62 m | Commons 'Groningen Noorderhaven 23-25.JPG' (schuin), Mapillary 190514996264684 (2020-03-19) |
| `nh30-voor` | 0014100010944628 (adres onbekend, 1896) | rode baksteen met witte banden, drie lagen, deur links | 6,91 m | **geen foto**: zusterpand van 32, geschat |
| `nh32-voor` | 0014100010914005 (32; 1896) | rode baksteen met witte banden, blauwgrijze plint, twee grote ramen (beneden boogvenster), donkerblauwe kozijnen | 6,96 m | Commons 'Groningen Noorderhaven 34.jpg' (alleen de linkerbuur, deels) |

Opschrift: **ENGELAND** (witte bord, zwarte letters, zoals op de foto van 2011) met `merkBord`; het bord staat ook zo op de Mapillary-opnamen. Verder geen opschriften.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:111120 Noorderhaven 19-21 (Pakhuis Engeland) Groningen NL.jpg (2011-11-20, CC BY-SA 3.0), File:Groningen Noorderhaven 23-25.JPG (2010-10-30, CC BY-SA 3.0 nl), File:Groningen Noorderhaven 34.jpg (2010-09-30, CC BY-SA 3.0 nl), File:Groningen Noorderhaven 36.jpg en File:Groningen - Noorderhaven 38.jpg (2017, CC BY-SA 4.0; alleen buurpanden bekeken), File:Noorderhaven, Groningen.jpg (nachtpanorama, alleen oriëntatie), File:Groningen Noorderhaven 15-17.jpg, File:Groningen - Noorderhaven 20.jpg, File:Groningen - Noorderhaven 24-24a.jpg (zie plak 3).
Let op: Commons 'Noorderhaven 32.JPG' (Marion Golsteijn, 2013) is **Harlingen** (categorie gecontroleerd) en is niet gebruikt.
Mapillary: 190514996264684 en 296273718898936 (2020-03-19/06-08, beeld vanaf de straat langs de noordwand); geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <neutraal vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **hex in script** |
|---|---|---|---|---|---|
| 19 baksteen (toren) | Commons Pakhuis Engeland (1920×2880) | 1230,995,200,700 | `--zon` | **1215,1843,23,70** (wit bord ENGELAND in dezelfde, lage avondzon; raw #ede4c5, warm door de zon) | **#915f5c** (zonder wb #925f53; blokwand 240,1230,52,690 met wb #87544f / zonder #885348) |
| 19 tandlijst / dakpan / luiken / opbouw / garage | idem | 440,960,500,12 / 1120,1000,40,100 / 394,1200,66,190 / 576,480,150,365 / 1290,2000,250,200 | `--zon` | idem (opbouw: zonder wb) | **#d6b478** / **#674337** / **#3a3b3e** / **#cad0d6** / **#3c3536** |
| 19 wit bord | idem | 1250,1832,420,16 | `--zon` + wb | idem | geklipt (#ffffff): gebruikt **#f2f2f2** |
| 23 baksteen | Commons 23-25 (1920×1440) | 624,288,38,350 | bewolkt | **475,250,17,390** (wit kozijn, neutraal: #c7c6c6, wb-factoren 0,99/1,00/1,00) | **#77584c** (Mapillary 190514996264684, vak 1838,880,70,50 met wb 1903,400,27,380: #735e55) |
| 23 kozijn / dak | Mapillary 190514996264684 / Commons 23-25 | 1703,620,10,220 (wb) / 624,24,360,96 | bewolkt | idem | **#c9c8c5** / **#86898e** |
| 17 baksteen | Commons 15-17 (1920×1440) | 883,653,115,500 | bewolkt | geen (geen neutraal vak) | **#8a7168** (geschat) |
| 17 wit / deur / dak | idem | 300,420,300,90 / 250,950,120,200 / 500,60,250,100 | bewolkt | geen | **#a6a49f** (schaduw, geschat) / **#2c3234** / **#606068** |
| 22a baksteen | Commons Noorderhaven 20 (rechterbuur) | 1558,835,149,298 | bewolkt | geen | **#56493a** (24-24a: 19,1175,56,250: #513f34) |
| 32 baksteen | Commons 34 (linkerbuur, 1920×1440) | 115,776,96,131 (tussen de banden) | bewolkt | geen (foto neutraal: witte band #cbc7c0) | **#826d6a** (106,1037,96,106: #7c6663) |
| 32 band / plint | idem | 135,935,70,25 / 0,1170,500,90 | bewolkt | geen | **#cbc7c0** / **#7d8893** |
| 30 baksteen | — | geen foto | — | — | **#826d6a** (= nr. 32, **geschat**) |
Engeland: onder wb wordt de baksteen paarsrozer dan op het oog in de avondzon; de wb gebruikt een wit vlak in dezelfde zon (zelfde oriëntatie als de muur), het rood blijft rood (tint 31° i.p.v. 38°, chroma gelijk). Zonder wb is #925f53; niet op het oog bijgesteld.
Geschat (niet gemeten): kozijnkleuren (marine van 30/32 #2d3a52, wit #e8e6dd bij 22a/23-buur), daken van 22a/30/32, luikopbouw van de opbouw, ijzerwerk, deklijsten.

## Gezien vs geschat
**Gezien:** 19 frontaal (assen, raamhoogtes, luiken, tandlijst, toren, bord, opbouw), 17 en 23 schuin (assen, deur/portaal, raamhoogtes), 32 alleen de rechter vijf meter (banden, boogvenster, plint).
**Geschat:** 22a (assen en trapgevel), 30 (alles), 32 (deur, asverdeling links), alle daken en dakkapellen (hoogtes uit BAG; de toren en opbouw van 19 steken boven de BAG-hoogte uit), 23: aantal assen binnen de 9,6 m (deur en rest van het huis staan op BAG 0014100010904037, niet gebakken).

## Standpunten

```standpunten
1 foto:panden/noorderhaven-4/ref/c17465362.jpg campos=-455.0,5.3,-116.0 look=-468.0,7.0,-140.0 fov=55
2 foto:panden/noorderhaven-4/ref/c11918469.jpg campos=-478.0,5.3,-110.0 look=-488.0,6.5,-130.0 fov=50
3 foto:panden/noorderhaven-3/ref/c57211222.jpg campos=-440.4,5.3,-102.8 look=-429.0,6.5,-84.0 fov=50
4 foto:panden/noorderhaven-4/ref/c11640693.jpg campos=-482.7,5.3,-92.4 look=-467.0,6.5,-74.0 fov=52
```

## Rondes en kosten
Ronde 1: 4 standpunten (referentielicht, overkant), geen verbeterronde voor de vorm nodig (volgorde, breedtes en vormen kloppen; de grootste afwijking is de kleur van Engeland, zie boven).
Kosten: ~6,4k driehoeken (letters ~0,4k), 118 kB, +0 draw calls (`neon` voor de letters bestond al); glb-coplanar 0,06 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Pakhuis Engeland (19/21) en 17 vanaf het zuiden (overkant): `?campos=-455.0,5.3,-116.0&look=-468.0,7.0,-140.0&fov=55`
- 23 vanaf het zuiden: `?campos=-478.0,5.3,-110.0&look=-488.0,6.5,-130.0&fov=50`
- 22a (naast 20) vanaf het noorden: `?campos=-440.4,5.3,-102.8&look=-429.0,6.5,-84.0&fov=50`
- 30 en 32 vanaf het noorden: `?campos=-482.7,5.3,-92.4&look=-467.0,6.5,-74.0&fov=52`

## Straatdek
Ongewijzigd.
