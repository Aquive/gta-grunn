# Noorderhaven, plak 3: nr. 14, 16a, 16/18, 20 (zuidwand) en 13, 15 (noordwand)

Script `scripts/bake/noorderhaven-3.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/noorderhaven-3.glb`: zes gevelknopen
(`nh14-voor`, `nh16a-voor`, `nh16-voor`, `nh20-voor`, `nh13-voor`, `nh15-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Zuidwand (even, gevels kijken naar het noorden/water; links = oost): 14 → 16a → 16/18 → 20 (20 ligt het westelijkst). Noordwand (oneven, gevels kijken naar het zuiden; links = west): 15 → 13 (13 grenst aan nr. 11 uit plak 2; nr. 17 staat in plak 4).
Grachtpanden aan het water: de camera staat bij de beoordeling op de overkant.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh14-voor` | 0014100010949381 (14; gem. monument 1632) | bruinoranje baksteen, drie assen, witte omlijsting, deur links, grijze plint, witte kroonlijst met zwarte krullen, dakkapel | 4,63 m | Commons 'Groningen - Noorderhaven 14.jpg' (frontaal) |
| `nh16a-voor` | 0014100010907032 (16a; 1915) | smal grijsbruin baksteenpand, houten deur links, drie lagen, donkere deklijst | 4,44 m | alleen oostelijke 1,6 m gezien (rechterbuur op de foto van nr. 14); rest geschat |
| `nh16-voor` | 0014100010942188 (16, 18; 1915) | smal grijsbruin baksteenpand, drie lagen, donkere deklijst | 4,48 m | alleen westelijke ±1,3 m gezien (linkerbuur op de foto van nr. 20); rest geschat |
| `nh20-voor` | 0014100010913983 (20, 20a, 20b; gem. monument, eclecticisme) | wit gepleisterd met blokvoegen, drie lagen, boogvensters met ocherkleurige omlijsting, dubbele zwarte deur op hoge stoep, kelderramen, ocherkleurige kroonlijst | 6,83 m | Commons 'Groningen - Noorderhaven 20.jpg' (frontaal) |
| `nh13-voor` | 0014100010956534 (13; rijksmonument 18590, 1650) | rode baksteen, drie assen boven, crème deur links, etalage rechts, crème kroonlijst | 7,20 m | Commons '20110217 Noorderhaven 11-13' (schuin) + 'Groningen Noorderhaven 13.jpg' (2010, vorm) |
| `nh15-voor` | 0014100010946463 (15; rijksmonument 18591, 1750) | rode baksteen, verhoogd linkerdeel met twee hoge ramen en balustrade, witte portaaldeur met waaier, twee ramen rechts, laag rechterdeel | 7,47 m | Commons 'Groningen Noorderhaven 15-17.jpg' (schuin ±35°) |

Geen opschriften geplaatst: de winkel in nr. 13 (foto 2010 'Frits Kuiper') is niet bevestigd als huidige zaak.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Groningen - Noorderhaven 14.jpg (2017-03-11, CC BY-SA 4.0), File:Groningen - Noorderhaven 20.jpg (2017-03-11, CC BY-SA 4.0), File:Groningen - Noorderhaven 24-24a.jpg (2017-03-11, CC BY-SA 4.0; alleen buur van 22a bekeken), File:Groningen Noorderhaven 15-17.jpg (2010-09-29, CC BY-SA 3.0 nl), File:Groningen Noorderhaven 13.jpg (2010-09-29, CC BY-SA 3.0 nl), File:20110217 Noorderhaven 11-13 Groningen NL.jpg (cache plak 2; 2011-02-17, CC BY-SA 3.0); alleen vorm: File:Noorderhaven 16 zuidzijde Groningen pand graanhandel (1912) (Groninger Archieven, publiek domein; toont het gesloopte voorgaande pand).
Let op: Commons 'Noorderhaven 13/16/32.JPG' (Marion Golsteijn, 2013) zijn **Harlingen** (categorie gecontroleerd) en zijn niet gebruikt.
Mapillary: geen dekking aan de zuidwand (alleen opnames vanaf de noordwand); geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <neutraal vak>]`)
Alle vakken in pixels van de 1600/1920-px Commons-foto's. Waar geen neutraal vak in hetzelfde licht te vinden was (crème lijsten, lantaarnpaal die de lucht spiegelt) is **geen wb** gebruikt en staat de hex als **geschat** (bewolkt = fotogemiddelde).
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 14 baksteen | Commons Noorderhaven 14 (1920×2880) | 557,1632,326,73 | bewolkt | geen: kroonlijst 830,810,500,120 raw #c0c0b4 = crème, niet neutraal; met wb #86776c (±gelijk) | **#867865** (controle 1037,1632,365,73: #84745f; 1066,1939,96,307: #81725f) |
| 14 plint / kozijn dakkapel / dak / deur | idem | 700,2330,300,60 / 762,307,19,422 / 461,634,230,77 / 490,2093,190,365 | bewolkt | geen | **#8d909a** / **#5f677f** / **#8a8980** / **#2a2c2d** |
| 16a baksteen / deur | idem (rechterbuur) | 1552,290,140,1500 / 1560,2060,150,230 | bewolkt | geen | **#7b746a** (controle 1552,1700,140,150: #7c7571) / **#7b6c66** |
| 16/18 baksteen | Commons Noorderhaven 20 (1920×2400; linkerbuur) | 120,700,105,200 | bewolkt | geen (tweede vak 120,1100,105,200 raakte een bord, verworpen) | **#8a8681** |
| 20 pleister | Commons Noorderhaven 20 | 1255,1000,80,450 | bewolkt | geen: lantaarnpaal 1785,1000,25,500 meet blauw (#8a92b1) | **#e5e8ec** (240,900,70,300: #f0f2f5, bijna wit: licht overbelicht → **geschat**) |
| 20 omlijsting / deur / dak | idem | 322,850,26,280 / 270,1470,110,330 / 620,240,340,40 | bewolkt | geen | **#d2ceb1** / **#1d1f22** / **#9fa3b3** (dak spiegelt de lucht) |
| 13 baksteen | Commons 20110217 Noorderhaven 11-13 (1920×1920) | 695,900,86,290 | `--zon` | geen (crème lijsten) | **#685955** (700,1290,96,290: #5a4f4d, deels schaduw) |
| 13 kroonlijst / deurpilaster / dak | idem | 420,780,330,70 / 205,1400,30,300 / 680,520,150,60 | `--zon` | geen | **#9d8d81** / **#65655a** / **#494f5a** |
| 15 baksteen | Commons 15-17 (1920×1440) | 550,150,100,120 | bewolkt | geen | **#9c877d** (17-wand 883,653,115,500: #8a7168; 15-rechter 1478,634,115,442: #968785) |
| 15 wit / deur / dak | idem | 300,420,300,90 / 250,950,120,200 / 500,60,250,100 | bewolkt | geen | **#a6a49f** (schaduw: geschat) / **#2c3234** / **#606068** |
Geschat (niet gemeten): witte/crème kozijnen van 16a, 16/18 (#e8e6dd), donkere deklijsten en daken van 16a/16/18, plint van nr. 20 (#6c7077), etalageglas, ijzerwerk.
De foto's tonen de baksteen oranjer en verzadigder dan de gemeten hexen (voegen/HDR); zoals afgesproken niet op het oog bijgesteld.

## Gezien vs geschat
**Gezien:** 14 en 20 frontaal (assen, raamhoogtes, deur, lijsten, dakkapel), 13 en 15 schuin (assen, deur, etalage, verhoogd blok), 16a (oostelijke 1,6 m) en 16/18 (westelijke 1,3 m) als buurpanden.
**Geschat:** alle daken en dakkapellen buiten 14 (hoogtes uit BAG), 16a/16/18 grotendeels (tweede as, ramen, banden), de plaats van het verhoogde blok van 15 (ligt in werkelijkheid op de grens met nr. 17), eave-hoogtes ± 0,3 m, achterkanten.
BAG-hoogte van nr. 13 (5,41 m) en 14 (8,58 m) wijkt af van de foto's (twee/drie lagen): het model volgt de foto, `fitShells` houdt de BAG-schil eronder.

## Standpunten

```standpunten
1 foto:panden/noorderhaven-3/ref/c57210968.jpg campos=-428.0,5.3,-108.0 look=-415.0,6.5,-90.0 fov=55
2 foto:panden/noorderhaven-3/ref/c15111255.jpg campos=-440.0,5.3,-134.0 look=-452.0,5.5,-152.0 fov=50
```

## Rondes en kosten
Ronde 1: 2 standpunten (referentielicht, overkant); verbeterronde voor de vorm: dak van nr. 15 liep als streep langs de gevel (roofBack op 4,7 m over het verhoogde deel) → twee dakvlakken per zone; 1 extra shot (standpunt 2). Totaal 3 shots.
Kosten: ~4,0k driehoeken, 94 kB, +0 draw calls (geen nieuw materiaal); glb-coplanar 1,0 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- zuidwand 14, 16a, 16/18, 20 vanaf het noorden (overkant): `?campos=-428.0,5.3,-108.0&look=-415.0,6.5,-90.0&fov=55`
- noordwand 15, 13 vanaf het zuiden (overkant): `?campos=-440.0,5.3,-134.0&look=-452.0,5.5,-152.0&fov=50`

## Straatdek
Ongewijzigd.
