# Grote Markt 48, 49 en 50a (oostelijk deel noordwand)

Gebakken model volgens `docs/panden.md`. Het script is `scripts/bake/grote-markt-48-50.mjs` en schrijft `public/models/grote-markt-48-50.glb`. Volgorde van links naar rechts gezien vanaf de markt: GM48, GM49, GM50a (GM47, de rode halsgevel, is de linkerbuur en staat hier niet in).

| Knoop | BAG | Gevel | Bron maten |
|---|---|---|---|
| `gm48-voor` | 0014100010934654 | 6,9 m, donkerbruine baksteen, 2 verdiepingen op een hoge donkere pui (6,0 m), consolelijst 14,1 m, mansardekap met geveltje tot ~16,9 m | BAG-breedte; hoogtes uit Commons 63502891 (70 px/m op de gevelbreedte, stoep = 0) |
| `gm49-voor` | 0014100010913494 | 7,7 m, wit gepleisterd, neogotische spitsboogvensters, groot achthoekig roedenvenster, kroonlijst 14,35 m | BAG-breedte; Commons 56998346 (138 px/m op de BAG-breedte) |
| `gm50a-voor` | 0014100010955938 | 4,83 m, gele baksteen met speklagen, rondboogvenster boven, deklijst 15,4 m | BAG-breedte; Commons 56998346 (alleen de linker ~1,3 m zichtbaar) |

## Bronnen

Alleen als vorm- en kleurreferentie. Ze staan lokaal in `.cache/panden/gm-oost2/ref/` en komen niet in git of in het spel.

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| [Commons 56998346 "Grote Markt 49.jpg"](https://commons.wikimedia.org/?curid=56998346), Hardscarf, CC BY-SA 4.0 | 2017-02-12 | frontaal vanaf de markt (noord, iets omhoog) | assen, hoogtes en indeling GM49; linkerrand GM50a; rechterrand GM48; standpunt 1 |
| [Commons 63502891 "Groningen - Grote Markt 48-54.jpg"](https://commons.wikimedia.org/?curid=63502891), Rudolphous, CC BY-SA 4.0 | 2016-02-13 | vanaf de markt, ~27 m af, licht omhoog | GM48 volledig (assen, ramen, lijst, mansarde, geveltje); standpunt 2 |
| RCE-monumentregister 18475 | — | — | alleen als context; de straatref koppelt de 1669-halsgevel aan GM48, maar die is de rode buur (GM47) |
| BAG / `public/city.json` | — | — | gevellijnen, breedtes, goothoogtes (GM48 15,1 m, GM49 14,3 m, GM50a 15,9 m) |

Mapillary is geprobeerd (4 beelden uit 2024 bij de markt), maar die kijken over het plein en niet naar deze gevels; niet gebruikt.

**Gezien:** assen en ramen GM48 en GM49; het venster-/bandenritme GM49; de bovenste rijen en bandhoogtes van GM50a (linkerzijde); kleuren per vlak.

**Geschat:**
- de diepte van lijsten en dorpels;
- de pui van GM48 (etalage, deurplaats) en GM50a (alles rechts van de deur: de foto toont maar 1,3 m van de gevel), en de vensterbreedte/-positie op GM50a (2,3 m, gecentreerd);
- de vorm van het bladwerk in de fries van GM49 en van de kruisbloemen;
- de dakkapel van GM48 en de dakvlakken (de dakhelling is een schatting);
- het Telfort-logo is vereenvoudigd (schijf met letters).

## Standpunten

```standpunten
1 foto:panden/gm-oost2/ref/commons-56998346.jpg campos=22.1,1.7,140.7 look=31.15,1.7,158.55 fov=46.4 r=0.855
2 foto:panden/gm-oost2/ref/commons-63502891.jpg campos=27.9,1.6,130 look=40.1,4.3,154 fov=64
```

## Kosten en rondes

- 7.407 driehoeken voor de drie gevels samen (baksteen 623, natuursteen 4.031, schrijnwerk 2.396, glas 97, dak 72, ijzer 96, neon 92), GLB 569 kB. Geen extra draw calls (dezelfde 3 groepen).
- 4 rondes (kopieën in `.cache/panden/grote-markt-48-50/ronde1..4/`). Ronde 1: geometrie klopt, maar mansardekap helde naar voren (dakkapel verdween), GM49 kreeg een baksteenpatroon, gevelsieraad zat achter het muurvlak. Ronde 2: rechtgezette foto's vragen een shift-lens-camera (`r=` in het standpunt, zie `scripts/verify-pand-gm-oost2.mjs`). Ronde 3-4: dak, tegelkleur, SCOTCH&SODA-letters.
- Standpunt 1 is een rechtgezette foto: de variant `scripts/verify-pand-gm-oost2.mjs` rendert met horizontale blik en snijdt bij (`r` = rij van de horizon). Viewport volgt de beeldverhouding van de foto.

## Open verschillen (vooral buiten het pand)

- Het kioskje `0014100010946489` (2,8 m hoog) staat voor de pui van GM49/GM50a en verbergt de begane grond in standpunt 1.
- Het BAG-dak van GM49 (schil) is hoger en steiler dan het lage schilddak in de foto; het blijft boven de kroonlijst uitsteken.
- Glas leest in het spel donkerder dan de lucht-weerspiegeling in de foto's.
- De gevels GM47 (rode halsgevel) en GM50a-rechts zijn niet gebakken.

**Materiaal:** het witte pleister- en stucwerk van GM49 is `pleister`; plint en Telfort-letters blijven `natuursteen` (override in `placements.json` op `gm49-voor`, in het script `mat('pleister')`).

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): SCOTCH&SODA → MODE; Telfort → TELEFOON (paarse schijf blijft als vlak).
