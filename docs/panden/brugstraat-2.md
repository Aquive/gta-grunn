# Brugstraat, plak 2 (12, 16, 14, 10 en 11, 13)

Script `scripts/bake/brugstraat-2.mjs` (+ `peperstraatKit.mjs`) → `public/models/brugstraat-2.glb`: zes gevelknopen (`bs12-voor`, `bs16-voor`, `bs14-voor`, `bs10-voor`, `bs11-voor`, `bs13-voor`).
~8,8k driehoeken (letters ~2,2k), 149 kB, geen nieuwe materialen, +0 draw calls; glb-coplanar 0,48 m². BAG-id's waren nog niet gebakken (placements.json, scripts/bake, docs/panden gecontroleerd).
Rondes: 1 + 1 verbetering (pui van 16: het groene vlak lag over de etalage).

## BAG ↔ gevel (let op: wijkt af van `docs/straatref/brugstraat.md`)

De BAG-hoogtes (`height` 4,35 / 4,57 voor 10 en 12) zijn de goothoogte van een laag achterdeel; de muren reiken in `buildings.bin` tot 11–15 m. Volgorde zuidwand van oost naar west, vastgesteld met Commons 57212846 en 57212861 (geotag en buren: SUBWAY-pand tussen 14 en 16) en met de projectie van Mapillary 5598617540179249:
**10** (rode baksteen, boogramen) · **12** = **Albert Heijn** (BAG 0014100010934713, Westerhaven 62a; de Commons-titel "Brugstraat 12" klopt, `straatref` zette AH ten onrechte op 14) · **14** (rode baksteen boven roze pui) · **16** (geel).

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `bs12-voor` | 0014100010934713 (Brugstraat 12 / Westerhaven 62a) | granieten pui met glazen ingang en blauw opschrift Albert Heijn, rode baksteen met crème kozijnen en glas-in-lood bovenlichten, kroonlijst met tandlijst links, getrapte topgevel met boograam rechts | **gezien, frontaal** (Commons 57212846, 2017-03-19, CC BY-SA 4.0; 172 px/m op de BAG-breedte): maten, kleuren (baksteen `#83644c`, graniet `#9a9ca5`, bewolkt = geschat), opschrift. Geschat: tandlijst-aantal, kleur kozijn |
| `bs16-voor` | 0014100010916187 (16a-c, gemeentelijk monument) | pleister in twee tinten (links `#dacfa8`, rechts `#eeead2`), twee lagen paarse kozijnen, links gele omlijsting met kuifje, gele kroonlijst, pui grijsgroen / crème | **gezien, frontaal** (Commons 57212861, 2017-03-19, CC BY-SA 4.0; 168 px/m): indeling, kleuren gemeten (bewolkt = geschat). Hoogte van de dakrand en pui-indeling uit de foto; winkelnaam onbekend (OUTLET-vlaggen 2017) → geen opschrift |
| `bs14-voor` | 0014100010909191 (14, 14a) | rode baksteen (`#7b6151`), drie assen hoge kozijnen met crème omlijsting, crème kroonlijst, roze pui (`#c4a39b`, **geschat**) met houten etalagekozijnen, crème hoekpilasters | **schuin gezien** (Mapillary 5598617540179249 / 829302877680271, 2020-07-08): breedte, kleur baksteen (gemeten, bewolkt), pui. Geschat: aantal lagen (3), kozijnmaten, topgevel/dak |
| `bs10-voor` | 0014100010934714 (10) | rode baksteen (`#867267`), hoge kozijnen met donkerblauwe lijsten, donkere glazen pui, crème kroonlijst | **schuin gezien** (Mapillary 5598617540179249; Commons 57212846 linkerrand): kleur en kozijnkleur; assen/lagen **geschat** |
| `bs11-voor` | 0014100010935112 (11, RCE 18430) | rode baksteen (`#7f5d4f`) boven zwarte pui met zwart zonnescherm, Broodje van Eigen Deeg (OSM) met ronde gele beer | **schuin gezien en wazig** (Mapillary 292113085906341, 2020-06-21): kleur, pui, bord. Aantal assen (3), lagen (4) en top **geschat** |
| `bs13-voor` | 0014100010913986 (13, gemeentelijk monument) | wit gepleisterd (`#bcb4a6`), twee assen witte kozijnen, zwarte pui met grijs zonnescherm, geel opschrift DE BEREN met ronde beer | **schuin gezien** (Mapillary 1314767515591531, 2020): pui, opschrift, kleur; lagen/assen **geschat** |

De Mapillary-poses wijken hier ± 2–6 m af, maar de overlay van Mapillary 5598617540179249 (standpunt 3) liet de BAG-lijnen op de gevels aansluiten; de ligging volgt de BAG.

## Opschriften

Albert Heijn (Commons 2017 en Mapillary 2020: lichtblauwe letters, `archivo`), DE BEREN (geel op zwart, Mapillary 2020), BROODJE VAN EIGEN DEEG (OSM 2026; 2020 donker bord met lichte letters). 10, 14 en 16 zonder opschrift (geen naam bekend).

## Standpunten / spawn-URL's (poort 5173; voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 12 `?campos=-382.4,1.7,314.5&look=-382.4,6,322.5&fov=60`; 16 `?campos=-395.2,1.7,314.5&look=-395.2,6,321.5&fov=60`; 14 `?campos=-388.2,1.7,314.5&look=-388.2,6,322.2&fov=60`; 10 `?campos=-377.3,1.7,314.5&look=-377.3,5,322.7&fov=60`
- 11 `?campos=-382.0,1.7,315.0&look=-382.0,6,307.4&fov=60`; 13 `?campos=-390.0,1.7,315.0&look=-390.0,6,308.2&fov=60`; straat oost → west `?campos=-369.5,1.6,314.0&look=-379.4,3,315.1&fov=54`

## Bronnen

Beelden alleen in `.cache/panden/pp4-brug2/ref/` (niet in git, niet in het spel): Wikimedia Commons 57212846 en 57212861 (CC BY-SA 4.0, 2017-03-19); Mapillary 5598617540179249, 829302877680271, 1314767515591531, 292113085906341, 3888349887929453 (CC BY-SA 4.0, 2020).

```standpunten
1 foto:panden/pp4-brug2/ref/c57212846-43.jpg campos=-382.4,6.6,308.6 look=-382.4,6.6,322.5 fov=52
2 foto:panden/pp4-brug2/ref/c57212861-43.jpg campos=-395.2,6.4,308.0 look=-395.2,6.4,321.5 fov=56
3 mapillary:5598617540179249 h=1.6
```
