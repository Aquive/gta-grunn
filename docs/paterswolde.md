# Paterswoldseweg → Hoornseplas (speelgebied-uitbreiding)

Opdracht van de gebruiker: "Breid uit via de Paterswoldseweg richting Hoornsemeer, 1 weg." Eén weg met een buffer van
75 m aan weerszijden (villa's, jaren-30-woningen, Wielewaal/Van Swieten, Corpus den Hoorn-west), het terrein van het
Martini Ziekenhuis (grenst aan de weg) en aan het eind de **Hoornseplas** met zandstrand, ligweide, strandkiosk en
zwemzone. De grote Hoornsemeer (oostelijk, gemeente Groningen/Haren) valt erbuiten: het zwemstrand met ligweide aan
de noordoever dat bedoeld is, hoort bij de Hoornseplas (Eelderwolde, gem. Tynaarlo).

## Spawnlinks (paterswold)
- Begin van de weg, net ten zuiden van het spoorviaduct, kijkrichting zuid: `?x=-578&z=1300&h=3.14` (paterswold-begin)
- Onder de A7 door: `?x=-470&z=1990&h=3.14` (paterswold-a7)
- Halverwege, bij het Martini Ziekenhuis: `?x=-805&z=3000&h=3.5` (paterswold-martini)
- Strand Hoornseplas, kijkrichting het water in: `?x=-905&z=4458&h=3.14&time=14:00&date=2026-07-15` (paterswold-strand)
- Strandkiosk en Kaapse Baan: `?x=-960&z=4400&h=3.14` (paterswold-kiosk)

## Code
| Wat | Waar |
|---|---|
| Vormen, middellijn, plas, strand, ligweide, Martini, zwemzone, ophaaltegels, caches | `src/lib/paterswolde.js` (`pwShapes` in `lib/hoogkerk.js` `playShapes`) |
| Zuidtegels `s0..s4` (800 m-stroken vanaf core.maxZ + 150, alleen x < core.minX + 400) | `src/lib/cityTiles.js` `tileOf(x, core, z)`, `tileBit`; context-masker `src/context.js`, BGT `lib/bgt.js assignGroundTiles`, `scripts/build-context.mjs` |
| BGT in de corridor in het raster-frame (zoals de BAG daar) | `scripts/bgt-ground.mjs` `toLocal` |
| Plaspeil (0,35 m onder het strand, talud i.p.v. kade, zandkleurig bij het strand) | `scripts/build-city.mjs` (blok Hoornseplas: `w.park`, `w.plas`, `w.banks = 't…'`), `src/canals.js` `TALUD_SAND` |
| Zandstrand (BGT halfverhard + fysiek voorkomen "strand en strandwal" → materiaal `zand`) | `src/lib/groundSurface.js` `materialFor`, `SURFACE_MATERIALS.zand` |
| Strandleven: handdoeken, parasols, zwemmers, bootjes (+4 draw calls; drukte uit maand/uur/regen) | `src/hoornseplas.js` + `beachLife`/`spotsIn` in `lib/paterswolde.js`; `?plas=0` = uit |
| Tests | `tests/paterswolde.test.js`, `tests/cityTiles.test.js` (zuidtegels), `tests/playArea.test.js` |

## Data en ophalen (alles in `.cache/pw`, gedeelde caches alleen gelezen)
```
node scripts/fetch-hoogkerk.mjs --pw osm bag vbo monumenten aerial   # OSM-API, 3D BAG, BAG-WFS, RCE, PDOK-luchtfoto
node scripts/fetch-pw-gemeente.mjs   # gemeente Groningen (bomen, lichtmasten, …) → .cache/pw/{bomen,objecten}.json
npm run build:city && npm run fetch:bgt && node scripts/fetch-ahn.mjs && npm run fetch:gtfs && npm run build:city && npm run build:context
```
Bronnen (allemaal al in `src/credits.js`/README): OSM (ODbL), 3D BAG, BAG (gebruiksdoel), BGT, AHN4, PDOK-luchtfoto,
gemeente Groningen (bomen, straatobjecten; de plas ligt in Tynaarlo: daar alleen OSM-bomen en heuristische laanbomen),
NDW-verkeersborden (bestaande stadsbox dekt de corridor), OpenOV-GTFS.

## Gezien vs geschat
- **Gezien (OSM/BGT/BAG):** tracé, fietspaden (vrijliggend, beide zijden), bushaltes, bebouwing (3D BAG LoD2.2),
  water, strandvlak, zwemzone, kiosk (BAG 0017100000004558, 1980), toiletgebouwtjes, parkeerterrein Kaapse Baan.
- **Geschat:** plaspeil 0,35 m onder het strand (zandig talud het water in; geen AHN-meting over water), drukte op het
  strand per maand/uur, aantal en soort bootjes (zeilbootjes/waterfietsen; de plas is een zwemplas, bootjes beperkt).
- **Niet gebakken:** de strandkiosk is een klein, sober paviljoen zonder herkenbare vorm; geen Leuven-ronde gedaan
  (BAG-schil + generator). Kaap Hoorn (restaurant bij de jachthaven) ligt aan de Hoornsemeer, net buiten de plasbuffer.

## Open punten
- Strand ligt vlak op straatpeil; het echte strand loopt flauw af naar het water. Een AHN-maaiveld zoals in het
  Noorderplantsoen (`lib/plantsoenTerrain.js`) zou dat geven.
- A7-viaduct over de Paterswoldseweg (z ≈ 1915) komt uit OSM (`bridge=yes`, `layer=1`): nakijken na de AHN-kalibratie.
- Contextring is een rechthoek: met de zuidregio's groeit hij tot z ≈ 5300; buiten de opgehaalde regio's (lon < 6,540)
  is hij leeg (alleen grond).
