# Oosterstraat, plak 7 (hoek Grote Markt): nr. 5, 3 (westwand) en 2/4 (hoek Poelestraat 1), 6, 8, 10 (oostwand)

Script `scripts/bake/oosterstraat-7.mjs` (hulpjes `scripts/bake/huisKit.mjs`, nieuw: optie `zones` = twee gevelkleuren in één gevel) → `public/models/oosterstraat-7.glb`: acht gevelknopen
(`o10-voor`, `o8-voor`, `o6-voor`, `o2-voor`, `o2-hoek`, `o2-poele`, `o5-voor`, `o3-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`; alleen `docs/straatref/oosterstraat.md` en `poelestraat.md` noemen ze).
Oostwand (kijkt naar het westen, links = noord): 2/4 → 6 → 8 → 10 (10 grenst aan 12 uit plak 6). Westwand (kijkt naar het oosten, links = zuid): 5 → 3 (3 ligt noordelijk, richting de Grote Markt).
Niet gebakken: Oosterstraat 1a / Dönerix (het pand tussen 3 en de Grote Markt-hoek, ander BAG-id, niet in deze plak).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `o10-voor` | 0014100010944500 (10, 10a; gem. monument 1915) | crème gepleisterd, drie smalle assen, getrapte witte kroonlijst, witte pui met rolluik; Konbu Streetfood | 5,90 m | Mapillary 214099686948723 (schuin, van ver) |
| `o8-voor` | 0014100010944499 (8; gem. monument) | donkerbruine baksteen met witte raamomlijstingen, lichtgrijze betonband, glazen pui met stalen kozijnen; Hartendief | 8,33 m | Mapillary 139673984854981, 3488328297935001, 1584401178422874 (schuin) |
| `o6-voor` | 0014100010920604 (6; gem. monument) | grijsgeschilderde baksteen, zwarte kozijnen, lichtgrijze stenen pui, stalen rolluik; Optiek Magnifiek | 6,02 m | Mapillary 245049267376865, 952326142182398 (schuin) |
| `o2-voor` | 0014100010934706 (Poelestraat 1, 3a; Oosterstraat 2) | Oosterstraatgevel: rood-bruine baksteen (noordstuk) en gele baksteen met groene/crème siermetselwerkbanden (zuidstuk), ronde en getoogde ramen, consoles onder de kroonlijst, donkere plint met witte spaarvelden en Pearle-reclame | 17,20 m | Commons 'Oosterstraat 2-4 - Poelestraat 1.jpg' (schuin), Mapillary 137479971752932 |
| `o2-hoek` | idem | hoekvlak met toren: erker op witte kraagstenen, balkonnetje, drie raamlagen, halsgevel-top | 2,30 m | idem |
| `o2-poele` | idem | Poelestraatgevel (kort stuk), baksteen met plint en witte spaarvelden | 5,50 m | alleen schuin op de hoek gezien: geschat |
| `o5-voor` | 0014100010916216 (5; gem. monument 1915) | wit gepleisterd met bossage, drie assen, rode zonneschermen, kroonlijst en dakkapel, pui met bord HASRET | 5,19 m | Commons 'Groningen - Oosterstraat 5.jpg' (frontaal) |
| `o3-voor` | 0014100010906603 (1b-1e, 3; gem. monument) | beige gepleisterd, twee lagen met drie hoge ramen en glas-in-lood bovenlichten, brede overstekende kroonlijst, bruine houten pui; Gustatio | 6,33 m | Commons 'Oosterstraat 1-1f.jpg' (frontaal) |

