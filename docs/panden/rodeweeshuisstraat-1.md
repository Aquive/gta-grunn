# Rodeweeshuisstraat, plak 1

Script `scripts/bake/rodeweeshuisstraat-1.mjs` → `public/models/rodeweeshuisstraat-1.glb`: negen gevelknopen op zeven BAG-panden; ~11,4k driehoeken, 177 kB, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010941661 | Oude Ebbingestraat 20 (hoek, Hans Anders) | **gebakken**: zuid- en oostgevel (Mapillary 828126121454663, 4250805494949663, 556189682436046) |
| 0014100010955904 | Rodeweeshuisstraat 1-5 | **gebakken**: zuidgevel (nieuwbouw: baksteenpijler + glaslinten) (Mapillary 4399995960091539, 556189682436046) |
| 0014100010903957 | Rodeweeshuisstraat 7 | **gebakken**: zuidgevel, betonraster (jaren '60) — alleen schuin/ver gezien, grotendeels geschat |
| 0014100010913447 | Rodeweeshuisstraat 101-105 | **gebakken**: twee gevelstukken, blauwgrijs geschilderd met gele kozijnen (Mapillary 545495676617248, 162449379151730) |
| 0014100010955905 | Rodeweeshuisstraat 113, 119 | **gebakken**: geschat (laag baksteenhuis, zwart dak; alleen kop gezien op 1179159332510547) |
| 0014100010939581 | Rodeweeshuisstraat 121-125 | **gebakken**: lange baksteengevel met café-boograam (Mapillary 2033050683501008, 2573125479649226); indeling per travee deels geschat |
| 0014100010920495 | Rodeweeshuisstraat 12 / Stalstraat 2-ab | **gebakken**: natuurstenen kantoorblok (Mapillary 151094830364239, 921753885280851) |
| 0014100040019304 | Rodeweeshuisstraat 4 / Stalstraat 8-90 | niet gebakken: op alle foto's (2020) een sloopruïne achter bouwhekken; het nieuwe gebouw is niet gefotografeerd |
| Weeshuisgang 2-x | 21 adressen | niet gebakken: binnenterrein (BAG 0014100010903957/955904-achterzijde), geen foto |

BAG-indeling: footprints komen overeen met de gevels (101-105 heeft een knik van ± 10°, daarom twee knopen). Mapillary-poses wijken tot ± 25° in kijkrichting af (yaw in de standpunten).

## Gezien vs geschat

- **Gezien**: kleuren en materialen van alle zeven gevels; Hans Anders (zwart bord, wit opschrift, rood logo), witte betonluifel en kolommen; de blauwgrijze gestuct/geschilderde huizen met gele kozijnen en houten kroonlijst; café-boogramen; groene etalagekozijnen en betonkolommen van Rwh 12.
- **Geschat**: travee-indeling en raammaten (± 0,3 m), dakvormen (alleen 101-105 en 121-125 met kap), Rwh 7 (betonraster, geschat uit grazende foto's), Rwh 113/119 helemaal, oostgevel van OE 20, schuifpuien en winkelinterieurs; het logo van Hans Anders is vereenvoudigd.
- Opschrift: alleen Hans Anders (foto 2020); andere zaken op de benedenverdiepingen zijn niet leesbaar.

## Straatdek

`STREET_PROFILES.Rodeweeshuisstraat = { rijbaan: 'keperRodeweeshuis', stoep: 'klinkerRodeweeshuis' }` (zandbeige visgraat, stoep in strekverband; granieten band volgt de BGT). Niet vastgelegd: de donkergrijze tegels op de parkeerstroken. Test: `tests/groundSurface.test.js`.

## Bronnen

Mapillary (CC BY-SA 4.0, 2020-04..06): 828126121454663, 4250805494949663, 556189682436046, 4399995960091539, 545495676617248, 162449379151730, 1179159332510547, 2033050683501008, 2573125479649226, 151094830364239, 921753885280851. Alleen in `.cache`, nooit in git.

## Rondes (drie vergelijkingsrondes, `.cache/panden/rodeweeshuisstraat-1/ronde1…3`, plus ronde1b)

r1 eerste bak + poses: de Mapillary-rotatie wijkt tot 25° af, daarom `yaw=` per standpunt; r2 Rwh 12 (slankere kolommen, drie smalle glaslinten, lichtere steen), huizen 101-105 hoger raam + dakkapellen, café-bay op 121; r3 tandfries, kleur, straatdek. Resterend verschil: Rwh 7 en 113/119 grotendeels geschat, vensterverdeling van 121-125, balkons/rolluiken, fietsen/prullenbakken buiten het pand.

```standpunten
1 mapillary:828126121454663 h=1.5 yaw=18
2 mapillary:4399995960091539 h=1.5 yaw=12
3 mapillary:545495676617248 h=1.5 yaw=4
4 mapillary:2033050683501008 h=1.5 yaw=0
5 mapillary:151094830364239 h=1.5 yaw=0
```
