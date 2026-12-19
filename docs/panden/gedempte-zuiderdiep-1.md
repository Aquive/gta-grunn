# Gedempte Zuiderdiep, plak 1 (68, 66, 98, 100, 102 en 104)

Script `scripts/bake/gedempte-zuiderdiep-1.mjs` → `public/models/gedempte-zuiderdiep-1.glb`: acht gevelknopen
(`zd68-voor`, `zd66-voor`, `zd98a/b/c-voor`, `zd100-voor`, `zd102-voor`, `zd104-voor`), 15 125 driehoeken, 244 kB, geen
extra materialen (zelfde 3 materiaalgroepen). Straatdek: zie onderaan en `docs/straatdek.md`.

## BAG ↔ gevel (gecontroleerd)

De BAG-id's uit de plak kloppen met de foto's (positie en breedte):

| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd68-voor` | 0014100010931342 | 68 (OSM: The Led Shop) | 3,8 m, wit pleister begane grond met winkelpui, twee assen rode baksteen met witte blokjes, dakkapel | schuin gezien (Mapillary 2020-05-05), maten geschat |
| `zd66-voor` | 0014100010959768 | 66, 66a (Prominent People) | 8,1 m, drie assen, band met oranje ruiten, kroonlijst, twee dakkapellen | schuin gezien, geschat; hoekzijde Ruiterstraat niet gebakken |
| `zd98a-voor` | 0014100010906570 | 98 (Gemeente Groningen) deel A, 8,3 m | donkere bakstenen wand met ronde patrijspoort, terugliggende crème bovenbouw met hekwerk | gezien (2025, 2020), maten geschat |
| `zd98b-voor` | idem | deel B, 12,7 m | glazen pui onder luifel, logo-wand 'Gemeente Groningen' (wit, rode G), bovenbouw | idem |
| `zd98c-voor` | idem | deel C, 19,1 m | gele baksteen (Amsterdamse School), stalen vensterband met granieten pijler, zwart tongdak | gezien (Commons 10358770 detail, 2025), geschat |
| `zd100-voor` | 0014100010944534 | 100, 100a (gemeentelijk monument) | rode baksteen, crème lijsten en kuiven, drie assen, etalage + twee deuren, dakkapel met fronton | **gezien** (Commons 56831986, frontaal, 171,5 px/m, ± 0,1 m) |
| `zd102-voor` | 0014100010955956 | 102, 102a (Kunst en Antiek) | donkerrode baksteen, drie boogvensters, etalage, kroonlijst | schuin gezien, geschat |
| `zd104-voor` | 0014100010906566 | 104, 104a | wit begane grond, bruine baksteen met drie vensters | alleen de rand van foto's: grotendeels geschat |

Niet gemodelleerd: het diepe achterstuk van BAG 906570 (Coehoornsingel 59, de gouden kromme toren met de lange
wand langs de Coehoornsingel) en de zijgevel van 66 aan de Ruiterstraat.

Opschriften: Kunst en Antiek (OSM, serif), THE LED SHOP (wit op zwart bord), PROMINENT (blauw, plus wit uithangbord),
Gemeente Groningen (wit schreefloos op de donkere wand, rode G als eenvoudige vorm).

## Bronnen

Beelden alleen in `.cache` (gitignored), nooit in het spel. Mapillary (CC BY-SA 4.0): 25754536917581999 (2025-12-29),
898290339856205, 2462664230833692, 313975510261552 en 313099270382220 (2020-06-26), 837710250428944 (2020-05-05),
179519220718921 (2020), 125857200377095, 1628136771644296. Wikimedia Commons: 56831986 ('Gedempte Zuiderdiep 100-100a',
2017-02-12, CC BY-SA 4.0) en 10358770 ('Gedempte Zuiderdiep 96 detail', 2010-05-16, CC BY-SA 3.0). Geen Street View.

## Standpunten en rondes

Drie rondes (bakken, vergelijken, bijstellen); pose-correctie `dz=-3` (Mapillary-drift ~3 m). Ronde 1: massa en
posities kloppen; straatdek fout (asfalt op de busbaan). Ronde 2: straatdek (warme klinker), kleur gele baksteen.
Ronde 3: witte pleisterkleur gedempt. Eerste vergelijking: `.cache/panden/gedempte-zuiderdiep-1/ronde1/vergelijk-1.png`,
laatste: `.cache/panden/gedempte-zuiderdiep-1/vergelijk-4.png`. Rest-verschil: bomen, auto's, fietsen, de ongebakken
achterbouw van 98.

```standpunten
1 mapillary:25754536917581999 dz=-3
2 mapillary:898290339856205 dz=-3
3 mapillary:313975510261552 dz=-3
4 mapillary:837710250428944
5 mapillary:179519220718921
```

## Straatdek (plak 1 van de straat)

`STREET_PROFILES['Gedempte Zuiderdiep']` = `{ stoep: 'klinkerWarm', fietspad: 'klinkerWarm', rijklinker: 'klinkerWarm' }`
(nieuwe profielsleutel `rijklinker`: alleen BGT-rijklinker, het asfalt van de rijweg blijft). **Gezien**: busbaan in het
midden en verhoogde stoepen van warm oranje-bruine klinkers in strekverband met grijze granieten band (Mapillary
2018-2025), rijweg noord en parkeerstrook zuid asfalt. **Open/geschat**: goot, putdeksels, markeringen.
