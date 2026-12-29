# Rapport glel6-whs (Grote Leliestraat 6 + Westerhavenstraat 1)

## Grote Leliestraat plak 6 — gebakken (3 van 6 panden)
Script `scripts/bake/grote-leliestraat-6.mjs`, doc `docs/panden/grote-leliestraat-6.md`, GLB `public/models/grote-leliestraat-6.glb`: 1908 driehoeken, 45 kB, +0 draw calls.
- GL 34-3/34-5 (BAG 0014100010932313): donkere baksteengevel, 5 boogramen, witte omlijsting/kroonlijst, plint.
- GL 34-9/34-15 (0014100010960219): zelfde gevellijn met witte poort + hekwerk en twee ramen.
- GL 31 (0014100010928155): wit modern huis met glaspartijen.
Niet gebakken: GL 34-11/17 (949441), GL 37 (926617), GL 39 (935158): geen bruikbare foto (Commons-treffers uit plakken.json zijn andere straten: Havenstraat/Zoutstraat).
Kleur: eigen meting baksteen (`--schaduw --wit`, 1396138807428066) gaf #b9a8a7 = lila-roze in het spel terwijl de foto donkerbruin is (wit-anker L 0,53 te donker) → verworpen, baksteen **geschat** op #686059 (analogie GL 4, zelfde straat). GL 31 wit overbelicht → geschat #e9e6dc. Vakken/foto's staan in de doc, herrekenen mogelijk.
Spawn (zomerlicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`): `?campos=-545,2,-225&look=-548.5,2.3,-215.1&fov=60` (34-3), `?campos=-537,2,-228&look=-540,2.5,-221&fov=70` (poort), `?campos=-539,2,-217&look=-549.7,3,-227.4&fov=60` (31).
Verificatie: `verify-pand` gedraaid (3 standpunten); de Mapillary-poses vallen niet exact samen met het spelbeeld (generatorbuurpanden en straatprofiel verschillen), vorm daarom beoordeeld via eigen spelshots (gevel, poort, nr. 31). Volledige suite: 381 bestanden / 4226 tests groen.

## Westerhavenstraat plak 1 — NIET gebakken
Geen bruikbaar beeld voor de zes panden (949225, 040020565, 958152, 956325, 936780, 956363): Mapillary alleen dashcam 1920×1080 2020–2021 (tegenlicht, bouwnet/steigers 2021-04, pose-afwijking meters), de scherpe 2020-07 telefoonbeelden tonen het pand alleen aan de beeldrand; Commons: 62101637 = Westerkade 16 (ander pand), 15319621 = luchtpanorama, 78424322 = marktfoto zonder gevels. Street View-sleutel ontbreekt. Voorstel: wachten op sleutel of een nieuwe Mapillary-rit; 949225 (13 m, donkere baksteen/Westerkade 24) heeft bij Street View de beste kans.

## Zorgpunten voor de backlog
- Wit-anker bij schaduwgevel gaf hier een veel te lichte/roze hex (L 0,53 anker): de `--schaduw --wit`-regel zou bij anker L < ~0,6 een waarschuwing moeten geven.
- Mapillary 2018-rit in Grote Leliestraat-SW-deel kijkt alleen vooruit: GL 37/39 alleen met Street View.
