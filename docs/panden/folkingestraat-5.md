# Folkingestraat, plak 5: nr. 30, 34, 36 (oostwand) en 31, 35, 37 (westwand)

Script `scripts/bake/folkingestraat-5.mjs` → `public/models/folkingestraat-5.glb`: zes gevelknopen (`f31-voor`, `f30-voor`, `f34-voor`, `f36-voor`, `f35-voor`, `f37-voor`). Geen van de BAG-id's was eerder gebakken (gecontroleerd). Oostwand: gevels kijken naar het westen (links = noord) 30 → 34 → 36; westwand: kijken naar het oosten (links = zuid) 37 → 35 → 31 (31 het noordelijkst). Identificatie via OSM-adresknopen (31 Smart Point, 30 Confetti, 34 De Barbier, 35 Heerlijk Chocolade, 36 J&Z, 37 Beans & Grapes) en foto's; zie ook folkingestraat-4.md.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `f31-voor` | 0014100010931888 (31; 2002) | bruinrode baksteen, arcade met witte kolommen/turquoise voet, erkers (zuidhelft), noordhelft vlak | 6,49 m | Mapillary 169128791791734, 494942874958451 |
| `f30-voor` | 0014100010937340 (30–32, Schoolholm 8a-2; 1986, Confetti) | oranjebruine baksteen, 2 winkels met gele lijsten + middenportaal, spleetramen, balkons | 12,49 m | Mapillary 139488901536929 (frontaal), 919196088624455 |
| `f34-voor` | 0014100010926615 (34; 1923; gem. monument) | zwart granieten pui DE BARBIER, donkerrode baksteen erboven | 6,54 m | Mapillary 214340313547095, Commons 'De Barbier, Groningen (2018)' |
| `f36-voor` | 0014100010930348 (36; 1925) | donkergrijs-blauw stuc, groot raam, brede etalage J&Z | 5,15 m | Mapillary 214340313547095, Commons 'J & Z Tweedehandswinkel (2018)' |
| `f35-voor` | 0014100010931889 (35; 1915) | honingkleurige houten pui, bruine bovengevel | 5,87 m | Mapillary 855430731727485 |
| `f37-voor` | 0014100010944533 (37; 1995) | donkere baksteen, zwarte glaspui, erkers | 5,29 m | Mapillary 240740387821741 |

Opschriften (foto + OSM, huisstijl deels geschat): confetti (roze hangbord), DE BARBIER, J&Z (geel-blauwe vlag + letters op de etalage), Heerlijk chocolade (vlag), Beans & Grapes (etalageletters). Smart Point (31): geen bord gezien.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary CC BY-SA 4.0: 169128791791734 (2020-07-19), 139488901536929 (2020-06-26), 214340313547095, 240740387821741, 855430731727485 (2018-09-04), 919196088624455 (2020-06-21). Commons (CC BY-SA 4.0, 2018-06-23, iiurlwidth=1600): File:De Barbier, Groningen (2018).jpg, File:J & Z Tweedehandswinkel, Groningen (2018).jpg (Groningen bevestigd: nr. 34 in beeld). OSM. Geen Street View.

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | wit anker | **hex in script** |
|---|---|---|---|---|---|
| 31 baksteen | Mapillary 169128791791734 | 1248,100,70,160 | `--schaduw --wit` | 1588,60,14,200 (wit kozijn nr. 29, zelfde schaduw, #b5c1c5) | **#95736c** |
| 30 baksteen | Mapillary 139488901536929 | 1050,150,100,70 en 340,330,150,80 | `--zon` (zonder wit: het enige witte vak, 1200,222,200,16, gaf een blauwe voeg: onbetrouwbaar) | — | #8f7772 / #7b6456 → gemiddeld **#856d64** (met wb #857b79/#73665c) |
| 30 gele lijst | idem | 420,520,200,24 | `--zon` | — | **#a97e31** (deels in schaduw: ondergrens) |
| 34 baksteen | Mapillary 214340313547095 | 1415,110,55,90 | `--schaduw --wit` | 1410,25,14,80 (#8b97a0) | **#796664** |
| 36 wand | idem | 1700,40,150,100 | `--schaduw --wit` | 1606,30,16,140 (14 % overbelicht: 'LET OP') | **#4b4c53 geschat** (ondergrens; zon: #272d38) |
| 35 bovengevel / deur | Mapillary 855430731727485 | 20,90,160,100 / 175,440,70,60 | `--zon` | geen wit in dezelfde zon | **#352827 / #362418** (donker door belichting) |
| 37 baksteen | Mapillary 240740387821741 | 120,130,150,150 | `--zon` | anker mislukt (vak bleek glas) | **#262224** (ondergrens) |
Kozijnen, daken, glas, turquoise voet (31) en pui-zwarten: geschat.

## Gezien vs geschat
**Gezien:** volgorde, breedtes, pui-indeling en erkers van 31, de middelste ±9 m van 30, de pui van 34/36/35/37. **Geschat:** raamverdeling bovenlagen van 34, 35, 36, 37, de noordhelft en buitenste meters van 30/31, daken.

## Standpunten

```standpunten
1 mapillary:169128791791734
2 mapillary:214340313547095
3 mapillary:240740387821741
```

## Rondes en kosten
Ronde 1 (3 standpunten, referentielicht), geen verbeterronde: vormen kloppen globaal; de Mapillary-poses liggen meters naast de foto (camera op een andere plek), dus de vergelijking is indicatief. Kosten: 11,6k driehoeken (letters 8,5k: neon), 196 kB, +0 draw calls.

## Spawn (poort 5173; referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
Zie de `campos`-regels van de vergelijkbeelden: standpunt 1 `?campos=-126.253,2.22,388.074&look=-123.992,2.72,397.802&fov=52`; Confetti/31 vanaf het noorden: `?campos=-122.515,2.008,403.298&look=-125.881,0.594,393.988&fov=84`; 35/37: `?campos=-113,1.7,436&look=-118,3,420&fov=60`.
