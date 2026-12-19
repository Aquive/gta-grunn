# Sint Walburgstraat, plak 1 (Sint Walburgstraat 2, 1–3, 6, 8)

Script `scripts/bake/sint-walburgstraat-1.mjs` → `public/models/sint-walburgstraat-1.glb`: vijf gevelknopen, ~5,8k driehoeken, 100 kB, dezelfde 3 materiaalgroepen (geen extra draw calls).

## BAG ↔ gevel (gecontroleerd met Mapillary-poses en footprints)

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `sw6-voor` | 0014100010905473 (1850) | oostgevel 9,4 m: bakstenen lijstgevel, witte kroonlijst, stolpvenster met rondboog, tentdak + schoorsteen | gezien (Mapillary 2044860308985023, 148792193887569, 2933778543512742); hoogtes geschat |
| `sw8-voor` | 0014100010941674 (1968) | oostgevel 7,9 m: beige baksteen, vensterkolommen, donkere bekleding rechts, luifel boven winkelpui | gezien, schuin/laag; indeling geschat; geen leesbare winkelnaam (gele posters) |
| `sw1-zuid` | 0014100010934611 (1650) | blinde zuidoostzijde (19 m): rode baksteen met muurankers, tuinmuur met venster | gezien (509947700153525, 290813296009743, 1626204464436123); positie van tuinmuur/venster geschat, voorgevel (noord) niet gefotografeerd |
| `sw2-noord`, `sw2-oost` | 0014100010903958 (1850) | crème gepleisterde gevel, 3 lagen, rustica-hoeksteen | gezien (509947700153525, 1626204464436123, 290813296009743); aantal traveeën en hoogtes geschat |

**BAG ↔ foto:** het opvallende bakstenen huis met witte kroonlijst (bouwjaar 1850) is BAG 905473 (adres 6a-g), het beige blok met "Sint Walburgstraat 6" op de gevel (1968) is BAG 941674 (adres 8…): de huisnummers op de gevel en in de BAG liggen omgekeerd, de footprints en bouwjaren kloppen met de foto's.

**Niet gebakken:** Martinikerkhof 27/28a (0014100010923207, schuurtje 3,8 m): geen foto. Sint Walburgstraat 1-3 voorgevel (noord) en 903958 zuid/west: geen foto. De ruwe stenen muur tussen 6 en 8 (hergebruik stadsmuur?) niet nagemaakt.

## Bronnen

Mapillary (CC BY-SA 4.0, 2020-06-17), alleen in `.cache` en nooit in het spel: 2044860308985023, 148792193887569, 2933778543512742, 332557044904208, 1017373959068451, 509947700153525, 1626204464436123, 290813296009743, 1170159696791169. Geen Street View, geen Commons.

## Standpunten en rondes

Vier rondes (bakken → vergelijken → bijstellen). Ronde 1: eerste script; de tuinmuur van SW 1-3 stond verkeerd (moet bij het oostelijke uiteinde). Ronde 2: bakstenen/beige kleur donkerder, cream-camera naar de straatzijde. Ronde 3: crème gevel en gevel 6/8 gecontroleerd; ronde 4: dakcontrole van boven. Eerste vergelijking `.cache/panden/sint-walburgstraat-1/ronde1/vergelijk-1.png`, laatste `.cache/panden/sint-walburgstraat-1/ronde3/vergelijk-5.png` (+ `vergelijk-7.png`). Rest-verschil: boom op het hoekpunt (staat in beeld), de ruwe muur, de plek van de tuinmuur van SW 1-3, ramen/uitbouwen van 8.

```standpunten
1 mapillary:2044860308985023
2 mapillary:509947700153525
3 mapillary:1626204464436123
4 mapillary:332557044904208
5 foto:panden/sint-walburgstraat-1/ref/2044860308985023.jpg campos=96,2.3,-139 look=77,6,-138 fov=50
6 foto:panden/sint-walburgstraat-1/ref/2044860308985023.jpg campos=96,2.3,-148 look=79,6,-147 fov=50
7 foto:panden/sint-walburgstraat-1/ref/1626204464436123.jpg campos=116,2.3,-139 look=116,6,-126 fov=50
8 foto:panden/sint-walburgstraat-1/ref/2044860308985023.jpg campos=118,38,-112 look=105,0,-138 fov=60
9 foto:panden/sint-walburgstraat-1/ref/2044860308985023.jpg campos=96,10,-139 look=77,12,-138 fov=50
```

## Straatdek (plak 1 van de straat)

`STREET_PROFILES['Sint Walburgstraat'] = { rijklinker: 'kinderkopjesGrijs' }`. **Gezien** (Mapillary 2020-06-17): het oost-weststuk is bestraat met grijze graniet-keien (BGT: rijklinker), het noord-zuidstuk is asfalt, stoepen met granietband (links roodbruine klinker, rechts lichte tegels; BGT-kleuren blijven). **Geschat**: goten, putdeksels, markering.
