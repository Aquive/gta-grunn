# Pelsterstraat, plak 2: nr. 19 (rijksmonument) en 17 (westwand); 14, 16 en 21 niet gebakken

Script `scripts/bake/pelsterstraat-2.mjs` (hulpjes `huisKit.mjs`) → `public/models/pelsterstraat-2.glb`: twee gevelknopen (`ps19-voor`, `ps17-voor`).
Geen van de vijf BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Pelsterstraat loopt NNW (Vismarkt) → ZZO; oneven = westwand (gevels kijken naar het oosten; kijkend naar de gevel is links = zuid), even = oostwand.

```standpunten
1 foto:panden/pelsterstraat-2/ref/Pelsterstraat_19-43.jpg campos=-2.5,1.7,307 look=-9.5,5.2,306.3 fov=50
2 foto:panden/pelsterstraat-2/ref/Pelsterstraat_19-43.jpg campos=-2,1.7,320 look=-10,6,302 fov=60
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron / gezien vs geschat |
|---|---|---|---|---|
| `ps19-voor` | 0014100010927696 (Pelsterstraat 19, rijksmonument 18651) | gebosseerd grijsgroen stuc, drie assen, crème omlijstingen en kroonlijst met consoles, zwarte kozijnen, portaal links, zwarte plint | 6,41 m | Commons 'Groningen Pelsterstraat 19.JPG' (frontaal, bewolkt, CC BY-SA): gezien; verticale maten ×0,95 op de BAG-hoogte; bosseringen niet nagebouwd |
| `ps17-voor` | 0014100010927680 (Pelsterstraat 17, 1988) | oranje baksteenpijler (zuidzijde), rest wit tegelwerk met grote witte kozijnen, winkelpui met blauwe luifel | 6,62 m | alleen als rechterbuur op de foto van nr. 19 (schuin, deels) gezien: indeling en pui grotendeels geschat; opschrift 'House of …' niet volledig leesbaar, niet nagebouwd |

**Niet gebakken (geen bruikbare foto):** BAG 0014100010944566 (Pelsterstraat 21), 0014100010941727 (14) en 0014100010933728 (16). De Commons-foto 'Pelsterstraat 12.jpg' toont 12 (BAG 944515, niet in de plak) met van 14 slechts een rand; RCE-foto's 20092323/24 en 20094189-94 tonen andere panden. Mapillary dekt dit deel niet (0 beelden).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600): File:Groningen Pelsterstraat 19.JPG, File:Pelsterstraat 12.jpg, File:De Slegte, Groningen.jpg (Pelsterstraat 6/8, ander pand), RCE-overzichten 20092323/20092324. Geen Mapillary, geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --bewolkt`; overal bewolkt, dus **geschat**, geen wb: geen wit kozijn in een eigen vak buiten de crème omlijsting)
| Deel | Foto | Meetvak | **hex in script** |
|---|---|---|---|
| 19 pleister | Commons 19 (1920×2560) | 302,522,128,754 | **#878682** |
| 19 crème omlijsting | idem | 661,1566,35,638 | **#b5b3ab** |
| 19 plint | idem | 766,2192,750,70 | **#4b4d4e** |
| 17 baksteen (pijler) | idem | 1440,800,70,900 | **#82756a** |
| 17 tegelwerk | idem | 1792,1195,110,70 | **#c5c5c9** |
Geschat zonder meting: kozijnen (#1d2022), daken, deur, luifelband (#1f3a6a), etalageglas.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 19 frontaal vanaf de overkant: `?campos=-2.5,1.7,307&look=-9.5,5.2,306.3&fov=50`
- 19 en 17 schuin vanaf het zuiden: `?campos=-2,1.7,320&look=-10,6,302&fov=60`

## Straatdek
Ongewijzigd.

## Rondes en kosten
Ronde 1: 2 standpunten (standpunt 2 stond in een buurmuur, genegeerd); de vorm van 19 (drie assen boven, twee ramen + portaal beneden, plint, kroonlijst) en de verhouding met 17 kloppen; geen verbeterronde nodig. Het kleurverschil (19 rendert lichter/beiger dan de olijfgrijze foto) komt van de bewolkte meting (geschat).
Kosten: ~1,5k driehoeken, 33 kB, +0 draw calls; glb-coplanar 1,1 m².
