# Pelsterstraat, plak 6: 56-60 (met Bruine Ruiterstraat 10), 62 en Gedempte Zuiderdiep 43 / Pelsterstraat 59-63

Script `scripts/bake/pelsterstraat-6.mjs` → `public/models/pelsterstraat-6.glb`: knopen `pe60-voor`, `br10-voor`, `pe62-voor`, `gz43-gz`, `gz43-pelsterstraat`.

```standpunten
1 foto:panden/pelsterstraat-6/ref/p60.jpg campos=70.4,1.7,473.9 look=78.7,2.5,470.5 fov=50
2 foto:panden/pelsterstraat-6/ref/gz43.jpg campos=86,1.7,500 look=72,6,484 fov=50
3 foto:panden/pelsterstraat-6/ref/br10.jpg campos=84,1.7,448 look=77,4,457.5 fov=45
```

Gecontroleerd vóór het bakken: alle vijf BAG-id's ontbraken in `placements.json`, `scripts/bake/*.mjs` en `docs/panden/*.md`. BAG …920548 (Gedempte Zuiderdiep 43) is NIET eerder gebakken (gedempte-zuiderdiep-9 noemt de Commons-foto van nr. 43 alleen als 'bekeken'; daar zijn 25a, 74, 31, 37, 39/41 en 45 gebakken) en is hier wel gebakken. Niet gebakken, geen bruikbare foto: Pelsterstraat 48/50 (BAG 0014100010924800; Mapillary toont alleen de blinde zijmuur in de steeg) en 51 (De Pelster, BAG 0014100010924784; geen beeld). Pelsterstraat 62: alleen de linker ±1,5 m is gezien.

Oostwand (even) kijkt naar het westen; links = noord. Zuidhoek GZ 43/Pelsterstraat 59-63: BAG …920548.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `pe60-voor` | 0014100010917800 (Pelsterstraat 56-60; 1850; h 6,06) | laag, donker geverfd baksteen, crème omlijstingen en kroonlijst, pannendak; **60 gezien**, 56/58 gedeeltelijk gezien, rest **geschat** | 15,02 m | Commons 'Pelsterstraat 60.jpg' (2017-03-11, CC BY-SA 4.0, bewolkt, frontaal) |
| `br10-voor` | idem (Bruine Ruiterstraat 10, gem. monument) | pakhuis-kopgevel, donkere baksteen, groene dubbele deur, hijsluik met luifel | 5,28 m | Commons 'Groningen Bruine Ruiterstraat 10 Gedempte Zuiderdiep 39.JPG' (2010-10-09, CC BY-SA 3.0 nl, schuin; coördinaten 53.2153,6.5677 gecontroleerd). Hoogten geschat |
| `pe62-voor` | 0014100010934637 (Pelsterstraat 62; 1909; h 10,57) | baksteen met oranje banden, crème band, rode deur | 10,25 m | linker rand van 'Pelsterstraat 60.jpg'; rest **geschat** |
| `gz43-gz`, `gz43-pelsterstraat` | 0014100010920548 (GZ 43, Pelsterstraat 59-63; 1901; h 12,29; gem. monument) | rode baksteen, crème banden, hoge witte schuiframen, trapgevel, boogvensters beneden, mosterdgele lijst | 8,62 / 15,53 m | Commons 'Groningen - Gedempte Zuiderdiep 43.jpg' (2015-02-14, CC BY-SA 4.0; coördinaten 53.2150,6.5676 gecontroleerd; schuin, lage zon) |

Opschrift: op de foto Cafetaria 't Hoekje; OSM (okt. 2026) noemt 'Mout' (pub). Geen bord geplaatst (geen foto met de huidige naam; de naam van de foto is verouderd).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--bewolkt]`)
| Pand | Foto | Meetvak (px) | Modus | wb/wit-vak | **hex in script** |
|---|---|---|---|---|---|
| 60 baksteen | p60 (1920×1920, ProPhoto→sRGB) | 765,1200,100,250 | `--bewolkt` | geen | **#7a5f65** (geschat: bewolkt) |
| 58 wand | p60 | 330,1150,150,400 | `--bewolkt` | geen | **#714d4e** (geschat) |
| dak 56-60 | p60 | 700,500,300,200 | `--bewolkt` | geen | **#a48f81** (geschat) |
| kozijn/lijst crème | p60 | 1270,1300,20,300 | — | — | meting #f5f2e9 is 31 % overbelicht: **geschat #e6dfc8** |
| br10 baksteen | br10 (1600×2133) | 480,500,110,500 | `--bewolkt` | geen | **#6f5c56** (geschat) |
| 62 baksteen | p60 | 1575,1300,45,350 (en 1580,420,200,80; 1580,255,230,40) | `--bewolkt` | — | vakken 7–43 % overbelicht (#b48b7c/#d3a185/#df9f7e = ondergrens): **#9c6c58 geschat, niet gemeten**; band #c98a64 geschat |
| GZ 43 baksteen | gz43 (1920×2400, ProPhoto→sRGB) | 650,830,50,160 | `--zon` | geen (geen wit kozijn in dezelfde zon, lage warme zon: hex kan te warm zijn) | **#96594f** |
Geschat (niet gemeten): crème banden GZ 43 (#d9cdb0), mosterdgele lijst (#a89b55; vak 306,1750,60,180 gaf #4b483f: raakte donkere deur), kozijnen, leisteen #4c4f55, groen van Bruine Ruiterstraat 10 (#35473d), daken.
Opmerking: de bewolkte Commons-foto van 60 is hoogbelicht; het fotogemiddelde (lineair) is lichter dan de donkerbruine indruk. Niet op het oog bijgesteld.

## Vergelijking (verify-pand, referentielicht)
Ronde 1: 3 standpunten. 56-60: vorm, ramen, deur en kroonlijst kloppen; kleur in het spel roze-paars tegen donkerbruin op de foto (bewolkte meting, zie opmerking). GZ 43: breedte, indeling en trapgevel kloppen; trap iets te puntig, gevel in het spel zalmrood tegen oranje-bruin foto (lage warme zon). Bruine Ruiterstraat 10: kopgevel te laag gemodelleerd; verbeterd (goot 7,0 m, nok 9,9 m); het standpunt (schuin vanaf de steeg) ligt niet precies.
Kosten: ~5,4k driehoeken, 92 kB.

## Spawn (poort 5173; `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 56-60 en 62 vanaf de westzijde: `?campos=70.4,1.7,473.9&look=78.7,2.5,470.5&fov=50`
- GZ 43 vanaf het zuidoosten: `?campos=86,1.7,500&look=72,6,484&fov=50`
- Bruine Ruiterstraat 10: `?campos=84,1.7,448&look=77,4,457.5&fov=45`
