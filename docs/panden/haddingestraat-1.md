# Haddingestraat, plak 1: nrs 38, (40-42), 44 (oostwand) en 41, 45 (westwand)

Gebakken volgens `docs/panden.md`: `scripts/bake/haddingestraat-1.mjs` → `public/models/haddingestraat-1.glb` (vijf gevelknopen op vijf BAG-panden, ~7,4k driehoeken, ~129 kB).

## Standpunten

```standpunten
1 mapillary:918150925694461
2 mapillary:482901902861358
3 mapillary:462537924811623
4 mapillary:904118113650675
5 mapillary:931646551003308
```

Vite `--url http://localhost:5394/`. Pose = OpenSfM zonder correctie (wijkt enkele graden af; GoPro-lens, sterk vervormd), dus maten komen uit de BAG-breedtes. Alle beelden: één sequence (Mapillary-gebruiker ankeric, 2018-09-04), CC BY-SA 4.0.

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `h38-voor` | 0014100010948948 (Haddingestraat 38, monument) | oranjerode machinale baksteen, breed drieledig raam met witte kozijnen | 5,3 m |
| `h4x-voor` | 0014100010919534 (geen adres, naast 40-42) | wit gepleisterd, twee rode plankendeuren met groene kozijnen, bakstenen penant | 6,4 m |
| `h44-voor` | 0014100010932255 (Haddingestraat 44, 44a / Nieuwstad 1) | Café d'Olle Grieze: wit pleisterwerk, pilasters, grijze lateien, groene kozijnen, zwarte plint | 12,1 m |
| `h41-voor` | 0014100010937338 (41, 41a, 41b, Entensgang 13) | bruinrode baksteen met witte banden (rechterrand van foto 482) | 6,4 m |
| `h45-voor` | 0014100010927658 (45-1…45a) | smal jaren-90 baksteenpand met etalage, balkonhek, uithangbord TATTOO | 3,9 m |

**Niet gebakken:** Haddingestraat 32 (0014100010927702): de enige foto (918150925694461) toont alleen een deurrand; de gevel is niet te onderscheiden van nr. 34-36. Open voor een betere foto.

## Opschriften

- 44: *Café d'Olle Grieze* (foto 2018 én OSM): zwarte vlag met toren (gezien), Heineken-schijf (gezien). 45: *TATTOO* rood uithangbord (gezien; OSM: Tattoo Willem).

## Gezien vs geschat

**Gezien:** 44 (wit pleister, pilasters, groene kozijnen, zwarte plint, vlag, Heineken), 919534 (rode deuren, penant, plint), 38 (groot raam), de tattoo-sign.
**Geschat:** alle bovenverdiepingen, kroonlijsthoogtes (BAG + marge), dakvormen, 41 en 45 (alleen onder scherpe hoek op beeld), de blinde rondbogen boven aan 44 (niet gebakken).

## Straatdek

`Haddingestraat` in `src/lib/streetProfiles.js`: stoep `betonDonker` (`#6b6761`, nieuw in `groundSurface.js`): donkere grijsbruine betonklinkers in halfsteensverband (Mapillary 462537924811623, 482901902861358), asfalt rijbaan met parkeerstrook en lichte granietband (BGT-asfalt blijft). Test: `tests/groundSurface.test.js`.
