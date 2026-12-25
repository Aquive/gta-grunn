# Akerkhof, plak 2

Script `scripts/bake/akerkhof-2.mjs` (+ `scripts/bake/akerkhofKit.mjs`) → `public/models/akerkhof-2.glb`: knopen `ak19-voor`, `ak21-voor`, `ak23-voor`, `ak25-voor`, `ak35-voor`, `ak37-voor`; ~8,8k driehoeken (letters/neon ~5,4k), 159 kB, dezelfde drie materiaalgroepen (+0 draw calls). `node scripts/glb-coplanar.mjs`: 0,26 m².

## Welke gevel op welk BAG-pand
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010921029 | Akerkhof 19a/b (gem. monument, 1550) | **gebakken, geschat**: drie lagen donkere baksteen, witte schuiframen, zwarte houten pui met crème band; alleen de linkerrand van de Commons-foto van 17 en grazende Mapillary-beelden |
| 0014100010935121 | Akerkhof 21 (gem. monument; 2012 Purdey Mode, 2024 **summum**) | **gebakken, deels gezien**: witte begane grond met drie rondbogen (houten ingang links), erboven baksteen met drie hoge boogvensters (Mapillary 2024, 55°) |
| 0014100010951704 | Akerkhof 23 (2012 Tommy Hilfiger, 2024 **STATE OF ART**) | **gebakken, deels gezien**: wit gepleisterd pand van vier lagen, zwarte pui met opschrift; de BAG-hoogte (7 m) past niet: het pand is ± 12 m |
| 0014100010930452 | Akerkhof 25; Akerkstraat 7a-c | **gebakken, alles geschat** (geen foto: twee lagen baksteen, lijstgevel) |
| 0014100010939445 | Akerkhof 33/35 (RCE 18421, 1890; Bakker de Rappe) | **gebakken, gezien**: baksteen met witte speklagen en trapgevel, zwart betegelde pui met gele accenten, marineblauw bord (Commons *Groningen Akerkhof 33.JPG* + Mapillary 2021) |
| 0014100010909328 | Akerkhof 37 (Hugo Boss; gem. monument; Aweg 5-307) | **gebakken, geschat**: hoog pand (± 14 m, de BAG zegt 5 m) van donkerrode baksteen met witte banden, zwarte pui met bord HUGO BOSS |

Geen van de zes was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).

BAG-opmerking: in de adresreeks van BAG 939445 staan 33, 33a, 35, 35a, 35b, maar de foto van Akerkhof 33 (smal pand met zwarte tegelpui) past op deze 5,0 m brede footprint; "35" in de opdracht is dit pand. De BAG-hoogtes van 23 (7,0 m) en 37 (5,1 m) kloppen niet met de foto's (waarschijnlijk een lager achterdeel); het model volgt de foto's, `fitShells` laat de schil eronder.

## Gezien vs geschat
- **Gezien**: 33/35 (indeling, kleuren, bord, tegelpui), 21 en 23 (rondbogen, drie assen, opschriften 2024 op het grazende Mapillary-beeld), kleuren van de buurgevels.
- **Geschat**: alle venstermaten, de zijkanten en daken; 19, 25 en 37 volledig.
- **Namen**: summum (witte reliëfletters, Mapillary 2024-07-07; OSM noemt nog Purdey Mode), STATE OF ART (idem), Bakker De Rappe Schoenlapper / Sleutelservice & Schoenmakerij (foto 2010 en 2021: geel op marineblauw; het figuurtje is niet nagebouwd), HUGO BOSS (OSM + Mapillary 2021: zwart bord, witte letters; logo niet nagebouwd).

## Bronnen
Beelden alleen in `.cache/panden/akerkhof-2/ref/` en `.cache/mapillary/img/` (gitignored), nooit in git of het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 11652382](https://commons.wikimedia.org/?curid=11652382) | Akerkhof 33 (Bakker de Rappe), links de buur 37. Standpunt 1 | CWKramer, 2010-10-01 | CC BY-SA 3.0 nl |
| [Commons 11614221](https://commons.wikimedia.org/?curid=11614221) | hoek 31/33 (alleen gekeken) | CWKramer, 2010-09-27 | CC BY-SA 3.0 nl |
| [Commons 11736340](https://commons.wikimedia.org/?curid=11736340) | Akerkhof 29 (Mercado), 27 rechts (alleen gekeken) | CWKramer, 2010-10-09 | CC BY-SA 3.0 nl |
| Mapillary 1647940222429160, 482410321102457 (2024-07-07), 473700143936688, 3905041976252766 (2012), 495369178465351 (2021-04-20) | straatbeelden, grazend: 19-25, 33-37. Standpunten 2 en 3 | CC BY-SA 4.0 | |

## Straatdek
Ongewijzigd (oker visgraat, grijze goot, kinderkopjes aan de Korenbeurszijde): komt overeen met de beelden van 2020-2024.

## Spawn-URL's
- 35: `?campos=-287.3,1.7,293.5&look=-289.9,6.0,283.9&fov=60`; 37: `?campos=-292.9,1.7,296.2&look=-296.1,6.5,285.6&fov=60`
- 21: `?campos=-244.5,1.7,281.5&look=-247.8,5.0,271.0&fov=60`; 23: `?campos=-251.4,1.7,283.7&look=-254.6,5.5,273.1&fov=60`
- 19: `?campos=-237.1,1.7,279.1&look=-240.8,5.5,268.7&fov=60`; 25: `?campos=-257.4,1.7,284.4&look=-260.1,4.5,274.8&fov=60`

## Rondes
r1: één bak en drie vergelijkingen (standpunt 1 Commons, 2 en 3 Mapillary-pose); layout en opschriften kloppen; bakstenen te fel oranje t.o.v. de foto's → donkerder gemaakt (geen compensatie). Standpunten 2 en 3 zijn verre Mapillary-poses (± 8 m SfM-drift): alleen structureel beoordeeld.

```standpunten
1 foto:panden/akerkhof-2/ref/p33.jpg campos=-287.8,1.6,291.6 look=-289.9,6.0,283.85 fov=66
2 mapillary:1647940222429160 h=1.6
3 mapillary:482410321102457 h=1.6
```
