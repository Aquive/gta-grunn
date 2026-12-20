# Kleine Pelsterstraat, plak 1

Script `scripts/bake/kleine-pelsterstraat-1.mjs` → `public/models/kleine-pelsterstraat-1.glb`: acht gevelknopen (`kp7`, `kp5`, `kp1a`, `h69`, `h73`, `kp2`, `kp4`, `kp6`);
10,6k driehoeken (letters 7,4k), 200 kB, dezelfde drie materiaalgroepen (geen extra draw calls). Beide straatwanden liggen op één rechte BAG-lijn (noord: nr. 7 → Herestraat 69; zuid: nr. 6 → Herestraat 73).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010934658 | Kleine Pelsterstraat 7 (Café de Kleine Pelster) | **gebakken** (trapgevel, gele banden, Heineken-uithang) |
| 0014100010955998 | Kleine Pelsterstraat 5 (Cleopatra A.S.G.) | **gebakken** (gele wand, vier bogen, grijze plint) |
| 0014100010920590 | Kleine Pelsterstraat 1a | **gebakken** (blauwgrijze baksteen, luifel; vensterindeling geschat) |
| 0014100010958781 | Herestraat 69/71, Kleine Pelsterstraat-zijde (Costes) | **gebakken**; de Herestraatgevel (10,7 m) niet: geen foto |
| 0014100010906609 | Herestraat 73, Kleine Pelsterstraat-zijde | **gebakken** (grotendeels geschat); de Herestraatgevel niet: geen foto |
| 0014100010916231 | Kleine Pelsterstraat 2 | **gebakken** (portaal met rode deur) |
| 0014100010934659 | Kleine Pelsterstraat 4a-4c (Hotel Friesland) | **gebakken** |
| 0014100010909274 | Kleine Pelsterstraat 6/6a (Karakter, monument 1897) | **gebakken** |

## Gezien vs geschat

- **Gezien**: kleuren en hoofdindeling van alle acht gevels; Heineken-uithang en bord Café de Kleine Pelster (nr. 7), gele wand met vier bordeauxrode boogdeuren en grijze baksteenpijlers (nr. 5), crème onderbouw met zwarte deuren, witte kap en rode baksteen (nr. 4), rode deur met ronde ruiten in zandstenen portaal en bruine houten deur (nr. 2), zwarte pui met bord KARAKTER (nr. 6).
- **Geschat**: hoogtes (BAG-hoogte, eenheid ± 0,4 m), vensteraantallen en -posities (schuine foto's, Mapillary-pose ± 3 m), het dak achter de gevels, alle bovenverdiepingen van nr. 1a, Herestraat 69 (de RCE noemt een bakstenen lijstgevel; op de foto's is de zijgevel licht gepleisterd) en Herestraat 73 (patroonmetselwerk als gemiddelde kleur).
- Opschriften: Café de Kleine Pelster, Heineken, Cleopatra A.S.G., Costes, Hotel Friesland, Karakter (kleuren geschat; logo's vereenvoudigd). Herestraat 73 heeft een winkel zonder leesbare naam: geen bord.

## Bronnen

Mapillary (CC BY-SA 4.0, 2020-06): 294092635773597, 314856686703331, 239012811328792, 290892395987786, 760757528163728, 811845849763046, 786534641996454, 874363319780762, 1224441624656577, 494355198667954, 206774091003170, 282537646865721. RCE 485773 (Herestraat 69). Alleen in `.cache`, nooit in git.

## Straatdek

`STREET_PROFILES['Kleine Pelsterstraat'] = { rijbaan: 'klinkerOker', stoep: 'klinkerOker', vlak: true }`: oker-bruine klinkers van gevel tot gevel op één niveau (gezien); de dubbele rij blauwgrijze stenen en het veld donkere kinderkopjes aan de westkant zijn niet gemodelleerd. Test: `tests/groundSurface.test.js`.

## Rondes (drie vergelijkingsrondes, `.cache/panden/kleine-pelsterstraat-1/ronde1…3`)

r1 eerste bak: pose-offset: de camera stond in de straat te dicht bij de gevel; r2 dx/dz bijgesteld voor standpunt 2 en 3 (nu goed herkenbaar: Karakter, Hotel Friesland, Cleopatra, Café de Kleine Pelster); standpunt 1 per ongeluk in de noordwand; r3 standpunt 1 1,7 m terug, Karakter-ruit donker (de shader tekende een winkelinterieur). Resterend verschil: de etalages van Herestraat 69 en 73 tonen het shader-winkelinterieur (de foto heeft houten bogen en etalagespullen), de houten bogen van Herestraat 69 zijn schematisch, Costes-bord te groot/laag, de dubbele goot en de kinderkopjes ontbreken, bovenverdiepingen van 1a, Herestraat 69/73 geschat. Het is dus bij drie rondes gebleven.

```standpunten
1 mapillary:294092635773597 h=1.6 dx=-2.5 dz=1.7
2 mapillary:239012811328792 h=1.6 dx=1.4 dz=2.1
3 mapillary:811845849763046 h=1.6 dx=1.4 dz=2.1
```
