# Ossenmarkt, plak 1: nr. 4-4a, 5, 6, 7 en 8

Gebakken volgens `docs/panden.md`: `scripts/bake/ossenmarkt-1.mjs` → `public/models/ossenmarkt-1.glb` (zes knopen).

## BAG ↔ gevels (op beeld gecontroleerd)
| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `o4-voor` | 0014100010946480 (Ossenmarkt 4) | Sichtermanhuis, linkerhelft (rijksmonument 18610) | 10,60 m | Commons-panorama 2011 |
| `o4a-voor` | 0014100010939210 (Ossenmarkt 4a) | Sichtermanhuis, rechterhelft met portaal | 10,88 m | Commons-panorama 2011 |
| `o5-voor` | 0014100010953479 (Ossenmarkt 5, Pro Facto) | renaissancegevel 1624, rijksmonument 18611 | 15,15 m | Commons 'Groningen - Ossenmarkt 5.jpg' (frontaal) |
| `o6-voor` | 0014100010930490 (Ossenmarkt 6, 6a) | classicistische gevel met fronton, rijksmonument 18613 | 15,20 m | Commons 'Ossenmarkt 6 - 18613.jpg' (frontaal) |
| `o7-voor` | 0014100010928166 (Ossenmarkt 7, Bout Advocaten) | hoekhuis, drie lagen, schilddak | 15,21 m | Commons 1900-1910 + panorama |
| `o8-voor` | 0014100010914040 (Ossenmarkt 8) | laag herenhuis met luiken, rijksmonument 18614 | 11,71 m | Commons '20110217 Ossenmarkt 8' (frontaal) |

De BAG-indeling klopt met de gevels, met één opmerking: het Sichtermanhuis (4-4a) is **één gevel** van 21,5 m die de BAG
op X = 10,6 m in tweeën deelt; het portaal (9,5–12,9 m) loopt door die grens heen, daarom hebben beide knopen een kerf in de
muurplaat en tekent elke knoop zijn deel van portaal en bordes. Ossenmarkt 3 (koetshuis, BAG 0014100010925164) en
Ossenmarkt 1 (BAG 0014100010904063, kantoor 1953) horen niet bij plak 1 en zijn niet gebakken.

## Bronnen (alleen vorm/kleur; lokaal in `.cache/panden/ossenmarkt-1/ref/`, niet in git)
| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Commons 'Groningen - Ossenmarkt 5.jpg' (Hardscarf) | CC BY-SA 4.0 | 2018-02-25 | 5, standpunt 1 |
| Commons 'Ossenmarkt 6 - 18613.jpg' (ZanderZ) | CC BY-SA 3.0 | 2010-09-23 | 6, standpunt 2 |
| Commons '20110217 Ossenmarkt 8 Groningen NL.jpg' (Wutsje) | CC BY-SA 3.0 | 2011-02-17 | 8, standpunt 3 |
| Commons '20111120 Ossenmarkt Groningen NL.jpg' (Wutsje, panorama) | CC BY-SA 3.0 | 2011-11-20 | 4, 4a, 7, standpunten 4-5, straatdek |
| Commons 'Ossenmarkt 7 - 18612.jpg', 'Ossenmarkt 8 - 18614.jpg' (ZanderZ) | CC BY-SA 3.0 | 2010-09-23 | 7 en 8 (kleur, schuin) |
| Commons 'Ossenmarkt noordzijde 7 … (1900-1910)', '… 4 en 5 (1913)', '… 5 6 en 7 (1933)' (Piet Kramer, GN GRA) | publiek domein | 1900-1933 | verdeling assen en lagen (7, 4-4a) |
| RCE-foto's 20326695, 20365387 (Commons) | CC BY-SA 4.0 | 1998 | portaal 4-4a |
| RCE-monumentomschrijvingen 18610, 18611, 18613, 18614 | | | datering, onderdelen |

## Opschriften
Alleen Ossenmarkt 5 heeft een naamplaatje op de foto (Pro Facto, 2018): **gezien**. Ossenmarkt 7 (Bout Advocaten, OSM) en de
andere panden hebben geen opschrift op de foto's; er is geen opschrift verzonnen. Straatnaambord en huisnummers niet gebakken.

## Standpunten

```standpunten
1 foto:panden/ossenmarkt-1/ref/o5-43.jpg campos=-245.76,8.2,-296.82 look=-251.11,8.2,-305.27 fov=40.2
2 foto:panden/ossenmarkt-1/ref/o6-43.jpg campos=-233.58,6.1,-308.18 look=-238.97,6.1,-316.60 fov=41.7
3 foto:panden/ossenmarkt-1/ref/o8-43.jpg campos=-237.33,5.25,-291.42 look=-228.79,5.25,-296.63 fov=38.6
4 foto:panden/ossenmarkt-1/ref/pano-45.jpg campos=-253.7,1.7,-253.3 look=-275.19,8.80,-307.85 fov=31.9
5 foto:panden/ossenmarkt-1/ref/pano-78.jpg campos=-253.7,1.7,-253.3 look=-224.10,10.35,-308.14 fov=31.9
```
Standpunten 1-3 zijn frontale foto's (camera op de gevelnormaal, 20-25 m, horizontaal gericht, vierkante foto's op 4:3 met grijze
banden); 4-5 zijn uitsneden van het panorama vanaf het midden van het plein (camera = Commons-positie, 1,7 m, kijkhoek omhoog
uit de horizon geschat, 25,3 px/° op 3840 px).

## Rondes
`.cache/panden/ossenmarkt-1/ronde1`, `ronde2` (en de laatste in `vergelijk-*.png`). 1: eerste bak; assen, hoogtes en dakvormen klopten al, baksteen te zalmroze (de shader licht op) en de speklagen te bleek/breed. 2: baksteen donkerder, speklagen smaller, schoorstenen van het Sichtermanhuis kleiner. 3: baksteen nogmaals donkerder, crème iets gedempt. Rest van het verschil: bomen, auto's, hekwerk, mensen.

## Kosten
~19k driehoeken voor zes knopen (≈ 3,2k per gevel), 255 kB, +0 draw calls (zelfde materialen). Schrijnwerk (ramen) is het zwaarst (8,7k).

## Gezien vs geschat
**Gezien:** 5 (frontaal, alle assen, portaal, trapgevel), 6 (frontaal), 8 (frontaal), 4-4a (panorama: assen, lagen, kroonlijst), 7 (assen en lagen uit 1900-foto en panorama).
**Geschat:** hoogtes van 4-4a en 7 (± 0,3-0,4 m), daken en schoorstenen achter de gevel, alle ornamenten (schelpen, sierstukken, voluten zijn vereenvoudigd), bordes en trap van 4-4a, de ijzeren hekjes en voortuinen (niet gebakken), Ossenmarkt 7 zonder opschrift.
**Niet gebakken:** Ossenmarkt 1 (kantoor 1953) en 3 (koetshuis): horen bij plak 2 / geen foto.

## Straatdek
Profiel `Ossenmarkt` in `src/lib/streetProfiles.js` (rijbaan `klinkerDonker`, stoep `betonsteen`); zie `docs/straatdek.md`. Vergelijkingsshots: de standpunten 4 en 5 tonen het plein.
