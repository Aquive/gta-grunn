# Gedempte Zuiderdiep, plak 3: nr. 136, 134, 132, 130, 128 en 122 (zuidwand)

Script `scripts/bake/gedempte-zuiderdiep-3.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/gedempte-zuiderdiep-3.glb`: zes gevelknopen
(`zd136-voor`, `zd134-voor`, `zd132-voor`, `zd130-voor`, `zd128-voor`, `zd122-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Zuidwand (even nummers, gevels kijken naar het noorden/de straat; links gezien vanaf de straat = oost). Volgorde van west naar oost: 136 → 134 → 132 → 130 → 128 → (126, geel hoekpand, niet in de plak) → … → 122. Camera's staan op de fietsstrook/noordkant.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `zd136-voor` | 0014100010913503 (136; 1650, gem. monument) | laag grijs gepleisterd huis, boogdeur links met witte omlijsting en schelp, boograam rechts, witte kroonlijst, klokgevel met witte oren | 5,4 m | Mapillary 503478530700216 (schuin, ±45°, lensflare) |
| `zd134-voor` | 0014100010934661 (134; 1600, gem. monument) | wit gepleisterd laag huis, twee boogramen met donkerrode kozijnen en boogdeur "134", steil leien dak met dakkapel met houtsnijwerk | 4,7 m | Mapillary 503478530700216 |
| `zd132-voor` | 0014100010939561 (132; 2004) | moderne glas-staalgevel boven donkere glazen pui, vijf lagen, de bovenverdiepingen steken uit | 5,6 m | Mapillary 4368484156754488 (2025), 503478530700216 |
| `zd130-voor` | 0014100010913502 (130, 130a–c; 1930) | donkerrode baksteen, drie lagen, crème erker met loden bovenlicht, houten overstek, tiledak met dakerker, winkelpui (Maze → Toko Melati) | 7,5 m | Mapillary 3885854344880543 (2025), 310443787109865 (2018) |
| `zd128-voor` | 0014100010955950 (128; 1800) | laag pand met sierfries, boogramen met crème omlijsting, dakkapel met sierbord, bakstenen schoorsteen, crème pui | 6,3 m | Mapillary 3885854344880543 (schuin, dichtbij) |
| `zd122-voor` | 0014100022188402 (122, Driemolendrift 2-1…; BAG-jaar 2016) | smal bakstenen herenhuis met zwarte houten pui, twee boogramen met stenen krullen, zwart overstek, teruggelegen dakverdieping | 5,4 m | Mapillary 1565058307884369 (2025, ±64°), 199019612115633 (2021 dashcam, frontaal ver) |

Het BAG-pand `0014100022188402` (122) is volgens het jaartal 2016 nieuw en 15,5 m hoog (achterbouw), maar de gevel op de foto's ter plekke is het smalle ornamentenhuis tussen de leisteen nieuwbouw (west) en het crème-gele pand (oost): die toewijzing is niet 100 % zeker (BAG-hoogte van de voorgevel kan lager zijn dan de achterbouw).
Opschriften: **TOKO MELATI** / Rijsttafel Producten (gouden letters op de ruit, foto 2025-12-29; OSM noemt nog Maze Groningen, een BAG-import van 2014: de recentste foto wint). Bij 122 geen opschrift (OSM Lash&Brow Bar 2.0 = import 2014, niet op de foto's).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0; `.cache/mapillary/img`): 503478530700216 (2020-06-26 08:53, flare), 3885854344880543 en 4368484156754488 en 1565058307884369 (2025-12-29, bewolkt), 310443787109865 en 134253798684797 en 218804343029765 (2018-09-04, zon), 199019612115633 en 948420979268477 (2021-06-22, dashcam, ver). Geen Street View; geen Commons-foto's van de zuidwand (de Commons-foto's 'Zuiderdiep 123/113' zijn de noordwand).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--schaduw|--bewolkt]`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 136 grijs stuc | Mapillary 503478530700216 | 1883,680,80,150 | `--schaduw` (muur op zonfoto) | geen (geen neutraal vak in dezelfde schaduw) | **#7f8086** (flare: onzeker) |
| 134 wit stuc | idem | 1486,770,22,150 (controle 1610,760,20,150: #a8a9b4) | `--schaduw` | geen (de muur is zelf het witte vlak) | **#a2a4b1** (bluig door hemellicht + flare: onzeker) |
| 132 glas/staal | Mapillary 4368484156754488 | 1700,380,150,200 | bewolkt | geen | **#575956** (gemiddelde glas/staal, geschat) |
| 130 baksteen | Mapillary 3885854344880543 | 1685,350,40,200 (controle 1700,880,60,40: #44312a) | bewolkt | geen (crème is niet neutraal) | **#4a342e** (geschat: bewolkt) |
| 128 baksteen | idem | 1532,700,30,120 | bewolkt | geen | **#56463d** (geschat: bewolkt) |
| 122 baksteen | Mapillary 1565058307884369 | 1524,800,16,170 | bewolkt | geen | **#524a48** (geschat; lichte voegen in het vak) |
Geschat (niet gemeten): crème omlijstingen/pui (#d8cdb0), tiledak 130/128 (#5a4b3e), leiendak (#4a4b50), kozijnen 134 (#5b2a2a), witte omlijsting 136 (#e9e6dd), goud van de letters (#d9b23c).

**Herijking `--schaduw` (coördinator, 25-12 23:50):** de hexen met modus `--schaduw` in de tabel hierboven (136 en 134) kunnen te licht zijn; foto, vak en wb-vak (geen) staan in de tabel zodat ze opnieuw te rekenen zijn. Mapillary-JPEG's zijn sRGB (geen ICC-omzetting nodig).

## Gezien vs geschat
**Gezien:** 134 en 136 (indeling: boogramen/deuren, kroonlijsten, dakkapel 134), 130 (erker, ramen, overstek, pui, dakerker), 128 (boogramen, fries, dakkapel, schoorsteen), 122 (pui, boogramen, overstek), 132 (glasgevel, balkonhekken).
**Geschat:** alle breedtemaat-verdelingen binnen de BAG-gevelbreedte (alles schuin gezien, 45–64°), hoogtes van daken, de westelijke meter van 130, het achterste dak van 122/130 (achterbouw 122: 15,5 m), alle kleuren van kozijnen/daken, de uitkraging van 132.

## Standpunten

```standpunten
1 mapillary:503478530700216 dx=0 h=2.0
2 mapillary:3885854344880543 dx=0 h=2.0
3 mapillary:1565058307884369 dx=0 h=2.0
```

## Herijking schaduwmuren (2026-12-26, fix-herijk)
136 (#7f8086) en 134 (#a2a4b1) blijven staan: **geschat (oude schaduwregel)**. Op Mapillary 503478530700216 (lensflare) is geen wit kozijn in dezelfde schaduw te vinden; 134 is zelf het witte vlak. Niet op het oog bijgesteld.