### Namen
Gustatio (Ristorante Italiano) staat op het raam van nr. 3 (Commons 2017); Hasret (Pizza Hasret / Döner Kebap Huis) op nr. 5 (Commons 2017); Optiek Magnifiek op het bord van nr. 6 (Mapillary 2020, OSM); Hartendief (rood hartbord) op nr. 8 (Mapillary 2020, OSM); Konbu Streetfood op nr. 10 (OSM, **geschat**: geen foto van het bord); Pearle Opticiens aan de hoek (Commons 2017 en Mapillary 2020: turquoise, **niet** het marineblauw van `brandStyles` — foto gevolgd). Het Hartendief-bord (rood met wit hart, rond) is een eenvoudig schijfje.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Oosterstraat 1-1f.jpg (2017-02-12, CC BY-SA 4.0), File:Oosterstraat 2-4 - Poelestraat 1.jpg (2017-02-12, CC BY-SA 4.0), File:Groningen - Oosterstraat 5.jpg (2017-06-04, CC BY-SA 4.0); alleen gekeken: Splitsing Poelestraat-Oosterstraat Groningen 1510-309.jpg (2015, CC BY-SA 4.0).
Mapillary (CC BY-SA 4.0, token uit `.env.local`): 214099686948723, 245049267376865, 139673984854981, 1584401178422874, 3488328297935001, 952326142182398, 1161818887622936, 1140171913121928, 803130310634638, 137479971752932.
Geen Street View. BAG voor breedtes en footprint, OSM voor namen.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <neutraal vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **hex in script** |
|---|---|---|---|---|---|
| 10 pleister | Mapillary 214099686948723 (2048×1536) | 1260,220,20,40 | bewolkt/schaduw | 1300,518,60,16 (witte lijst boven pui nr. 12) | **#bab5a4** (controlevak 1250,300,25,30: #cccab8; ander wb 1366,200,12,60: #b5b6a9) |
| 8 baksteen | Mapillary 139673984854981 | 1823,130,40,170 | bewolkt | 1870,60,20,200 (wit kozijn) | **#8a7974** (tweede vak 1993,20,50,200: #887b79; wb 1743,150,12,230: idem) |
| 8 betonband | idem | 1748,420,280,130 | bewolkt | 1870,60,20,200 | **#a9a8a6** |
| 6 grijze baksteen | Mapillary 245049267376865 | 1800,50,45,190 | bewolkt | 1650,610,150,18 (wit kozijn pui) | **#76787a** (wb 1650,620,12,150: #75787c) |
| 6 pui-natuursteen | idem | 1590,420,160,120 | bewolkt | 1650,610,150,18 | **#acaaaa** |
| 5 pleister | Commons Oosterstraat 5 (1920×3413) | 450,1475,860,90 | bewolkt | 717,300,16,180 (wit kozijn dakkapel) | **#e9e3de** (controle wb 430,1442,220,14 sluitlijst: #e4e3e9) |
| 5 letters HASRET / zonnescherm | idem | 424,2312,33,86 / 400,1665,260,80 | bewolkt | geen | **#bb5b43** / **#6e4d44** |
| 3 pleister | Commons Oosterstraat 1-1f (1920×1920) | 600,690,380,70 + 490,680,55,210 + 350,720,60,60 | `--zon` | geen (geen neutraal vak in hetzelfde licht) | **#75725c** (alle drie binnen 3 hex) |
| 3 kozijn / pui | idem | 328,830,18,320 / 190,1300,50,380 | `--zon` | geen | **#a39b78** / **#3b2b23** |
| 2 rood-bruin (noord) | Commons Oosterstraat 2-4 (1920×2485) | 777,1219,61,140 + 1003,1402,55,98 | bewolkt/schaduw | 365,1630,410,55 (witte kraagstenen, schaduw) | **#a6967a** (tweede vak #a79879) |
| 2 toren | idem | 508,742,50,170 | schaduw | idem | **#94816c** |
| 2 geel (zuid) | idem | 1640,1700,40,40 + 1500,1600,50,60 | `--zon` | 830,1830,120,90 (witte spaarvelden, zon) | **#d4bc7f** (eerste vak #d1ba80; met wb op de kraagstenen #c8bd80) |
| 2 plint / Pearle / spaarvelden / erkerkozijn | idem | 1010,1810,120,90 / 835,1965,90,60 / 830,1830,120,90 / 665,1195,14,330 | bewolkt | geen | **#7c7472** / **#83bdd1** / **#ebeff9** / **#a88c77** |
De Commons-foto van 2-4 is een HDR-opname met lila lucht; daarom wb op wit waar dat in hetzelfde licht lag. Een eerste wb-poging op 5 en bij Noorderhaven 7 met een kozijn in de schaduw gaf perzikkleur en is verworpen (zie rapport).
Geschat (niet gemeten): kozijnkleuren van 5 (donkerrood), 10, 6 (zwart), borden Konbu Streetfood / Optiek Magnifiek / Hartendief, daken, rolluiken, glas.

## Gezien vs geschat
**Gezien:** 5 en 3 frontaal (assen, raamhoogtes, lijsten, pui, bord); de hoek en de Oosterstraatgevel van 2/4 schuin (rood-bruin noordstuk, gele baksteen zuidstuk, toren met erker); 6 en 8 schuin op twee plekken (kleur, aantal lagen, pui).
**Geschat:** 10 (alleen van ver en schuin: assen, lagen, pui), assen en hoogtes van 6 en 8, de zuidhelft van 2/4 (zeven assen, twee raamlagen), de Poelestraatgevel van de hoek, alle daken en achterkanten, hoogtes van de toren (± 15,4 m; BAG-hoogte 13,4 m is de mediaan).

## Standpunten

```standpunten
1 mapillary:245049267376865
2 mapillary:139673984854981
3 mapillary:214099686948723
```

## Rondes en kosten
Eerste vergelijking: 3 shots (referentielicht), daarna één verbeterronde met 3 shots (awnings van 5 leken baksteen → ander materiaal; letters HASRET overlapten de etalage; erkerruit coplanair met de erkerwand; gevelkleuren van de hoek herijkt met wb). Verdere afwijkingen in vorm: de vensterverdeling van 10 en 6 is niet te verifiëren.
Kosten: ~10,1k driehoeken (letters/neon 3,7k), 190 kB, +0 draw calls (geen nieuw materiaal); glb-coplanar 0,63 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- oostwand 6, 8 vanaf de overkant: `?campos=176.5,2.4,148.0&look=186.0,5.0,152.5&fov=60`
- westwand 5 en 3: `?campos=177.0,2.4,142.0&look=165.0,6.0,137.0&fov=60`
- hoek 2/4 vanaf het noordwesten: `?campos=168.5,2.4,121.0&look=179.0,9.0,131.0&fov=45`
- Oosterstraatgevel 2/4 en 6 van dichtbij: `?campos=172.5,2.4,136.0&look=180.0,7.0,138.0&fov=62`
- 8 en 10 vanaf het zuidwesten: `?campos=181.0,2.4,160.0&look=188.0,6.0,153.0&fov=50`

## Straatdek
Ongewijzigd.
