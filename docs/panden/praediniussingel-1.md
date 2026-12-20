# Praediniussingel, plak 1

Script `scripts/bake/praediniussingel-1.mjs` → `public/models/praediniussingel-1.glb`: knopen `p53-noord`, `p53-hoek`, `p53-west`, `p51-voor`, `p49-voor`, `p47-voor`, `p45-voor`;
~11,7k driehoeken, 180 kB, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010927639 | Praediniussingel 53 (hoekhuis) | **gebakken**: drie vlakken (noord 9,2 m, afgeschuinde hoek 4,2 m met balkon en topgevel, west 2,9 m); Mapillary 158746189880076, 231633499203606 |
| 0014100010946347 | Praediniussingel 51 | **gebakken**: crème steen op de begane grond, geschat in detail (zeer schuin gezien) |
| 0014100010920527 | Praediniussingel 49 | **gebakken**: geen eigen foto; indeling en balkon geschat naar de rij |
| 0014100010955933 | Praediniussingel 47 | **gebakken**: geschat (geen eigen foto, grazende beelden van de rij) |
| 0014100010906536 | Praediniussingel 45 | **gebakken**: geschat (idem) |

Opmerking: de Mapillary-pick voor nr. 51 (129037273374785) toont het Natuurmuseum (nr. 59), niet de gevel; niet gebruikt. BAG-indeling klopt met de foto's (53 = hoek met drie vlakken).

## Gezien vs geschat

- **53, gezien**: donkerbruine baksteen met crème banden (plint, cordon, dorpel- en lateiband, fries met ruitjes), twee bouwlagen onder zwart mansardedak, dakkapel met drie lichten, afgeschuinde hoek met smeedijzeren balkon, groot venster en topgevel met voluten, vier traveeën op de noordgevel met een gewelfde deur. **Geschat**: maten ± 0,3 m, positie per travee, dakdiepte, westgevel-details.
- **51–45, gezien**: hoge gevels (± 14 m) met donkerbruine baksteen, witte omlijstingen met boogstrekken, zware witte kroonlijst, mansardedak met dakkapel; 51 met crème gerustiek steen op de begane grond. **Geschat**: aantal en plaats van de traveeën, deuren, balkon op 49, hoogtes van 47/45.
- Opschriften: geen (woonhuizen).

## Straatdek

`STREET_PROFILES.Praediniussingel = { stoep: 'betonsteen', parkeren: 'asfalt' }`: asfalt met parkeervakken in asfalt (witte streepjes), brede grasberm met limes, grijsbruine betonstenen stoep (Mapillary 158746189880076, 2366093570193661, 2655517884589803). **Geschat**: kleur van de stoepsteen (foto's in de regen).

## Bronnen

Mapillary (CC BY-SA 4.0): 158746189880076, 231633499203606 (2022-12-29), 574876980739141, 2655517884589803, 3347741015498652 (2022-12-29), 2366093570193661, 1558371587871127, 238195674949648, 602275334375451 (2021-12-08), 218358799803258, 497527868265300 (2020-06-09). Alleen in `.cache`. Commons (Wutsje 2010) toonde de overkant (Ganzevoortsingel), niet gebruikt.

## Rondes (drie vergelijkingsrondes, `.cache/panden/praediniussingel-1/ronde1…3`)

r1 eerste bak: crème te geel/helder, 12,9k driehoeken; r2 crème en wit donkerder, plint 0,4 m, consoles en sluitstenen weg (11,6k); r3 doorlopende dorpel-/lateibanden en hogere vensters op nr. 53. Resterend verschil: de rij is alleen grazend gezien en dus geschat; fries/consoles vereenvoudigd; museum en bomen buiten het pand.

```standpunten
1 mapillary:158746189880076 h=1.7
2 mapillary:231633499203606 h=1.7
3 mapillary:574876980739141 h=1.7
```
