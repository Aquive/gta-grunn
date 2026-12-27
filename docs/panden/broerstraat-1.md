# Broerstraat, plak 1: alleen Oude Boteringestraat 24 (oostgevel met bordes)

Script `scripts/bake/broerstraat-1.mjs` → `public/models/broerstraat-1.glb`: één knoop `ob24-oost` op BAG 0014100010934571 (vrijstaand voormalig gerechtsgebouw, 8,63 m breed gevel aan het oosten, uitsteek 0,12 m); 474 driehoeken, 12 kB, +0 draw calls.

Spawn: `?x=-122&z=11&h=0` (kijk naar het westen, het grijze pand met bordes voor je)

## BAG-controle
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010934571 | Oude Boteringestraat 24 | **gebakken**: de oostgevel (8,6 m; de lange zijden en de westgevel niet gezien). Vrijstaand pand, geen gedeelde muur aan de oostzijde |
| 0014100010938870 | Oude Kijk in 't Jatstraat 21 (hoekpand) | **niet gebakken**: de enige foto (Mapillary 4380101768668262, 2018-09-04) wordt grotendeels door fietsers geblokkeerd en toont alleen een hoek van het pand: geen bruikbare gevel |
| 0014100010913440 | Oude Boteringestraat 26 | **niet gebakken**: de triage-foto's c62076945 (Academiegebouw 1188) en c63559167 (kroegbord van The Dog's Bollocks, OB 17) tonen een ander pand. Commons 'Rechtbank gebouw (voormalig) 1510-158' (53.219318, 6.564652, 2015) toont een gestreepte renaissancegevel met bordes; dat die op BAG 913440 staat is niet bevestigd (geen posetest gedaan): vervolgwerk |
| 0014100010913441, 0014100010906498 | Broerstraat 11, Broerstraat 1/3 | niet gebakken (opdracht) |

Geen van de zes BAG-id's was eerder gebakken.

## Gezien vs geschat
**Gezien:** (Mapillary 844378519500142, 2020-05-09, schuin en gekanteld, 17 m): grijze gevoegde pleistergevel, crème omlijsting van de dubbele groene deur met bovenlicht, vijf treden met ijzeren leuningen, twee hoge ramen met groene kozijnen, schelpreliëfs erboven.
**Geschat:** alle maten (breedte uit BAG, hoogtes van deur/ramen uit de verhouding tot de deuromlijsting), de asindeling links van de deur, de hoogte van de kroonlijst (7,4 m) en het dak (de foto toont de bovenrand niet), crème, groen, leuningen niet gebouwd.

## Gemeten kleur (`scripts/fotokleur.mjs`)
Pleister: Mapillary 844378519500142, vak 940,610,150,35, `--schaduw --wit 776,590,12,50` (crème deuromlijsting in dezelfde schaduw, #b5b2a0, niet overbelicht; ICC Display P3 → sRGB door het script) → **#6a6a6c**. Een hoger wandvak (878,102,58,102) gaf #99a1ad (lichter, hemellicht): niet gebruikt, dus de wandkleur is onzeker. Crème #e6e0cc, groen #1f3a30, dak #606068: geschat.

## Standpunten
```standpunten
1 mapillary:844378519500142
```
De overlay laat de vorm kloppen (deur, twee ramen, bordes); de foto toont het pand hoger boven de ramen dan het model (de kroonlijst staat buiten beeld), dus de hoogte van de gevel is een ondergrens. Beoordeeld in het referentielicht (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 844378519500142 (2020-05-09), 4380101768668262 (2018-09-04, niet gebruikt). Commons (alleen bekeken): 'Rechtbank gebouw (voormalig) Groningen 1510-157/158' (CC BY-SA 4.0, J. Geerling, 2015).

## Straatdek
Ongewijzigd.
