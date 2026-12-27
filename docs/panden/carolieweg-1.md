# Carolieweg, plak 1: nr. 33 (hoek Oosterstraat), Oosterstraat 55 (hoek) en Carolieweg 31

```standpunten
1 foto:panden/carolieweg-1/ref/c33-43.jpg campos=252.5,1.7,300.5 look=252.5,5.5,314.5 fov=52
2 foto:panden/carolieweg-1/ref/o55c-43.jpg campos=257.5,1.7,306.5 look=243.5,5.5,311.0 fov=42
3 foto:panden/carolieweg-1/ref/c31-43.jpg campos=233.0,1.6,320.2 look=240.0,4.8,322.0 fov=64
```

Script `scripts/bake/carolieweg-1.mjs` (hulpjes `huisKit.mjs`) → `public/models/carolieweg-1.glb`: zes gevelknopen op drie BAG-panden. Gecontroleerd: geen van de zes plak-BAG-id's stond in `placements.json` of een bakscript. **Niet gebakken (geen bruikbare foto):** Carolieweg 32 (0014100010955991), 30 (0014100010906598) en 29 (0014100010913532): Carolieweg is autovrij en Mapillary heeft er geen beelden (alleen opnamen vanaf de Oosterstraat); op Commons staan alleen de RCE-overzichten uit 1980 (zwart-wit) en foto's van 31 en 33.
Straatindeling: Carolieweg loopt van de Oosterstraat naar het zuidwesten; noordrij (gevels kijken naar het zuidzuidoosten): 55 (hoek), 32, 30, 913531, 24/26; zuidrij (gevels kijken naar het noordnoordwesten): 33 (hoek), 31, 29, 27, 25, 23.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `c33-oost` | 0014100010916224 (Carolieweg 33; 1907; rijksmonument 485487) | Oosterstraatgevel: crème pilasters, drie boogramen op oranje baksteen, grijze plint, drie lagen grijsbeige baksteen | 7,52 m | Commons 'Groningen Carolieweg 33.JPG' (2010-10-09) |
| `c33-hoek` | idem | hoekschuine met erker | 2,06 m | idem |
| `c33-caro` | idem | Carolieweggevel: winkelpui met lint van ramen en boograam, twee assen op de lagen | 10,77 m | idem |
| `o55-oost` | 0014100010948967 (Oosterstraat 55; 1650 verbouwd) | witgepleisterd, vier rondboogramen, bordeaux fries, winkelpui met zwart marmeren pijlers | 6,77 m | Commons 'LG-Groningen- Oosterstraat 55 - 2.JPG' (2013-09-08) |
| `o55-caro` | idem | Carolieweggevel: drie smalle rondboogramen links, pui | 9,27 m | idem (schuin) |
| `c31-voor` | 0014100010909228 (Carolieweg 31; 1907) | twee traveeën, beigeroze baksteen met rode boogstrekken, witte onderpui met twee pauwenlunetten | 7,43 m | Commons 'Carolieweg 31-31a.jpg' (2017-02-12) |

Opschriften: niet gebouwd (De Kleine Kasteleine op 31 is van 2017; Kunst enZO op 55 van 2013: geen recentere foto, OSM niet nagelopen).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth 1920 = dichtstbijzijnde toegestane thumbmaat; 6 s pauze): File:Groningen Carolieweg 33.JPG (CC BY-SA 3.0 nl, 2010), File:Carolieweg 31-31a.jpg (CC BY-SA 4.0, 2017), File:20180914 Carolieweg 31 Groningen (detail1/2).jpg (CC BY-SA 4.0), File:LG-Groningen- Oosterstraat 55 - 1.JPG / - 2.JPG en File:Oosterstraat 55.jpg (CC BY-SA 3.0 nl), RCE-overzichten 20092172-76 en 20092217 (1980, zwart-wit, alleen oriëntatie). Mapillary: geen beeld van de Carolieweg zelf; 2018-09-04-opnamen vanaf de Oosterstraat alleen ter oriëntatie. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon]`)
| Pand | Foto | Meetvak | Modus | wb/wit-vak | **hex in script** |
|---|---|---|---|---|---|
| 33 baksteen boven | c33 (1920×1440, bewolkt) | 1010,260,90,120 en 1010,420,90,100 | bewolkt (fotogemiddelde) | geen (crème natuursteen, geen wit kozijn ≥ 8 px) | **#afa8a0** (gemiddelde #b3aba4/#aba49d; **geschat**) |
| 33 baksteen begane grond | idem | 1030,850,30,70 | bewolkt | geen | **#77533c** (**geschat**; zie vergelijking: op de foto oogt het oranje lichter) |
| 33 crème / plint | idem | 750,300,20,300 / 780,1230,200,10 | bewolkt | geen | **#c5c3bd** / **#464a50** (geschat) |
| 55 wit pleister | o55c (1920×2400, deels bewolkt) | 1493,977,44,67 | bewolkt | geen | **#a2a5a6** (geschat) |
| 55 fries / dakpan / marmer | idem | 999,466,222,28 / 999,289,111,67 / 460,1940,60,110 | bewolkt | geen | **#5e5252** / **#7b5c59** / **#2b2e2b** (geschat) |
| 31 baksteen | c31 (ProPhoto→sRGB, zon, blauwe lucht) | 1260,520,80,80 | `--zon` | geen (witte kozijnen/pilasters overbelicht: 49 %) | **#af8e7a** (zonfoto, geen wb; overbelicht wit = niet te gebruiken) |
| 31 wit onderwand / rood werk | idem | overbelicht | — | — | **#cfcac0** / **#5a1a2c** (**geschat**) |
Alles bewolkt = niet fotometrisch: noteer 'geschat'. Beoordeeld in het referentielicht (21-06 12:00).

## Gezien vs geschat
**Gezien:** 33 beide hoofdgevels frontaal-schuin (assen, ramen, pui, balustrade), 55 Oosterstraatgevel (vier assen), 31 frontaal-schuin (pui, lunetten, bovenramen).
**Geschat:** verdiepingshoogtes (uit de BAG-breedtes, 10-20 % perspectiefcorrectie), hoekschuine 33 (erker iets breder op de foto dan de BAG-schuine), 55 Carolieweggevel voorbij de drie smalle ramen en het dak, daken van alles, kleuren (zie tabel).

## Rondes en kosten
Ronde 1: 3 standpunten; verbeterronde 2 (hoekpilasters als afdekking van de naad tussen de knopen, grotere ramen 33, camera van standpunt 3 verplaatst). Kosten: ~5,6k driehoeken, 107 kB, +0 draw calls.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 33 vanaf de Oosterstraat: `?campos=252.5,1.7,300.5&look=252.5,5.5,314.5&fov=52`
- 55 vanaf de Oosterstraat: `?campos=257.5,1.7,306.5&look=243.5,5.5,311.0&fov=42`
- 31 vanaf de straat: `?campos=233.0,1.6,320.2&look=240.0,4.8,322.0&fov=64`

## Straatdek
Ongewijzigd.
