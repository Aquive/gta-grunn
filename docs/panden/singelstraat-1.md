# Singelstraat, plak 1

Script `scripts/bake/singelstraat-1.mjs` → `public/models/singelstraat-1.glb`: 16 gevelknopen, 7001 driehoeken, 190 kB, zelfde drie materiaalgroepen (+0 draw calls). Alle gevels met vaste uitsteek 12 cm (`gv()` wrapper: `gevel()` rekent op deze niet-convexe footprints de uitsteek verkeerd, zie poststraat-1).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010909149 | Martinikerkhof 12 (Provinciehuis, 1915) | **gebakken**: zuidgevel met ronde toren, westgevel in vijf stukken (erkerblok, lange vleugel, trapgevel, lage vleugel met ingang), oostmuur aan de steeg |
| 0014100010958700 | Sint Jansstraat 2a-2m | **gebakken**: zuidgevel met pijlergalerij en oostgevel (de BAG-indeling: dit is dezelfde gebouwcomplex als het Provinciehuis) |
| 0014100010927623 | Provinciehuis (1995) | **gebakken**: alleen de glazen zuidwestgevel aan de steeg (2 stukken); noordoostgevel en rest niet (geen foto/zichtlijn) |
| 0014100010906520 | Martinikerkhof 14 | **gebakken**: geschat (alleen schuin gezien) |
| 0014100010909157 | Martinikerkhof 20 | **gebakken** |
| 0014100010913470 / 71 / 0014100010941677 | Singelstraat 6, 4, 2 | **gebakken** (1995-98, alleen schuin gezien) |

Opschriften: geen (overheid/woonhuizen).

## Gezien vs geschat

- **Gezien**: baksteenkleur, zandstenen sokkel (~2,5 m), de zwart-groene luiken met wit blad, trapgevels, leien daken met dakkapellen, ronde toren met natuurstenen ringen, ui en spits, pijlergalerij met rondbogen (Sint Jansstraat), glas-staal gevel van 1995 met bakstenen onderbouw.
- **Geschat**: alle maten (± 0,5 m, grazende foto's), aantal vensters per vleugel, dakvormen, Singelstraat 2-6 (baksteen, crèmestuc, stalen trappen alleen als staaf), Martinikerkhof 14, de oostmuur. Niet gemodelleerd: erkerdetails/beeldhouwwerk, windvaantjes, glazen dakopbouw, de bomen.

## Straatdek

`Singelstraat: klinkerDonker` (rijbaan en stoep, één niveau; de keitjesstrook niet apart), `Sint Jansstraat: stoep betonDonker`; Martinikerkhof bleef (kinderkopjes). Test in `tests/groundSurface.test.js`.

## Bronnen

Mapillary (CC BY-SA 4.0, 2018-09-04 en 2020-2021): 464755548145261, 1093996291110001, 408947030581662, 517069583070951, 315609176603037, 886621631896760, 484268182781458, 198373148781269, 1698702696999616, 170600608323640, 1290118084777623, 762130067819584, 1388857524823470, 224210419066248, 4069542809832098, 160989569186072. Alleen in `.cache`.

## Rondes (drie vergelijkingsrondes, `.cache/panden/singelstraat-1/ronde1…3`)

r1 eerste bak: baksteen te licht/roze, omlijstingen te wit en groot; r2 donkerder baksteen en steen, kleinere vensters en omlijstingen (Singelstraat-standpunt vervangt de toren-foto, die in het spel recht omhoog keek); r3 kleinere benedenvensters Singelstraat, stalen trap. Resterend verschil: sokkel te vlak, lijstwerk/pinakels en erker vereenvoudigd, luiken op de bovenste lagen ontbreken, de gevels uit schuine foto's zijn geschat; standpunt 3 (Sint Jansstraat) en de toren zijn maar één keer echt bekeken (ronde 1/3), de toren niet vergeleken.

```standpunten
1 mapillary:464755548145261 h=1.7
2 mapillary:1290118084777623 h=1.7
3 mapillary:886621631896760 h=1.7
```
