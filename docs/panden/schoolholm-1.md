# Schoolholm, plak 1 (42, 40; Gedempte Zuiderdiep 113-1 en 115)

Script `scripts/bake/schoolholm-1.mjs` → `public/models/schoolholm-1.glb`: vier gevelknopen (`sh42-voor`, `sh40-voor`,
`zd113-voor`, `zd115-voor`), ~4,8k driehoeken, ~90 kB, dezelfde 3 materiaalgroepen (geen extra draw calls).

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `sh42-voor` | 0014100010913507 | Schoolholm 42 (westgevel; "Nieuwstad 51" is de schuine achterzijde) | 6,9 m, wit pleister, laag, twee vensters en witte deur, pannendak | gezien (Mapillary 2020, schuin), maten geschat |
| `sh40-voor` | 0014100010920555 | Schoolholm 40 | 4,65 m, rode baksteen, drie lagen, twee hoge vensters per laag, kleine trap-/lijstgevel | schuin gezien, geschat |
| `zd113-voor` | 0014100010918491 | Gedempte Zuiderdiep 113-1 (OSM: Aksaray Supermarket; Chef Piri-Piri) | 7,8 m, donkere baksteen (1977), drie verdiepingen, etalages, steil zwart dak | gezien (Mapillary 2020, schuin), geschat; opschriften CHEF PIRI-PIRI (zwart bord, wit) en AKSARAY (rood) |
| `zd115-voor` | 0014100010916193 | Gedempte Zuiderdiep 115 (OSM: Lokanta Günes) | 7,2 m, donkere baksteen, restaurantpui met groen zonnescherm | alleen schuin en klein gezien: grotendeels geschat; LOKANTA GÜNES geel (kleur geschat) |

**Let op (BAG ↔ foto):** het opvallende grijze hoekhuis met zwarte begane grond en het roze huis daarnaast (Nieuwstad)
zitten op BAG 0014100010925012 (geen adres in de index), niet op 42. Niet gebakken in deze plak; kandidaat voor een
volgende plak (Mapillary 179286684101559, 3157174804519719).

**Niet gebakken:** Schoolholm 36 (0014100010909241) en 38/38a (0014100010927672): in de straatref-index geen beeld; op de
Mapillary-beelden alleen veraf en schuin langs de straat (rode baksteen, gevels van enkele pixels breed), geen
bruikbare maten. Eerst een nabije frontale foto nodig. De aanname is dat 40, daarnaast 38 en 36 (roodbaksteen met
trapgevel) van de hoek af noordwaarts volgen; niet geverifieerd. Het deel van de BAG-schil van 115 dat achter de
gevel doorloopt (grijze wand zichtbaar vanaf de Zuiderdiep) is niet gemodelleerd. De rode/paarse deuren op 42 komen
van de Nieuwstad-rosse-buurt-generator (`src/redLight.js`), niet uit het model.

## Bronnen

Beelden alleen in `.cache` (gitignored), nooit in het spel. Mapillary (CC BY-SA 4.0): 179286684101559 (2020-06),
3157174804519719, 1920252638122707 en 3902090569909132 (2020). Wikimedia Commons 31221443 ('20130403
Zuiderdiep 113', Wutsje, CC BY-SA 3.0): toont het klimopbehangen huis Zuiderdiep 113 (zuidelijk buurpand, niet in deze
plak). Geen Street View.

## Standpunten en rondes

Drie rondes (bakken → vergelijken → bijstellen), plus twee tussentijdse frontale controles. Ronde 1: massa en posities; BAG-controle liet zien dat 42 het witte huisje is (niet het grijze hoekhuis), gevels opnieuw ingedeeld. Ronde 2: kleur en daken. Ronde 3: 42/40 omgebouwd. Eerste vergelijking `.cache/panden/schoolholm-1/ronde1/vergelijk-1.png`, laatste `.cache/panden/schoolholm-1/vergelijk-1.png` (= `ronde3/`). Rest-verschil: 115 (alleen schuin en klein gezien), de roze/grijze buur, fietsen en auto's. Standpunten 1-4 zijn de Mapillary-poses (geen dz
correctie nodig); 5-8 zijn eigen frontale cameras op de vier gevels (de foto-kolom is dan een placeholder; alleen het
spelbeeld telt).

```standpunten
1 mapillary:179286684101559
2 mapillary:3157174804519719
3 mapillary:3902090569909132
4 mapillary:1920252638122707
5 foto:mapillary/img/179286684101559.jpg campos=-185.6,2.6,504.5 look=-174.25,3.5,500.45 fov=50
6 foto:mapillary/img/179286684101559.jpg campos=-187.5,2.6,498.9 look=-176.15,3.0,495 fov=50
7 foto:mapillary/img/3902090569909132.jpg campos=-169,2.6,521.7 look=-181,4.5,520.8 fov=50
8 foto:mapillary/img/3902090569909132.jpg campos=-168.4,2.6,514.3 look=-180.4,4.0,513.3 fov=50
```

## Straatdek (plak 1 van de straat)

`STREET_PROFILES.Schoolholm` = `{ rijbaan: 'klinkerDonker', stoep: 'tegel' }`. **Gezien** (Mapillary 2020-06, 2019-2020):
donkere roodbruine gebakken klinkers in visgraat op de rijbaan, smalle verhoogde stoepen van grijze betontegels met
granieten band. **Geschat**: goot, putdeksels, parkeervakmarkering (wit, alleen aan de Torenstraatzijde gezien).
