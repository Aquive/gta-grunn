# Marktstraat, plak 3: nr. 19, 17, 15 (noordwand) en 16, 18 (zuidwand)

Script `scripts/bake/marktstraat-3.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/marktstraat-3.glb`: vijf gevelknopen
(`m19-voor`, `m17-voor`, `m15-voor`, `m16-voor`, `m18-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).

Noordwand (oneven, gevels kijken naar het zuiden; links = west): 19 → 17 → 15 (15 grenst aan 13 uit gm1-mkt2). Zuidwand (even, gevels kijken naar het noorden; links = oost): 16 → 18 (18 ligt het westelijkst van de twee).
Let op de plak-adreslijst: "By Ossenmarkt 7" is een OSM-naam; het pand met dat BAG-id (0014100010949439) is **Marktstraat 16**. Het échte Ossenmarkt 7 (BAG 0014100010928166) is al gebakken in `ossenmarkt-1`.

**Niet gebakken:** BAG 0014100010949456 (zuidwand, 14,8 m breed, 1898, 11,8 m hoog, west van 18): geen enkele foto (niet op de Commons-foto's, geen Mapillary-beeld van de Marktstraat).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `m19-voor` | 0014100010942227 (Marktstraat 19, rijksmonument 18551, 1637) | vijf traveeën, twee lagen baksteen, brede witte kroonlijst, omlijste deur midden, stenen dakkapel met rond fronton, dwars pannendak | 13,90 m | RCE 20094022 (1967, zwart-wit, ± 60° schuin) |
| `m17-voor` | 0014100010956509 (Marktstraat 17, rijksmonument 18550) | vijf traveeën, drie lagen donkere baksteen tussen hoge witte hoekpilasters, witte kroonlijst, leien mansardedak, deur met omlijsting midden | 15,26 m | Commons 'Marktstraat 17 - 18550.jpg' (schuin) |
| `m15-voor` | 0014100010942228 (Marktstraat 15, 1650) | drie assen geelbruine baksteen, brede witte kroonlijst, leien schilddak met dakkapel; deur links | 5,21 m | Commons 'Groningen - Marktstraat 15.jpg' (frontaal) |
| `m16-voor` | 0014100010949439 (Marktstraat 16, 1906; OSM-naam 'By Ossenmarkt 7') | smalle crème geglazuurde baksteengevel, witte erker, groot glas-in-loodraam, gewelfde zwarte deur, puntgevel | 4,58 m | Commons '20130304 Marktstraat 16 Groningen NL.jpg' (frontaal) |
| `m18-voor` | 0014100010956522 (Marktstraat 18, 1899) | hoog rood baksteenpand met hoge stoep, deur links, vier lagen; alleen de linker ± 2,3 m gezien | 6,02 m | dezelfde foto (rechterbuur) |

## Bronnen (alleen kijkmateriaal, niet in git; lokaal in `.cache/panden/marktstraat-3/ref/`)
| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Commons 'Groningen - Marktstraat 15.jpg' (user:hardscarf) | CC BY-SA 3.0 | 2018-05-12 | 15: assen, hoogtes, kleur (zon) |
| Commons 'Marktstraat 17 - 18550.jpg' (ZanderZ) | CC BY-SA 3.0 | 2010-09-23 | 17: assen, pilasters, kleur (bewolkt) |
| Commons '20130304 Marktstraat 16 Groningen NL.jpg' (Wutsje) | CC BY-SA 3.0 | 2013-03-04 | 16 en 18: vorm en kleur (zon) |
| Commons 'Voorgevel - Groningen - 20094022 - RCE.jpg' (A.J. van der Wal) | CC BY-SA 4.0 | 1967-11 | 19: vorm (zwart-wit) |
| RCE 20094020/20094021 (idem, 1967) | CC BY-SA 4.0 | 1967 | 15 en 17: vergelijking van de vorm |
| RCE-omschrijvingen 18550, 18551 (`.cache/rce`) | — | — | aantal traveeën, kap |
Geen Mapillary-beeld van de Marktstraat in de cache en geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> …`)
| Pand | Foto | Vak (px) | Modus | wit/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 15 baksteen | Commons 71180204 (1920×2880, ProPhoto→sRGB) | 1033,1190,115,500 (muur tussen de ramen, zonbeschenen) | `--zon` | wit kozijn 427,1180,16,380 is neutraal (#e6e5e4) maar 17 % overbelicht: geen anker, geen wb | **#8b6658** (gemiddeld #ab7e66; vak 307,1150,105,580 gaf #8c7168 maar 7 % overbelicht) |
| 15 deur / kozijn | idem | 1620,2030,120,250 | `--zon` | — | **#2c363a** (donkergroen) |
| 17 baksteen | Commons 11591570 (1424×1968, bewolkt, schuin) | 790,1160,200,65 | `--bewolkt --wb` | pilaster 1195,700,50,600 (zelfde licht; raw #afb4b8, bijna neutraal) | **#4c3a31** (zonder wb #4a3b32) — foto onderbelicht, dus donker; **bewolkt = geschat** |
| 17 pilaster/kroonlijst | idem | 1195,700,50,600 | bewolkt | — | **#b4b4b2** (geschat, grijs na wb) |
| 16 tegelwand | Commons 26996685 (1920×2880) | 1000,930,130,600 (muur tussen erker en raam) | `--zon` | witte erker 64 % overbelicht: geen wit anker | **#ac9679** (gemiddeld #bea786) |
| 18 baksteen | idem | 1853,950,55,250 (rechts van het raam, tussen de banden) | `--zon` | idem | **#5b4234** (tweede vak 1850,420,60,160: #604638) |
| 19 baksteen | RCE zwart-wit | — | — | — | **#8b6658 GESCHAT** (= nr. 15; geen kleurenfoto) |
Geschat (niet gemeten): alle daken (leisteen #4b4f58 / #454a52, pannen #5a3b33), witte lijsten (#e9e6dd), plinten, deuren (nr. 16/17/18/19 behalve nr. 15), kozijnkleuren.

## Gezien vs geschat
**Gezien:** 15 (frontaal: assen, ramen, deur, kroonlijst, dakkapel, kleur), 16 (frontaal: erker, ramen, deur, gevel), 17 (schuin: vijf assen, pilasters, deuromlijsting, kroonlijst, mansarde), 19 (schuin, zwart-wit: vijf assen, deur, kroonlijst, dakkapel), 18 (linker ± 2,3 m: stoep, deur, twee ramen).
**Geschat:** alle daken en schoorstenen, de diepte, 18 rechts van x = 2,3 m (tweede as op 4,4 m gegokt), de BAG-hoogte van 19 (6,5 m, de kap staat op ± 11 m), kleur van 19, 17 en de kleuren van lijsten/daken.

## Standpunten

```standpunten
1 foto:panden/marktstraat-3/ref/c71180204-43.jpg campos=-205.7,1.6,-342.3 look=-209.7,4.8,-348.6 fov=75
2 foto:panden/marktstraat-3/ref/c11591570-43.jpg campos=-206.1,1.6,-341.1 look=-219.0,5.5,-343.0 fov=62
3 foto:panden/marktstraat-3/ref/c23554495-43.jpg campos=-217.7,1.6,-334.7 look=-232.1,4.5,-334.9 fov=60
4 foto:panden/marktstraat-3/ref/c26996685-43.jpg campos=-206.9,1.6,-346.0 look=-202.7,4.8,-339.2 fov=75
```

## Rondes en kosten
Ronde 1: 4 standpunten (zomer 21-06 12:00 via `--extra`), daarna één verbeterronde: dak van 15 steiler (zichtbare voorhelling met dakkapel), puntgevel van 16 (was vlak), coplanaire lijsten/omlijstingen van 22 m² naar 3,6 m² (blokken beginnen op WALL − 0,01). Daarna niet opnieuw vergeleken.
Kosten: ~4,5k driehoeken, 89 kB, +0 draw calls; glb-coplanar 3,6 m².
Afwijkingen die zijn blijven staan: spelkleur van 15 oogt roziger dan de foto (hex is gemeten, niet bijgesteld); ramen van 17 beneden iets te groot (schuin gezien); 18 deels geschat.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 15: `?campos=-205.7,1.6,-342.3&look=-209.7,4.8,-348.6&fov=75`
- 17 (schuin): `?campos=-206.1,1.6,-341.1&look=-219.0,5.5,-343.0&fov=62`
- 19 (schuin): `?campos=-217.7,1.6,-334.7&look=-232.1,4.5,-334.9&fov=60`
- 16 en 18: `?campos=-206.9,1.6,-346.0&look=-202.7,4.8,-339.2&fov=75`
## Straatdek
Ongewijzigd.
