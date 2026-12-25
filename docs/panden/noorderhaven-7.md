# Noorderhaven, plak 7: nr. 48, 50, 52, 54 (zuidwand) en 45 (noordwand)

Script `scripts/bake/noorderhaven-7.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/noorderhaven-7.glb`: vijf gevelknopen (`nh48-voor`, `nh50-voor`, `nh52-voor`, `nh54-voor`, `nh45-voor`).
Plakken-lijst (BAG): 0014100010946366 (48, 48a, 50), 0014100010916575 (41, 41a, 41b), 0014100010949378 (50, 50a, 50b), 0014100010913985 (52), 0014100010913990 (54), 0014100010944691 (45).
**Niet opnieuw gebakken:** 0014100010916575 (Noorderhaven 41 / Zoutstraat 1) staat al in `zoutstraat-1` (placements.json).
Zuidwand (even, gevels kijken naar het noordwesten, het water; links = noordoost): 48 → 50 → 52 → 54 (54 ligt het westelijkst, grenst aan 56 uit plak 8). Noordwand (oneven, gevels naar het zuidoosten): 45.
Grachtpanden aan het water: de camera staat bij de beoordeling op de overkant.
De BAG-adressen in de plakkenlijst zijn gedeeld: de crème pui met twee deuren is BAG …946366 (48, 48a); de rode tuitgevel met de kunsthandel is …949378 (50).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh48-voor` | 0014100010946366 (48; 1675) | crème gestuct met blokvoegen, spitse topgevel met schoorsteen, twee deuren met bovenlicht, okerkleurige kozijnen en boorden | 6,16 m | Commons 'Groningen Noorderhaven 48' 20130501 (frontaal, avondzon) |
| `nh50-voor` | 0014100010949378 (50; 1939) | donkere baksteen, hoge tuitgevel (twee boogvensters in de top), onder kunsthandel Peter ter Braak | 5,85 m | dezelfde foto (rechterbuur) en Commons 'Groningen Noorderhaven 48.jpg' (2010, tegen de zon) |
| `nh52-voor` | 0014100010913985 (52; 1915) | **geschat**: laag brede baksteengevel, twee lagen | 9,76 m | geen foto |
| `nh54-voor` | 0014100010913990 (54; 1750) | **geschat**: smal baksteenhuis, drie lagen | 5,78 m | geen foto |
| `nh45-voor` | 0014100010944691 (45; 1900) | baksteen met olijfgroene kozijnen, drie bogen beneden, zwarte erker met klok ('Anno 1904') links, boograam rechts | 5,91 m | Mapillary 179678837371159 (grazend) |

Opschriften: **kunsthandel** (wit bord, donkere letters) met **Peter ter Braak** erboven (echte naam, foto 2010/2013); geen andere.
**Geen foto gevonden voor 52 en 54** (Commons: alleen Harlingen-treffers op 'Noorderhaven 52/54/61'; geen Mapillary aan de zuidwand): geheel geschat uit BAG (breedte, hoogte, bouwjaar) en de buurpanden.

## Bronnen (alleen kijkmateriaal, niet in git; `.cache/panden/noorderhaven-7/ref/`)
Wikimedia Commons (iiurlwidth=1920 (thumb), 6 s pauze): File:20130501 Noorderhaven 48 Groningen NL.jpg (2013-05-01, CC BY-SA 3.0, categorie Noorderhaven 48 (Groningen), coördinaten 53.2198 N 6.5586 E: Groningen), File:Groningen Noorderhaven 48.jpg (2010-09-29, CC BY-SA 3.0 nl, categorie Noorderhaven 48 (Groningen)); alleen overzicht: File:Noorderhaven, Groningen, Nederland May 20, 2026 …(2×), RCE-overzichten 1980 (zwart-wit, niet gebruikt voor kleur).
Mapillary: 179678837371159, 1580136602178879 (2020-06-08, beeld vanaf de straat langs de noordwand); geen Street View.
Let op: Commons-treffers op 'Noorderhaven 45/52/54/58/61' zijn **Harlingen** en niet gebruikt.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw] [--wb <neutraal vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **hex in script** |
|---|---|---|---|---|---|
| 48 crème muur | Commons 2013 (1920×3840, avondzon, warm) | 300,1815,1300,140 | `--zon --wb` | **1772,1500,14,240** (wit kozijn van de buur in dezelfde zon; factoren 0,93/1,00/1,40: de zon was erg warm) | **#d2aa88** (zonder wb #dca86e: te geel) |
| 48 oker kozijn / deur | idem | 438,2010,12,500 / 430,2900,150,450 | `--zon` | geen (dun vak) | **#ffbc49** (geklipt, dun, schatting binnen de meting) / **#141516** |
| 50 baksteen | idem (rechterbuur) | 1660,1600,90,340 | `--zon --wb` | idem | **#433937** (zonder wb #453830; Commons 2010 staat tegen de zon in, overbelicht: `--schaduw` gaf #fffff5, **niet gebruikt**) |
| 45 baksteen | Mapillary 179678837371159 (2048×1536, bewolkt) | 1573,330,35,190 | bewolkt `--wb` | **1843,520,10,200** (wit kozijn van de buur, zelfde schaduw; factoren 1,08/0,99/0,93) | **#756767** (zonder wb #71686b) |
| 45 olijf kozijn | idem | 1433,700,14,170 | bewolkt `--wb` | idem | **#484438** |
| 52 baksteen | — | geen foto | — | — | **#433937** (= nr. 50, **geschat**) |
| 54 baksteen | — | geen foto | — | — | **#787074** (= nr. 49 uit plak 8, **geschat**) |
Geschat (niet gemeten): witte kozijnen (#e8e6dd), daken, kroonlijsten, ijzerwerk, klokwijzerplaat, accentstenen, roede-indeling.

## Gezien vs geschat
**Gezien:** 48 frontaal (assen, deuren, ramen, topgevel, kleuren), 50 gedeeltelijk schuin (traveeën, tuitgevel, pui), 45 grazend (erker, bogen).
**Geschat:** 52 en 54 volledig; alle daken; 50: aantal traveeën rechts (de foto kapt af) en de topgevelvorm; 45: indeling bovenste laag.

## Standpunten

```standpunten
1 foto:panden/noorderhaven-7/ref/cnh48b-43.jpg campos=-538.0,3.0,-58.0 look=-524.5,5.5,-37.0 fov=48
2 foto:mapillary/img/179678837371159.jpg campos=-576.5,2.0,-63.8 look=-580.0,5.0,-81.0 fov=50
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 48 en 50 vanaf de overkant: `?campos=-538.0,3.0,-58.0&look=-524.5,5.5,-37.0&fov=48`
- 52 en 54 vanaf de overkant: `?campos=-552.0,3.0,-50.0&look=-536.0,5.0,-30.0&fov=50`
- 45 vanaf de straat: `?campos=-576.5,2.0,-63.8&look=-580.0,5.0,-81.0&fov=50` (de Mapillary-pose zelf valt in het spel enkele meters ernaast)

## Straatdek
Ongewijzigd.
