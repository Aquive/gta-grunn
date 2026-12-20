# Turfstraat, plak 1 (nr. 1, 3, 5, 4 en 6)

Gebakken volgens `docs/panden.md`: `scripts/bake/turfstraat-1.mjs` → `public/models/turfstraat-1.glb` (vijf gevelknopen, ~2,9k driehoeken, ~66 kB).

## Standpunten

```standpunten
1 mapillary:457074388722556
2 mapillary:802040270694296
3 mapillary:866316753922360
4 mapillary:211131187282535
5 mapillary:482467543056191 dx=2
```

Vite `--url http://localhost:5410/`. Spawn-URL's: `?campos=197.8,1.8,-173.6&look=207,2.7,-177.5&fov=83` (oneven kant), `?campos=202,2.1,-178.7&look=196,3,-170.6&fov=55` (even kant, richting de poort).

## BAG ↔ gevels

Straatrichting: oneven kant (oostwand) van noord naar zuid 7, 5, 3, 1; even kant (westwand) 6, 4, 2.

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `t1-voor` | 0014100010948878 (Turfstraat 1 / Singelstraat 2) | 1998: witte deur met patrijspoort, grijs gevatte glaspui, uitkragende glazen erker, donkerrode baksteen, 11,5 m | 7,8 m |
| `t3-voor` | 0014100010934615 | crème pleister, blauwgrijze plint, twee zwarte deuren met smeedijzeren roosters in oker kozijnen, groot raam, twee ramen boven | 4,6 m |
| `t5-voor` | 0014100010925048 | polychrome baksteen (crème/okerbanden, gekleurde bogen), groot wit raam, zwarte deur rechts, drie lagen | 5,3 m |
| `t4-voor` | 0014100010948875 (even) | lage baksteenwoning, witte kozijnen, wit-houten kroonlijst | 8,5 m |
| `t6-voor` | 0014100010955921 (even) | crème koetshuisrij, rode deur, rood pannendak | 8,1 m |

BAG-indeling gecontroleerd met de posetest: de gevelkaders van de BAG-blokken sluiten aan op de foto's (3 = de crème gevel met twee deuren; 5 = de polychrome gevel; 1 = het glas/baksteen-blok op het zuideind).
**Niet gebakken:** Turfstraat 2 (0014100010920504, hoek W.A. Scholtenstraat; geen foto, alleen een roze dakkapel op afstand).

## Bronnen (alleen vorm-/kleurreferentie, niet in git)

| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Mapillary 457074388722556, 809008749735556, 802040270694296, 905794510265712, 482467543056191 | CC BY-SA 4.0 | 2018-09-04 | 3, 5, straatdek |
| Mapillary 866316753922360, 211131187282535, 854012231868815 | CC BY-SA 4.0 | 2020-06 | 1, 4, 6 |

## Gezien vs geschat

**Gezien:** 3 (deuren, kozijnen, kleuren), 5 (bakstenen kleur, banden, groot raam, deur), 1 (deur, glaspui, erker), 6 (rode deur, crème wand), straatdek.
**Geschat:** alle bovenverdiepingen en dakvormen, 4 (alleen schuin op afstand), de raamindeling van 6, hoogtes.

## Opschriften

Geen winkelnamen of opschriften op deze gevels (wonen); alleen het blauwe straatnaambord "Turfstraat" (generator).

## Straatdek

`Turfstraat` in `src/lib/streetProfiles.js`: rijbaan en parkeerstrook blauwgrijze keien (`kinderkopjesGrijs`, gezien 2018-09-04 en 2020-06), stoep donkere roodbruine klinkers in strekverband (`klinkerDonker`) met granieten band en een rij blauwgrijze stenen. Test in `tests/groundSurface.test.js`. Open: de rij blauwe stenen langs de gevel is niet apart getekend.

## Rondes

4 vergelijkingsrondes (0 = nulmeting zonder pand; 1 = eerste bak; 2 = geveldetails + straatdek keien; 3 = stoepkleur; 4 = deur/ramen nr. 6). Per ronde alleen de betrokken standpunten opnieuw gedraaid (machine zwaar belast). Kopieën in `.cache/panden/turfstraat-1/ronde0…4/`.
