# Guldenstraat, plak 2: nr. 12, 20/22, 30-42, 42-1 (westwand) en 15, 13, 11 (oostwand)

Script `scripts/bake/guldenstraat-2.mjs` → `public/models/guldenstraat-2.glb`: zeven gevelknopen (`g12-voor`, `g20-voor`, `g30-voor`, `g421-voor`, `g15-voor`, `g13-voor`, `g11-voor`).
Geen van de zeven BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Westwand (even; gevels kijken naar het oosten; links = zuid): 12 → 20/22 → 30-42 → 42-1 (hoek Grote Markt). Oostwand (oneven; links = noord): 15 → 13 → 11, het 1996-blok van `guldenstraat-1` (zelfde eenheid: rondboogpui, drie vensterrijen, trapgevel).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `g12-voor` | 0014100010953150 (Guldenstraat 12; 1957, BAG h 14,76) | Rabobank: grijsbeige beton, vier lagen met marineblauwe kozijnen, glazen pui, bord Rabobank | 10,38 m | Mapillary 562965801442145, 1007637526307057 (schuin, 2020); linkerrand Commons 20-22 |
| `g20-voor` | 0014100010955928 (20, 22; 1959, BAG h 12,83) | T·K·maxx: ruwbetonnen penanten, vier glasstroken boven betonranden, donkere fascia, oranje uithangbord | 15,62 m | Commons 'Guldenstraat 20-22.jpg' (frontaal) |
| `g30-voor` | 0014100010948887 (30-42; 1957) | lichte baksteen, loggia's en witte balkonhekken, onderpui Boekenvoordeel / JEANS CENTRE (groen) | 15,60 m | Commons 'Groningen - Guldenstraat 30-42.jpg' (frontaal) |
| `g421-voor` | 0014100010940681 (42-1; 1939, BAG h 17,55; gem. monument) | Douglas: donkerrode baksteen, hoge getoogde ramen, zwarte pilaren, turquoise Douglas-letters | 17,11 m | Commons 'Douglas Guldenstraat, Groningen (2017)', Mapillary 525734035467978/182171760347412 (schuin) |
| `g15-voor` | 0014100010927608 (15; 1996) | eenheid van het blok, Idenza (zwart bord, witte letters) | 5,75 m | Mapillary 799612323995947, 212352790684151, 108512467983574, 226293555530920 (2020) |
| `g13-voor` | 0014100010955913 (13; 1996) | eenheid met deur, Omoda (OSM, bord niet op foto) | 5,83 m | idem (alleen de rij gezien) |
| `g11-voor` | 0014100010955912 (11; 1996) | eenheid, geen naam | 5,78 m | idem |

**BAG-hoogte 30-42:** de BAG meldt 6,63 m, de foto toont vier lagen boven de onderpui (≈ 17 m); het model volgt de foto (de BAG-schil blijft lager).

## Bronnen (alleen kijkmateriaal, niet in git)
Commons (CC BY-SA 4.0, Hardscarf/anderen, 2017): 'Guldenstraat 20-22.jpg' (2017-02-12), 'Groningen - Guldenstraat 30-42.jpg' (2017-02-12), 'Douglas Guldenstraat, Groningen (2017).jpg' (2017-10-10).
Mapillary (CC BY-SA 4.0, 2020): 1007637526307057, 562965801442145, 329549795189218, 799612323995947, 212352790684151, 108512467983574, 226293555530920, 1038091866721742, 394958564899704, 1139840876521500, 877196439530399, 525734035467978, 182171760347412.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb ..]`)
Alle foto's zijn bewolkt/diffuus of zonder bruikbaar wit anker (kozijnen < 8 px of overbelicht): bewolkte modus = fotogemiddelde, dus **geschat**; geen `--schaduw` gebruikt.
| Pand | Foto | Meetvak | hex in script |
|---|---|---|---|
| 12 muur | Mapillary 1007637526307057 | 1768,250,140,60 | **#8f8b82** (beton; kozijnen #223052 en glas geschat) |
| 20/22 penant / rand / muurband / fascia | Commons 56998341 (ProPhoto→sRGB) | 91,384,46,229 / 229,430,823,37 / 260,470,800,20 / 155,855,420,55 | **#c8bfb7** / **#7b7d89** / **#95806d** / **#302834** |
| 30-42 baksteen / fascia | Commons 56998468 (ProPhoto→sRGB) | 130,698,1000,32 (boven 130,205,1000,50: #c0b4b0) / 650,1160,190,45 (90,1158,100,50: #4f5a78) | **#b8a291** / **#576d91** |
| 42-1 baksteen | Commons 63308369 (nat) | 137,361,347,32 (914,366,183,27: #5c4c4c) | **#604c4c** (nat: donkerder dan droog; geschat) |
| 15/13/11 baksteen / natuursteen | Mapillary 108512467983574 | 73,183,122,244 / 20,600,100,90 | **#6a5d5a** / **#aca69f** (bewolkt-modus; de foto is grauw/koel: geschat) |
Geschat (niet gemeten): alle kozijnen, glas, daken, ijzerwerk, betonlijsten, 'TE HUUR'-bord, oranje uithangbord van T·K·maxx, Rabobank-bord, Douglas-neon (#4fe3c4).

## Gezien vs geschat
**Gezien:** 20/22 en 30-42 frontaal (assen, lagen, loggia's, onderpui, opschriften); 42-1 raamverdeling en pui (schuin, deel van de gevel); 15 Idenza-pui en de eenheid (zelfde type als plak 1).
**Geschat:** alle raamhoogtes bij 12 (schuin), aantal ramen van 42-1 (7), 13 en 11 (alleen als eenheid gezien), daken, de dakrand van 30-42, kleur van de kozijnen.

## Kosten
~13,7k driehoeken (neon-letters ~2,9k), 216 kB, +0 draw calls; glb-coplanar 9,4 m² (rest zit in het eenheid-ontwerp van het 1996-blok, plak 1 heeft 39 m²).

## Standpunten

```standpunten
1 foto:panden/guldenstraat-2/ref/c56998341.jpg campos=-50.0,1.7,119.0 look=-58.5,6.0,123.9 fov=75
2 foto:panden/guldenstraat-2/ref/c56998468.jpg campos=-57.0,1.7,103.0 look=-67.6,8.0,111.2 fov=75
3 foto:panden/guldenstraat-2/ref/c63308369.jpg campos=-66.5,1.7,93.5 look=-79.5,6.0,98.5 fov=60
```
