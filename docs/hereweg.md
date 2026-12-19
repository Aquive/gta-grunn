# Hereweg → Van Mesdagkliniek (speelgebied-uitbreiding)

Opdracht van de gebruiker: "voeg de hereweg toe tot aan Van Mesdag ongeveer". Eén weg met een buffer van 75 m aan
weerszijden (een bouwblok diep, zoals de Paterswoldseweg), vanaf het spoorviaduct (zuidrand van de binnenstad,
z ≈ 1060) naar het zuidzuidoosten tot de Verlengde Hereweg bij de Helper Westsingel (z ≈ 2060). Onderweg: de
Rabenhauptstraat/J.A. Feithstraat, de Willemstraat en Fongersplaats, de Zuiderbegraafplaats (west), het **Sterrebos**
op de hoek Waterloolaan/Helperzoom (als eigen vorm, zodat het bosje heel blijft), de kruising met de **Máximaweg**
(de Zuidelijke Ringweg/N7 ligt daar in de tunnel onder het Zuiderplantsoen en is geen weg in het spel) en de voorkant
van de **FPC Dr. S. van Mesdagkliniek** (oostkant, z 1690..2005). "Van Mesdag" is de kliniek: de Mesdagstraten liggen
in de Schildersbuurt (west), niet aan de Hereweg.

## Spawnlinks (hereweg)
- Begin, net ten zuiden van het spoorviaduct, kijkrichting zuid: `?x=372&z=1120&h=3.14` (hereweg-begin)
- Sterrebos / Waterloolaan (gescheiden rijbanen): `?x=475&z=1453&h=3.14` (hereweg-sterrebos)
- Kruising Máximaweg (ringweg in de tunnel eronder): `?x=535&z=1590&h=3.14` (hereweg-maximaweg)
- Van Mesdagkliniek: `?x=633&z=1866&h=3.14` (hereweg-mesdag)

## Code
| Wat | Waar |
|---|---|
| Middellijn, Sterrebos, vormen, ophaaltegels, caches, speel-bbox | `src/lib/hereweg.js` (`hwShapes` in `lib/hoogkerk.js` `playShapes`) |
| Herewegtegels `h0..h1` (800 m-stroken vanaf core.maxZ + 150, x ≥ core.minX + 400; bit 20+k in het contextmasker) | `src/lib/cityTiles.js` `tileOf`, `tileBit`, `HEREWEG_FIRST_BIT` |
| Lijn 50 (Haren; haltes Vechtstraat, Zuiderplantsoen, Thomsonstraat) in de lijnkeuze, max. 32 routes | `scripts/build-city.mjs` (blok buslijnen) |
| Parkeervakken samenvoegen uit alle ruwe caches (zonder netwerk) | `scripts/derive-parkeervakken.mjs` |
| Tests | `tests/hereweg.test.js`, `tests/cityTiles.test.js` (h-tegels), `tests/playArea.test.js` |

## Data en ophalen (eigen cache `.cache/hw`, gedeelde caches alleen gelezen)
```
node scripts/fetch-hoogkerk.mjs --hw            # OSM + 3D BAG (één tegel oostkant), BAG-gebruiksdoel, RCE, PDOK-luchtfoto
node scripts/fetch-pw-gemeente.mjs --hw         # gemeente: bomen, lichtmasten, verkeerslichten, …, parkeervakken
npm run build:city && npm run fetch:bgt && node scripts/fetch-ahn.mjs && npm run build:city
npm run build:context && node scripts/derive-parkeervakken.mjs && npm run build:wegwijzers
```
OSM en 3D BAG kwamen grotendeels al uit de contextring (tot lat 53,2054) en de Paterswoldseweg-tegels (tot lon 6,578);
alleen de oostkant van het zuidelijke deel (kliniek, Helper Westsingel) was nieuw. `public/gtfs.json` dekte de haltes
al (stadsbounds), dus geen nieuwe GTFS-filtering. Bronnen (allemaal al in `src/credits.js`/README): OSM (ODbL),
3D BAG, BAG, BGT, AHN4, PDOK-luchtfoto, gemeente Groningen (bomen, straatobjecten, parkeervakken), NDW-borden, OpenOV-GTFS.

## Gezien vs geschat
- **Gezien (OSM/BGT/BAG/gemeente):** tracé, rijstroken, gescheiden rijbanen bij de Waterloolaan en de Máximaweg,
  vrijliggende fietspaden aan beide kanten, bushaltes, bomen, lantaarns, verkeerslichten, bebouwing (3D BAG LoD2.2).
- **Geschat:** niets nieuws; de gevels komen uit de generator (BAG-schil + gebruiksdoel + luchtfoto-dakkleur).

## Open punten
- De ringweg-tunnel en het Zuiderplantsoen-deksel zijn niet nagebouwd (alleen het maaiveld erboven).
- De Van Mesdagkliniek staat als BAG-schillen met generator; hek/muur rond het terrein niet apart gemodelleerd.
