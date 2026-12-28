# Hoogkerk, hoek Kerkstraat × Hoendiep (plak 1): Schokker (Hoendiep 211/212), winkelstrookje, voormalig gemeentehuis (Hoendiep 210) en Café Welgelegen

Script `scripts/bake/hk-kerk-1.mjs` → `public/models/hk-kerk-1.glb`: zeven gevelknopen op drie BAG-panden (`sk-voor`, `sk-west`, `sk-winkel` op BAG `0014100010917409`; `gh-voor` op `0014100010910111`; `wg-zuid`, `wg-schuin`, `wg-oost` op `0014100010929233`). Geen van de drie was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`). De panden liggen in de westtegel `public/city-w4.json` (Hoogkerk): `scripts/bake/pandData.mjs` `bagPand()` zoekt nu ook in de tegels.
Ligging: het dorpscentrum van Hoogkerk is het kruispunt van de Kerkstraat (noord–zuid) met de Hoendiep (oost–west, het kanaal ligt aan de zuidkant). De Hervormde kerk (BAG `0014100010911095`, 1250, Hoendiep 210 / rijksmonument 18750) staat 30 m ten oosten van de Kerkstraat, achter de gevelwand van het Hoendiep (plak 2).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `sk-voor` | 0014100010917409 (1915, 6,81 m; hoek Kerkstraat) | Makelaardij John Schokker, voorheen Café Reijer (Hoendiep 211/212): rode baksteen, crème gebosseerd pleisterwerk beneden, twee deuren in blauwgrijs portaal, crème fries met opschrift MAKELAARDIJ JOHN SCHOKKER, schilddak met twee schoorstenen | 12,91 m | Commons 'Hoogkerk, het voormalige gemeentehuis in straatzicht foto7' (2013-08-25, frontaal over het water), Commons 'Café Reijer (rechts/left)' (2014-04) |
| `sk-west` | idem | westgevel aan de Kerkstraat: twee assen | 7,30 m | schuin uit Commons 'Café Reijer (left)' (2014); asverdeling geschat |
| `sk-winkel` | idem | winkelstrookje (bruine baksteen, winkelpui met luifel, twee bovenramen, zwart bord JOHN SCHOKKER) | 6,39 m | straatzicht 2013 |
| `gh-voor` | 0014100010910111 (1916, 7,56 m; gemeentelijk monument) | links het gemeentehuis: 5 assen, rode baksteen met witte banden, sierfries onder de dakrand, boogportaal met GEMEENTEHUIS; rechts het Jugendstil-aanbouwtje (oranje pijlers, getrapte topgevel, balustrade) | 17,91 m | Commons 'Hoogkerk - voormalig gemeentehuis (links/rechts)' (2014-04-25), straatzicht 2013; aanbouw alleen schuin |
| `wg-zuid` | 0014100010929233 (1915, 9,44 m; hoek) | Café Welgelegen (nu Hairstudio Marion), Hoendiep-gevel: oranjerode baksteen met crème banden en tandlijsten, balkondeur, shopfronts | 11,07 m | Commons 'Hoogkerk - café Welgelegen' (2014-04) |
| `wg-schuin` | idem | afgeschuinde hoek met balkon | 1,86 m | idem |
| `wg-oost` | idem | Kerkstraat-gevel (oostwand) | 5,00 m | idem |

Opschriften: MAKELAARDIJ JOHN SCHOKKER (fries, serif), JOHN SCHOKKER (bord winkelstrook), GEMEENTEHUIS (cartouche). Café Reijer heet nu makelaar; Hairstudio Marion (OSM, `Hairstudio Marion` op de gevel van Welgelegen) is niet als bord nagebouwd (Welgelegen heeft alleen kozijnen en luifels).

## Bronnen (alleen kijkmateriaal, niet in git; coördinaten gecontroleerd: Hoogkerk, categorie Buildings in Hoogkerk)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze), allemaal CC BY-SA 3.0: File:Hoogkerk, het voormalige gemeentehuis in straatzicht foto7 2013-08-25 10.21.jpg (4249×3187, 53.21579 N 6.50076 E), File:Hoogkerk - Café Reijer (rechts).jpg en (left).jpg (2014-04), File:Hoogkerk - voormalig gemeentehuis (links).jpg en (rechts).jpg (2014-04-25), File:Hoogkerk - café Welgelegen.jpg (2014-04). Mapillary (alleen oriëntatie; dashcam/gewone auto-opnamen 2015-06-23, 2019-08-15, 2020, opgehaald via de officiële API voor dit gebied): 3485044698265130, 506509443820725, 1117753975376513.
De foto's op ref/ zijn 3:2 → 4:3 bijgesneden (midden) of vierkant → grijze zijbanden, voor `verify-pand`.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon]`; geen witkozijn/neutraal vak in dezelfde zon op de straatzicht-foto: de betonnen kade gaf wb-factoren tot 1,56 (niet neutraal), dus géén wb)
| Pand | Foto | Meetvak | Modus | **hex in script** |
|---|---|---|---|---|
| Schokker baksteen | straatzicht (1600×1200, bijgesneden schaal) | 428,500,32,85 | `--zon` | **#897467** (in spelzon #a68b76) |
| Schokker crème fries | idem | 82,456,75,15 | `--zon` | **#c4af7f** |
| Schokker crème beneden | idem | 80,628,50,10 | `--zon` | **#b6a591** |
| Schokker blauwgrijs portaal | idem | 354,630,14,90 | `--zon` | **#5e605d** |
| Schokker dak | idem | 130,360,200,50 | `--zon` | **#34373c** |
| Winkelstrook baksteen | idem | 840,545,60,40 | `--zon` | **#86756d** |
| Gemeentehuis baksteen | idem | 1156,610,28,100 | `--zon` | **#856f63** (rechts-foto bewolkt: #a98878, geschat) |
| Jugendstil-pijler oranje | gh-rechts | 898,430,20,400 | bewolkt | **#c98a62** (geschat; foto #cf8f68) |
| Welgelegen baksteen | welgelegen | 280,470,80,100 / 1220,470,100,120 | bewolkt | **#ab7863** (gemiddelde van #b9856e en #9e6c58, geschat) |
Geschat (niet gemeten): crème en wit van Welgelegen/gemeentehuis, daken van gemeentehuis en Welgelegen, kozijnkleuren (donkergroen #27342f, wit #d6d0c8), plinten, deuren, Jugendstil-topgevel.

## Gezien vs geschat
**Gezien:** Schokker voorgevel frontaal (assen, raamhoogtes, portaal, fries, dak); gemeentehuis 5 assen (straatzicht, camerafit), Jugendstil-assen via een 1D-projectie op de assen van het gemeentehuis; Welgelegen: assen via camerafit op de footprinthoeken.
**Geschat:** hoogtes (schaal uit camerafit en aangenomen vloerpeil), Schokker westgevel, winkelstrook pui, Jugendstil-details, daken (nok uit foto, diepte uit BAG), schoorstenen, balkons.

## Standpunten

```standpunten
1 foto:hk/ref/straatzicht.jpg campos=-4370.3,2.5,394.5 look=-4370.3,2.5,350 fov=44
2 foto:hk/ref/welgelegen.jpg campos=-4381.0,1.6,379.3 look=-4406.7,5.3,364.0 fov=26
3 foto:hk/ref/gh-rechts.jpg campos=-4341.6,1.6,362.5 look=-4352.0,4.5,356.0 fov=50
4 foto:hk/ref/reijer-links.jpg campos=-4393.5,1.6,375.8 look=-4384.0,4.5,362.0 fov=46
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
Spawn: `?campos=-4370.3,2.5,394.5&look=-4370.3,3.5,350&fov=44`
- Schokker, winkelstrook en gemeentehuis vanaf de overkant van het water: `?campos=-4370.3,2.5,394.5&look=-4370.3,3.5,350&fov=44`
- Café Welgelegen en de Kerkstraat-gevel vanaf het kruispunt: `?campos=-4381.0,1.6,379.3&look=-4406.7,5.3,364.0&fov=40`
- Gemeentehuis en aanbouw vanaf het oosten: `?campos=-4341.6,1.6,362.5&look=-4352.0,4.5,356.0&fov=50`

## Straatdek
Ongewijzigd.
