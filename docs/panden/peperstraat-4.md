# Peperstraat, plak 4 (27, 29, 31, 33/35, 37/39 en het Pepergasthuis, Peperstraat 22)

Script `scripts/bake/peperstraat-4.mjs` (+ `peperstraatKit.mjs`) → `public/models/peperstraat-4.glb`: zeven gevelknopen (`pe27-voor`, `pe29-voor`, `pe31-voor`, `pe33-voor`, `pe37-voor` op de westwand; `pe22a-voor` en `pe22b-voor` op de oostwand, beide BAG 0014100010951589).
~7,2k driehoeken (letters ~1,1k), 136 kB, geen nieuwe materialen (ijzer voor de deurbanden), +0 draw calls; glb-coplanar 0,9 m² (poortje: deurkozijn/glas). BAG-id's waren nog niet gebakken (placements.json, scripts/bake, docs/panden gecontroleerd).
Rondes: 1 + 1 verbetering (poortje en eerste raam verplaatst naar de plek uit Mapillary 928079971259203; bekroning verkleind).

## Gezien vs geschat

| Knoop | BAG | Opschrift | Gevel |
|---|---|---|---|
| `pe22a-voor` | 0014100010951589 (Peperstraat 22 / Poelestraat 39d, Pepergasthuis) | geen (inscriptie "Gertruids Gasthuis" als ovaal zonder tekst) | **Poortje van 1640 met bekroning 1743, gezien frontaal** (Commons 1787445 'Poort van het Pepergasthuis', 2007-03-14, publiek domein): rode baksteen met zandstenen blokken en plint, baksteen rondboog, dubbele honingkleurige deur met zwarte smeedijzeren banden, vijf glas-in-loodvakjes, stenen kroonlijst, fries en krullenbekroning met ovaal. Maten geschaald op een deurbreedte van ~2,4 m (geschat, ±15 %); beeldhouwwerk (maskers, consoles, tekst, krullen) vereenvoudigd. Wit gepleisterde muur er omheen en rood pannendak: Mapillary 928079971259203 (2018-09-04). **Plaats langs de gevel (± 2 m) geschat** (de Mapillary-pose ligt 6–9 m naast; volgorde poortje → raamwand klopt met de foto) |
| `pe22b-voor` | idem (de lange westgevel, 36,5 m) | geen | **Schuin gezien**: wit gepleisterd, groot vierkant raam met donkere roeden, rood pannendak (Mapillary 928079971259203). Raamverdeling (elke 6,6 m), gooten dakhoogte **geschat** |
| `pe29-voor` | 0014100010906611 (29, 29a-d) | Copas (OSM 2026-03, nachtclub; ook op de foto van 2018) | **Schuin gezien** (Mapillary 928079971259203 / 1607948659396688, schaduw): donkerrode baksteen, onderpui van donker houtwerk met crème panelen. Baksteenkleur `#7b6260` gemeten in schaduw en teruggerekend (`hexUitFoto(…, LICHT.schaduw)`, geschat); aantal lagen (4) en assen (3) geschat |
| `pe31-voor` | 0014100010913562 (31, 31a) | Sunny Beach (OSM 2026-08: `disused`) → naambord niet nagebouwd | **Schuin gezien** (Mapillary 1607948659396688): donkerblauw geschilderde baksteen met twee hoge boogramen en een deur, turkooisgroene band, wit erboven. Navy `#41444b` gemeten (schaduw, geschat); wit geschat (`#e8e6df`: schaduwmeting clipt); bovenlagen geschat |
| `pe33-voor` | 0014100010916213 (33, 35, 35a-d; 1899) | geen | **Deels gezien** (alleen de eerste meters, Mapillary 1607948659396688): wit geschilderde baksteen, twee turkooisgroene banden, donkerblauwe plint, affiche Sunny Beach (niet nagebouwd). Indeling, ramen en top geschat |
| `pe27-voor` | 0014100010913561 (27; RCE 18663, 1750) | Pitchers Bar (OSM 2026-03) | **Geheel geschat** (geen beeld): gepleisterde lijstgevel, zwarte clubpui |
| `pe37-voor` | 0014100010948968 (37, 39, 39a; 1954; Kleine Peperstraat 12-aa/14) | geen | **Geheel geschat**: lage baksteenbouw met donkere pui; BAG-hoogte 6,2 m |

Niet gebakken: de achterzijden aan de Kleine Peperstraat en de binnenplaats van het Pepergasthuis (Commons 105602447/453/461, 1510-372..374, tonen alleen de binnenplaats, geen straatgevel). Kleine Peperstraat 12-aa en 14 zijn niet gebakken. Het poortje zit niet op BAG 956007 (Peperstraat 20, plak 3) maar op 951589.

## Standpunten / spawn-URL's (poort 5173; voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- poortje frontaal `?campos=307.35,3.2,227.15&look=312.55,3.2,225.35&fov=63`; 22b `?campos=310.0,1.7,239.5&look=316.7,2.5,237.2&fov=60`; straat noord → zuid `?campos=307.0,1.7,224.0&look=313.0,4.0,246.0&fov=75`
- 27 `?campos=305.8,1.7,216.1&look=301.0,4.5,217.7&fov=60`; 29 `?campos=310.8,1.7,227.6&look=305.1,7,229.6&fov=60`; 31 `?campos=313.5,1.7,235.8&look=307.9,5,237.8&fov=60`; 33 `?campos=317.9,1.7,246.7&look=311.1,5,248.5&fov=60`; 37 `?campos=319.8,1.7,257.6&look=314.0,4,259.2&fov=60`

## Bronnen

Beelden alleen in `.cache/panden/pp4-brug2/ref/` (niet in git, niet in het spel): Wikimedia Commons 1787445 (publiek domein, PD-user); Mapillary 928079971259203 en 1607948659396688 (CC BY-SA 4.0, 2018-09-04). Namen: OSM 2026-03/08.

```standpunten
1 foto:panden/pp4-brug2/ref/c1787445-43.jpg campos=307.35,3.2,227.15 look=312.55,3.2,225.35 fov=63
2 mapillary:928079971259203 h=1.6
3 mapillary:1607948659396688 h=1.6
```

## Herijking schaduwmuren (2026-12-26, fix-herijk)
pe29 (#7b6260) en pe31 (#41444b) blijven staan, **geschat (oude schaduwregel)**: geen meetvakken genoteerd en geen wit kozijn in dezelfde schaduw vastgelegd; niet opnieuw te meten.
