# Jacobijnerstraat, plak 1

Script `scripts/bake/jacobijnerstraat-1.mjs` → `public/models/jacobijnerstraat-1.glb`: knopen `e39-west`, `j2-zuid`, `j3-noord`, `j5-noordoost`, `j5-hoek`, `j5-noord2`, `j5-oost`, `j12-zuid`; ~11,3k driehoeken, 172 kB, dezelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010927614 | Oude Ebbingestraat 39; Jacobijnerstraat 2–4b | **gebakken**: westgevel (klokgevel, 7,95 m) en zuidgevel (38,2 m: hoekpand ± 19,5 m + lager stuk, geschat). BAG-indeling: deze footprint is het hoekpand + de huizen ten oosten ervan; Plato (Oude Ebbingestraat 41-43, RCE 486061) is BAG 0014100010923190 en hoort bij plak oude-ebbingestraat-8 |
| 0014100010953390 | Jacobijnerstraat 3, 5 | **gebakken**: noordgevel (24,6 m), noordoostgevel (13,4 m), hoek en oostgevel van de vleugel; grotendeels geschat |
| 0014100010913465 | Jacobijnerstraat 12 | **gebakken**: zuidgevel (Spaarbank-Leesbibliotheek 1863, RCE 18532) |
| — | Oude Ebbingestraat 41 e.a. (Plato) | niet in dit plak (andere BAG) |

## Gezien vs geschat

- **Nr. 39 west, gezien**: bakstenen klokgevel met witte stucbanden en rolwerk, drie vensters op de eerste en één op de tweede verdieping, rond venster in de top, winkelpui met gebrandschilderd bovenlicht en de opschriften "KLEEDING N.C.HENSEN NAAR MAAT" (historisch geschilderd, nu Coffee Company met crèmekleurige zonneschermen). **Geschat**: hoogtes van de verdiepingen (± 0,4 m; uit de verhoudingen van de foto), klokvorm (vereenvoudigd, geen festoenen/medaillons), kleuren.
- **Zuidgevel, gezien**: zeven traveeën met hoge vensters, drie zonneschermen, leaded bovenlichten. **Geschat**: positie/aantal vensters, de lengte van het hoekpand (19,5 m), het lagere stuk 4a/4b (3 lagen, geen foto), schoorstenen.
- **Nr. 3-5, gezien** (Mapillary, schuin): pijlers van beton met glazen pui, bakstenen verdiepingen met vensterbanden, betonnen kroonlijst, mozaïek niet nagebouwd. **Geschat**: verdeling van de vensters, vleugel aan de oostkant; de BAG-schil staat op de gevellijn, daarom staat de glaswand gelijk met de gevel (de echte galerij is ± 2,5 m diep).
- **Nr. 12, gezien**: bruine baksteen, één hoog venster, brede witte kroonlijst, schilddak met lichte pannen. **Geschat**: vensterpositie (± 0,3 m), de zijmuren.

## Bronnen

Wikimedia Commons (CC BY-SA 3.0 nl, Effeietsanders, 2013-09-08): *LG-Groningen- 161.JPG* (pageid 28195619), *162* (28195620), *163* (28195665), *164* (28195667), *165* (28195666). Mapillary (CC BY-SA 4.0, 2020): 148792193887569, 1911346342366617, 256383082715637. RCE 18532 (nr. 12). Alleen in `.cache`, nooit in git.

## Straatdek

`STREET_PROFILES.Jacobijnerstraat = { stoep: 'klinkerOker' }` (oker-oranje klinkers op de stoep, rijbaan volgens de BGT); test in `tests/groundSurface.test.js`. Geen aparte straatdek-shots: de stoep staat in de vergelijkingsbeelden 1-2.

## Rondes

Vier vergelijkingsrondes (`.cache/panden/jacobijnerstraat-1/ronde1…4`). r1 eerste bak (kleuren te roze, 15k driehoeken, galerij verdween achter de schil); r2 gevelhoogtes opgehoogd (foto-overlay), eigen zuinig raam (`k.pane` → `win`), vleugelknopen; r3 nr. 12 kleiner raam en brede lijst, galerij gelijk met de gevellijn; r4 klokgevel iets lager, baksteen donkerder. Resterend verschil: gevelornament (festoenen, medaillons, rolwerk) vereenvoudigd, terras/fietsen/mensen ontbreken, het lagere stuk 4a/4b en de vleugel van nr. 3-5 geschat, mozaïek ontbreekt.

```standpunten
1 foto:panden/jacobijnerstraat-1/ref/28195619.jpg campos=-4,1.7,-84 look=7,5.5,-101 fov=48
2 foto:panden/jacobijnerstraat-1/ref/28195620-43.jpg campos=-2,1.7,-91 look=5.5,6.5,-102 fov=62
3 mapillary:148792193887569 h=1.7
4 mapillary:1911346342366617 h=1.7
```

## Herkleur (2026-12-25)

Baksteen `brick` `#45251c` → `#613427`, `brickD` `#391f18` → `#502b22`, nr. 3-5-hoek/vleugel `#5e2a20` → `#843b2d` (3×), `#3e231d` → `#573129` (×1,4); r4 had de baksteen nog donkerder gemaakt voor de oude shader. **Gezien**: rode/bruine baksteen (Mapillary/Commons, bewolkt). **Geschat**: de factor. Beton `#8e8c86`, stuc, dak niet aangeraakt.
