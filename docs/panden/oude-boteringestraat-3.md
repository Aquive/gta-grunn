# Oude Boteringestraat, plak 3 (27, 29, 30, 32, 34 en 38)

Script `scripts/bake/oude-boteringestraat-3.mjs` (hulpjes in `scripts/bake/gevelFoto.mjs`) → `public/models/oude-boteringestraat-3.glb`:
zes knopen (`ob27-voor`, `ob29-voor`, `ob30-voor`, `ob32-voor`, `ob34-voor`, `ob38-voor`) op zes BAG-panden. Geen nieuwe materialen:
+0 draw calls. Straatdek: al vastgelegd door plak 1 (`docs/panden/oude-boteringestraat-1.md`), niet gewijzigd.

Oostwand (oneven, kijkt naar WZW) van noord naar zuid: 29, 27. Westwand (even, kijkt naar ONO) van zuid naar noord: 30, 32, 34, 38.
Gezien vanaf de straat staat het zuiden links.

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ob27-voor` | 0014100010955902 | 27 (rijksmonument 18616, pleister; OSM Psychologen Kollektief Groningen) | Drie traveeën gele stuc, crème kroonlijst met fries, 1e verdieping met kruiskozijnen en groenwit gestreepte markiezen, beneden twee ramen met rolluik en rechts een zwarte deur met bovenlicht. **Gezien** (Commons 28215774, 86 px/m op de BAG-breedte 6,3 m; kroonlijst 10,1 m tegen BAG 10,5) |
| `ob29-voor` | 0014100010934593 | 29 (rijksmonument 18617, kantoor) | Zusterpand van 27 in bruine baksteen met oranje-groene markiezen en tandlijst. **Gezien** schuin van rechts (Commons 28215778): indeling = die van 27, hoogtes op de linkerrand afgelezen |
| `ob30-voor` | 0014100010955899 | 30 (1599; OSM tandarts Hartje Groningen) | Smal wit pand (4,8 m) met zwarte deur links, witte kroonlijst en een zwart pannendak met dakkapel. **Gezien** alleen de linkerhelft aan de rand van Commons 56998967 (deur, venster, dakkapel); de rest **geschat** |
| `ob32-voor` | 0014100040038462 | 32 (gemeentelijk monument, woonhuis) | Drie traveeën grijsgroene stuc, crème omlijstingen en brede kroonlijst, twee hoge benedenramen met bovenlicht, mahoniehouten dubbele deur met trap, hardstenen plint met kelderramen, smeedijzeren hek, klein schilddak. **Gezien** (Commons 56998967, 2017-02-12, gecorrigeerd, 68,6 px/m op 8,56 m: BAG-breedte = fotobreedte) |
| `ob34-voor` | 0014100010941650 | 34 (gemeentelijk monument 'um 1800', 14,5 m) | Baksteen met crème pilasters (drie traveeën), balkons op de eerste verdieping en een driehoekig fronton met boogvenster. **Gezien** schuin aan de rand van Commons 28215784 en op Mapillary 2020 (stelling); alle maten **geschat** |
| `ob38-voor` | 0014100010920487 | 38 (rijksmonument 18633, voormalig Gerechtsgebouw, nu Faculteit Religie, Cultuur en Maatschappij) | Renaissance-gevel van rode baksteen met crème banden, links (zuid) een lage vleugel met rondboogpoort en wapenreliëf, rechts (noord) het voorhuis met trapgevel en rococo-portaal met bordes. **Gezien** schuin (Commons 9533057 en 28215785); de plaats langs de gevel uit de perspectiefverkorting geschat |

De BAG-indeling klopt met de foto's: 32 heeft op Commons 56998967 precies de BAG-breedte (8,56 m), de witte buur links is 30 (tandartsraam), de
baksteenbuur rechts met zandstenen pilaster is 34.

## Opschriften

Geen: 27 (plaatje psychologen), 30 (tandarts) en 38 (RUG) hebben alleen kleine gevelplaten; geen opschrift gebakken.

## Bronnen

Beelden alleen in `.cache/panden/obs-34/ref/` en `.cache/panden/oude-boteringestraat-3/ref/` (gitignored), nooit in het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 56998967](https://commons.wikimedia.org/?curid=56998967) | nr. 32 frontaal, met 30 links en 34 rechts. Standpunt 1 | 2017-02-12 | CC BY-SA 4.0 |
| [Commons 28215774](https://commons.wikimedia.org/?curid=28215774) | nr. 27 | 2013-09-08 | CC BY-SA 3.0 nl |
| [Commons 28215778](https://commons.wikimedia.org/?curid=28215778) | nr. 29 en 27 schuin. Standpunt 2 | 2013-09-08 | CC BY-SA 3.0 nl |
| [Commons 28215784](https://commons.wikimedia.org/?curid=28215784), [28215785](https://commons.wikimedia.org/?curid=28215785) | Gerechtsgebouw (38) met 34 links. Standpunt 3 (28215785) | 2013-09-08 | CC BY-SA 3.0 nl |
| [Commons 9533057](https://commons.wikimedia.org/?curid=9533057) | Gerechtsgebouw (38), trapgevel en portalen | 2010-02-21 | publiek domein |
| Mapillary 972299193537951, 330268891772483, 174528494588526 | straatbeelden 2020 (stelling om 34, kleur van 38) | 2020-03 – 2020-05 | CC BY-SA 4.0 |

## Maten: gezien vs geschat

- 32 (68,6 px/m): benedenramen 1,3–4,7, deur 0,6–4,7 (paneel tot 3,1), 1e verdieping 5,6–7,8, bovenvensters 8,5–9,5, fries 10,0–10,7, kroonlijst tot 11,2, schilddak tot 11,95.
- 27 (86 px/m): benedenramen 0,7–3,9, deur 0,15–4,2, 1e verdieping 5,2–7,7, bovenvensters 8,3–9,0, fries 9,1–9,65, kroonlijst 10,1.
- 29: 1e verdieping 4,2–6,8, bovenvensters 7,15–8,35, beneden 0,8–3,5; kroonlijst 9,45.
- 30, 34, 38: alle maten geschat (zie boven).

## Kosten

Zie het rapport (`.superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-obs-34-report.md`): driehoeken en kB per bak.

```standpunten
1 foto:panden/oude-boteringestraat-3/ref/p1.jpg campos=-149.2,6.3,-23.4 look=-156.15,6.3,-19.36 fov=78
2 foto:panden/oude-boteringestraat-3/ref/p2.jpg campos=-156.7,4.5,-27.9 look=-149,4.5,-32.5 fov=71
3 foto:panden/oude-boteringestraat-3/ref/p3.jpg campos=-172.5,2.0,-62.0 look=-171,5,-45 fov=55
```
