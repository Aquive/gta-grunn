# Donkersgang, plak 2: Oosterstraat 29, 31, 33 (westwand)

Script `scripts/bake/donkersgang-2.mjs` → `public/models/donkersgang-2.glb`: drie gevelknopen (`ds33-voor`, `ds31-voor`, `ds29-voor`); gevels kijken naar het oosten, links = zuid. Volgorde zuid → noord: 33, 31, 29.
BAG-check: 0014100010913533, 0014100010923273, 0014100010923271 stonden niet in `placements.json`, `scripts/bake/*.mjs` of `docs/panden/*.md`.
**Niet gebakken:** BAG 0014100010951594 (Oosterstraat 29-1; Gelkingestraat 36, 36a; 1600, h 7,35): achter 29 en 31; de gevel aan de Gelkingestraat (4,8 m) staat in geen enkele scherpe foto herkenbaar (Mapillary 492399552211781 en 925673271341200 zijn onscherp/schuin, het pand is niet met zekerheid aan te wijzen) en de lange zijde aan de steeg is niet gefotografeerd → geen bruikbare foto, overgeslagen.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `ds33-voor` | 0014100010913533 (33; RCE 18603) | donkere baksteen, okergele roedenkozijnen, kroonlijst met consoles, stoep met balies, deur rechts | 8,10 m | Mapillary 765809774122494 (zon, schuin) |
| `ds31-voor` | 0014100010923273 (31, 31a; RCE 18602) | crème pleistergevel, sierbogen, oranje luifel Bas Optiek | 5,59 m | Mapillary 765809774122494, 357461605792405 |
| `ds29-voor` | 0014100010923271 (29, 29a, 29b; RCE 18601) | donkere baksteen, vier traveeën, consoles, hoekblokken, crème pui Betties | 8,92 m | Mapillary 765809774122494, 357461605792405; RCE |

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 765809774122494 (2020-06-20), 357461605792405 (2020-06-27), 960172504811667, 925673271341200, 492399552211781; RCE-omschrijvingen 18601, 18602, 18603 (monumentenregister).

## Gemeten kleuren (`node scripts/fotokleur.mjs`)
| Pand | Foto | Meetvak | Modus | hex in script |
|---|---|---|---|---|
| 33 baksteen | Mapillary 765809774122494 | 300,367,44,333 (67,111,111,133: #453d3c) | `--zon` (koele telefoonfoto, geen wit anker: geschat) | **#3e3635** |
| 33 okerkozijn | idem | 22,330,40,350 | `--zon` | **#5c503d** |
| 31 pleister | idem | 540,160,60,170 | `--zon --wb 565,368,50,10` (wit bord MAD, ook zon; zonder wb #767884) | **#827770** (geschat) |
| 31 luifel | idem | 570,520,70,60 | `--zon` | **#9d6a5c** |
| 29 baksteen / hoekblok | idem | 730,270,40,120 / 713,250,25,300 | `--zon` | **#6d635f** / **#75624e** |
Geschat: crème kozijnen/lijsten (#e8e4d8), daken, ijzer, natuursteen stoep.

## Gezien vs geschat
**Gezien:** 33 (assen, kozijnen, stoep, deur), 31 (twee assen, luifel, sierbogen globaal), 29 (kroonlijst met consoles, hoekblokken, winkelpui, uithangbord) alle schuin (±53°).
**Geschat:** raamhoogtes bovenste lagen, aantal ruitjes, daken, de zijde van 29/31 die achter de buren valt.

## Standpunten

```standpunten
1 mapillary:765809774122494
2 mapillary:357461605792405
3 mapillary:960172504811667
```

## Kosten
~4,4k driehoeken, 82 kB, +0 draw calls; glb-coplanar 2,3 m².
