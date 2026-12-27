# Turftorenstraat, plak 1: nr. 3 (noordwand) en 8 (zuidwand)

Script `scripts/bake/turftorenstraat-1.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/turftorenstraat-1.glb`: twee gevelknopen (`t3-voor`, `t8-voor`).
Geen van de zes BAG-id's van de plak was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs` en de worktrees van de andere agents).
Noordwand (oneven, gevels kijken naar het zuiden): 9 (42202), 5 (35123), 3 (49401). Zuidwand (even, gevels kijken naar het noorden): 8 (13997), 6 (49402), 4 (51702).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `t3-voor` | 0014100010949401 (Turftorenstraat 3; h 9,84) | rode baksteen, drie hoge ramen met gele kozijnen en witte boogstenen, kroonlijst, driehoekige topgevel met rond oog; begane grond twee ramen en deur met sierbovenlicht | 4,73 m | Commons 'Turftorenstraat Groningen 1510-115.jpg' (frontaal, 2015-10-23) |
| `t8-voor` | 0014100010913997 (Turftorenstraat 8; h 10,23) | gestuct (blokindeling) grijs-beige, trapgevel met blauw fronton, okergele kozijnen, twee hoge ramen + deur, groot raam met luiken, topraam met windas-kap | 6,53 m | Commons 'Groningen Turftorenstraat 8.JPG' (2010-10-28, schuin van onder) |

**Niet gebakken (geen bruikbare foto):** Turftorenstraat 4 (51702), 5 (35123), 6 (49402) en 9 (42202). Op de Commons-foto's staan alleen zijkanten/een dwarsmuur van 5 en 6 (1510-115 links), de Mapillary-beelden (2021) zitten aan de oostkant van de straat (Westerhaven) en kijken er langs; de enige foto van de zuidwand (8) laat 6 en 10 alleen aan de rand zien. Open voor een betere foto.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600): File:Turftorenstraat Groningen 1510-115.jpg (pageid 105601245, 2015-10-23, CC BY-SA 4.0), File:Groningen Turftorenstraat 8.JPG (11902924, 2010-10-28, CC BY-SA 3.0 nl). Bekeken, niet gebruikt: 'Turftorenstraat 1-1a.jpg' (57212126; ander pand), 1510-114 (straatbeeld), 'House in Groningen' (63559171, ander pand). Geen Street View.
De GPS van 1510-115 staat op de straatnaam, niet op het pand; geïdentificeerd met de BAG-hoogte (nok 9,7 m = BAG 9,84) en de breedte (674 px = 4,70 m = BAG 4,73 m): nr. 3.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--wb <vak>]`; alle foto's bewolkt = fotogemiddelde, dus **geschat**)
| Pand | Foto | Meetvak | wb-vak | **hex in script** |
|---|---|---|---|---|
| 3 baksteen | 1510-115 (1920×1920, HDR, voegen uitgebeten) | 850,1170,30,300 (pijler tussen de begane-grondramen; 7 % overbelicht, meting is ondergrens) | 628,1216,52,12 (wit verkeersbord; factoren 1,00/1,00/0,99) | **#836c65** (geschat; vakken in de gevel 830,500,60,150: #98938f, 17 % overbelicht, niet gebruikt) |
| 3 kozijn / deur | idem | 1105,900,8,150 / 1130,1330,90,200 | idem | **#e9d7ab** / **#585655** |
| 8 stuc | Commons Turftorenstraat 8 (1920×2560) | 440,580,160,350 | 1783,1330,18,300 (wit kozijn buurpand, factoren 0,96/1,01/1,00) | **#c3c8c5** (zonder wb #c7c7c5) |
| 8 kozijn | idem | 1690,1800,18,500 | idem | **#78724c** (smalle strook: geschat; vak 1100,1700,16,500 gaf #9c9a84) |
Geschat (niet gemeten): daken (#5a5654), luiken (#33372f, weerspiegeling in de meting), blauw fronton (#27408b), deur 8 (donkergroen), stenen boogjes (#dcd6c8).

## Gezien vs geschat
**Gezien:** 3 volledig frontaal (assen, raamhoogtes, boogstenen, topgevel, deur). 8 schuin van onder: assen en raamverdeling; verticale maten met factor 0,78 op de horizontale schaal teruggerekend.
**Geschat:** diepte en daken van beide, de verdeling van de trapjes van 8 (links/rechts ongelijk op de foto), hoogte van het fronton.

## Standpunten

```standpunten
1 foto:panden/turftorenstraat-1/ref/c105601245-43.jpg campos=-312.7,1.7,130.4 look=-314.2,4.2,122.9 fov=78
2 foto:panden/turftorenstraat-1/ref/c11902924-43.jpg campos=-325.9,1.6,127.5 look=-324.4,5.7,133.8 fov=85
```

Vite `--url http://localhost:5474/`; foto's gepad naar 4:3 (`.cache/panden/turftorenstraat-1/ref/`, niet in git).
