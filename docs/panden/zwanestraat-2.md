# Zwanestraat, plak 2: nr. 29, 25, 9 (noordkant) en 28, 26, 2-4 (zuidkant)

Gebakken volgens `docs/panden.md`: `scripts/bake/zwanestraat-2.mjs` (hulpjes `scripts/bake/zwanestraatKit.mjs`, `gevelFoto.mjs`) →
`public/models/zwanestraat-2.glb`: zes gevelknopen op zes BAG-panden. Spawn: zie onder.

## Standpunten

```standpunten
1 foto:panden/zwanestraat-2/ref/c-25-43.jpg campos=-163.14,3.0,126.54 look=-164.38,5.0,120.67 fov=78
2 foto:panden/zwanestraat-2/ref/c-9-43.jpg campos=-120.76,3.0,108.62 look=-123.25,5.0,103.16 fov=78
3 foto:panden/zwanestraat-2/ref/c-28-43.jpg campos=-190.9,1.7,128.7 look=-193.0,5.0,137.0 fov=66
```

Draai met `--extra "&date=2026-03-04"`. Foto's gepad naar 4:3 (`.cache/panden/zwanestraat-2/ref/`, niet in git).

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `z29-voor` | 0014100010948865 (29, 29a; 1700, gem. monument) | donkerbruine baksteen, 2 assen witte omlijstingen, witte pui met blauw scherm (2012: Bubble's; OSM 2026 geen naam) | 5,22 m | **geschat** uit één groothoekbeeld (Mapillary 262965672183511, 2012-08-04, kijkt O) |
| `z25-voor` | 0014100010937249 (25, 25a, 25b; 1915) | donkerbruine baksteen, 3 assen, hoge witte lijstgevel, witte pui + scherm | 5,32 m | **gezien** frontaal: Commons 57605985 (2017-03-24, 110 px/m, vs 0,9); pui 2017: Musjes, OSM 2025 leegstaand → geen opschrift |
| `z9-voor` | 0014100010906507 (9, 9a; ca. 1870, pui 1913, rijksmonument 486713) | crème stuc, witte omlijstingen met schelpen, 3 boogvensters, zwarte art-nouveau-pui | 5,06 m | **gezien** Commons 11904146 (2010-10, 109 px/m); naam Cledingraad uit OSM, huisstijl geschat (2010: Scotch & Soda) |
| `z28-voor` | 0014100010960305 (28; 1613, rijksmonument 18744) | witte stucgevel, schelpen, guirlandefries, groen-geel scherm Ugly Duck | 6,83 m | **gezien** Commons 11623963 (2010-09-28, schuin); verhoudingen over BAG-hoogte, pui geschat; naam uit OSM (Eetcafé Ugly Duck) en foto |
| `z26-voor` | 0014100010958697 (26, 26a-e; rijksmonument 18743) | crème stuc, okerkleurige omlijstingen, trap + deur links, twee etalages | 6,69 m | **gezien** Commons 11623828 (2010-09-28, schuin); dak geschat; 2010: El Rubio, OSM: Bakkerscafe (naam in huisstijl geschat) |
| `z24-voor` | 0014100010913480 (2-4; 1940) | wederopbouwblok, donkere baksteen, 2 assen, witte banden, moderne pui | 6,39 m | **geschat** (geen gevelfoto; RCE-straatbeelden 1977 als karakter, kleur #6e4034 uit straatref) |

Spawn-URL's: `?x=-175&z=130&h=1.7&fresh=1` (29), `-164/128` (25), `-123/109` (9), `-196/130` (28), `-189/130` (26), `-121/114` (2-4) — of de `?campos=`-URL's uit het standpuntenblok.

## Opschriften

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 28 | Ugly Duck (Eetcafé) | OSM + foto 2010: groen-geel scherm met rode letters | gebouwd (scherm, rode letters, uithangbord); lettertype/ logo (eend) niet nagebouwd |
| 26 | Bakkerscafé | OSM (2014); foto 2010 toont El Rubio, ouder | OSM wint; huisstijl geschat |
| 9 | Cledingraad | OSM; foto 2010: Scotch & Soda | OSM wint; goud op zwart, geschat |
| 25 | (geen) | foto 2017 Musjes; OSM 2025 leegstaand | geen opschrift |
| 29, 2-4 | (geen / De Overkant van Cleding Raad niet gebouwd) | OSM | 2-4: pui zonder opschrift (geschat) |

## Bronnen (alleen vorm-/kleurreferentie, niet in git)

Commons 57605985 (Hardscarf, CC BY-SA 4.0, 2017), 11904146 (CWKramer, CC BY-SA 3.0 nl, 2010), 11623963 en 11623828 (CC BY-SA 3.0 nl, 2010);
Mapillary 262965672183511 / 3568555256582535 (CC BY-SA 4.0, 2012-08-04); RCE 20092424-26 (CC BY-SA 4.0, 1977, alleen gekeken); OSM (ODbL).

## Rondes
Ronde 1: pui's ontbraken (de muurplaat dekte de begane grond: gaten toegevoegd), standpunten te ver weg (camera binnen het overbuurpand) →
dichterbij met groothoek. Ronde 2: bakstenen 25 donkerder, kuiven van 26 vervangen door schelpen, 2-4 vensters binnen de wand.
Open: de vensterverhouding van 9 (boogvensters te hoog), 29 en 2-4 niet naast een foto gecontroleerd, 28/26 rechterbuur 30 hoort bij plak 1.

Kosten: ~13,1k driehoeken (neon/letters 3,9k), 196 kB, +0 draw calls. glb-coplanar 1,8 m². Straatdek: ongewijzigd (`klinkerWarm`, plak 1).
